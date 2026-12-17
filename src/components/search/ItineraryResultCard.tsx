import { useState } from 'react';
import clsx from 'clsx';
import {
  PlaneTakeoff,
  Clock,
  ChevronDown,
  Check,
  Luggage,
  RotateCcw,
} from 'lucide-react';

import type { Itinerary, FareClass, PaxCounts } from '../../types/api';
import {
  formatTime,
  formatDate,
  formatDuration,
  formatMoney,
} from '../../utils/format';

interface ItineraryResultCardProps {
  itinerary: Itinerary;
  fareClasses: Map<number, FareClass>;
  pax: PaxCounts;
  selectedFareClassId: number | null;
  onSelect: (fareClassId: number) => void;
}

/** Total for one fare across the passenger mix -- infants (INF) only cost something if the fare actually prices them; many fares don't. */
const fareTotalForPax = (prices: Record<string, string>, pax: PaxCounts) => {
  const adt = Number(prices.ADT ?? 0) * pax.adults;
  const chd = Number(prices.CHD ?? 0) * pax.children;
  const inf = Number(prices.INF ?? 0) * pax.infants;
  return adt + chd + inf;
};

const ItineraryResultCard: React.FC<ItineraryResultCardProps> = ({
  itinerary,
  fareClasses,
  pax,
  selectedFareClassId,
  onSelect,
}) => {
  const [expanded, setExpanded] = useState(false);
  const first = itinerary.segments[0];
  const last = itinerary.segments[itinerary.segments.length - 1];
  const totalPax = pax.adults + pax.children + pax.infants;

  const sellableFares = itinerary.fares.filter(
    (f) =>
      (pax.adults > 0 ? f.prices.ADT != null : true) &&
      (pax.children > 0 ? f.prices.CHD != null : true) &&
      (pax.infants > 0 ? f.prices.INF != null : true) &&
      f.available_seats >= pax.adults + pax.children,
  );

  const cheapestFare = sellableFares.reduce<
    { total: number; currency: string } | null
  >((min, f) => {
    const total = fareTotalForPax(f.prices, pax);
    return min === null || total < min.total
      ? { total, currency: f.currency }
      : min;
  }, null);

  const selectedFare =
    sellableFares.find((f) => f.fare_class_id === selectedFareClassId) ?? null;
  const selectedFareName = selectedFare
    ? (fareClasses.get(selectedFare.fare_class_id)?.name ??
      `Fare #${selectedFare.fare_class_id}`)
    : null;

  const hasSelection = selectedFare !== null;
  const extraLegs = itinerary.segments.length - 1;

  return (
    <div
      className={clsx(
        'card overflow-hidden transition-shadow',
        hasSelection && 'ring-2 ring-primary/70',
      )}
    >
      {/* ================= HEADER (klik untuk buka/tutup) ================= */}
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        aria-expanded={expanded}
        className="block w-full p-5 text-left"
      >
        {/* Baris atas: tanggal, nomor penerbangan, fare terpilih */}
        <div className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm">
          <span className="font-semibold text-primary">
            {formatDate(first.departure_time)}
          </span>

          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-ink">
            {first.flight_number}
            {extraLegs > 0 && ` + ${extraLegs} more leg${extraLegs > 1 ? 's' : ''}`}
          </span>

          {selectedFareName && (
            <span className="inline-flex items-center gap-1 rounded-full bg-primary px-2.5 py-0.5 text-xs font-semibold text-white">
              <Check className="h-3 w-3" />
              {selectedFareName}
            </span>
          )}
        </div>

        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:gap-6">
          {/* Rute */}
          <div className="flex min-w-0 flex-1 items-center gap-4 sm:gap-6">
            <div className="min-w-0">
              <div className="font-display text-2xl font-bold leading-none">
                {formatTime(first.departure_time)}
              </div>
              <div className="mt-1.5 text-lg font-bold leading-none">
                {first.departure_airport_code}
              </div>
              <div className="mt-1 max-w-40 truncate text-xs text-muted">
                {first.departure_airport_name}
              </div>
            </div>

            {/* Garis durasi */}
            <div className="flex min-w-24 flex-1 flex-col items-center">
              <div className="flex items-center gap-1 text-xs font-medium text-muted">
                <Clock className="h-3.5 w-3.5" />
                {formatDuration(itinerary.duration_minutes)}
              </div>

              <div className="my-1.5 flex w-full items-center">
                <span className="h-1.5 w-1.5 rounded-full bg-slate-400" />
                <span className="h-0.5 flex-1 bg-slate-300" />
                <PlaneTakeoff className="mx-1.5 h-4 w-4 text-primary" />
                <span className="h-0.5 flex-1 bg-slate-300" />
                <span className="h-1.5 w-1.5 rounded-full bg-slate-400" />
              </div>

              <div className="text-xs font-medium text-muted">
                {itinerary.stops === 0
                  ? 'Direct'
                  : `${itinerary.stops} stop${itinerary.stops > 1 ? 's' : ''}`}
              </div>
            </div>

            <div className="min-w-0 text-right sm:text-left">
              <div className="font-display text-2xl font-bold leading-none">
                {formatTime(last.arrival_time)}
              </div>
              <div className="mt-1.5 text-lg font-bold leading-none">
                {last.arrival_airport_code}
              </div>
              <div className="mt-1 max-w-40 truncate text-xs text-muted">
                {last.arrival_airport_name}
              </div>
            </div>
          </div>

          {/* Harga + chevron */}
          <div className="flex items-center justify-between gap-4 border-t border-slate-100 pt-4 sm:justify-end sm:border-l sm:border-t-0 sm:pl-6 sm:pt-0">
            <div className="sm:text-right">
              <div className="text-xs text-muted">
                {hasSelection ? 'Selected' : 'From'}
              </div>
              <div className="font-display text-xl font-bold text-primary">
                {hasSelection && selectedFare
                  ? formatMoney(
                      fareTotalForPax(selectedFare.prices, pax),
                      selectedFare.currency,
                    )
                  : cheapestFare
                    ? formatMoney(cheapestFare.total, cheapestFare.currency)
                    : 'Unavailable'}
              </div>
              <div className="text-xs text-muted">
                for {totalPax} passenger{totalPax > 1 ? 's' : ''}
              </div>
            </div>

            <span
              className={clsx(
                'flex h-9 shrink-0 items-center gap-1 rounded-full border px-3 text-xs font-semibold transition-colors',
                expanded
                  ? 'border-primary bg-primary text-white'
                  : 'border-slate-300 text-ink',
              )}
            >
              {expanded ? 'Hide' : 'Select fare'}
              <ChevronDown
                className={clsx(
                  'h-4 w-4 transition-transform',
                  expanded && 'rotate-180',
                )}
              />
            </span>
          </div>
        </div>
      </button>

      {/* ================= FARES ================= */}
      {expanded && (
        <div className="border-t border-slate-100 bg-slate-50/70 p-5">
          {sellableFares.length === 0 ? (
            <p className="text-sm text-muted">
              No fare on this itinerary covers your passenger mix or has enough
              seats -- try a different flight.
            </p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {sellableFares.map((fare) => {
                const fc = fareClasses.get(fare.fare_class_id);
                const total = fareTotalForPax(fare.prices, pax);
                const active = selectedFareClassId === fare.fare_class_id;
                const lowSeats = fare.available_seats <= 10;

                return (
                  <button
                    key={fare.fare_class_id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onSelect(fare.fare_class_id)}
                    className={clsx(
                      'relative rounded-xl border-2 p-4 text-left transition-all',
                      active
                        ? 'border-primary bg-primary-soft shadow-sm'
                        : 'border-slate-200 bg-white hover:border-primary/40 hover:shadow-sm',
                    )}
                  >
                    {/* Indikator radio */}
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

                    <div className="pr-8 text-sm font-semibold">
                      {fc ? fc.name : `Fare #${fare.fare_class_id}`}
                    </div>

                    <ul className="mt-2 space-y-1 text-xs text-muted">
                      <li className="flex items-center gap-1.5">
                        <RotateCcw className="h-3.5 w-3.5 shrink-0" />
                        {fc?.refundable ? 'Refundable' : 'Non-refundable'}
                      </li>
                      <li className="flex items-center gap-1.5">
                        <Luggage className="h-3.5 w-3.5 shrink-0" />
                        {fc?.baggage_kg ?? 0} kg baggage
                      </li>
                    </ul>

                    <div className="mt-3 border-t border-slate-100 pt-3">
                      <div className="font-display text-lg font-bold text-primary">
                        {formatMoney(total, fare.currency)}
                      </div>
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-muted">
                          total, {totalPax} passenger{totalPax > 1 ? 's' : ''}
                        </span>
                        <span
                          className={clsx(
                            'font-medium',
                            lowSeats ? 'text-rose-600' : 'text-muted',
                          )}
                        >
                          {fare.available_seats} seats left
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default ItineraryResultCard;
