export type AppView = 'clock' | 'pomodoro' | 'heatmap' | 'account';

export type PomodoroPhase = 'focus' | 'break';

export interface PomodoroSettings {
  focusMinutes: number;
  breakMinutes: number;
  autoStartBreak: boolean;
  autoStartFocus: boolean;
  soundEnabled: boolean;
  use24Hour: boolean;
}

export interface FirebaseConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  appId?: string;
  storageBucket?: string;
  messagingSenderId?: string;
}

export interface PersistedData {
  /** Map of YYYY-MM-DD (local timezone) -> total focused seconds */
  logs: Record<string, number>;
  settings: PomodoroSettings;
  firebaseConfig: FirebaseConfig | null;
  dataPath?: string;
}

export interface GoogleUserProfile {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
}

export const DEFAULT_SETTINGS: PomodoroSettings = {
  focusMinutes: 25,
  breakMinutes: 5,
  autoStartBreak: false,
  autoStartFocus: false,
  soundEnabled: true,
  use24Hour: true,
};

declare global {
  interface Window {
    carwynAPI?: {
      loadData: () => Promise<Partial<PersistedData>>;
      saveData: (payload: PersistedData) => Promise<{ ok: boolean; path?: string; error?: string }>;
      toggleFullscreen: () => Promise<boolean>;
      isFullscreen: () => Promise<boolean>;
      setFullscreen: (flag: boolean) => Promise<boolean>;
      onFullscreenChanged: (callback: (state: boolean) => void) => () => void;
    };
  }
}
