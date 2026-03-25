import React, { useState, useCallback, useEffect, useMemo } from 'react';
import {
  Alert,
  Autocomplete,
  Avatar,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  Drawer,
  FormControl,
  FormControlLabel,
  IconButton,
  InputAdornment,
  MenuItem,
  Select,
  Stack,
  Switch,
  TextField,
  Typography,
} from '@mui/material';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import dayjs from 'dayjs';
import { useBookingStore } from '../store/bookingStore';
import { parseTimeToMinutes } from '../utils/calendarMath';
import { logger } from '../utils/logger';
import { AddEntityModal } from './AddEntityModal';
import { useScheduleQuery } from '../hooks/useScheduleQuery';
import { useBookingMutations } from '../hooks/useBookingMutations';
import { scheduleKeys } from '../queries/scheduleKeys';
import * as userApi from '../api/userApi';
import { OUTLETS } from '../api/scheduleApi';
import ControlPointOutlinedIcon from '@mui/icons-material/ControlPointOutlined';

const SOURCE_OPTIONS = ['By Phone', 'Website', 'Walk-in'];
const REQUEST_OPTIONS = ['Soft, China', 'VIP', 'Follow-up'];

function emptyForm(date) {
  return {
    clientId: '',
    clientName: '',
    clientPhone: '',
    serviceId: '',
    therapistId: '',
    roomId: '',
    startTime: '09:30',
    durationMinutes: 60,
    requestType: '',
    notes: '',
    requestedTherapist: false,
    requestedRoom: false,
    membershipDiscount: false,
    source: '',
    date,
  };
}

function validate(values) {
  const errors = {};
  if (!values.clientName.trim()) errors.clientName = 'Select or create a client';
  if (!values.clientPhone.trim()) errors.clientPhone = 'Client phone is required';
  if (!values.serviceId) errors.serviceId = 'Select a service';
  if (!values.therapistId) errors.therapistId = 'Select a therapist';
  const sm = parseTimeToMinutes(values.startTime);
  if (!Number.isFinite(sm) || sm < 0 || sm >= 24 * 60) errors.startTime = 'Invalid time';
  return errors;
}

function CreateClientDialog({ open, onClose, onSave, isPending, error }) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');

  useEffect(() => {
    if (open) {
      setName('');
      setPhone('');
    }
  }, [open]);

  return (
    <Dialog open={open} onClose={onClose} maxWidth="xs" fullWidth>
      <DialogTitle>Create client</DialogTitle>
      <DialogContent dividers>
        {error ? (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error.message || 'Failed to create client'}
          </Alert>
        ) : null}
        <Stack spacing={2} sx={{ mt: 0.5 }}>
          <TextField label="Client name" value={name} onChange={(e) => setName(e.target.value)} autoFocus />
          <TextField label="Phone" value={phone} onChange={(e) => setPhone(e.target.value)} />
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        <Button
          variant="contained"
          disabled={isPending || !name.trim() || !phone.trim()}
          onClick={() => onSave({ name: name.trim(), phone: phone.trim() })}
        >
          Create
        </Button>
      </DialogActions>
    </Dialog>
  );
}

