"use client";

import { AnimatePresence, motion } from "motion/react";
import { Crown, Gavel, Lock, PartyPopper, Sparkles, Star, Users } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { celebrate } from "@/components/confetti";
import { Sparkle, TeamIcon } from "@/components/decor";
import { championOf } from "@/components/scenes";
import { getBackend } from "@/lib/backend";
import { FINAL_ROUND, GAMES, ROUND_COUNT } from "@/lib/games";
import { currentStep, formatPoints, lastConfirmedRound, standings } from "@/lib/logic";
import type { Player, Room, Team } from "@/lib/types";
import { useRoom } from "@/lib/useRoom";

export function JoinClient({ code }: { code: string }) {
  const { room, players, loaded } = useRoom(code);
  const [meId, setMeId] = useState<string | null>(null);
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    getBackend()
      .getMyPlayer(code)
      .then((p) => setMeId(p?.id ?? null))
      .finally(() => setChecked(true));
  }, [code]);

  const me = players.find((p) => p.id === meId) ?? null;

  return (
    <main className="velvet relative min-h-dvh overflow-x-hidden px-5 pb-10 pt-6 text-cream">
      <div className="pointer-events-none absolute inset-2 rounded-[28px] border-[3px] border-gold/70" />
      <div className="pointer-events-none absolute inset-[14px] rounded-[22px] border border-gold/40" />
      <div className="relative mx-auto flex max-w-md flex-col items-center">
        <Header />
        {!loaded || !checked ? (
          <Card>
            <p className="text-center text-lg">Finding your seat…</p>
          </Card>
        ) : !room ? (
          <Card>
            <h2 className="text-center font-display text-2xl font-black">Show not found</h2>
            <p className="mt-2 text-center text-cream/80">Check the room code on the TV. Codes are 4 letters, like {code || "ABCD"}.</p>
          </Card>
        ) : !me ? (
          room.state.lobbyLocked ? (
            <Card>
              <Lock className="mx-auto text-gold" size={40} />
              <h2 className="mt-3 text-center font-display text-2xl font-black">Registration has closed</h2>
              <p className="mt-2 text-center text-cream/80">Ask the host to add you, or to reopen registration.</p>
            </Card>
          ) : (
            <JoinForm code={code} onJoined={setMeId} />
          )
        ) : (
          <PlayerView room={room} players={players} me={me} />
        )}
      </div>
    </main>
  );
}

function Header() {
  return (
    <div className="mb-6 flex flex-col items-center text-center">
      <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.3em]">
        <Sparkle size={12} /> The Great <Sparkle size={12} />
      </div>
      <div className="font-display text-4xl font-black leading-tight">Christmas</div>
      <span className="mt-1 rounded-full bg-cranberry px-5 py-1 font-display text-xl font-black uppercase" style={{ boxShadow: "0 0 0 2px #E5C583" }}>
        Game Show
      </span>
    </div>
  );
}

function Card({ children }: { children: ReactNode }) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      className="w-full rounded-3xl border-2 border-gold/70 bg-forest-dark/70 p-6 shadow-xl"
    >
      {children}
    </motion.section>
  );
}

function JoinForm({ code, onJoined }: { code: string; onJoined: (id: string) => void }) {
  const [name, setName] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const submitting = useRef(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting.current) return;
    if (!name.trim()) return setErr("Please enter your name first.");
    submitting.current = true;
    setBusy(true);
    try {
      const p = await getBackend().addPlayer(code, name, true);
      onJoined(p.id);
    } catch (x) {
      setErr((x as Error).message);
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  };

  return (
    <Card>
      <h1 className="text-center font-display text-3xl font-black">Join the show!</h1>
      <p className="mt-2 text-center text-cream/80">Welcome, contestant. What shall we call you?</p>
      <form onSubmit={submit} className="mt-5 flex flex-col gap-3" noValidate>
        <label htmlFor="name" className="sr-only">
          Your name
        </label>
        <input
          id="name"
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            setErr(null);
          }}
          maxLength={24}
          autoComplete="given-name"
          placeholder="Your name"
          aria-invalid={!!err}
          aria-describedby={err ? "name-err" : undefined}
          className="paper w-full rounded-2xl px-5 py-4 text-center font-display text-2xl font-bold text-forest-dark placeholder:text-forest/40 focus:outline-4 focus:outline-gold"
        />
        {err && (
          <p id="name-err" role="alert" className="text-center text-sm text-[#ff9a91]">
            {err}
          </p>
        )}
        <button
          type="submit"
          disabled={busy}
          className="rounded-full bg-cranberry py-4 font-display text-2xl font-black text-cream shadow-[0_0_0_3px_#E5C583] active:translate-y-px disabled:opacity-60"
        >
          {busy ? "Signing you in…" : "Count me in!"}
        </button>
      </form>
      <p className="mt-4 text-center text-xs text-cream/60">Room {code}</p>
    </Card>
  );
}

