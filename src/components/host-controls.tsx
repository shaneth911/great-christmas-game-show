"use client";

import {
  AlertTriangle,
  Check,
  Crown,
  Lock,
  LockOpen,
  Pause,
  Pencil,
  Play,
  Plus,
  RotateCcw,
  Shuffle,
  Sparkles,
  Timer,
  Trash2,
  X,
} from "lucide-react";
import { useState, type FormEvent } from "react";
import { getBackend } from "@/lib/backend";
import { FINAL_ROUND, GAMES } from "@/lib/games";
import { currentStep, formatSeconds, formatValue, generateTeams, scoreRound, teamSizes, timerElapsed } from "@/lib/logic";
import type { GameState, Player, Room } from "@/lib/types";
import { useNow } from "@/lib/useRoom";
import { celebrate } from "./confetti";
import { TeamIcon } from "./decor";
import { championOf } from "./scenes";
import { Button, Panel, inputClass } from "./ui";

type Update = (fn: (s: GameState) => GameState) => void;

export interface ControlProps {
  room: Room;
  players: Player[];
  update: Update;
}

export function HostControls(props: ControlProps) {
  const step = currentStep(props.room.state);
  switch (step.stage) {
    case "lobby":
      return <LobbyControls {...props} />;
    case "team-setup":
      return <TeamSetupControls {...props} />;
    case "team-reveal":
      return <Hint>The teams are revealed on screen one by one. Press Next for the championship overview.</Hint>;
    case "overview":
    case "round-intro":
    case "instructions":
      return (
        <>
          {step.stage === "instructions" && <Hint>Read the rules out, then press Next to open the stopwatch.</Hint>}
          <JokerControls {...props} round={step.round} />
        </>
      );
    case "play":
      return <PlayControls {...props} round={step.round} />;
    case "results-entry":
      return <ResultsTable {...props} round={step.round} />;
    case "round-results":
      return <Hint>Results are revealed from last place up. Need a correction? Press Back and edit.</Hint>;
    case "leaderboard":
      return <Hint>Standings so far. Press Next to move on to round {step.round + 2}.</Hint>;
    case "final-standings":
      return <Hint>The final standings! Press Next for the big reveal.</Hint>;
    case "winner":
      return <WinnerControls {...props} />;
  }
}

function Hint({ children }: { children: React.ReactNode }) {
  return <p className="rounded-xl border border-gold/20 bg-forest-dark/50 px-4 py-3 text-cream/85">{children}</p>;
}

function ErrorText({ msg }: { msg: string | null }) {
  return msg ? (
    <p role="alert" className="mt-2 flex items-center gap-2 text-sm text-[#ff9a91]">
      <AlertTriangle size={16} /> {msg}
    </p>
  ) : null;
}

/* ---------------- Players ---------------- */

export function PlayerManager({ room, players, compact = false }: ControlProps & { compact?: boolean }) {
  const [name, setName] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const add = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return setErr("Enter a name first.");
    setBusy(true);
    try {
      await getBackend().addPlayer(room.code, name, false);
      setName("");
      setErr(null);
    } catch (x) {
      setErr((x as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div>
      <form onSubmit={add} className="flex gap-2">
        <input
          className={`${inputClass} w-full`}
          placeholder="Add a contestant without a phone"
          value={name}
          maxLength={24}
          onChange={(e) => {
            setName(e.target.value);
            setErr(null);
          }}
          aria-label="Contestant name"
        />
        <Button type="submit" disabled={busy} aria-label="Add player">
          <Plus size={18} /> Add
        </Button>
      </form>
      <ErrorText msg={err} />
      {!compact && (
        <ul className="mt-3 flex flex-col gap-1.5">
          {players.length === 0 && <li className="text-cream/60">No contestants yet. Share the QR code!</li>}
          {players.map((p) => (
            <PlayerRow key={p.id} player={p} />
          ))}
        </ul>
      )}
    </div>
  );
}

function PlayerRow({ player }: { player: Player }) {
  const [editing, setEditing] = useState(false);
  const [val, setVal] = useState(player.name);
  const [err, setErr] = useState<string | null>(null);
  const save = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await getBackend().renamePlayer(player.id, val);
      setEditing(false);
      setErr(null);
    } catch (x) {
      setErr((x as Error).message);
    }
  };
  return (
    <li className="rounded-xl bg-forest-dark/50 px-3 py-2">
      {editing ? (
        <form onSubmit={save} className="flex gap-2">
          <input className={`${inputClass} w-full`} value={val} maxLength={24} autoFocus onChange={(e) => setVal(e.target.value)} aria-label="New name" />
          <Button type="submit" size="sm" aria-label="Save name">
            <Check size={16} />
          </Button>
          <Button type="button" size="sm" variant="ghost" onClick={() => setEditing(false)} aria-label="Cancel">
            <X size={16} />
          </Button>
        </form>
      ) : (
        <div className="flex items-center gap-2">
          <span className="flex-1 truncate font-semibold">{player.name}</span>
          <span className="text-xs text-cream/50">{player.user_id ? "phone" : "added by host"}</span>
          <Button size="sm" variant="ghost" onClick={() => setEditing(true)} aria-label={`Rename ${player.name}`}>
            <Pencil size={15} />
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => confirm(`Remove ${player.name}?`) && getBackend().removePlayer(player.id)}
            aria-label={`Remove ${player.name}`}
          >
            <Trash2 size={15} />
          </Button>
        </div>
      )}
      <ErrorText msg={err} />
    </li>
  );
}