export default function CreateBookingModal({ onClose }) {
  const selectedDate = useBookingStore((s) => s.selectedDate);
  const outletId = useBookingStore((s) => s.selectedOutletId);
  const { data } = useScheduleQuery();
  const therapists = useMemo(() => data?.therapists ?? [], [data?.therapists]);
  const services = useMemo(() => data?.services ?? [], [data?.services]);
  const rooms = useMemo(() => data?.rooms ?? [], [data?.rooms]);
  const { createBooking } = useBookingMutations();
  const queryClient = useQueryClient();

  const [values, setValues] = useState(() => emptyForm(selectedDate));
  const [errors, setErrors] = useState({});
  const [addKind, setAddKind] = useState(null);
  const [clientDialogOpen, setClientDialogOpen] = useState(false);
  const [selectedClient, setSelectedClient] = useState(null);

  useEffect(() => {
    setValues(emptyForm(selectedDate));
    setSelectedClient(null);
  }, [selectedDate, outletId]);

  const userRange = useMemo(
    () => ({
      startDate: dayjs(selectedDate).subtract(365, 'day').format('YYYY-MM-DD'),
      endDate: dayjs(selectedDate).add(1, 'day').format('YYYY-MM-DD'),
    }),
    [selectedDate]
  );

  const usersQuery = useQuery({
    queryKey: ['users', userRange.startDate, userRange.endDate],
    queryFn: () => userApi.fetchUsers(userRange),
  });
    console.log('usersQuery: ', usersQuery);

  const createUserMutation = useMutation({
    mutationFn: userApi.createUser,
    onSuccess: (created) => {
      queryClient.setQueryData(['users', userRange.startDate, userRange.endDate], (old = []) => {
        const list = Array.isArray(old) ? old : [];
        return [created, ...list.filter((item) => item.id !== created.id)];
      });
      setSelectedClient(created);
      setValues((prev) => ({
        ...prev,
        clientId: created.id,
        clientName: created.name,
        clientPhone: created.phone,
        membershipDiscount: created.membershipDiscount,
      }));
      setClientDialogOpen(false);
    },
  });

  const patchCatalog = useCallback(
    (kind, entity) => {
      const key = scheduleKeys.schedule(selectedDate, outletId);
      queryClient.setQueryData(key, (old) => {
        if (!old) return old;
        if (kind === 'therapist') return { ...old, therapists: [...old.therapists, entity] };
        if (kind === 'service') return { ...old, services: [...old.services, entity] };
        if (kind === 'room') return { ...old, rooms: [...old.rooms, entity] };
        return old;
      });
    },
    [queryClient, selectedDate, outletId]
  );

  const outletName = OUTLETS.find((outlet) => String(outlet.id) === String(outletId))?.name || `Outlet ${outletId}`;
  const selectedService = services.find((service) => String(service.id) === String(values.serviceId));
  const selectedTherapist = therapists.find((therapist) => String(therapist.id) === String(values.therapistId));
  const selectedRoom = rooms.find((room) => String(room.id) === String(values.roomId));

  const handleFieldChange = useCallback((name, value) => {
    setValues((prev) => ({ ...prev, [name]: value }));
  }, []);

  const handleClientSelect = useCallback((client) => {
    setSelectedClient(client);
    setValues((prev) => ({
      ...prev,
      clientId: client?.id || '',
      clientName: client?.name || '',
      clientPhone: client?.phone || '',
      membershipDiscount: client?.membershipDiscount || false,
    }));
  }, []);

  const clearClient = useCallback(() => {
    setSelectedClient(null);
    setValues((prev) => ({
      ...prev,
      clientId: '',
      clientName: '',
      clientPhone: '',
      membershipDiscount: false,
    }));
  }, []);

  const onSubmit = useCallback(async () => {
    const nextErrors = validate(values);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    const startMinutes = parseTimeToMinutes(values.startTime);
    const payload = {
      date: values.date,
      outlet: outletId,
      clientId: values.clientId,
      clientName: values.clientName.trim(),
      clientPhone: values.clientPhone.trim(),
      serviceId: values.serviceId,
      serviceName: selectedService?.name || '',
      therapistId: values.therapistId,
      roomId: values.roomId,
      roomName: selectedRoom?.name || '',
      startMinutes,
      durationMinutes: Number(values.durationMinutes) || 60,
      requestType: values.requestType,
      notes: values.notes,
      requestedTherapist: values.requestedTherapist,
      requestedRoom: values.requestedRoom,
      membershipDiscount: values.membershipDiscount,
      source: values.source,
      status: 'scheduled',
      bookedOn: new Date().toISOString(),
      bookedBy: 'Web',
    };

    try {
      await createBooking.mutateAsync(payload);
      logger.userAction('booking_created', {});
      onClose();
    } catch {
      /* mutation */
    }
  }, [values, outletId, selectedService, selectedRoom, createBooking, onClose]);

  return (
    <>
      <Drawer
        anchor="right"
        open
        onClose={onClose}
        PaperProps={{
          sx: {
            width: { xs: '100%', sm: 420 },
            boxSizing: 'border-box',
            borderLeft: '1px solid #e8e0d8',
          },
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', px: 2, py: 1.5, background: '#F5F5F5' }}>
          <Typography variant="h6">New Booking</Typography>
          <Button color="inherit" onClick={onClose}>Cancel</Button>
        </Box>

        <Divider />

        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, px: 2, minHeight:64 }}>
          <Typography variant="caption" color="text.secondary">Outlet</Typography>
          <Typography variant="body1" fontWeight={600}>{outletName}</Typography>
        </Box>

        <Divider />

        <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, px: 1, height: 64, borderRight: '1px solid #eceff1' }}>
            <Typography variant="caption" color="text.secondary">On</Typography>
            <TextField
              type="date"
              variant="standard"
              fullWidth
              value={values.date}
              onChange={(e) => handleFieldChange('date', e.target.value)}
              InputProps={{ disableUnderline: true }}
            />
          </Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, px: 1, height: 64 }}>
            <Typography variant="caption" color="text.secondary">At</Typography>
            <TextField
              type="time"
              variant="standard"
              fullWidth
              value={values.startTime}
              onChange={(e) => handleFieldChange('startTime', e.target.value)}
              InputProps={{ disableUnderline: true }}
              error={Boolean(errors.startTime)}
              helperText={errors.startTime}
            />
          </Box>
        </Box>

        <Divider />

        <Box sx={{ px: 2, py: 1 }}>
          {!selectedClient && (
            <Autocomplete
              options={usersQuery.data ?? []}
              sx={{
                "& .MuiOutlinedInput-root": {
                  height: 48,
                  border: "none",
                  "& fieldset": {
                    border: "none",
                  },
                  "&:hover fieldset": {
                    border: "none",
                  },
                  "&.Mui-focused fieldset": {
                    border: "none",
                  },
                },
              }}
              loading={usersQuery.isLoading}
              getOptionLabel={(option) => `${option.name}${option.phone ? ` - ${option.phone}` : ''}`}
              onChange={(_, value) => handleClientSelect(value)}
              renderInput={(params) => (
                <TextField
                  {...params}
                  placeholder="Search or create client"
                  error={Boolean(errors.clientName)}
                  helperText={errors.clientName}
                  InputProps={{
                    ...params.InputProps,
                    endAdornment: (
                      <>
                        <IconButton size="small" onClick={() => setClientDialogOpen(true)} sx={{ mr: 0.5 }}>
                          <ControlPointOutlinedIcon />
                        </IconButton>
                        {params.InputProps.endAdornment}
                      </>
                    ),
                  }}
                />
              )}
            />
          )}
        </Box>

        <Divider />

        <Box sx={{ px: 2, py: 2, overflow: 'auto' }}>
          {createBooking.isError ? (
            <Alert severity="error" sx={{ mb: 2 }}>
              {createBooking.error?.message || 'Failed to create booking'}
            </Alert>
          ) : null}

          <Stack spacing={2}>
            {/* <Box sx={{ border: '1px solid #eceff1', borderRadius: 2, p: 1.5 }}>
              <Typography variant="subtitle1" fontWeight={700}>
                {selectedService?.name || 'Select service'}
              </Typography>
              <Stack spacing={1.5} sx={{ mt: 1.5 }}>
                <FormControl fullWidth size="small" error={Boolean(errors.serviceId)}>
                  <Select
                    displayEmpty
                    value={values.serviceId}
                    onChange={(e) => handleFieldChange('serviceId', e.target.value)}
                  >
                    <MenuItem value=""><em>Select service</em></MenuItem>
                    {services.map((service) => (
                      <MenuItem key={service.id} value={service.id}>{service.name}</MenuItem>
                    ))}
                  </Select>
                  {errors.serviceId ? <Typography variant="caption" color="error">{errors.serviceId}</Typography> : null}
                </FormControl>

                <FormControl fullWidth size="small" error={Boolean(errors.therapistId)}>
                  <Select
                    displayEmpty
                    value={values.therapistId}
                    onChange={(e) => handleFieldChange('therapistId', e.target.value)}
                  >
                    <MenuItem value=""><em>Select therapist</em></MenuItem>
                    {therapists.map((therapist) => (
                      <MenuItem key={therapist.id} value={therapist.id}>{therapist.name}</MenuItem>
                    ))}
                  </Select>
                  {errors.therapistId ? <Typography variant="caption" color="error">{errors.therapistId}</Typography> : null}
                </FormControl>

                <Stack direction="row" spacing={1}>
                  <TextField
                    label="Duration"
                    type="number"
                    value={values.durationMinutes}
                    onChange={(e) => handleFieldChange('durationMinutes', e.target.value)}
                    fullWidth
                    size="small"
                  />
                  <TextField
                    label="Time"
                    type="time"
                    value={values.startTime}
                    onChange={(e) => handleFieldChange('startTime', e.target.value)}
                    fullWidth
                    size="small"
                    InputLabelProps={{ shrink: true }}
                  />
                </Stack>

                <FormControl fullWidth size="small">
                  <Select
                    displayEmpty
                    value={values.roomId}
                    onChange={(e) => handleFieldChange('roomId', e.target.value)}
                  >
                    <MenuItem value=""><em>Select room</em></MenuItem>
                    {rooms.map((room) => (
                      <MenuItem key={room.id} value={room.id}>{room.name}</MenuItem>
                    ))}
                  </Select>
                </FormControl>

                <FormControl fullWidth size="small">
                  <Select
                    displayEmpty
                    value={values.requestType}
                    onChange={(e) => handleFieldChange('requestType', e.target.value)}
                  >
                    <MenuItem value=""><em>Select request</em></MenuItem>
                    {REQUEST_OPTIONS.map((option) => (
                      <MenuItem key={option} value={option}>{option}</MenuItem>
                    ))}
                  </Select>
                </FormControl>

                <FormControlLabel
                  control={
                    <Switch
                      checked={values.requestedTherapist}
                      onChange={(e) => handleFieldChange('requestedTherapist', e.target.checked)}
                      size="small"
                    />
                  }
                  label={`Requested therapist${selectedTherapist ? ` - ${selectedTherapist.name}` : ''}`}
                />
              </Stack>
            </Box> */}
            
            <Stack direction="row" spacing={1.5} alignItems="flex-start">
              <Avatar sx={{ bgcolor: '#E59A52', width: 36, height: 36 }}>
                {selectedClient.name.slice(0, 2).toUpperCase()}
              </Avatar>
              <Box sx={{ flex: 1 }}>
                <Typography variant="body2" fontWeight={600}>
                  {selectedClient.phone || '-'} {selectedClient.displayId ? `(#${selectedClient.displayId})` : ''}
                </Typography>
                <Typography variant="body1" fontWeight={700}>{selectedClient.name}</Typography>
                <Typography variant="caption" color="text.secondary">
                  Client since {selectedClient.clientSince || 'Unknown'}
                </Typography>
                <FormControlLabel
                  sx={{ mt: 1, ml: 0 }}
                  control={
                    <Switch
                      checked={values.membershipDiscount}
                      onChange={(e) => handleFieldChange('membershipDiscount', e.target.checked)}
                      size="small"
                    />
                  }
                  label="Apply membership discount"
                />
              </Box>
              <Button color="inherit" size="small" onClick={clearClient}>Clear</Button>
            </Stack>

            <Stack direction="row" justifyContent="space-between">
              <Button size="small" onClick={() => setAddKind('service')}>+ Add service</Button>
              <Button size="small" disabled>+ Add pax</Button>
            </Stack>

            <FormControl fullWidth size="small">
              <Select
                displayEmpty
                value={values.source}
                onChange={(e) => handleFieldChange('source', e.target.value)}
              >
                <MenuItem value=""><em>Select source</em></MenuItem>
                {SOURCE_OPTIONS.map((option) => (
                  <MenuItem key={option} value={option}>{option}</MenuItem>
                ))}
              </Select>
            </FormControl>

            <TextField
              label="Notes (Optional)"
              multiline
              minRows={3}
              value={values.notes}
              onChange={(e) => handleFieldChange('notes', e.target.value)}
            />

            <Button variant="contained" onClick={onSubmit} disabled={createBooking.isPending}>
              Create booking
            </Button>
          </Stack>
        </Box>
      </Drawer>

      <CreateClientDialog
        open={clientDialogOpen}
        onClose={() => setClientDialogOpen(false)}
        onSave={(payload) => createUserMutation.mutate(payload)}
        isPending={createUserMutation.isPending}
        error={createUserMutation.error}
      />

      {addKind === 'therapist' && (
        <AddEntityModal
          title="Add therapist"
          onClose={() => setAddKind(null)}
          onSave={({ name, gender }) => {
            const id = `t-${Date.now()}`;
            patchCatalog('therapist', { id, name, gender, displayNumber: therapists.length + 1 });
            setValues((prev) => ({ ...prev, therapistId: id }));
            setAddKind(null);
            logger.userAction('therapist_added', { id });
          }}
        />
      )}
      {addKind === 'service' && (
        <AddEntityModal
          title="Add service"
          onClose={() => setAddKind(null)}
          onSave={({ name }) => {
            const id = `s-${Date.now()}`;
            patchCatalog('service', { id, name });
            setValues((prev) => ({ ...prev, serviceId: id }));
            setAddKind(null);
            logger.userAction('service_added', { id });
          }}
        />
      )}
      {addKind === 'room' && (
        <AddEntityModal
          title="Add room"
          onClose={() => setAddKind(null)}
          onSave={({ name }) => {
            const id = `r-${Date.now()}`;
            patchCatalog('room', { id, name });
            setValues((prev) => ({ ...prev, roomId: id }));
            setAddKind(null);
            logger.userAction('room_added', { id });
          }}
        />
      )}
    </>
  );
}
