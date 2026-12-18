import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import { describe, expect, it } from 'vitest';
import VialGuidePage from '../VialGuidePage';
import { vialGuideReorderUrl, vialGuideTable, VIAL_GUIDES } from '@/data/vialGuides';

function open(slug: string, { toCalculator = false } = {}) {
  window.localStorage.clear();
  const view = render(
    <HelmetProvider>
      <MemoryRouter initialEntries={[`/vial-guide/${slug}`]}>
        <Routes><Route path="/vial-guide/:slug" element={<VialGuidePage />} /></Routes>
      </MemoryRouter>
    </HelmetProvider>,
  );
  if (toCalculator) fireEvent.click(screen.getByRole('link', { name: /Already mixed\? Work out a draw/ }));
  return view;
}

describe('vial guides', () => {
  it('shows the GGG-3 standard mix: 10 mg in 2 mL is 5 mg/mL', () => {
    open('ggg-3-10mg');
    expect(screen.getByRole('heading', { name: 'GGG-3 10 mg vial guide' })).toBeInTheDocument();
    expect(screen.getAllByText('5 mg/mL').length).toBeGreaterThan(0);
    expect(screen.getAllByText('0.5 mg').length).toBeGreaterThan(0);
  });

  it('converts an entered amount into U-100 units and U-40 units', () => {
    open('ggg-3-10mg', { toCalculator: true });
    fireEvent.change(screen.getByLabelText('Amount on your plan'), { target: { value: '2' } });
    expect(screen.getByText('40 units')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'U-40' }));
    expect(screen.getByText('16 units')).toBeInTheDocument();
  });

  it('uses 2 mL as the only PSA mix volume', () => {
    open('ggg-3-10mg');
    expect(screen.queryByRole('button', { name: '1 mL' })).toBeNull();
    expect(screen.getByText(/Water to add/).nextSibling).toHaveTextContent('2 mL');
  });

  it('accepts micrograms and rejects more than the vial holds', () => {
    open('ggg-3-10mg', { toCalculator: true });
    fireEvent.click(screen.getByRole('button', { name: 'mcg' }));
    fireEvent.change(screen.getByLabelText('Amount on your plan'), { target: { value: '500' } });
    expect(screen.getByText('Draw to').nextSibling).toHaveTextContent('10 units');
    fireEvent.click(screen.getByRole('button', { name: 'mg' }));
    fireEvent.change(screen.getByLabelText('Amount on your plan'), { target: { value: '11' } });
    expect(screen.getByText(/no more than 10 mg/)).toBeInTheDocument();
  });

  it('splits the blend 5 mg BPC-157 + 5 mg TB-500 and measures by compound', () => {
    open('bpc-tb500-blend-10mg', { toCalculator: true });
    expect(screen.getByText(/5 mg BPC-157 and 5 mg TB-500/)).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: /BPC-157/ })).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Amount of BPC-157 on your plan'), { target: { value: '0.5' } });
    expect(screen.getByText('20 units')).toBeInTheDocument();
    expect(screen.getByText('That draw contains 0.5 mg BPC-157 + 0.5 mg TB-500.')).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Amount of BPC-157 on your plan'), { target: { value: '6' } });
    expect(screen.getByText(/no more than 5 mg of BPC-157/)).toBeInTheDocument();
  });

  it('never sets an amount or schedule and links reorders to the exact product', () => {
    open('bpc-tb500-blend-10mg');
    expect(screen.getByText(/It does not set an amount or schedule/)).toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: /Running low/ })[0]).toHaveAttribute('href', vialGuideReorderUrl(VIAL_GUIDES[1]));
    expect(vialGuideReorderUrl(VIAL_GUIDES[1])).toBe('https://www.peptide-south-africa.com/product/bpc-tb500-blend?utm_source=psa_lifecycle&utm_medium=vial_guide&utm_campaign=reorder_bpc-tb500-blend');
  });

  it('builds reference rows that never exceed the vial', () => {
    const rows = vialGuideTable(10, 1, 100);
    expect(rows.at(-1)).toEqual({ units: 100, volumeMl: 1, amountMg: 10 });
    expect(vialGuideTable(10, 2, 100).find((r) => r.units === 40)?.amountMg).toBeCloseTo(2);
  });

  it('walks a beginner through each step and only continues once items are ticked', () => {
    open('ggg-3-10mg');
    expect(screen.getByText('Step 1 of 8')).toBeInTheDocument();
    const next = () => screen.getByRole('button', { name: /^Next:/ });
    expect(next()).toBeDisabled();
    screen.getAllByRole('checkbox').forEach((box) => fireEvent.click(box));
    expect(next()).toBeEnabled();
    fireEvent.click(next());
    expect(screen.getByText('Step 2 of 8')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Clean your hands and the vials' })).toBeInTheDocument();
  });

  it('explains that 2 mL means two full 1 mL syringes', () => {
    open('ggg-3-10mg');
    fireEvent.click(screen.getByRole('button', { name: /Go to step 3/ }));
    expect(screen.getByRole('heading', { name: 'Draw 2 mL of water' })).toBeInTheDocument();
    expect(screen.getByText(/draw the water 2 times/)).toBeInTheDocument();
  });

  it('stops the beginner if the mixed vial is still cloudy', () => {
    open('ggg-3-10mg');
    fireEvent.click(screen.getByRole('button', { name: /Go to step 5/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Still cloudy or has bits' }));
    expect(screen.getByText(/don’t use it. Contact us/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^Next:/ })).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: 'Clear liquid, no bits' }));
    expect(screen.getByRole('button', { name: /^Next:/ })).toBeEnabled();
  });

  it('carries the worked-out draw into the measuring step', () => {
    open('ggg-3-10mg', { toCalculator: true });
    fireEvent.change(screen.getByLabelText('Amount on your plan'), { target: { value: '0.5' } });
    fireEvent.click(screen.getByRole('button', { name: /^Next:/ }));
    expect(screen.getByRole('heading', { name: 'Draw to 10 units' })).toBeInTheDocument();
    expect(screen.getByText(/This draw gives you 0.5 mg of GGG-3/)).toBeInTheDocument();
  });

  it('has a branded concentration card for every catalogue vial, with exact water and strength', () => {
    expect(VIAL_GUIDES.map((g) => g.slug)).toEqual([
      'ggg-3-10mg', 'bpc-tb500-blend-10mg', 'tz-2-10mg', 'tesamorelin-5mg', 'kpv-5mg', 'klow-80mg', 'mots-c-10mg',
      'ss-31-10mg', 'ghk-cu-50mg', 'selank-10mg', 'semax-10mg', 'epitalon-10mg', 'pinealon-10mg',
    ]);
    for (const guide of VIAL_GUIDES) {
      expect(guide.standardDiluentMl).toBe(guide.vialAmountMg > 10 ? 3 : 2);
      if (guide.blend) expect(guide.blend.components.reduce((sum, c) => sum + c.mg, 0)).toBe(guide.vialAmountMg);
    }
    open('klow-80mg');
    const card = screen.getByRole('article', { name: 'KLOW concentration reference' });
    expect(card).toHaveTextContent('80 mg vial / 3 mL bacteriostatic water');
    expect(card).toHaveTextContent('26.67 mg/mL');
    expect(screen.getByRole('columnheader', { name: /GHK-Cu/ })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Save this card/ })).toHaveAttribute('href', '/vial-cards/klow-80mg.png');
  });

  it('shows not found for unknown vials', () => {
    open('unknown');
    expect(screen.queryByText(/vial guide/)).toBeNull();
  });
});
