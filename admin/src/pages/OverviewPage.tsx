import { useEffect, useState } from 'react';
import { IndianRupee, Package, ShoppingBag, Users, Wrench } from 'lucide-react';
import {
  subscribeAllOrders,
  subscribeAllProducts,
  subscribeAllServiceBookings,
  subscribeDealers,
} from '../services/adminFirestore';
import type { Order, Product, ServiceBooking, UserProfile } from '../types';
import { StatusBadge, formatINR, formatTimestamp } from '../components/StatusBadge';

export function OverviewPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [dealers, setDealers] = useState<UserProfile[]>([]);
  const [bookings, setBookings] = useState<ServiceBooking[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    const u1 = subscribeAllOrders(setOrders, (e) => setError(e.message));
    const u2 = subscribeDealers(setDealers, (e) => setError(e.message));
    const u3 = subscribeAllServiceBookings(setBookings, (e) => setError(e.message));
    const u4 = subscribeAllProducts(setProducts, (e) => setError(e.message));
    return () => {
      u1();
      u2();
      u3();
      u4();
    };
  }, []);

  const totalRevenue = orders
    .filter((o) => o.orderStatus !== 'cancelled')
    .reduce((sum, o) => sum + Number(o.totalAmount || 0), 0);
  const pendingDealers = dealers.filter((d) => d.dealerStatus === 'pending').length;
  const openServices = bookings.filter((b) => b.status === 'requested' || b.status === 'scheduled').length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Real-Time Operations Overview</h1>
          <p className="text-sm text-slate-500">
            Live synchronized view of Mobile App, Firestore, and Admin actions
          </p>
        </div>
        <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          Firestore Live Sync Active
        </span>
      </div>

      {error ? (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
          {error}
        </div>
      ) : null}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={IndianRupee} label="Total Order Value" value={formatINR(totalRevenue)} accent="sky" />
        <StatCard icon={ShoppingBag} label="Total Orders" value={String(orders.length)} accent="emerald" />
        <StatCard icon={Users} label="Pending Dealers" value={String(pendingDealers)} accent="amber" />
        <StatCard icon={Wrench} label="Open Service Tickets" value={String(openServices)} accent="violet" />
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold text-slate-900">Latest Live Orders</h2>
          <span className="text-xs font-semibold text-slate-500 flex items-center gap-1">
            <Package className="w-4 h-4" /> {products.length} Products in Catalog
          </span>
        </div>

        {orders.length === 0 ? (
          <p className="text-sm text-slate-500 py-6 text-center">
            No orders yet. Place an order on the Mobile App to see it appear automatically here!
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-xs uppercase text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="py-2.5 pr-4">Order ID</th>
                  <th className="py-2.5 pr-4">Customer / Dealer</th>
                  <th className="py-2.5 pr-4">Total</th>
                  <th className="py-2.5 pr-4">Payment</th>
                  <th className="py-2.5 pr-4">Status</th>
                  <th className="py-2.5">Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {orders.slice(0, 8).map((o) => (
                  <tr key={o.id} className="hover:bg-slate-50">
                    <td className="py-3 pr-4 font-bold text-slate-900">{o.orderNumber}</td>
                    <td className="py-3 pr-4">
                      <div className="font-medium text-slate-800">{o.userName}</div>
                      <div className="text-xs text-slate-500 uppercase">{o.userRole}</div>
                    </td>
                    <td className="py-3 pr-4 font-bold">{formatINR(o.totalAmount)}</td>
                    <td className="py-3 pr-4">
                      <StatusBadge status={o.paymentStatus} />
                    </td>
                    <td className="py-3 pr-4">
                      <StatusBadge status={o.orderStatus} />
                    </td>
                    <td className="py-3 text-xs text-slate-500">{formatTimestamp(o.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

function StatCard({
  icon: Icon,
  label,
  value,
  accent,
}: {
  icon: typeof ShoppingBag;
  label: string;
  value: string;
  accent: 'sky' | 'emerald' | 'amber' | 'violet';
}) {
  const palette = {
    sky: 'bg-sky-50 text-sky-600',
    emerald: 'bg-emerald-50 text-emerald-600',
    amber: 'bg-amber-50 text-amber-600',
    violet: 'bg-violet-50 text-violet-600',
  }[accent];

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex items-center gap-4">
      <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${palette}`}>
        <Icon className="w-6 h-6" />
      </div>
      <div>
        <div className="text-xs font-semibold text-slate-500 uppercase">{label}</div>
        <div className="text-2xl font-extrabold text-slate-900 mt-0.5">{value}</div>
      </div>
    </div>
  );
}
