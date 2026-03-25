import React from 'react';
import { useBookingStore } from '../store/bookingStore';

export function AppHeader({ onCreateClick }) {
  const searchQuery = useBookingStore((s) => s.searchQuery);
  const setSearchQuery = useBookingStore((s) => s.setSearchQuery);
  const selectedDate = useBookingStore((s) => s.selectedDate);
  const setSelectedDate = useBookingStore((s) => s.setSelectedDate);
  const slotMinutes = useBookingStore((s) => s.slotMinutes);
  const setSlotMinutes = useBookingStore((s) => s.setSlotMinutes);

  return (
    <header className="app-header">
      <div className="app-header-left">
        <span className="app-logo">Therapist Schedule</span>
        <label className="header-field">
          <span className="header-label">Date</span>
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
          />
        </label>
        <label className="header-field">
          <span className="header-label">Display</span>
          <select value={slotMinutes} onChange={(e) => setSlotMinutes(Number(e.target.value))}>
            <option value={15}>15 Min</option>
            <option value={30}>30 Min</option>
            <option value={60}>60 Min</option>
          </select>
        </label>
      </div>
      <div className="app-header-center">
        <input
          className="search-input"
          type="search"
          placeholder="Search bookings by phone / name / id"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          aria-label="Search bookings"
        />
      </div>
      <div className="app-header-right">
        <button type="button" className="btn-primary" onClick={onCreateClick}>
          + New booking
        </button>
      </div>
    </header>
  );
}
