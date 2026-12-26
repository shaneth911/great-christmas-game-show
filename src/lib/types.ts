export type Stage =
  | "lobby"
  | "team-setup"
  | "team-reveal"
  | "overview"
  | "round-intro"
  | "instructions"
  | "play"
  | "results-entry"
  | "round-results"
  | "leaderboard"
  | "final-standings"
  | "winner";

export type TeamIconKey = "gift" | "tree" | "bell" | "snowflake" | "star" | "candy";

export interface Team {
  id: string;
  name: string;
  icon: TeamIconKey;
  color: string;
  fg: string;
  playerIds: string[];
  /** Round index (0 to 5) where this team played its Joker, or null. */
  jokerRound: number | null;
}

export interface RoundResult {
  /** Raw score per team id: seconds for timed games, a count for others. null = did not finish. */
  values: Record<string, number | null>;
  confirmed: boolean;
}

export interface TimerState {
  /** Epoch ms when the stopwatch (re)started; may be in the future during the 3, 2, 1 countdown. */
  startedAt: number | null;
  /** Milliseconds banked from earlier runs (used when paused). */
  accumulatedMs: number;
  running: boolean;
}

export interface GameState {
  version: 1;
  step: number;
  year: string;
  lobbyLocked: boolean;
  teamCount: number;
  teams: Team[];
  results: Record<number, RoundResult>;
  activeTeamId: string | null;
  timer: TimerState;
  winnerRevealed: boolean;
  tiebreakWinnerId: string | null;
}

export interface Room {
  code: string;
  host_id: string | null;
  state: GameState;
  created_at?: string;
}

export interface Player {
  id: string;
  room_code: string;
  name: string;
  user_id: string | null;
  created_at?: string;
}
