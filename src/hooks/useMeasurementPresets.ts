import { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { getDosagePresets } from '@/services/storage';
import { syncMeasurementPresets } from '@/services/measurementPresetSync';

export function useMeasurementPresets() {
  const { user } = useAuth();
  const userId = user?.id;
  const [snapshot, setSnapshot] = useState(() => ({ userId, presets: getDosagePresets() }));
  const [syncFailed, setSyncFailed] = useState(false);

  useEffect(() => {
    let current = true;
    const refresh = () => {
      setSnapshot({ userId, presets: getDosagePresets() });
      if (!userId) return;
      void syncMeasurementPresets(userId).then(() => {
        if (!current) return;
        setSnapshot({ userId, presets: getDosagePresets() });
        setSyncFailed(false);
      }).catch(() => { if (current) setSyncFailed(true); });
    };
    setSyncFailed(false);
    refresh();
    window.addEventListener('rtd:measurement-presets-changed', refresh);
    window.addEventListener('online', refresh);
    window.addEventListener('focus', refresh);
    return () => {
      current = false;
      window.removeEventListener('rtd:measurement-presets-changed', refresh);
      window.removeEventListener('online', refresh);
      window.removeEventListener('focus', refresh);
    };
  }, [userId]);

  return { presets: snapshot.userId === userId ? snapshot.presets : [], syncFailed };
}
