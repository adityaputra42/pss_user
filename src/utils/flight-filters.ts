import type { FlightFacets, Itinerary } from '../types/api';

export interface FlightFilterState {
  stops: string[];
  departureTime: string[];
  arrivalTime: string[];
  priceMin: number;
  priceMax: number;
  durationMin: number;
  durationMax: number;
}

/** Rentang dari facet. Price/duration bisa null saat hasil kosong, jadi beri fallback. */
const facetRange = (facets: FlightFacets) => ({
  priceMin: Number(facets.price?.min ?? 0),
  priceMax: Number(facets.price?.max ?? 0),
  durationMin: facets.duration?.min_minutes ?? 0,
  durationMax: facets.duration?.max_minutes ?? 0,
});

type FacetRange = ReturnType<typeof facetRange>;

const isPriceActive = (f: FlightFilterState, r: FacetRange) =>
  f.priceMin > r.priceMin || f.priceMax < r.priceMax;

const isDurationActive = (f: FlightFilterState, r: FacetRange) =>
  f.durationMin > r.durationMin || f.durationMax < r.durationMax;

export const createDefaultFilters = (facets: FlightFacets): FlightFilterState => ({
  stops: [],
  departureTime: [],
  arrivalTime: [],
  ...facetRange(facets),
});

/** Jumlah grup filter yang sedang aktif (dipakai untuk badge dan tombol reset). */
export const countActiveFilters = (
  filters: FlightFilterState,
  facets: FlightFacets,
): number => {
  const r = facetRange(facets);
  return (
    (filters.stops.length > 0 ? 1 : 0) +
    (filters.departureTime.length > 0 ? 1 : 0) +
    (filters.arrivalTime.length > 0 ? 1 : 0) +
    (isPriceActive(filters, r) ? 1 : 0) +
    (isDurationActive(filters, r) ? 1 : 0)
  );
};

export const hasActiveFilters = (
  filters: FlightFilterState,
  facets: FlightFacets,
): boolean => countActiveFilters(filters, facets) > 0;

/**
 * Backend menghitung bucket dengan jam UTC (07:00Z masuk "06-12").
 * Harus sama persis dengan backend supaya angka di facet cocok dengan hasil filter.
 */
export const getTimeBucket = (iso: string): string => {
  const hour = new Date(iso).getUTCHours();
  if (hour < 6) return '00-06';
  if (hour < 12) return '06-12';
  if (hour < 18) return '12-18';
  return '18-24';
};

const adultPrice = (prices: Record<string, string>): number => {
  if (prices.ADT != null) return Number(prices.ADT);
  const all = Object.values(prices).map(Number).filter(Number.isFinite);
  return all.length ? Math.min(...all) : Infinity;
};

/** Harga dewasa termurah: definisi yang sama dengan `facets.price` dari backend. */
export const getItineraryPrice = (itinerary: Itinerary): number => {
  const prices = itinerary.fares.map((fare) => adultPrice(fare.prices));
  return prices.length ? Math.min(...prices) : Infinity;
};

export const filterFlights = (
  flights: Itinerary[],
  filters: FlightFilterState,
  facets: FlightFacets | null,
): Itinerary[] => {
  if (!facets) return flights;

  const range = facetRange(facets);
  const priceActive = isPriceActive(filters, range);
  const durationActive = isDurationActive(filters, range);

  return flights.filter((itinerary) => {
    const first = itinerary.segments[0];
    const last = itinerary.segments[itinerary.segments.length - 1];
    if (!first || !last) return false;

    if (
      filters.stops.length &&
      !filters.stops.includes(String(itinerary.stops))
    ) {
      return false;
    }

    if (
      filters.departureTime.length &&
      !filters.departureTime.includes(getTimeBucket(first.departure_time))
    ) {
      return false;
    }

    if (
      filters.arrivalTime.length &&
      !filters.arrivalTime.includes(getTimeBucket(last.arrival_time))
    ) {
      return false;
    }

    if (priceActive) {
      const price = getItineraryPrice(itinerary);
      if (price < filters.priceMin || price > filters.priceMax) return false;
    }

    if (durationActive) {
      const minutes = itinerary.duration_minutes;
      if (minutes < filters.durationMin || minutes > filters.durationMax) {
        return false;
      }
    }

    return true;
  });
};
