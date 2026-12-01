import { getCycles, getNotificationSettings, getStoredData, setStoredData, STORAGE_KEYS } from '@/services/storage';
import { showNotification, isNotificationSupported } from '@/services/notifications';
import type { DailyDoseEntry } from '@/hooks/useDailyDoses';
import { getCycleProgress } from '@/lib/cycleProgress';

const CYCLE_NOTIFICATION_KEY = 'peptide_app_cycle_notifications_sent';

interface SentNotification {
  cycleId: string;
  type: 'warning' | 'overdue';
  sentAt: string;
}

function getSentNotifications(): SentNotification[] {
  return getStoredData<SentNotification[]>(CYCLE_NOTIFICATION_KEY, []);
}

function markNotificationSent(cycleId: string, type: 'warning' | 'overdue'): void {
  const sent = getSentNotifications();
  sent.push({ cycleId, type, sentAt: new Date().toISOString() });
  setStoredData(CYCLE_NOTIFICATION_KEY, sent);
}

function wasNotificationSent(cycleId: string, type: 'warning' | 'overdue'): boolean {
  const sent = getSentNotifications();
  const today = new Date().toISOString().split('T')[0];
  return sent.some(
    n => n.cycleId === cycleId && n.type === type && n.sentAt.startsWith(today)
  );
}

export function checkCycleNotifications(): void {
  if (!getNotificationSettings().enabled || !isNotificationSupported() || Notification.permission !== 'granted') return;

  const cycles = getCycles();
  // Logged doses drive cycle progress so a paused/skipped schedule doesn't
  // trigger end-of-cycle alerts based on wall-clock time alone.
  const doses = getStoredData<DailyDoseEntry[]>(STORAGE_KEYS.DAILY_DOSES, []);

  cycles
    .filter(c => c.status === 'active' && c.plannedDuration > 0)
    .forEach(cycle => {
      const progress = getCycleProgress(cycle, doses);
      const dosesRemaining = progress.dosesPlanned - progress.dosesLogged;
      const warningThreshold = Math.max(1, Math.floor(progress.dosesPlanned * 0.15));

      // Warning: 85% of planned doses logged
      if (dosesRemaining <= warningThreshold && dosesRemaining > 0) {
        if (!wasNotificationSent(cycle.id, 'warning')) {
          const notification = showNotification('PSA reminder', {
            body: 'Open the app to review your tracking history.',
            tag: `cycle-warning-${cycle.id}`,
          });
          if (notification) markNotificationSent(cycle.id, 'warning');
        }
      }

      // Overdue: all planned doses logged
      if (progress.isOverdue) {
        if (!wasNotificationSent(cycle.id, 'overdue')) {
          const notification = showNotification('PSA reminder', {
            body: 'Open the app to review your tracking history.',
            tag: `cycle-overdue-${cycle.id}`,
          });
          if (notification) markNotificationSent(cycle.id, 'overdue');
        }
      }
    });
}

// Start periodic checking (every hour while app is open)
let checkInterval: ReturnType<typeof setInterval> | null = null;

export function startCycleNotificationChecker(): void {
  // Check immediately
  checkCycleNotifications();
  
  // Then check every hour
  if (checkInterval) clearInterval(checkInterval);
  checkInterval = setInterval(checkCycleNotifications, 60 * 60 * 1000);
}

export function stopCycleNotificationChecker(): void {
  if (checkInterval) {
    clearInterval(checkInterval);
    checkInterval = null;
  }
}
