import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { ChevronLeft, AlertCircle, SearchX } from 'lucide-react';

import type { Airport, FareClass, Itinerary } from '../types/api';
import { flightsApi, fareClassesApi, airportsApi } from '../services/api-services';
import { useBookingFlow } from '../hooks/useBookingFlow';
import { formatDate } from '../utils/format';
import ItineraryResultCard from '../components/search/ItineraryResultCard';
import SearchForm from '../components/search/SearchForm';
import Skeleton from '../components/animations/Skeleton';
import StaggerContainer from '../components/animations/StagerContainer';
import StaggerItem from '../components/animations/StaggerItem';

/** Rute + tanggal diambil dari hasil pertama, supaya tidak perlu menebak field Airport. */
const describeLeg = (list: Itinerary[]) => {
  const it = list[0];
  if (!it) return null;
  const f = it.segments[0];
  const l = it.segments[it.segments.length - 1];
  return {
    route: `${f.departure_airport_code} → ${l.arrival_airport_code}`,
    date: formatDate(f.departure_time),
  };
};

interface FlightSectionProps {
  title: string;
  step?: string;
  list: Itinerary[];
  emptyText: string;
  fareClasses: Map<number, FareClass>;
  pax: { adults: number; children: number; infants: number };
  selectedIdx: number | null;
  selectedFare: number | null;
  onSelect: (index: number, fareClassId: number) => void;
}

const FlightSection: React.FC<FlightSectionProps> = ({
  title,
  step,
  list,
  emptyText,
  fareClasses,
  pax,
  selectedIdx,
  selectedFare,
  onSelect,
}) => {
  const leg = describeLeg(list);

  return (
    <section className="mb-10 w-full">
      <div className="mb-4 flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <h2 className="font-display text-xl font-bold">
          {title}
          {step && (
            <span className="ml-2 text-sm font-normal text-muted">{step}</span>
          )}
        </h2>

        {leg && (
          <p className="text-sm font-medium text-muted">
            {leg.route} · {leg.date}
          </p>
        )}
      </div>

      {list.length === 0 ? (
        <div className="card flex flex-col items-center gap-2 p-8 text-center">
          <SearchX className="h-7 w-7 text-slate-400" />
          <p className="text-sm text-muted">{emptyText}</p>
          <p className="text-xs text-muted">
            Try another date or a different cabin class above.
          </p>
        </div>
      ) : (
        <StaggerContainer className="w-full space-y-3">
          {list.map((it, i) => (
            <StaggerItem key={i}>
              <ItineraryResultCard
                itinerary={it}
                fareClasses={fareClasses}
                pax={pax}
                selectedFareClassId={selectedIdx === i ? selectedFare : null}
                onSelect={(fareClassId) => onSelect(i, fareClassId)}
              />
            </StaggerItem>
          ))}
        </StaggerContainer>
      )}
    </section>
  );
};

