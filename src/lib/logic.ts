import { FINAL_ROUND, GAMES, ROUND_COUNT } from "./games";
import type { GameState, Player, Stage, Team, TeamIconKey } from "./types";

export const SHOW_YEAR = process.env.NEXT_PUBLIC_SHOW_YEAR || "2026";

export const TEAM_PRESETS: { name: string; icon: TeamIconKey; color: string; fg: string }[] = [
  { name: "Team Gift", icon: "gift", color: "#B83C36", fg: "#FFF0D2" },
  { name: "Team Tree", icon: "tree", color: "#2E6E47", fg: "#FFF0D2" },
  { name: "Team Bell", icon: "bell", color: "#C99A3B", fg: "#081F19" },
  { name: "Team Snowflake", icon: "snowflake", color: "#2C6587", fg: "#FFF0D2" },
  { name: "Team Star", icon: "star", color: "#74467F", fg: "#FFF0D2" },
  { name: "Team Candy Cane", icon: "candy", color: "#C4672E", fg: "#081F19" },
];

/** 5, 3, 2, 1 for the top four places, then 1 for everyone else who finished. */
export const PLACE_POINTS = [5, 3, 2, 1];
export const pointsForPlace = (place: number) => PLACE_POINTS[place - 1] ?? 1;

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

export function initialState(): GameState {
  return {
    version: 1,
    step: 0,
    year: SHOW_YEAR,
    lobbyLocked: false,
    teamCount: 2,
    teams: [],
    results: {},
    activeTeamId: null,
    timer: { startedAt: null, accumulatedMs: 0, running: false },
    winnerRevealed: false,
    tiebreakWinnerId: null,
  };
}

/** Unbiased Fisher–Yates shuffle using crypto randomness where available. */
export function shuffle<T>(input: T[]): T[] {
  const a = [...input];
  for (let i = a.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function randomInt(maxExclusive: number): number {
  if (typeof crypto !== "undefined" && crypto.getRandomValues) {
    const buf = new Uint32Array(1);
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

export function generateTeams(players: Player[], count: number, existing: Team[] = []): Team[] {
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
  // Round-robin deal: team sizes never differ by more than one.
  shuffled.forEach((id, i) => teams[i % count].playerIds.push(id));
  return teams;
}

export interface RoundScore {
  teamId: string;
  value: number | null;
  place: number | null;
  basePoints: number;
  multiplier: number;
  points: number;
  joker: boolean;
}

export function scoreRound(state: GameState, round: number): RoundScore[] {
  const game = GAMES[round];
  const res = state.results[round];
  const values = res?.values ?? {};
  const finished = state.teams
    .map((t) => ({ id: t.id, v: values[t.id] }))
    .filter((x): x is { id: string; v: number } => typeof x.v === "number" && !Number.isNaN(x.v));
  const sorted = [...finished].sort((a, b) => (game.measure === "time" ? a.v - b.v : b.v - a.v));
  const placeOf = new Map<string, number>();
  sorted.forEach((x, i) => {
    // Competition ranking: ties share the better place.
    const prev = sorted[i - 1];
    placeOf.set(x.id, prev && prev.v === x.v ? placeOf.get(prev.id)! : i + 1);
  });
  return state.teams.map((t) => {
    const value = typeof values[t.id] === "number" ? (values[t.id] as number) : null;
    const place = placeOf.get(t.id) ?? null;
    const base = place ? pointsForPlace(place) : 0;
    const joker = t.jokerRound === round && round !== FINAL_ROUND;
    const multiplier = round === FINAL_ROUND ? 2 : joker ? 2 : 1;
    return { teamId: t.id, value, place, basePoints: base, multiplier, points: base * multiplier, joker };
  });
}

export interface Standing {
  team: Team;
  total: number;
  rank: number;
  prevRank: number | null;
  movement: "up" | "down" | "same" | "new";
}

/** Totals counting only confirmed rounds up to and including `throughRound`. */
export function totals(state: GameState, throughRound: number): Map<string, number> {
  const m = new Map<string, number>(state.teams.map((t) => [t.id, 0]));
  for (let r = 0; r <= throughRound; r++) {
    if (!state.results[r]?.confirmed) continue;
    for (const s of scoreRound(state, r)) m.set(s.teamId, (m.get(s.teamId) ?? 0) + s.points);
  }
  return m;
}

function rankMap(state: GameState, tot: Map<string, number>): Map<string, number> {
  const sorted = [...state.teams].sort((a, b) => (tot.get(b.id) ?? 0) - (tot.get(a.id) ?? 0));
  const ranks = new Map<string, number>();
  sorted.forEach((t, i) => {
    const prev = sorted[i - 1];
    ranks.set(t.id, prev && tot.get(prev.id) === tot.get(t.id) ? ranks.get(prev.id)! : i + 1);
  });
  return ranks;
}

export function standings(state: GameState, throughRound: number): Standing[] {
  const now = totals(state, throughRound);
  const ranks = rankMap(state, now);
  const hasPrev = throughRound > 0;
  const prevRanks = hasPrev ? rankMap(state, totals(state, throughRound - 1)) : null;
  return [...state.teams]
    .map((team) => {
      const rank = ranks.get(team.id)!;
      const prevRank = prevRanks?.get(team.id) ?? null;
      const movement: Standing["movement"] =
        prevRank === null ? "new" : rank < prevRank ? "up" : rank > prevRank ? "down" : "same";
      return { team, total: now.get(team.id) ?? 0, rank, prevRank, movement };
    })
    .sort((a, b) => a.rank - b.rank || a.team.name.localeCompare(b.team.name));
}

export function lastConfirmedRound(state: GameState): number {
  let last = -1;
  for (let r = 0; r < ROUND_COUNT; r++) if (state.results[r]?.confirmed) last = r;
  return last;
}

export function timerElapsed(t: GameState["timer"], now: number): number {
  if (!t.running || t.startedAt === null) return t.accumulatedMs;
  return t.accumulatedMs + Math.max(0, now - t.startedAt);
}

export function formatSeconds(ms: number): string {
  const s = ms / 1000;
  if (s < 60) return s.toFixed(1);
  const m = Math.floor(s / 60);
  const rest = (s - m * 60).toFixed(1).padStart(4, "0");
  return `${m}:${rest}`;
}

export function formatValue(value: number | null, round: number): string {
  if (value === null) return "DNF";
  const g = GAMES[round];
  return g.measure === "time" ? `${value.toFixed(1)}s` : `${value} ${value === 1 ? g.unit.replace(/s$/, "") : g.unit}`;
}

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
