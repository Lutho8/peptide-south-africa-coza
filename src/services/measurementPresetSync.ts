import { supabase } from '@/integrations/supabase/client';
import type { Json } from '@/integrations/supabase/types';
import {
  getActiveUserId, getDosagePresets, getStoredData, setStoredData, STORAGE_KEYS, type DosagePreset,
} from '@/services/storage';

const activeSyncs = new Map<string, Promise<void>>();

export function syncMeasurementPresets(userId: string): Promise<void> {
  const prior = activeSyncs.get(userId) ?? Promise.resolve();
  const sync = prior.catch(() => undefined).then(() => syncAccountPresets(userId));
  activeSyncs.set(userId, sync);
  const clear = () => { if (activeSyncs.get(userId) === sync) activeSyncs.delete(userId); };
  void sync.then(clear, clear);
  return sync;
}

async function syncAccountPresets(userId: string) {
  if (getActiveUserId() !== userId) return;
  const local = getDosagePresets();
  const deleted = getStoredData<string[]>(STORAGE_KEYS.DELETED_DOSAGE_PRESETS, []);
  if (deleted.length) {
    const { error } = await supabase.from('measurement_presets').upsert(
      deleted.map((preset_id) => ({ user_id: userId, preset_id, preset: null })),
      { onConflict: 'user_id,preset_id' },
    );
    if (error) throw error;
  }
  if (getActiveUserId() !== userId) return;

  // Existing presets are immutable snapshots. Cloud tombstones win over stale devices.
  const uploads = local.filter(({ id }) => !deleted.includes(id));
  if (uploads.length) {
    const { error } = await supabase.from('measurement_presets').upsert(
      uploads.map((preset) => ({ user_id: userId, preset_id: preset.id, preset: preset as unknown as Json })),
      { onConflict: 'user_id,preset_id', ignoreDuplicates: true },
    );
    if (error) throw error;
  }
  const { data, error } = await supabase.from('measurement_presets').select('preset_id, preset').eq('user_id', userId);
  if (error) throw error;
  if (getActiveUserId() !== userId) return;

  const pendingDeletes = getStoredData<string[]>(STORAGE_KEYS.DELETED_DOSAGE_PRESETS, []);
  const merged = new Map(getDosagePresets().map((preset) => [preset.id, preset]));
  for (const { preset_id, preset } of data ?? []) {
    if (!preset || pendingDeletes.includes(preset_id)) merged.delete(preset_id);
    else merged.set(preset_id, preset as unknown as DosagePreset);
  }
  setStoredData(STORAGE_KEYS.DOSAGE_PRESETS, [...merged.values()].sort((a, b) => String(b.createdAt ?? '').localeCompare(String(a.createdAt ?? ''))));
  setStoredData(STORAGE_KEYS.DELETED_DOSAGE_PRESETS, pendingDeletes.filter((id) => !deleted.includes(id)));
}
