# Weekly Work App

A mobile-first work logging app built with Vite and Capacitor. Log daily tasks, generate weekly reports, and get AI-powered summaries using DeepSeek.

## Features

- Log work entries by category with voice input support
- Generate weekly reports (plain text or AI-written via DeepSeek)
- Local notifications to remind you to log at end of day
- Firebase cloud sync for backup and cross-device access
- Works as a PWA and as a native Android/iOS app via Capacitor

## Tech Stack

- **Frontend:** Vanilla JS, HTML/CSS (PWA-ready)
- **Build:** Vite
- **Mobile:** Capacitor (Android & iOS)
- **AI:** DeepSeek API (user-supplied key)
- **Backend/Sync:** Firebase Realtime Database

## Getting Started

### Prerequisites

- Node.js 18+
- Android Studio (for Android builds)
- Xcode (for iOS builds)

### Install dependencies

```bash
npm install
```

### Run in browser

```bash
npm run dev
```

### Build and sync to Android

```bash
npm run sync
npm run open
```

## Configuration

In the app's **Settings** tab:

- Enter your **DeepSeek API key** to enable AI report generation
- Set your **notification time** for daily reminders
- Configure **Firebase cloud sync** with your database URL and sync key

## Project Structure

```
src/               # Main app source (HTML, JS)
www/               # Built output (Capacitor web dir)
android/           # Android native project
ios/               # iOS native project
weekly_work_report_app_v2.html  # Standalone single-file version
```

## Security Note

Never hardcode API keys in source files. Enter your DeepSeek key through the app's Settings UI — it is stored only in your device's local storage.
