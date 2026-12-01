import { useEffect, useState } from 'react';
import { Check, X } from 'lucide-react';
import { subscribeDealers, updateDealerApproval } from '../services/adminFirestore';
import type { DealerStatus, UserProfile } from '../types';
import { StatusBadge, formatTimestamp } from '../components/StatusBadge';

export function DealersPage() {
  const [dealers, setDealers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyUid, setBusyUid] = useState('');

  useEffect(() => {
    const unsub = subscribeDealers(
      (list) => {
        setDealers(list);
        setLoading(false);
      },
      (err) => {
        setError(err.message);
        setLoading(false);
      }
    );
    return unsub;
  }, []);

  const handleAction = async (dealer: UserProfile, status: DealerStatus) => {
    setBusyUid(dealer.uid);
    try {
      await updateDealerApproval(dealer, status);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to update dealer.');
    } finally {
      setBusyUid('');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Dealer Applications & Approvals</h1>
        <p className="text-sm text-slate-500">
          Approving a dealer immediately unlocks wholesale pricing & bulk orders in the mobile app
        </p>
      </div>

      {error ? (
        <div className="p-4 rounded-xl bg-rose-50 text-rose-700 text-sm">{error}</div>
      ) : loading ? (
        <div className="p-10 text-center text-slate-500">Loading dealers...</div>
      ) : dealers.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-slate-500">
          No dealer registrations yet. Register a Dealer account from the Mobile App to test approval.
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4">Business / Owner</th>
                  <th className="py-3 px-4">Contact</th>
                  <th className="py-3 px-4">GST</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Applied</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {dealers.map((d) => (
                  <tr key={d.uid} className="hover:bg-slate-50">
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-slate-900">{d.businessName || '—'}</div>
                      <div className="text-xs text-slate-500">{d.name}</div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div>{d.email}</div>
                      <div className="text-xs text-slate-500">{d.phone}</div>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs">{d.gstNumber || 'N/A'}</td>
                    <td className="py-3.5 px-4">
                      <StatusBadge status={d.dealerStatus} />
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-500">
                      {formatTimestamp(d.createdAt)}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex justify-end gap-2">
                        <button
                          disabled={busyUid === d.uid || d.dealerStatus === 'approved'}
                          onClick={() => handleAction(d, 'approved')}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold disabled:opacity-40 cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" /> Approve
                        </button>
                        <button
                          disabled={busyUid === d.uid || d.dealerStatus === 'rejected'}
                          onClick={() => handleAction(d, 'rejected')}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold disabled:opacity-40 cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" /> Reject
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
