import { createTheme } from '@mui/material/styles';

/** मॉकअप: गहरा भूरा हेडर, सक्रिय नेव गोल्ड */
export const appTheme = createTheme({
  palette: {
    mode: 'light',
    primary: {
      main: '#4a3428',
      dark: '#3b2314',
      contrastText: '#ffffff',
    },
    secondary: {
      main: '#c9a227',
    },
    background: {
      default: '#f0f0f2',
      paper: '#ffffff',
    },
    text: {
      primary: '#1a1a1a',
      secondary: '#5c5c5c',
    },
  },
  typography: {
    fontFamily: '"Roboto", "Helvetica", "Arial", sans-serif',
    h6: { fontWeight: 600 },
    button: { textTransform: 'none', fontWeight: 600 },
  },
  shape: {
    borderRadius: 8,
  },
  components: {
    MuiAppBar: {
      styleOverrides: {
        root: {
          backgroundColor: '#483420',
          backgroundImage: 'none',
        },
      },
    },
  },
});
