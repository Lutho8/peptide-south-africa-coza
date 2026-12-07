type TrackerEntry = 'stack' | 'daily-log';

const STORAGE_KEY = 'psa-tracker-entry';

export function setTrackerEntry(entry: TrackerEntry) {
  try {
    sessionStorage.setItem(STORAGE_KEY, entry);
  } catch {
    // The dashboard remains available when browser storage is blocked.
  }
}

export function consumeTrackerEntry(): TrackerEntry | null {
  try {
    const entry = sessionStorage.getItem(STORAGE_KEY);
    sessionStorage.removeItem(STORAGE_KEY);
    return entry === 'stack' || entry === 'daily-log' ? entry : null;
  } catch {
    return null;
  }
}
