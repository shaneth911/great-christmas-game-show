import { FINAL_ROUND, GAMES, ROUND_COUNT } from "./games";
import type { GameState, Player, RoundResult, Stage, Team, TeamIconKey } from "./types";

export const SHOW_YEAR = process.env.NEXT_PUBLIC_SHOW_YEAR || "2026";

export const TEAM_PRESETS: { name: string; icon: TeamIconKey; color: string; fg: string }[] = [
  { name: "The Merry Misfits", icon: "gift", color: "#B83C36", fg: "#FFF0D2" },
  { name: "The Grinches", icon: "tree", color: "#2E6E47", fg: "#FFF0D2" },
  { name: "Jingle Legends", icon: "bell", color: "#C99A3B", fg: "#081F19" },
  { name: "Sleigh All Day", icon: "snowflake", color: "#2C6587", fg: "#FFF0D2" },
  { name: "The Nutcrackers", icon: "star", color: "#74467F", fg: "#FFF0D2" },
  { name: "Santa's Little Helpers", icon: "candy", color: "#C4672E", fg: "#081F19" },
];

export const MIN_TEAM_SIZE = 2;
export const maxTeamsFor = (players: number) => Math.max(2, Math.min(6, Math.floor(players / MIN_TEAM_SIZE)));

/* ------------------------------------------------------------------ */
/* Running order                                                       */
/* ------------------------------------------------------------------ */

export interface StepDef {
  stage: Stage;
  round: number;
}

export function buildSteps(): StepDef[] {
  const s: StepDef[] = [
    { stage: "lobby", round: 0 },
    { stage: "team-setup", round: 0 },
    { stage: "team-reveal", round: 0 },
  ];
  for (let r = 0; r < ROUND_COUNT; r++) {
    s.push({ stage: "overview", round: r });
    if (r === FINAL_ROUND) s.push({ stage: "finale-intro", round: r });
    s.push({ stage: "round-intro", round: r });
    s.push({ stage: "instructions", round: r });
    s.push({ stage: "play", round: r });
    s.push({ stage: "results-entry", round: r });
    s.push({ stage: "round-results", round: r });
    s.push({ stage: r === FINAL_ROUND ? "final-standings" : "leaderboard", round: r });
  }
  s.push({ stage: "winner", round: FINAL_ROUND });
  return s;
}

export const STEPS = buildSteps();
export const currentStep = (state: GameState): StepDef => STEPS[Math.min(Math.max(state.step, 0), STEPS.length - 1)];
export const stepIndex = (stage: Stage, round = 0) => STEPS.findIndex((s) => s.stage === stage && s.round === round);

export function initialState(): GameState {
  return {
    version: 2,
    step: 0,
    year: SHOW_YEAR,
    demo: false,
    lobbyLocked: false,
    teamCount: 2,
    teams: [],
    teamsLocked: false,
    results: {},
    activeTeamId: null,
    timer: { startedAt: null, accumulatedMs: 0, running: false },
    countdownEnabled: true,
    secretFinale: false,
    winnerRevealed: false,
    winnerView: "champions",
    tiebreakWinnerId: null,
  };
}

/** Bring older saved states up to date so a resumed championship never crashes. */
export function normaliseState(s: Partial<GameState> | null | undefined): GameState {
  const base = initialState();
  return { ...base, ...(s ?? {}), version: 2, timer: { ...base.timer, ...(s?.timer ?? {}) } };
}

/* ------------------------------------------------------------------ */
/* Teams                                                               */
/* ------------------------------------------------------------------ */

