import React, { useState } from 'react';
import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  FormControlLabel,
  FormHelperText,
  LinearProgress,
  Radio,
  RadioGroup,
  Typography,
} from '@mui/material';
import { logger } from '../utils/logger';

const OPTIONS = [
  { value: 'normal', label: 'Normal Cancellation' },
  { value: 'noshow', label: 'No Show', disabled: true },
  { value: 'delete', label: 'Just Delete it' },
];

export function CancelBookingModal({ booking, onClose, onConfirm }) {
  const [kind, setKind] = useState('normal');

  if (!booking) return null;

  const depositBlocksDelete = booking.depositAmount > 0;

  return (
    <Dialog open onClose={onClose} maxWidth="xs" fullWidth>
      <LinearProgress color="success" sx={{ height: 3 }} />
      <DialogTitle>Cancel / Delete Booking</DialogTitle>
      <DialogContent>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          Please select the cancellation type.
        </Typography>
        <FormControl component="fieldset" fullWidth>
          <RadioGroup value={kind} onChange={(e) => setKind(e.target.value)}>
            {OPTIONS.map((o) => (
              <FormControlLabel
                key={o.value}
                value={o.value}
                control={<Radio color="warning" disabled={o.disabled} />}
                label={o.label}
                disabled={o.disabled}
              />
            ))}
          </RadioGroup>
        </FormControl>
        {kind === 'delete' && (
          <FormHelperText sx={{ color: 'warning.dark' }}>
            Bookings with a deposit cannot be deleted. Please cancel instead to retain a proper record.
          </FormHelperText>
        )}
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onClose} variant="outlined" color="warning">
          Cancel
        </Button>
        <Button
          variant="contained"
          color="primary"
          onClick={() => {
            if (kind === 'delete' && depositBlocksDelete) {
              logger.warn('user', 'delete_blocked_deposit', { id: booking.id });
              return;
            }
            logger.userAction('booking_cancel_confirm', { id: booking.id, kind });
            onConfirm(kind);
          }}
        >
          Next
        </Button>
      </DialogActions>
    </Dialog>
  );
}
