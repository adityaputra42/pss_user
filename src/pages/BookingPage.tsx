import { useEffect, useMemo, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import clsx from 'clsx';
import { ArrowLeftRight, ArrowRight, Check } from 'lucide-react';

import type {
  ContactInput,
  PassengerFormInput,
  SeatSelectionInput,
  SelectedAncillary,
} from '../types/api';
import { useBookingFlow } from '../hooks/useBookingFlow';
import { formatDate } from '../utils/format';
import PassengerStep from '../components/booking/PassengerStep';
import SeatStep from '../components/booking/SeatStep';
import ExtrasStep from '../components/booking/ExtrasStep';
import ReviewStep from '../components/booking/ReviewStep';
import PaymentStep from '../components/booking/PaymentStep';
import Slide from '../components/animations/Slide';

const stepLabels = ['Passengers', 'Seats', 'Extras', 'Review', 'Payment'];

const BookingPage: React.FC = () => {
  const {
  outboundItinerary,
  outboundFareClassId,
  outboundSeatClassId,
  returnItinerary,
  returnFareClassId,
  returnSeatClassId,
  totalPax,
} = useBookingFlow();

  const [step, setStep] = useState(0);
  const [passengers, setPassengers] = useState<PassengerFormInput[]>([]);
  const [contact, setContact] = useState<ContactInput>({
    full_name: '',
    email: '',
    phone: '',
  });
  const [seatSelections, setSeatSelections] = useState<SeatSelectionInput[]>([]);
  const [seatLabels, setSeatLabels] = useState<Record<string, string>>({});
  const [ancillarySelections, setAncillarySelections] = useState<
    SelectedAncillary[]
  >([]);

  useEffect(() => {
    if (passengers.length > 0) return;
    const built: PassengerFormInput[] = [
      ...Array(totalPax.adults)
        .fill(null)
        .map(() => ({ passenger_type: 'ADT' as const, first_name: '' })),
      ...Array(totalPax.children)
        .fill(null)
        .map(() => ({ passenger_type: 'CHD' as const, first_name: '' })),
      ...Array(totalPax.infants)
        .fill(null)
        .map(() => ({ passenger_type: 'INF' as const, first_name: '' })),
    ];
    setPassengers(built);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [totalPax]);

  // Setiap pindah step, mulai dari atas (peta kursi itu panjang).
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [step]);

  const allSegments = useMemo(
  () => [
    ...(outboundItinerary?.segments ?? []).map((s) => ({
      ...s,
      seat_class_id: outboundSeatClassId ?? s.seat_class_id,
    })),
    ...(returnItinerary?.segments ?? []).map((s) => ({
      ...s,
      seat_class_id: returnSeatClassId ?? s.seat_class_id,
    })),
  ],
  [outboundItinerary, outboundSeatClassId, returnItinerary, returnSeatClassId],
);
  if (!outboundItinerary || outboundFareClassId === null) {
    return <Navigate to="/" replace />;
  }

  const updatePassenger = (index: number, patch: Partial<PassengerFormInput>) =>
    setPassengers((prev) =>
      prev.map((p, i) => (i === index ? { ...p, ...patch } : p)),
    );

  const outFirst = outboundItinerary.segments[0];
  const outLast = outboundItinerary.segments[outboundItinerary.segments.length - 1];
  const retFirst = returnItinerary?.segments[0];
  const paxCount = totalPax.adults + totalPax.children + totalPax.infants;
  const lastStep = stepLabels.length - 1;

  return (
    <div className="mx-auto max-w-4xl px-5 py-8 md:px-8">
      {/* ================= STEPPER ================= */}
      <ol className="mb-3 flex items-center sm:mb-6">
        {stepLabels.map((label, i) => {
          const done = i < step;
          const current = i === step;

          return (
            <li
              key={label}
              aria-current={current ? 'step' : undefined}
              className={clsx('flex items-center', i < lastStep && 'flex-1')}
            >
              <div className="flex items-center gap-2.5">
                <span
                  className={clsx(
                    'flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold transition-colors',
                    (done || current) && 'bg-primary text-white',
                    current && 'ring-4 ring-primary/15',
                    !done && !current && 'bg-slate-200 text-slate-500',
                  )}
                >
                  {done ? <Check className="h-4 w-4" /> : i + 1}
                </span>
                <span
                  className={clsx(
                    'hidden text-sm font-medium sm:block',
                    current ? 'text-ink' : 'text-muted',
                  )}
                >
                  {label}
                </span>
              </div>

              {i < lastStep && (
                <span
                  className={clsx(
                    'mx-3 h-0.5 flex-1 rounded-full transition-colors',
                    done ? 'bg-primary' : 'bg-slate-200',
                  )}
                />
              )}
            </li>
          );
        })}
      </ol>

      <p className="mb-6 text-sm sm:hidden">
        <span className="text-muted">
          Step {step + 1} of {stepLabels.length}:
        </span>{' '}
        <span className="font-semibold">{stepLabels[step]}</span>
      </p>

      {/* ================= TRIP SUMMARY ================= */}
      <div className="mb-6 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm">
        <span className="flex items-center gap-2 font-display font-bold">
          {outFirst.departure_airport_code}
          {retFirst ? (
            <ArrowLeftRight className="h-3.5 w-3.5 text-muted" />
          ) : (
            <ArrowRight className="h-3.5 w-3.5 text-muted" />
          )}
          {outLast.arrival_airport_code}
        </span>
        <span className="text-muted">
          {formatDate(outFirst.departure_time)}
          {retFirst && ` – ${formatDate(retFirst.departure_time)}`}
        </span>
        <span className="text-muted">
          · {paxCount} passenger{paxCount > 1 ? 's' : ''}
        </span>
      </div>

      {/* ================= STEPS ================= */}
      <AnimatePresence mode="wait">
        <Slide key={step} direction="left" duration={0.25}>
          {step === 0 && (
            <PassengerStep
              passengers={passengers}
              contact={contact}
              onChangePassenger={updatePassenger}
              onChangeContact={(patch) =>
                setContact((prev) => ({ ...prev, ...patch }))
              }
              onNext={() => setStep(1)}
            />
          )}

          {step === 1 && (
            <SeatStep
              segments={allSegments}
              passengers={passengers}
              seatSelections={seatSelections}
              onChange={(selections, labels) => {
                setSeatSelections(selections);
                setSeatLabels(labels);
              }}
              onBack={() => setStep(0)}
              onNext={() => setStep(2)}
            />
          )}

          {step === 2 && (
            <ExtrasStep
              segments={allSegments}
              selections={ancillarySelections}
              onChange={setAncillarySelections}
              onBack={() => setStep(1)}
              onNext={() => setStep(3)}
            />
          )}

          {step === 3 && (
            <ReviewStep
              outbound={outboundItinerary}
              outboundFareClassId={outboundFareClassId}
              ret={returnItinerary}
              returnFareClassId={returnFareClassId}
              passengers={passengers}
              contact={contact}
              seatSelections={seatSelections}
              seatLabels={seatLabels}
              ancillarySelections={ancillarySelections}
              onBack={() => setStep(2)}
              onNext={() => setStep(4)}
              onSeatConflict={() => setStep(1)}
            />
          )}

          {step === 4 && (
            <PaymentStep
              outbound={outboundItinerary}
              outboundFareClassId={outboundFareClassId}
              ret={returnItinerary}
              returnFareClassId={returnFareClassId}
              passengers={passengers}
              ancillarySelections={ancillarySelections}
            />
          )}
        </Slide>
      </AnimatePresence>
    </div>
  );
};

export default BookingPage;
