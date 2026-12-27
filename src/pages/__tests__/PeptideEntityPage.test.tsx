import { render, screen } from '@testing-library/react';
import { HelmetProvider } from 'react-helmet-async';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import PeptideEntityPage from '../PeptideEntityPage';

const show = (slug: string) => render(
  <HelmetProvider><MemoryRouter initialEntries={[`/peptides/${slug}`]}>
    <Routes><Route path="/peptides/:slug" element={<PeptideEntityPage />} /></Routes>
  </MemoryRouter></HelmetProvider>,
);

describe('PeptideEntityPage store link', () => {
  it('links Retatrutide to its store price page', () => {
    show('retatrutide');
    expect(screen.getByRole('link', { name: /price in South Africa/ })).toHaveAttribute('href', 'https://www.peptide-south-africa.com/buy-retatrutide-south-africa');
  });
  it('shows no price link for a peptide the store does not sell', () => {
    show('dsip');
    expect(screen.queryByRole('link', { name: /price in South Africa/ })).toBeNull();
  });
});
