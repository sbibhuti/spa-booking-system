import { DEFAULT_DAY_START_MIN, DEFAULT_DAY_END_MIN } from '../utils/calendarMath';

/** मॉक स्क्रीन के अनुसार थेरेपिस्ट (संख्या बैज के साथ) */
export const DEMO_THERAPISTS = [
  { id: 't1', displayNumber: 1, name: 'Chacha', gender: 'female' },
  { id: 't8', displayNumber: 8, name: 'James', gender: 'male' },
  { id: 't2', displayNumber: 2, name: 'Laksa', gender: 'female' },
  { id: 't4', displayNumber: 4, name: 'Lily', gender: 'female' },
  { id: 't5', displayNumber: 5, name: 'Mozza', gender: 'female' },
  { id: 't14', displayNumber: 14, name: 'Nina', gender: 'female' },
  { id: 't10', displayNumber: 10, name: 'Philip', gender: 'male' },
];

const SERVICES = [
  { id: 's1', name: '90 Min Tui Na / Acupressure' },
  { id: 's2', name: '60 Mins Body Therapy' },
  { id: 's3', name: '60 Min Slimming Massage' },
  { id: 's4', name: '60 Min Tui Na for Kids' },
  { id: 's5', name: '90 Min Swedish/Relaxing Massage' },
  { id: 's6', name: '30 Mins Foot Reflexology' },
  { id: 's7', name: '120 Mins Body Therapy' },
];

const ROOMS = [
  { id: 'r1', name: '806 Couples Room' },
  { id: 'r2', name: '808 Couples Room' },
  { id: 'r3', name: '305 Couples Room' },
];

const SAMPLE_NAMES = [
  'Victoria Baker',
  'Yashika Yeo',
  'Gerald Tan',
  'Akiko Goma',
  'Eric Tan',
  'Felicia Wang',
];

function pick(arr, i) {
  return arr[i % arr.length];
}

export function generateTherapists(count = 200) {
  if (count <= DEMO_THERAPISTS.length) {
    return DEMO_THERAPISTS.slice(0, count);
  }
  const list = [...DEMO_THERAPISTS];
  let n = DEMO_THERAPISTS.length;
  while (list.length < count) {
    const female = n % 2 === 0;
    list.push({
      id: `tx${n}`,
      displayNumber: n + 1,
      name: `Staff ${n + 1}`,
      gender: female ? 'female' : 'male',
    });
    n += 1;
  }
  return list;
}

export function getCatalog() {
  return {
    services: SERVICES,
    rooms: ROOMS,
  };
}

/**
 * एक दिन के लिए बुकिंग — प्रति थेरेपिस्ट समय स्लॉट ओवरलैप नहीं (ग्रिड पठनीय रहे)।
 */
export function generateBookingsForDay(dateStr, therapists, count = 2000) {
  const dayStart = DEFAULT_DAY_START_MIN;
  const dayEnd = DEFAULT_DAY_END_MIN;
  const slotMinutes = 15;
  const maxSlots = Math.max(1, Math.floor((dayEnd - dayStart) / slotMinutes));

  /** therapistId -> ordered non-overlapping intervals [start, end) */
  const occupied = new Map();
  for (const t of therapists) {
    occupied.set(t.id, []);
  }

  const bookings = [];
  let i = 0;
  let guard = 0;
  const maxAttempts = count * 80;

  while (bookings.length < count && guard < maxAttempts) {
    guard += 1;
    const therapist = therapists[i % therapists.length];
    i += 1;

    const durationMinutes = pick([30, 45, 60, 60, 90], bookings.length);
    const intervals = occupied.get(therapist.id);

    let placed = false;
    for (let slot = 0; slot <= maxSlots - Math.ceil(durationMinutes / slotMinutes); slot += 1) {
      const startMinutes = dayStart + slot * slotMinutes;
      const endMinutes = startMinutes + durationMinutes;
      if (endMinutes > dayEnd) break;

      const overlaps = intervals.some(
        ([a, b]) => startMinutes < b && endMinutes > a
      );
      if (overlaps) continue;

      intervals.push([startMinutes, endMinutes]);
      intervals.sort((x, y) => x[0] - y[0]);

      const svc = SERVICES[bookings.length % SERVICES.length];
      const room = ROOMS[bookings.length % ROOMS.length];
      const id = `b-${dateStr}-${bookings.length + 1}`;
      const clientName = pick(SAMPLE_NAMES, bookings.length);

      const statuses = [
        'scheduled',
        'confirmed',
        'checkedIn',
        'completed',
        'scheduled',
        'confirmed',
      ];
      const st = statuses[bookings.length % statuses.length];

      bookings.push({
        id,
        clientName,
        clientPhone: `+65 ${String(9000 + (bookings.length % 999)).padStart(4, '0')} ${String(1000 + (bookings.length % 8999)).padStart(4, '0')}`,
        clientSince: 'December 2023',
        therapistId: therapist.id,
        serviceId: svc.id,
        serviceName: svc.name,
        roomId: room.id,
        roomName: room.name,
        date: dateStr,
        startMinutes,
        durationMinutes,
        status: st,
        requestedTherapist: bookings.length % 7 === 0,
        requestedRoom: bookings.length % 11 === 0,
        notes:
          bookings.length % 6 === 0
            ? 'I have an allergy to eucalyptus, lavender, and citrus oils. Please avoid using them in my body massage.'
            : '',
        requestType: bookings.length % 5 === 0 ? 'Soft, China' : '',
        source: pick(['By Phone', 'Website', 'Walk-in'], bookings.length),
        membershipDiscount: bookings.length % 9 === 0,
        depositAmount: bookings.length % 25 === 0 ? 50 : 0,
        bookedOn: `${dateStr}T08:00:00`,
        bookedBy: 'Reception',
        updatedBy: '',
        cancelledBy: '',
      });

      placed = true;
      break;
    }

    if (!placed) {
      /* इस थेरेपिस्ट के लिए जगह नहीं — अगला थेरेपिस्ट */
      continue;
    }
  }

  return bookings;
}
