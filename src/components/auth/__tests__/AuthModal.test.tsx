import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { AuthModal } from '../AuthModal';

const { signIn, requestPasswordReset, showError } = vi.hoisted(() => ({
  signIn: vi.fn().mockResolvedValue({ error: null }),
  requestPasswordReset: vi.fn(),
  showError: vi.fn(),
}));
vi.mock('@/contexts/AuthContext', () => ({ useAuth: () => ({ signIn, requestPasswordReset }) }));
vi.mock('@/integrations/auth/providers', () => ({
  getAuthProviderAvailability: vi.fn().mockResolvedValue({ email: true, google: false, apple: false }),
}));
vi.mock('@/lib/crm', () => ({ captureLead: vi.fn() }));
vi.mock('@/lib/analytics', () => ({ track: vi.fn() }));
vi.mock('sonner', () => ({ toast: { error: showError, success: vi.fn() } }));

function openAccount() {
  return render(<MemoryRouter><AuthModal open onOpenChange={vi.fn()} /></MemoryRouter>);
}

describe('account access', () => {
  it('allows existing accounts to sign in with their existing password', async () => {
    openAccount();
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'test@example.com' } });
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'legacy' } });
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    await waitFor(() => expect(signIn).toHaveBeenCalledWith('test@example.com', 'legacy'));
  });

  it('offers a retry when the recovery email service fails', async () => {
    requestPasswordReset.mockResolvedValueOnce({ error: Object.assign(new Error(), { status: 503 }) });
    openAccount();
    fireEvent.click(screen.getByRole('button', { name: 'Trouble signing in?' }));
    fireEvent.click(screen.getByRole('button', { name: 'Reset my password' }));
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'test@example.com' } });
    fireEvent.click(screen.getByRole('button', { name: 'Send recovery link' }));
    await waitFor(() => expect(showError).toHaveBeenCalledWith('Email delivery is temporarily unavailable. Try again shortly.'));
    expect(screen.queryByText(/a recovery link is on its way/)).toBeNull();
  });
});
