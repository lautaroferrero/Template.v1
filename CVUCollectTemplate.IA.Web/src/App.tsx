import React from 'react';
import { ThemeProvider, CssBaseline } from '@mui/material';
import theme from '@config/theme.config';
import { AppCoordinatorProvider } from '@coordinators/AppCoordinator';

export default function App(): React.ReactElement {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <AppCoordinatorProvider />
    </ThemeProvider>
  );
}
