import { create } from 'zustand';

interface BookingLookupState {
  open: boolean;
  initialCode: string;
  show: (code?: string) => void;
  hide: () => void;
}


export const useBookingLookup = create<BookingLookupState>((set) => ({
  open: false,
  initialCode: '',
  show: (code = '') => set({ open: true, initialCode: code }),
  hide: () => set({ open: false }),
}));
