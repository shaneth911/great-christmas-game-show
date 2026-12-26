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
Welcome → Meet the Contestants (QR lobby) → The Great Christmas Shuffle (pick 2 to 6 teams, Fisher–Yates shuffle, tweak) → team reveal → then for each of the 6 games: overview → round intro → instructions → stopwatch → record results → round results → leaderboard. The final round is the double points Grand Finale, then final standings and the champions reveal.

### Scoring
* 5 points for 1st, 3 for 2nd, 2 for 3rd, 1 for 4th (and 1 for anyone else who finishes). Ties share the better place. DNF scores 0.
* Each team can play one **Joker** to double its points in any round except the final. Declare it on the overview, intro or instructions screen.
* The **Grand Finale** (Holiday Holler) is double points for everyone.
* A tie at the top is settled with a Snow Blower race, then the host picks the winner on the reveal screen.

The games, timings and instructions live in `src/lib/games.ts`, and the points in `src/lib/logic.ts`.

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

## Demo mode
Without Supabase variables, the app runs in **demo mode**. Everything is stored in the browser and synced between tabs on that one device, so the host and TV can be two tabs, but phones can't join. It's handy for a rehearsal.

## Local development
```bash
npm install
cp .env.example .env.local   # fill in, or leave blank for demo mode
npm run dev
```

## Stack
Next.js (App Router), React, TypeScript, Tailwind CSS, Motion, Lucide, Supabase (Postgres, anonymous auth, realtime), qrcode.react and canvas-confetti. The design references are in `references/`.
