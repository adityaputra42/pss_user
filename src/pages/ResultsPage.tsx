import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { Check, ChevronLeft, AlertCircle, SearchX } from 'lucide-react';
import clsx from 'clsx';

import type {
  Airport,
  FareClass,
  FlightFacets,
  Itinerary,
} from '../types/api';

import {
  flightsApi,
  fareClassesApi,
  airportsApi,
} from '../services/api-services';

import { useBookingFlow } from '../hooks/useBookingFlow';
import { formatDate, formatTime } from '../utils/format';
import {
  createDefaultFilters,
  filterFlights,
  hasActiveFilters,
  type FlightFilterState,
} from '../utils/flight-filters';

import FlightFacetFilter from '../components/search/FlightFacetFilter';
import ItineraryResultCard from '../components/search/ItineraryResultCard';
import SearchForm from '../components/search/SearchForm';

import Skeleton from '../components/animations/Skeleton';
import StaggerContainer from '../components/animations/StagerContainer';
import StaggerItem from '../components/animations/StaggerItem';
import SearchFormLoading from '../components/search/SearchFormLoading';
import ItineraryResultCardLoading from '../components/search/ItineraryResultCardloading';
import FlightFacetFilterLoading from '../components/search/FlightFacetFilterLoading';

/* ============================================================
   HELPERS
============================================================ */

type LegInfo = { route: string; date: string } | null;

/** Rute + tanggal dari hasil pertama. Dipanggil dengan data lengkap (bukan yang sudah difilter). */
const describeLeg = (list: Itinerary[]): LegInfo => {
  const itinerary = list[0];

  if (!itinerary || !itinerary.segments.length) return null;

  const first = itinerary.segments[0];
  const last = itinerary.segments[itinerary.segments.length - 1];

  return {
    route: `${first.departure_airport_code} → ${last.arrival_airport_code}`,
    date: formatDate(first.departure_time),
  };
};

type Pax = { adults: number; children: number; infants: number };

/* ============================================================
   LEG TAB
============================================================ */

interface LegTabProps {
  step: number;
  title: string;
  leg: LegInfo;
  active: boolean;
  selection: { itinerary: Itinerary; fareName: string } | null;
  onClick: () => void;
}

const LegTab: React.FC<LegTabProps> = ({
  step,
  title,
  leg,
  active,
  selection,
  onClick,
}) => {
  const first = selection?.itinerary.segments[0];

  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      onClick={onClick}
      className={clsx(
        'flex flex-1 items-center gap-3 rounded-xl border-2 p-4 text-left transition-colors',
        active
          ? 'border-primary bg-white shadow-sm'
          : 'border-slate-200 bg-white/60 hover:border-slate-300',
      )}
    >
      <span
        className={clsx(
          'flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold',
          selection
            ? 'bg-primary text-white'
            : active
              ? 'bg-primary-soft text-primary'
              : 'bg-slate-200 text-slate-500',
        )}
      >
        {selection ? <Check className="h-4 w-4" /> : step}
      </span>

      <span className="min-w-0">
        <span className="block text-sm font-semibold">{title}</span>
        <span className="block truncate text-xs text-muted">
          {selection && first
            ? `${selection.itinerary.segments
                .map((s) => s.flight_number)
                .join(' + ')} · ${formatTime(first.departure_time)} · ${selection.fareName}`
            : leg
              ? `${leg.route} · ${leg.date}`
              : 'No flights'}
        </span>
      </span>
    </button>
  );
};

/* ============================================================
   FLIGHT LIST (tanpa filter; filter ada di level halaman)
============================================================ */

interface FlightListProps {
  allFlights: Itinerary[];
  visibleFlights: Itinerary[];
  emptyText: string;
  fareClasses: Map<number, FareClass>;
  pax: Pax;
  selectedItinerary: Itinerary | null;
  selectedFare: number | null;
  filtersActive: boolean;
  onResetFilters: () => void;
  onSelect: (itinerary: Itinerary, fareClassId: number) => void;
}

