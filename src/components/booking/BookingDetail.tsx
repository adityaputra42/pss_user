import clsx from 'clsx';
import {
  Armchair,
  Clock,
  Info,
  Mail,
  Phone,
  PlaneTakeoff,
  User,
} from 'lucide-react';

import type { PNRDetail, SegmentDetail } from '../../types/api';
import { formatDate, formatMoney, formatTime } from '../../utils/format';
import {
  flightStatusMeta,
  metaOf,
  passengerTypeLabel,
  paymentStatusMeta,
  statusMeta,
} from '../../utils/booking-status';

interface BookingDetailProps {
  booking: PNRDetail;
}

const Pill: React.FC<{ className?: string; children: React.ReactNode }> = ({
  className,
  children,
}) => (
  <span
    className={clsx(
      'inline-flex shrink-0 items-center rounded-full px-2.5 py-0.5 text-xs font-semibold',
      className,
    )}
  >
    {children}
  </span>
);

const SectionTitle: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <h4 className="mb-2.5 font-body text-[11px] font-medium uppercase tracking-wide text-muted">
    {children}
  </h4>
);

const legLabels = (booking: PNRDetail): string[] => {
  const roundTrip = booking.trip_type?.toUpperCase() === 'ROUND_TRIP';
  let returning = false;

  return booking.segments.map((segment) => {
    if (roundTrip && !returning && segment.departure === booking.arrival) {
      returning = true;
    }
    return returning ? 'Return' : 'Departing';
  });
};

const SegmentCard: React.FC<{ segment: SegmentDetail; label: string }> = ({
  segment,
  label,
}) => {
  const segmentMeta = metaOf(statusMeta, segment.status);
  const showFlightStatus =
    segment.flight_status && segment.flight_status !== 'SCHEDULED';
  const flightMeta = metaOf(flightStatusMeta, segment.flight_status);

  return (
    <li className="rounded-xl border border-border/60 bg-surface-soft p-4">
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <div className="flex min-w-0 items-center gap-2 text-xs text-muted">
          <PlaneTakeoff className="h-3.5 w-3.5 shrink-0 text-primary" />
          <span className="font-semibold text-ink">{label}</span>
          <span aria-hidden>·</span>
          <span className="truncate">
            {segment.flight_number} · {formatDate(segment.departure_time)}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {showFlightStatus && (
            <Pill className={flightMeta.className}>{flightMeta.label}</Pill>
          )}
          {segment.status !== 'BOOKED' && (
            <Pill className={segmentMeta.className}>{segmentMeta.label}</Pill>
          )}
        </div>
      </div>

      <div className="mt-3 grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3">
        <div className="min-w-0">
          <p className="font-display text-2xl font-bold leading-none text-ink">
            {formatTime(segment.departure_time)}
          </p>
          <p className="mt-1.5 text-sm font-semibold text-ink">
            {segment.departure}
            <span className="font-normal text-muted"> · {segment.departure_city}</span>
          </p>
          <p className="truncate text-xs text-muted" title={segment.departure_name}>
            {segment.departure_name}
          </p>
        </div>

        <div className="flex flex-col items-center text-slate-300" aria-hidden>
          <span className="h-px w-8 bg-current sm:w-14" />
          <PlaneTakeoff className="my-1 h-4 w-4 text-primary" />
          <span className="h-px w-8 bg-current sm:w-14" />
        </div>

        <div className="min-w-0 text-right">
          <p className="font-display text-2xl font-bold leading-none text-ink">
            {formatTime(segment.arrival_time)}
          </p>
          <p className="mt-1.5 text-sm font-semibold text-ink">
            {segment.arrival}
            <span className="font-normal text-muted"> · {segment.arrival_city}</span>
          </p>
          <p className="truncate text-xs text-muted" title={segment.arrival_name}>
            {segment.arrival_name}
          </p>
        </div>
      </div>
    </li>
  );
};

