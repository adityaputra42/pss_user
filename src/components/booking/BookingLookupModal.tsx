import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import axios from 'axios';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  Copy,
  LoaderCircle,
  Search,
  Ticket,
  X,
} from 'lucide-react';

import { bookingsApi } from '../../services/api-services';
import type { PNRDetail } from '../../types/api';
import { useCopy } from '../../hooks/useCopy';
import BookingDetail from './BookingDetail';
import { useBookingLookup } from '../../hooks/useBookingLookup';

/** Hanya huruf besar + angka. Spasi dan tanda hubung dari paste dibuang. */
const normalizeCode = (value: string) =>
  value.toUpperCase().replace(/[^A-Z0-9]/g, '');

const describeError = (err: unknown): string => {
  if (axios.isAxiosError(err)) {
    const status = err.response?.status;

    if (status === 404) {
      // Backend sengaja memberi 404 yang sama untuk "tidak ada" dan
      // "bukan milik kamu", jadi pesannya mencakup keduanya.
      return "We couldn't find a booking with that code. Check the code, or log in if the booking was made with an account.";
    }
    if (status === 400) return "That booking code doesn't look right. Check it and try again.";
    if (status === 401) return 'Your login session has expired. Try again, or log in again.';
    if (status === 429) return 'Too many attempts. Wait a moment, then try again.';
    if (!err.response) return "Couldn't reach the server. Check your connection and try again.";

    return err.response.data?.message || 'Something went wrong. Try again.';
  }
  return 'Something went wrong. Try again.';
};

const BookingLookupModal: React.FC = () => {
  const open = useBookingLookup((s) => s.open);
  const initialCode = useBookingLookup((s) => s.initialCode);
  const hide = useBookingLookup((s) => s.hide);

  const { copied, copy } = useCopy();

  const [code, setCode] = useState('');
  const [booking, setBooking] = useState<PNRDetail | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const inputRef = useRef<HTMLInputElement>(null);
  // Mencegah respons lama menimpa pencarian yang lebih baru / modal yang sudah ditutup.
  const requestId = useRef(0);

  const search = useCallback(async (raw: string) => {
    const normalized = normalizeCode(raw);

    if (!normalized) {
      setError('Enter your booking code.');
      return;
    }

    const id = ++requestId.current;
    setLoading(true);
    setError('');

    try {
      const result = await bookingsApi.getByCode(normalized);
      if (id !== requestId.current) return;

      if (!result) {
        setError(describeError(null));
        return;
      }
      setBooking(result);
    } catch (err) {
      if (id !== requestId.current) return;
      setError(describeError(err));
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  }, []);

  // Setiap kali dibuka: mulai bersih, dan langsung cari kalau ada kode awal.
  useEffect(() => {
    if (!open) return;

    const start = normalizeCode(initialCode);
    setCode(start);
    setBooking(null);
    setError('');
    setLoading(false);

    if (start) void search(start);
  }, [open, initialCode, search]);

  // Tutup: Escape, kunci scroll halaman, batalkan request yang sedang jalan.
  useEffect(() => {
    if (!open) return;

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') hide();
    };
    document.addEventListener('keydown', onKey);

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = previousOverflow;
      requestId.current++;
    };
  }, [open, hide]);

  // Fokus ke input saat form tampil.
  useEffect(() => {
    if (open && !booking && !loading) inputRef.current?.focus();
  }, [open, booking, loading]);

  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    void search(code);
  };

  const reset = () => {
    requestId.current++;
    setBooking(null);
    setError('');
    setLoading(false);
  };

  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          key="booking-lookup"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
          className="fixed inset-0 z-100 flex items-end justify-center sm:items-center sm:p-4"
        >
          <div
            className="absolute inset-0 bg-ink/50 backdrop-blur-sm"
            onClick={hide}
            aria-hidden
          />

          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="booking-lookup-title"
            initial={{ opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.98 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className="relative flex max-h-[92vh] w-full flex-col overflow-hidden rounded-t-2xl border border-border/50 bg-surface shadow-card sm:max-w-2xl sm:rounded-xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
              <div className="flex min-w-0 items-center gap-3">
                {booking && (
                  <button
                    type="button"
                    onClick={reset}
                    aria-label="Search another booking"
                    title="Search another booking"
                    className="btn-ghost -ml-2 h-9 w-9 shrink-0 p-0!"
                  >
                    <ArrowLeft className="h-4 w-4" />
                  </button>
                )}

                <div className="min-w-0">
                  <h3
                    id="booking-lookup-title"
                    className="font-display text-lg font-bold leading-tight text-ink"
                  >
                    {booking ? 'Booking details' : 'Find your booking'}
                  </h3>

                  {booking && (
                    <button
                      type="button"
                      onClick={() => copy(booking.booking_code)}
                      title="Copy booking code"
                      className="mt-0.5 inline-flex items-center gap-1.5 text-sm font-semibold tracking-widest text-primary"
                    >
                      {booking.booking_code}
                      {copied === booking.booking_code ? (
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="h-3.5 w-3.5 opacity-60" />
                      )}
                    </button>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={hide}
                aria-label="Close"
                className="btn-ghost h-9 w-9 shrink-0 p-0!"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Body */}
            <div className="overflow-y-auto px-5 py-5">
              {booking ? (
                <BookingDetail booking={booking} />
              ) : (
                <form onSubmit={submit} noValidate>
                  <p className="mb-4 text-sm text-muted">
                    Enter the booking code from your e-ticket or confirmation.
                    No account needed.
                  </p>

                  <label
                    htmlFor="booking-code"
                    className="mb-1.5 block text-[11px] font-medium uppercase tracking-wide text-muted"
                  >
                    Booking code
                  </label>

                  <div className="field-shell">
                    <Ticket className="h-4 w-4 shrink-0 text-slate-400" />
                    <input
                      id="booking-code"
                      ref={inputRef}
                      value={code}
                      onChange={(e) => {
                        setCode(normalizeCode(e.target.value));
                        setError('');
                      }}
                      maxLength={12}
                      placeholder="e.g. JD8BHN"
                      autoComplete="off"
                      autoCapitalize="characters"
                      spellCheck={false}
                      aria-invalid={!!error}
                      aria-describedby={error ? 'booking-code-error' : undefined}
                      className="input-field font-semibold uppercase tracking-widest"
                    />
                  </div>

                  {error && (
                    <p
                      id="booking-code-error"
                      role="alert"
                      className="mt-3 flex items-start gap-2 rounded-lg border border-rose-100 bg-rose-50 p-3 text-sm text-rose-700"
                    >
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                      {error}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={loading || !code}
                    className="btn-primary mt-5 w-full"
                  >
                    {loading ? (
                      <LoaderCircle className="h-4 w-4 animate-spin" />
                    ) : (
                      <Search className="h-4 w-4" />
                    )}
                    {loading ? 'Searching…' : 'Find booking'}
                  </button>
                </form>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
};

export default BookingLookupModal;
