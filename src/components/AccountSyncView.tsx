import React, { useState } from 'react';
import { FirebaseConfig, GoogleUserProfile } from '../types';

interface AccountSyncViewProps {
  user: GoogleUserProfile | null;
  firebaseConfig: FirebaseConfig | null;
  hasEnvConfig: boolean;
  syncStatus: string;
  authError: string | null;
  dataPath?: string;
  logsCount: number;
  onSaveFirebaseConfig: (config: FirebaseConfig) => Promise<void>;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onSyncNow: () => Promise<void>;
  onExportLogs: () => void;
}

export const AccountSyncView: React.FC<AccountSyncViewProps> = ({
  user,
  firebaseConfig,
  hasEnvConfig,
  syncStatus,
  authError,
  dataPath,
  logsCount,
  onSaveFirebaseConfig,
  onSignIn,
  onSignOut,
  onSyncNow,
  onExportLogs,
}) => {
  const [apiKey, setApiKey] = useState(firebaseConfig?.apiKey ?? '');
  const [authDomain, setAuthDomain] = useState(firebaseConfig?.authDomain ?? '');
  const [projectId, setProjectId] = useState(firebaseConfig?.projectId ?? '');
  const [appId, setAppId] = useState(firebaseConfig?.appId ?? '');
  const [rawJson, setRawJson] = useState('');
  const [configError, setConfigError] = useState<string | null>(null);
  const [showConfigForm, setShowConfigForm] = useState(!firebaseConfig && !hasEnvConfig);

  const handleParseAndSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setConfigError(null);

    let nextConfig: FirebaseConfig = {
      apiKey: apiKey.trim(),
      authDomain: authDomain.trim(),
      projectId: projectId.trim(),
      appId: appId.trim() || undefined,
    };

    if (rawJson.trim()) {
      try {
        // Support pasting either pure JSON or JS object snippet from Firebase Console
        const cleaned = rawJson
          .trim()
          .replace(/^(const|let|var)\s+\w+\s*=\s*/, '')
          .replace(/;$/, '')
          .replace(/(['"])?([a-zA-Z0-9_]+)(['"])?\s*:/g, '"$2":');
        const parsed = JSON.parse(cleaned) as Partial<FirebaseConfig>;
        nextConfig = {
          apiKey: (parsed.apiKey ?? '').trim(),
          authDomain: (parsed.authDomain ?? '').trim(),
          projectId: (parsed.projectId ?? '').trim(),
          appId: parsed.appId?.trim(),
          storageBucket: parsed.storageBucket?.trim(),
          messagingSenderId: parsed.messagingSenderId?.trim(),
        };
      } catch {
        setConfigError('Could not parse Firebase config snippet. Please enter the fields below.');
        return;
      }
    }

    if (!nextConfig.apiKey || !nextConfig.authDomain || !nextConfig.projectId) {
      setConfigError('apiKey, authDomain, and projectId are required.');
      return;
    }

    await onSaveFirebaseConfig(nextConfig);
    setShowConfigForm(false);
  };

  const isConfigured = Boolean(firebaseConfig || hasEnvConfig);

  return (
    <div className="account-stage">
      <div className="account-container">
        <h1 className="account-title">Account &amp; Log Storage</h1>
        <p className="account-subtitle">
          Pomodoro logs are always saved locally first (0đ, offline-safe). Connect Google Sign-In via
          Firebase Spark (free tier) to sync your logs across devices under your Gmail account.
        </p>

        <div className="account-card">
          <div className="account-card-header">
            <div>
              <h2>Google Account (Gmail)</h2>
              <p className="account-muted">
                {user
                  ? `Signed in as ${user.email}`
                  : isConfigured
                  ? 'Ready to sign in with Google'
                  : 'Add your free Firebase project config to enable Google Sign-In'}
              </p>
            </div>
            {user && (
              <div className="account-user-pill">
                {user.photoURL && (
                  <img src={user.photoURL} alt="" className="account-avatar" referrerPolicy="no-referrer" />
                )}
                <span>{user.displayName || user.email}</span>
              </div>
            )}
          </div>

          {authError && <div className="account-alert error">{authError}</div>}
          {syncStatus && <div className="account-alert info">{syncStatus}</div>}

          <div className="account-actions">
            {!user ? (
              <button
                type="button"
                className="pomo-btn pomo-btn-primary"
                disabled={!isConfigured}
                onClick={onSignIn}
              >
                Sign in with Google
              </button>
            ) : (
              <>
                <button type="button" className="pomo-btn pomo-btn-primary" onClick={onSyncNow}>
                  Sync Logs Now
                </button>
                <button type="button" className="pomo-btn" onClick={onSignOut}>
                  Sign Out
                </button>
              </>
            )}

            {!hasEnvConfig && (
              <button
                type="button"
                className="pomo-btn"
                onClick={() => setShowConfigForm((v) => !v)}
              >
                {showConfigForm ? 'Hide Firebase Config' : 'Configure Firebase (Free)'}
              </button>
            )}
          </div>

          {showConfigForm && !hasEnvConfig && (
            <form className="firebase-form" onSubmit={handleParseAndSave}>
              <p className="firebase-help">
                Create a free project at <strong>console.firebase.google.com</strong> (Spark Plan, no credit card),
                enable <strong>Authentication → Google</strong> and <strong>Firestore Database</strong>, then paste your
                web app config here:
              </p>

              <label className="firebase-field">
                <span>Quick Paste `firebaseConfig` (optional)</span>
                <textarea
                  rows={4}
                  placeholder='{ "apiKey": "...", "authDomain": "...", "projectId": "...", "appId": "..." }'
                  value={rawJson}
                  onChange={(e) => setRawJson(e.target.value)}
                />
              </label>

              <div className="firebase-grid">
                <label className="firebase-field">
                  <span>apiKey</span>
                  <input
                    type="text"
                    value={apiKey}
                    onChange={(e) => setApiKey(e.target.value)}
                    placeholder="AIzaSy..."
                  />
                </label>
                <label className="firebase-field">
                  <span>authDomain</span>
                  <input
                    type="text"
                    value={authDomain}
                    onChange={(e) => setAuthDomain(e.target.value)}
                    placeholder="your-app.firebaseapp.com"
                  />
                </label>
                <label className="firebase-field">
                  <span>projectId</span>
                  <input
                    type="text"
                    value={projectId}
                    onChange={(e) => setProjectId(e.target.value)}
                    placeholder="your-app"
                  />
                </label>
                <label className="firebase-field">
                  <span>appId (optional)</span>
                  <input
                    type="text"
                    value={appId}
                    onChange={(e) => setAppId(e.target.value)}
                    placeholder="1:123456:web:..."
                  />
                </label>
              </div>

              {configError && <div className="account-alert error">{configError}</div>}

              <button type="submit" className="pomo-btn pomo-btn-primary">
                Save Firebase Config
              </button>
            </form>
          )}
        </div>

        <div className="account-card">
          <h2>Local Storage &amp; Backup</h2>
          <p className="account-muted">
            Active days recorded: <strong>{logsCount}</strong>
          </p>
          {dataPath && (
            <p className="account-path">
              Local file: <code>{dataPath}</code>
            </p>
          )}
          <div className="account-actions">
            <button type="button" className="pomo-btn" onClick={onExportLogs}>
              Export Logs (.json)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
