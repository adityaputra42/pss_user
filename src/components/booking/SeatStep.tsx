import { useEffect, useMemo, useState } from 'react';
import clsx from 'clsx';
import { AlertTriangle, Armchair, Check } from 'lucide-react';

import type {
  FlightSeat,
  SeatClass,
  ItinerarySegment,
  PassengerFormInput,
  SeatSelectionInput,
} from '../../types/api';
import { flightsApi } from '../../services/api-services';
import { seatClassesApi } from '../../services/api-services/class';
import { formatDate } from '../../utils/format';
import SeatMap from './SeatMap';
import SegmentTabs from './SegmentTabs';
import StepFooter from './StepFooter';
import Skeleton from '../animations/Skeleton';

interface SeatStepProps {
  segments: ItinerarySegment[];
  passengers: PassengerFormInput[];
  seatSelections: SeatSelectionInput[];
  /** labels: nomor kursi per penumpang, key = `${segmentIndex}:${passengerIndex}` (dipakai ReviewStep). */
  onChange: (
    selections: SeatSelectionInput[],
    labels: Record<string, string>,
  ) => void;
  onBack: () => void;
  onNext: () => void;
}

const seatKey = (segmentIndex: number, passengerIndex: number) =>
  `${segmentIndex}:${passengerIndex}`;

