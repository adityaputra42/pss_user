// ======================================================
// GENERIC API
// ======================================================

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

export interface ListResponse<T> {
  Items: T[];
  Total: number;
}


export interface LoginInput {
  email: string;
  password: string;
}

export interface AuthUser {
  id: number;
  username: string;
  email: string;
  full_name: string;
  role_id: number;
  status: string;
}

export interface LoginResult {
  access_token: string;
  refresh_token: string;
  expires_at: string;
  user: AuthUser;
}


export type PassengerType = 'ADT' | 'CHD' | 'INF';

export const PASSENGER_TYPES: PassengerType[] = ['ADT', 'CHD', 'INF'];

export const PASSENGER_TYPE_LABELS: Record<PassengerType, string> = {
  ADT: 'Adult (12+ yrs)',
  CHD: 'Child (2-11 yrs)',
  INF: 'Infant (0-23 months, no seat)',
};

export interface PaxCounts {
  adults: number;
  children: number;
  infants: number;
}


export interface Airport {
  id: number;
  code: string;
  name: string;
  city: string;
  country: string;
  timezone?: string;
}


export interface FareClass {
  id: number;
  code: string;
  name: string;
  seat_class_id: number;
  refundable: boolean;
  rescheduleable: boolean;
  baggage_kg: number;
}


export interface AircraftSeat {
  id: number;
  aircraft_id: number;
  seat_number: string; // e.g. "12A"
  row_number: number;
  seat_letter: string;
  seat_class_id: number;
  seat_type: string;
  x_position: number | null;
  is_exit_row: boolean;
}

export interface FlightSeat {
  id: number;
  flight_id: number;
  status: string; // AVAILABLE | LOCKED | BOOKED | CHECKED_IN | BLOCKED
  seat_number: string;
  row_number: number;
  seat_letter: string;
  seat_class_id: number;
  seat_type: string;
  is_exit_row: boolean;
}


export interface SeatClass {
  id: number;
  code: string;
  name: string;
  created_at?: string;
  updated_at?: string;
}
export interface Flight {
  id: number;
  schedule_id: number;
  aircraft_id: number;
  departure_time: string;
  arrival_time: string;
  status: string;
}

export interface ItinerarySegment {
  flight_id: number;
  flight_number: string;
  departure_airport_id: number;
  departure_airport_code: string;
  departure_airport_name: string;
  arrival_airport_id: number;
  arrival_airport_code: string;
  arrival_airport_name: string;
  aircraft_id: number;
  departure_time: string;
  arrival_time: string;
  seat_class_id: number;
  status: string;
}

export interface ItineraryFare {
  fare_class_id: number;
  prices: Record<string, string>;
  currency: string;
  available_seats: number;
}

export interface Itinerary {
  stops: number;
  aircraft_changed: boolean[];
  duration_minutes: number;
  segments: ItinerarySegment[];
  fares: ItineraryFare[];
}

export type TripType = 'ONE_WAY' | 'ROUND_TRIP';

export interface FlightSearchResponse {
  trip_type: TripType;
  departure: Itinerary[];
  return?: Itinerary[];

  departure_total: number;
  return_total: number;
  departure_facets: FlightFacets;
  return_facets: FlightFacets;
}

export interface SelectedItinerary {
  itinerary: Itinerary;
  fareClassId: number;
}

export interface PassengerFormInput {
  passenger_type: PassengerType;
  title?: string;
  first_name: string;
  last_name?: string;
  gender?: string;
  birth_date?: string;
  nationality?: string;
  document_type?: string;
  document_number?: string;
  document_expired_at?: string;
  associated_adult_index?: number;

}

export interface ContactInput {
  full_name: string;
  email?: string;
  phone: string;
}

/** One seat, for one passenger, on one segment. Required for every non-infant passenger x segment pair. */
export interface SeatSelectionInput {
  passenger_index: number;
  segment_index: number;
  flight_seat_id: number;
}

/** POST /bookings/pnrs body. Public -- no auth required. */
export interface CreateBookingInput {
  contact: ContactInput;
  passengers: PassengerFormInput[];
  segments: Array<{ flight_id: number; fare_class_id: number }>;
  seat_selections: SeatSelectionInput[];
  hold_ttl_seconds?: number; // 0 -> server default (10 min)
}


export interface PassengerDetail {
  id:                  number;
    passenger_type:      string;
    title:               string;
    first_name:          string;
    last_name:           string;
    gender:              string;
    birth_date:          Date|null
    nationality:         string;
    document_type:       string;
    document_number:     string;
    document_expired_at: Date|null;
}

export interface SegmentDetail {
    id:             number;
    flight_id:      number;
    fare_class_id:  number;
    status:         string;
    flight_number:  string;
    departure:      string;
    departure_name: string;
    departure_city: string;
    arrival:        string;
    arrival_name:   string;
    arrival_city:   string;
    departure_time: Date;
    arrival_time:   Date;
    flight_status:  string;
}

export interface SeatDetail {
  passenger_id:   number;
    segment_id:     number;
    flight_seat_id: number;
    seat_number:    string;
}