/** Unbiased Fisher–Yates shuffle using crypto randomness where available. */
export function shuffle<T>(input: T[], rand: (n: number) => number = randomInt): T[] {
  const a = [...input];
  for (let i = a.length - 1; i > 0; i--) {
    const j = rand(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function randomInt(maxExclusive: number): number {
  if (typeof crypto !== "undefined" && crypto.getRandomValues) {
    const buf = new Uint32Array(1);
    // Rejection sampling removes modulo bias.
    const limit = Math.floor(0x100000000 / maxExclusive) * maxExclusive;
    let x: number;
    do {
      crypto.getRandomValues(buf);
      x = buf[0];
    } while (x >= limit);
    return x % maxExclusive;
  }
  return Math.floor(Math.random() * maxExclusive);
}

export function teamSizes(players: number, teams: number): number[] {
  if (teams <= 0) return [];
  const base = Math.floor(players / teams);
  const extra = players % teams;
  return Array.from({ length: teams }, (_, i) => base + (i < extra ? 1 : 0));
}

export function generateTeams(players: Pick<Player, "id">[], count: number, existing: Team[] = []): Team[] {
  const shuffled = shuffle(players.map((p) => p.id));
  const teams: Team[] = Array.from({ length: count }, (_, i) => {
    const preset = TEAM_PRESETS[i % TEAM_PRESETS.length];
    const prev = existing[i];
    return {
      id: `t${i + 1}`,
      name: prev?.name ?? preset.name,
      icon: preset.icon,
      color: preset.color,
      fg: preset.fg,
      playerIds: [],
      jokerRound: null,
    };
  });
  // Round-robin deal after a shuffle: sizes never differ by more than one.
  shuffled.forEach((id, i) => teams[i % count].playerIds.push(id));
  return teams;
}

/* ------------------------------------------------------------------ */
/* Scoring                                                             */
/* ------------------------------------------------------------------ */

export interface RoundScore {
  teamId: string;
  value: number | null;
  entered: boolean;
  place: number | null;
  basePoints: number;
  multiplier: number;
  adjustment: number;
  points: number;
  joker: boolean;
}

/** Base points for occupying positions [from, from + count - 1] among n teams: the average of (n - pos + 1). */
export function averagedPoints(n: number, from: number, count: number): number {
  let sum = 0;
  for (let p = from; p < from + count; p++) sum += Math.max(0, n - p + 1);
  return sum / count;
}

export function isEntered(res: RoundResult | undefined, teamId: string): boolean {
  if (!res) return false;
  if (res.mode === "manual") return !!res.manualPlaces && teamId in res.manualPlaces;
  return teamId in res.values;
}

export function scoreRound(state: Pick<GameState, "teams" | "results">, round: number): RoundScore[] {
  const game = GAMES[round];
  const res = state.results[round];
  const n = state.teams.length;
  const values = res?.values ?? {};
  const manual = res?.mode === "manual";

  // Valid entries as [teamId, sortKey] where a lower key is better.
  const valid: { id: string; key: number }[] = [];
  for (const t of state.teams) {
    if (manual) {
      const p = res?.manualPlaces?.[t.id];
      if (typeof p === "number" && p >= 1) valid.push({ id: t.id, key: p });
    } else {
      const v = values[t.id];
      if (typeof v === "number" && Number.isFinite(v)) valid.push({ id: t.id, key: game.measure === "time" ? v : -v });
    }
  }
  valid.sort((a, b) => a.key - b.key);

  const place = new Map<string, number>();
  const base = new Map<string, number>();
  for (let i = 0; i < valid.length; ) {
    let j = i;
    while (j < valid.length && valid[j].key === valid[i].key) j++;
    const count = j - i;
    // Manual places say which position a group starts at; otherwise it's the sorted index.
    const from = manual ? Math.max(valid[i].key, i + 1) : i + 1;
    const pts = averagedPoints(n, from, count);
    for (let k = i; k < j; k++) {
      place.set(valid[k].id, from);
      base.set(valid[k].id, pts);
    }
    i = j;
  }

  return state.teams.map((t) => {
    const joker = t.jokerRound === round && round !== FINAL_ROUND;
    const multiplier = game.multiplier * (joker ? 2 : 1);
    const adjustment = res?.adjustments?.[t.id] ?? 0;
    const b = base.get(t.id) ?? 0;
    const v = values[t.id];
    return {
      teamId: t.id,
      value: typeof v === "number" ? v : null,
      entered: isEntered(res, t.id),
      place: place.get(t.id) ?? null,
      basePoints: b,
      multiplier,
      adjustment,
      points: b * multiplier + adjustment,
      joker,
    };
  });
}

export interface Standing {
  team: Team;
  total: number;
  latest: number | null;
  rank: number;
  prevRank: number | null;
  movement: "up" | "down" | "same" | "new";
}

/** Totals are always recomputed from the stored round results, so confirming twice can't double count. */
export function totals(state: Pick<GameState, "teams" | "results">, throughRound: number): Map<string, number> {
  const m = new Map<string, number>(state.teams.map((t) => [t.id, 0]));
  for (let r = 0; r <= throughRound; r++) {
    if (!state.results[r]?.confirmed) continue;
    for (const s of scoreRound(state, r)) m.set(s.teamId, (m.get(s.teamId) ?? 0) + s.points);
  }
  return m;
}

function rankMap(teams: Team[], tot: Map<string, number>): Map<string, number> {
  const sorted = [...teams].sort((a, b) => (tot.get(b.id) ?? 0) - (tot.get(a.id) ?? 0));
  const ranks = new Map<string, number>();
  sorted.forEach((t, i) => {
    const prev = sorted[i - 1];
    ranks.set(t.id, prev && tot.get(prev.id) === tot.get(t.id) ? ranks.get(prev.id)! : i + 1);
  });
  return ranks;
}

export function standings(state: Pick<GameState, "teams" | "results">, throughRound: number): Standing[] {
  const now = totals(state, throughRound);
  const ranks = rankMap(state.teams, now);
  const prevRound = throughRound - 1;
  const prevRanks = prevRound >= 0 && hasAnyConfirmed(state, prevRound) ? rankMap(state.teams, totals(state, prevRound)) : null;
  const latestScores = state.results[throughRound]?.confirmed ? new Map(scoreRound(state, throughRound).map((s) => [s.teamId, s.points])) : null;
  return [...state.teams]
    .map((team) => {
      const rank = ranks.get(team.id)!;
      const prevRank = prevRanks?.get(team.id) ?? null;
      const movement: Standing["movement"] =
        prevRank === null ? "new" : rank < prevRank ? "up" : rank > prevRank ? "down" : "same";
      return { team, total: now.get(team.id) ?? 0, latest: latestScores?.get(team.id) ?? null, rank, prevRank, movement };
    })
    .sort((a, b) => a.rank - b.rank || a.team.name.localeCompare(b.team.name));
}

function hasAnyConfirmed(state: Pick<GameState, "results">, through: number) {
  for (let r = 0; r <= through; r++) if (state.results[r]?.confirmed) return true;
  return false;
}

export function lastConfirmedRound(state: Pick<GameState, "results">): number {
  let last = -1;
  for (let r = 0; r < ROUND_COUNT; r++) if (state.results[r]?.confirmed) last = r;
  return last;
}

/* ------------------------------------------------------------------ */
/* Formatting & misc                                                   */
/* ------------------------------------------------------------------ */

export function timerElapsed(t: GameState["timer"], now: number): number {
  if (!t.running || t.startedAt === null) return t.accumulatedMs;
  return t.accumulatedMs + Math.max(0, now - t.startedAt);
}

export function formatMs(ms: number, decimals = 1): string {
  const s = ms / 1000;
  if (s < 60) return s.toFixed(decimals);
  const m = Math.floor(s / 60);
  const rest = (s - m * 60).toFixed(decimals).padStart(decimals ? 3 + decimals : 2, "0");
  return `${m}:${rest}`;
}

export function formatPoints(n: number): string {
  return Number.isInteger(n) ? String(n) : n.toFixed(1);
}

export function formatValue(value: number | null, round: number): string {
  if (value === null) return "Invalid";
  const g = GAMES[round];
  if (g.measure === "time") return `${formatMs(value, 2)}s`;
  return `${value} ${value === 1 ? g.unit.replace(/s$/, "") : g.unit}`;
}

/** Display string for a team's raw performance this round. */
export function performanceLabel(res: RoundResult | undefined, teamId: string, round: number): string {
  if (!res || !isEntered(res, teamId)) return "–";
  if (res.mode === "manual") {
    const p = res.manualPlaces?.[teamId];
    return typeof p === "number" ? `Ranked ${ordinal(p)}` : "Invalid";
  }
  return formatValue(res.values[teamId] ?? null, round);
}

export const ordinal = (n: number) => `${n}${["th", "st", "nd", "rd"][n % 100 > 10 && n % 100 < 14 ? 0 : n % 10 < 4 ? n % 10 : 0]}`;

const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ";
export function makeRoomCode(): string {
  return Array.from({ length: 4 }, () => CODE_ALPHABET[randomInt(CODE_ALPHABET.length)]).join("");
}

export function normaliseName(name: string): string {
  return name.replace(/\s+/g, " ").trim().slice(0, 24);
}

export function joinUrl(code: string): string {
  const base =
    process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ||
    (typeof window !== "undefined" ? window.location.origin : "");
  return `${base}/join/${code}`;
}

/* ------------------------------------------------------------------ */
/* Demo championship                                                   */
/* ------------------------------------------------------------------ */

export const DEMO_NAMES = ["Holly", "Noel", "Ivy", "Nick", "Carol", "Rudy", "Gabriel", "Belle", "Robin", "Joy", "Frosty", "Clara"];

/** Example results for every round (unconfirmed, so the host can still play through and edit them). */
export function demoResults(teams: Team[]): Record<number, RoundResult> {
  const out: Record<number, RoundResult> = {};
  const samples = [
    [8420, 11250, 9800, 14100],
    [5310, 4870, 7650, 6020],
    [41200, 38900, 52300, 45600],
    [63400, 71800, 58100, 90200],
    [12900, 15400, 11100, 13800],
    [7, 9, 5, 8],
  ];
  for (let r = 0; r < ROUND_COUNT; r++) {
    const values: Record<string, number | null> = {};
    teams.forEach((t, i) => (values[t.id] = samples[r][i % 4]));
    out[r] = { values, confirmed: false };
  }
  return out;
}
