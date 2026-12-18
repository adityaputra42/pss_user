import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeftRight,
  Search,
  Calendar,
} from 'lucide-react';
import clsx from 'clsx';

import type { Airport } from '../../types/api';

import AirportPicker from './AirportPicker';
import PassengerPicker, {
  type PaxCounts,
} from './PassengerPicker';

import CabinClassPicker from './CabinClassPicker';
import type { SeatClass } from '../../types/api';
import { useBookingFlow } from '../../hooks/useBookingFlow';
import BounceButton from '../animations/BounceButton';

interface SearchFormProps {
  airports: Airport[];
  initialTripType?: 'one_way' | 'round_trip';
  initialFrom?: Airport | null;
  initialTo?: Airport | null;
  initialDate?: string;
  initialReturnDate?: string;
  initialPax?: PaxCounts;
  initialCabinClass?: SeatClass;
  submitLabel?: string;
  onSubmitted?: () => void;
}

const todayISO = () =>
  new Date().toISOString().slice(0, 10);

const SearchForm: React.FC<SearchFormProps> = ({
  airports,
  initialTripType = 'one_way',
  initialFrom = null,
  initialTo = null,
  initialDate,
  initialReturnDate = '',
  initialPax,
  initialCabinClass = null,
  submitLabel,
  onSubmitted,
}) => {
  const navigate = useNavigate();
const normalizedCabinClass =
  initialCabinClass?.id === 0 ||
  initialCabinClass?.code === 'ALL'
    ? null
    : initialCabinClass;

  const setTotalPax = useBookingFlow(
    (s) => s.setTotalPax,
  );


  const [tripType, setTripType] = useState<
    'one_way' | 'round_trip'
  >(initialTripType);


  const [from, setFrom] =
    useState<Airport | null>(initialFrom);

  const [to, setTo] =
    useState<Airport | null>(initialTo);


  const [date, setDate] =
    useState(initialDate || todayISO());

  const [returnDate, setReturnDate] =
    useState(initialReturnDate);


  const [pax, setPax] =
    useState<PaxCounts>(
      initialPax ?? {
        adults: 1,
        children: 0,
        infants: 0,
      },
    );


const [cabinClass, setCabinClass] =
  useState<SeatClass>(
    normalizedCabinClass ?? {
      id: 0,
      code: 'ALL',
      name: 'All Class',
    },
  );
  const [error, setError] =
    useState('');


  const swap = () => {
    setFrom(to);
    setTo(from);
  };


  const handleTripTypeChange = (
    type: 'one_way' | 'round_trip',
  ) => {
    setTripType(type);

    setError('');

    if (type === 'one_way') {
      setReturnDate('');
    }
  };


  const handleDateChange = (
    value: string,
  ) => {
    setDate(value);

    setError('');

    if (
      returnDate &&
      returnDate < value
    ) {
      setReturnDate('');
    }
  };


  const submit = (
    e: React.FormEvent<HTMLFormElement>,
  ) => {
    e.preventDefault();


    if (!from || !to) {
      setError(
        'Choose a departure and a destination.',
      );
      return;
    }


    if (from.id === to.id) {
      setError(
        "Departure and destination can't be the same airport.",
      );
      return;
    }


    if (
      tripType === 'round_trip' &&
      !returnDate
    ) {
      setError(
        'Choose a return date, or switch to one-way.',
      );
      return;
    }


    if (
      returnDate &&
      returnDate < date
    ) {
      setError(
        'Return date cannot be earlier than departure date.',
      );
      return;
    }


    if (pax.infants > pax.adults) {
      setError(
        'Each infant must be accompanied by an adult.',
      );
      return;
    }

    setError('');


    setTotalPax(pax);
const params = new URLSearchParams({
  from: String(from.id),
  to: String(to.id),
  date,
  tripType,
  adults: String(pax.adults),
  children: String(pax.children),
  infants: String(pax.infants),
});

if (cabinClass && cabinClass.id !== 0 && cabinClass.code !== 'ALL') {
  params.set('seatClassId', String(cabinClass.id));
}


    if (tripType === 'round_trip') {
      params.set(
        'returnDate',
        returnDate,
      );
    }


    navigate(
      `/flights?${params.toString()}`,
    );

    onSubmitted?.();
  };

  return (
    <form
      onSubmit={submit}
      className="card shadow-xl shadow-slate-900/10"
    >

      <div className="flex items-center gap-1.5 px-5 pt-5">
        {(
          [
            'one_way',
            'round_trip',
          ] as const
        ).map((type) => (
          <button
            key={type}
            type="button"
            onClick={() =>
              handleTripTypeChange(type)
            }
            className={clsx(
              'px-4 py-1.5 rounded-sm text-xs font-semibold transition-colors',
              tripType === type
                ? 'bg-primary text-white'
                : 'bg-slate-100 text-muted hover:text-ink',
            )}
          >
            {type === 'one_way'
              ? 'One way'
              : 'Round trip'}
          </button>
        ))}
      </div>

      {/* ==================================================
          AIRPORT
          ================================================== */}
          <div className="
              p-4 sm:p-5
                  grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-[1fr_auto_1fr]
                  gap-3 lg:gap-4
                  items-end
                    ">
  {/* From */}
  <AirportPicker
    label="From"
    airports={airports}
    value={from}
    onChange={(airport) => {
      setFrom(airport);
      setError('');
    }}
    excludeId={to?.id ?? null}
    placeholder="Departure city"
  />

  {/* Swap */}
  <div className="hidden lg:flex items-center justify-center pb-0">
    <button
      type="button"
      onClick={swap}
      className="
        w-10
        h-10
        rounded-full
        border
        border-slate-200
        bg-white
        flex
        items-center
        justify-center
        text-slate-400
        shadow-sm
        hover:text-primary
        hover:border-primary/40
        hover:bg-primary/5
        hover:shadow-md
        transition-all
        duration-200
      "
      title="Swap departure and destination"
      aria-label="Swap departure and destination"
    >
      <ArrowLeftRight className="w-4 h-4" />
    </button>
  </div>

  {/* To */}
  <AirportPicker
    label="To"
    airports={airports}
    value={to}
    onChange={(airport) => {
      setTo(airport);
      setError('');
    }}
    excludeId={from?.id ?? null}
    placeholder="Destination city"
  />
</div>
      {/* ==================================================
          PERFORATION
          ================================================== */}

      <div className="ticket-perforation mx-5" />

      {/* ==================================================
          DATE + PASSENGER + CABIN + SEARCH
          ================================================== */}

       <div
          className="
            p-4 sm:p-5
            grid
            grid-cols-1
            sm:grid-cols-2
            lg:grid-cols-[1fr_1fr_1fr_1fr_auto]
            gap-3
            lg:gap-2
            items-stretch
            *:min-w-0
            *:min-h-14
          "
        >
        {/* ==================================================
            DEPARTURE DATE
            ================================================== */}

        <div className="field-shell">
          <Calendar className="w-4 h-4 text-slate-400 shrink-0" />

          <div className="flex-1 min-w-0">
            <label className="block text-[11px] font-medium text-muted uppercase tracking-wide">
              Departure
            </label>

            <input
              type="date"
              value={date}
              min={todayISO()}
              onChange={(e) =>
                handleDateChange(
                  e.target.value,
                )
              }
              className="
                input-field
                font-semibold
                w-full
              "
            />
          </div>
        </div>

        {/* ==================================================
            RETURN DATE
            ================================================== */}

        <div
          className={clsx(
            'field-shell',
            tripType === 'one_way' &&
              'opacity-40 pointer-events-none',
          )}
        >
          <Calendar className="w-4 h-4 text-slate-400 shrink-0" />

          <div className="flex-1 min-w-0">
            <label className="block text-[11px] font-medium text-muted uppercase tracking-wide">
              Return
            </label>

            <input
              type="date"
              value={returnDate}
              min={date}
              disabled={
                tripType === 'one_way'
              }
              onChange={(e) => {
                setReturnDate(
                  e.target.value,
                );
                setError('');
              }}
              className="
                input-field
                font-semibold
                w-full
              "
            />
          </div>
        </div>

        {/* ==================================================
            PASSENGER
            ================================================== */}

        <PassengerPicker
          value={pax}
          onChange={(value) => {
            setPax(value);
            setError('');
          }}
        />

        {/* ==================================================
            CABIN CLASS
            ================================================== */}

         <CabinClassPicker
          value={cabinClass}
          onChange={setCabinClass}
        />

        {/* ==================================================
            SEARCH
            ================================================== */}

       <BounceButton
          type="submit"
          className="
            btn-primary
            rounded-sm
            h-full
            min-h-14
            px-6
            gap-2
            whitespace-nowrap
            w-full
            sm:col-span-2
            lg:col-span-1
          "
        >
          <Search className="w-4 h-4" />
          <span>{submitLabel ?? 'Search flights'}</span>
        </BounceButton>
      </div>

      {/* ==================================================
          ERROR
          ================================================== */}

      {error && (
        <p className="px-5 pb-4 -mt-2 text-sm text-red-500">
          {error}
        </p>
      )}
    </form>
  );
};

export default SearchForm;
