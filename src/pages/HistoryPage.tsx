import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import clsx from 'clsx';
import {
  AlertCircle,
  Check,
  Clock,
  Copy,
  History as HistoryIcon,
  RotateCcw,
  Ticket,
} from 'lucide-react';

import { useAuth } from '../hooks/useAuth';
import { useCopy } from '../hooks/useCopy';
import { bookingsApi } from '../services/api-services';
import type { PNRSummary } from '../types/api';
import { formatDate, formatMoney, formatTime } from '../utils/format';
import Skeleton from '../components/animations/Skeleton';
import LoginRequired from '../components/common/LoginRequired';
import Pagination from '../components/common/Pagination';

const PAGE_LIMIT = 10;

const statusMeta: Record<string, { label: string; className: string }> = {
  HOLD: { label: 'On hold', className: 'bg-amber-100 text-amber-800' },
  BOOKED: { label: 'Booked', className: 'bg-emerald-100 text-emerald-800' },
  CANCELLED: { label: 'Cancelled', className: 'bg-slate-200 text-slate-600' },
  EXPIRED: { label: 'Expired', className: 'bg-rose-100 text-rose-700' },
};

const paymentStatusMeta: Record<string, { label: string; className: string }> = {
  PAID: { label: 'Paid', className: 'text-emerald-700' },
  PENDING: { label: 'Payment pending', className: 'text-amber-700' },
  FAILED: { label: 'Payment failed', className: 'text-rose-700' },
  EXPIRED: { label: 'Payment expired', className: 'text-rose-700' },
  UNPAID: { label: 'Unpaid', className: 'text-muted' },
};

const statusFilters = [
  { value: '', label: 'All' },
  { value: 'HOLD', label: 'On hold' },
  { value: 'BOOKED', label: 'Booked' },
  { value: 'CANCELLED', label: 'Cancelled' },
  { value: 'EXPIRED', label: 'Expired' },
];

type LoadStatus = 'loading' | 'ready' | 'error';

