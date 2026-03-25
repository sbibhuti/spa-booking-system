import dayjs from 'dayjs';
import { requestJson } from './apiClient';
import * as bookingsApi from './bookingsApi';
import { generateBookingsForDay, getCatalog, DEMO_THERAPISTS } from '../mock/seedData';

const DEFAULT_OUTLET_ID = '1';
const DEFAULT_OUTLET_TYPE = '2';
const DEFAULT_SERVICE_TIME = '12:00:00';

function hasApiBase() {
  return Boolean(process.env.REACT_APP_API_BASE_URL);
}

function hasApiToken() {
  return Boolean(process.env.REACT_APP_API_TOKEN);
}

function isUsingDevProxy() {
  return process.env.REACT_APP_USE_DEV_PROXY === '1';
}

export function shouldUseMock() {
  return process.env.REACT_APP_USE_MOCK === '1' || (!hasApiBase() && !isUsingDevProxy()) || !hasApiToken();
}

export const OUTLETS = [{ id: DEFAULT_OUTLET_ID, name: 'Outlet 1' }];

function formatApiDate(date) {
  return dayjs(date).format('DD-MM-YYYY');
}

function formatApiDateTime(date, time = DEFAULT_SERVICE_TIME) {
  return `${formatApiDate(date)} ${time}`;
}

function asArray(value) {
  if (Array.isArray(value)) return value;
  return [];
}

function firstDefined(...values) {
  return values.find((value) => value !== undefined && value !== null && value !== '');
}

function getNested(source, path) {
  return path.split('.').reduce((value, key) => value?.[key], source);
}

function extractCollection(payload, key) {
  if (Array.isArray(payload?.data)) return payload?.data;
  const {list} = payload?.data?.data;
  if (Array.isArray(list[key])) return list[key];

  return [];
}

function normalizeGender(value) {
  const normalized = String(value || '').toLowerCase();
  if (normalized.startsWith('f')) return 'female';
  return 'male';
}

function normalizeStatus(value) {
  const raw = String(value || '').trim().toLowerCase();
  if (!raw) return 'confirmed';
  return raw
    .replace(/\s+/g, '_')
    .replace('checked_in', 'checkedIn')
    .replace('check_in', 'checkedIn')
    .replace('check-in', 'checkedIn')
    .replace('check_in_progress', 'checkInProgress')
    .replace('check-in_progress', 'checkInProgress')
    .replace('no_show', 'noShow')
    .replace('no-show', 'noShow');
}

function parseDateValue(value, fallbackDate) {
  if (!value) return fallbackDate;

  const text = String(value).trim();
  const isoDate = text.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (isoDate) return `${isoDate[1]}-${isoDate[2]}-${isoDate[3]}`;

  const reversedDate = text.match(/^(\d{2})-(\d{2})-(\d{4})/);
  if (reversedDate) return `${reversedDate[3]}-${reversedDate[2]}-${reversedDate[1]}`;

  const isoSlashDate = text.match(/^(\d{4})\/(\d{2})\/(\d{2})/);
  if (isoSlashDate) return `${isoSlashDate[1]}-${isoSlashDate[2]}-${isoSlashDate[3]}`;

  const reversedSlashDate = text.match(/^(\d{2})\/(\d{2})\/(\d{4})/);
  if (reversedSlashDate) return `${reversedSlashDate[3]}-${reversedSlashDate[2]}-${reversedSlashDate[1]}`;

  const generic = dayjs(value);
  return generic.isValid() ? generic.format('YYYY-MM-DD') : fallbackDate;
}

function parseMinutes(value) {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (!value) return null;

  const text = String(value).trim();
  const hhmm = text.match(/(\d{1,2}):(\d{2})/);
  if (hhmm) {
    return Number(hhmm[1]) * 60 + Number(hhmm[2]);
  }

  const parsed = dayjs(text);
  if (parsed.isValid()) {
    return parsed.hour() * 60 + parsed.minute();
  }

  return null;
}

