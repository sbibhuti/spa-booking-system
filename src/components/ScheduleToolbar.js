import React, { useMemo } from "react";
import {
  Box,
  Button,
  FormControl,
  IconButton,
  InputAdornment,
  MenuItem,
  Select,
  TextField,
  Typography,
} from "@mui/material";
import {
  SearchIcon,
  TuneIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  CalendarMonthOutlinedIcon,
} from "./MuiInlineIcons";
import dayjs from "dayjs";
import {
  useBookingStore,
  selectFilteredTherapists,
} from "../store/bookingStore";
import { OUTLETS } from "../api/scheduleApi";
import { FilterPopover } from "./FilterPopover";
import { useScheduleQuery } from "../hooks/useScheduleQuery";

export function ScheduleToolbar({ onNewBooking }) {
  const selectedDate = useBookingStore((s) => s.selectedDate);
  const setSelectedDate = useBookingStore((s) => s.setSelectedDate);
  const slotMinutes = useBookingStore((s) => s.slotMinutes);
  const setSlotMinutes = useBookingStore((s) => s.setSlotMinutes);
  const searchQuery = useBookingStore((s) => s.searchQuery);
  const setSearchQuery = useBookingStore((s) => s.setSearchQuery);
  const selectedOutletId = useBookingStore((s) => s.selectedOutletId);
  const setOutlet = useBookingStore((s) => s.setOutlet);
  const filterAnchorEl = useBookingStore((s) => s.filterAnchorEl);
  const openFilter = useBookingStore((s) => s.openFilter);
  const closeFilter = useBookingStore((s) => s.closeFilter);
  const filterTherapistIds = useBookingStore((s) => s.filterTherapistIds);
  const filterGroup = useBookingStore((s) => s.filterGroup);
  const therapistPage = useBookingStore((s) => s.therapistPage);
  const therapistsPerPage = useBookingStore((s) => s.therapistsPerPage);
  const setTherapistPage = useBookingStore((s) => s.setTherapistPage);

  const { data } = useScheduleQuery();

  const filteredTherapists = useMemo(
    () =>
      selectFilteredTherapists(data?.therapists ?? [], {
        searchQuery,
        filterTherapistIds,
        filterGroup,
      }),
    [data?.therapists, filterGroup, filterTherapistIds, searchQuery],
  );

  const therapistCount = filteredTherapists.length;
  const totalPages = Math.max(1, Math.ceil(therapistCount / therapistsPerPage));
  const currentPage = Math.min(therapistPage, totalPages);
  const pageStart = therapistCount
    ? (currentPage - 1) * therapistsPerPage + 1
    : 0;
  const pageEnd = Math.min(therapistCount, currentPage * therapistsPerPage);

  const d = dayjs(selectedDate);
  const dateLabel = d.format("ddd, MMM D");

  const goDay = (delta) => {
    setSelectedDate(d.add(delta, "day").format("YYYY-MM-DD"));
  };

  const goToday = () => {
    setSelectedDate(dayjs().format("YYYY-MM-DD"));
  };

  return (
    <Box
      sx={{
        bgcolor: "#faf8f6",
        borderBottom: "1px solid #e8e0d8",
        px: { xs: 1.5, sm: 2 },
        py: 1.25,
        display: "flex",
        flexWrap: "wrap",
        alignItems: "center",
        gap: 1.5,
      }}
    >
      <Box
        sx={{
          display: "flex",
          flexDirection: "column",
          alignItems: "flexStart",
          gap: 1,
          flexWrap: "wrap",
          flexGrow: 1,
        }}
      >
        <FormControl size="small" sx={{ width: 200 }}>
          <Select
            value={selectedOutletId}
            onChange={(e) => setOutlet(e.target.value)}
            variant="standard"
            disableUnderline
            sx={{
              bgcolor: "transparent",
              boxShadow: "none",
              "&:before": {
                border: "none",
              },
              "&:after": {
                border: "none",
              },
              "&:hover:not(.Mui-disabled):before": {
                border: "none",
              },
              ".MuiSelect-select": {
                padding: 0,
              },
              fontSize: 16,
              fontWeight: 700,
            }}
          >
            {OUTLETS.map((outlet) => (
              <MenuItem key={outlet.id} value={outlet.id}>
                {outlet.name}
              </MenuItem>
            ))}
          </Select>
        </FormControl>

        <FormControl size="small" sx={{ width: 134 }}>
          <Select
            value={slotMinutes}
            onChange={(e) => setSlotMinutes(Number(e.target.value))}
            variant="standard"
            disableUnderline
            sx={{
              bgcolor: "transparent",
              boxShadow: "none",
              "&:before": {
                border: "none",
              },
              "&:after": {
                border: "none",
              },
              "&:hover:not(.Mui-disabled):before": {
                border: "none",
              },
              ".MuiSelect-select": {
                padding: 0,
              },
              fontSize: 14,
              fontWeight: 600,
            }}
            renderValue={(value) => `Display : ${value} Min`}
          >
            <MenuItem value={15}>15 Min</MenuItem>
            <MenuItem value={30}>30 Min</MenuItem>
            <MenuItem value={60}>60 Min</MenuItem>
          </Select>
        </FormControl>
      </Box>

      <Box
        sx={{
          display: "flex",
          gap: 1,
          flexGrow: 3,
          justifyContent: "flex-end",
        }}
      >
        <TextField
          size="small"
          placeholder="Search bookings by phone/name"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          sx={{
            flex: "1 1 220px",
            minWidth: 180,
            maxWidth: 420,
            bgcolor: "#fff",
            "& .MuiOutlinedInput-root": { borderRadius: 0, height: 50 },
          }}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon fontSize="small" sx={{ color: "text.secondary" }} />
              </InputAdornment>
            ),
          }}
        />

        <Button
          variant="contained"
          onClick={(e) => openFilter(e.currentTarget)}
          startIcon={<TuneIcon />}
          sx={{
            bgcolor: "#FFFFFF",
            color: "#222222",
            boxShadow: "none",
            "&:hover": { bgcolor: "#e8dcd0", boxShadow: "none" },
            borderRadius: 0,
          }}
        >
          Filter
        </Button>

        <FilterPopover anchorEl={filterAnchorEl} onClose={closeFilter} />

        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            background: "#EFEFEF",
            p: 1,
          }}
        >
          <Button
            size="small"
            variant="text"
            onClick={goToday}
            sx={{ borderColor: "#c4b8ae", color: "#4a3428" }}
          >
            Today
          </Button>
          <IconButton
            size="small"
            onClick={() => goDay(-1)}
            aria-label="Previous day"
          >
            <ChevronLeftIcon />
          </IconButton>
          <Typography
            sx={{
              fontWeight: 700,
              minWidth: 88,
              textAlign: "center",
              fontSize: 15,
            }}
          >
            {dateLabel}
          </Typography>
          <IconButton
            size="small"
            onClick={() => goDay(1)}
            aria-label="Next day"
          >
            <ChevronRightIcon />
          </IconButton>
          <IconButton size="small" aria-label="Open calendar" onClick={goToday}>
            <CalendarMonthOutlinedIcon fontSize="small" />
          </IconButton>
        </Box>

        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            gap: 0.5,
            px: 1,
            py: 0.5,
            borderRadius: 0,
            bgcolor: "#fff",
            border: "1px solid #e8e0d8",
          }}
        >
          <IconButton
            size="small"
            onClick={() => setTherapistPage(currentPage - 1)}
            disabled={currentPage <= 1}
            aria-label="Previous therapist page"
          >
            <ChevronLeftIcon />
          </IconButton>
          <Typography sx={{ fontSize: 13, minWidth: 140, textAlign: "center" }}>
            {therapistCount
              ? `Therapists ${pageStart}-${pageEnd} of ${therapistCount}`
              : "No therapists"}
          </Typography>
          <IconButton
            size="small"
            onClick={() => setTherapistPage(currentPage + 1)}
            disabled={currentPage >= totalPages}
            aria-label="Next therapist page"
          >
            <ChevronRightIcon />
          </IconButton>
        </Box>

        <Button
          variant="contained"
          color="#EFEFEF"
          onClick={onNewBooking}
          sx={{
            ml: { xs: 0, sm: 1 },
            borderRadius: 0,
            boxShadow: "none",
            border: "1px solid #e8e0d8",
            "&:hover": { bgcolor: "#e8dcd0", boxShadow: "none" },
          }}
        >
          + New booking
        </Button>
      </Box>
    </Box>
  );
}