const HistoryPage: React.FC = () => {
  const user = useAuth((s) => s.user);
  const { copied, copy } = useCopy();

  const [items, setItems] = useState<PNRSummary[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('');
  const [loadStatus, setLoadStatus] = useState<LoadStatus>('loading');
  const [errorMessage, setErrorMessage] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (!user) return;

    // Mencegah respons lama menimpa hasil filter yang lebih baru.
    let cancelled = false;

    setLoadStatus('loading');
    setErrorMessage('');

    bookingsApi
      .listMine({ page, limit: PAGE_LIMIT, status })
      .then((result) => {
        if (cancelled) return;
        setItems(result?.items ?? []);
        setTotal(result?.total ?? 0);
        setLoadStatus('ready');
      })
      .catch((err: any) => {
        if (cancelled) return;
        setErrorMessage(
          err?.response?.data?.message || "Couldn't load your booking history.",
        );
        setLoadStatus('error');
      });

    return () => {
      cancelled = true;
    };
  }, [user, page, status, reloadKey]);

  if (!user) {
    return (
      <LoginRequired
        icon={HistoryIcon}
        title="Log in to see your history"
        description="Your past and upcoming bookings will show up here once you're logged in."
      />
    );
  }

  const activeFilterLabel =
    statusFilters.find((f) => f.value === status)?.label ?? '';

  const changeStatus = (value: string) => {
    setStatus(value);
    setPage(1);
  };

  return (
    <div className="mx-auto max-w-4xl px-5 py-8 md:px-8 md:py-10">
      <div className="mb-6">
        <h1 className="font-display text-3xl font-bold tracking-tight">
          Booking history
        </h1>
        <p className="mt-2 text-sm text-muted">
          Every booking made with your account, newest first.
        </p>
      </div>

      {/* Filter status */}
      <div
        className="mb-5 flex flex-wrap gap-2"
        role="group"
        aria-label="Filter by status"
      >
        {statusFilters.map((f) => (
          <button
            key={f.value}
            type="button"
            aria-pressed={status === f.value}
            onClick={() => changeStatus(f.value)}
            className={clsx(
              'rounded-full px-4 py-2 text-sm font-semibold transition-colors',
              status === f.value
                ? 'bg-primary text-white shadow-sm'
                : 'border border-slate-200 bg-white text-muted hover:border-slate-300 hover:text-ink',
            )}
          >
            {f.label}
          </button>
        ))}
      </div>

      <section className="card p-5 md:p-6">
        {loadStatus === 'loading' ? (
          <div className="space-y-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-20 w-full rounded-xl" />
            ))}
          </div>
        ) : loadStatus === 'error' ? (
          <div className="flex flex-col items-center gap-3 rounded-xl border border-rose-100 bg-rose-50 px-6 py-10 text-center">
            <AlertCircle className="h-6 w-6 text-rose-500" />
            <p className="text-sm text-rose-700">{errorMessage}</p>
            <button
              type="button"
              onClick={() => setReloadKey((k) => k + 1)}
              className="btn-secondary px-4 py-2 text-sm"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Try again
            </button>
          </div>
        ) : items.length === 0 ? (
          <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-6 py-12 text-center">
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-slate-400 shadow-sm">
              <Ticket className="h-5 w-5" />
            </span>

            {status ? (
              <>
                <p className="text-sm font-semibold">
                  No {activeFilterLabel.toLowerCase()} bookings
                </p>
                <button
                  type="button"
                  onClick={() => changeStatus('')}
                  className="btn-secondary mt-2 px-4 py-2 text-sm"
                >
                  Show all bookings
                </button>
              </>
            ) : (
              <>
                <p className="text-sm font-semibold">No bookings yet</p>
                <p className="text-xs text-muted">
                  Bookings you make while logged in will be listed here.
                </p>
                <Link to="/" className="btn-primary mt-2 px-5 py-2.5 text-sm">
                  Search flights
                </Link>
              </>
            )}
          </div>
        ) : (
          <ul className="divide-y divide-slate-100">
            {items.map((pnr) => {
              const sMeta = statusMeta[pnr.status] ?? {
                label: pnr.status,
                className: 'bg-slate-100 text-slate-600',
              };
              const pMeta = paymentStatusMeta[pnr.payment_status] ?? {
                label: pnr.payment_status,
                className: 'text-muted',
              };

              return (
                <li
                  key={pnr.id}
                  className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between sm:gap-6"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="font-display text-lg font-bold tracking-widest">
                        {pnr.booking_code}
                      </span>

                      <button
                        type="button"
                        onClick={() => copy(pnr.booking_code)}
                        aria-label={`Copy booking code ${pnr.booking_code}`}
                        className="flex h-7 w-7 items-center justify-center rounded-full text-slate-400 transition-colors hover:bg-slate-100 hover:text-primary"
                      >
                        {copied === pnr.booking_code ? (
                          <Check className="h-3.5 w-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                      </button>

                      <span
                        className={clsx(
                          'rounded-full px-2.5 py-0.5 text-xs font-semibold',
                          sMeta.className,
                        )}
                      >
                        {sMeta.label}
                      </span>
                    </div>

                    <p className="mt-1 text-xs text-muted">
                      Created {formatDate(pnr.created_at)},{' '}
                      {formatTime(pnr.created_at)}
                    </p>

                    {pnr.expires_at && pnr.status === 'HOLD' && (
                      <p className="mt-1 flex items-center gap-1 text-xs font-medium text-amber-700">
                        <Clock className="h-3 w-3" />
                        Seats held until {formatDate(pnr.expires_at)},{' '}
                        {formatTime(pnr.expires_at)}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end sm:gap-1">
                    <span className="font-display text-lg font-bold tabular-nums">
                      {formatMoney(pnr.total_amount, pnr.currency)}
                    </span>

                    <span
                      className={clsx(
                        'inline-flex items-center gap-1.5 text-xs font-medium',
                        pMeta.className,
                      )}
                    >
                      <span className="h-1.5 w-1.5 rounded-full bg-current" />
                      {pMeta.label}
                    </span>
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        {loadStatus === 'ready' && (
          <Pagination
            page={page}
            total={total}
            limit={PAGE_LIMIT}
            onChange={setPage}
          />
        )}
      </section>
    </div>
  );
};

export default HistoryPage;
