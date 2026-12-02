import React, { useState } from 'react';
import { AppView, GoogleUserProfile } from '../types';

interface AutoHideSidebarProps {
  activeView: AppView;
  onSelectView: (view: AppView) => void;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  use24Hour: boolean;
  onToggle24Hour: () => void;
  pomodoroRunning: boolean;
  user: GoogleUserProfile | null;
}

/** Monochrome black-and-white tomato SVG logo for Pomodoro */
const MonochromeTomatoIcon: React.FC = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    {/* Calyx / stem */}
    <path
      d="M12 3.2C12 3.2 12.2 5.4 12 6.2M12 6.2C10.4 4.8 8.3 5 7.4 6.2C9 6.5 10.6 6.8 12 6.2ZM12 6.2C13.6 4.8 15.7 5 16.6 6.2C15 6.5 13.4 6.8 12 6.2Z"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    {/* Tomato body */}
    <path
      d="M12 6.4C7.4 6.4 4.2 9.4 4.2 13.8C4.2 18.1 7.3 20.8 12 20.8C16.7 20.8 19.8 18.1 19.8 13.8C19.8 9.4 16.6 6.4 12 6.4Z"
      stroke="currentColor"
      strokeWidth="1.8"
      fill="none"
    />
    {/* Subtle highlight arc */}
    <path
      d="M7.6 11.4C7.2 12.6 7.2 14.1 7.7 15.3"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
    />
  </svg>
);

export const AutoHideSidebar: React.FC<AutoHideSidebarProps> = ({
  activeView,
  onSelectView,
  isFullscreen,
  onToggleFullscreen,
  use24Hour,
  onToggle24Hour,
  pomodoroRunning,
  user,
}) => {
  const [hovered, setHovered] = useState(false);

  return (
    <aside
      className={`sidebar-hover-zone ${hovered ? 'is-open' : ''}`}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      {/* Subtle edge indicator */}
      <div className="sidebar-edge-pill" aria-hidden="true" />

      <nav className="sidebar-drawer" aria-label="Main navigation">
        <div className="sidebar-brand">
          <svg width="22" height="22" viewBox="0 0 32 32" fill="none" aria-hidden="true">
            <rect x="2" y="2" width="28" height="28" rx="7" fill="#141414" stroke="#363636" strokeWidth="1.5" />
            <circle cx="16" cy="16" r="8" stroke="#E5E5E5" strokeWidth="2" />
            <path d="M16 11V16H20" stroke="#F5F5F5" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            <line x1="2" y1="16" x2="30" y2="16" stroke="#080808" strokeWidth="1.4" />
          </svg>
          <span className="sidebar-brand-text">CARWYN</span>
        </div>

        <div className="sidebar-section">
          <button
            type="button"
            className={`sidebar-item ${activeView === 'clock' ? 'active' : ''}`}
            onClick={() => onSelectView('clock')}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="9" />
              <polyline points="12 7 12 12 15.5 14" />
            </svg>
            <span>Flip Clock</span>
          </button>

          <button
            type="button"
            className={`sidebar-item ${activeView === 'pomodoro' ? 'active' : ''}`}
            onClick={() => onSelectView('pomodoro')}
          >
            <MonochromeTomatoIcon />
            <span>Pomodoro</span>
            {pomodoroRunning && <span className="sidebar-live-dot" title="Timer running" />}
          </button>

          <button
            type="button"
            className={`sidebar-item ${activeView === 'heatmap' ? 'active' : ''}`}
            onClick={() => onSelectView('heatmap')}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="3" width="5" height="5" rx="1" />
              <rect x="10" y="3" width="5" height="5" rx="1" />
              <rect x="17" y="3" width="4" height="5" rx="1" />
              <rect x="3" y="10" width="5" height="5" rx="1" />
              <rect x="10" y="10" width="5" height="5" rx="1" />
              <rect x="17" y="10" width="4" height="5" rx="1" />
              <rect x="3" y="17" width="5" height="4" rx="1" />
              <rect x="10" y="17" width="5" height="4" rx="1" />
              <rect x="17" y="17" width="4" height="4" rx="1" />
            </svg>
            <span>Focus Log</span>
          </button>

          <button
            type="button"
            className={`sidebar-item ${activeView === 'account' ? 'active' : ''}`}
            onClick={() => onSelectView('account')}
          >
            {user?.photoURL ? (
              <img src={user.photoURL} alt="" className="sidebar-avatar" referrerPolicy="no-referrer" />
            ) : (
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                <circle cx="12" cy="7" r="4" />
              </svg>
            )}
            <span>{user ? user.displayName || user.email || 'Account' : 'Google Sign-In'}</span>
          </button>
        </div>

        <div className="sidebar-footer">
          <button type="button" className="sidebar-item" onClick={onToggle24Hour}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="5" width="18" height="14" rx="2" />
              <path d="M7 12h4M13 10v4M17 10v4" />
            </svg>
            <span>{use24Hour ? '24-Hour Mode' : '12-Hour Mode'}</span>
          </button>

          <button type="button" className="sidebar-item" onClick={onToggleFullscreen}>
            {isFullscreen ? (
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M8 3v3a2 2 0 0 1-2 2H3m18 0h-3a2 2 0 0 1-2-2V3m0 18v-3a2 2 0 0 1 2-2h3M3 16h3a2 2 0 0 1 2 2v3" />
              </svg>
            ) : (
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7" />
              </svg>
            )}
            <span>{isFullscreen ? 'Exit Fullscreen' : 'Fullscreen (F11)'}</span>
          </button>
        </div>
      </nav>
    </aside>
  );
};
