import { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import clsx from 'clsx';
import {
  AlertCircle,
  Wallet,
  CreditCard,
  PlusCircle,
  Ticket,
  Clock,
  Copy,
  Check,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

import type {
  Itinerary,
  PassengerFormInput,
  SelectedAncillary,
} from '../../types/api';
import { paymentsApi, walletApi } from '../../services/api-services';
import { formatMoney, formatDate, formatTime } from '../../utils/format';
import { useBookingFlow } from '../../hooks/useBookingFlow';
import { useAuth } from '../../hooks/useAuth';
import StepFooter from './StepFooter';

interface PaymentStepProps {
  outbound: Itinerary;
  outboundFareClassId: number;
  ret: Itinerary | null;
  returnFareClassId: number | null;
  passengers: PassengerFormInput[];
  ancillarySelections: SelectedAncillary[];
}
/** Sisa waktu (ms) sampai tanggal target; null kalau tanggal tidak ada / tidak valid. */
const useCountdown = (value?: string | Date | null) => {
  const target = value
    ? (value instanceof Date ? value : new Date(value)).getTime()
    : NaN;

  const valid = Number.isFinite(target);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!valid) return;

    const id = setInterval(() => setNow(Date.now()), 1000);

    return () => clearInterval(id);
  }, [valid]);

  return valid ? Math.max(0, target - now) : null;
};

const formatRemaining = (ms: number) => {
  const total = Math.floor(ms / 1000);
  const h = Math.floor(total / 3600);
  const m = String(Math.floor((total % 3600) / 60)).padStart(2, '0');
  const s = String(total % 60).padStart(2, '0');
  return h > 0 ? `${h}:${m}:${s}` : `${m}:${s}`;
};

interface MethodCardProps {
  active: boolean;
  disabled?: boolean;
  onClick?: () => void;
  icon: LucideIcon;
  title: string;
  subtitle: string;
}

const MethodCard: React.FC<MethodCardProps> = ({
  active,
  disabled,
  onClick,
  icon: Icon,
  title,
  subtitle,
}) => (
  <button
    type="button"
    onClick={onClick}
    disabled={disabled}
    aria-pressed={active}
    className={clsx(
      'relative flex items-start gap-3 rounded-xl border-2 p-4 text-left transition-all',
      active
        ? 'border-primary bg-primary-soft shadow-sm'
        : 'border-slate-200 bg-white hover:border-primary/40',
      disabled && 'cursor-not-allowed opacity-50 hover:border-slate-200',
    )}
  >
    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-primary shadow-sm">
      <Icon className="h-4 w-4" />
    </span>
    <div className="pr-7">
      <div className="text-sm font-semibold">{title}</div>
      <div className="mt-0.5 text-xs text-muted">{subtitle}</div>
    </div>
    <span
      className={clsx(
        'absolute right-3.5 top-3.5 flex h-5 w-5 items-center justify-center rounded-full border-2 transition-colors',
        active
          ? 'border-primary bg-primary text-white'
          : 'border-slate-300 bg-white',
      )}
    >
      {active && <Check className="h-3 w-3" />}
    </span>
  </button>
);

