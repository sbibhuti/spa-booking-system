/**
 * थेरेपिस्ट ID → समय के अनुसार सॉर्ट की गई बुकिंग सूची।
 * दृश्यमान स्लॉट के लिए फ़िल्टर O(k) प्रति थेरेपिस्ट।
 */

export function buildTherapistIndex(bookings) {
  const map = new Map();
  for (const b of bookings) {
    const id = b.therapistId;
    if (!map.has(id)) map.set(id, []);
    map.get(id).push(b);
  }
  for (const arr of map.values()) {
    arr.sort((a, c) => a.startMinutes - c.startMinutes);
  }
  return map;
}

/**
 * दृश्यमान थेरेपिस्ट कॉलम और समय सीमा से बुकिंग चुनें।
 * @param {number} slotStart — पहला दृश्यमान स्लॉट इंडेक्स (0-based)
 * @param {number} slotEnd — आखिरी दृश्यमान स्लॉट इंडेक्स (inclusive)
 */
export function collectVisibleBookings(index, therapistIds, slotStart, slotEnd, dayStartMin, slotMinutes) {
  const out = [];
  const minMin = dayStartMin + slotStart * slotMinutes;
  const maxMin = dayStartMin + (slotEnd + 1) * slotMinutes;

  for (const tid of therapistIds) {
    const list = index.get(tid);
    if (!list) continue;
    for (const b of list) {
      const end = b.startMinutes + b.durationMinutes;
      if (end <= minMin) continue;
      if (b.startMinutes >= maxMin) break;
      out.push(b);
    }
  }
  return out;
}
