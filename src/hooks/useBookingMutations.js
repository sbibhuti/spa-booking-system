import { useMutation, useQueryClient } from '@tanstack/react-query';
import * as bookingsApi from '../api/bookingsApi';
import { shouldUseMock } from '../api/scheduleApi';
import { scheduleKeys } from '../queries/scheduleKeys';
import { useBookingStore } from '../store/bookingStore';
import { logger } from '../utils/logger';

function normalizePatch(payload, date) {
  return { ...payload, date };
}

export function useBookingMutations() {
  const queryClient = useQueryClient();
  const date = useBookingStore((s) => s.selectedDate);
  const outletId = useBookingStore((s) => s.selectedOutletId);
  const key = scheduleKeys.schedule(date, outletId);

  const patchCache = (fn) => {
    queryClient.setQueryData(key, (old) => {
      if (!old) return old;
      return fn(old);
    });
  };

  const createBooking = useMutation({
    mutationFn: async (payload) => {
      if (shouldUseMock()) {
        const id = `b-${date}-${Date.now()}`;
        return { ...payload, id, date };
      }
      return bookingsApi.createBooking(normalizePatch(payload, date));
    },
    onSuccess: (created) => {
      logger.userAction('booking_created', { id: created.id });
      if (shouldUseMock()) {
        patchCache((old) => ({
          ...old,
          bookings: [...old.bookings, created],
        }));
      } else {
        queryClient.invalidateQueries({ queryKey: key });
      }
    },
  });

  const updateBooking = useMutation({
    mutationFn: async ({ id, patch }) => {
      if (shouldUseMock()) {
        return { id, ...patch };
      }
      return bookingsApi.updateBooking(id, patch);
    },
    onSuccess: (updated, { id }) => {
      logger.userAction('booking_edited', { id });
      if (shouldUseMock()) {
        patchCache((old) => ({
          ...old,
          bookings: old.bookings.map((b) => (b.id === id ? { ...b, ...updated } : b)),
        }));
      } else {
        queryClient.invalidateQueries({ queryKey: key });
      }
    },
  });

  const removeBooking = useMutation({
    mutationFn: async (id) => {
      if (shouldUseMock()) {
        return { id };
      }
      return bookingsApi.deleteBooking(id);
    },
    onSuccess: (_, id) => {
      logger.userAction('booking_deleted', { id });
      if (shouldUseMock()) {
        patchCache((old) => ({
          ...old,
          bookings: old.bookings.filter((b) => b.id !== id),
        }));
      } else {
        queryClient.invalidateQueries({ queryKey: key });
      }
    },
  });

  return { createBooking, updateBooking, removeBooking };
}