const SeatStep: React.FC<SeatStepProps> = ({
  segments,
  passengers,
  seatSelections,
  onChange,
  onBack,
  onNext,
}) => {
  const [activeSegment, setActiveSegment] = useState(0);
  const nonInfantIdx = useMemo(
    () =>
      passengers
        .map((p, i) => (p.passenger_type !== 'INF' ? i : -1))
        .filter((i) => i >= 0),
    [passengers],
  );
  const [activePax, setActivePax] = useState(nonInfantIdx[0] ?? 0);

  const [seatsByFlight, setSeatsByFlight] = useState<Map<number, FlightSeat[]>>(
    new Map(),
  );
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;

    // Tanpa seat class yang valid, backend mengembalikan SEMUA kelas (default),
    // jadi peta kursi tidak sesuai fare yang dipilih. Lebih baik gagal terlihat.
    if (segments.length === 0 || segments.some((s) => !s.seat_class_id)) {
      console.error(
        'Missing seat_class_id on segment(s):',
        segments.map((s) => ({
          flight_id: s.flight_id,
          seat_class_id: s.seat_class_id,
        })),
      );
      setLoadError(true);
      setLoading(false);
      return;
    }

    setLoading(true);
    setLoadError(false);

    Promise.all(
      segments.map((segment) =>
        flightsApi
          .getFlightSeats(segment.flight_id, segment.seat_class_id)
          .then((seats) => [segment.flight_id, seats] as const),
      ),
    )
      .then((pairs) => {
        if (!cancelled) setSeatsByFlight(new Map(pairs));
      })
      .catch((err) => {
        console.error('Failed to load flight seats:', err);
        if (!cancelled) setLoadError(true);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [segments, reloadKey]);

  // Nama kabin untuk label. Tidak memblokir peta kursi: kalau gagal, pakai fallback.
  const [seatClasses, setSeatClasses] = useState<Map<number, SeatClass>>(
    new Map(),
  );

  useEffect(() => {
    let cancelled = false;
    seatClassesApi
      .getSeatClasses(1, 100)
      .then((res) => {
        if (!cancelled) {
          setSeatClasses(new Map((res.Items ?? []).map((c) => [c.id, c])));
        }
      })
      .catch((err) => console.error('Failed to load seat classes:', err));
    return () => {
      cancelled = true;
    };
  }, []);

  const cabinNameOf = (seatClassId: number) =>
    seatClasses.get(seatClassId)?.name ?? `Class #${seatClassId}`;

  const passengerLabels = passengers.map(
    (p, i) => p.first_name || `Passenger ${i + 1}`,
  );

  const seatById = useMemo(() => {
    const m = new Map<FlightSeat['id'], FlightSeat>();
    for (const list of seatsByFlight.values()) {
      for (const s of list) m.set(s.id, s);
    }
    return m;
  }, [seatsByFlight]);

  const selectionFor = (segIdx: number, paxIdx: number) =>
    seatSelections.find(
      (s) => s.segment_index === segIdx && s.passenger_index === paxIdx,
    );

  const seatNumberFor = (segIdx: number, paxIdx: number) => {
    const sel = selectionFor(segIdx, paxIdx);
    return sel ? (seatById.get(sel.flight_seat_id)?.seat_number ?? null) : null;
  };

  const labelsFor = (sels: SeatSelectionInput[]) => {
    const out: Record<string, string> = {};
    for (const s of sels) {
      const seat = seatById.get(s.flight_seat_id);
      if (seat) out[seatKey(s.segment_index, s.passenger_index)] = seat.seat_number;
    }
    return out;
  };

  const nextMissing = (
    segIdx: number,
    sels: SeatSelectionInput[],
    exclude?: number,
  ) =>
    nonInfantIdx.find(
      (i) =>
        i !== exclude &&
        !sels.some((s) => s.segment_index === segIdx && s.passenger_index === i),
    );

  const pickSeat = (seat: FlightSeat) => {
    const current = selectionFor(activeSegment, activePax);

    // Klik kursi sendiri sekali lagi = batalkan pilihan
    if (current?.flight_seat_id === seat.id) {
      const next = seatSelections.filter((s) => s !== current);
      onChange(next, labelsFor(next));
      return;
    }

    if (seat.status !== 'AVAILABLE') return;

    // Ganti kursi penumpang aktif di leg ini, dan pastikan kursi ini tidak ganda
    const next = seatSelections.filter(
      (s) =>
        !(
          s.segment_index === activeSegment &&
          (s.passenger_index === activePax || s.flight_seat_id === seat.id)
        ),
    );
    next.push({
      passenger_index: activePax,
      segment_index: activeSegment,
      flight_seat_id: seat.id,
    });
    onChange(next, labelsFor(next));

    // Lompat otomatis ke penumpang berikutnya yang belum punya kursi
    const remaining = nextMissing(activeSegment, next, activePax);
    if (remaining !== undefined) setActivePax(remaining);
  };

  const changeSegment = (i: number) => {
    setActiveSegment(i);
    setActivePax(nextMissing(i, seatSelections) ?? nonInfantIdx[0] ?? 0);
  };

  const seg = segments[activeSegment];
  const seats = seatsByFlight.get(seg?.flight_id) ?? [];

  const assigned = new Map<string, number>();
  for (const sel of seatSelections) {
    if (sel.segment_index !== activeSegment) continue;
    const seat = seatById.get(sel.flight_seat_id);
    if (seat) assigned.set(seat.seat_number, sel.passenger_index);
  }

  const segDone = (segIdx: number) =>
    nonInfantIdx.every((p) => selectionFor(segIdx, p));

  const missing = segments.reduce(
    (sum, _, segIdx) =>
      sum + nonInfantIdx.filter((p) => !selectionFor(segIdx, p)).length,
    0,
  );
  const complete = missing === 0;
  const hasInfant = passengers.some((p) => p.passenger_type === 'INF');

  return (
    <div className="space-y-5">
      <SegmentTabs
        segments={segments}
        active={activeSegment}
        onChange={changeSegment}
        sublabel={(i) => cabinNameOf(segments[i].seat_class_id)}
        badge={(i) => (segDone(i) ? <Check className="h-3.5 w-3.5" /> : null)}
      />

      <div className="card p-5 md:p-6">
        <div className="mb-4">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-display font-bold">
              {seg?.departure_airport_code} → {seg?.arrival_airport_code}
            </h3>
            {seg && (
              <span className="inline-flex items-center gap-1 rounded-full bg-primary-soft px-2.5 py-0.5 text-xs font-semibold text-primary">
                <Armchair className="h-3 w-3" />
                {cabinNameOf(seg.seat_class_id)}
              </span>
            )}
          </div>
          <p className="text-xs text-muted">
            {seg?.flight_number} · {seg && formatDate(seg.departure_time)} · Pick
            a seat for each passenger on this leg.
          </p>
        </div>

        {/* Pemilih penumpang: tetap terlihat saat peta di-scroll */}
        <div className="sticky top-14 z-10 -mx-5 border-y border-slate-100 bg-white/95 px-5 py-3 backdrop-blur md:top-16 md:-mx-6 md:px-6">
          <div className="flex flex-wrap gap-2">
            {nonInfantIdx.map((i) => {
              const has = !!selectionFor(activeSegment, i);
              const number = seatNumberFor(activeSegment, i);
              const active = activePax === i;

              return (
                <button
                  key={i}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setActivePax(i)}
                  className={clsx(
                    'flex items-center gap-2 rounded-full border-2 px-3.5 py-1.5 text-sm font-semibold transition-colors',
                    active
                      ? 'border-primary bg-primary-soft text-primary'
                      : has
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                        : 'border-slate-200 text-muted hover:border-slate-300',
                  )}
                >
                  <span className="max-w-32 truncate">{passengerLabels[i]}</span>
                  <span
                    className={clsx(
                      'rounded-full px-2 py-0.5 text-xs',
                      has ? 'bg-white/80' : 'bg-slate-100 text-slate-500',
                    )}
                  >
                    {has ? (number ?? '✓') : 'No seat'}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {hasInfant && (
          <p className="mt-3 text-xs text-muted">
            Infants travel on an adult's lap and don't need a seat of their own.
          </p>
        )}

        <div className="mt-5">
          {loading ? (
            <Skeleton className="h-72 w-full rounded-xl" />
          ) : loadError ? (
            <div className="rounded-xl border border-rose-100 bg-rose-50 p-5 text-center">
              <p className="text-sm text-rose-700">
                Couldn't load the seat map for this flight.
              </p>
              <button
                type="button"
                onClick={() => setReloadKey((k) => k + 1)}
                className="btn-secondary mt-3 px-4 py-2 text-sm"
              >
                Try again
              </button>
            </div>
          ) : (
            <SeatMap
              seats={seats}
              assignedBy={assigned}
              activePassengerIndex={activePax}
              passengerLabels={passengerLabels}
              onPick={pickSeat}
            />
          )}
        </div>

        <p className="mt-5 flex items-start gap-1.5 text-xs text-muted">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent" />
          Crossed-out seats are already taken on this flight. A seat can still
          occasionally be grabbed by someone else between picking and submitting
          -- if that happens you'll be asked to choose again.
        </p>
      </div>

      <StepFooter
        onBack={onBack}
        onNext={onNext}
        nextLabel="Continue to extras"
        nextDisabled={!complete}
        hint={
          !complete
            ? `${missing} seat${missing > 1 ? 's' : ''} left to choose`
            : undefined
        }
      />
    </div>
  );
};

export default SeatStep;
