import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Plus, Search, Upload, X } from 'lucide-react';
import {
  saveProduct,
  subscribeAllProducts,
  updateProductQuick,
} from '../services/adminFirestore';
import { PRODUCT_CATEGORIES, type Product, type ProductCategory } from '../types';
import { StatusBadge, formatINR } from '../components/StatusBadge';

export function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState<'All' | ProductCategory>('All');
  const [modalOpen, setModalOpen] = useState(false);

  // Add/Edit Product form state
  const [editId, setEditId] = useState('');
  const [name, setName] = useState('');
  const [category, setCategory] = useState<ProductCategory>('RO Purifiers');
  const [description, setDescription] = useState('');
  const [retailPrice, setRetailPrice] = useState('14999');
  const [wholesalePrice, setWholesalePrice] = useState('11499');
  const [minBulkQty, setMinBulkQty] = useState('3');
  const [stock, setStock] = useState('25');
  const [imageUrl, setImageUrl] = useState('');
  const [uploadingImg, setUploadingImg] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const unsub = subscribeAllProducts(
      (list) => {
        setProducts(list);
        setLoading(false);
      },
      () => setLoading(false)
    );
    return unsub;
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      const catOk = catFilter === 'All' || p.category === catFilter;
      const qOk = !q || p.name.toLowerCase().includes(q) || p.id.toLowerCase().includes(q);
      return catOk && qOk;
    });
  }, [products, search, catFilter]);

  const openCreateModal = () => {
    setEditId(`prod_${String(products.length + 1).padStart(3, '0')}`);
    setName('');
    setCategory('RO Purifiers');
    setDescription('');
    setRetailPrice('14999');
    setWholesalePrice('11499');
    setMinBulkQty('3');
    setStock('25');
    setImageUrl('');
    setModalOpen(true);
  };

  const openEditModal = (p: Product) => {
    setEditId(p.id);
    setName(p.name);
    setCategory(p.category);
    setDescription(p.description);
    setRetailPrice(String(p.retailPrice));
    setWholesalePrice(String(p.wholesalePrice));
    setMinBulkQty(String(p.minBulkQty));
    setStock(String(p.stock));
    setImageUrl(p.imageUrl);
    setModalOpen(true);
  };

  const handleCloudinaryUpload = async (file: File) => {
    const cloudName = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME;
    const preset = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET;
    if (!cloudName || !preset) {
      alert('Set VITE_CLOUDINARY_CLOUD_NAME & VITE_CLOUDINARY_UPLOAD_PRESET in env, or paste an image URL.');
      return;
    }
    setUploadingImg(true);
    try {
      const form = new FormData();
      form.append('file', file);
      form.append('upload_preset', preset);
      const res = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
        method: 'POST',
        body: form,
      });
      const data = await res.json();
      if (!res.ok || !data.secure_url) throw new Error('Upload failed');
      setImageUrl(data.secure_url);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Cloudinary upload failed');
    } finally {
      setUploadingImg(false);
    }
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !imageUrl.trim()) {
      alert('Product name and image URL are required.');
      return;
    }
    setSaving(true);
    try {
      await saveProduct({
        id: editId.trim(),
        name: name.trim(),
        category,
        description: description.trim(),
        specs: { Warranty: '1 Year' },
        retailPrice: Number(retailPrice),
        wholesalePrice: Number(wholesalePrice),
        minBulkQty: Number(minBulkQty),
        stock: Number(stock),
        imageUrl: imageUrl.trim(),
        isActive: true,
      });
      setModalOpen(false);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to save product');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Products Catalog ({products.length})</h1>
          <p className="text-sm text-slate-500">Manage retail/wholesale prices, stock, and visibility</p>
        </div>
        <button
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-sm font-bold cursor-pointer"
        >
          <Plus className="w-4 h-4" /> Add Product
        </button>
      </div>

      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search products..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 bg-white text-sm"
          />
        </div>
        <select
          value={catFilter}
          onChange={(e) => setCatFilter(e.target.value as 'All' | ProductCategory)}
          className="px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-sm font-medium"
        >
          <option value="All">All Categories</option>
          {PRODUCT_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="p-10 text-center text-slate-500">Loading products...</div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4">Product</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Retail</th>
                  <th className="py-3 px-4">Wholesale</th>
                  <th className="py-3 px-4">Stock</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <img
                          src={p.imageUrl}
                          alt={p.name}
                          className="w-10 h-10 rounded-lg object-contain bg-slate-100 p-1"
                        />
                        <div>
                          <div className="font-bold text-slate-900">{p.name}</div>
                          <div className="text-xs text-slate-400">{p.id}</div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-slate-600">{p.category}</td>
                    <td className="py-3 px-4 font-semibold">{formatINR(p.retailPrice)}</td>
                    <td className="py-3 px-4 font-semibold text-emerald-700">
                      {formatINR(p.wholesalePrice)}
                    </td>
                    <td className="py-3 px-4">{p.stock}</td>
                    <td className="py-3 px-4">
                      <StatusBadge status={p.isActive ? 'active' : 'inactive'} />
                    </td>
                    <td className="py-3 px-4 text-right space-x-2">
                      <button
                        onClick={() => openEditModal(p)}
                        className="px-2.5 py-1 rounded-lg border border-slate-300 text-xs font-semibold hover:bg-slate-100 cursor-pointer"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => updateProductQuick(p.id, { isActive: !p.isActive })}
                        className="px-2.5 py-1 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-700 cursor-pointer"
                      >
                        {p.isActive ? 'Disable' : 'Enable'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {modalOpen ? (
        <div className="fixed inset-0 bg-slate-900/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold">Product Editor ({editId})</h2>
              <button onClick={() => setModalOpen(false)} className="p-1 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSave} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Product Name</label>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-2 border rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as ProductCategory)}
                  className="w-full px-3 py-2 border rounded-lg text-sm"
                >
                  {PRODUCT_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Description</label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3 py-2 border rounded-lg text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Retail Price (₹)</label>
                  <input
                    type="number"
                    required
                    value={retailPrice}
                    onChange={(e) => setRetailPrice(e.target.value)}
                    className="w-full px-3 py-2 border rounded-lg text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Wholesale Price (₹)</label>
                  <input
                    type="number"
                    required
                    value={wholesalePrice}
                    onChange={(e) => setWholesalePrice(e.target.value)}
                    className="w-full px-3 py-2 border rounded-lg text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Stock</label>
                  <input
                    type="number"
                    required
                    value={stock}
                    onChange={(e) => setStock(e.target.value)}
                    className="w-full px-3 py-2 border rounded-lg text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Bulk Min Qty</label>
                  <input
                    type="number"
                    required
                    value={minBulkQty}
                    onChange={(e) => setMinBulkQty(e.target.value)}
                    className="w-full px-3 py-2 border rounded-lg text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Image URL</label>
                <div className="flex gap-2">
                  <input
                    required
                    value={imageUrl}
                    onChange={(e) => setImageUrl(e.target.value)}
                    placeholder="https://res.cloudinary.com/..."
                    className="flex-1 px-3 py-2 border rounded-lg text-sm"
                  />
                  <label className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-bold cursor-pointer">
                    <Upload className="w-4 h-4" />
                    {uploadingImg ? '...' : 'Upload'}
                    <input
                      type="file"
                      accept="image/*"
                      hidden
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) handleCloudinaryUpload(f);
                      }}
                    />
                  </label>
                </div>
              </div>
              <button
                type="submit"
                disabled={saving}
                className="w-full py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-sm cursor-pointer"
              >
                {saving ? 'Saving...' : 'Save Product'}
              </button>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