const FlightList: React.FC<FlightListProps> = ({
  allFlights,
  visibleFlights,
  emptyText,
  fareClasses,
  pax,
  selectedItinerary,
  selectedFare,
  filtersActive,
  onResetFilters,
  onSelect,
}) => {
  if (visibleFlights.length === 0) {
    return (
      <div className="card flex flex-col items-center gap-2 p-8 text-center">
        <SearchX className="h-8 w-8 text-slate-400" />

        {allFlights.length > 0 ? (
          <>
            <p className="text-sm font-medium text-ink">
              No flights match your filters.
            </p>
            {filtersActive && (
              <button
                type="button"
                onClick={onResetFilters}
                className="btn-secondary mt-2 px-4 py-2 text-sm"
              >
                Reset filters
              </button>
            )}
          </>
        ) : (
          <>
            <p className="text-sm font-medium text-ink">{emptyText}</p>
            <p className="text-xs text-muted">
              Try another date or a different cabin class above.
            </p>
          </>
        )}
      </div>
    );
  }

  return (
    <StaggerContainer className="w-full space-y-3">
      {visibleFlights.map((itinerary, index) => (
        <StaggerItem
          key={
            itinerary.segments.map((s) => s.flight_id).join('-') ||
            `flight-${index}`
          }
        >
          <ItineraryResultCard
            itinerary={itinerary}
            fareClasses={fareClasses}
            pax={pax}
            selectedFareClassId={
              selectedItinerary === itinerary ? selectedFare : null
            }
            onSelect={(fareClassId) => onSelect(itinerary, fareClassId)}
          />
        </StaggerItem>
      ))}
    </StaggerContainer>
  );
};

/* ============================================================
   RESULTS PAGE
============================================================ */

