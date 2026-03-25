/**
 * Greedy column assignment (sorted by start) + per-event max concurrent count
 * so overlapping bookings can be drawn side-by-side within a therapist column.
 */

function endMin(b) {
  return b.startMinutes + b.durationMinutes;
}

/**
 * Max simultaneous bookings during [rangeStart, rangeEnd) among `bookings`.
 */
function maxConcurrentInWindow(bookings, rangeStart, rangeEnd) {
  const relevant = bookings.filter(
    (o) => o.startMinutes < rangeEnd && endMin(o) > rangeStart
  );
  const points = [];
  for (const o of relevant) {
    const s = Math.max(o.startMinutes, rangeStart);
    const e = Math.min(endMin(o), rangeEnd);
    if (s < e) {
      points.push([s, 1], [e, -1]);
    }
  }
  points.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  let cur = 0;
  let max = 0;
  for (const p of points) {
    cur += p[1];
    max = Math.max(max, cur);
  }
  return Math.max(1, max);
}

/**
 * @param {object[]} bookings — same therapist column
 * @returns {Map<string, { columnIndex: number, maxConcurrent: number }>}
 */
export function layoutOverlappingInColumn(bookings) {
  const layout = new Map();
  if (!bookings.length) return layout;

  const sorted = [...bookings].sort((a, b) => {
    if (a.startMinutes !== b.startMinutes) return a.startMinutes - b.startMinutes;
    return String(a.id).localeCompare(String(b.id));
  });

  const columnEnds = [];

  for (const b of sorted) {
    const end = endMin(b);
    let col = 0;
    while (col < columnEnds.length && columnEnds[col] > b.startMinutes) {
      col += 1;
    }
    if (col === columnEnds.length) {
      columnEnds.push(end);
    } else {
      columnEnds[col] = end;
    }

    const maxConcurrent = maxConcurrentInWindow(sorted, b.startMinutes, endMin(b));
    layout.set(b.id, { columnIndex: col, maxConcurrent });
  }

  return layout;
}
