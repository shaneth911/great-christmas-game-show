# The Great Christmas Game Show

**Six games. One winner.** A digital game-show host for a family Christmas: QR code registration, random teams, instructions, a stopwatch, scoring, leaderboards and a confetti-filled winner reveal.

## How it works

| Route | Who | What |
| --- | --- | --- |
| `/` or `/host` | Host | Welcome screen. **Let the games begin!** creates a championship, **Resume Championship** reopens your last one. |
| `/host/CODE` | Host (laptop or tablet) | Live preview of the TV plus all controls. Arrow keys move back and forward. Full screen button for a combined host and TV setup. |
| `/display/CODE` | TV | Full-screen 16:9 presentation that follows the host automatically. No controls. |
| `/join/CODE` | Contestants' phones | Scan the QR code, enter a name, see your team, teammates, current game and leaderboard. No accounts or apps. |

### The running order
Welcome → Meet the Contestants (QR lobby) → The Great Christmas Shuffle (2 to 6 teams, at least 2 players each, unbiased Fisher–Yates, rename and move people) → **Lock in teams** (phones now show each player their team) → animated team reveal. Then for each of the six games: championship overview → round intro → instructions and kit → stopwatch with a 3, 2, 1, GO countdown → record results → "The results are in!" → the Christmas standings. Before the last game there's a **Double points. Double the drama.** finale announcement. It ends with the final standings, then **And your Christmas champions are…**: trophy, confetti, team members, a podium, **View final results** and **Play again**.

### Scoring
* Base points = number of teams − finishing place + 1. So with 4 teams, places score 4, 3, 2 and 1.
* Tied teams share the average of the places they occupy. Two teams tied for first in a 4-team show get 3.5 each.
* The base points are then multiplied: the **Grand Finale** (Holiday Holler) is ×2, and a **Joker** is ×2 for one non-final round per team (from our planning chat).
* Invalid or unfinished results score 0. The host can also add or remove points per team per round.
* Results can be entered as times (lowest wins), scores (Holler: whole numbers from 0 to 10, highest wins) or a **manual ranking**.
* Totals are always recalculated from the saved round results, so editing an old round updates everything and confirming twice never doubles points.
* Joint champions are shown if teams tie for first, unless the host picks a winner after a tie-breaker.

Games, kit lists, safety notes and multipliers live in `src/lib/games.ts`, and the scoring in `src/lib/logic.ts`.

### Safety
Christmas Fanatic and Holiday Holler use tealights. The app shows a safety notice and suggests LED tealights you switch off, or paper targets on cups, as flame-free alternatives.

## Setup (about 15 minutes)

### 1. Supabase
1. Create a project at [supabase.com](https://supabase.com) (the free tier is plenty).
2. Go to **SQL Editor**, paste in the whole of [`supabase/schema.sql`](supabase/schema.sql) and click **Run**. This creates the tables, the security rules and realtime.
3. Go to **Authentication → Sign In / Providers** and turn on **Allow anonymous sign-ins**. Save.
4. Go to **Project Settings → API** and copy the **Project URL** and the **anon public** key.

### 2. Vercel
1. In [vercel.com](https://vercel.com), click **Add New → Project** and import `great-christmas-game-show`. The framework is detected as Next.js.
2. Add these environment variables:
   * `NEXT_PUBLIC_SUPABASE_URL`: your Project URL
   * `NEXT_PUBLIC_SUPABASE_ANON_KEY`: your anon public key
   * `NEXT_PUBLIC_SITE_URL`: optional. Your deployed address, like `https://great-christmas-game-show.vercel.app`, so QR codes always point at production. If it's left out, the QR code uses whatever address the host page is open on.
   * `NEXT_PUBLIC_SHOW_YEAR`: optional, defaults to `2026`.
3. Click **Deploy**. If you add or change variables later, redeploy, as they're baked in at build time.

### 3. On the night
1. Open the deployed site on your laptop and press **Let the games begin!**
2. Press **Open TV display** and put that tab on the TV (cast it or use HDMI), then go full screen. Or keep one screen and use the full screen button on the preview.
3. Contestants scan the QR code. Add anyone without a phone with **Add**.
4. Press **Next** through the show. If you get something wrong, press **Back**. Results stay editable.

Hosting is tied to the browser that created the championship, so host from the same device throughout. If the laptop is closed or refreshed, **Resume Championship** brings it back exactly where it was.

## Demo championship
On the welcome screen, **Try a demo championship** creates a separate demo room with 12 fictional contestants in 4 teams of 3, with example results already filled in for every round. Click Next through the whole show to rehearse without anyone's phone. The demo is marked on screen and kept apart from real championships.

## Offline mode
Without the Supabase environment variables, the app runs in **offline mode**. Everything is stored in the browser and synced between tabs on that one device, so the host and TV can be two tabs, but phones can't join. It's a fallback if Supabase setup gets stuck on the day.

## Testing
* **Automated** (`npm test`): team balance and every-player-once checks for 4 to 30 players, shuffle uniformity, the 4- and 3-team points tables, averaged ties, the double points finale, invalid results, manual ranking, Jokers, recalculation after edits, no double counting, and a full six-round championship.
* **Browser test** (run by Claude in headless Chrome, offline mode): every stage on the host, TV and phone views. It covered rejecting an empty name, flagging a duplicate, keeping a phone's identity after a refresh, hiding teams until they're locked in, the stopwatch (start, stop, resume, save), manual ranking with a tie and an invalid result, rejecting a Holler score of 11, the secret finale, the winner reveal, final results, Play Again and the demo championship.
* **Needs you, on real devices after deploying:** scan the QR code with two or three phones, confirm they appear live in the lobby and see their teams, refresh a phone mid-game, and check the TV display follows the host.

## Local development
```bash
npm install
cp .env.example .env.local   # fill in, or leave blank for demo mode
npm run dev
```

## Stack
Next.js (App Router), React, TypeScript, Tailwind CSS, Motion, Lucide, Supabase (Postgres, anonymous auth, realtime), qrcode.react and canvas-confetti. The design references are in `references/`.
