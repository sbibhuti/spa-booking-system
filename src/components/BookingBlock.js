import React, { memo } from 'react';
import { Box, Paper, Typography } from '@mui/material';
import { formatMinutesAsLabel } from '../utils/calendarMath';

const SERVICE_BG = {
  s1: 'rgba(100, 181, 246, 0.35)',
  s2: 'rgba(171, 171, 171, 0.35)',
  s3: 'rgba(244, 143, 177, 0.35)',
  s4: 'rgba(189, 189, 189, 0.4)',
  s5: 'rgba(77, 182, 172, 0.35)',
  s6: 'rgba(206, 147, 216, 0.3)',
  s7: 'rgba(255, 183, 77, 0.25)',
};

function pickBg(serviceId, status) {
  if (status === 'checkedIn') return 'rgba(255, 152, 0, 0.12)';
  return SERVICE_BG[serviceId] || 'rgba(187, 222, 251, 0.45)';
}

function BookingBlockInner({ booking, left, top, width, height, onSelect }) {
  const bg = pickBg(booking.serviceId, booking.status);
  const border =
    booking.status === 'checkedIn' ? '2px solid #ff9800' : '1px solid rgba(0,0,0,0.08)';
  const narrow = width < 72;
  const titleSize = narrow ? 9 : 10.5;
  const metaSize = narrow ? 8 : 10;

  return (
    <Paper
      elevation={0}
      component="button"
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onSelect(booking.id);
      }}
      sx={{
        position: 'absolute',
        left,
        top,
        width,
        height,
        minWidth: 0,
        p: narrow ? 0.5 : 0.75,
        bgcolor: bg,
        border,
        borderRadius: 1,
        overflow: 'hidden',
        cursor: 'pointer',
        pointerEvents: 'auto',
        textAlign: 'left',
        display: 'flex',
        flexDirection: 'column',
        gap: 0.25,
        boxSizing: 'border-box',
        zIndex: 1,
        '&:hover': { zIndex: 2, boxShadow: 1 },
      }}
    >
      <Typography variant="caption" sx={{ fontWeight: 700, lineHeight: 1.2, color: '#263238', fontSize: titleSize }}>
        {booking.durationMinutes} Min {booking.serviceName || 'Service'}
      </Typography>
      <Typography
        variant="caption"
        sx={{ fontSize: metaSize, color: '#37474f', lineHeight: 1.2 }}
        noWrap={narrow}
      >
        {String(booking.clientPhone).replace(/\s/g, ' ')}
      </Typography>
      <Typography variant="caption" sx={{ fontSize: metaSize, fontWeight: 600, color: '#263238' }} noWrap={narrow}>
        {booking.clientName}
      </Typography>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mt: 'auto', flexWrap: 'wrap' }}>
        {booking.requestedTherapist && (
          <Box
            component="span"
            title="Requested therapist"
            sx={{
              width: 14,
              height: 14,
              borderRadius: '50%',
              bgcolor: '#e0e0e0',
              fontSize: 8,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 800,
            }}
          >
            T
          </Box>
        )}
        <Typography variant="caption" sx={{ fontSize: 8, color: '#78909c', ml: 'auto' }}>
          {formatMinutesAsLabel(booking.startMinutes)}
        </Typography>
      </Box>
    </Paper>
  );
}

export const BookingBlock = memo(BookingBlockInner);
