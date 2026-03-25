import React, { memo, useCallback, useEffect, useMemo, useState } from 'react';
import { Avatar, Box, Typography } from '@mui/material';
import { Grid } from 'react-window';
import {
  useBookingStore,
  selectFilteredBookings,
  selectFilteredTherapists,
} from '../store/bookingStore';
import { collectVisibleBookings, buildTherapistIndex } from '../utils/bookingIndex';
import { useScheduleQuery } from '../hooks/useScheduleQuery';
import { BookingBlock } from './BookingBlock';
import { formatMinutesAsGridHour } from '../utils/calendarMath';
import { layoutOverlappingInColumn } from '../utils/eventOverlapLayout';

const TIME_COL_WIDTH = 88;
const COL_WIDTH = 148;
const HEADER_ROW_HEIGHT = 72;
const SLOT_ROW_HEIGHT = 28;

const CalendarCell = memo(function CalendarCell(props) {
  const { columnIndex, rowIndex, style, therapists, dayStartMin, slotMinutes } = props;

  if (rowIndex === 0) {
    if (columnIndex === 0) {
      return (
        <div style={{ ...style, background: '#faf8f6', borderBottom: '1px solid #e8e0d8' }} />
      );
    }

    const therapist = therapists[columnIndex - 1];
    const female = therapist.gender === 'female';
    const bg = female ? '#EC4899' : '#3B82F6';
    const num =
      therapist.displayNumber != null ? String(therapist.displayNumber) : String(columnIndex);

    return (
      <Box
        sx={{
          ...style,
          display: 'flex',
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 1,
          borderBottom: '1px solid #e8e0d8',
          borderLeft: '1px solid #e8e0d8',
          background: '#fff',
        }}
      >
        <Avatar sx={{width:30, height: 30, fontSize: 12, background: bg}}>{num}</Avatar>
        <Box sx={{lineHeight: 1}}>
          <Typography variant='subtitle2' fontWeight={600}>{therapist.name}</Typography>
          <Typography variant='caption'>{female ? 'Female' : 'Male'}</Typography>
        </Box>
      </Box>
    );
  }

  if (columnIndex === 0) {
    const slotIdx = rowIndex - 1;
    const minute = dayStartMin + slotIdx * slotMinutes;
    const isHour = minute % 60 === 0;

    return (
      <div
        style={{
          ...style,
          fontSize: 11,
          color: '#616161',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'flex-end',
          justifyContent: 'flex-start',
          paddingRight: 8,
          paddingTop: 2,
          borderBottom: '1px solid #eceff1',
          background: '#fafafa',
        }}
      >
        {isHour ? (
          <span style={{ fontWeight: 700, color: '#424242' }}>{formatMinutesAsGridHour(minute)}</span>
        ) : (
          <span style={{ fontSize: 10, color: '#bdbdbd' }}> </span>
        )}
      </div>
    );
  }

  return (
    <div
      style={{
        ...style,
        borderLeft: '1px solid #eceff1',
        borderBottom: '1px solid #eceff1',
        background: rowIndex % 2 === 0 ? '#fff' : '#fcfcfc',
      }}
    />
  );
});

function useTherapistIndexMap(therapists) {
  return useMemo(() => {
    const map = new Map();
    therapists.forEach((therapist, index) => map.set(String(therapist.id), index));
    return map;
  }, [therapists]);
}

