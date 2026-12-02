import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Auth } from 'firebase/auth';
import { Firestore } from 'firebase/firestore';
import { AccountSyncView } from './components/AccountSyncView';
import { AutoHideSidebar } from './components/AutoHideSidebar';
import { FlipClockView } from './components/FlipClockView';
import { PomodoroHeatmapView } from './components/PomodoroHeatmapView';
import { PomodoroView } from './components/PomodoroView';
import {
  fetchRemoteLogs,
  getEnvFirebaseConfig,
  initFirebase,
  pushRemoteLogs,
  signInWithGoogle,
  signOutGoogle,
  subscribeAuth,
} from './services/firebase';
import {
  getLocalDateKey,
  loadPersistedData,
  mergeFocusLogs,
  savePersistedData,
} from './services/storage';
import {
  AppView,
  DEFAULT_SETTINGS,
  FirebaseConfig,
  GoogleUserProfile,
  PomodoroPhase,
  PomodoroSettings,
} from './types';
import { playCompletionChime } from './utils/sound';
import './App.css';

export const App: React.FC = () => {
  const [activeView, setActiveView] = useState<AppView>('clock');
  const [isFullscreen, setIsFullscreen] = useState(false);

  const [logs, setLogs] = useState<Record<string, number>>({});
  const [settings, setSettings] = useState<PomodoroSettings>(DEFAULT_SETTINGS);
  const [firebaseConfig, setFirebaseConfig] = useState<FirebaseConfig | null>(null);
  const [dataPath, setDataPath] = useState<string | undefined>(undefined);
  const [loaded, setLoaded] = useState(false);

  // Pomodoro state
  const [phase, setPhase] = useState<PomodoroPhase>('focus');
  const [secondsLeft, setSecondsLeft] = useState(DEFAULT_SETTINGS.focusMinutes * 60);
  const [isRunning, setIsRunning] = useState(false);

  // Firebase Auth & Sync state
  const envConfig = useMemo(() => getEnvFirebaseConfig(), []);
  const [user, setUser] = useState<GoogleUserProfile | null>(null);
  const [syncStatus, setSyncStatus] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const authRef = useRef<Auth | null>(null);
  const dbRef = useRef<Firestore | null>(null);

  const logsRef = useRef(logs);
  logsRef.current = logs;
  const settingsRef = useRef(settings);
  settingsRef.current = settings;
  const firebaseConfigRef = useRef(firebaseConfig);
  firebaseConfigRef.current = firebaseConfig;

  const persistNow = useCallback(async (nextLogs?: Record<string, number>, nextSettings?: PomodoroSettings, nextFb?: FirebaseConfig | null) => {
    await savePersistedData({
      logs: nextLogs ?? logsRef.current,
      settings: nextSettings ?? settingsRef.current,
      firebaseConfig: nextFb !== undefined ? nextFb : firebaseConfigRef.current,
    });
  }, []);

  // Load initial local data
  useEffect(() => {
    let mounted = true;
    loadPersistedData().then((data) => {
      if (!mounted) return;
      setLogs(data.logs);
      setSettings(data.settings);
      setFirebaseConfig(data.firebaseConfig);
      setDataPath(data.dataPath);
      setSecondsLeft(data.settings.focusMinutes * 60);
      setLoaded(true);
    });
    return () => {
      mounted = false;
    };
  }, []);

  // Sync fullscreen state with Electron
  useEffect(() => {
    if (window.carwynAPI) {
      window.carwynAPI.isFullscreen().then(setIsFullscreen);
      return window.carwynAPI.onFullscreenChanged(setIsFullscreen);
    }
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const toggleFullscreen = useCallback(async () => {
    if (window.carwynAPI) {
      const next = await window.carwynAPI.toggleFullscreen();
      setIsFullscreen(next);
      return;
    }
    if (!document.fullscreenElement) {
      await document.documentElement.requestFullscreen();
    } else {
      await document.exitFullscreen();
    }
  }, []);

  // F11 shortcut
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'F11') {
        e.preventDefault();
        toggleFullscreen();
      } else if (
        e.code === 'Space' &&
        activeView === 'pomodoro' &&
        !(e.target instanceof HTMLInputElement) &&
        !(e.target instanceof HTMLTextAreaElement) &&
        !(e.target instanceof HTMLButtonElement)
      ) {
        e.preventDefault();
        setIsRunning((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [toggleFullscreen, activeView]);

  // Initialize Firebase when config is available
  useEffect(() => {
    if (!loaded) return;
    const effectiveConfig = envConfig ?? firebaseConfig;
    if (!effectiveConfig) return;

    let unsubscribe: (() => void) | undefined;
    initFirebase(effectiveConfig)
      .then(({ auth, db }) => {
        authRef.current = auth;
        dbRef.current = db;
        setAuthError(null);
        unsubscribe = subscribeAuth(auth, async (profile) => {
          setUser(profile);
          if (profile && dbRef.current) {
            try {
              setSyncStatus('Syncing logs with Google account...');
              const remote = await fetchRemoteLogs(dbRef.current, profile.uid);
              const merged = mergeFocusLogs(logsRef.current, remote);
              setLogs(merged);
              await persistNow(merged);
              await pushRemoteLogs(dbRef.current, profile.uid, profile.email, merged);
              setSyncStatus(`Synced (${new Date().toLocaleTimeString()})`);
            } catch (err) {
              setSyncStatus('');
              setAuthError(err instanceof Error ? err.message : 'Failed to sync Firestore logs');
            }
          }
        });
      })
      .catch((err) => {
        setAuthError(err instanceof Error ? err.message : 'Failed to initialize Firebase');
      });

    return () => {
      unsubscribe?.();
    };
  }, [loaded, envConfig, firebaseConfig, persistNow]);

  // Pomodoro 1-second timer & live daily log accumulation
  const unsavedTicksRef = useRef(0);

  useEffect(() => {
    if (!isRunning) return;

    const intervalId = window.setInterval(() => {
      if (phase === 'focus') {
        const todayKey = getLocalDateKey();
        setLogs((prev) => {
          const next = { ...prev, [todayKey]: (prev[todayKey] ?? 0) + 1 };
          unsavedTicksRef.current += 1;
          if (unsavedTicksRef.current >= 15) {
            unsavedTicksRef.current = 0;
            persistNow(next);
          }
          return next;
        });
      }

      setSecondsLeft((prevLeft) => {
        if (prevLeft > 1) return prevLeft - 1;

        // Session completed
        if (settingsRef.current.soundEnabled) {
          playCompletionChime(phase);
        }

        const nextPhase: PomodoroPhase = phase === 'focus' ? 'break' : 'focus';
        const autoNext =
          nextPhase === 'break'
            ? settingsRef.current.autoStartBreak
            : settingsRef.current.autoStartFocus;

        setPhase(nextPhase);
        setIsRunning(autoNext);
        unsavedTicksRef.current = 0;
        persistNow(logsRef.current);

        if (user && dbRef.current) {
          pushRemoteLogs(dbRef.current, user.uid, user.email, logsRef.current).catch(() => {});
        }

        return (
          nextPhase === 'focus'
            ? settingsRef.current.focusMinutes
            : settingsRef.current.breakMinutes
        ) * 60;
      });
    }, 1000);

    return () => {
      window.clearInterval(intervalId);
      if (unsavedTicksRef.current > 0) {
        unsavedTicksRef.current = 0;
        persistNow();
      }
    };
  }, [isRunning, phase, persistNow, user]);

  const handleStartPause = () => {
    setIsRunning((prev) => {
      if (prev) {
        persistNow();
      }
      return !prev;
    });
  };

  const handleReset = () => {
    setIsRunning(false);
    setSecondsLeft((phase === 'focus' ? settings.focusMinutes : settings.breakMinutes) * 60);
    persistNow();
  };

  const handleSwitchPhase = (nextPhase: PomodoroPhase) => {
    setIsRunning(false);
    setPhase(nextPhase);
    setSecondsLeft((nextPhase === 'focus' ? settings.focusMinutes : settings.breakMinutes) * 60);
    persistNow();
  };

  const handleUpdateSettings = (next: PomodoroSettings) => {
    setSettings(next);
    if (!isRunning) {
      setSecondsLeft((phase === 'focus' ? next.focusMinutes : next.breakMinutes) * 60);
    }
    persistNow(undefined, next);
  };

  const handleToggle24Hour = () => {
    const next = { ...settings, use24Hour: !settings.use24Hour };
    setSettings(next);
    persistNow(undefined, next);
  };

  const handleSaveFirebaseConfig = async (config: FirebaseConfig) => {
    setFirebaseConfig(config);
    setAuthError(null);
    await persistNow(undefined, undefined, config);
  };

  const handleSignIn = async () => {
    if (!authRef.current) return;
    setAuthError(null);
    try {
      await signInWithGoogle(authRef.current);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Google Sign-In failed');
    }
  };

  const handleSignOut = async () => {
    if (!authRef.current) return;
    await signOutGoogle(authRef.current);
    setSyncStatus('');
  };

  const handleSyncNow = async () => {
    if (!user || !dbRef.current) return;
    try {
      setSyncStatus('Syncing...');
      const remote = await fetchRemoteLogs(dbRef.current, user.uid);
      const merged = mergeFocusLogs(logsRef.current, remote);
      setLogs(merged);
      await persistNow(merged);
      await pushRemoteLogs(dbRef.current, user.uid, user.email, merged);
      setSyncStatus(`Synced (${new Date().toLocaleTimeString()})`);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Sync failed');
    }
  };

  const handleExportLogs = () => {
    const blob = new Blob([JSON.stringify({ logs, settings }, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `carwyn-pomodoro-logs-${getLocalDateKey()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const todaySeconds = logs[getLocalDateKey()] ?? 0;

  return (
    <div className="app-root">
      <AutoHideSidebar
        activeView={activeView}
        onSelectView={setActiveView}
        isFullscreen={isFullscreen}
        onToggleFullscreen={toggleFullscreen}
        use24Hour={settings.use24Hour}
        onToggle24Hour={handleToggle24Hour}
        pomodoroRunning={isRunning}
        user={user}
      />

      <main className="app-main">
        {activeView === 'clock' && (
          <FlipClockView use24Hour={settings.use24Hour} onToggleFullscreen={toggleFullscreen} />
        )}

        {activeView === 'pomodoro' && (
          <PomodoroView
            phase={phase}
            secondsLeft={secondsLeft}
            isRunning={isRunning}
            todaySeconds={todaySeconds}
            settings={settings}
            onStartPause={handleStartPause}
            onReset={handleReset}
            onSwitchPhase={handleSwitchPhase}
            onUpdateSettings={handleUpdateSettings}
            onToggleFullscreen={toggleFullscreen}
          />
        )}

        {activeView === 'heatmap' && <PomodoroHeatmapView logs={logs} />}

        {activeView === 'account' && (
          <AccountSyncView
            user={user}
            firebaseConfig={firebaseConfig}
            hasEnvConfig={Boolean(envConfig)}
            syncStatus={syncStatus}
            authError={authError}
            dataPath={dataPath}
            logsCount={Object.keys(logs).length}
            onSaveFirebaseConfig={handleSaveFirebaseConfig}
            onSignIn={handleSignIn}
            onSignOut={handleSignOut}
            onSyncNow={handleSyncNow}
            onExportLogs={handleExportLogs}
          />
        )}
      </main>
    </div>
  );
};

export default App;
