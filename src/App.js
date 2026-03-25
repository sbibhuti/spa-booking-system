import React, { Suspense, lazy, useCallback, useState } from 'react';
import { Box, Alert, CircularProgress, Typography } from '@mui/material';
import './App.css';
// import { MainNav } from './components/MainNav';
import { ScheduleToolbar } from './components/ScheduleToolbar';
import { useScheduleQuery } from './hooks/useScheduleQuery';

const CalendarBoard = lazy(() => import('./components/CalendarBoard'));
const BookingPanel = lazy(() => import('./components/BookingPanel'));
const CreateBookingModal = lazy(() => import('./components/CreateBookingModal'));

function App() {
  const { isLoading, isError, error, data } = useScheduleQuery();
  const [createOpen, setCreateOpen] = useState(false);
  const onCreateClick = useCallback(() => setCreateOpen(true), []);

  return (
    <Box sx={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', bgcolor: 'background.default' }}>
      {/* <MainNav /> */}
      <ScheduleToolbar onNewBooking={onCreateClick} />

      {isError && (
        <Alert severity="error" sx={{ mx: 2, mt: 1 }}>
          {error?.message || 'Failed to load data'}
        </Alert>
      )}

      <Box component="main" sx={{ position: 'relative', flex: 1, minHeight: 0, display: 'flex' }}>
        {isLoading && !data && (
          <Box
            sx={{
              position: 'absolute',
              inset: 0,
              zIndex: 4,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 1,
              bgcolor: 'rgba(255,255,255,0.7)',
            }}
          >
            <CircularProgress size={28} />
            <Typography variant="body2">Loading...</Typography>
          </Box>
        )}
        <Suspense
          fallback={
            <Box sx={{ p: 4, width: '100%', textAlign: 'center' }}>
              <Typography color="text.secondary">Loading calendar...</Typography>
            </Box>
          }
        >
          <CalendarBoard />
        </Suspense>
        <Suspense fallback={null}>
          <BookingPanel />
        </Suspense>
        {createOpen && (
          <Suspense fallback={null}>
            <CreateBookingModal onClose={() => setCreateOpen(false)} />
          </Suspense>
        )}
      </Box>
    </Box>
  );
}

export default App;
