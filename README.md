# Carwyn Clock

A minimal fullscreen desktop flip clock for Windows built with Electron, React, and TypeScript. Includes a customizable Pomodoro timer, daily focus tracking with a GitHub-style contribution heatmap, and optional Google account sync via Firebase.

## Screenshots

### Fullscreen Flip Clock
![Flip Clock](ảnh/image.png)

### Pomodoro Timer & Auto-Hide Sidebar
![Pomodoro Timer](ảnh/1.png)

## Features

- **Mechanical Split-Flap Flip Clock**: Displays system local time (`HOUR`, `MIN`, `SEC`) and date (`YYYY.MM.DD` + weekday) with 3D split-flap flip transitions. Supports 24-hour / 12-hour format and fullscreen mode (`F11` or double-click).
- **Auto-Hide Sidebar**: Stays hidden off the left edge and slides out on hover to switch between Flip Clock, Pomodoro, Focus Log, and Account settings.
- **Customizable Pomodoro Timer**: Adjustable focus and break durations, quick presets, optional auto-start for next phases, and synthesized completion chime.
- **Focus Log & Heatmap**: Records focused seconds per local calendar day and renders a yearly GitHub-style contribution grid with five intensity levels and daily tooltips.
- **Offline-First Storage & Google Sync**: Saves all logs and preferences locally in `carwyn-clock-data.json` by default. Optionally connect a free Firebase Spark project to sign in with Google and sync logs to Firestore.

## Tech Stack

- Electron 33
- React 19 + TypeScript + Vite
- Firebase Auth & Firestore (optional cloud sync)

## Getting Started

### Prerequisites

- Node.js 20+
- npm

### Run Locally

```bash
npm install
npm run electron:start
```

For development with Vite hot reload:

```bash
npm run dev
```

### Build Windows Portable Executable

```bash
npm run dist
```

The packaged executable is generated under `release/`.

## Optional: Google Sign-In & Cloud Sync

The app works completely offline without any configuration. To enable Google Sign-In and Firestore sync:

1. Create a free project on Firebase Console (Spark plan).
2. Enable **Authentication** with the **Google** provider.
3. Create a **Firestore Database** and restrict access to authenticated owners:

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /pomodoro_users/{userId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
  }
}
```

4. Copy `.env.example` to `.env` and fill in your Firebase web config values, or paste your `firebaseConfig` directly in the **Google Sign-In** tab inside the app.
