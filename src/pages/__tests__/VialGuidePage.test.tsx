import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import { describe, expect, it } from 'vitest';
import VialGuidePage from '../VialGuidePage';
import { vialGuideReorderUrl, vialGuideTable, VIAL_GUIDES } from '@/data/vialGuides';

function open(slug: string) {
  return render(
    <HelmetProvider>
      <MemoryRouter initialEntries={[`/vial-guide/${slug}`]}>
        <Routes><Route path="/vial-guide/:slug" element={<VialGuidePage />} /></Routes>
      </MemoryRouter>
    </HelmetProvider>,
  );
}

describe('vial guides', () => {
  it('shows the GGG-3 standard mix: 10 mg in 2 mL is 5 mg/mL', () => {
    open('ggg-3-10mg');
    expect(screen.getByRole('heading', { name: 'GGG-3 10 mg vial guide' })).toBeInTheDocument();
    expect(screen.getByText('5 mg/mL')).toBeInTheDocument();
    expect(screen.getAllByText('0.5 mg').length).toBeGreaterThan(0);
  });

  it('converts an entered amount into U-100 units and U-40 units', () => {
    open('ggg-3-10mg');
    fireEvent.change(screen.getByLabelText('Amount on your plan'), { target: { value: '2' } });
    expect(screen.getByText('40 units')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'U-40' }));
    expect(screen.getByText('16 units')).toBeInTheDocument();
  });

  it('uses 2 mL as the only PSA mix volume', () => {
    open('ggg-3-10mg');
    expect(screen.queryByRole('button', { name: '1 mL' })).toBeNull();
    expect(screen.getByText(/draw 2 mL of bacteriostatic water/)).toBeInTheDocument();
  });

  it('accepts micrograms and rejects more than the vial holds', () => {
    open('ggg-3-10mg');
    fireEvent.click(screen.getByRole('button', { name: 'mcg' }));
    fireEvent.change(screen.getByLabelText('Amount on your plan'), { target: { value: '500' } });
    expect(screen.getByText('10 units')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'mg' }));
    fireEvent.change(screen.getByLabelText('Amount on your plan'), { target: { value: '11' } });
    expect(screen.getByText(/no more than 10 mg/)).toBeInTheDocument();
  });

  it('splits the blend 5 mg BPC-157 + 5 mg TB-500 and measures by compound', () => {
    open('bpc-tb500-blend-10mg');
    expect(screen.getByText(/5 mg BPC-157 and 5 mg TB-500/)).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: 'BPC-157' })).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Amount of BPC-157 on your plan'), { target: { value: '0.5' } });
    expect(screen.getByText('20 units')).toBeInTheDocument();
    expect(screen.getByText('That draw contains 0.5 mg BPC-157 + 0.5 mg TB-500.')).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Amount of BPC-157 on your plan'), { target: { value: '6' } });
    expect(screen.getByText(/no more than 5 mg of BPC-157/)).toBeInTheDocument();
  });

  it('never sets an amount or schedule and links reorders to the exact product', () => {
    open('bpc-tb500-blend-10mg');
    expect(screen.getByText(/It does not set an amount or schedule/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Running low/ })).toHaveAttribute('href', vialGuideReorderUrl(VIAL_GUIDES[1]));
    expect(vialGuideReorderUrl(VIAL_GUIDES[1])).toBe('https://www.peptide-south-africa.com/product/bpc-tb500-blend?utm_source=psa_lifecycle&utm_medium=vial_guide&utm_campaign=reorder_bpc-tb500-blend');
  });

  it('builds reference rows that never exceed the vial', () => {
    const rows = vialGuideTable(10, 1, 100);
    expect(rows.at(-1)).toEqual({ units: 100, volumeMl: 1, amountMg: 10 });
    expect(vialGuideTable(10, 2, 100).find((r) => r.units === 40)?.amountMg).toBeCloseTo(2);
  });

  it('shows not found for unknown vials', () => {
    open('unknown');
    expect(screen.queryByText(/vial guide/)).toBeNull();
  });
});
