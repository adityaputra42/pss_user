import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  PlaneTakeoff,
  Clock,
  Luggage,
  RotateCcw,
} from 'lucide-react';

import type {
  ContactInput,
  FareClass,
  Itinerary,
  PassengerFormInput,
  PassengerType,
  SeatSelectionInput,
  SelectedAncillary,
} from '../../types/api';
import { PASSENGER_TYPE_LABELS } from '../../types/api';
import {
  bookingsApi,
  ancillariesApi,
  fareClassesApi,
} from '../../services/api-services';
import {
  formatMoney,
  formatDate,
  formatTime,
  formatDuration,
} from '../../utils/format';
import { useBookingFlow } from '../../hooks/useBookingFlow';
import StepFooter from './StepFooter';

interface ReviewStepProps {
  outbound: Itinerary;
  outboundFareClassId: number;
  ret: Itinerary | null;
  returnFareClassId: number | null;
  passengers: PassengerFormInput[];
  contact: ContactInput;
  seatSelections: SeatSelectionInput[];
  /** Nomor kursi, key = `${segmentIndex}:${passengerIndex}` (diisi oleh SeatStep). */
  seatLabels: Record<string, string>;
  ancillarySelections: SelectedAncillary[];
  onBack: () => void;
  onNext: () => void;
  onSeatConflict: () => void;
}

const Pill: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-ink">
    {children}
  </span>
);

interface LegCardProps {
  label: string;
  itinerary: Itinerary;
  fareName: string;
  fareClass?: FareClass;
}

const LegCard: React.FC<LegCardProps> = ({
  label,
  itinerary,
  fareName,
  fareClass,
}) => {
  const first = itinerary.segments[0];
  const last = itinerary.segments[itinerary.segments.length - 1];

  return (
    <div className="rounded-xl border border-slate-200 p-4">
      <div className="mb-4 flex items-center justify-between gap-3">
        <span className="rounded-full bg-primary-soft px-3 py-1 text-xs font-semibold uppercase tracking-wide text-primary">
          {label}
        </span>
        <span className="text-sm font-medium text-muted">
          {formatDate(first.departure_time)}
        </span>
      </div>

      <div className="flex items-center gap-4">
        <div>
          <div className="font-display text-xl font-bold leading-none">
            {formatTime(first.departure_time)}
          </div>
          <div className="mt-1.5 font-bold leading-none">
            {first.departure_airport_code}
          </div>
        </div>

        <div className="flex min-w-16 flex-1 flex-col items-center">
          <div className="flex items-center gap-1 text-xs text-muted">
            <Clock className="h-3 w-3" />
            {formatDuration(itinerary.duration_minutes)}
          </div>
          <div className="my-1 flex w-full items-center">
            <span className="h-1.5 w-1.5 rounded-full bg-slate-400" />
            <span className="h-0.5 flex-1 bg-slate-300" />
            <PlaneTakeoff className="mx-1.5 h-4 w-4 text-primary" />
            <span className="h-0.5 flex-1 bg-slate-300" />
            <span className="h-1.5 w-1.5 rounded-full bg-slate-400" />
          </div>
          <div className="text-xs text-muted">
            {itinerary.stops === 0
              ? 'Direct'
              : `${itinerary.stops} stop${itinerary.stops > 1 ? 's' : ''}`}
          </div>
        </div>

        <div className="text-right">
          <div className="font-display text-xl font-bold leading-none">
            {formatTime(last.arrival_time)}
          </div>
          <div className="mt-1.5 font-bold leading-none">
            {last.arrival_airport_code}
          </div>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <Pill>{itinerary.segments.map((s) => s.flight_number).join(' + ')}</Pill>
        <span className="inline-flex items-center rounded-full bg-primary px-2.5 py-1 text-xs font-semibold text-white">
          {fareName}
        </span>
        {fareClass && (
          <>
            <Pill>
              <RotateCcw className="h-3 w-3" />
              {fareClass.refundable ? 'Refundable' : 'Non-refundable'}
            </Pill>
            <Pill>
              <Luggage className="h-3 w-3" />
              {fareClass.baggage_kg} kg baggage
            </Pill>
          </>
        )}
      </div>
    </div>
  );
};

const fullName = (p: PassengerFormInput, i: number) =>
  [p.title, p.first_name, p.last_name].filter(Boolean).join(' ') ||
  `Passenger ${i + 1}`;

