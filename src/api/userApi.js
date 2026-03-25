import dayjs from 'dayjs';
import { requestJson } from './apiClient';

function formatUserListDate(date) {
  return dayjs(date).format('YYYY-MM-DD');
}

function firstDefined(...values) {
  return values.find((value) => value !== undefined && value !== null && value !== '');
}

function getNested(source, path) {
  return path.split('.').reduce((value, key) => value?.[key], source);
}

function extractCollection(payload) {
  if (Array.isArray(payload)) return payload;

  const candidates = [
    payload?.data,
    payload?.data?.data,
    payload?.data?.data?.list,
    payload?.results,
    payload?.rows,
    payload?.items,
    payload?.users,
  ];

  const direct = candidates.find(Array.isArray);
  if (direct) return direct;

  if (payload && typeof payload === 'object') {
    const nested = Object.values(payload).find(Array.isArray);
    if (nested) return nested;
  }

  return [];
}

function normalizeUser(item) {
  const id = String(firstDefined(item.id, item.user_id, getNested(item, 'user.id'), ''));
  const name = String(
    firstDefined(item.name, item.full_name, item.client_name, getNested(item, 'user.name'), 'Guest')
  );
  const phone = String(
    firstDefined(item.phone, item.mobile, item.client_phone, item.contact_number, getNested(item, 'user.phone'), '')
  );
  const clientSinceRaw = firstDefined(item.client_since, item.created_at, getNested(item, 'user.created_at'));

  return {
    id,
    name,
    phone,
    displayId: String(firstDefined(item.display_id, item.customer_no, item.code, id)),
    clientSince: clientSinceRaw ? dayjs(clientSinceRaw).format('MMMM YYYY') : '',
    membershipDiscount: Boolean(firstDefined(item.membership_discount, item.membershipDiscount, 0)),
    raw: item,
  };
}

function serializeCreateUserPayload(payload) {
  return {
    ...payload,
    name: payload.name,
    full_name: payload.name,
    client_name: payload.name,
    phone: payload.phone,
    mobile: payload.phone,
    client_phone: payload.phone,
  };
}

export const fetchUsers = ({ startDate, endDate }) =>
  requestJson('/api/v1/users', {
    query: {
      pagination: 1,
      daterange: `${formatUserListDate(startDate)} / ${formatUserListDate(endDate)}`,
    },
  }).then((response) => extractCollection(response?.data?.data?.list?.users).map(normalizeUser));

export const fetchUser = (id) =>
  requestJson(`/api/v1/users/${id}`).then((response) => normalizeUser(response?.data ?? response));

export const createUser = (payload) =>
  requestJson('/api/v1/users/create', {
    method: 'POST',
    body: serializeCreateUserPayload(payload),
  }).then((response) => normalizeUser(response?.data ?? response));