function inferDuration(item, startMinutes) {
  const direct = Number(
    firstDefined(
      item.durationMinutes,
      item.duration_minutes,
      item.duration,
      item.service_duration,
      item.slot_duration,
      item.total_duration
    )
  );

  if (Number.isFinite(direct) && direct > 0) return direct;

  const endMinutes = parseMinutes(
    firstDefined(item.end_time, item.end_at, item.end_datetime, item.to_time)
  );

  if (Number.isFinite(startMinutes) && Number.isFinite(endMinutes) && endMinutes > startMinutes) {
    return endMinutes - startMinutes;
  }

  return 60;
}

function normalizeServiceItem(item, index) {
  const id = String(firstDefined(item.id, item.service_id, item.category_id, item.value, `service-${index + 1}`));
  const name = String(firstDefined(item.name, item.service_name, item.category_name, item.title, id));
  return { id, name, raw: item };
}

function normalizeTherapistItem(item, index) {
  const id = String(item.id);
  const name = String(
    firstDefined(
      item.name,
      item.full_name,
      item.alias,
      getNested(item, 'user.name'),
      `Therapist ${index + 1}`
    )
  );

  return {
    id,
    name,
    gender: normalizeGender(firstDefined(item.gender, item.sex, getNested(item, 'user.gender'))),
    displayNumber: Number(item.therapist_id),
    services: asArray(firstDefined(item.services, item.service_categories, item.categories)).map(normalizeServiceItem),
    raw: item,
  };
}

function normalizeRoomItem(item, index) {
  const id = String(firstDefined(item.id, item.room_id, item.resource_id, item.value, `room-${index + 1}`));
  const name = String(firstDefined(item.name, item.room_name, item.resource_name, item.title, id));
  return { id, name, raw: item };
}

function normalizeBookingItem(item, fallbackDate) {
  const id = String(firstDefined(item.id, item.booking_id, getNested(item, 'booking.id'), `booking-${Math.random()}`));
  const therapistId = String(
    firstDefined(
      item.therapistId,
      item.therapist_id,
      getNested(item, 'therapist.id'),
      getNested(item, 'staff.id'),
      getNested(item, 'employee.id'),
      ''
    )
  );
  const serviceId = String(
    firstDefined(
      item.serviceId,
      item.service_id,
      getNested(item, 'service.id'),
      getNested(item, 'service_category.id'),
      ''
    )
  );
  const roomId = firstDefined(item.roomId, item.room_id, getNested(item, 'room.id'));
  const startMinutes =
    parseMinutes(
      firstDefined(
        item.startMinutes,
        item.start_time,
        item.start_at,
        item.booking_time,
        item.time,
        item.service_at,
        getNested(item, 'slot.start')
      )
    ) ?? 0;

  return {
    id,
    date: parseDateValue(
      firstDefined(item.date, item.booking_date, item.service_date, item.start_at, item.created_at),
      fallbackDate
    ),
    therapistId,
    serviceId,
    serviceName: String(
      firstDefined(
        item.serviceName,
        item.service_name,
        getNested(item, 'service.name'),
        getNested(item, 'service_category.name'),
        'Service'
      )
    ),
    roomId: roomId != null ? String(roomId) : '',
    roomName: String(firstDefined(item.roomName, item.room_name, getNested(item, 'room.name'), '')),
    clientName: String(
      firstDefined(
        item.clientName,
        item.client_name,
        item.customer_name,
        item.user_name,
        getNested(item, 'user.name'),
        getNested(item, 'customer.name'),
        'Guest'
      )
    ),
    clientPhone: String(
      firstDefined(
        item.clientPhone,
        item.client_phone,
        item.phone,
        item.mobile,
        item.contact_number,
        getNested(item, 'user.phone'),
        getNested(item, 'customer.phone'),
        ''
      )
    ),
    startMinutes,
    durationMinutes: inferDuration(item, startMinutes),
    requestType: String(firstDefined(item.requestType, item.request_type, item.booking_type, '')),
    notes: String(firstDefined(item.notes, item.note, item.remark, item.remarks, '')),
    requestedTherapist: Boolean(firstDefined(item.requestedTherapist, item.requested_therapist, 0)),
    requestedRoom: Boolean(firstDefined(item.requestedRoom, item.requested_room, 0)),
    membershipDiscount: Boolean(firstDefined(item.membershipDiscount, item.membership_discount, 0)),
    status: normalizeStatus(firstDefined(item.status, item.booking_status, item.state)),
    bookedOn: firstDefined(item.bookedOn, item.booked_on, item.created_at, null),
    bookedBy: String(firstDefined(item.bookedBy, item.booked_by, item.created_by_name, item.created_by, '')),
    updatedBy: String(firstDefined(item.updatedBy, item.updated_by, item.updated_by_name, '')),
    cancelledBy: String(firstDefined(item.cancelledBy, item.cancelled_by, item.cancelled_by_name, '')),
    clientSince: firstDefined(item.clientSince, item.client_since, getNested(item, 'user.created_at'), null),
    source: String(firstDefined(item.source, item.booking_source, item.channel, '')),
    depositAmount: Number(firstDefined(item.depositAmount, item.deposit_amount, 0)) || 0,
    raw: item,
  };
}

