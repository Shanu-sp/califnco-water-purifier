import { useEffect, useState } from 'react';
import { subscribeAllServiceBookings, updateServiceStatus } from '../services/adminFirestore';
import type { ServiceBooking, ServiceStatus } from '../types';
import { StatusBadge, formatTimestamp } from '../components/StatusBadge';

const SERVICE_STATUSES: ServiceStatus[] = ['requested', 'scheduled', 'completed', 'cancelled'];

export function ServiceDeskPage() {
  const [bookings, setBookings] = useState<ServiceBooking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState('');

  useEffect(() => {
    const unsub = subscribeAllServiceBookings(
      (list) => {
        setBookings(list);
        setLoading(false);
      },
      (err) => {
        setError(err.message);
        setLoading(false);
      }
    );
    return unsub;
  }, []);

  const handleStatus = async (booking: ServiceBooking, status: ServiceStatus) => {
    setBusyId(booking.id);
    try {
      await updateServiceStatus(booking, status);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to update ticket.');
    } finally {
      setBusyId('');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Service Desk</h1>
        <p className="text-sm text-slate-500">
          Manage installation, filter replacement, repair, and AMC bookings
        </p>
      </div>

      {error ? (
        <div className="p-4 rounded-xl bg-rose-50 text-rose-700 text-sm">{error}</div>
      ) : loading ? (
        <div className="p-10 text-center text-slate-500">Loading service requests...</div>
      ) : bookings.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-slate-500">
          No service requests submitted yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {bookings.map((b) => (
            <div
              key={b.id}
              className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-900">{b.productName}</span>
                    <StatusBadge status={b.status} />
                  </div>
                  <div className="text-xs font-bold text-sky-700 uppercase mt-1">
                    {b.serviceType.replace(/_/g, ' ')} • Preferred: {b.preferredDate}
                  </div>
                </div>

                <select
                  value={b.status}
                  disabled={busyId === b.id}
                  onChange={(e) => handleStatus(b, e.target.value as ServiceStatus)}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-slate-50 text-xs font-bold"
                >
                  {SERVICE_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s.toUpperCase()}
                    </option>
                  ))}
                </select>
              </div>

              <div className="text-sm text-slate-700">
                <span className="font-semibold">{b.userName}</span> ({b.phone})
                <div className="text-slate-600 mt-0.5">{b.address}</div>
                {b.notes ? (
                  <div className="text-xs text-slate-500 mt-1 italic">Note: {b.notes}</div>
                ) : null}
              </div>

              <div className="text-xs text-slate-400">
                Requested {formatTimestamp(b.createdAt)}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
