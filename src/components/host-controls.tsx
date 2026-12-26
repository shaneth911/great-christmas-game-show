"use client";

import {
  AlertTriangle,
  Check,
  Crown,
  Eye,
  EyeOff,
  ListOrdered,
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
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { getBackend } from "@/lib/backend";
import { FINAL_ROUND, GAMES } from "@/lib/games";
import {
  currentStep,
  formatMs,
  formatPoints,
  generateTeams,
  maxTeamsFor,
  ordinal,
  scoreRound,
  stepIndex,
  teamSizes,
  timerElapsed,
} from "@/lib/logic";
import type { GameState, Player, Room, RoundResult } from "@/lib/types";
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
      return <Hint>Teams are revealed on screen one by one, and phones now show each player their team. Press Next for the championship overview.</Hint>;
    case "overview":
    case "round-intro":
      return <JokerControls {...props} round={step.round} />;
    case "finale-intro":
      return (
        <>
          <Hint>The grand finale announcement. Every team scores double points in Holiday Holler.</Hint>
          <SecretToggle {...props} />
        </>
      );
    case "instructions":
      return (
        <>
          <Hint>Read the rules out, then press Start challenge to open the stopwatch.</Hint>
          <JokerControls {...props} round={step.round} />
        </>
      );
    case "play":
      return <PlayControls {...props} round={step.round} />;
    case "results-entry":
      return <ResultsTable {...props} round={step.round} />;
    case "round-results":
      return <Hint>Results are revealed from last place up. Need a correction? Press Back and edit. Totals recalculate automatically.</Hint>;
    case "leaderboard":
      return (
        <>
          <Hint>The Christmas standings so far. Press Next for round {step.round + 2}.</Hint>
          {step.round === FINAL_ROUND - 1 && <SecretToggle {...props} />}
        </>
      );
    case "final-standings":
      return (
        <>
          <Hint>{props.room.state.secretFinale ? "Standings are sealed until the reveal." : "The final standings!"} Press Next for the big reveal.</Hint>
          <SecretToggle {...props} />
        </>
      );
    case "winner":
      return <WinnerControls {...props} />;
  }
}

function Hint({ children }: { children: ReactNode }) {
  return <p className="rounded-xl border border-gold/20 bg-forest-dark/50 px-4 py-3 text-cream/85">{children}</p>;
}

function ErrorText({ msg, id }: { msg: string | null; id?: string }) {
  return msg ? (
    <p id={id} role="alert" className="mt-2 flex items-center gap-2 text-sm text-[#ff9a91]">
      <AlertTriangle size={16} /> {msg}
    </p>
  ) : null;
}

function Toggle({ checked, onChange, label, description }: { checked: boolean; onChange: (v: boolean) => void; label: string; description?: string }) {
  return (
    <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-gold/25 px-3 py-2.5">
      <input type="checkbox" className="mt-1 h-4 w-4 accent-[#B83C36]" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span>
        <span className="font-semibold">{label}</span>
        {description && <span className="block text-sm text-cream/70">{description}</span>}
      </span>
    </label>
  );
}

function SecretToggle({ room, update }: ControlProps) {
  return (
    <Toggle
      checked={room.state.secretFinale}
      onChange={(v) => update((s) => ({ ...s, secretFinale: v }))}
      label="Keep the final standings secret"
      description="Hides the overall leaderboard on the TV and phones until the champions are revealed."
    />
  );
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
        <label htmlFor={compact ? "add-player-late" : "add-player"} className="sr-only">
          Contestant name
        </label>
        <input
          id={compact ? "add-player-late" : "add-player"}
          className={`${inputClass} w-full`}
          placeholder="Add a contestant without a phone"
          value={name}
          maxLength={24}
          onChange={(e) => {
            setName(e.target.value);
            setErr(null);
          }}
          aria-invalid={!!err}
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
          <Button size="sm" variant="ghost" onClick={() => confirm(`Remove ${player.name} from the show?`) && getBackend().removePlayer(player.id)} aria-label={`Remove ${player.name}`}>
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
      {players.length < 4 && <Hint>You need at least 4 contestants for two teams of two.</Hint>}
    </div>
  );
}

