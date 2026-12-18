export interface StatusMeta {
  label: string;
  className: string;
}

export const statusMeta: Record<string, StatusMeta> = {
  HOLD: { label: 'On hold', className: 'bg-amber-100 text-amber-800' },
  BOOKED: { label: 'Booked', className: 'bg-emerald-100 text-emerald-800' },
  CANCELLED: { label: 'Cancelled', className: 'bg-slate-200 text-slate-600' },
  EXPIRED: { label: 'Expired', className: 'bg-rose-100 text-rose-700' },
};

export const paymentStatusMeta: Record<string, StatusMeta> = {
  PAID: { label: 'Paid', className: 'text-emerald-700' },
  PENDING: { label: 'Payment pending', className: 'text-amber-700' },
  FAILED: { label: 'Payment failed', className: 'text-rose-700' },
  EXPIRED: { label: 'Payment expired', className: 'text-rose-700' },
  UNPAID: { label: 'Unpaid', className: 'text-muted' },
};

export const flightStatusMeta: Record<string, StatusMeta> = {
  DELAYED: { label: 'Delayed', className: 'bg-amber-100 text-amber-800' },
  CANCELLED: { label: 'Flight cancelled', className: 'bg-rose-100 text-rose-700' },
  DEPARTED: { label: 'Departed', className: 'bg-slate-200 text-slate-600' },
  ARRIVED: { label: 'Arrived', className: 'bg-slate-200 text-slate-600' },
};

export const passengerTypeLabel: Record<string, string> = {
  ADT: 'Adult',
  CHD: 'Child',
  INF: 'Infant',
};

/** Status yang tidak dikenal tetap tampil apa adanya, bukan hilang. */
export const metaOf = (
  map: Record<string, StatusMeta>,
  key: string | undefined | null,
): StatusMeta => {
  if (!key) return { label: '—', className: 'bg-slate-100 text-slate-600' };
  return map[key] ?? { label: key, className: 'bg-slate-100 text-slate-600' };
};