const BookingDetail: React.FC<BookingDetailProps> = ({ booking }) => {
  const status = metaOf(statusMeta, booking.status);
  const payment = metaOf(paymentStatusMeta, booking.payment_status);

  const segments = booking.segments ?? [];
  const passengers = booking.passengers ?? [];
  const seats = booking.seats ?? [];
  const ancillaries = booking.ancillaries ?? [];
  const labels = legLabels(booking);

  const holdExpiry = booking.hold_expires_at
    ? new Date(booking.hold_expires_at)
    : null;
  const holdActive =
    booking.status === 'HOLD' &&
    booking.payment_status !== 'PAID' &&
    holdExpiry !== null &&
    !Number.isNaN(holdExpiry.getTime()) &&
    holdExpiry.getTime() > Date.now();

  const seatFor = (passengerId: number, segmentId: number) =>
    seats.find((s) => s.passenger_id === passengerId && s.segment_id === segmentId)
      ?.seat_number;

  const passengerName = (id?: number) => {
    const p = passengers.find((x) => x.id === id);
    return p ? [p.first_name, p.last_name].filter(Boolean).join(' ') : null;
  };

  // Backend menyamarkan kontak untuk non-pemilik (mis. "a*****@mail.com").
  const masked = /\*/.test(`${booking.contact_email ?? ''}${booking.contact_phone ?? ''}`);

  return (
    <div className="space-y-6">
      {/* Ringkasan */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Pill className={status.className}>{status.label}</Pill>
          <span className={clsx('text-xs font-semibold', payment.className)}>
            {payment.label}
          </span>
        </div>

        <div className="text-right">
          <p className="text-[11px] font-medium uppercase tracking-wide text-muted">
            Total
          </p>
          <p className="font-display text-xl font-bold text-ink">
            {formatMoney(booking.total_amount, booking.currency)}
          </p>
        </div>
      </div>

      {holdActive && holdExpiry && (
        <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
          <Clock className="mt-0.5 h-4 w-4 shrink-0" />
          <p>
            This booking is on hold. Complete payment before{' '}
            <span className="font-semibold">
              {formatDate(holdExpiry)}, {formatTime(holdExpiry)}
            </span>{' '}
            or the seats will be released.
          </p>
        </div>
      )}

      {/* Penerbangan */}
      <section>
        <SectionTitle>Flights</SectionTitle>
        {segments.length === 0 ? (
          <p className="text-sm text-muted">No flight information available.</p>
        ) : (
          <ul className="space-y-3">
            {segments.map((segment, i) => (
              <SegmentCard key={segment.id} segment={segment} label={labels[i]} />
            ))}
          </ul>
        )}
      </section>

      {/* Penumpang + kursi */}
      <section>
        <SectionTitle>Passengers &amp; seats</SectionTitle>
        <ul className="divide-y divide-slate-100 rounded-xl border border-border/60">
          {passengers.map((p) => {
            const isInfant = p.passenger_type === 'INF';
            const name = [p.title, p.first_name, p.last_name]
              .filter(Boolean)
              .join(' ');

            return (
              <li
                key={p.id}
                className="flex flex-col gap-2 p-3.5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary-light text-primary">
                    <User className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-ink">
                      {name}
                    </p>
                    <p className="text-xs text-muted">
                      {passengerTypeLabel[p.passenger_type] ?? p.passenger_type}
                      {p.document_number ? ` · ID ${p.document_number}` : ''}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5 sm:justify-end">
                  {isInfant ? (
                    <span className="text-xs text-muted">Travels on a lap</span>
                  ) : (
                    segments.map((segment) => {
                      const seat = seatFor(p.id, segment.id);
                      return (
                        <span
                          key={segment.id}
                          className={clsx(
                            'inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-semibold',
                            seat
                              ? 'bg-primary-light text-primary'
                              : 'bg-slate-100 text-muted',
                          )}
                        >
                          <Armchair className="h-3 w-3" />
                          <span className="font-medium opacity-70">
                            {segment.departure}→{segment.arrival}
                          </span>
                          {seat ?? 'No seat'}
                        </span>
                      );
                    })
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      {/* Tambahan (bagasi, makanan, dst.) */}
      {ancillaries.length > 0 && (
        <section>
          <SectionTitle>Extras</SectionTitle>
          <ul className="divide-y divide-slate-100 rounded-xl border border-border/60">
            {ancillaries.map((a) => {
              const who = passengerName(a.passenger_id);
              const meta = metaOf(statusMeta, a.status);
              return (
                <li
                  key={a.id}
                  className="flex items-center justify-between gap-3 p-3.5 text-sm"
                >
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-ink">
                      {a.ancillary_name}
                      {a.quantity > 1 && (
                        <span className="font-normal text-muted"> ×{a.quantity}</span>
                      )}
                    </p>
                    {who && <p className="truncate text-xs text-muted">{who}</p>}
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    {a.status && a.status !== 'ACTIVE' && (
                      <Pill className={meta.className}>{meta.label}</Pill>
                    )}
                    <span className="font-semibold text-ink">
                      {formatMoney(a.total_price, booking.currency)}
                    </span>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {/* Kontak */}
      <section>
        <SectionTitle>Contact</SectionTitle>
        <div className="space-y-2 rounded-xl border border-border/60 p-3.5 text-sm">
          <p className="flex items-center gap-2.5 font-semibold text-ink">
            <User className="h-4 w-4 shrink-0 text-slate-400" />
            {booking.contact_name}
          </p>
          <p className="flex items-center gap-2.5 text-muted">
            <Mail className="h-4 w-4 shrink-0 text-slate-400" />
            <span className="min-w-0 break-all">{booking.contact_email}</span>
          </p>
          <p className="flex items-center gap-2.5 text-muted">
            <Phone className="h-4 w-4 shrink-0 text-slate-400" />
            {booking.contact_phone}
          </p>
        </div>

        {masked && (
          <p className="mt-2.5 flex items-start gap-1.5 text-xs text-muted">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            Some contact and ID details are partially hidden to protect the
            traveller&apos;s privacy.
          </p>
        )}
      </section>
    </div>
  );
};

export default BookingDetail;
