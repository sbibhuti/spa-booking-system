/** Utilities for 15-minute scheduler slots and pixel positioning. */

import dayjs from 'dayjs';

export const SLOT_MINUTES = 15;
/** Default day view: 09:00 to 18:00 */
export const DEFAULT_DAY_START_MIN = 9 * 60;
export const DEFAULT_DAY_END_MIN = 18 * 60;

export function minutesToSlotIndex(minutesFromMidnight, dayStartMin, slotMinutes = SLOT_MINUTES) {
  return Math.floor((minutesFromMidnight - dayStartMin) / slotMinutes);
}

export function slotIndexToMinutes(slotIndex, dayStartMin, slotMinutes = SLOT_MINUTES) {
  return dayStartMin + slotIndex * slotMinutes;
}

export function parseTimeToMinutes(hhmm) {
  if (!hhmm || typeof hhmm !== 'string') return NaN;
  const parts = hhmm.trim().split(':');
  if (parts.length !== 2) return NaN;
  const h = Number(parts[0]);
  const m = Number(parts[1]);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return NaN;
  return h * 60 + m;
}

export function formatMinutesAsLabel(minutesFromMidnight) {
  return dayjs()
    .startOf('day')
    .add(minutesFromMidnight, 'minute')
    .format('h:mm A');
}

/** Header hour label format, for example "09.00 AM" */
export function formatMinutesAsGridHour(minutesFromMidnight) {
  return dayjs()
    .startOf('day')
    .add(minutesFromMidnight, 'minute')
    .format('hh.mm A');
}

export function bookingToLayout(booking, dayStartMin, slotMinutes, headerRowCount = 1) {
  const startMin = booking.startMinutes;
  const dur = booking.durationMinutes;
  const slotStart = minutesToSlotIndex(startMin, dayStartMin, slotMinutes);
  const slotSpan = Math.max(1, Math.ceil(dur / slotMinutes));
  return {
    slotStart,
    slotSpan,
    gridRowStart: headerRowCount + slotStart,
  };
}
