# Your Manager (YM)

> One app. Every tool you actually open your laptop for.

Your Manager is a privacy-first productivity hub available natively on **Windows** and **Android**. It unifies the four things developers reach for every day — password management, GitHub activity, expense tracking, and browser tab awareness — behind a single authenticated identity. All your data stays on your device. No subscriptions. No cloud storage. No compromise.

---

## Table of contents

1. [Overview](#overview)
2. [Authentication](#authentication)
3. [Password Manager](#password-manager)
4. [GitHub Dashboard](#github-dashboard)
5. [Expense Tracker](#expense-tracker)
6. [Browser Tab Viewer](#browser-tab-viewer)
7. [Dashboard](#dashboard)
8. [UI/UX Structure](#uiux-structure)
9. [Navigation](#navigation)
10. [Design System](#design-system)
11. [Privacy and Security](#privacy-and-security)
12. [Platform Support](#platform-support)

---

## Overview

Your Manager was built around one idea: the tools developers use every day should not be scattered across five different apps. Passwords live in one app, GitHub notifications in another, expenses in a spreadsheet, and browser tabs are a mystery. YM pulls all of it into a single dark-themed, fast, native experience — with every byte of your data stored locally on your device.

---

## Authentication

### How it works

Sign in once using your **GitHub account** via Firebase Authentication. Your identity is used to personalise the app and to authorise GitHub API access — nothing else. No password data, expense records, or tab history is ever associated with your Firebase account or stored remotely.

### Sign-in screen

The login screen presents a single option:

- **Continue with GitHub** — opens the system browser, completes GitHub OAuth, returns to the app with a GitHub access token that powers the GitHub dashboard module

### What Firebase sees

Firebase Authentication receives your email address and OAuth identity token only. A minimal Firebase Cloud Function performs the GitHub code exchange so the app never ships with the GitHub client secret. Neither Firebase Authentication nor the function sees your passwords, expenses, tab data, or any other app content.

### Session handling

Your session persists across app restarts. You stay signed in until you explicitly sign out from the user menu. On desktop the OAuth callback is handled via a local redirect. On Android it uses a deep-link scheme registered to the app.

---

## Password Manager

### What it does

A fully local, AES-256 encrypted credential vault for storing website logins, app passwords, API keys, and any other sensitive credentials. Nothing in the vault ever leaves your device.

### How the encryption works

When you create the vault you set a **master password**. This password is never stored anywhere. Instead it is run through PBKDF2 key derivation (SHA-256, 200,000 iterations) with a randomly generated salt to produce a 256-bit encryption key. Only a verification hash of that key is stored — used to confirm your master password is correct at unlock time without exposing the key itself.

Every credential's password is encrypted individually using **AES-256-CBC** with a unique random IV. Even if someone extracted the local database file, they would have an encrypted blob with no key — useless without your master password.

### Unlock methods

- **Master password** — typed manually, derives the key, unlocks the vault for the session
- **Biometrics** — fingerprint, face ID, or Windows Hello PIN (all supported). After enabling biometrics with your master password, subsequent unlocks use the system biometric prompt. The session key is stored in a protected location on the device and retrieved only after successful biometric authentication

### Vault screen flow

1. **First launch** — prompted to create a master password (minimum 8 characters, confirmed twice)
2. **Returning** — unlock screen with master password field and biometric button
3. **Unlocked** — full credential list with search

### Credential list

- Search bar filters instantly across site names and emails
- Each entry shows the site name, email, and a copy-password button
- Tap copy → password is decrypted in memory and placed on clipboard
- Swipe or tap delete to remove an entry
- Vault auto-locks when the app is backgrounded (configurable)

### Add credential

Bottom sheet slides up with fields for:
- Website / App name
- Email or username
- Password (with show/hide toggle)
- Notes (optional — good for 2FA backup codes)

---

## GitHub Dashboard

### What it does

Connects to your GitHub account using the OAuth token obtained at sign-in and displays your development activity without opening a browser.

### How it works

After signing in with GitHub, the app holds a GitHub OAuth access token scoped to `read:user` and `repo`. A minimal backend function is used only for the OAuth code exchange; after that, all GitHub data is fetched live from the **GitHub REST API v3** with no extra caching beyond the session.

### Pull requests tab

- Lists all open pull requests **you authored** across every repository
- Each PR card shows the title, repository name, and label chips
- A green dot indicates the PR is open
- Sorted by last updated — most recently active at the top

### Repositories tab

- Lists all your repositories sorted by last push date
- Tap any repository to expand it and load the last 5 commits
- Each commit shows the message (first line) and author name
- Collapsing a repository hides the commits

### Data source

All data comes directly from GitHub's API using your personal OAuth token. The app makes authenticated requests so your private repositories and private PRs are included.

---

## Expense Tracker

### What it does

A personal finance ledger for tracking income and expenses by category, with monthly navigation and a visual breakdown chart. All data is stored locally in an encrypted SQLite database on your device.

### Adding a transaction

Tap the + button to open the add sheet:

- **Type toggle** — Expense or Income (colour coded red / green)
- **Amount** — numeric input
- **Currency** — dropdown: INR, USD, EUR, GBP, JPY (extensible)
- **Description** — free text
- **Category** — pill selector: Food, Transport, Entertainment, Housing, Health, Shopping, Education, Other
- **Date** — date picker, defaults to today

### Monthly view

- Header shows the current month with left/right arrows to navigate backward and forward
- **Total spent card** — large number showing total expenses for the selected month
- **Pie chart** — visual breakdown of spending by category with percentage labels
- **Transaction list** — every transaction for the month, newest first, with amount coloured red (expense) or green (income)

### Categories and colours

Each category has a consistent colour used in both the pie chart and transaction tiles:

| Category | Colour |
|---|---|
| Food | Coral red |
| Transport | Teal |
| Entertainment | Amber |
| Housing | Purple |
| Health | Green |
| Shopping | Pink |
| Education | Violet |
| Other | Gray |

### Data storage

Transactions are stored locally in a SQLite database on the device. No expense data is ever synced or transmitted anywhere.

---

## Browser Tab Viewer

### What it does

Shows every open tab from Chrome or Arc on your desktop, synced in real time to the app via a lightweight local bridge. On mobile it shows the last synced state from the desktop.

### How it works — the bridge

The desktop app runs a **local WebSocket server** on `localhost:9742`. A companion **Chrome extension** (Manifest V3) connects to this server and pushes tab data whenever anything changes — a tab opens, closes, navigates, or becomes active.

The extension never communicates with any external server. All tab data travels exclusively over `localhost` between the browser and the desktop app on the same machine.

### What triggers a sync

- A new tab is opened
- A tab is closed
- A tab finishes loading a new URL
- The active tab changes
- A browser window gains or loses focus

### Tab list screen

- **Connection badge** (desktop only) — green dot "Extension connected" or grey "Waiting for extension"
- **Active tab card** — highlighted at the top showing the currently focused tab's title and URL
- **Full tab list** — all open tabs with favicon initial, title, URL, and an "Active" badge on the current tab
- **Setup hint** — if the extension isn't connected, step-by-step instructions appear inline

### Mobile behaviour

The mobile app shows the last state synced from the desktop. A blue info banner explains that live sync runs on desktop. This lets you quickly check what was open on your desktop from your phone.

### Arc browser support

Arc is built on Chromium and supports Chrome extensions natively. The same extension works identically in Arc — no separate version needed.

---

## Dashboard

### What it does

A home screen that surfaces the most important signal from each module the moment you open the app — without navigating anywhere.

### Cards on the dashboard

| Card | Source |
|---|---|
| Open PRs | Live count from GitHub API |
| This month | Total expenses for the current month from local DB |
| Last active tab | Most recently active tab URL from last sync |
| Latest commit | Most recent commit message from your most recently pushed repo |
| Vault status | Locked / Unlocked indicator |

### Greeting

The dashboard greets you by name ("Good morning, Raunak") using the display name from your GitHub account, with the greeting adjusting based on time of day.

### Pull to refresh

Pull down anywhere on the dashboard to refresh all cards simultaneously.

---

## UI/UX Structure

### Information architecture

```
App
├── Auth screen              (unauthenticated state)
└── Main shell               (authenticated state)
    ├── Dashboard            (home — summary of all modules)
    ├── Passwords            (vault unlock → credential list)
    ├── GitHub               (PRs tab | Repositories tab)
    ├── Expenses             (monthly view with chart)
    └── Tabs                 (browser tab list)
```

### Screen flows

**Password vault flow:**
```
Passwords tab
├── [No vault created] → Create vault screen → Set master password → Vault opens
├── [Vault exists, locked] → Unlock screen
│   ├── Enter master password → Vault opens
│   └── Tap biometric button → System prompt → Vault opens
└── [Vault unlocked] → Credential list → Search / Copy / Delete / Add
```

**Expense flow:**
```
Expenses tab → Monthly view
├── ← → Navigate months
├── Pie chart → Visual category breakdown
├── Transaction list → Scrollable
└── + FAB → Add sheet → Type / Amount / Currency / Category / Date → Save
```

**GitHub flow:**
```
GitHub tab
├── Pull requests tab → PR cards (title, repo, labels)
└── Repositories tab → Repo list → Tap to expand → Last 5 commits
```

**Tab viewer flow (desktop):**
```
Tabs tab
├── [Extension connected] → Active tab card + full tab list
├── [Extension not connected] → Setup instructions inline
└── Connection badge → Live status indicator
```

---

## Navigation

Navigation adapts automatically based on the device:

### Desktop (Windows)

A **left sidebar rail** (220px wide) with:
- YM logo and app name at the top
- Five navigation items with coloured icons — each module has its own accent colour
- Active item has a coloured background highlight
- User avatar, email, and sign-out button pinned to the bottom

### Mobile (Android)

A **bottom navigation bar** with:
- Five tabs: Home, Vault, GitHub, Spend, Tabs
- Active tab icon has a coloured pill background
- Label text appears below each icon
- Safe area aware — respects the Android gesture navigation bar

### Accent colours per module

| Module | Colour |
|---|---|
| Dashboard | Purple `#6C63FF` |
| Passwords | Coral red `#FF6B6B` |
| GitHub | Teal `#4ECDC4` |
| Expenses | Amber `#FFB347` |
| Tabs | Purple `#6C63FF` |

---

## Design System

### Theme

Your Manager uses a **dark-first design system** built around a deep charcoal background with a vibrant purple primary accent. The palette is intentionally low-contrast in neutral areas and high-contrast at action points.

### Colour palette

| Token | Hex | Used for |
|---|---|---|
| Background | `#0F0F13` | App background |
| Surface | `#18181F` | Cards, sidebar |
| Surface elevated | `#22222C` | Elevated cards, list items |
| Border | `#2C2C38` | Dividers, card borders |
| Primary | `#6C63FF` | Buttons, active states, primary accent |
| Text primary | `#F2F2F5` | Headings, primary content |
| Text secondary | `#9090A8` | Labels, subtitles, hints |
| Text tertiary | `#55556A` | Placeholder text, disabled states |
| Success / Teal | `#4ECDC4` | GitHub accent, income, success states |
| Warning / Amber | `#FFB347` | Expense accent, warning states |
| Danger / Coral | `#FF6B6B` | Password accent, delete, error states |

### Typography

Two weights only — 400 regular and 500 medium. No heavy weights. Type scale:

| Role | Size | Weight |
|---|---|---|
| Display | 32px | 700 |
| Headline large | 22px | 600 |
| Headline medium | 18px | 600 |
| Body large | 15px | 400 |
| Body medium | 14px | 400 |
| Label | 12px | 500 |

### Component style

- **Cards** — `#22222C` background, `0.5px` border, `12px` corner radius, no shadows
- **Inputs** — `#18181F` fill, border highlights to purple on focus
- **Buttons** — primary in `#6C63FF`, outlined in surface with border
- **Bottom sheets** — slide up from bottom, `#18181F` background, `16px` top radius
- **Floating action buttons** — module accent colour, white icon

### Motion

- Navigation transitions: 150ms
- Sheet animations: system default
- Active state highlights: 150ms animated container

---

## Privacy and Security

### Data residency

| Data type | Where it lives |
|---|---|
| Passwords (encrypted) | Local device SQLite database |
| Expenses | Local device SQLite database |
| Browser tabs | Local device SQLite database (last synced state) |
| Auth identity | Firebase Authentication (email + OAuth token only) |
| GitHub data | Fetched live from GitHub API, never persisted |

### What never leaves your device

- Password vault contents
- Encryption keys
- Master password (never stored anywhere)
- Expense records
- Tab history

### Encryption at rest

The password vault is encrypted with AES-256-CBC. The encryption key is derived from your master password using PBKDF2 with 200,000 SHA-256 iterations and a random 16-byte salt. The key exists in memory only during an active unlocked session and is zeroed out on lock.

### Tab data privacy

The Chrome extension communicates exclusively over `localhost`. No tab URL, title, or metadata is transmitted to any external server at any point.

### Firebase scope

Firebase is used only for authentication. It receives your OAuth identity (email, display name, avatar) and issues a session token. It has no visibility into any other data the app handles.

---

## Platform Support

| Platform | Availability | Navigation style |
|---|---|---|
| Windows | ✅ Native desktop app | Left sidebar rail |
| Android | ✅ Native mobile app | Bottom navigation bar |
| iOS | Planned | — |
| macOS | Planned | — |
| Web | Not planned | — |

The Windows and Android apps share approximately 85% of their codebase. Platform-specific behaviour is limited to navigation layout, biometric authentication method, WebSocket server (desktop only), and deep-link handling.
