export function StatusBadge({ status }: { status: string }) {
  const s = status.toLowerCase();
  let cls = 'bg-sky-100 text-sky-800';
  if (['approved', 'delivered', 'completed', 'paid', 'active'].includes(s)) {
    cls = 'bg-emerald-100 text-emerald-800';
  } else if (['pending', 'placed', 'requested', 'scheduled'].includes(s)) {
    cls = 'bg-amber-100 text-amber-800';
  } else if (['rejected', 'cancelled', 'failed', 'inactive'].includes(s)) {
    cls = 'bg-rose-100 text-rose-800';
  }

  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wide ${cls}`}>
      {status.replace(/_/g, ' ')}
    </span>
  );
}

export function formatINR(amount: number): string {
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
}

export function formatTimestamp(ts: unknown): string {
  if (!ts) return 'Just now';
  try {
    if (typeof ts === 'object' && ts !== null && 'toDate' in ts && typeof (ts as { toDate: () => Date }).toDate === 'function') {
      return (ts as { toDate: () => Date }).toDate().toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    }
  } catch {
    return 'Recent';
  }
  return 'Recent';
}