function PlayerView({ room, players, me }: { room: Room; players: Player[]; me: Player }) {
  const s = room.state;
  const step = currentStep(s);
  const team = s.teamsLocked ? (s.teams.find((t) => t.playerIds.includes(me.id)) ?? null) : null;
  const byId = new Map(players.map((p) => [p.id, p.name]));

  return (
    <div className="flex w-full flex-col gap-4">
      <AnimatePresence mode="wait">
        {!team ? (
          <Card key="wait">
            <div className="text-center">
              <PartyPopper className="mx-auto text-gold" size={44} />
              <h1 className="mt-3 font-display text-3xl font-black">You're in, {me.name}!</h1>
              <p className="mt-2 text-cream/85">Keep your eyes on the TV. Teams will be revealed shortly.</p>
              <p className="mt-4 text-sm text-gold">
                <Users className="mr-1 inline" size={16} /> {players.length} {players.length === 1 ? "contestant" : "contestants"} so far
              </p>
            </div>
          </Card>
        ) : (
          <motion.section
            key={team.id}
            initial={{ opacity: 0, scale: 0.85 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ type: "spring", stiffness: 180, damping: 16 }}
            className="overflow-hidden rounded-3xl border-[3px] border-gold"
          >
            <div className="flex flex-col items-center gap-2 px-6 py-6 text-center" style={{ background: team.color, color: team.fg }}>
              <span className="text-xs font-extrabold uppercase tracking-[0.3em]">{me.name}, you're on</span>
              <TeamIcon icon={team.icon} size={52} />
              <span className="font-display text-4xl font-black leading-tight">{team.name}</span>
            </div>
            <div className="bg-forest-dark/80 p-5">
              <p className="text-center text-xs font-bold uppercase tracking-[0.2em] text-gold">Meet your teammates!</p>
              <ul className="mt-3 flex flex-wrap justify-center gap-2">
                {team.playerIds.map((pid) => (
                  <li key={pid} className={`rounded-full border-2 px-4 py-1.5 font-semibold ${pid === me.id ? "border-gold bg-gold/15" : "border-gold/40"}`}>
                    {byId.get(pid) ?? "Mystery guest"}
                    {pid === me.id && " (you)"}
                  </li>
                ))}
              </ul>
            </div>
          </motion.section>
        )}
      </AnimatePresence>
      {team && <StageInfo room={room} team={team} />}
      {team && <MiniLeaderboard room={room} team={team} />}
    </div>
  );
}