/* ---------------- Team setup ---------------- */

function TeamSetupControls(props: ControlProps) {
  const { room, players, update } = props;
  const s = room.state;
  const max = maxTeamsFor(players.length);
  const count = Math.min(s.teamCount, max);
  const sizes = teamSizes(players.length, count);
  const uneven = sizes.length > 0 && Math.max(...sizes) !== Math.min(...sizes);
  const assigned = new Set(s.teams.flatMap((t) => t.playerIds));
  const unassigned = players.filter((p) => !assigned.has(p.id));
  const byId = new Map(players.map((p) => [p.id, p]));

  const setCount = (n: number) => update((st) => ({ ...st, teamCount: n, teams: [], teamsLocked: false }));
  const shuffleTeams = () => update((st) => ({ ...st, teamCount: count, teams: generateTeams(players, count, st.teams), teamsLocked: false }));
  const movePlayer = (pid: string, teamId: string) =>
    update((st) => ({
      ...st,
      teams: st.teams.map((t) => ({
        ...t,
        playerIds: t.id === teamId ? [...t.playerIds.filter((x) => x !== pid), pid] : t.playerIds.filter((x) => x !== pid),
      })),
    }));
  const rename = (teamId: string, name: string) => update((st) => ({ ...st, teams: st.teams.map((t) => (t.id === teamId ? { ...t, name: name.slice(0, 26) } : t)) }));

  return (
    <div className="flex flex-col gap-4">
      <Panel title="How many teams?">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Number of teams">
          {[2, 3, 4, 5, 6].map((n) => (
            <Button key={n} size="sm" variant={n === count ? "primary" : "secondary"} disabled={n > max} onClick={() => setCount(n)} aria-pressed={n === count}>
              {n}
            </Button>
          ))}
        </div>
        <p className="mt-3 text-cream/85">
          {players.length} contestants → {count} teams of {[...new Set(sizes)].sort().join(" or ")}
        </p>
        {max < 6 && <p className="mt-1 text-xs text-cream/60">Up to {max} teams, so everyone has a partner for the paired games.</p>}
        {uneven && (
          <p className="mt-1 flex items-center gap-2 text-sm text-gold">
            <AlertTriangle size={16} /> Teams will be uneven. Smaller teams can let a player go twice.
          </p>
        )}
        <Button className="mt-4" onClick={shuffleTeams} disabled={players.length < 4}>
          <Shuffle size={18} /> {s.teams.length ? "Reshuffle contestants" : "Shuffle teams"}
        </Button>
      </Panel>
      {s.teams.length > 0 && (
        <Panel title="Teams: rename or move people, then lock in">
          <div className="grid gap-3 sm:grid-cols-2">
            {s.teams.map((t) => (
              <div key={t.id} className="rounded-xl border-2 p-3" style={{ borderColor: t.color }}>
                <div className="flex items-center gap-2">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full" style={{ background: t.color, color: t.fg }}>
                    <TeamIcon icon={t.icon} size={18} />
                  </span>
                  <input className={`${inputClass} w-full py-1.5`} value={t.name} onChange={(e) => rename(t.id, e.target.value)} aria-label={`Team name (${t.icon})`} />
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
                {t.playerIds.length < 2 && <p className="mt-1 text-xs text-[#ff9a91]">Needs at least 2 players</p>}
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
  const toggle = (id: string) => update((s) => ({ ...s, teams: s.teams.map((t) => (t.id === id ? { ...t, jokerRound: t.jokerRound === round ? null : round } : t)) }));
  return (
    <Panel title={`Jokers for ${GAMES[round].title}`}>
      <p className="mb-3 text-sm text-cream/75">Each team can double its points once (not in the finale). Declare it before the game starts.</p>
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
              className={`flex items-center gap-3 rounded-xl border-2 px-3 py-2 text-left transition focus-visible:outline-2 focus-visible:outline-gold disabled:opacity-45 ${on ? "border-gold bg-gold/15" : "border-gold/25"}`}
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-full" style={{ background: t.color, color: t.fg }}>
                <TeamIcon icon={t.icon} size={18} />
              </span>
              <span className="flex-1 font-semibold">{t.name}</span>
              <span className="text-sm text-gold">
                {usedElsewhere ? (
                  `Used in ${GAMES[t.jokerRound!].title}`
                ) : on ? (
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

const blankResult = (): RoundResult => ({ values: {}, confirmed: false });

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
  const start = () => update((st) => ({ ...st, timer: { running: true, startedAt: Date.now() + (st.countdownEnabled ? 3000 : 0), accumulatedMs: 0 } }));
  const pause = () => update((st) => ({ ...st, timer: { running: false, startedAt: null, accumulatedMs: timerElapsed(st.timer, Date.now()) } }));
  const resume = () => update((st) => ({ ...st, timer: { running: true, startedAt: Date.now(), accumulatedMs: st.timer.accumulatedMs } }));
  const reset = () => update((st) => ({ ...st, timer: { running: false, startedAt: null, accumulatedMs: 0 } }));
  const save = () =>
    update((st) => {
      if (!st.activeTeamId) return st;
      const ms = Math.round(timerElapsed(st.timer, Date.now()));
      const prev = st.results[round] ?? blankResult();
      const vals = { ...prev.values, [st.activeTeamId]: ms };
      const nextTeam = st.teams.find((t) => !(t.id in vals))?.id ?? st.activeTeamId;
      return {
        ...st,
        results: { ...st.results, [round]: { ...prev, mode: "auto", values: vals } },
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
              className={`flex items-center gap-2 rounded-full border-2 px-3 py-1.5 text-sm font-bold focus-visible:outline-2 focus-visible:outline-gold ${t.id === s.activeTeamId ? "border-cream" : "border-transparent opacity-70"}`}
              style={{ background: t.color, color: t.fg }}
            >
              <TeamIcon icon={t.icon} size={16} /> {t.name}
              {t.id in values && <Check size={15} aria-label="result saved" />}
            </button>
          ))}
        </div>
      </Panel>
      {g.limitSeconds > 0 ? (
        <Panel title="Stopwatch">
          <div className="tabular text-center font-display text-6xl font-black" role="timer">
            {counting ? "3, 2, 1…" : formatMs(elapsed, 2)}
          </div>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            {!s.timer.running && elapsed === 0 && (
              <Button size="lg" onClick={start} disabled={!active}>
                <Play size={22} /> Ready, steady, GO!
              </Button>
            )}
            {s.timer.running && (
              <Button size="lg" onClick={pause}>
                <Pause size={22} /> Stop
              </Button>
            )}
            {!s.timer.running && elapsed > 0 && (
              <Button variant="secondary" onClick={resume}>
                <Play size={18} /> Resume
              </Button>
            )}
            <Button variant="secondary" onClick={reset} disabled={s.timer.running || elapsed === 0}>
              <RotateCcw size={18} /> Reset
            </Button>
          </div>
          {!s.timer.running && elapsed > 0 && active && (
            <Button className="mt-4 w-full" onClick={save}>
              <Timer size={18} /> Save {formatMs(elapsed, 2)}s for {active.name}
            </Button>
          )}
          <div className="mt-4">
            <Toggle checked={s.countdownEnabled} onChange={(v) => update((st) => ({ ...st, countdownEnabled: v }))} label="3, 2, 1, GO! countdown on the TV" />
          </div>
        </Panel>
      ) : (
        <Hint>No stopwatch for this one. Count the tealights and enter each team&apos;s score below.</Hint>
      )}
      <ResultsTable {...props} round={round} compact />
    </div>
  );
}

/* ---------------- Results entry ---------------- */

/** Number input that keeps what's being typed and only commits valid values. */
function NumberField({
  value,
  onCommit,
  validate,
  label,
  placeholder,
  step,
  width = "w-24",
}: {
  value: number | undefined;
  onCommit: (v: number | undefined) => void;
  validate: (raw: string) => string | null;
  label: string;
  placeholder?: string;
  step: number;
  width?: string;
}) {
  const [draft, setDraft] = useState(value === undefined ? "" : String(value));
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => {
    // Sync from outside (e.g. the stopwatch saved a time), but never overwrite a draft that's mid-correction.
    if (err) return;
    const draftNum = draft === "" ? undefined : Number(draft);
    if (draftNum !== value) setDraft(value === undefined ? "" : String(value));
  }, [value]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <span className="flex flex-col">
      <input
        type="number"
        inputMode="decimal"
        step={step}
        className={`${inputClass} ${width} py-1.5 ${err ? "border-[#ff9a91]" : ""}`}
        value={draft}
        placeholder={placeholder}
        aria-label={label}
        aria-invalid={!!err}
        onChange={(e) => {
          const raw = e.target.value;
          setDraft(raw);
          if (raw === "") {
            setErr(null);
            return onCommit(undefined);
          }
          const msg = validate(raw);
          setErr(msg);
          if (!msg) onCommit(Number(raw));
        }}
      />
      {err && (
        <span role="alert" className="mt-1 text-xs text-[#ff9a91]">
          {err}
        </span>
      )}
    </span>
  );
}

export function ResultsTable({ room, players, update, round, compact = false }: ControlProps & { round: number; compact?: boolean }) {
  const s = room.state;
  const g = GAMES[round];
  const n = s.teams.length;
  const res = s.results[round] ?? blankResult();
  const manual = res.mode === "manual";
  const scores = new Map(scoreRound(s, round).map((x) => [x.teamId, x]));
  const names = new Map(players.map((p) => [p.id, p.name]));

  const patch = (fn: (r: RoundResult) => RoundResult) => update((st) => ({ ...st, results: { ...st.results, [round]: fn(st.results[round] ?? blankResult()) } }));
  const setValue = (teamId: string, v: number | null | undefined) =>
    patch((r) => {
      const vals = { ...r.values };
      if (v === undefined) delete vals[teamId];
      else vals[teamId] = v;
      return { ...r, values: vals };
    });
  const setPlace = (teamId: string, v: number | null | undefined) =>
    patch((r) => {
      const places = { ...(r.manualPlaces ?? {}) };
      if (v === undefined) delete places[teamId];
      else places[teamId] = v;
      return { ...r, manualPlaces: places };
    });
  const setAdj = (teamId: string, v: number | undefined) => patch((r) => ({ ...r, adjustments: { ...(r.adjustments ?? {}), [teamId]: v ?? 0 } }));
  const setPlayedBy = (teamId: string, pid: string) => patch((r) => ({ ...r, players: { ...(r.players ?? {}), [teamId]: pid } }));

  const validateValue = (raw: string) => {
    const x = Number(raw);
    if (!Number.isFinite(x) || x < 0) return "Must be 0 or more";
    if (g.measure === "count") {
      if (!Number.isInteger(x)) return "Whole numbers only";
      if (g.max !== undefined && x > g.max) return `${g.min ?? 0} to ${g.max} only`;
    }
    if (g.measure === "time" && x > 3600) return "That's over an hour!";
    return null;
  };

  const missing = s.teams.filter((t) => !scores.get(t.id)?.entered);

  return (
    <Panel
      title={compact ? "Results so far" : `Results: ${g.title}`}
      actions={
        !compact && (
          <Button size="sm" variant="secondary" onClick={() => patch((r) => ({ ...r, mode: manual ? "auto" : "manual" }))}>
            <ListOrdered size={16} /> {manual ? "Use times/scores" : "Rank manually"}
          </Button>
        )
      }
    >
      {!compact && (
        <p className="mb-3 text-sm text-cream/75">
          {manual
            ? "Choose each team's finishing place. Give two teams the same place to tie them."
            : g.measure === "time"
              ? "Enter each team's time in seconds (lowest wins), or save it from the stopwatch."
              : `Enter each team's ${g.unit}, a whole number from ${g.min} to ${g.max} (highest wins).`}{" "}
          Ties share the average points. Invalid scores 0.{round === FINAL_ROUND ? " Double points!" : ""}
        </p>
      )}
      <div className="flex flex-col gap-3">
        {s.teams.map((t) => {
          const v = res.values[t.id];
          const sc = scores.get(t.id);
          const invalid = manual ? res.manualPlaces?.[t.id] === null : v === null;
          return (
            <div key={t.id} className="rounded-xl bg-forest-dark/40 p-2">
              <div className="flex flex-wrap items-start gap-2">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full" style={{ background: t.color, color: t.fg }}>
                  <TeamIcon icon={t.icon} size={16} />
                </span>
                <span className="w-28 truncate pt-1 text-sm font-semibold sm:w-32">{t.name}</span>
                {manual ? (
                  <select
                    className={`${inputClass} w-28 py-1.5`}
                    value={invalid ? "" : (res.manualPlaces?.[t.id] ?? "")}
                    onChange={(e) => setPlace(t.id, e.target.value === "" ? undefined : Number(e.target.value))}
                    aria-label={`${t.name} finishing place`}
                    disabled={invalid}
                  >
                    <option value="">Place…</option>
                    {Array.from({ length: n }, (_, i) => (
                      <option key={i} value={i + 1}>
                        {ordinal(i + 1)}
                      </option>
                    ))}
                  </select>
                ) : (
                  !invalid && (
                    <NumberField
                      value={typeof v === "number" ? (g.measure === "time" ? v / 1000 : v) : undefined}
                      onCommit={(x) => setValue(t.id, x === undefined ? undefined : g.measure === "time" ? Math.round(x * 1000) : x)}
                      validate={validateValue}
                      label={`${t.name} ${g.measure === "time" ? "time in seconds" : g.unit}`}
                      placeholder={g.measure === "time" ? "secs" : `${g.min}–${g.max}`}
                      step={g.measure === "time" ? 0.01 : 1}
                    />
                  )
                )}
                <label className="flex items-center gap-1 pt-1.5 text-xs text-cream/75">
                  <input
                    type="checkbox"
                    className="accent-[#B83C36]"
                    checked={invalid}
                    onChange={(e) => (manual ? setPlace(t.id, e.target.checked ? null : undefined) : setValue(t.id, e.target.checked ? null : undefined))}
                  />
                  Invalid
                </label>
                <span className="ml-auto whitespace-nowrap pt-1 text-right text-sm text-gold">
                  {sc?.entered ? (
                    <>
                      {sc.place ? `${ordinal(sc.place)} · ` : ""}
                      <b>+{formatPoints(sc.points)}</b>
                      {sc.multiplier > 1 ? ` (×${sc.multiplier})` : ""}
                    </>
                  ) : (
                    "–"
                  )}
                </span>
              </div>
              {!compact && (
                <div className="mt-2 flex flex-wrap items-center gap-3 pl-10 text-xs text-cream/70">
                  <label className="flex items-center gap-1">
                    Played by
                    <select
                      className="rounded-lg border border-gold/40 bg-forest-dark px-1 py-0.5"
                      value={res.players?.[t.id] ?? ""}
                      onChange={(e) => setPlayedBy(t.id, e.target.value)}
                      aria-label={`Who played for ${t.name}`}
                    >
                      <option value="">Not set</option>
                      {t.playerIds.map((pid) => (
                        <option key={pid} value={pid}>
                          {names.get(pid) ?? "Unknown"}
                        </option>
                      ))}
                    </select>
                  </label>
                  <span className="flex items-center gap-1">
                    Adjust points
                    <NumberField
                      value={res.adjustments?.[t.id] || undefined}
                      onCommit={(x) => setAdj(t.id, x)}
                      validate={(raw) => (Number.isFinite(Number(raw)) && Math.abs(Number(raw)) <= 50 ? null : "-50 to 50")}
                      label={`Adjust points for ${t.name}`}
                      placeholder="0"
                      step={0.5}
                      width="w-20"
                    />
                  </span>
                </div>
              )}
            </div>
          );
        })}
      </div>
      {!compact && missing.length > 0 && <p className="mt-3 text-sm text-gold">Still to enter: {missing.map((t) => t.name).join(", ")}</p>}
    </Panel>
  );
}

/* ---------------- Winner ---------------- */

function WinnerControls({ room, update }: ControlProps) {
  const s = room.state;
  const { champions, tied } = championOf(room);
  const playAgain = () => {
    if (!confirm("Play again? This clears all teams and scores for this championship. Contestants stay registered.")) return;
    update((st) => ({
      ...st,
      step: stepIndex("team-setup"),
      teams: [],
      teamsLocked: false,
      results: {},
      activeTeamId: null,
      timer: { startedAt: null, accumulatedMs: 0, running: false },
      secretFinale: false,
      winnerRevealed: false,
      winnerView: "champions",
      tiebreakWinnerId: null,
    }));
  };
  return (
    <div className="flex flex-col gap-4">
      <Panel title="The big reveal">
        {!s.winnerRevealed ? (
          <Button size="lg" className="w-full" onClick={() => update((st) => ({ ...st, winnerRevealed: true, winnerView: "champions" }))}>
            <Crown size={22} /> Reveal the champions
          </Button>
        ) : (
          <div className="flex flex-wrap gap-2">
            {s.winnerView === "champions" ? (
              <Button onClick={() => update((st) => ({ ...st, winnerView: "standings" }))}>
                <Eye size={18} /> View final results
              </Button>
            ) : (
              <Button onClick={() => update((st) => ({ ...st, winnerView: "champions" }))}>
                <Crown size={18} /> Back to the champions
              </Button>
            )}
            <Button variant="secondary" onClick={() => celebrate()}>
              <Sparkles size={18} /> More confetti
            </Button>
            <Button variant="ghost" onClick={() => update((st) => ({ ...st, winnerRevealed: false }))}>
              <EyeOff size={18} /> Hide
            </Button>
          </div>
        )}
        {s.winnerRevealed && champions.length > 0 && (
          <p className="mt-3 text-gold">
            {champions.length > 1 ? "Joint champions: " : "Champions: "}
            {champions.map((c) => c.name).join(" & ")}
          </p>
        )}
      </Panel>
      {tied.length > 1 && (
        <Panel title="Tie at the top">
          <p className="mb-3 text-sm text-cream/75">These teams finished level, so they&apos;re joint champions. Want a decider? Run a Snow Blower race, then pick the winner:</p>
          <div className="flex flex-wrap gap-2">
            {tied.map((t) => (
              <Button key={t.id} size="sm" variant={s.tiebreakWinnerId === t.id ? "primary" : "secondary"} onClick={() => update((st) => ({ ...st, tiebreakWinnerId: t.id }))}>
                <TeamIcon icon={t.icon} size={16} /> {t.name} wins
              </Button>
            ))}
            {s.tiebreakWinnerId && (
              <Button size="sm" variant="ghost" onClick={() => update((st) => ({ ...st, tiebreakWinnerId: null }))}>
                Keep joint champions
              </Button>
            )}
          </div>
        </Panel>
      )}
      <Panel title="What next?">
        <Button variant="danger" onClick={playAgain}>
          <RotateCcw size={18} /> Play again
        </Button>
      </Panel>
    </div>
  );
}
