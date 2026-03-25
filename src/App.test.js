import { render, screen } from '@testing-library/react';

import App from './App';
import { AppProviders } from './providers/AppProviders';

test('renders schedule header', async () => {
  render(
    <AppProviders>
      <App />
    </AppProviders>
  );
  expect(await screen.findByText(/Logo/i)).toBeInTheDocument();
});
