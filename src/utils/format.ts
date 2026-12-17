
export const formatMoney = (
  amount: string | number,
  currency = 'IDR'
) => {
  const n = typeof amount === 'string' ? Number(amount) : amount;

  if (Number.isNaN(n)) return `${currency} —`;

  try {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency,
      maximumFractionDigits: 0,
    }).format(n);
  } catch {
    return `${currency} ${n.toLocaleString()}`;
  }
};

type DateInput = string | Date | null | undefined;

const parseDate = (value: DateInput): Date | null => {
  if (!value) return null;

  const date = value instanceof Date ? value : new Date(value);

  return Number.isNaN(date.getTime()) ? null : date;
};

export const formatTime = (value: DateInput) => {
  const date = parseDate(value);

  if (!date) return '—';

  return date.toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
  });
};

export const formatDate = (value: DateInput) => {
  const date = parseDate(value);

  if (!date) return '—';

  return date.toLocaleDateString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
};

export const formatDuration = (minutes: number) => {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;

  return `${h}h ${m > 0 ? `${m}m` : ''}`.trim();
};
