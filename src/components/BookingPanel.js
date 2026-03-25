import React, { useEffect, useMemo, useState, useCallback } from 'react';
import {
  Alert,
  Avatar,
  Box,
  Button,
  Checkbox,
  Divider,
  Drawer,
  FormControlLabel,
  IconButton,
  Menu,
  MenuItem,
  Stack,
  Switch,
  Typography,
} from '@mui/material';
import { EditOutlinedIcon, MoreHorizIcon, CloseIcon } from './MuiInlineIcons';
import dayjs from 'dayjs';
import { useBookingStore } from '../store/bookingStore';
import { parseTimeToMinutes, formatMinutesAsLabel } from '../utils/calendarMath';
import { logger } from '../utils/logger';
import { BookingFormFields } from './BookingFormFields';
import { CancelBookingModal } from './CancelBookingModal';
import { AddEntityModal } from './AddEntityModal';
import { useScheduleQuery } from '../hooks/useScheduleQuery';
import { useBookingMutations } from '../hooks/useBookingMutations';
import { useQueryClient } from '@tanstack/react-query';
import { scheduleKeys } from '../queries/scheduleKeys';

function minutesToHHMM(m) {
  const h = Math.floor(m / 60);
  const min = m % 60;
  return `${String(h).padStart(2, '0')}:${String(min).padStart(2, '0')}`;
}

function emptyForm(date) {
  return {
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
    date,
  };
}

function bookingToForm(b, date) {
  return {
    clientName: b.clientName,
    clientPhone: b.clientPhone,
    serviceId: b.serviceId,
    therapistId: b.therapistId,
    roomId: b.roomId,
    startTime: minutesToHHMM(b.startMinutes),
    durationMinutes: b.durationMinutes,
    requestType: b.requestType || '',
    notes: b.notes || '',
    requestedTherapist: b.requestedTherapist,
    requestedRoom: b.requestedRoom,
    membershipDiscount: b.membershipDiscount,
    date: b.date || date,
  };
}

function validate(values) {
  const errors = {};
  if (!values.clientName.trim()) errors.clientName = 'Required';
  if (!values.clientPhone.trim()) errors.clientPhone = 'Required';
  const sm = parseTimeToMinutes(values.startTime);
  if (!Number.isFinite(sm) || sm < 0 || sm >= 24 * 60) {
    errors.startTime = 'Use HH:MM (24h)';
  }
  return errors;
}

