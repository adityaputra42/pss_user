import { useCallback, useEffect, useState } from 'react';
import clsx from 'clsx';
import {
  AlertCircle,
  ArrowDownLeft,
  ArrowUpRight,
  Check,
  CheckCircle2,
  Copy,
  Loader2,
  Plus,
  Receipt,
  RotateCcw,
  Wallet as WalletIcon,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

import { useAuth } from '../hooks/useAuth';
import { useCopy } from '../hooks/useCopy';
import { walletApi } from '../services/api-services';
import type { TopupResult, WalletTransaction } from '../types/api';
import { formatDate, formatMoney, formatTime } from '../utils/format';
import FadeIn from '../components/animations/FadeIn';
import BounceButton from '../components/animations/BounceButton';
import Skeleton from '../components/animations/Skeleton';
import LoginRequired from '../components/common/LoginRequired';
import Pagination from '../components/common/Pagination';

const POLL_INTERVAL_MS = 5000;
const PAGE_LIMIT = 10;
const PRESETS = [50000, 100000, 250000, 500000, 1000000];
const FINAL_TOPUP_STATUSES = ['PAID', 'FAILED', 'EXPIRED'];

type LoadStatus = 'loading' | 'ready' | 'error';

interface TxMeta {
  label: string;
  icon: LucideIcon;
  direction: 'in' | 'out' | 'neutral';
}

const typeMeta: Record<string, TxMeta> = {
  TOPUP: { label: 'Top up', icon: ArrowDownLeft, direction: 'in' },
  REFUND_CREDIT: { label: 'Refund', icon: ArrowDownLeft, direction: 'in' },
  PAYMENT_DEBIT: { label: 'Payment', icon: ArrowUpRight, direction: 'out' },
  // Arah adjustment mengikuti perilaku lama (dianggap pengurangan).
  ADJUSTMENT: { label: 'Adjustment', icon: ArrowUpRight, direction: 'out' },
};

/** "Payment for PNR AB12CD (PAY-AB12CD-123)" -> judul + kode referensi terpisah. */
const splitDescription = (text?: string | null) => {
  if (!text) return { main: '', ref: '' };
  const match = text.match(/^(.*?)\s*\(([^()]+)\)\s*$/);
  return match ? { main: match[1], ref: match[2] } : { main: text, ref: '' };
};

const WalletPage: React.FC = () => {
  const user = useAuth((s) => s.user);
  const { copied, copy } = useCopy();

  // Naik setiap kali data perlu dimuat ulang (retry, atau top up berhasil).
  const [refreshKey, setRefreshKey] = useState(0);

  /* ---------------- balance ---------------- */

  const [balance, setBalance] = useState<{
    balance: string;
    currency: string;
  } | null>(null);
  const [balanceStatus, setBalanceStatus] = useState<LoadStatus>('loading');

  useEffect(() => {
    if (!user) return;
    let cancelled = false;

    setBalanceStatus('loading');
    walletApi
      .getBalance()
      .then((result) => {
        if (cancelled) return;
        setBalance(result);
        setBalanceStatus('ready');
      })
      .catch(() => {
        if (!cancelled) setBalanceStatus('error');
      });

    return () => {
      cancelled = true;
    };
  }, [user, refreshKey]);

  /* ---------------- transactions ---------------- */

  const [transactions, setTransactions] = useState<WalletTransaction[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [txStatus, setTxStatus] = useState<LoadStatus>('loading');

  useEffect(() => {
    if (!user) return;
    let cancelled = false;

    setTxStatus('loading');
    walletApi
      .listTransactions(page, PAGE_LIMIT)
      .then((result) => {
        if (cancelled) return;
        setTransactions(result?.items ?? []);
        setTotal(result?.total ?? 0);
        setTxStatus('ready');
      })
      .catch(() => {
        if (!cancelled) setTxStatus('error');
      });

    return () => {
      cancelled = true;
    };
  }, [user, page, refreshKey]);

  /* ---------------- top up ---------------- */

  const [amount, setAmount] = useState(''); // hanya digit
  const [submitting, setSubmitting] = useState(false);
  const [topupError, setTopupError] = useState('');
  const [activeTopup, setActiveTopup] = useState<TopupResult | null>(null);
  const [topupStatus, setTopupStatus] = useState('PENDING');

  const refreshAll = useCallback(() => {
    setPage(1);
    setRefreshKey((k) => k + 1);
  }, []);

  useEffect(() => {
    if (!activeTopup) return;

    let cancelled = false;
    let timer: ReturnType<typeof setInterval> | undefined;

    const poll = async () => {
      try {
        const status = await walletApi.getTopupStatus(activeTopup.topup_code);
        if (cancelled || !status) return;

        setTopupStatus(status.status);

        if (FINAL_TOPUP_STATUSES.includes(status.status)) {
          if (timer) clearInterval(timer);
          if (status.status === 'PAID') refreshAll();
        }
      } catch {
        // Gagal sesaat: coba lagi di putaran berikutnya.
      }
    };

    poll();
    timer = setInterval(poll, POLL_INTERVAL_MS);

    return () => {
      cancelled = true;
      if (timer) clearInterval(timer);
    };
  }, [activeTopup, refreshAll]);

  if (!user) {
    return (
      <LoginRequired
        icon={WalletIcon}
        title="Log in to see your wallet"
        description="Top up and pay for bookings with your balance once you're logged in."
      />
    );
  }

  const displayAmount = amount ? Number(amount).toLocaleString('id-ID') : '';

  const submitTopup = async (e: React.FormEvent) => {
    e.preventDefault();
    setTopupError('');

    const value = Number(amount);
    if (!value || value <= 0) {
      setTopupError('Enter an amount greater than zero.');
      return;
    }

    setSubmitting(true);
    try {
      const result = await walletApi.topup({ amount: value });
      if (!result) throw new Error('Something went wrong.');
      setActiveTopup(result);
      setTopupStatus('PENDING');
      setAmount('');
    } catch (err: any) {
      setTopupError(
        err?.response?.data?.message || err?.message || 'Could not start top up.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const resetTopup = () => {
    setActiveTopup(null);
    setTopupStatus('PENDING');
  };

  const isPaid = topupStatus === 'PAID';
  const isDead = topupStatus === 'FAILED' || topupStatus === 'EXPIRED';

  return (
    <div className="mx-auto max-w-5xl px-5 py-8 md:px-8 md:py-10">
      <div className="mb-8">
        <h1 className="font-display text-3xl font-bold tracking-tight">
          My wallet
        </h1>
        <p className="mt-2 max-w-xl text-sm text-muted">
          Top up your balance and use it to pay for bookings instantly, with no
          bank redirect.
        </p>
      </div>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[360px_minmax(0,1fr)]">
        {/* ================= KIRI: saldo + top up ================= */}
        <div className="space-y-6 lg:sticky lg:top-24">
          {/* Saldo */}
          <section
            aria-label="Balance"
            className="rounded-2xl bg-primary p-6 text-white"
            style={{ boxShadow: 'var(--shadow-card)' }}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <p className="text-sm text-white/70">Available balance</p>

                <div className="mt-1.5 min-h-10 font-display text-3xl font-bold tabular-nums">
                  {balance ? (
                    <span
                      className={clsx(
                        'transition-opacity',
                        balanceStatus === 'loading' && 'opacity-60',
                      )}
                    >
                      {formatMoney(balance.balance, balance.currency)}
                    </span>
                  ) : balanceStatus === 'error' ? (
                    <span className="text-lg font-semibold">Unavailable</span>
                  ) : (
                    <Loader2 className="h-6 w-6 animate-spin" />
                  )}
                </div>
              </div>

              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/15">
                <WalletIcon className="h-5 w-5" />
              </span>
            </div>

            {balanceStatus === 'error' && (
              <button
                type="button"
                onClick={() => setRefreshKey((k) => k + 1)}
                className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3.5 py-1.5 text-xs font-semibold transition-colors hover:bg-white/25"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Couldn't load your balance. Try again
              </button>
            )}
          </section>

          {/* Top up */}
          <section className="card p-5 md:p-6">
            <h2 className="font-display font-bold">Top up</h2>
            <p className="mb-5 mt-1 text-xs text-muted">
              Pay by virtual account. Your balance updates automatically once
              the payment is received.
            </p>

            {activeTopup ? (
              <FadeIn>
                <div className="space-y-4">
                  {isPaid ? (
                    <div
                      role="status"
                      className="flex items-start gap-2.5 rounded-xl border border-emerald-100 bg-emerald-50 p-4 text-sm text-emerald-800"
                    >
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                      <span>
                        Top up of{' '}
                        <b>{formatMoney(activeTopup.amount, activeTopup.currency)}</b>{' '}
                        received. Your balance has been updated.
                      </span>
                    </div>
                  ) : isDead ? (
                    <div
                      role="alert"
                      className="flex items-start gap-2.5 rounded-xl border border-rose-100 bg-rose-50 p-4 text-sm text-rose-700"
                    >
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                      <span>
                        {topupStatus === 'EXPIRED'
                          ? 'This top up expired, so the virtual account no longer accepts payment. Start a new one to continue.'
                          : 'This top up failed. Start a new one to try again.'}
                      </span>
                    </div>
                  ) : (
                    <>
                      <div className="rounded-xl bg-primary-soft p-4">
                        <p className="text-xs text-muted">
                          Virtual account number
                        </p>

                        <div className="mt-1 flex items-center justify-between gap-3">
                          <span className="break-all font-display text-xl font-bold tracking-wider tabular-nums">
                            {activeTopup.virtual_account_no}
                          </span>

                          <button
                            type="button"
                            onClick={() => copy(activeTopup.virtual_account_no)}
                            aria-label="Copy virtual account number"
                            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-primary shadow-sm transition-colors hover:bg-slate-50"
                          >
                            {copied === activeTopup.virtual_account_no ? (
                              <Check className="h-4 w-4 text-emerald-600" />
                            ) : (
                              <Copy className="h-4 w-4" />
                            )}
                          </button>
                        </div>
                      </div>

                      <dl className="space-y-2 text-sm">
                        <div className="flex items-center justify-between">
                          <dt className="text-muted">Amount</dt>
                          <dd className="font-semibold">
                            {formatMoney(activeTopup.amount, activeTopup.currency)}
                          </dd>
                        </div>
                        <div className="flex items-center justify-between">
                          <dt className="text-muted">Pay before</dt>
                          <dd className="font-semibold">
                            {formatDate(activeTopup.expired_at)},{' '}
                            {formatTime(activeTopup.expired_at)}
                          </dd>
                        </div>
                      </dl>

                      <p
                        role="status"
                        className="flex items-center gap-2 text-xs text-muted"
                      >
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        Waiting for payment. This page updates automatically.
                      </p>
                    </>
                  )}

                  <button
                    type="button"
                    onClick={resetTopup}
                    className="btn-secondary w-full py-2.5 text-sm"
                  >
                    {isPaid
                      ? 'Top up again'
                      : isDead
                        ? 'Start a new top up'
                        : 'Start a different top up'}
                  </button>
                </div>
              </FadeIn>
            ) : (
              <form onSubmit={submitTopup} className="space-y-4" noValidate>
                <div className="field-shell min-h-16">
                  <div className="min-w-0 flex-1">
                    <label
                      htmlFor="topup-amount"
                      className="block text-[11px] font-medium uppercase tracking-wide text-muted"
                    >
                      Amount
                    </label>

                    <div className="flex items-center gap-1.5">
                      <span className="text-sm font-semibold text-muted">Rp</span>
                      <input
                        id="topup-amount"
                        type="text"
                        inputMode="numeric"
                        autoComplete="off"
                        value={displayAmount}
                        onChange={(e) => {
                          setTopupError('');
                          setAmount(
                            e.target.value
                              .replace(/\D/g, '')
                              .replace(/^0+/, '')
                              .slice(0, 12),
                          );
                        }}
                        placeholder="100.000"
                        className="input-field font-semibold tabular-nums"
                      />
                    </div>
                  </div>
                </div>

                <div
                  className="flex flex-wrap gap-2"
                  role="group"
                  aria-label="Quick amounts"
                >
                  {PRESETS.map((value) => {
                    const active = amount === String(value);
                    return (
                      <button
                        key={value}
                        type="button"
                        aria-pressed={active}
                        onClick={() => {
                          setTopupError('');
                          setAmount(String(value));
                        }}
                        className={clsx(
                          'rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors',
                          active
                            ? 'bg-primary text-white'
                            : 'border border-slate-200 bg-white text-muted hover:border-slate-300 hover:text-ink',
                        )}
                      >
                        {formatMoney(value, 'IDR')}
                      </button>
                    );
                  })}
                </div>

                {topupError && (
                  <p role="alert" className="text-sm text-rose-600">
                    {topupError}
                  </p>
                )}

                <BounceButton
                  type="submit"
                  disabled={submitting || !amount}
                  className="btn-primary h-12 w-full"
                >
                  {submitting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <>
                      <Plus className="h-4 w-4" /> Top up via virtual account
                    </>
                  )}
                </BounceButton>
              </form>
            )}
          </section>
        </div>

        {/* ================= KANAN: riwayat ================= */}
        <section className="card min-w-0 p-5 md:p-6">
          <h2 className="mb-1 font-display font-bold">Transaction history</h2>
          <p className="mb-4 text-xs text-muted">Newest first.</p>

          {txStatus === 'loading' ? (
            <div className="space-y-3">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-14 w-full rounded-lg" />
              ))}
            </div>
          ) : txStatus === 'error' ? (
            <div className="flex flex-col items-center gap-3 rounded-xl border border-rose-100 bg-rose-50 px-6 py-10 text-center">
              <AlertCircle className="h-6 w-6 text-rose-500" />
              <p className="text-sm text-rose-700">
                Couldn't load your transactions.
              </p>
              <button
                type="button"
                onClick={() => setRefreshKey((k) => k + 1)}
                className="btn-secondary px-4 py-2 text-sm"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Try again
              </button>
            </div>
          ) : transactions.length === 0 ? (
            <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-6 py-12 text-center">
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-slate-400 shadow-sm">
                <Receipt className="h-5 w-5" />
              </span>
              <p className="text-sm font-semibold">No transactions yet</p>
              <p className="text-xs text-muted">
                Top ups, payments and refunds will show up here.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {transactions.map((t) => {
                const meta: TxMeta = typeMeta[t.type] ?? {
                  label: t.type,
                  icon: Receipt,
                  direction: 'neutral',
                };
                const Icon = meta.icon;
                const { main, ref } = splitDescription(t.description);
                const sign =
                  meta.direction === 'in' ? '+' : meta.direction === 'out' ? '-' : '';

                return (
                  <li
                    key={t.id}
                    className="flex items-center gap-3 py-3.5 first:pt-0 last:pb-0"
                  >
                    <span
                      className={clsx(
                        'flex h-10 w-10 shrink-0 items-center justify-center rounded-full',
                        meta.direction === 'in'
                          ? 'bg-emerald-50 text-emerald-600'
                          : 'bg-slate-100 text-slate-600',
                      )}
                    >
                      <Icon className="h-4 w-4" />
                    </span>

                    <div className="min-w-0 flex-1">
                      <p
                        className="truncate text-sm font-semibold"
                        title={t.description || meta.label}
                      >
                        {main || meta.label}
                      </p>
                      <p className="truncate text-xs text-muted">
                        {formatDate(t.created_at)}, {formatTime(t.created_at)}
                        {ref && (
                          <span className="hidden sm:inline"> · {ref}</span>
                        )}
                      </p>
                    </div>

                    <p
                      className={clsx(
                        'shrink-0 text-sm font-semibold tabular-nums',
                        meta.direction === 'in' ? 'text-emerald-600' : 'text-ink',
                      )}
                    >
                      {sign}
                      {formatMoney(t.amount)}
                    </p>
                  </li>
                );
              })}
            </ul>
          )}

          {txStatus === 'ready' && (
            <Pagination
              page={page}
              total={total}
              limit={PAGE_LIMIT}
              onChange={setPage}
            />
          )}
        </section>
      </div>
    </div>
  );
};

export default WalletPage;
