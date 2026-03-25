import React, { useMemo, useState } from 'react';
import {
  Box,
  Button,
  Checkbox,
  Divider,
  FormControlLabel,
  Popover,
  Radio,
  RadioGroup,
  Typography,
  TextField,
  FormGroup,
} from '@mui/material';
import { useBookingStore } from '../store/bookingStore';
import { useScheduleQuery } from '../hooks/useScheduleQuery';

const STATUS_DEF = [
  { key: 'confirmed', label: 'Confirmed', color: '#1976d2' },
  { key: 'checkedIn', label: 'Checked In', color: '#f48fb1' },
  { key: 'cancelled', label: 'Cancelled', color: '#64b5f6' },
  { key: 'holding', label: 'Holding', color: '#ffe0b2' },
  { key: 'checkInProgress', label: 'Check-in (In Progress)', color: '#f48fb1' },
  { key: 'unconfirmed', label: 'Unconfirmed', color: '#ff9800' },
  { key: 'completed', label: 'Completed', color: '#9e9e9e' },
  { key: 'noShow', label: 'No Show', color: '#4dd0e1' },
];

const RESOURCES = ['Rooms', 'Sofa', 'Monkey Chair'];

export function FilterPopover({ anchorEl, onClose }) {
  const open = Boolean(anchorEl);
  const filterGroup = useBookingStore((s) => s.filterGroup);
  const setFilterGroup = useBookingStore((s) => s.setFilterGroup);
  const filterStatus = useBookingStore((s) => s.filterStatus);
  const setFilterStatus = useBookingStore((s) => s.setFilterStatus);
  const filterTherapistIds = useBookingStore((s) => s.filterTherapistIds);
  const setFilterTherapistIds = useBookingStore((s) => s.setFilterTherapistIds);
  const resetFilters = useBookingStore((s) => s.resetFilters);

  const { data } = useScheduleQuery();
  const therapists = useMemo(() => data?.therapists ?? [], [data?.therapists]);

  const [searchTherapist, setSearchTherapist] = useState('');
  const [selectAll, setSelectAll] = useState(true);

  const filteredTherapists = useMemo(() => {
    const q = searchTherapist.trim().toLowerCase();
    if (!q) return therapists;
    return therapists.filter((t) => t.name.toLowerCase().includes(q));
  }, [therapists, searchTherapist]);

  const allIds = useMemo(() => therapists.map((t) => t.id), [therapists]);

  const toggleTherapist = (id) => {
    setSelectAll(false);
    const cur = filterTherapistIds ?? allIds;
    const set = new Set(cur);
    if (set.has(id)) set.delete(id);
    else set.add(id);
    setFilterTherapistIds([...set]);
  };

  const onSelectAll = (checked) => {
    setSelectAll(checked);
    setFilterTherapistIds(checked ? null : []);
  };

  return (
    <Popover
      open={open}
      anchorEl={anchorEl}
      onClose={onClose}
      anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
      slotProps={{ paper: { sx: { width: 380, maxWidth: '96vw', mt: 1 } } }}
    >
      <Box sx={{ p: 2, pb: 0 }}>
        <TextField
          fullWidth
          size="small"
          placeholder="bookings by phone/name"
          sx={{ mb: 1.5, bgcolor: '#f5f5f5' }}
        />
      </Box>

      <Box sx={{ px: 2, pb: 1 }}>
        <Typography variant="subtitle2" sx={{ color: '#5d4037', fontWeight: 700, mb: 1 }}>
          Show by group (Person who is on duty)
        </Typography>
        <RadioGroup value={filterGroup} onChange={(e) => setFilterGroup(e.target.value)}>
          <FormControlLabel value="all" control={<Radio size="small" />} label="All Therapist" />
          <FormControlLabel value="male" control={<Radio size="small" />} label="Male" />
          <FormControlLabel value="female" control={<Radio size="small" />} label="Female" />
        </RadioGroup>

        <Divider sx={{ my: 2 }} />

        <Typography variant="subtitle2" sx={{ color: '#757575', fontWeight: 600, mb: 1 }}>
          Resources
        </Typography>
        {RESOURCES.map((r) => (
          <Typography key={r} sx={{ py: 0.5, fontSize: 14, cursor: 'pointer', '&:hover': { textDecoration: 'underline' } }}>
            {r}
          </Typography>
        ))}

        <Divider sx={{ my: 2 }} />

        <Typography variant="subtitle2" sx={{ color: '#5d4037', fontWeight: 700, mb: 1 }}>
          Booking Status
        </Typography>
        <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 0.5 }}>
          {STATUS_DEF.map((s) => (
            <FormControlLabel
              key={s.key}
              control={
                <Checkbox
                  size="small"
                  checked={Boolean(filterStatus[s.key])}
                  onChange={(e) => setFilterStatus({ [s.key]: e.target.checked })}
                />
              }
              label={
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
                  <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: s.color }} />
                  <span style={{ fontSize: 13 }}>{s.label}</span>
                </Box>
              }
            />
          ))}
        </Box>

        <Divider sx={{ my: 2 }} />

        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1 }}>
          <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
            Select Therapist
          </Typography>
          <FormControlLabel
            control={
              <Checkbox
                size="small"
                checked={selectAll}
                onChange={(e) => onSelectAll(e.target.checked)}
              />
            }
            label={<Typography variant="body2">Select All</Typography>}
          />
        </Box>
        <TextField
          fullWidth
          size="small"
          placeholder="Search by therapist"
          value={searchTherapist}
          onChange={(e) => setSearchTherapist(e.target.value)}
          sx={{ mb: 1 }}
        />
        <FormGroup sx={{ maxHeight: 160, overflow: 'auto' }}>
          {filteredTherapists.map((t) => {
            const active = filterTherapistIds == null || filterTherapistIds.includes(t.id);
            return (
              <FormControlLabel
                key={t.id}
                control={
                  <Checkbox
                    size="small"
                    checked={active}
                    onChange={() => toggleTherapist(t.id)}
                  />
                }
                label={`${t.displayNumber ?? ''} ${t.name}`}
              />
            );
          })}
        </FormGroup>
      </Box>

      <Box sx={{ bgcolor: '#f5f5f5', px: 2, py: 1.5, mt: 1 }}>
        <Button
          fullWidth
          sx={{ color: '#a65e2e', justifyContent: 'center' }}
          onClick={() => {
            resetFilters();
            setSelectAll(true);
            onClose();
          }}
        >
          Clear Filter (Return to Default)
        </Button>
      </Box>
    </Popover>
  );
}