function StageInfo({ room, team }: { room: Room; team: Team }) {
  const s = room.state;
  const step = currentStep(s);
  const g = GAMES[step.round];
  const joker = team.jokerRound === step.round && step.round !== FINAL_ROUND;

  if (step.stage === "winner") return <WinnerCard room={room} team={team} />;
  if (step.stage === "finale-intro") {
    return (
      <Card>
        <p className="text-center text-xs font-bold uppercase tracking-[0.25em] text-gold">The Grand Finale</p>
        <p className="mt-2 text-center font-display text-3xl font-black leading-tight">Double points. Double the drama.</p>
        <p className="mt-2 text-center text-cream/80">Holiday Holler is worth twice as much. Everything to play for!</p>
      </Card>
    );
  }
  if (["lobby", "team-setup", "team-reveal"].includes(step.stage)) {
    return (
      <Card>
        <p className="text-center text-cream/85">Six games. One winner. Get your game face on!</p>
      </Card>
    );
  }
  if (step.stage === "results-entry") {
    return (
      <Card>
        <div className="flex items-center justify-center gap-3 font-display text-xl font-black">
          <Gavel className="text-gold" /> The judges are conferring…
        </div>
      </Card>
    );
  }
  return (
    <Card>
      <div className="text-xs font-bold uppercase tracking-[0.2em] text-gold">
        {step.round === FINAL_ROUND ? "Grand Finale · Double points" : `Round ${step.round + 1} of ${ROUND_COUNT}`}
      </div>
      <h2 className="mt-1 font-display text-3xl font-black">{g.title}</h2>
      <p className="text-cream/80">{g.tagline}</p>
      <p className="mt-3 flex items-center gap-2 text-sm font-semibold text-gold">
        <Users size={16} /> {g.who}
      </p>
      {joker && (
        <p className="mt-2 flex items-center gap-2 rounded-full bg-cranberry px-3 py-1.5 text-sm font-bold">
          <Sparkles size={16} className="text-gold" /> Your team played its Joker: double points!
        </p>
      )}
      {["instructions", "play"].includes(step.stage) && (
        <ol className="mt-4 space-y-2">
          {g.steps.map((st, i) => (
            <li key={i} className="flex gap-3">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gold text-sm font-black text-forest-dark">{i + 1}</span>
              <span>{st}</span>
            </li>
          ))}
          {g.rules.map((r) => (
            <li key={r} className="flex gap-3 text-sm text-cream/80">
              <Star size={14} className="mt-1 shrink-0 fill-gold text-gold" /> {r}
            </li>
          ))}
        </ol>
      )}
      {step.stage === "play" && s.activeTeamId === team.id && (
        <motion.p animate={{ scale: [1, 1.05, 1] }} transition={{ repeat: Infinity, duration: 1 }} className="mt-4 rounded-2xl bg-gold py-3 text-center font-display text-2xl font-black text-forest-dark">
          You're up! Ready, steady, GO!
        </motion.p>
      )}
    </Card>
  );
}

function MiniLeaderboard({ room, team }: { room: Room; team: Team }) {
  const last = lastConfirmedRound(room.state);
  if (last < 0) return null;
  const s = room.state;
  // Respect a secret finale: hide the final standings until the reveal.
  const visibleThrough = s.secretFinale && last === FINAL_ROUND && !s.winnerRevealed ? FINAL_ROUND - 1 : last;
  if (visibleThrough < 0) return null;
  const rows = standings(room.state, visibleThrough);
  return (
    <Card>
      <h2 className="text-center font-display text-xl font-black">Leaderboard</h2>
      <p className="text-center text-xs text-cream/60">After round {visibleThrough + 1} of {ROUND_COUNT}</p>
      <ul className="mt-3 flex flex-col gap-2">
        {rows.map((r) => (
          <li
            key={r.team.id}
            className={`flex items-center gap-3 rounded-2xl border-2 px-3 py-2 ${r.team.id === team.id ? "border-gold bg-gold/10" : "border-gold/25"}`}
          >
            <span className="w-6 text-center font-display text-lg font-black">{r.rank}</span>
            <span className="flex h-8 w-8 items-center justify-center rounded-full" style={{ background: r.team.color, color: r.team.fg }}>
              <TeamIcon icon={r.team.icon} size={16} />
            </span>
            <span className="flex-1 truncate font-semibold">{r.team.name}</span>
            <span className="tabular font-display text-lg font-black text-gold">{formatPoints(r.total)}</span>
          </li>
        ))}
      </ul>
    </Card>
  );
}

function WinnerCard({ room, team }: { room: Room; team: Team }) {
  const { champions } = championOf(room);
  const won = champions.some((c) => c.id === team.id);
  const revealed = room.state.winnerRevealed;
  useEffect(() => {
    if (revealed && won) {
      const t = setTimeout(() => celebrate(false), 1800);
      return () => clearTimeout(t);
    }
  }, [revealed, won]);
  if (!revealed)
    return (
      <Card>
        <p className="text-center font-display text-2xl font-black">And your Christmas champions are…</p>
        <p className="mt-2 text-center text-cream/70">Eyes on the TV!</p>
      </Card>
    );
  const joint = champions.length > 1;
  return (
    <Card>
      <div className="text-center">
        <Crown className={`mx-auto ${won ? "fill-gold text-gold" : "text-gold"}`} size={48} />
        <p className="mt-2 font-display text-3xl font-black">
          {won ? (joint ? "You're joint Christmas champions!" : "You're the Christmas champions!") : `${champions.map((c) => c.name).join(" & ")} ${joint ? "are joint champions!" : "are the champions!"}`}
        </p>
        {!won && <p className="mt-2 text-cream/80">Hold your head high. There's always next Christmas.</p>}
      </div>
    </Card>
  );
}
