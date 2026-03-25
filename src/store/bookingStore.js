import { create } from 'zustand';
import dayjs from 'dayjs';
import { DEFAULT_DAY_END_MIN, DEFAULT_DAY_START_MIN } from '../utils/calendarMath';
import { logger } from '../utils/logger';

export const useBookingStore = create((set) => ({
  selectedDate: dayjs().format('YYYY-MM-DD'),
  selectedOutletId: '1',
  searchQuery: '',
  slotMinutes: 15,
  dayStartMin: DEFAULT_DAY_START_MIN,
  dayEndMin: DEFAULT_DAY_END_MIN,
  therapistPage: 1,
  therapistsPerPage: 20,

  selectedBookingId: null,
  panelOpen: false,

  // Filter popover state
  filterAnchorEl: null,
  filterGroup: 'all',
  filterGender: null,
  filterStatus: {
    confirmed: true,
    checkedIn: true,
    cancelled: false,
    holding: true,
    checkInProgress: true,
    unconfirmed: true,
    completed: true,
    noShow: false,
  },
  filterTherapistIds: null,

  setSelectedDate: (d) => set({ selectedDate: d, therapistPage: 1 }),

  setOutlet: (id) => set({ selectedOutletId: String(id), therapistPage: 1 }),

  setSearchQuery: (q) => set({ searchQuery: q }),

  setTherapistPage: (page) =>
    set(() => ({
      therapistPage: Math.max(1, Number(page) || 1),
    })),

  setSlotMinutes: (m) => {
    const allowed = [15, 30, 60];
    const v = allowed.includes(m) ? m : 15;
    set({ slotMinutes: v });
  },

  openPanel: (bookingId) => {
    logger.userAction('panel_open', { bookingId });
    set({ selectedBookingId: bookingId, panelOpen: true });
  },

  closePanel: () => set({ panelOpen: false, selectedBookingId: null }),

  openFilter: (el) => set({ filterAnchorEl: el }),
  closeFilter: () => set({ filterAnchorEl: null }),
  setFilterGroup: (g) => set({ filterGroup: g, therapistPage: 1 }),
  setFilterGender: (g) => set({ filterGender: g }),
  setFilterStatus: (patch) =>
    set((s) => ({ filterStatus: { ...s.filterStatus, ...patch } })),
  setFilterTherapistIds: (ids) => set({ filterTherapistIds: ids, therapistPage: 1 }),
  resetFilters: () =>
    set({
      filterGroup: 'all',
      filterGender: null,
      filterTherapistIds: null,
      therapistPage: 1,
      filterStatus: {
        confirmed: true,
        checkedIn: true,
        cancelled: false,
        holding: true,
        checkInProgress: true,
        unconfirmed: true,
        completed: true,
        noShow: false,
      },
    }),
}));

export function selectFilteredTherapists(therapists, state) {
  let list = therapists;

  if (Array.isArray(state.filterTherapistIds)) {
    const ids = new Set(state.filterTherapistIds.map(String));
    list = list.filter((therapist) => ids.has(String(therapist.id)));
  }

  if (state.filterGroup === 'male') {
    list = list.filter((therapist) => therapist.gender === 'male');
  } else if (state.filterGroup === 'female') {
    list = list.filter((therapist) => therapist.gender === 'female');
  }

  return list;
}

export function selectFilteredBookings(bookings, state, therapists = []) {
  const visibleTherapists = selectFilteredTherapists(therapists, state);
  const therapistIds = new Set(visibleTherapists.map((t) => String(t.id)));
  let list = bookings;
  const q = state.searchQuery.trim().toLowerCase();
  if (q) {
    list = list.filter(
      (b) =>
        b.clientName.toLowerCase().includes(q) ||
        String(b.clientPhone).replace(/\s/g, '').includes(q.replace(/\s/g, '')) ||
        b.id.toLowerCase().includes(q)
    );
  }

  return list.filter((booking) => therapistIds.has(String(booking.therapistId)));
}