function uniqueById(list) {
  const seen = new Set();
  return list.filter((item) => {
    const key = String(item.id);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function buildRoomCatalog(roomResponse, bookings) {
  const roomItems = extractCollection(roomResponse, "bookings").map(normalizeRoomItem);
  const bookingRooms = bookings
    .filter((booking) => booking.roomId || booking.roomName)
    .map((booking, index) => ({
      id: booking.roomId || `room-booking-${index + 1}`,
      name: booking.roomName || `Room ${index + 1}`,
    }));

  return uniqueById([...roomItems, ...bookingRooms]).sort((a, b) => a.name.localeCompare(b.name));
}

export const fetchTherapists = ({ outlet = DEFAULT_OUTLET_ID, date }) =>
  requestJson('/api/v1/therapists', {
    query: {
      availability: 1,
      outlet,
      service_at: formatApiDateTime(date),
      services: 1,
      status: 1,
      pagination: 0,
      panel: 'outlet',
      outlet_type: DEFAULT_OUTLET_TYPE,
      leave: 0,
    },
  });

export const fetchTherapistTimings = ({ outlet = DEFAULT_OUTLET_ID, startDate, endDate }) =>
  requestJson('/api/v1/therapist-timings', {
    query: {
      start_date: formatApiDate(startDate),
      end_date: formatApiDate(endDate),
      outlet,
    },
  });

export const fetchServices = ({ outlet = DEFAULT_OUTLET_ID }) =>
  requestJson('/api/v1/service-category', {
    query: {
      outlet_type: DEFAULT_OUTLET_TYPE,
      outlet,
      pagination: 0,
      panel: 'outlet',
    },
  });

export const fetchRoomBookings = ({ outlet = DEFAULT_OUTLET_ID, date, duration = 60 }) =>
  requestJson(`/api/v1/room-bookings/outlet/${outlet}`, {
    query: {
      date: formatApiDate(date),
      panel: 'outlet',
      duration,
    },
  });

/**
 * @returns {Promise<{ therapists: object[], bookings: object[], services: object[], rooms: object[], outlets: object[] }>}
 */
export async function fetchScheduleData({ date, outletId }) {
  const outlet = String(outletId || DEFAULT_OUTLET_ID);
  const outlets = OUTLETS;
  const catalog = getCatalog();

  if (shouldUseMock()) {
    const therapists = DEMO_THERAPISTS;
    const bookings = generateBookingsForDay(date, therapists, 96);
    return {
      therapists,
      bookings,
      services: catalog.services,
      rooms: catalog.rooms,
      outlets,
    };
  }

  const [therapistsResponse, bookingsResponse, servicesResponse, roomBookingsResponse] = await Promise.all([
    fetchTherapists({ outlet, date }),
    bookingsApi.fetchBookings({ startDate: date, endDate: date, outlet }),
    fetchServices({ outlet }),
    fetchRoomBookings({ outlet, date }).catch(() => null),
  ]);

  const therapists = uniqueById(extractCollection(therapistsResponse, 'staffs').map(normalizeTherapistItem));

  const bookings = extractCollection(bookingsResponse, "bookings")
    .map((item) => normalizeBookingItem(item, date))
    .filter((booking) => booking.therapistId);
  const services = uniqueById(extractCollection(servicesResponse, "category").map(normalizeServiceItem));
  const rooms = buildRoomCatalog(roomBookingsResponse, bookings);

  return {
    therapists,
    bookings,
    services: services.length ? services : catalog.services,
    rooms: rooms.length ? rooms : catalog.rooms,
    outlets,
  };
}
