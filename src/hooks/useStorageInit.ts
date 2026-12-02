import { useEffect } from 'react';
import { initializeStorage, getCycles } from '@/services/storage';
import { scheduleAllTodaysDoses, getNotificationPermission, isNotificationSupported } from '@/services/notifications';
import {
  registerServiceWorker,
  syncRemindersToIndexedDB,
  forceSyncAndCheck,
  scheduleAllCycleReminders,
} from '@/services/pushScheduler';
import { startOfflineQueueWatcher } from '@/services/offlineQueue';
import { getStoredData, STORAGE_KEYS } from '@/services/storage';
import type { DailyDoseEntry } from '@/hooks/useDailyDoses';

export function useStorageInit() {
  useEffect(() => {
    initializeStorage();
    startOfflineQueueWatcher();

    let active = true;
    let queuedReschedule = Promise.resolve();
    const reschedule = () => {
      queuedReschedule = queuedReschedule.then(async () => {
        if (!active) return;
        const cycles = getCycles();
        const doses = getStoredData<DailyDoseEntry[]>(STORAGE_KEYS.DAILY_DOSES, []);
        await scheduleAllCycleReminders(cycles, doses);
      }).catch((error) => console.warn('cycle reminder reschedule failed', error));
    };

    void registerServiceWorker().then(async () => {
      if (!active) return;
      await syncRemindersToIndexedDB();
      await forceSyncAndCheck();
      reschedule();
    });

    window.addEventListener('rtd:tracking-periods-changed', reschedule);
    window.addEventListener('rtd:dose-logged', reschedule);
    window.addEventListener('rtd:stack-changed', reschedule);

    if (isNotificationSupported() && getNotificationPermission() === 'granted') {
      setTimeout(() => { scheduleAllTodaysDoses(); }, 1000);
    }

    return () => {
      active = false;
      window.removeEventListener('rtd:tracking-periods-changed', reschedule);
      window.removeEventListener('rtd:dose-logged', reschedule);
      window.removeEventListener('rtd:stack-changed', reschedule);
    };
  }, []);
}



