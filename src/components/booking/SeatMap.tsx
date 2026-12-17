import { Fragment, useMemo } from 'react';
import clsx from 'clsx';
import { Armchair, X } from 'lucide-react';
import type { FlightSeat } from '../../types/api';

interface SeatMapProps {
  seats: FlightSeat[];
  assignedBy: Map<string, number>;
  activePassengerIndex: number;
  passengerLabels: string[];
  onPick: (seat: FlightSeat) => void;
}

const KNOWN_CLUSTERS: Record<number, number[]> = {
  4: [2, 2],
  6: [3, 3],
  8: [3, 2, 3],
  9: [3, 3, 3],
};

const clustersForWidth = (width: number): number[] => {
  if (KNOWN_CLUSTERS[width]) return KNOWN_CLUSTERS[width];
  if (width <= 1) return [width];
  const left = Math.ceil(width / 2);
  return [left, width - left];
};

/** Column indices right after which an aisle gap should render (0-based, exclusive of the last column). */
const aisleGapsAfter = (clusters: number[]): Set<number> => {
  const gaps = new Set<number>();
  let idx = 0;
  for (const size of clusters.slice(0, -1)) {
    idx += size;
    gaps.add(idx - 1);
  }
  return gaps;
};

const CELL = 'w-8 h-8 sm:w-9 sm:h-9 shrink-0';
const AISLE = 'w-3 sm:w-5 shrink-0';

const LegendItem: React.FC<{ swatch: React.ReactNode; label: string }> = ({
  swatch,
  label,
}) => (
  <li className="flex items-center gap-1.5">
    {swatch}
    {label}
  </li>
);

const Legend = () => (
  <ul className="mb-5 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs text-muted">
    <LegendItem
      label="Available"
      swatch={
        <span className="flex h-5 w-5 items-center justify-center rounded-md bg-slate-100">
          <Armchair className="h-3 w-3 text-slate-500" />
        </span>
      }
    />
    <LegendItem
      label="Your pick"
      swatch={
        <span className="flex h-5 w-5 items-center justify-center rounded-md bg-primary">
          <Armchair className="h-3 w-3 text-white" />
        </span>
      }
    />
    <LegendItem
      label="Other passenger"
      swatch={
        <span className="flex h-5 w-5 items-center justify-center rounded-md bg-primary-soft text-[10px] font-bold text-primary">
          A
        </span>
      }
    />
    <LegendItem
      label="Taken"
      swatch={
        <span className="flex h-5 w-5 items-center justify-center rounded-md bg-slate-200">
          <X className="h-3 w-3 text-slate-400" />
        </span>
      }
    />
    <LegendItem
      label="Exit row"
      swatch={<span className="h-5 w-5 rounded-md bg-slate-100 ring-2 ring-accent/50" />}
    />
  </ul>
);

const SeatMap: React.FC<SeatMapProps> = ({
  seats,
  assignedBy,
  activePassengerIndex,
  passengerLabels,
  onPick,
}) => {
  const { rowNumbers, letters, gapAfter, seatByKey } = useMemo(() => {
    const rowSet = new Set<number>();
    const letterSet = new Set<string>();
    const byKey = new Map<string, FlightSeat>();
    for (const s of seats) {
      rowSet.add(s.row_number);
      letterSet.add(s.seat_letter);
      byKey.set(`${s.row_number}-${s.seat_letter}`, s);
    }
    const sortedRows = [...rowSet].sort((a, b) => a - b);
    const sortedLetters = [...letterSet].sort();
    const clusters = clustersForWidth(sortedLetters.length);
    return {
      rowNumbers: sortedRows,
      letters: sortedLetters,
      gapAfter: aisleGapsAfter(clusters),
      seatByKey: byKey,
    };
  }, [seats]);

  if (seats.length === 0) {
    return (
      <p className="py-6 text-center text-sm text-muted">
        No seats available for this flight yet.
      </p>
    );
  }

  const renderCell = (row: number, letterIdx: number) => {
    const letter = letters[letterIdx];
    const seat = seatByKey.get(`${row}-${letter}`);
    if (!seat) return <div className={CELL} />;

    const takenByIdx = assignedBy.get(seat.seat_number);
    const isMine = takenByIdx === activePassengerIndex;
    const isTakenLocally = takenByIdx !== undefined && !isMine;
    const isTakenOnFlight = seat.status !== 'AVAILABLE' && !isMine;
    const isOther = isTakenLocally || isTakenOnFlight;

    const title = isTakenLocally
      ? `${seat.seat_number} -- taken by ${passengerLabels[takenByIdx!]}`
      : isTakenOnFlight
        ? `${seat.seat_number} -- already taken`
        : isMine
          ? `${seat.seat_number} -- click to unselect`
          : seat.seat_number;

    return (
      <button
        type="button"
        disabled={isOther}
        title={title}
        aria-label={`Seat ${title}`}
        aria-pressed={isMine}
        onClick={() => onPick(seat)}
        className={clsx(
          CELL,
          'flex items-center justify-center rounded-md transition-colors',
          isMine && 'bg-primary text-white shadow-sm',
          isTakenLocally && 'bg-primary-soft text-primary',
          isTakenOnFlight && 'bg-slate-200 text-slate-400',
          !isMine &&
            !isOther &&
            'bg-slate-100 text-slate-500 hover:bg-primary-soft hover:text-primary',
          seat.is_exit_row && !isMine && !isOther && 'ring-2 ring-accent/50',
        )}
      >
        {isTakenLocally ? (
          <span className="text-xs font-bold">
            {passengerLabels[takenByIdx!]?.charAt(0).toUpperCase()}
          </span>
        ) : isTakenOnFlight ? (
          <X className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
        ) : (
          <Armchair className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
        )}
      </button>
    );
  };

  return (
    <div>
      <Legend />

      <div className="overflow-x-auto pb-2">
        {/* Badan pesawat */}
        <div className="mx-auto w-fit rounded-t-[4.5rem] rounded-b-3xl border-2 border-slate-200 bg-slate-50/70 px-4 pb-6 pt-12 sm:px-8">
          <p className="mb-4 text-center text-[11px] font-semibold uppercase tracking-widest text-slate-400">
            Front of aircraft
          </p>

          <div className="flex flex-col gap-1 sm:gap-1.5">
            {/* header kolom: A, B, C ... */}
            <div className="flex items-center gap-1 sm:gap-1.5">
              <span className="w-6 shrink-0" />
              {letters.map((letter, i) => (
                <Fragment key={letter}>
                  <span className="w-8 shrink-0 text-center text-[11px] font-semibold text-muted sm:w-9">
                    {letter}
                  </span>
                  {gapAfter.has(i) && <span className={AISLE} />}
                </Fragment>
              ))}
            </div>

            {rowNumbers.map((row) => (
              <div key={row} className="flex items-center gap-1 sm:gap-1.5">
                <span className="w-6 shrink-0 text-right text-[11px] font-medium text-muted">
                  {row}
                </span>
                {letters.map((_, i) => (
                  <Fragment key={i}>
                    {renderCell(row, i)}
                    {gapAfter.has(i) && <span className={AISLE} />}
                  </Fragment>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default SeatMap;