const PaymentStep: React.FC<PaymentStepProps> = ({
  outbound,
  outboundFareClassId,
  ret,
  returnFareClassId,
  passengers,
  ancillarySelections,
}) => {
  const navigate = useNavigate();
  const pnr = useBookingFlow((s) => s.pnr);
  const reset = useBookingFlow((s) => s.reset);

  const user = useAuth((s) => s.user);
  const [paymentMethod, setPaymentMethod] = useState<'DOKU_VA' | 'BALANCE'>(
    'DOKU_VA',
  );
  const [balance, setBalance] = useState<string | null>(null);
  const [balanceStatus, setBalanceStatus] = useState<
    'loading' | 'ready' | 'error'
  >('loading');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [insufficientBalance, setInsufficientBalance] = useState(false);
  const [copied, setCopied] = useState(false);

  const remainingMs = useCountdown(pnr?.hold_expires_at);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    setBalanceStatus('loading');
    walletApi
      .getBalance()
      .then((b) => {
        if (cancelled) return;
        setBalance(b?.balance ?? '0');
        setBalanceStatus('ready');
      })
      .catch(() => {
        if (!cancelled) setBalanceStatus('error');
      });
    return () => {
      cancelled = true;
    };
  }, [user]);

  useEffect(() => {
    if (!pnr) navigate('/', { replace: true });
  }, [pnr, navigate]);

  const outboundFare = outbound.fares.find(
    (f) => f.fare_class_id === outboundFareClassId,
  )!;
  const returnFare =
    ret && returnFareClassId
      ? ret.fares.find((f) => f.fare_class_id === returnFareClassId)
      : null;

  const fareTotal = (prices: Record<string, string>) =>
    passengers.reduce((sum, p) => sum + Number(prices[p.passenger_type] ?? 0), 0);

  const ticketTotal =
    fareTotal(outboundFare.prices) +
    (returnFare ? fareTotal(returnFare.prices) : 0);
  const ancillaryTotal = ancillarySelections.reduce(
    (sum, s) => sum + Number(s.unitPrice) * s.quantity,
    0,
  );
  const grandTotal = ticketTotal + ancillaryTotal;
  const currency = outboundFare.currency;
  const hasEnoughBalance =
    balanceStatus === 'ready' && balance !== null && Number(balance) >= grandTotal;

  if (!pnr) return null;

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(pnr.booking_code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard bisa diblokir browser; abaikan */
    }
  };

  const pay = async () => {
    setSubmitting(true);
    setError('');
    setInsufficientBalance(false);
    try {
      const payment = await paymentsApi.createPayment({
        pnr_id: pnr.id,
        payment_method: paymentMethod,
      });
      navigate('/confirmation', { state: { payment } });
    } catch (err: any) {
      const status = err?.response?.status;
      const message =
        err?.response?.data?.message ||
        err?.message ||
        'Something went wrong -- please try again.';

      if (status === 402) {
        setInsufficientBalance(true);
        setPaymentMethod('DOKU_VA');
      }
      setError(message);
    } finally {
      setSubmitting(false);
    }
  };

  const abandonAndGoHome = () => {
    const ok = window.confirm(
      `Leave without paying? Booking ${pnr.booking_code} stays on hold until it expires, but you won't be able to return to it here unless you saved the code.`,
    );
    if (!ok) return;
    reset();
    navigate('/');
  };

  const balanceSubtitle =
    balanceStatus === 'loading'
      ? 'Checking balance…'
      : balanceStatus === 'error'
        ? "Couldn't load your balance"
        : `${formatMoney(balance ?? '0')} available`;

  return (
    <div className="space-y-4">
      {/* ================= BOOKING ================= */}
      <div className="card p-5 md:p-6">
        <h3 className="mb-4 font-display font-bold">Your booking</h3>

        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-primary-soft text-primary">
              <Ticket className="h-4 w-4" />
            </span>
            <div>
              <div className="text-xs text-muted">Booking code</div>
              <div className="flex items-center gap-2">
                <span className="font-display text-lg font-bold tracking-widest">
                  {pnr.booking_code}
                </span>
                <button
                  type="button"
                  onClick={copyCode}
                  aria-label="Copy booking code"
                  className="flex h-7 w-7 items-center justify-center rounded-full text-slate-400 transition-colors hover:bg-slate-100 hover:text-primary"
                >
                  {copied ? (
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                </button>
              </div>
            </div>
          </div>

          <span className="rounded-full border border-amber-100 bg-amber-50 px-3 py-1 text-[11px] font-semibold uppercase tracking-wide text-amber-700">
            {pnr.status}
          </span>
        </div>

        {remainingMs !== null && pnr.hold_expires_at && (
          <div
            className={clsx(
              'mt-4 flex items-start gap-2.5 rounded-lg border p-3 text-xs',
              remainingMs > 0
                ? 'border-amber-100 bg-amber-50 text-amber-800'
                : 'border-rose-100 bg-rose-50 text-rose-700',
            )}
          >
            <Clock className="mt-0.5 h-4 w-4 shrink-0" />
            <div>
              {remainingMs > 0 ? (
                <>
                  Your seats are held for{' '}
                  <span className="font-bold tabular-nums">
                    {formatRemaining(remainingMs)}
                  </span>{' '}
                  (until {formatDate(pnr.hold_expires_at)} ·{' '}
                  {formatTime(pnr.hold_expires_at)}). Complete payment before
                  then.
                </>
              ) : (
                <>
                  This hold has expired, so payment may be rejected. If it is,
                  start a new search.
                </>
              )}
            </div>
          </div>
        )}

        <dl className="mt-4 space-y-2 border-t border-slate-100 pt-4 text-sm">
          <div className="flex items-center justify-between">
            <dt className="text-muted">
              Tickets ({passengers.length} passenger
              {passengers.length > 1 ? 's' : ''})
            </dt>
            <dd className="font-medium">{formatMoney(ticketTotal, currency)}</dd>
          </div>
          {ancillaryTotal > 0 && (
            <div className="flex items-center justify-between">
              <dt className="text-muted">Extras</dt>
              <dd className="font-medium">
                {formatMoney(ancillaryTotal, currency)}
              </dd>
            </div>
          )}
          <div className="flex items-center justify-between border-t border-slate-100 pt-3">
            <dt className="font-display font-bold">Amount due</dt>
            <dd className="font-display text-lg font-bold text-primary">
              {formatMoney(grandTotal, currency)}
            </dd>
          </div>
        </dl>
      </div>

      {/* ================= METHOD ================= */}
      <div className="card p-5 md:p-6">
        <h3 className="mb-4 font-display font-bold">Pay with</h3>

        {user ? (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <MethodCard
              active={paymentMethod === 'DOKU_VA'}
              onClick={() => setPaymentMethod('DOKU_VA')}
              icon={CreditCard}
              title="Virtual account"
              subtitle="Pay via bank transfer (DOKU)"
            />
            <MethodCard
              active={paymentMethod === 'BALANCE'}
              disabled={!hasEnoughBalance}
              onClick={() => hasEnoughBalance && setPaymentMethod('BALANCE')}
              icon={Wallet}
              title="Wallet balance"
              subtitle={balanceSubtitle}
            />
          </div>
        ) : (
          <MethodCard
            active
            icon={CreditCard}
            title="Virtual account"
            subtitle="Pay via bank transfer (DOKU)"
          />
        )}

        {user && balanceStatus === 'ready' && !hasEnoughBalance && (
          <p className="mt-3 flex items-center gap-1.5 text-xs text-muted">
            <PlusCircle className="h-3.5 w-3.5 shrink-0" />
            <span>
              Not enough balance to cover {formatMoney(grandTotal)}.{' '}
              <Link to="/wallet" className="font-semibold text-primary underline">
                Top up first
              </Link>
              , or pay via virtual account.
            </span>
          </p>
        )}
        {!user && (
          <p className="mt-3 text-xs text-muted">
            <Link to="/login" className="font-semibold text-primary underline">
              Log in
            </Link>{' '}
            to pay from your wallet balance instead.
          </p>
        )}
      </div>

      {error && (
        <div
          role="alert"
          className="flex gap-2.5 rounded-lg border border-rose-100 bg-rose-50 p-4"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-500" />
          <div className="text-sm text-rose-700">
            {insufficientBalance ? (
              <>
                Your balance wasn't enough to cover this payment, so your
                booking is still on hold, unpaid.{' '}
                <Link to="/wallet" className="font-semibold underline">
                  Top up
                </Link>
                , or press &ldquo;Pay&rdquo; again to pay via virtual account
                instead -- your seats are still held.
              </>
            ) : (
              error
            )}
          </div>
        </div>
      )}

      <StepFooter
        onBack={abandonAndGoHome}
        backLabel="Back to home"
        onNext={pay}
        nextLabel={`Pay ${formatMoney(grandTotal, currency)}`}
        loading={submitting}
        loadingLabel="Processing…"
      />
    </div>
  );
};

export default PaymentStep;