function CalendarBoard() {
  const { data, isLoading } = useScheduleQuery();
  const allTherapists = useMemo(() => data?.therapists ?? [], [data?.therapists]);
  const rawBookings = useMemo(() => data?.bookings ?? [], [data?.bookings]);

  const searchQuery = useBookingStore((s) => s.searchQuery);
  const filterTherapistIds = useBookingStore((s) => s.filterTherapistIds);
  const filterGroup = useBookingStore((s) => s.filterGroup);
  const therapistPage = useBookingStore((s) => s.therapistPage);
  const therapistsPerPage = useBookingStore((s) => s.therapistsPerPage);
  const setTherapistPage = useBookingStore((s) => s.setTherapistPage);

  const filterState = useMemo(
    () => ({ searchQuery, filterTherapistIds, filterGroup }),
    [searchQuery, filterTherapistIds, filterGroup]
  );

  const filteredTherapists = useMemo(
    () => selectFilteredTherapists(allTherapists, filterState),
    [allTherapists, filterState]
  );

  const totalPages = Math.max(1, Math.ceil(filteredTherapists.length / therapistsPerPage));
  const currentPage = Math.min(therapistPage, totalPages);

  useEffect(() => {
    if (currentPage !== therapistPage) {
      setTherapistPage(currentPage);
    }
  }, [currentPage, setTherapistPage, therapistPage]);

  const therapists = useMemo(() => {
    const start = (currentPage - 1) * therapistsPerPage;
    return filteredTherapists.slice(start, start + therapistsPerPage);
  }, [currentPage, filteredTherapists, therapistsPerPage]);

  const bookings = useMemo(() => {
    const visibleTherapistIds = new Set(therapists.map((therapist) => String(therapist.id)));
    return selectFilteredBookings(rawBookings, filterState, allTherapists).filter((booking) =>
      visibleTherapistIds.has(String(booking.therapistId))
    );
  }, [allTherapists, filterState, rawBookings, therapists]);

  const therapistIndex = useMemo(() => buildTherapistIndex(bookings), [bookings]);

  const dayStartMin = useBookingStore((s) => s.dayStartMin);
  const dayEndMin = useBookingStore((s) => s.dayEndMin);
  const slotMinutes = useBookingStore((s) => s.slotMinutes);
  const openPanel = useBookingStore((s) => s.openPanel);

  const [visible, setVisible] = useState({
    rowStart: 0,
    rowStop: 0,
    colStart: 0,
    colStop: 0,
  });

  const onCellsRendered = useCallback((viewport) => {
    setVisible({
      rowStart: viewport.rowStartIndex,
      rowStop: viewport.rowStopIndex,
      colStart: viewport.columnStartIndex,
      colStop: viewport.columnStopIndex,
    });
  }, []);

  const slotCount = Math.max(1, Math.ceil((dayEndMin - dayStartMin) / slotMinutes));
  const rowCount = 1 + slotCount;
  const columnCount = therapists.length + 1;

  const totalWidth = TIME_COL_WIDTH + therapists.length * COL_WIDTH;
  const totalHeight = HEADER_ROW_HEIGHT + slotCount * SLOT_ROW_HEIGHT;

  const therapistIdxMap = useTherapistIndexMap(therapists);
  const bookingIdSet = useMemo(() => new Set(bookings.map((booking) => booking.id)), [bookings]);

  const visibleBookings = useMemo(() => {
    if (!therapists.length) return [];

    const slotStart = Math.max(0, visible.rowStart - 1);
    const slotEnd = Math.max(0, visible.rowStop - 1);
    const columnStart = visible.colStart;
    const columnStop = visible.colStop;
    const therapistStart = Math.max(0, columnStart - 1);
    const therapistStop = Math.min(therapists.length - 1, Math.max(0, columnStop - 1));

    if (therapistStart > therapistStop) return [];

    const slice = therapists
      .slice(therapistStart, therapistStop + 1)
      .map((therapist) => String(therapist.id));

    return collectVisibleBookings(
      therapistIndex,
      slice,
      slotStart,
      slotEnd,
      dayStartMin,
      slotMinutes
    ).filter((booking) => bookingIdSet.has(booking.id));
  }, [visible, therapistIndex, therapists, dayStartMin, slotMinutes, bookingIdSet]);

  const layoutById = useMemo(() => {
    const byTherapist = new Map();
    for (const booking of bookings) {
      const key = String(booking.therapistId);
      if (!byTherapist.has(key)) byTherapist.set(key, []);
      byTherapist.get(key).push(booking);
    }

    const map = new Map();
    for (const [, list] of byTherapist) {
      const layout = layoutOverlappingInColumn(list);
      for (const [id, meta] of layout) {
        map.set(id, meta);
      }
    }

    return map;
  }, [bookings]);

  const cellProps = useMemo(
    () => ({
      therapists,
      dayStartMin,
      slotMinutes,
    }),
    [therapists, dayStartMin, slotMinutes]
  );

  const rowHeightFn = useCallback((index) => (index === 0 ? HEADER_ROW_HEIGHT : SLOT_ROW_HEIGHT), []);
  const columnWidthFn = useCallback((index) => (index === 0 ? TIME_COL_WIDTH : COL_WIDTH), []);
  const handleSelect = useCallback((id) => openPanel(id), [openPanel]);

  if (isLoading && !allTherapists.length) {
    return null;
  }

  if (!therapists.length) {
    return (
      <Box sx={{ p: 4, flex: 1, textAlign: 'center' }}>
        <Typography color="text.secondary">No therapists available for the current filter.</Typography>
      </Box>
    );
  }

  return (
    <Box
      className="calendar-board"
      sx={{
        flex: 1,
        minWidth: 0,
        minHeight: 480,
        bgcolor: 'background.paper',
        m: 0,
        mb: 1.5,
        borderRadius: 1,
        border: 'none',
        overflow: 'hidden',
      }}
    >
      <Grid
        className="calendar-grid"
        columnCount={columnCount}
        rowCount={rowCount}
        columnWidth={columnWidthFn}
        rowHeight={rowHeightFn}
        cellComponent={CalendarCell}
        cellProps={cellProps}
        onCellsRendered={onCellsRendered}
        overscanCount={2}
        style={{ width: '100%', height: '100%', minHeight: 480 }}
        defaultHeight={640}
        defaultWidth={900}
      >
        <div
          className="booking-overlay"
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            width: totalWidth,
            height: totalHeight,
            pointerEvents: 'none',
            zIndex: 2,
          }}
        >
          {visibleBookings.map((booking) => {
            const index = therapistIdxMap.get(String(booking.therapistId));
            if (index == null) return null;

            const slotStart = (booking.startMinutes - dayStartMin) / slotMinutes;
            const leftBase = TIME_COL_WIDTH + index * COL_WIDTH;
            const top = HEADER_ROW_HEIGHT + slotStart * SLOT_ROW_HEIGHT;
            const rowSpan = Math.max(1, Math.ceil(booking.durationMinutes / slotMinutes));
            const height = rowSpan * SLOT_ROW_HEIGHT;
            const layout = layoutById.get(booking.id);
            const maxConcurrent = layout?.maxConcurrent ?? 1;
            const columnIndex = layout?.columnIndex ?? 0;
            const gap = 2;
            const columnWidth = COL_WIDTH / maxConcurrent;
            const width = Math.max(24, columnWidth - gap);
            const left = leftBase + columnIndex * columnWidth + gap / 2;

            return (
              <BookingBlock
                key={booking.id}
                booking={booking}
                left={left}
                top={top}
                width={width}
                height={height}
                onSelect={handleSelect}
              />
            );
          })}
        </div>
      </Grid>
    </Box>
  );
}

export default CalendarBoard;
