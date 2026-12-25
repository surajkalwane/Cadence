# Cadence — Offline-First Habit Tracker

[**Live Demo**](https://cadence-habit-tracker-7584.ai.studio) · [Source code](https://github.com/surajkalwane/Cadence)

Cadence is a personal habit-tracking Progressive Web App for creating routines, recording completions, and reviewing consistency over time. Its current implementation stores habit data in the browser rather than a cloud account.

## Features

- Create, edit, and delete habits.
- Track daily habits and measurable targets with incremental progress.
- Configure schedules, colours, and time-of-day preferences.
- Review activity in a calendar and see streaks, completion rates, and progress insights.
- Choose light, dark, or system appearance and configure sound feedback.
- Export and import habit data as JSON backups.
- Installable PWA with offline support through the service worker.

## Sample data

On a fresh browser, the demo starts with six example habits and generated history so the calendar, streaks and insights are visible immediately. This is sample data, not a record of anyone's activity. Changes are stored locally in the browser.

## Tech stack

- React 19 and TypeScript
- Vite 8
- Tailwind CSS 4
- vite-plugin-pwa / Workbox
- Browser storage and Web Audio API

## Run locally

Requirements: Node.js compatible with the installed Vite version and npm.

```bash
git clone https://github.com/surajkalwane/Cadence.git
cd Cadence
npm install
npm run dev
```

Vite prints the local development URL in the terminal.

## Quality checks

```bash
npm run typecheck
npm test
npm run build
```

## Data and privacy notes

Habit data is stored locally in the browser. Clearing browser site data can remove locally stored information, so export a JSON backup before moving browsers or devices. The repository does not currently establish a cloud-sync account system or a server-side Gemini feature.

## Project status

This is an independently developed portfolio project. The public demo is hosted through Google AI Studio.