const ResultsPage: React.FC = () => {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { setOutbound, setReturn } = useBookingFlow();

  const departureAirportId = Number(params.get('from'));
  const arrivalAirportId = Number(params.get('to'));
  const date = params.get('date') ?? '';
  const tripType = (params.get('tripType') as 'one_way' | 'round_trip') ?? 'one_way';
  const returnDate = params.get('returnDate') ?? undefined;
  const seatClassIdParam = params.get('seatClassId');
  const seatClassId = seatClassIdParam ? Number(seatClassIdParam) : undefined;
  const pax = {
    adults: Number(params.get('adults') ?? 1),
    children: Number(params.get('children') ?? 0),
    infants: Number(params.get('infants') ?? 0),
  };

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [departure, setDeparture] = useState<Itinerary[]>([]);
  const [returning, setReturning] = useState<Itinerary[]>([]);
  const [fareClasses, setFareClasses] = useState<Map<number, FareClass>>(new Map());

  const [selOutboundIdx, setSelOutboundIdx] = useState<number | null>(null);
  const [selOutboundFare, setSelOutboundFare] = useState<number | null>(null);
  const [selReturnIdx, setSelReturnIdx] = useState<number | null>(null);
  const [selReturnFare, setSelReturnFare] = useState<number | null>(null);

  const [airports, setAirports] = useState<Airport[]>([]);

  useEffect(() => {
    airportsApi.getAirports().then((r) => setAirports(r.Items));
  }, []);

  useEffect(() => {
    if (!departureAirportId || !arrivalAirportId || !date) {
      setError('Missing search details -- go back and search again.');
      setLoading(false);
      return;
    }

    let cancelled = false;

    setError('');
    setLoading(true);
    setSelOutboundIdx(null);
    setSelOutboundFare(null);
    setSelReturnIdx(null);
    setSelReturnFare(null);

    Promise.all([
      flightsApi.searchFlights({
        departureAirportId,
        arrivalAirportId,
        date,
        totalPax: pax.adults + pax.children + pax.infants,
        tripType,
        returnDate,
        seatClassId,
      }),
      fareClassesApi.getFareClasses(),
    ])
      .then(([search, fc]) => {
        if (cancelled) return;
        setDeparture(search.departure ?? []);
        setReturning(search.return ?? []);
        setFareClasses(new Map(fc.Items.map((f) => [f.id, f])));
      })
      .catch((err) => {
        if (cancelled) return;
        setError(
          err?.response?.data?.message ||
            "Couldn't load flights. Try searching again.",
        );
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    departureAirportId,
    arrivalAirportId,
    date,
    tripType,
    returnDate,
    seatClassId,
    pax.adults,
    pax.children,
    pax.infants,
  ]);

  const needsReturn = tripType === 'round_trip';
  const outboundDone = selOutboundIdx !== null && selOutboundFare !== null;
  const returnDone = selReturnIdx !== null && selReturnFare !== null;
  const canContinue = outboundDone && (!needsReturn || returnDone);

  const totalSteps = needsReturn ? 2 : 1;
  const doneSteps = (outboundDone ? 1 : 0) + (needsReturn && returnDone ? 1 : 0);
  const statusText = !outboundDone
    ? 'Choose a fare for your departing flight'
    : needsReturn && !returnDone
      ? 'Choose a fare for your return flight'
      : 'Ready to continue';

  const continueToBooking = () => {
    if (selOutboundIdx === null || selOutboundFare === null) return;
    setOutbound(departure[selOutboundIdx], selOutboundFare);
    if (needsReturn && selReturnIdx !== null && selReturnFare !== null) {
      setReturn(returning[selReturnIdx], selReturnFare);
    } else {
      setReturn(null, null);
    }
    navigate('/book');
  };

  const fromAirport = airports.find((a) => a.id === departureAirportId) ?? null;
  const toAirport = airports.find((a) => a.id === arrivalAirportId) ?? null;

  return (
    <div className="mx-auto w-full max-w-6xl px-5 py-8 md:px-8">
      <div className="mb-4">
        <button onClick={() => navigate(-1)} className="btn-ghost px-3 py-1.5 text-sm">
          <ChevronLeft className="h-4 w-4" /> Back
        </button>
      </div>

      <div className="mb-10 w-full">
        {airports.length === 0 ? (
          <Skeleton className="h-40 w-full rounded-2xl" />
        ) : (
          <SearchForm
            airports={airports}
            initialTripType={tripType}
            initialFrom={fromAirport}
            initialTo={toAirport}
            initialDate={date}
            initialReturnDate={returnDate ?? ''}
            initialPax={pax}
            submitLabel="Update search"
          />
        )}
      </div>

      {loading ? (
        <div className="w-full space-y-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-36 w-full rounded-xl" />
          ))}
        </div>
      ) : error ? (
        <div className="card w-full p-8 text-center">
          <AlertCircle className="mx-auto mb-3 h-8 w-8 text-red-400" />
          <p className="mb-4 text-sm text-muted">{error}</p>
          <Link to="/" className="btn-primary inline-flex px-5 py-2.5 text-sm">
            Back to search
          </Link>
        </div>
      ) : (
        <>
          <FlightSection
            title="Departing flights"
            step={needsReturn ? '(1 of 2)' : undefined}
            list={departure}
            emptyText="No flights found for this route and date."
            fareClasses={fareClasses}
            pax={pax}
            selectedIdx={selOutboundIdx}
            selectedFare={selOutboundFare}
            onSelect={(i, fareId) => {
              setSelOutboundIdx(i);
              setSelOutboundFare(fareId);
            }}
          />

          {needsReturn && (
            <FlightSection
              title="Return flights"
              step="(2 of 2)"
              list={returning}
              emptyText="No return flights found for this route and date."
              fareClasses={fareClasses}
              pax={pax}
              selectedIdx={selReturnIdx}
              selectedFare={selReturnFare}
              onSelect={(i, fareId) => {
                setSelReturnIdx(i);
                setSelReturnFare(fareId);
              }}
            />
          )}

          <div className="sticky bottom-4 z-30">
            <div className="mx-auto flex max-w-3xl items-center justify-between gap-4 rounded-2xl border border-border bg-white/95 px-5 py-3 shadow-xl shadow-slate-900/10 backdrop-blur">
              <div className="min-w-0">
                <p className="text-xs font-medium text-muted">
                  {doneSteps} of {totalSteps} selected
                </p>
                <p className="truncate text-sm font-semibold text-ink">
                  {statusText}
                </p>
              </div>

              <button
                onClick={continueToBooking}
                disabled={!canContinue}
                className="btn-primary shrink-0 px-6 py-3 text-sm"
              >
                Continue to passenger details
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default ResultsPage;
