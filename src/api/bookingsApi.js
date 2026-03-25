import dayjs from 'dayjs';
import { requestJson } from './apiClient';

function formatApiDate(date) {
  return dayjs(date).format('DD-MM-YYYY');
}

function minutesToApiTime(minutesFromMidnight) {
  const hours = Math.floor(minutesFromMidnight / 60);
  const minutes = minutesFromMidnight % 60;
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:00`;
}

function compactObject(value) {
  return Object.fromEntries(
    Object.entries(value).filter(([, entry]) => entry !== undefined && entry !== null && entry !== '')
  );
}

function serializeBookingPayload(payload) {
  const date = payload.date ? formatApiDate(payload.date) : undefined;
  const startTime =
    Number.isFinite(payload.startMinutes) && payload.startMinutes >= 0
      ? minutesToApiTime(payload.startMinutes)
      : undefined;

  return compactObject({
    ...payload,
    outlet: String(payload.outlet ?? 1),
    panel: payload.panel ?? 'outlet',
    outlet_type: String(payload.outlet_type ?? 2),
    booking_date: date,
    service_date: date,
    start_time: startTime,
    start_at: date && startTime ? `${date} ${startTime}` : undefined,
    duration: payload.durationMinutes,
    duration_minutes: payload.durationMinutes,
    therapist_id: payload.therapistId,
    client_id: payload.clientId,
    user_id: payload.clientId,
    service_id: payload.serviceId,
    room_id: payload.roomId,
    client_name: payload.clientName,
    client_phone: payload.clientPhone,
    customer_name: payload.clientName,
    customer_phone: payload.clientPhone,
    request_type: payload.requestType,
    membership_discount: payload.membershipDiscount ? 1 : 0,
    requested_therapist: payload.requestedTherapist ? 1 : 0,
    requested_room: payload.requestedRoom ? 1 : 0,
  });
}

export const fetchBookings = ({ startDate, endDate, outlet = 1 }) =>
  requestJson('/api/v1/bookings/outlet/booking/list', {
    query: {
      pagination: 1,
      daterange: `${formatApiDate(startDate)} / ${formatApiDate(endDate)}`,
      outlet,
      panel: 'outlet',
      view_type: 'calendar',
    },
  });

export const fetchBookingDetails = (id) =>
  requestJson(`/api/v1/bookings/booking-details/${id}`);

export const createBooking = (payload) =>
  requestJson('/api/v1/bookings/create', {
    method: 'POST',
    body: serializeBookingPayload(payload),
  });

export const updateBooking = (id, payload) =>
  requestJson(`/api/v1/bookings/${id}`, {
    method: 'POST',
    body: serializeBookingPayload(payload),
  });

export const updatePaymentStatus = (payload) =>
  requestJson('/api/v1/bookings/update/payment-status', {
    method: 'POST',
    body: payload,
  });

export const cancelBooking = (payload) =>
  requestJson('/api/v1/bookings/item/cancel', {
    method: 'POST',
    body: payload,
  });

export const deleteBooking = (id) =>
  requestJson(`/api/v1/bookings/destroy/${id}`, {
    method: 'DELETE',
  });
