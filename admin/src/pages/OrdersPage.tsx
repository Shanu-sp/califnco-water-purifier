import { useEffect, useState } from 'react';
import { MapPin } from 'lucide-react';
import { subscribeAllOrders, updateOrderStatus } from '../services/adminFirestore';
import type { Order, OrderStatus } from '../types';
import { StatusBadge, formatINR, formatTimestamp } from '../components/StatusBadge';

const ORDER_STATUSES: OrderStatus[] = ['placed', 'confirmed', 'shipped', 'delivered', 'cancelled'];

export function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | OrderStatus>('all');
  const [updatingId, setUpdatingId] = useState('');

  useEffect(() => {
    const unsub = subscribeAllOrders(
      (list) => {
        setOrders(list);
        setLoading(false);
      },
      (err) => {
        setError(err.message);
        setLoading(false);
      }
    );
    return unsub;
  }, []);

  const filtered = orders.filter((o) => statusFilter === 'all' || o.orderStatus === statusFilter);

  const handleStatusChange = async (order: Order, next: OrderStatus) => {
    setUpdatingId(order.id);
    try {
      await updateOrderStatus(order, next);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Status update failed.');
    } finally {
      setUpdatingId('');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Orders Management (Real-Time)</h1>
          <p className="text-sm text-slate-500">
            Mobile orders stream in automatically via Firestore onSnapshot
          </p>
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'all' | OrderStatus)}
          className="px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-sm font-medium"
        >
          <option value="all">All Statuses ({orders.length})</option>
          {ORDER_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s.toUpperCase()}
            </option>
          ))}
        </select>
      </div>

      {error ? (
        <div className="p-4 rounded-xl bg-rose-50 text-rose-700 text-sm">{error}</div>
      ) : loading ? (
        <div className="p-10 text-center text-slate-500">Loading live orders...</div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-slate-500">
          No orders matching this filter.
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((order) => (
            <div
              key={order.id}
              className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2.5">
                    <span className="text-lg font-extrabold text-slate-900">{order.orderNumber}</span>
                    <StatusBadge status={order.orderStatus} />
                    <StatusBadge status={order.paymentStatus} />
                    <span className="text-xs font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-700 uppercase">
                      {order.userRole}
                    </span>
                  </div>
                  <div className="text-xs text-slate-500 mt-1">
                    {order.userName} ({order.userEmail}) • {formatTimestamp(order.createdAt)} • Doc ID:{' '}
                    <code className="bg-slate-100 px-1.5 py-0.5 rounded">{order.id}</code>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <div className="text-xs text-slate-500">Total</div>
                    <div className="text-lg font-extrabold text-sky-700">
                      {formatINR(order.totalAmount)}
                    </div>
                  </div>
                  <select
                    value={order.orderStatus}
                    disabled={updatingId === order.id}
                    onChange={(e) => handleStatusChange(order, e.target.value as OrderStatus)}
                    className="px-3 py-2 rounded-lg border border-slate-300 bg-slate-50 text-sm font-semibold"
                  >
                    {ORDER_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s.toUpperCase()}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-slate-100">
                <div>
                  <div className="text-xs font-bold uppercase text-slate-400 mb-1.5">Items</div>
                  <ul className="space-y-1 text-sm">
                    {order.items.map((it, idx) => (
                      <li key={idx} className="flex justify-between text-slate-700">
                        <span>
                          {it.qty}× {it.name}
                        </span>
                        <span className="font-semibold">{formatINR(it.lineTotal)}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <div className="text-xs font-bold uppercase text-slate-400 mb-1.5">
                    Shipping Address
                  </div>
                  <div className="text-sm text-slate-700">
                    {order.shippingAddress.fullName} • {order.shippingAddress.phone}
                    <br />
                    {order.shippingAddress.street}, {order.shippingAddress.city},{' '}
                    {order.shippingAddress.state} - {order.shippingAddress.pincode}
                  </div>
                  {order.shippingAddress.lat && order.shippingAddress.lng ? (
                    <a
                      href={`https://www.openstreetmap.org/?mlat=${order.shippingAddress.lat}&mlon=${order.shippingAddress.lng}#map=16/${order.shippingAddress.lat}/${order.shippingAddress.lng}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-sky-600 mt-1 hover:underline"
                    >
                      <MapPin className="w-3.5 h-3.5" /> View Pin on OpenStreetMap
                    </a>
                  ) : null}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
