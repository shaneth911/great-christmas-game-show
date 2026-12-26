export type Stage =
  | "lobby"
  | "team-setup"
  | "team-reveal"
  | "overview"
  | "finale-intro"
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

export type ResultMode = "auto" | "manual";

export interface RoundResult {
  /**
   * Raw performance per team id: milliseconds for timed games, a whole number for counted games.
   * null = invalid or did not finish (0 points). Missing = not entered yet.
   */
  values: Record<string, number | null>;
  /** "manual" = the host ranks teams directly instead of from raw performance. */
  mode?: ResultMode;
  /** Manual finishing place per team (1 = first). null = invalid. */
  manualPlaces?: Record<string, number | null>;
  /** Host adjustment added to a team's points for this round (can be negative). */
  adjustments?: Record<string, number>;
  /** Optional: which contestant played for each team. */
  players?: Record<string, string>;
  confirmed: boolean;
}

export interface TimerState {
  /** Epoch ms when the stopwatch (re)started; in the future during the 3, 2, 1 countdown. */
  startedAt: number | null;
  /** Milliseconds banked from earlier runs (used when paused). */
  accumulatedMs: number;
  running: boolean;
}

export interface GameState {
  version: 2;
  step: number;
  year: string;
  demo: boolean;
  lobbyLocked: boolean;
  teamCount: number;
  teams: Team[];
  /** Phones only see their team once the host has locked the teams in. */
  teamsLocked: boolean;
  results: Record<number, RoundResult>;
  activeTeamId: string | null;
  timer: TimerState;
  countdownEnabled: boolean;
  /** Keep the standings hidden from the finale until the winner reveal. */
  secretFinale: boolean;
  winnerRevealed: boolean;
  winnerView: "champions" | "standings";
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