function LobbyControls(props: ControlProps) {
  const { room, players, update } = props;
  const locked = room.state.lobbyLocked;
  return (
    <div className="flex flex-col gap-4">
      <Panel
        title={`Contestants (${players.length})`}
        actions={
          <Button size="sm" variant="secondary" onClick={() => update((s) => ({ ...s, lobbyLocked: !s.lobbyLocked }))}>
            {locked ? <LockOpen size={16} /> : <Lock size={16} />} {locked ? "Reopen registration" : "Lock registration"}
          </Button>
        }
      >
        <PlayerManager {...props} />
      </Panel>
      {players.length < 2 && <Hint>You need at least 2 contestants to make teams.</Hint>}
    </div>
  );
}

/* ---------------- Team setup ---------------- */

function TeamSetupControls(props: ControlProps) {
  const { room, players, update } = props;
  const s = room.state;
  const max = Math.max(2, Math.min(6, players.length));
  const count = Math.min(s.teamCount, max);
  const sizes = teamSizes(players.length, count);
  const uneven = sizes.length > 0 && Math.max(...sizes) !== Math.min(...sizes);
  const assigned = new Set(s.teams.flatMap((t) => t.playerIds));
  const unassigned = players.filter((p) => !assigned.has(p.id));
  const byId = new Map(players.map((p) => [p.id, p]));

  const setCount = (n: number) => update((st) => ({ ...st, teamCount: n, teams: [] }));
  const shuffleTeams = () => update((st) => ({ ...st, teamCount: count, teams: generateTeams(players, count, st.teams) }));
  const movePlayer = (pid: string, teamId: string) =>
    update((st) => ({
      ...st,
      teams: st.teams.map((t) => ({
        ...t,
        playerIds: t.id === teamId ? [...t.playerIds.filter((x) => x !== pid), pid] : t.playerIds.filter((x) => x !== pid),
      })),
    }));
  const rename = (teamId: string, name: string) =>
    update((st) => ({ ...st, teams: st.teams.map((t) => (t.id === teamId ? { ...t, name: name.slice(0, 22) } : t)) }));

  return (
    <div className="flex flex-col gap-4">
      <Panel title="How many teams?">
        <div className="flex flex-wrap gap-2">
          {[2, 3, 4, 5, 6].map((n) => (
            <Button key={n} size="sm" variant={n === count ? "primary" : "secondary"} disabled={n > max} onClick={() => setCount(n)} aria-pressed={n === count}>
              {n}
            </Button>
          ))}
        </div>
        <p className="mt-3 text-cream/85">
          {players.length} contestants → {count} teams of {[...new Set(sizes)].sort().join(" or ")}
        </p>
        {uneven && (
          <p className="mt-1 flex items-center gap-2 text-sm text-gold">
            <AlertTriangle size={16} /> Teams will be uneven. Smaller teams can let one player go twice.
          </p>
        )}
        <Button className="mt-4" onClick={shuffleTeams} disabled={players.length < 2}>
          <Shuffle size={18} /> {s.teams.length ? "Reshuffle teams" : "Shuffle teams"}
        </Button>
      </Panel>
      {s.teams.length > 0 && (
        <Panel title="Teams (tweak before revealing)">
          <div className="grid gap-3 sm:grid-cols-2">
            {s.teams.map((t) => (
              <div key={t.id} className="rounded-xl border-2 p-3" style={{ borderColor: t.color }}>
                <div className="flex items-center gap-2">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full" style={{ background: t.color, color: t.fg }}>
                    <TeamIcon icon={t.icon} size={18} />
                  </span>
                  <input className={`${inputClass} w-full py-1.5`} value={t.name} onChange={(e) => rename(t.id, e.target.value)} aria-label="Team name" />
                </div>
                <ul className="mt-2 space-y-1">
                  {t.playerIds.map((pid) => (
                    <li key={pid} className="flex items-center gap-2 text-sm">
                      <span className="flex-1 truncate">{byId.get(pid)?.name ?? "Removed player"}</span>
                      <select
                        className="rounded-lg border border-gold/40 bg-forest-dark px-1 py-0.5 text-xs"
                        value={t.id}
                        onChange={(e) => movePlayer(pid, e.target.value)}
                        aria-label={`Move ${byId.get(pid)?.name}`}
                      >
                        {s.teams.map((o) => (
                          <option key={o.id} value={o.id}>
                            {o.name}
                          </option>
                        ))}
                      </select>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          {unassigned.length > 0 && (
            <div className="mt-3">
              <p className="text-sm text-gold">Not on a team yet:</p>
              {unassigned.map((p) => (
                <div key={p.id} className="mt-1 flex items-center gap-2 text-sm">
                  <span className="flex-1">{p.name}</span>
                  <select
                    className="rounded-lg border border-gold/40 bg-forest-dark px-1 py-0.5 text-xs"
                    defaultValue=""
                    onChange={(e) => e.target.value && movePlayer(p.id, e.target.value)}
                    aria-label={`Add ${p.name} to a team`}
                  >
                    <option value="">Add to team…</option>
                    {s.teams.map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.name}
                      </option>
                    ))}
                  </select>
                </div>
              ))}
            </div>
          )}
        </Panel>
      )}
      <Panel title="Late arrival?">
        <PlayerManager {...props} compact />
      </Panel>
    </div>
  );
}

/* ---------------- Jokers ---------------- */

function JokerControls({ room, update, round }: ControlProps & { round: number }) {
  if (round === FINAL_ROUND) return <Hint>The Grand Finale is worth double points for everyone. No Jokers allowed.</Hint>;
  const teams = room.state.teams;
  const toggle = (id: string) =>
    update((s) => ({ ...s, teams: s.teams.map((t) => (t.id === id ? { ...t, jokerRound: t.jokerRound === round ? null : round } : t)) }));
  return (
    <Panel title={`Jokers for ${GAMES[round].title}`}>
      <p className="mb-3 text-sm text-cream/75">Each team can double its points once. Declare before the game starts.</p>
      <div className="flex flex-col gap-2">
        {teams.map((t) => {
          const usedElsewhere = t.jokerRound !== null && t.jokerRound !== round;
          const on = t.jokerRound === round;
          return (
            <button
              key={t.id}
              onClick={() => !usedElsewhere && toggle(t.id)}
              disabled={usedElsewhere}
              aria-pressed={on}
              className={`flex items-center gap-3 rounded-xl border-2 px-3 py-2 text-left transition disabled:opacity-45 ${on ? "border-gold bg-gold/15" : "border-gold/25"}`}
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-full" style={{ background: t.color, color: t.fg }}>
                <TeamIcon icon={t.icon} size={18} />
              </span>
              <span className="flex-1 font-semibold">{t.name}</span>
              <span className="text-sm text-gold">
                {usedElsewhere ? `Used in ${GAMES[t.jokerRound!].title}` : on ? (
                  <span className="flex items-center gap-1">
                    <Sparkles size={15} /> Joker played
                  </span>
                ) : (
                  "Play Joker"
                )}
              </span>
            </button>
          );
        })}
      </div>
    </Panel>
  );
}

/* ---------------- Play: stopwatch ---------------- */

function PlayControls(props: ControlProps & { round: number }) {
  const { room, update, round } = props;
  const s = room.state;
  const g = GAMES[round];
  const now = useNow(s.timer.running, 100);
  const elapsed = timerElapsed(s.timer, now);
  const counting = s.timer.running && s.timer.startedAt !== null && now < s.timer.startedAt;
  const active = s.teams.find((t) => t.id === s.activeTeamId) ?? null;
  const values = s.results[round]?.values ?? {};

  const setActive = (id: string) => update((st) => ({ ...st, activeTeamId: id }));
  const start = () =>
    update((st) => ({ ...st, timer: { running: true, startedAt: Date.now() + 3000, accumulatedMs: 0 } }));
  const stop = () =>
    update((st) => ({ ...st, timer: { running: false, startedAt: null, accumulatedMs: timerElapsed(st.timer, Date.now()) } }));
  const reset = () => update((st) => ({ ...st, timer: { running: false, startedAt: null, accumulatedMs: 0 } }));
  const record = () =>
    update((st) => {
      if (!st.activeTeamId) return st;
      const secs = Math.round(timerElapsed(st.timer, Date.now()) / 100) / 10;
      const prev = st.results[round] ?? { values: {}, confirmed: false };
      const vals = { ...prev.values, [st.activeTeamId]: secs };
      const nextTeam = st.teams.find((t) => !(t.id in vals))?.id ?? st.activeTeamId;
      return {
        ...st,
        results: { ...st.results, [round]: { ...prev, values: vals } },
        activeTeamId: nextTeam,
        timer: { running: false, startedAt: null, accumulatedMs: 0 },
      };
    });

  return (
    <div className="flex flex-col gap-4">
      <Panel title="Who's up?">
        <div className="flex flex-wrap gap-2">
          {s.teams.map((t) => (
            <button
              key={t.id}
              onClick={() => setActive(t.id)}
              aria-pressed={t.id === s.activeTeamId}
              className={`flex items-center gap-2 rounded-full border-2 px-3 py-1.5 text-sm font-bold ${t.id === s.activeTeamId ? "border-gold" : "border-transparent opacity-75"}`}
              style={{ background: t.color, color: t.fg }}
            >
              <TeamIcon icon={t.icon} size={16} /> {t.name}
              {t.id in values && <Check size={15} />}
            </button>
          ))}
        </div>
      </Panel>
      {g.limitSeconds > 0 ? (
        <Panel title="Stopwatch">
          <div className="tabular text-center font-display text-6xl font-black">{counting ? "Get ready…" : formatSeconds(elapsed)}</div>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            {!s.timer.running ? (
              <Button size="lg" onClick={start} disabled={!active}>
                <Play size={22} /> Ready, steady, GO!
              </Button>
            ) : (
              <Button size="lg" onClick={stop}>
                <Pause size={22} /> Stop
              </Button>
            )}
            <Button variant="secondary" onClick={reset} disabled={s.timer.running}>
              <RotateCcw size={18} /> Reset
            </Button>
          </div>
          {!s.timer.running && elapsed > 0 && active && (
            <Button className="mt-4 w-full" variant="secondary" onClick={record}>
              <Timer size={18} /> Record {formatSeconds(elapsed)}s for {active.name}
            </Button>
          )}
        </Panel>
      ) : (
        <Hint>No stopwatch for this one. Count the candles and enter them below.</Hint>
      )}
      <ResultsTable {...props} round={round} compact />
    </div>
  );
}

/* ---------------- Results entry ---------------- */

export function ResultsTable({ room, update, round, compact = false }: ControlProps & { round: number; compact?: boolean }) {
  const s = room.state;
  const g = GAMES[round];
  const values = s.results[round]?.values ?? {};
  const scores = new Map(scoreRound(s, round).map((x) => [x.teamId, x]));
  const setValue = (teamId: string, v: number | null | undefined) =>
    update((st) => {
      const prev = st.results[round] ?? { values: {}, confirmed: false };
      const vals = { ...prev.values };
      if (v === undefined) delete vals[teamId];
      else vals[teamId] = v;
      return { ...st, results: { ...st.results, [round]: { ...prev, values: vals } } };
    });
  const missing = s.teams.filter((t) => !(t.id in values));
  return (
    <Panel title={compact ? "Scores so far" : `Results: ${g.title}`}>
      {!compact && (
        <p className="mb-3 text-sm text-cream/75">
          Enter each team's {g.measure === "time" ? "time in seconds (lowest wins)" : `${g.unit} (highest wins)`}. Ties share a place.
          {round === FINAL_ROUND ? " Double points!" : ""}
        </p>
      )}
      <div className="flex flex-col gap-2">
        {s.teams.map((t) => {
          const v = values[t.id];
          const sc = scores.get(t.id);
          return (
            <div key={t.id} className="flex items-center gap-2">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full" style={{ background: t.color, color: t.fg }}>
                <TeamIcon icon={t.icon} size={16} />
              </span>
              <span className="w-28 truncate text-sm font-semibold sm:w-36">{t.name}</span>
              <input
                type="number"
                inputMode="decimal"
                min={0}
                step={g.measure === "time" ? 0.1 : 1}
                className={`${inputClass} w-24 py-1.5`}
                value={typeof v === "number" ? v : ""}
                placeholder={v === null ? "DNF" : g.measure === "time" ? "secs" : g.unit}
                onChange={(e) => setValue(t.id, e.target.value === "" ? undefined : Math.max(0, Number(e.target.value)))}
                aria-label={`${t.name} ${g.unit}`}
              />
              <label className="flex items-center gap-1 text-xs text-cream/70">
                <input type="checkbox" checked={v === null} onChange={(e) => setValue(t.id, e.target.checked ? null : undefined)} /> DNF
              </label>
              <span className="ml-auto whitespace-nowrap text-right text-sm text-gold">
                {t.id in values ? (
                  <>
                    {sc?.place ? `${ordinal(sc.place)} · ` : ""}+{sc?.points ?? 0}
                    {sc && sc.multiplier > 1 ? " (×2)" : ""}
                  </>
                ) : (
                  "–"
                )}
              </span>
            </div>
          );
        })}
      </div>
      {!compact && missing.length > 0 && (
        <p className="mt-3 text-sm text-gold">Still to enter: {missing.map((t) => t.name).join(", ")}</p>
      )}
      {compact && Object.keys(values).length > 0 && (
        <p className="mt-2 text-xs text-cream/60">
          {s.teams
            .filter((t) => t.id in values)
            .map((t) => `${t.name}: ${formatValue(values[t.id] ?? null, round)}`)
            .join(" · ")}
        </p>
      )}
    </Panel>
  );
}

const ordinal = (n: number) => `${n}${["th", "st", "nd", "rd"][n % 100 > 10 && n % 100 < 14 ? 0 : n % 10 < 4 ? n % 10 : 0]}`;

/* ---------------- Winner ---------------- */

function WinnerControls({ room, update }: ControlProps) {
  const s = room.state;
  const { champions, tie } = championOf(room);
  const rawTie = championOf({ ...room, state: { ...s, tiebreakWinnerId: null } }).tie;
  return (
    <div className="flex flex-col gap-4">
      <Panel title="The big reveal">
        {!s.winnerRevealed ? (
          <Button size="lg" className="w-full" onClick={() => update((st) => ({ ...st, winnerRevealed: true }))}>
            <Crown size={22} /> Reveal the champions
          </Button>
        ) : (
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => celebrate()}>
              <Sparkles size={18} /> More confetti
            </Button>
            <Button variant="secondary" onClick={() => update((st) => ({ ...st, winnerRevealed: false }))}>
              Hide reveal
            </Button>
          </div>
        )}
        {s.winnerRevealed && champions[0] && <p className="mt-3 text-gold">Champions: {champions[0].name}</p>}
      </Panel>
      {rawTie.length > 1 && (
        <Panel title="Tie-breaker">
          <p className="mb-3 text-sm text-cream/75">
            {tie.length > 1 ? "It's a tie at the top! Run a Snow Blower race, then pick the winner:" : "Tie-breaker winner chosen. Change it:"}
          </p>
          <div className="flex flex-wrap gap-2">
            {rawTie.map((t) => (
              <Button
                key={t.id}
                variant={s.tiebreakWinnerId === t.id ? "primary" : "secondary"}
                onClick={() => update((st) => ({ ...st, tiebreakWinnerId: t.id, winnerRevealed: true }))}
              >
                <TeamIcon icon={t.icon} size={16} /> {t.name} wins
              </Button>
            ))}
          </div>
        </Panel>
      )}
    </div>
  );
}
