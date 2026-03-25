import React from 'react';
import {
  AppBar,
  Toolbar,
  Typography,
  Box,
  Link,
  IconButton,
  Avatar,
  Badge,
} from '@mui/material';
import { NotificationsNoneOutlinedIcon } from './MuiInlineIcons';

const NAV = [
  { label: 'Home', active: true },
  { label: 'Therapists', active: false },
  { label: 'Sales', active: false },
  { label: 'Clients', active: false },
  { label: 'Transactions', active: false },
  { label: 'Reports', active: false },
];

export function MainNav() {
  return (
    <AppBar position="static" elevation={0} sx={{ bgcolor: '#483420' }}>
      <Toolbar sx={{ minHeight: 56, px: { xs: 1.5, sm: 2 }, gap: 2 }}>
        <Typography variant="h6" component="div" sx={{ fontWeight: 700, color: '#fff', mr: 2 }}>
          Logo
        </Typography>
        <Box
          sx={{
            flex: 1,
            display: { xs: 'none', md: 'flex' },
            justifyContent: 'center',
            gap: 0.5,
            flexWrap: 'wrap',
          }}
        >
          {NAV.map((item) => (
            <Link
              key={item.label}
              component="button"
              underline="none"
              sx={{
                px: 1.25,
                py: 0.5,
                color: item.active ? '#e8c547' : 'rgba(255,255,255,0.85)',
                fontWeight: item.active ? 700 : 500,
                fontSize: 14,
                cursor: 'pointer',
                '&:hover': { color: '#f5e6a3' },
              }}
            >
              {item.label}
            </Link>
          ))}
        </Box>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, ml: 'auto' }}>
          <IconButton color="inherit" size="small" aria-label="notifications">
            <Badge color="error" variant="dot" overlap="circular">
              <NotificationsNoneOutlinedIcon />
            </Badge>
          </IconButton>
          <Avatar sx={{ width: 32, height: 32, bgcolor: '#8d6e63', fontSize: 14 }}>U</Avatar>
        </Box>
      </Toolbar>
    </AppBar>
  );
}
