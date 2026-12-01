import { afterEach, describe, expect, it, vi } from 'vitest';
import { showDoseReminder } from '../notifications';

afterEach(() => vi.unstubAllGlobals());

describe('private device reminders', () => {
  it('uses generic notification text while keeping the reminder ID available to the app', () => {
    const notification = Object.assign(vi.fn(function () {}), { permission: 'granted' });
    vi.stubGlobal('Notification', notification);

    showDoseReminder('Example item', 'Recorded amount', '09:30', 'record-id');

    expect(notification).toHaveBeenCalledWith('PSA reminder', expect.objectContaining({
      body: 'Open the app to view your reminder.',
      data: expect.objectContaining({ reminderId: 'record-id' }),
    }));
  });

  it('does not send a notification without device permission', () => {
    const notification = Object.assign(vi.fn(), { permission: 'denied' });
    vi.stubGlobal('Notification', notification);

    expect(showDoseReminder('Example item', 'Recorded amount', '09:30')).toBeNull();
    expect(notification).not.toHaveBeenCalled();
  });
});
