import { useQuery } from '@tanstack/react-query';
import { fetchScheduleData } from '../api/scheduleApi';
import { scheduleKeys } from '../queries/scheduleKeys';
import { useBookingStore } from '../store/bookingStore';

export function useScheduleQuery() {
  const date = useBookingStore((s) => s.selectedDate);
  const outletId = useBookingStore((s) => s.selectedOutletId);

  return useQuery({
    queryKey: scheduleKeys.schedule(date, outletId),
    queryFn: () => fetchScheduleData({ date, outletId }),
  });
}
