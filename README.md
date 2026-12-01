# Meridian Sport — Global Sports Intelligence Platform

Meridian Sport is a modular, full-stack sports intelligence platform combining multi-sport scoreboards, dedicated match centers, dynamic competition standings, player/team profiles, interactive analytics, global search, and optional Firebase personalization.

## Key Features

### Works Immediately (Zero Credentials Required)
- **Global Sports Overview (`/`)**: Adaptive dashboard displaying active fixtures, featured analysis, watchlist preview, standings snapshot, and editorial coverage.
- **Multi-Sport Scores Center (`/scores`)**: Sport-specific scoreboards for **Football**, **Basketball**, **Tennis**, **Cricket**, **Rugby**, and **American Football** with date navigation, status filters, competition filtering, and team search.
- **Dedicated Match Center (`/matches/:id`)**: Chronological match timelines, commentary, comparative statistics bars, SVG tactical pitch lineups (when supplied), head-to-head records, and standings context.
- **Fixtures & Results (`/fixtures`)**: International timezone conversion (`Intl.DateTimeFormat`) preserving original UTC source timestamps.
- **Standings & Tournament Draws (`/standings`, `/competitions`)**: Sortable league tables, form guides, qualification markers, and knockout tournament draws.
- **Team & Player Profiles (`/teams/:id`, `/players/:id`)**: Squad rosters, season-by-season Recharts performance trends, and player-to-player statistical comparisons.
- **Analytics Lab (`/analytics`)**: Lazy-loaded Recharts visualizations (line, bar, area, and multi-metric radar charts) paired with accessible data tables and explicit methodological caveats.
- **Global Search (`⌘K`)**: Debounced search with request cancellation, recent searches, and keyboard navigation.
- **Guest Watchlist & Settings (`/favorites`, `/settings`)**: Local persistence for followed teams, players, competitions, saved matches, dark/light theme, timezone, and explicit opt-in browser notifications.

### Activated When External Credentials Are Configured
- **Live Sports Providers (`SPORTS_DATA_MODE=live`)**: Server-side adapters for `football-data.org` (`FOOTBALL_DATA_API_KEY`), `API-Sports` (`API_SPORTS_KEY`), and `TheSportsDB` (`THESPORTSDB_API_KEY`).
- **Firebase Authentication & Firestore Sync (`VITE_FIREBASE_*`)**: Optional sign-in, registration, password reset, email verification, and cloud synchronization of user preferences and watchlists protected by owner-only Firestore Security Rules (`firebase/firestore.rules`).

---

## Architecture

```
src/
  App.tsx                     # Router, TanStack Query client, ErrorBoundary
  types/sports.ts             # Shared strict TypeScript domain model
  services/
    api/sportsApiClient.ts    # Client interface to /api/* (never holds API keys)
    auth/authService.ts       # AuthProvider abstraction (Firebase + Guest)
    database/userRepository.ts# Firestore repository (8 collections)
    notifications/            # Explicit opt-in browser notification helpers
    realtime/                 # Visibility-aware polling & stale detection
  stores/usePreferencesStore.ts
  features/                   # Route-split feature modules
api/
  shared/
    handler.ts                # Framework-agnostic API dispatcher
    sportsService.ts          # Demo vs Live provider orchestrator
    schemas.ts                # Zod parameter validation
    cache.ts                  # TTL cache, deduplication, rate limiter
    providers/                # Demo, football-data.org, API-Sports, TheSportsDB
  [...route].ts               # Vercel Serverless entry point
netlify/
  functions/api.ts            # Netlify Function entry point
firebase/
  firestore.rules             # Owner-only Firestore rules
  firestore.indexes.json
server.ts                     # Express server + Vite middleware (port 3000)
```

---

## Local Development

```bash
npm install
npm run dev
```

The Express + Vite dev server starts on `http://localhost:3000`.

### Scripts
- `npm run dev` — Run full-stack development server (`tsx server.ts`)
- `npm run build` — Build production frontend bundle (`vite build`)
- `npm run start` — Start production Express server (`node server.ts`)
- `npm run lint` — Run TypeScript type check (`tsc --noEmit`)
- `npm run test` — Run unit and integration test suite (`vitest run`)

---

## Demo vs. Live Mode

Meridian Sport strictly separates demonstration data from live external feeds:

- **`SPORTS_DATA_MODE=demo`** (default): Serves the coherent built-in multi-sport sample dataset. Every screen displays an unmistakable `DEMO DATA` banner, and active sample matches are labelled `IN PROGRESS (DEMO)` rather than pretending to be live.
- **`SPORTS_DATA_MODE=live`**: Routes requests through configured server-side adapters (`FOOTBALL_DATA_API_KEY`, `API_SPORTS_KEY`, or `THESPORTSDB_API_KEY`). If `live` is selected without valid server keys or an upstream provider fails, Meridian Sport serves a clearly labelled `DEMO FALLBACK` notice explaining why live data is unavailable.

All private sports API keys remain strictly server-side (`process.env`) and are never exposed to the browser.

---

## Optional Firebase Setup

1. Create a Firebase project and enable **Email/Password Authentication** and **Cloud Firestore**.
2. Populate the `VITE_FIREBASE_*` keys in your environment (`.env` locally or hosting dashboard).
3. Deploy the security rules from `firebase/firestore.rules`:
   ```bash
   firebase deploy --only firestore:rules,firestore:indexes
   ```

Collections modeled in Firestore:
- `users/{uid}`
- `userPreferences/{uid}`
- `favorites/{uid}`
- `followedTeams/{docId}`
- `followedPlayers/{docId}`
- `savedMatches/{docId}`
- `notificationPreferences/{uid}`
- `userNotifications/{docId}`

---

## Deployment

### Vercel
`vercel.json` is pre-configured with `/api/(.*)` rewrites to `api/[...route].ts`, SPA fallback to `/index.html`, immutable asset caching, and HTTP security headers.

1. Import the repository in Vercel.
2. Add environment variables (`SPORTS_DATA_MODE`, optional provider keys, optional `VITE_FIREBASE_*`).
3. Deploy with build command `npm run build` and output directory `dist`.

### Netlify
`netlify.toml` is pre-configured with `/api/*` redirects to `/.netlify/functions/api`, SPA fallback, asset caching, and HTTP security headers.

1. Connect the repository in Netlify.
2. Configure environment variables in Site Settings.
3. Deploy using build command `npm run build` and publish directory `dist`.