const ResultsPage: React.FC = () => {
  const [params] = useSearchParams();
  const navigate = useNavigate();

  const { setOutbound, setReturn } = useBookingFlow();

  /* ------------------------------------------------------------
     SEARCH PARAMETERS
  ------------------------------------------------------------ */

  const departureAirportId = Number(params.get('from'));
  const arrivalAirportId = Number(params.get('to'));

  const date = params.get('date') ?? '';

  const tripType =
    params.get('tripType') === 'round_trip' ? 'round_trip' : 'one_way';

  const returnDate = params.get('returnDate') ?? undefined;

  const seatClassIdParam = params.get('seatClassId');
  const seatClassId = seatClassIdParam ? Number(seatClassIdParam) : undefined;

  const pax: Pax = {
    adults: Number(params.get('adults') ?? 1),
    children: Number(params.get('children') ?? 0),
    infants: Number(params.get('infants') ?? 0),
  };

  const needsReturn = tripType === 'round_trip';

  /* ------------------------------------------------------------
     STATES
  ------------------------------------------------------------ */

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [departure, setDeparture] = useState<Itinerary[]>([]);
  const [returning, setReturning] = useState<Itinerary[]>([]);

  const [fareClasses, setFareClasses] = useState<Map<number, FareClass>>(
    new Map(),
  );
  const [airports, setAirports] = useState<Airport[]>([]);

  // Facet & filter dipisah per leg: rute, jam, dan harga pergi/pulang berbeda.
  const [departureFacets, setDepartureFacets] = useState<FlightFacets | null>(
    null,
  );
  const [returnFacets, setReturnFacets] = useState<FlightFacets | null>(null);

  const [departureFilters, setDepartureFilters] =
    useState<FlightFilterState | null>(null);
  const [returnFilters, setReturnFilters] =
    useState<FlightFilterState | null>(null);

  // Pilihan disimpan sebagai objek Itinerary, bukan index hasil filter.
  const [selectedOutbound, setSelectedOutbound] = useState<Itinerary | null>(
    null,
  );
  const [selectedOutboundFare, setSelectedOutboundFare] = useState<
    number | null
  >(null);

  const [selectedReturn, setSelectedReturn] = useState<Itinerary | null>(null);
  const [selectedReturnFare, setSelectedReturnFare] = useState<number | null>(
    null,
  );

  // Leg yang sedang ditampilkan (hanya relevan untuk round trip).
  const [activeLeg, setActiveLeg] = useState<'outbound' | 'return'>('outbound');

  const resultsRef = useRef<HTMLDivElement>(null);

  /* ============================================================
     LOAD AIRPORTS
  ============================================================ */

  useEffect(() => {
    let cancelled = false;

    airportsApi
      .getAirports()
      .then((response) => {
        if (!cancelled) setAirports(response.Items ?? []);
      })
      .catch(() => {
        if (!cancelled) setAirports([]);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  /* ============================================================
     SEARCH FLIGHTS
  ============================================================ */

  useEffect(() => {
    if (
      !Number.isFinite(departureAirportId) ||
      !Number.isFinite(arrivalAirportId) ||
      departureAirportId <= 0 ||
      arrivalAirportId <= 0 ||
      departureAirportId === arrivalAirportId ||
      !date ||
      (needsReturn && !returnDate)
    ) {
      setError('Missing or invalid search details. Please search again.');
      setLoading(false);
      setDeparture([]);
      setReturning([]);
      return;
    }

    // Mencegah response lama menimpa hasil pencarian yang lebih baru.
    let cancelled = false;

    const loadFlights = async () => {
      setLoading(true);
      setError('');

      setSelectedOutbound(null);
      setSelectedOutboundFare(null);
      setSelectedReturn(null);
      setSelectedReturnFare(null);
      setActiveLeg('outbound');

      setDepartureFilters(null);
      setReturnFilters(null);
      setDepartureFacets(null);
      setReturnFacets(null);

      try {
        const [search, fareClassResponse] = await Promise.all([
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
        ]);

        if (cancelled) return;

        setDeparture(search.departure ?? []);
        setReturning(search.return ?? []);

        const departureFacetData = search.departure_facets ?? null;
        const returnFacetData = search.return_facets ?? null;

        setDepartureFacets(departureFacetData);
        setReturnFacets(returnFacetData);

        if (departureFacetData) {
          setDepartureFilters(createDefaultFilters(departureFacetData));
        }
        if (returnFacetData) {
          setReturnFilters(createDefaultFilters(returnFacetData));
        }

        setFareClasses(
          new Map((fareClassResponse.Items ?? []).map((fare) => [fare.id, fare])),
        );
      } catch (err: any) {
        if (cancelled) return;

        setError(
          err?.response?.data?.message ||
            "Couldn't load flights. Try searching again.",
        );
        setDeparture([]);
        setReturning([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadFlights();

    return () => {
      cancelled = true;
    };
    // Pencarian dipicu oleh parameter URL.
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

  /* ============================================================
     FILTERED FLIGHTS

     Pilihan yang sudah dibuat sengaja TIDAK dihapus kalau kartunya
     tersaring: pilihan tetap terlihat di tab, jadi tidak hilang diam-diam
     saat pengguna menggeser slider.
  ============================================================ */

  const filteredDeparture = useMemo(
    () =>
      departureFilters
        ? filterFlights(departure, departureFilters, departureFacets)
        : departure,
    [departure, departureFilters, departureFacets],
  );

  const filteredReturning = useMemo(
    () =>
      returnFilters
        ? filterFlights(returning, returnFilters, returnFacets)
        : returning,
    [returning, returnFilters, returnFacets],
  );

  /* ============================================================
     BOOKING PROGRESS
  ============================================================ */

  const outboundDone = selectedOutbound !== null && selectedOutboundFare !== null;
  const returnDone = selectedReturn !== null && selectedReturnFare !== null;

  const canContinue = outboundDone && (!needsReturn || returnDone);

  const totalSteps = needsReturn ? 2 : 1;
  const doneSteps =
    (outboundDone ? 1 : 0) + (needsReturn && returnDone ? 1 : 0);

  const statusText = !outboundDone
    ? 'Choose a fare for your departing flight'
    : needsReturn && !returnDone
      ? 'Choose a fare for your return flight'
      : 'Ready to continue';

  /* ============================================================
     LEG YANG SEDANG TAMPIL
  ============================================================ */

  const showingReturn = needsReturn && activeLeg === 'return';

  const current = showingReturn
    ? {
        all: returning,
        visible: filteredReturning,
        facets: returnFacets,
        filters: returnFilters,
        setFilters: setReturnFilters,
        selected: selectedReturn,
        selectedFare: selectedReturnFare,
        emptyText: 'No return flights found for this route and date.',
        onSelect: (itinerary: Itinerary, fareId: number) => {
          setSelectedReturn(itinerary);
          setSelectedReturnFare(fareId);
        },
      }
    : {
        all: departure,
        visible: filteredDeparture,
        facets: departureFacets,
        filters: departureFilters,
        setFilters: setDepartureFilters,
        selected: selectedOutbound,
        selectedFare: selectedOutboundFare,
        emptyText: 'No flights found for this route and date.',
        onSelect: (itinerary: Itinerary, fareId: number) => {
          setSelectedOutbound(itinerary);
          setSelectedOutboundFare(fareId);
        },
      };

  const hasFilterPanel = Boolean(
    current.facets && current.filters && current.all.length > 0,
  );

  const currentFiltersActive =
    current.facets && current.filters
      ? hasActiveFilters(current.filters, current.facets)
      : false;

  const fareNameOf = (id: number | null) =>
    (id !== null ? fareClasses.get(id)?.name : undefined) ?? 'Selected fare';

  /* ============================================================
     ACTIONS
  ============================================================ */

  const scrollToResults = () =>
    resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });

  const changeLeg = (leg: 'outbound' | 'return') => {
    setActiveLeg(leg);
    scrollToResults();
  };

const continueToBooking = () => {
  if (!selectedOutbound || selectedOutboundFare === null) return;

  const outboundFare = fareClasses.get(selectedOutboundFare);

  if (!outboundFare) {
    console.error('Selected outbound fare class not found');
    return;
  }

  setOutbound(
    selectedOutbound,
    selectedOutboundFare,
    outboundFare.seat_class_id,
  );

  if (needsReturn && selectedReturn && selectedReturnFare !== null) {
    const returnFare = fareClasses.get(selectedReturnFare);

    if (!returnFare) {
      console.error('Selected return fare class not found');
      return;
    }

    setReturn(
      selectedReturn,
      selectedReturnFare,
      returnFare.seat_class_id,
    );
  } else {
    setReturn(null, null, null);
  }

  navigate('/book');
};

  // Setelah leg pergi dipilih, tombol utama mengarahkan ke leg pulang dulu.
  const goToReturn = needsReturn && activeLeg === 'outbound' && outboundDone;

  const handlePrimary = () => {
    if (goToReturn) {
      changeLeg('return');
      return;
    }
    continueToBooking();
  };

  /* ============================================================
     AIRPORT INFORMATION
  ============================================================ */

  const fromAirport =
    airports.find((airport) => airport.id === departureAirportId) ?? null;

  const toAirport =
    airports.find((airport) => airport.id === arrivalAirportId) ?? null;

  const departureLeg = describeLeg(departure);

  /* ============================================================
     RENDER
  ============================================================ */

  return (
    <div className="mx-auto w-full max-w-6xl px-5 py-8 md:px-8">
      {/* Back */}
      <div className="mb-4">
        <button
          onClick={() => navigate(-1)}
          className="btn-ghost px-3 py-1.5 text-sm"
        >
          <ChevronLeft className="h-4 w-4" />
          Back
        </button>
      </div>

      {/* Search form */}
      <div className="mb-10 w-full">
        {airports.length === 0 ? (
         <SearchFormLoading />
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
  <div className="space-y-6">

    {/* Round Trip Tabs Skeleton */}
    {needsReturn ? (
      <div className="flex flex-col gap-3 sm:flex-row">
        {[1, 2].map((item) => (
          <div
            key={item}
            className="flex flex-1 items-center gap-3 rounded-xl border-2 border-slate-200 bg-white p-4"
          >
            <Skeleton className="h-8 w-8 shrink-0 rounded-full" />

            <div className="min-w-0 flex-1 space-y-2">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-3 w-40 max-w-full" />
            </div>
          </div>
        ))}
      </div>
    ) : (
      /* Departing Header Skeleton */
      <div className="mb-5 flex items-baseline gap-3">
        <Skeleton className="h-6 w-40" />
        <Skeleton className="h-4 w-32" />
      </div>
    )}

    {/* Filter + Itinerary Skeleton */}
    <div
      className="
        grid grid-cols-1
        items-start
        gap-6
        lg:grid-cols-[260px_minmax(0,1fr)]
      "
    >

      {/* Filter Skeleton */}
      <FlightFacetFilterLoading />

      {/* Itinerary Cards Skeleton */}
      <div className="min-w-0 space-y-3">
        {[1, 2, 3].map((item) => (
          <ItineraryResultCardLoading key={item} />
        ))}
      </div>

    </div>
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
          <div ref={resultsRef} className="scroll-mt-24" />

          {/* Tab leg: hanya untuk round trip */}
          {needsReturn ? (
            <div role="tablist" className="mb-6 flex flex-col gap-3 sm:flex-row">
              <LegTab
                step={1}
                title="Departing"
                leg={departureLeg}
                active={activeLeg === 'outbound'}
                selection={
                  outboundDone && selectedOutbound
                    ? {
                        itinerary: selectedOutbound,
                        fareName: fareNameOf(selectedOutboundFare),
                      }
                    : null
                }
                onClick={() => changeLeg('outbound')}
              />

              <LegTab
                step={2}
                title="Return"
                leg={describeLeg(returning)}
                active={activeLeg === 'return'}
                selection={
                  returnDone && selectedReturn
                    ? {
                        itinerary: selectedReturn,
                        fareName: fareNameOf(selectedReturnFare),
                      }
                    : null
                }
                onClick={() => changeLeg('return')}
              />
            </div>
          ) : (
            <div className="mb-5 flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <h2 className="font-display text-xl font-bold text-ink">
                Departing flights
              </h2>
              {departureLeg && (
                <p className="text-sm font-medium text-muted">
                  {departureLeg.route} · {departureLeg.date}
                </p>
              )}
            </div>
          )}

          {/* Filter + hasil */}
          <div
            className={
              hasFilterPanel
                ? 'grid grid-cols-1 items-start gap-6 lg:grid-cols-[260px_minmax(0,1fr)]'
                : 'grid grid-cols-1'
            }
          >
            {hasFilterPanel && current.facets && current.filters && (
              <FlightFacetFilter
                key={activeLeg}
                facets={current.facets}
                filters={current.filters}
                onChange={current.setFilters}
                resultCount={current.visible.length}
                totalCount={current.all.length}
              />
            )}

            <div className="min-w-0">
              <FlightList
                allFlights={current.all}
                visibleFlights={current.visible}
                emptyText={current.emptyText}
                fareClasses={fareClasses}
                pax={pax}
                selectedItinerary={current.selected}
                selectedFare={current.selectedFare}
                filtersActive={currentFiltersActive}
                onResetFilters={() => {
                  if (current.facets) {
                    current.setFilters(createDefaultFilters(current.facets));
                  }
                }}
                onSelect={current.onSelect}
              />
            </div>
          </div>

          {/* Footer status */}
          <div className="sticky bottom-4 z-30 mt-10">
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
                onClick={handlePrimary}
                disabled={!goToReturn && !canContinue}
                className="btn-primary shrink-0 px-6 py-3 text-sm"
              >
                {goToReturn
                  ? 'Continue to return flight'
                  : 'Continue to passenger details'}
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default ResultsPage;
