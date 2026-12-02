import { DEFAULT_SETTINGS, PersistedData } from '../types';

const LOCAL_STORAGE_KEY = 'carwyn_clock_data_v1';

export async function loadPersistedData(): Promise<PersistedData> {
  if (window.carwynAPI) {
    try {
      const raw = await window.carwynAPI.loadData();
      return {
        logs: raw.logs ?? {},
        settings: { ...DEFAULT_SETTINGS, ...(raw.settings ?? {}) },
        firebaseConfig: raw.firebaseConfig ?? null,
        dataPath: raw.dataPath,
      };
    } catch (err) {
      console.error('IPC loadData failed, falling back to localStorage:', err);
    }
  }

  try {
    const rawStr = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (rawStr) {
      const parsed = JSON.parse(rawStr) as Partial<PersistedData>;
      return {
        logs: parsed.logs ?? {},
        settings: { ...DEFAULT_SETTINGS, ...(parsed.settings ?? {}) },
        firebaseConfig: parsed.firebaseConfig ?? null,
      };
    }
  } catch (err) {
    console.error('localStorage load failed:', err);
  }

  return {
    logs: {},
    settings: { ...DEFAULT_SETTINGS },
    firebaseConfig: null,
  };
}

export async function savePersistedData(data: PersistedData): Promise<void> {
  const payload: PersistedData = {
    logs: data.logs,
    settings: data.settings,
    firebaseConfig: data.firebaseConfig,
  };

  if (window.carwynAPI) {
    try {
      await window.carwynAPI.saveData(payload);
    } catch (err) {
      console.error('IPC saveData failed:', err);
    }
  }

  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(payload));
  } catch (err) {
    console.error('localStorage save failed:', err);
  }
}

export function getLocalDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function mergeFocusLogs(
  localLogs: Record<string, number>,
  remoteLogs: Record<string, number>
): Record<string, number> {
  const merged: Record<string, number> = { ...localLogs };
  for (const [day, seconds] of Object.entries(remoteLogs)) {
    const current = merged[day] ?? 0;
    merged[day] = Math.max(current, seconds);
  }
  return merged;
}
