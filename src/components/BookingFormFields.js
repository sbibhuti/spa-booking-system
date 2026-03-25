import React from 'react';
import {
  Box,
  Button,
  Checkbox,
  FormControl,
  FormControlLabel,
  InputLabel,
  MenuItem,
  Select,
  Stack,
  TextField,
  Typography,
} from '@mui/material';

/**
 * Shared booking form fields used for create and edit flows.
 */
export function BookingFormFields({
  values,
  errors,
  onChange,
  therapists,
  services,
  rooms,
  onAddTherapist,
  onAddService,
  onAddRoom,
}) {
  return (
    <Stack spacing={1.5} sx={{ mt: 0.5 }}>
      <TextField
        required
        label="Client name"
        name="clientName"
        value={values.clientName}
        onChange={onChange}
        error={Boolean(errors.clientName)}
        helperText={errors.clientName}
        fullWidth
        size="small"
      />
      <TextField
        required
        label="Phone"
        name="clientPhone"
        value={values.clientPhone}
        onChange={onChange}
        error={Boolean(errors.clientPhone)}
        helperText={errors.clientPhone}
        fullWidth
        size="small"
      />

      <FormControl fullWidth size="small">
        <InputLabel id="svc-label">Service</InputLabel>
        <Select
          labelId="svc-label"
          label="Service"
          name="serviceId"
          value={values.serviceId}
          onChange={onChange}
        >
          <MenuItem value="">
            <em>Select service</em>
          </MenuItem>
          {services.map((s) => (
            <MenuItem key={s.id} value={s.id}>
              {s.name}
            </MenuItem>
          ))}
        </Select>
        <Button size="small" onClick={onAddService} sx={{ alignSelf: 'flex-start', mt: 0.5 }}>
          + Add service
        </Button>
      </FormControl>

      <FormControl fullWidth size="small">
        <InputLabel id="th-label">Therapist</InputLabel>
        <Select
          labelId="th-label"
          label="Therapist"
          name="therapistId"
          value={values.therapistId}
          onChange={onChange}
        >
          <MenuItem value="">
            <em>Select therapist</em>
          </MenuItem>
          {therapists.map((t) => (
            <MenuItem key={t.id} value={t.id}>
              {t.displayNumber != null ? `${t.displayNumber} - ` : ''}
              {t.name} ({t.gender === 'female' ? 'Female' : 'Male'})
            </MenuItem>
          ))}
        </Select>
        <Button size="small" onClick={onAddTherapist} sx={{ alignSelf: 'flex-start', mt: 0.5 }}>
          + Add therapist
        </Button>
      </FormControl>

      <FormControl fullWidth size="small">
        <InputLabel id="room-label">Room</InputLabel>
        <Select
          labelId="room-label"
          label="Room"
          name="roomId"
          value={values.roomId}
          onChange={onChange}
        >
          <MenuItem value="">
            <em>Select room</em>
          </MenuItem>
          {rooms.map((r) => (
            <MenuItem key={r.id} value={r.id}>
              {r.name}
            </MenuItem>
          ))}
        </Select>
        <Button size="small" onClick={onAddRoom} sx={{ alignSelf: 'flex-start', mt: 0.5 }}>
          + Add room
        </Button>
      </FormControl>

      <TextField
        label="Start time (HH:MM, 24h)"
        name="startTime"
        value={values.startTime}
        onChange={onChange}
        placeholder="09:30"
        error={Boolean(errors.startTime)}
        helperText={errors.startTime}
        fullWidth
        size="small"
      />
      <TextField
        type="number"
        label="Duration (minutes)"
        name="durationMinutes"
        value={values.durationMinutes}
        onChange={onChange}
        inputProps={{ min: 15, step: 15 }}
        fullWidth
        size="small"
      />

      <FormControl fullWidth size="small">
        <InputLabel id="req-label">Request type</InputLabel>
        <Select
          labelId="req-label"
          label="Request type"
          name="requestType"
          value={values.requestType}
          onChange={onChange}
        >
          <MenuItem value="">
            <em>Select request type</em>
          </MenuItem>
          <MenuItem value="New">New</MenuItem>
          <MenuItem value="Follow-up">Follow-up</MenuItem>
          <MenuItem value="VIP">VIP</MenuItem>
        </Select>
      </FormControl>

      <FormControlLabel
        control={
          <Checkbox
            name="requestedTherapist"
            checked={values.requestedTherapist}
            onChange={onChange}
            size="small"
          />
        }
        label="Requested therapist"
      />
      <FormControlLabel
        control={
          <Checkbox name="requestedRoom" checked={values.requestedRoom} onChange={onChange} size="small" />
        }
        label="Requested room"
      />
      <FormControlLabel
        control={
          <Checkbox
            name="membershipDiscount"
            checked={values.membershipDiscount}
            onChange={onChange}
            size="small"
          />
        }
        label="Apply membership discount"
      />

      <Box>
        <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 0.5 }}>
          Notes
        </Typography>
        <TextField name="notes" rows={3} value={values.notes} onChange={onChange} fullWidth multiline size="small" />
      </Box>
    </Stack>
  );
}
