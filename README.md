# Your Manager

One app for everything.

## Overview

Your Manager is a privacy-first productivity hub available natively on Windows and Android. It unifies the four things developers reach for every day — password management, GitHub activity, expense tracking, and browser tab awareness — behind a single authenticated identity. All your data stays on your device. No subscriptions. No cloud storage. No compromise.

## What It Does

### Password Manager

A fully local, AES-256 encrypted credential vault for storing website logins, app passwords, API keys, and any other sensitive credentials. Your master password is never stored anywhere. Instead it is run through PBKDF2 key derivation with 200,000 iterations to produce a 256-bit encryption key. Every credential is encrypted individually using AES-256-CBC with a unique random IV.

Unlock methods include master password entry or biometrics (fingerprint, face ID, or Windows Hello). The vault auto-locks when the app is backgrounded to ensure your credentials remain protected.

### GitHub Dashboard

Connects to your GitHub account and displays your development activity without opening a browser. View all open pull requests you authored across every repository, browse your repositories sorted by last push date, and see the last 5 commits for any repository. All data comes directly from GitHub's API using your personal OAuth token, including private repositories and private PRs.

### Expense Tracker

A personal finance ledger for tracking income and expenses by category with monthly navigation and visual breakdown charts. Add transactions with type, amount, currency, description, category, and date. View total spending for any month with a pie chart showing category breakdown. All transaction data is stored locally in an encrypted SQLite database on your device.

Supported currencies include INR, USD, EUR, GBP, and JPY. Categories include Food, Transport, Entertainment, Housing, Health, Shopping, Education, and Other, each with a consistent color scheme.

### Browser Tab Viewer

Shows every open tab from Chrome or Arc on your desktop, synced in real time via a lightweight local bridge. The desktop app runs a local WebSocket server on localhost. A companion Chrome extension connects to this server and pushes tab data whenever anything changes — a tab opens, closes, navigates, or becomes active.

The extension never communicates with any external server. All tab data travels exclusively over localhost between the browser and the desktop app. On mobile, the app shows the last synced state from the desktop.

### Dashboard

A home screen that surfaces the most important signal from each module the moment you open the app. View your open PR count from GitHub, total expenses for the current month, your last active tab URL, your latest commit message, and vault lock status — all without navigating anywhere. Pull down to refresh all cards simultaneously.

## Tech Stack

### Frontend

- React Native
- Expo SDK with Expo Router for navigation
- NativeWind for styling with Tailwind CSS
- React Native Reanimated for animations
- React Native Gesture Handler for touch interactions
- React Native Gifted Charts for expense visualizations
- React Native SVG for graphics

### Authentication

- Firebase Authentication with GitHub OAuth
- Expo Auth Session for OAuth flows
- Expo Web Browser for OAuth redirects

### Data & Storage

- Expo SQLite for local database
- Drizzle ORM for database management
- Expo Secure Store for sensitive data storage
- Expo Crypto for encryption operations

### Security

- Expo Local Authentication for biometric unlock
- AES-256-CBC encryption with PBKDF2 key derivation
- Expo Clipboard for secure credential copying

### Backend & APIs

- Supabase for backend services
- GitHub REST API v3 for GitHub data
- Firebase Cloud Functions for OAuth code exchange

### Platform Support

Windows and Android native apps sharing approximately 85% of their codebase. Platform-specific behavior is limited to navigation layout, biometric authentication method, WebSocket server on desktop, and deep-link handling.

## Privacy and Security

All sensitive data remains on your device. Password vault contents, encryption keys, master password, expense records, and tab history never leave your device. Firebase Authentication receives only your email and OAuth token. GitHub data is fetched live from the API and never persisted locally beyond the session.

The password vault uses AES-256-CBC encryption with keys derived from your master password using PBKDF2 with 200,000 SHA-256 iterations and a random 16-byte salt. The encryption key exists in memory only during an active unlocked session.

Browser tab data travels exclusively over localhost. The Chrome extension communicates only with the local WebSocket server on the same machine. No tab URL, title, or metadata is transmitted to any external server.