export interface PNRAncillaryDetail {
  id: number;
  passenger_id?: number;
  segment_id?: number;
  ancillary_code: string;
  ancillary_name: string;
  quantity: number;
  unit_price: string;
  total_price: string;
  status: string; // ACTIVE, CANCELLED, USED
  payment_status: string;
}




export interface PNRDetail {
    id:              number;
    booking_code:    string;
    status:          string;
    payment_status:  string;
    total_amount:    string;
    currency:        string;
    hold_expires_at: Date;
    contact_name:    string;
    contact_email:   string;
    contact_phone:   string;
    created_by:      number;
    departure:       string;
    arrival:         string;
    departure_date:  Date;
    trip_type:       string;
    passengers:      PassengerDetail[];
    segments:        SegmentDetail[];
    seats:           SeatDetail[];
    ancillaries:   PNRAncillaryDetail[];
}



export interface PNRSummary {
    id:             number;
    booking_code:   string;
    status:         string;
    payment_status: string;
    total_amount:   string;
    currency:       string;
    flight_number:  string;
    departure:      string;
    arrival:        string;
    departure_name: string;
    arrival_name:   string;
    departure_city: string;
    arrival_city:   string;
    departure_time: Date;
    arrival_time:   Date;
    trip_type:      string;
    created_at:     Date;
    expires_at?:     Date;
}

export interface ListPNRsQuery {
  page?: number;
  limit?: number;
  status?: string;
}

export interface ListPNRsResult {
  items: PNRSummary[];
  total: number;
  page: number;
  limit: number;
}

export interface Payment {
  ID: number;
  PaymentCode: string;
  PNRID: number;
  Amount: string;
  Currency: string;
  Method: string;
  Status: string;
  ExpiredAt?: string | null;
  PaidAt?: string | null;
}

export interface PaymentInfo {
  payment_id: number;
  payment_code: string;
  virtual_account_no: string;
  channel: string;
  expired_at: string;
  amount: string;
  currency: string;
  ticket_portion: string;
  ancillary_portion: string;
}

export interface CreatePaymentResponse {
  payment: PaymentInfo;
  pnr?: PNRDetail;
}

export interface CreatePaymentInput {
  pnr_id: number;
  channel?: string;
  payment_method?: 'DOKU_VA' | 'BALANCE';
}

export interface WalletBalance {
  balance: string;
  currency: string;
}

export interface WalletTransaction {
  id: number;
  type: 'TOPUP' | 'PAYMENT_DEBIT' | 'REFUND_CREDIT' | 'ADJUSTMENT';
  amount: string;
  balance_after: string;
  reference_type?: string;
  reference_id?: string;
  description?: string;
  created_at: string;
}

export interface WalletTransactionsResult {
  items: WalletTransaction[];
  total: number;
  page: number;
  limit: number;
}

export interface TopupInput {
  amount: number;
  channel?: string;
}

export interface TopupResult {
  topup_code: string;
  virtual_account_no: string;
  channel: string;
  expired_at: string;
  amount: string;
  currency: string;
}

export interface TopupStatus {
  topup_code: string;
  status: string;
  amount: string;
  currency: string;
  virtual_account_no?: string;
  channel?: string;
  expired_at?: string;
  paid_at?: string;
}

export interface AncillaryCategory {
  id: number;
  code: string;
  name: string;
  description: string | null;
}

export interface CatalogItem {
  ID: number;
  CategoryID: number;
  Code: string;
  Name: string;
  Description: string;
  IsActive: boolean;
  CurrentPrice?: string | null;
  Currency?: string;
  AvailableQuantity?: number | null;
}

/** booking_ancillaries row -- a purchased ancillary. */
export interface AncillaryPurchase {
  id: number;
  pnr_id: number;
  passenger_id: number | null;
  segment_id: number | null;
  ancillary_id: number;
  quantity: number;
  unit_price: number;
  total_price: number;
  status: 'ACTIVE' | 'CANCELLED' | string;
  payment_status: 'UNPAID' | 'PAID' | string;
}

/** POST /ancillaries/purchases body. Public. flight_id is required in practice now -- see ancillary.ts purchase() note on why. */
export interface PurchaseAncillaryInput {
  pnr_id: number;
  ancillary_id: number;
  flight_id: number;
  passenger_id?: number;
  segment_id?: number;
  quantity: number;
}

/** One ancillary chosen for one specific flight, before it's actually purchased. */
export interface SelectedAncillary {
  flightId: number;
  ancillaryId: number;
  quantity: number;
  /** Carried along so ReviewStep can total/display without re-fetching every flight's catalog. */
  name: string;
  unitPrice: string;
  currency: string;
}
export interface FacetBucket {
  value: string;
  count: number;
  min_price: string | null;
}

export interface FlightFacets {
  stops: FacetBucket[];
  departure_time: FacetBucket[];
  arrival_time: FacetBucket[];
  transit_airports: FacetBucket[];
  price: {
    min: string;
    max: string;
    currency: string;
  };
  duration: {
    min_minutes: number;
    max_minutes: number;
  };
}
