# The Great Christmas Game Show: project notes for Claude

A Next.js (App Router) party app: host console, TV display and phone join flow for a six-game family Christmas championship.

## Commands
- `npm run dev`: local dev server. Without Supabase env vars it runs in offline mode (localStorage, synced across tabs).
- `npm test`: scoring and team-allocation unit tests (`tests/*.test.ts`, run with tsx). Keep these green.
- `npm run typecheck` and `npm run build`: run both before committing.

## Architecture
- `src/lib/games.ts`: the six game definitions (title, kit, steps, scoring, multiplier, safety). Edit games here.
- `src/lib/logic.ts`: pure logic: running order (`STEPS`), Fisher–Yates teams, scoring, standings, formatting, demo data. No React in here.
- `src/lib/types.ts`: shared types. `GameState` is the single authoritative championship state, stored as JSON in `rooms.state`.
- `src/lib/backend.ts`: `Backend` interface with `SupabaseBackend` (anonymous auth, realtime) and `LocalBackend` (offline mode).
- `src/lib/useRoom.ts`: subscribes to a room; `update(fn)` applies state changes optimistically (host only).
- `src/components/scenes.tsx`: all 16:9 TV scenes, designed at 1920 by 1080 inside `Stage16x9`.
- `src/components/host-controls.tsx`: host control panels per stage.
- `src/app/host/[code]`, `src/app/display/[code]`, `src/app/join/[code]`: the three experiences.
- `supabase/schema.sql`: tables, RLS and realtime. It's idempotent, so re-run it after changes.

## Rules
- Scoring: base = teams minus place plus one; tied teams average the positions they occupy; multiply by the game multiplier (the finale is ×2) and by ×2 for a Joker (not in the finale); invalid = 0; add host adjustments. Totals are always derived from confirmed `results`, never stored, so confirming twice can't double count.
- Times are stored in milliseconds. Holiday Holler accepts whole numbers from 0 to 10.
- Teams need at least 2 players (`maxTeamsFor`). Phones only show teams once `teamsLocked` is true.
- Only the host (`rooms.host_id = auth.uid()`) may update state. Never use the service-role key in the browser, and never commit `.env*`.
- Visual identity: forest green, cranberry, cream and gold tokens in `globals.css`; Playfair Display for titles, Manrope for UI. Reference images are in `references/`. Keep British English, playful copy, no em dashes.
- If you add a field to `GameState`, give it a default in `initialState()` so `normaliseState()` upgrades saved rooms.
