import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import App from './App.jsx';

it('renders the FoodView application shell', () => {
  render(<App />);
  expect(screen.getByRole('link', { name: 'FoodView home' })).toBeInTheDocument();
});
