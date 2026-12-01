import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import { describe, expect, it, vi } from 'vitest';
import ResearchComparePage from '../ResearchComparePage';

vi.mock('@/contexts/AuthContext', () => ({ useAuth: () => ({ user: null }) }));
vi.mock('@/services/researchWorkspace', () => ({
  saveResearchItems: vi.fn(),
  recordResearchWorkspaceEvent: vi.fn(),
}));

function openComparison(url = '/research/compare') {
  return render(
    <HelmetProvider>
      <MemoryRouter initialEntries={[url]}>
        <ResearchComparePage />
      </MemoryRouter>
    </HelmetProvider>,
  );
}

describe('research comparison', () => {
  it('opens without a topic or selected compounds', () => {
    openComparison();
    expect(screen.getByRole('heading', { name: 'Compare peptide research' })).toBeInTheDocument();
    expect(screen.getByText('Choose a research topic to get started.')).toBeInTheDocument();
    expect(screen.queryByText('Weight management research')).toBeNull();
  });

  it('preserves a shared selection and leaves it empty when cleared', () => {
    openComparison('/research/compare?goal=fat-loss&peptides=semaglutide');
    expect(screen.getByText('1/3 selected')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Semaglutide' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Clear selection' }));
    expect(screen.getByText('0/3 selected')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Semaglutide' })).toBeNull();
  });
});