function BookingPanel() {
  const panelOpen = useBookingStore((s) => s.panelOpen);
  const selectedBookingId = useBookingStore((s) => s.selectedBookingId);
  const selectedDate = useBookingStore((s) => s.selectedDate);
  const outletId = useBookingStore((s) => s.selectedOutletId);
  const closePanel = useBookingStore((s) => s.closePanel);

  const { data } = useScheduleQuery();
  const bookings = useMemo(() => data?.bookings ?? [], [data?.bookings]);
  const therapists = useMemo(() => data?.therapists ?? [], [data?.therapists]);
  const services = useMemo(() => data?.services ?? [], [data?.services]);
  const rooms = useMemo(() => data?.rooms ?? [], [data?.rooms]);

  const { updateBooking, removeBooking } = useBookingMutations();
  const queryClient = useQueryClient();

  const booking = useMemo(
    () => bookings.find((b) => b.id === selectedBookingId) || null,
    [bookings, selectedBookingId]
  );

  const [editing, setEditing] = useState(false);
  const [values, setValues] = useState(() => emptyForm(selectedDate));
  const [errors, setErrors] = useState({});
  const [cancelOpen, setCancelOpen] = useState(false);
  const [addKind, setAddKind] = useState(null);
  const [menuAnchor, setMenuAnchor] = useState(null);

  useEffect(() => {
    if (booking) {
      setValues(bookingToForm(booking, selectedDate));
      setEditing(false);
    }
  }, [booking, selectedDate]);

  const handleChange = useCallback((e) => {
    const { name, type, value, checked } = e.target;
    setValues((v) => ({ ...v, [name]: type === 'checkbox' ? checked : value }));
  }, []);

  const patchTherapistsCatalog = useCallback(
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

  const onSave = useCallback(async () => {
    const v = validate(values);
    setErrors(v);
    if (Object.keys(v).length) {
      logger.warn('form', 'validation_failed', v);
      return;
    }
    const startMinutes = parseTimeToMinutes(values.startTime);
    if (!Number.isFinite(startMinutes)) return;
    const serviceName = services.find((s) => s.id === values.serviceId)?.name || '';
    const roomName = rooms.find((r) => r.id === values.roomId)?.name || '';
    const payload = {
      clientName: values.clientName.trim(),
      clientPhone: values.clientPhone.trim(),
      serviceId: values.serviceId,
      serviceName,
      therapistId: values.therapistId,
      roomId: values.roomId,
      roomName,
      startMinutes,
      durationMinutes: Number(values.durationMinutes) || 60,
      requestType: values.requestType,
      notes: values.notes,
      requestedTherapist: values.requestedTherapist,
      requestedRoom: values.requestedRoom,
      membershipDiscount: values.membershipDiscount,
    };
    if (booking) {
      try {
        await updateBooking.mutateAsync({ id: booking.id, patch: payload });
        setEditing(false);
      } catch {
        /* mutation error */
      }
    }
  }, [values, booking, services, rooms, updateBooking]);

  const onCheckIn = useCallback(async () => {
    if (!booking) return;
    try {
      await updateBooking.mutateAsync({ id: booking.id, patch: { status: 'checkedIn' } });
      logger.userAction('check_in', { id: booking.id });
    } catch {
      /* handled */
    }
  }, [booking, updateBooking]);

  const onCheckOut = useCallback(async () => {
    if (!booking) return;
    try {
      await updateBooking.mutateAsync({ id: booking.id, patch: { status: 'completed' } });
      logger.userAction('check_out', { id: booking.id });
    } catch {
      /* handled */
    }
  }, [booking, updateBooking]);

  const onCancelConfirm = useCallback(
    async (kind) => {
      if (!booking) return;
      try {
        if (kind === 'delete') {
          await removeBooking.mutateAsync(booking.id);
        } else if (kind === 'noshow') {
          await updateBooking.mutateAsync({
            id: booking.id,
            patch: { status: 'no_show', cancelledBy: 'Staff' },
          });
        } else {
          await updateBooking.mutateAsync({
            id: booking.id,
            patch: { status: 'cancelled', cancelledBy: 'Staff' },
          });
        }
        setCancelOpen(false);
        closePanel();
      } catch {
        /* handled */
      }
    },
    [booking, removeBooking, updateBooking, closePanel]
  );

  const drawerWidth = { xs: '100%', sm: 440 };

  return (
    <>
      <Drawer
        anchor="right"
        open={panelOpen}
        onClose={closePanel}
        PaperProps={{
          sx: {
            width: drawerWidth,
            boxSizing: 'border-box',
            borderLeft: '1px solid #e8e0d8',
          },
        }}
      >
        {!booking ? (
          <Box sx={{ p: 2 }}>
            <Stack direction="row" justifyContent="space-between" alignItems="center">
              <Typography variant="h6">Appointment</Typography>
              <IconButton onClick={closePanel} aria-label="close">
                <CloseIcon />
              </IconButton>
            </Stack>
            <Typography color="text.secondary" sx={{ mt: 2 }}>
              Booking not found.
            </Typography>
          </Box>
        ) : (
          <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
            <Box sx={{ p: 2, pb: 1 }}>
              <Stack direction="row" justifyContent="space-between" alignItems="flex-start" spacing={1}>
                <Typography variant="h6">Appointment</Typography>
                <Stack direction="row" spacing={0.5}>
                  <Button
                    size="small"
                    variant="contained"
                    color="primary"
                    onClick={() => logger.info('ui', 'view_sale', { id: booking.id })}
                  >
                    View Sale
                  </Button>
                  <IconButton size="small" onClick={() => setEditing((e) => !e)} aria-label="Edit">
                    <EditOutlinedIcon fontSize="small" />
                  </IconButton>
                  <IconButton size="small" onClick={(e) => setMenuAnchor(e.currentTarget)} aria-label="More">
                    <MoreHorizIcon />
                  </IconButton>
                  <IconButton size="small" onClick={closePanel} aria-label="close">
                    <CloseIcon />
                  </IconButton>
                </Stack>
              </Stack>
              <Menu anchorEl={menuAnchor} open={Boolean(menuAnchor)} onClose={() => setMenuAnchor(null)}>
                <MenuItem
                  onClick={() => {
                    setMenuAnchor(null);
                    setCancelOpen(true);
                  }}
                >
                  Cancel / Delete
                </MenuItem>
              </Menu>

              <Stack direction="row" alignItems="center" spacing={1} sx={{ mt: 1, flexWrap: 'wrap' }}>
                <Typography
                  variant="caption"
                  sx={{
                    px: 1,
                    py: 0.5,
                    borderRadius: 999,
                    bgcolor: 'grey.200',
                    fontWeight: 700,
                    textTransform: 'capitalize',
                  }}
                >
                  {booking.status?.replace(/_/g, ' ') || '-'}
                </Typography>
              </Stack>

              <Typography sx={{ mt: 1.5, fontWeight: 700 }}>
                On {dayjs(booking.date).format('ddd, MMM D')} - At {formatMinutesAsLabel(booking.startMinutes)}
              </Typography>
            </Box>

            <Divider />

            <Box sx={{ p: 2, flex: 1, overflow: 'auto' }}>
              <Stack direction="row" spacing={2} alignItems="center">
                <Avatar sx={{ bgcolor: '#ff9800', width: 48, height: 48 }}>
                  {booking.clientName.slice(0, 2).toUpperCase()}
                </Avatar>
                <Box>
                  <Typography fontWeight={700}>
                    {booking.clientPhone} {booking.clientName}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Client since {booking.clientSince || '-'}
                  </Typography>
                </Box>
              </Stack>
              <FormControlLabel
                sx={{ mt: 1 }}
                control={
                  <Switch
                    checked={values.membershipDiscount}
                    onChange={(e) => setValues((v) => ({ ...v, membershipDiscount: e.target.checked }))}
                    color="warning"
                  />
                }
                label="Apply membership discount"
              />

              <Divider sx={{ my: 2 }} />

              {editing ? (
                <BookingFormFields
                  values={values}
                  errors={errors}
                  onChange={handleChange}
                  therapists={therapists}
                  services={services}
                  rooms={rooms}
                  onAddTherapist={() => setAddKind('therapist')}
                  onAddService={() => setAddKind('service')}
                  onAddRoom={() => setAddKind('room')}
                />
              ) : (
                <Box>
                  <Typography variant="subtitle1" fontWeight={700}>
                    {booking.serviceName}
                  </Typography>
                  <Typography variant="body2" sx={{ mt: 1 }}>
                    With:{' '}
                    <Box component="span" fontWeight={700} color="primary.main">
                      {therapists.find((t) => t.id === booking.therapistId)?.name || '-'}
                    </Box>
                  </Typography>
                  <Typography variant="body2">
                    For: {booking.durationMinutes} min - At: {formatMinutesAsLabel(booking.startMinutes)}
                  </Typography>
                  <FormControlLabel
                    control={<Checkbox checked={booking.requestedTherapist} disabled size="small" />}
                    label="Requested Therapist"
                  />
                  <Typography variant="body2">Using: {booking.roomName || '-'}</Typography>
                  {booking.requestType ? (
                    <Typography variant="body2">Select request(s): {booking.requestType}</Typography>
                  ) : null}
                </Box>
              )}

              {booking.notes ? (
                <Alert severity="warning" sx={{ mt: 2, bgcolor: '#fff9c4' }}>
                  {booking.notes}
                </Alert>
              ) : null}

              <Stack direction="row" spacing={1} flexWrap="wrap" sx={{ mt: 2 }}>
                <Button variant="contained" color="primary" onClick={onCheckIn}>
                  Check-in
                </Button>
                <Button variant="outlined" onClick={onCheckOut}>
                  Check-out
                </Button>
                <Button color="error" variant="outlined" onClick={() => setCancelOpen(true)}>
                  Cancel booking
                </Button>
              </Stack>

              {editing && (
                <Stack direction="row" spacing={1} sx={{ mt: 2 }}>
                  <Button variant="contained" color="primary" onClick={onSave}>
                    Save changes
                  </Button>
                  <Button variant="outlined" onClick={() => setEditing(false)}>
                    Discard
                  </Button>
                </Stack>
              )}

              <Typography variant="caption" color="text.secondary" component="div" sx={{ mt: 3 }}>
                Booked on: {booking.bookedOn ? dayjs(booking.bookedOn).format('ddd, MMM D [at] h:mm A') : '-'}
              </Typography>
              <Typography variant="caption" color="text.secondary" component="div">
                Booked by: {booking.bookedBy || '-'}
              </Typography>
              <Typography variant="caption" color="text.secondary" component="div">
                Updated by: {booking.updatedBy || '-'}
              </Typography>
              <Typography variant="caption" color="text.secondary" component="div">
                Cancelled by: {booking.cancelledBy || '-'}
              </Typography>
              <Typography variant="caption" color="text.secondary" component="div">
                Source: {booking.source || '-'}
              </Typography>
            </Box>
          </Box>
        )}
      </Drawer>

      {cancelOpen && booking && (
        <CancelBookingModal
          booking={booking}
          onClose={() => setCancelOpen(false)}
          onConfirm={onCancelConfirm}
        />
      )}

      {addKind === 'therapist' && (
        <AddEntityModal
          title="Add therapist"
          onClose={() => setAddKind(null)}
          onSave={({ name, gender }) => {
            const id = `t-${Date.now()}`;
            patchTherapistsCatalog('therapist', { id, name, gender, displayNumber: therapists.length + 1 });
            setValues((v) => ({ ...v, therapistId: id }));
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
            patchTherapistsCatalog('service', { id, name });
            setValues((v) => ({ ...v, serviceId: id }));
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
            patchTherapistsCatalog('room', { id, name });
            setValues((v) => ({ ...v, roomId: id }));
            setAddKind(null);
            logger.userAction('room_added', { id });
          }}
        />
      )}
    </>
  );
}

export default BookingPanel;