const ReviewStep: React.FC<ReviewStepProps> = ({
  outbound,
  outboundFareClassId,
  ret,
  returnFareClassId,
  passengers,
  contact,
  seatLabels,
  seatSelections,
  ancillarySelections,
  onBack,
  onNext,
  onSeatConflict,
}) => {
  const pnrInStore = useBookingFlow((s) => s.pnr);
  const setPnr = useBookingFlow((s) => s.setPnr);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [seatConflict, setSeatConflict] = useState(false);
  const [fareClasses, setFareClasses] = useState<Map<number, FareClass>>(
    new Map(),
  );

  // Extras yang sudah berhasil dibeli, supaya retry tidak membeli dua kali.
  const purchasedRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    let cancelled = false;
    fareClassesApi
      .getFareClasses()
      .then((r) => {
        if (!cancelled) setFareClasses(new Map(r.Items.map((f) => [f.id, f])));
      })
      .catch(() => {
        /* nama fare hanya pelengkap; fallback ke "Selected fare" */
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const outboundFare = outbound.fares.find(
    (f) => f.fare_class_id === outboundFareClassId,
  )!;
  const returnFare =
    ret && returnFareClassId
      ? ret.fares.find((f) => f.fare_class_id === returnFareClassId)
      : null;

  const fareTotal = (prices: Record<string, string>) =>
    passengers.reduce((sum, p) => sum + Number(prices[p.passenger_type] ?? 0), 0);

  const outboundTotal = fareTotal(outboundFare.prices);
  const returnTotal = returnFare ? fareTotal(returnFare.prices) : 0;
  const ticketTotal = outboundTotal + returnTotal;
  const ancillaryTotal = ancillarySelections.reduce(
    (sum, s) => sum + Number(s.unitPrice) * s.quantity,
    0,
  );
  const currency = outboundFare.currency;

  const fareName = (id: number) => fareClasses.get(id)?.name ?? 'Selected fare';

  const allSegments = [...outbound.segments, ...(ret?.segments ?? [])];

  const segmentsPayload = [
    ...outbound.segments.map((s) => ({
      flight_id: s.flight_id,
      fare_class_id: outboundFareClassId,
    })),
    ...(ret && returnFareClassId
      ? ret.segments.map((s) => ({
          flight_id: s.flight_id,
          fare_class_id: returnFareClassId,
        }))
      : []),
  ];

  const submit = async () => {
    setSubmitting(true);
    setError('');
    setSeatConflict(false);
    try {
      let pnr = pnrInStore;
      if (!pnr) {
        pnr = await bookingsApi.createBooking({
          contact,
          passengers,
          segments: segmentsPayload,
          seat_selections: seatSelections,
        });
        if (!pnr) throw new Error('Booking could not be created.');
        setPnr(pnr);
      }

      for (const sel of ancillarySelections) {
        if (sel.quantity <= 0) continue;

        const key = `${sel.flightId}:${sel.ancillaryId}:${sel.quantity}`;
        if (purchasedRef.current.has(key)) continue;

        const matchedSegment = pnr.segments.find(
          (s) => s.flight_id === sel.flightId,
        );
        await ancillariesApi.purchase({
          pnr_id: pnr.id,
          ancillary_id: sel.ancillaryId,
          flight_id: sel.flightId,
          segment_id: matchedSegment?.id,
          quantity: sel.quantity,
        });
        purchasedRef.current.add(key);
      }

      onNext();
    } catch (err: any) {
      const status = err?.response?.status;
      const message =
        err?.response?.data?.message ||
        err?.message ||
        'Something went wrong -- please try again.';
      if (status === 409) setSeatConflict(true);
      setError(message);
    } finally {
      setSubmitting(false);
    }
  };

  const locked = !!pnrInStore;

  return (
    <div className="space-y-4">
      {/* ================= FLIGHTS ================= */}
      <div className="card p-5 md:p-6">
        <h3 className="mb-4 font-display font-bold">Review your trip</h3>

        <div className="space-y-3">
          <LegCard
            label="Departing"
            itinerary={outbound}
            fareName={fareName(outboundFareClassId)}
            fareClass={fareClasses.get(outboundFareClassId)}
          />
          {ret && returnFare && returnFareClassId && (
            <LegCard
              label="Returning"
              itinerary={ret}
              fareName={fareName(returnFareClassId)}
              fareClass={fareClasses.get(returnFareClassId)}
            />
          )}
        </div>
      </div>

      {/* ================= PASSENGERS ================= */}
      <div className="card p-5 md:p-6">
        <h3 className="mb-4 font-display font-bold">
          Passengers{' '}
          <span className="text-sm font-normal text-muted">
            ({passengers.length})
          </span>
        </h3>

        <ul className="divide-y divide-slate-100">
          {passengers.map((p, i) => {
            const isInfant = p.passenger_type === 'INF';
            const adult =
              isInfant && p.associated_adult_index !== undefined
                ? passengers[p.associated_adult_index]
                : undefined;

            return (
              <li
                key={i}
                className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2 py-3 first:pt-0 last:pb-0"
              >
                <div>
                  <div className="text-sm font-semibold">{fullName(p, i)}</div>
                  <div className="text-xs text-muted">
                    {PASSENGER_TYPE_LABELS[p.passenger_type as PassengerType]}
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {isInfant ? (
                    <Pill>
                      On lap of{' '}
                      {adult
                        ? fullName(adult, p.associated_adult_index!)
                        : 'an adult'}
                    </Pill>
                  ) : (
                    allSegments.map((s, g) => (
                      <Pill key={g}>
                        {s.departure_airport_code} → {s.arrival_airport_code}
                        <b className="ml-0.5">{seatLabels[`${g}:${i}`] ?? '--'}</b>
                      </Pill>
                    ))
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </div>

      {/* ================= CONTACT ================= */}
      <div className="card p-5 md:p-6">
        <h3 className="mb-4 font-display font-bold">Contact</h3>
        <dl className="grid gap-4 text-sm sm:grid-cols-3">
          <div>
            <dt className="text-xs text-muted">Name</dt>
            <dd className="font-medium">{contact.full_name}</dd>
          </div>
          <div className="min-w-0">
            <dt className="text-xs text-muted">Email</dt>
            <dd className="truncate font-medium">{contact.email}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted">Phone</dt>
            <dd className="font-medium">{contact.phone}</dd>
          </div>
        </dl>
      </div>

      {/* ================= PRICE ================= */}
      <div className="card p-5 md:p-6">
        <h3 className="mb-4 font-display font-bold">Price summary</h3>

        <dl className="space-y-2.5 text-sm">
          <div className="flex items-start justify-between gap-4">
            <dt className="text-muted">
              Departing · {fareName(outboundFareClassId)}
              <span className="block text-xs">
                {passengers.length} passenger{passengers.length > 1 ? 's' : ''}
              </span>
            </dt>
            <dd className="font-medium">{formatMoney(outboundTotal, currency)}</dd>
          </div>

          {returnFare && returnFareClassId && (
            <div className="flex items-start justify-between gap-4">
              <dt className="text-muted">
                Returning · {fareName(returnFareClassId)}
                <span className="block text-xs">
                  {passengers.length} passenger{passengers.length > 1 ? 's' : ''}
                </span>
              </dt>
              <dd className="font-medium">
                {formatMoney(returnTotal, returnFare.currency)}
              </dd>
            </div>
          )}

          {ancillarySelections.map((s) => (
            <div
              key={`${s.flightId}-${s.ancillaryId}`}
              className="flex items-center justify-between gap-4"
            >
              <dt className="text-muted">
                {s.name} × {s.quantity}
              </dt>
              <dd className="font-medium">
                {formatMoney(Number(s.unitPrice) * s.quantity, s.currency)}
              </dd>
            </div>
          ))}

          <div className="flex items-center justify-between border-t border-slate-100 pt-3">
            <dt className="font-display font-bold">Total</dt>
            <dd className="font-display text-lg font-bold text-primary">
              {formatMoney(ticketTotal + ancillaryTotal, currency)}
            </dd>
          </div>
        </dl>
      </div>

      {error && (
        <div
          role="alert"
          className="flex gap-2.5 rounded-lg border border-rose-100 bg-rose-50 p-4"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-500" />
          <div className="text-sm text-rose-700">
            {seatConflict ? (
              <>
                One of your seats was taken by someone else while you were
                booking.{' '}
                <button
                  onClick={onSeatConflict}
                  className="font-semibold underline"
                >
                  Go back and pick again
                </button>
                .
              </>
            ) : (
              error
            )}
          </div>
        </div>
      )}

      <StepFooter
        onBack={onBack}
        backDisabled={locked}
        onNext={submit}
        nextLabel="Continue to payment"
        loading={submitting}
        loadingLabel="Booking…"
        hint={
          locked
            ? "Your booking is already on hold, so seats and passengers can't be changed."
            : 'Continuing places your seats on hold; you pay on the next step.'
        }
      />
    </div>
  );
};

export default ReviewStep;
