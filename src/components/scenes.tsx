"use client";

import { AnimatePresence, motion } from "motion/react";
import { QRCodeSVG } from "qrcode.react";
import { Check, ChevronDown, ChevronUp, Crown, Equal, Gavel, Lock, Sparkles, Star, Users } from "lucide-react";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { FINAL_ROUND, GAMES, ROUND_COUNT } from "@/lib/games";
import {
  currentStep,
  formatSeconds,
  formatValue,
  joinUrl,
  scoreRound,
  standings,
  teamSizes,
  timerElapsed,
  type Standing,
} from "@/lib/logic";
import type { Player, Room, Team } from "@/lib/types";
import { useNow } from "@/lib/useRoom";
import { celebrate } from "./confetti";
import { Plaque, RedPill, Ribbon, Scene, ShowHeader, Sparkle, TeamIcon } from "./decor";

export interface SceneProps {
  room: Room;
  players: Player[];
}

const fade = {
  initial: { opacity: 0, y: 24 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -24 },
  transition: { duration: 0.5, ease: [0.2, 0.8, 0.2, 1] as const },
};

export function SceneRouter({ room, players }: SceneProps) {
  const step = currentStep(room.state);
  const key = `${step.stage}-${step.round}`;
  let body: ReactNode;
  switch (step.stage) {
    case "lobby":
      body = <LobbyScene room={room} players={players} />;
      break;
    case "team-setup":
      body = <ShuffleScene room={room} players={players} />;
      break;
    case "team-reveal":
      body = <TeamRevealScene room={room} players={players} />;
      break;
    case "overview":
      body = <OverviewScene room={room} round={step.round} />;
      break;
    case "round-intro":
      body = <RoundIntroScene round={step.round} />;
      break;
    case "instructions":
      body = <InstructionsScene room={room} round={step.round} />;
      break;
    case "play":
      body = <PlayScene room={room} round={step.round} />;
      break;
    case "results-entry":
      body = <JudgesScene round={step.round} />;
      break;
    case "round-results":
      body = <RoundResultsScene room={room} round={step.round} />;
      break;
    case "leaderboard":
      body = <LeaderboardScene room={room} round={step.round} />;
      break;
    case "final-standings":
      body = <LeaderboardScene room={room} round={step.round} final />;
      break;
    case "winner":
      body = <WinnerScene room={room} players={players} />;
      break;
  }
  return (
    <AnimatePresence mode="wait">
      <motion.div key={key} className="absolute inset-0" {...fade}>
        {body}
      </motion.div>
    </AnimatePresence>
  );
}

/* ---------------- Welcome ---------------- */

export function WelcomeScene({ year, children }: { year: string; children?: ReactNode }) {
  return (
    <div className="velvet absolute inset-0 overflow-hidden">
      <Curtains />
      <Scene snow sprigs>
        <div className="flex flex-1 flex-col items-center justify-center">
          <motion.div
            initial={{ scale: 0.92, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.9, ease: [0.2, 0.8, 0.2, 1] }}
            className="relative flex flex-col items-center"
          >
            <Sparkle size={70} className="twinkle absolute -left-48 top-10" />
            <Sparkle size={100} className="twinkle absolute -left-64 top-64" style={{ animationDelay: "-1.2s" }} />
            <Sparkle size={70} className="twinkle absolute -right-48 top-10" style={{ animationDelay: "-0.6s" }} />
            <Sparkle size={100} className="twinkle absolute -right-64 top-64" style={{ animationDelay: "-2s" }} />
            <OrnatePlaque>
              <div className="font-display text-[42px] font-semibold uppercase tracking-[0.34em] text-forest">The Great</div>
              <div className="font-display text-[150px] font-black uppercase leading-[0.9] text-forest">Christmas</div>
            </OrnatePlaque>
            <div
              className="-mt-6 rounded-full bg-cranberry px-28 py-5 font-display text-[110px] font-black uppercase leading-none tracking-[0.04em] text-cream title-shadow"
              style={{ boxShadow: "0 0 0 5px #E5C583, 0 0 0 9px rgba(8,31,25,.7), 0 18px 40px rgba(0,0,0,.45)" }}
            >
              Game Show
            </div>
            <div className="mt-10 font-display text-[44px] italic text-gold">Six games. One winner.</div>
            {children}
            <div className="mt-8 flex items-center gap-4 text-[24px] font-bold uppercase tracking-[0.3em] text-cream/80">
              <Star size={18} className="fill-gold text-gold" /> Christmas Special · {year} <Star size={18} className="fill-gold text-gold" />
            </div>
          </motion.div>
        </div>
      </Scene>
    </div>
  );
}

function OrnatePlaque({ children }: { children: ReactNode }) {
  return (
    <div className="relative h-[360px] w-[1060px]">
      <svg className="absolute inset-0" viewBox="0 0 1060 360" width={1060} height={360} aria-hidden>
        <path
          d="M70,90 L330,90 Q430,14 530,14 Q630,14 730,90 L990,90 A44,44 0 0 0 1034,134 L1034,300 A44,44 0 0 0 990,344 L70,344 A44,44 0 0 0 26,300 L26,134 A44,44 0 0 0 70,90 Z"
          fill="#F4E3BF"
          stroke="#E5C583"
          strokeWidth={8}
        />
        <path
          d="M80,104 L336,104 Q432,30 530,30 Q628,30 724,104 L980,104 A34,34 0 0 0 1018,140 L1018,294 A34,34 0 0 0 980,330 L80,330 A34,34 0 0 0 42,294 L42,140 A34,34 0 0 0 80,104 Z"
          fill="none"
          stroke="#b98a3e"
          strokeWidth={2.5}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center pt-12">{children}</div>
    </div>
  );
}

function Curtains() {
  const drape = (side: "left" | "right") => (
    <div
      className="absolute top-0 z-10 h-full w-[150px]"
      style={{
        [side]: 0,
        background:
          "repeating-linear-gradient(90deg, #8e2a25 0 14px, #b83c36 14px 34px, #a1322d 34px 46px, #7a221e 46px 52px)",
        boxShadow: side === "left" ? "inset -18px 0 30px rgba(0,0,0,.45)" : "inset 18px 0 30px rgba(0,0,0,.45)",
        clipPath: side === "left" ? "polygon(0 0,100% 0,62% 55%,100% 100%,0 100%)" : "polygon(0 0,100% 0,100% 100%,0 100%,38% 55%)",
      }}
      aria-hidden
    />
  );
  return (
    <>
      {drape("left")}
      {drape("right")}
    </>
  );
}

/* ---------------- Lobby ---------------- */

function LobbyScene({ room, players }: SceneProps) {
  const url = joinUrl(room.code);
  const locked = room.state.lobbyLocked;
  const cols = players.length > 16 ? 3 : 2;
  return (
    <Scene>
      <ShowHeader />
      <div className="mt-6">
        <Plaque className="text-[64px] leading-tight">Meet the Contestants</Plaque>
      </div>
      <div className="mt-10 grid flex-1 grid-cols-[400px_330px_1fr] items-start gap-10 px-6">
        <div className="flex flex-col items-center">
          <div className="paper rounded-[28px] p-6" style={{ boxShadow: "0 0 0 8px #B83C36, 0 0 0 12px #E5C583, 0 16px 40px rgba(0,0,0,.45)" }}>
            <QRCodeSVG value={url} size={300} bgColor="transparent" fgColor="#081F19" level="M" />
          </div>
          <Ribbon className="-mt-4 text-[30px]">{locked ? "Doors closed!" : "Join the show!"}</Ribbon>
        </div>
        <ol className="flex flex-col divide-y-2 divide-gold/30 border-x-2 border-gold/30 px-8">
          {["Scan the QR code", "Enter your name", "Watch your name appear!"].map((t, i) => (
            <li key={t} className="flex items-center gap-5 py-7">
              <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-gold font-display text-[36px] font-black text-forest-dark">
                {i + 1}
              </span>
              <span className="text-[27px] font-extrabold uppercase leading-tight tracking-wide">{t}</span>
            </li>
          ))}
          <li className="py-6 text-center text-[20px] text-cream/75">
            or visit <span className="font-bold text-gold">{url.replace(/^https?:\/\//, "")}</span>
          </li>
        </ol>
        <div className="flex flex-col items-center">
          <Ribbon className="text-[30px]">Live Contestants</Ribbon>
          {players.length === 0 ? (
            <p className="mt-16 font-display text-[40px] italic text-cream/70">Waiting for our first contestant…</p>
          ) : (
            <div className={`mt-7 grid w-full gap-4 ${cols === 3 ? "grid-cols-3" : "grid-cols-2"}`}>
              <AnimatePresence>
                {players.map((p) => (
                  <motion.div
                    key={p.id}
                    layout
                    initial={{ opacity: 0, scale: 0.6, y: 20 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.6 }}
                    transition={{ type: "spring", stiffness: 380, damping: 24 }}
                    className={`flex items-center gap-4 rounded-full border-[3px] border-gold bg-forest-dark/60 px-6 py-2.5 ${cols === 3 ? "text-[24px]" : "text-[30px]"} font-bold`}
                  >
                    <Users className="shrink-0 text-gold" size={cols === 3 ? 22 : 28} />
                    <span className="truncate">{p.name}</span>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          )}
        </div>
      </div>
      <div className="-mx-[70px] -mb-[70px] flex h-[120px] items-center justify-center gap-10 border-t-4 border-gold bg-cranberry">
        <span className="rounded-xl border-[3px] border-gold bg-forest-dark px-6 py-2 text-[28px] font-extrabold uppercase tracking-wider">Room code</span>
        <div className="flex gap-3">
          {room.code.split("").map((c, i) => (
            <span key={i} className="paper flex h-[78px] w-[68px] items-center justify-center rounded-xl font-display text-[54px] font-black text-forest-dark">
              {c}
            </span>
          ))}
        </div>
        <span className="h-16 w-[3px] bg-gold/70" />
        <span className="flex items-center gap-4 text-[34px] font-extrabold uppercase tracking-wide">
          {locked ? <Lock className="text-gold" size={36} /> : <Users className="text-gold" size={40} />}
          <motion.span key={players.length} initial={{ scale: 1.4 }} animate={{ scale: 1 }} className="tabular text-gold">
            {players.length}
          </motion.span>
          {players.length === 1 ? "contestant" : "contestants"} joined
        </span>
      </div>
    </Scene>
  );
}

/* ---------------- Team setup / shuffle ---------------- */

function ShuffleScene({ room, players }: SceneProps) {
  const n = players.length;
  const t = room.state.teamCount;
  const sizes = teamSizes(n, t);
  const now = useNow(true, 140);
  const names = players.map((p) => p.name);
  const ready = room.state.teams.length > 0;
  return (
    <Scene>
      <ShowHeader />
      <div className="mt-6">
        <Plaque className="text-[64px] leading-tight">The Great Christmas Shuffle</Plaque>
      </div>
      <div className="flex flex-1 flex-col items-center justify-center gap-10">
        <div className="flex items-end gap-16 font-display">
          <Stat value={n} label={n === 1 ? "contestant" : "contestants"} />
          <span className="pb-16 text-[60px] text-gold">→</span>
          <Stat value={t} label="teams" />
        </div>
        <div className="flex gap-4">
          {sizes.map((s, i) => (
            <span key={i} className="rounded-full border-[3px] border-gold px-6 py-2 text-[26px] font-bold">
              Team of {s}
            </span>
          ))}
        </div>
        <div className="h-[90px] font-display text-[64px] italic text-gold">
          {ready ? "The teams are ready…" : names.length ? names[Math.floor(now / 140) % names.length] : "Shuffling…"}
        </div>
      </div>
    </Scene>
  );
}

function Stat({ value, label }: { value: number; label: string }) {
  return (
    <div className="flex flex-col items-center">
      <span className="tabular text-[220px] font-black leading-none text-cream title-shadow">{value}</span>
      <span className="mt-2 font-sans text-[30px] font-extrabold uppercase tracking-[0.25em] text-gold">{label}</span>
    </div>
  );
}

/* ---------------- Team reveal ---------------- */

function TeamRevealScene({ room, players }: SceneProps) {
  const teams = room.state.teams;
  const byId = new Map(players.map((p) => [p.id, p]));
  const big = teams.length <= 3;
  return (
    <Scene>
      <ShowHeader />
      <div className="mt-6">
        <Plaque className="text-[64px] leading-tight">Meet Your Teams</Plaque>
      </div>
      <div className="mt-10 grid flex-1 items-start gap-6 px-4" style={{ gridTemplateColumns: `repeat(${teams.length}, minmax(0, 1fr))` }}>
        {teams.map((team, ti) => (
          <motion.div
            key={team.id}
            initial={{ opacity: 0, y: 60, rotateX: -40 }}
            animate={{ opacity: 1, y: 0, rotateX: 0 }}
            transition={{ delay: ti * 0.9, duration: 0.7, ease: [0.2, 0.8, 0.2, 1] }}
            className="flex flex-col overflow-hidden rounded-[26px] border-[3px] border-gold bg-forest-dark/55"
          >
            <div className="flex flex-col items-center gap-3 py-6" style={{ background: team.color, color: team.fg }}>
              <TeamIcon icon={team.icon} size={big ? 64 : 48} />
              <span className={`text-center font-display font-black leading-tight ${big ? "text-[44px]" : "text-[30px]"}`}>{team.name}</span>
            </div>
            <ul className="flex flex-1 flex-col gap-3 p-6">
              {team.playerIds.map((pid, pi) => (
                <motion.li
                  key={pid}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: ti * 0.9 + 0.5 + pi * 0.18 }}
                  className={`truncate rounded-full border-2 border-gold/60 px-5 py-2 text-center font-bold ${big ? "text-[32px]" : "text-[24px]"}`}
                >
                  {byId.get(pid)?.name ?? "Mystery guest"}
                </motion.li>
              ))}
            </ul>
          </motion.div>
        ))}
      </div>
    </Scene>
  );
}

/* ---------------- Championship overview ---------------- */

function OverviewScene({ room, round }: { room: Room; round: number }) {
  const state = room.state;
  return (
    <Scene>
      <ShowHeader />
      <div className="mt-6">
        <Plaque className="text-[60px] leading-tight">Six Games. One Winner.</Plaque>
      </div>
      <div className="mt-12 grid flex-1 grid-cols-3 grid-rows-2 gap-8 px-8 pb-6">
        {GAMES.map((g, i) => {
          const done = !!state.results[i]?.confirmed && i < round;
          const current = i === round;
          const winners = done
            ? scoreRound(state, i)
                .filter((s) => s.place === 1)
                .map((s) => state.teams.find((t) => t.id === s.teamId)!)
            : [];
          return (
            <motion.div
              key={g.id}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: current ? 1.04 : 1 }}
              transition={{ delay: i * 0.08 }}
              className={`relative flex flex-col justify-between rounded-[24px] border-[3px] p-7 ${
                current ? "border-gold bg-cranberry" : done ? "border-gold/40 bg-forest-dark/50 opacity-80" : "border-gold/60 bg-forest-mid/60"
              }`}
              style={current ? { boxShadow: "0 0 0 6px rgba(229,197,131,.35), 0 20px 40px rgba(0,0,0,.4)" } : undefined}
            >
              <div className="flex items-start justify-between">
                <span className={`flex h-[74px] w-[74px] items-center justify-center rounded-full font-display text-[40px] font-black ${current ? "bg-cream text-cranberry" : "bg-gold text-forest-dark"}`}>
                  {done ? <Check size={40} strokeWidth={3} /> : i + 1}
                </span>
                {i === FINAL_ROUND && <RedPill className="px-5 py-1 text-[20px]">Double points</RedPill>}
                {current && i !== FINAL_ROUND && (
                  <span className="rounded-full bg-cream px-4 py-1 text-[18px] font-extrabold uppercase tracking-wider text-cranberry">Up next</span>
                )}
              </div>
              <div>
                <div className="font-display text-[46px] font-black leading-tight">{g.title}</div>
                <div className="mt-1 text-[22px] text-cream/80">{g.who}</div>
              </div>
              {done && winners.length > 0 && (
                <div className="flex items-center gap-2 text-[20px] font-bold text-gold">
                  <Crown size={22} /> {winners.map((w) => w.name).join(" & ")}
                </div>
              )}
            </motion.div>
          );
        })}
      </div>
    </Scene>
  );
}

/* ---------------- Round intro ---------------- */

function RoundIntroScene({ round }: { round: number }) {
  const g = GAMES[round];
  const final = round === FINAL_ROUND;
  return (
    <Scene>
      <ShowHeader />
      <div className="flex flex-1 flex-col items-center justify-center text-center">
        <motion.div initial={{ opacity: 0, y: -30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
          <Ribbon className="text-[36px]">{final ? "The Grand Finale" : `Round ${round + 1} of ${ROUND_COUNT}`}</Ribbon>
        </motion.div>
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.6 }} className="mt-10 font-display text-[40px] italic text-gold">
          Your next challenge…
        </motion.div>
        <motion.h1
          initial={{ opacity: 0, scale: 0.7 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 1.1, type: "spring", stiffness: 160, damping: 14 }}
          className="mt-4 flex items-center gap-10 font-display text-[190px] font-black leading-none text-cream title-shadow"
        >
          <Sparkle size={80} className="twinkle" />
          {g.title}
          <Sparkle size={80} className="twinkle" style={{ animationDelay: "-1.4s" }} />
        </motion.h1>
        <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.8 }} className="mt-8 text-[38px] font-semibold text-cream/85">
          {g.tagline}
        </motion.p>
        {final && (
          <motion.div initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 2.4 }} className="mt-12">
            <RedPill className="px-12 py-3 text-[40px]">Double points. Double the drama.</RedPill>
          </motion.div>
        )}
      </div>
    </Scene>
  );
}

/* ---------------- Instructions ---------------- */

function InstructionsScene({ room, round }: { room: Room; round: number }) {
  const g = GAMES[round];
  const jokers = room.state.teams.filter((t) => t.jokerRound === round && round !== FINAL_ROUND);
  return (
    <Scene>
      <div className="flex items-center justify-between px-6">
        <Ribbon className="text-[28px]">{round === FINAL_ROUND ? "Grand Finale · Double points" : `Round ${round + 1} of ${ROUND_COUNT}`}</Ribbon>
        <span className="flex items-center gap-3 rounded-full border-[3px] border-gold px-6 py-2 text-[26px] font-bold">
          <Users className="text-gold" size={28} /> {g.who}
        </span>
      </div>
      <h1 className="mt-6 text-center font-display text-[110px] font-black leading-none title-shadow">{g.title}</h1>
      <div className="mt-10 grid flex-1 grid-cols-[1.5fr_1fr] gap-12 px-6">
        <ol className="flex flex-col gap-7">
          {g.steps.map((s, i) => (
            <motion.li
              key={i}
              initial={{ opacity: 0, x: -30 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.3 + i * 0.35 }}
              className="flex items-start gap-6"
            >
              <span className="flex h-[72px] w-[72px] shrink-0 items-center justify-center rounded-full bg-gold font-display text-[40px] font-black text-forest-dark">{i + 1}</span>
              <span className="pt-2 text-[40px] font-semibold leading-snug">{s}</span>
            </motion.li>
          ))}
        </ol>
        <div className="flex flex-col gap-6">
          <div className="paper rounded-[24px] p-8 text-forest-dark" style={{ boxShadow: "0 0 0 4px #E5C583, 0 14px 30px rgba(0,0,0,.4)" }}>
            <div className="font-display text-[34px] font-black uppercase tracking-wide text-cranberry">You'll need</div>
            <ul className="mt-3 space-y-2 text-[28px] font-semibold">
              {g.kit.map((k) => (
                <li key={k} className="flex gap-3">
                  <Star size={22} className="mt-2 shrink-0 fill-gold-deep text-gold-deep" /> {k}
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-[24px] border-[3px] border-gold/60 p-8">
            <div className="font-display text-[34px] font-black uppercase tracking-wide text-gold">House rules</div>
            <ul className="mt-3 space-y-2 text-[27px]">
              {g.rules.map((k) => (
                <li key={k}>· {k}</li>
              ))}
            </ul>
          </div>
          {jokers.length > 0 && (
            <div className="flex items-center gap-4 rounded-full bg-cranberry px-6 py-3 text-[26px] font-extrabold" style={{ boxShadow: "inset 0 0 0 3px #E5C583" }}>
              <Sparkles className="text-gold" /> Joker played: {jokers.map((j) => j.name).join(", ")}
            </div>
          )}
        </div>
      </div>
    </Scene>
  );
}

/* ---------------- Play ---------------- */

function PlayScene({ room, round }: { room: Room; round: number }) {
  const g = GAMES[round];
  const t = room.state.timer;
  const now = useNow(true, 50);
  const team = room.state.teams.find((x) => x.id === room.state.activeTeamId) ?? null;
  const countdown = t.running && t.startedAt !== null && now < t.startedAt ? Math.ceil((t.startedAt - now) / 1000) : null;
  const justStarted = t.running && t.startedAt !== null && now >= t.startedAt && now - t.startedAt < 900;
  const elapsed = timerElapsed(t, now);
  const limit = g.limitSeconds * 1000;
  const over = limit > 0 && elapsed > limit;
  return (
    <Scene>
      <div className="flex items-center justify-between px-6">
        <Ribbon className="text-[28px]">{round === FINAL_ROUND ? "Grand Finale" : `Round ${round + 1} of ${ROUND_COUNT}`}</Ribbon>
        <span className="font-display text-[48px] font-black">{g.title}</span>
      </div>
      <div className="flex flex-1 flex-col items-center justify-center">
        {team ? (
          <div className="flex items-center gap-6">
            <span className="text-[34px] font-extrabold uppercase tracking-[0.25em] text-gold">Up now</span>
            <TeamChip team={team} size="lg" />
          </div>
        ) : (
          <span className="text-[34px] font-extrabold uppercase tracking-[0.25em] text-gold">Ready, steady…</span>
        )}
        {g.limitSeconds > 0 ? (
          <>
            <div className={`tabular mt-6 font-display text-[330px] font-black leading-none title-shadow ${over ? "text-cranberry" : "text-cream"}`}>
              {formatSeconds(elapsed)}
            </div>
            <div className="mt-6 h-5 w-[900px] overflow-hidden rounded-full border-2 border-gold/70 bg-forest-dark">
              <div className="h-full bg-gold transition-[width] duration-100" style={{ width: `${Math.min(100, (elapsed / limit) * 100)}%` }} />
            </div>
            <div className="mt-4 text-[26px] text-cream/75">{over ? "Over time! Finish up…" : `Time limit ${g.limitSeconds} seconds`}</div>
          </>
        ) : (
          <div className="mt-10 font-display text-[200px] font-black leading-none text-cream title-shadow">One breath!</div>
        )}
      </div>
      <AnimatePresence>
        {(countdown !== null || justStarted) && (
          <motion.div
            key={countdown ?? "go"}
            initial={{ scale: 2.2, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.6, opacity: 0 }}
            transition={{ duration: 0.35 }}
            className="absolute inset-0 flex items-center justify-center bg-forest-dark/80"
          >
            <span className={`font-display font-black title-shadow ${countdown !== null ? "text-[520px] text-gold" : "text-[360px] text-cranberry"}`}>
              {countdown ?? "GO!"}
            </span>
          </motion.div>
        )}
      </AnimatePresence>
    </Scene>
  );
}

/* ---------------- Judges ---------------- */

function JudgesScene({ round }: { round: number }) {
  return (
    <Scene>
      <ShowHeader />
      <div className="flex flex-1 flex-col items-center justify-center text-center">
        <motion.div animate={{ rotate: [-12, 12, -12] }} transition={{ repeat: Infinity, duration: 1.6 }}>
          <Gavel size={160} className="text-gold" />
        </motion.div>
        <h1 className="mt-10 font-display text-[110px] font-black title-shadow">The judges are conferring…</h1>
        <p className="mt-4 text-[36px] text-cream/80">{GAMES[round].title} results coming up</p>
      </div>
    </Scene>
  );
}

/* ---------------- Round results ---------------- */

function RoundResultsScene({ room, round }: { room: Room; round: number }) {
  const scores = scoreRound(room.state, round).sort((a, b) => (a.place ?? 99) - (b.place ?? 99));
  const teams = new Map(room.state.teams.map((t) => [t.id, t]));
  const rowH = Math.min(130, 620 / Math.max(scores.length, 1));
  return (
    <Scene>
      <ShowHeader />
      <div className="mt-6">
        <Plaque className="text-[60px] leading-tight">The Results Are In!</Plaque>
      </div>
      <div className="mt-3 text-center font-display text-[34px] italic text-gold">
        {GAMES[round].title}
        {round === FINAL_ROUND && " · Double points"}
      </div>
      <div className="mt-6 flex flex-1 flex-col justify-center gap-4 px-10">
        {scores.map((s, i) => {
          const team = teams.get(s.teamId)!;
          return (
            <motion.div
              key={s.teamId}
              initial={{ opacity: 0, x: 120 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: (scores.length - 1 - i) * 0.7 + 0.3, type: "spring", stiffness: 140, damping: 18 }}
              className={`flex items-center gap-8 rounded-[22px] border-[3px] border-gold px-8 ${s.place === 1 ? "bg-cranberry" : "bg-forest-mid/70"}`}
              style={{ height: rowH }}
            >
              <span className="paper flex h-[78px] w-[78px] items-center justify-center rounded-2xl font-display text-[46px] font-black text-forest-dark">
                {s.place ?? "–"}
              </span>
              <span className="flex h-[78px] w-[78px] items-center justify-center rounded-2xl" style={{ background: team.color, color: team.fg }}>
                <TeamIcon icon={team.icon} size={44} />
              </span>
              <span className="flex-1 truncate font-display text-[48px] font-black">{team.name}</span>
              <span className="tabular text-[38px] font-bold text-cream/85">{formatValue(s.value, round)}</span>
              {s.multiplier > 1 && (
                <span className="rounded-full bg-gold px-4 py-1 text-[22px] font-extrabold uppercase text-forest-dark">{s.joker ? "Joker ×2" : "×2"}</span>
              )}
              <span className="paper min-w-[150px] rounded-full px-6 py-2 text-center font-display text-[48px] font-black text-cranberry">+{s.points}</span>
            </motion.div>
          );
        })}
      </div>
    </Scene>
  );
}

/* ---------------- Leaderboard ---------------- */

export function LeaderboardScene({ room, round, final = false }: { room: Room; round: number; final?: boolean }) {
  const rows = standings(room.state, round);
  const gap = 18;
  const rowH = Math.min(132, (640 - gap * (rows.length - 1)) / Math.max(rows.length, 1));
  return (
    <Scene>
      <div className="flex flex-col items-center">
        <div className="flex items-center gap-5 font-display text-[30px] font-semibold uppercase tracking-[0.32em]">
          <span className="h-[2px] w-24 bg-gold/70" /> The Great Christmas <span className="h-[2px] w-24 bg-gold/70" />
        </div>
        <RedPill className="mt-3 px-10 py-1.5 text-[34px]">Game Show</RedPill>
        <h1 className="mt-2 flex items-center gap-10 font-display text-[124px] font-black uppercase leading-none title-shadow">
          <Sparkle size={56} className="twinkle" />
          {final ? "Final Standings" : "Leaderboard"}
          <Sparkle size={56} className="twinkle" style={{ animationDelay: "-1.5s" }} />
        </h1>
      </div>
      <div className="mt-8 flex flex-1 flex-col px-4" style={{ gap }}>
        {rows.map((r, i) => (
          <LeaderRow key={r.team.id} s={r} height={rowH} delay={(rows.length - 1 - i) * 0.45 + 0.2} leader={r.rank === 1} />
        ))}
      </div>
      <div className="mt-6 flex items-center justify-center gap-6">
        <span className="h-[2px] w-60 bg-gold/60" />
        <span className="paper rounded-full px-12 py-2 text-[26px] font-extrabold uppercase tracking-[0.28em] text-forest">
          {final ? "And your Christmas champions are…" : `After round ${round + 1} of ${ROUND_COUNT} · It's all to play for!`}
        </span>
        <span className="h-[2px] w-60 bg-gold/60" />
      </div>
    </Scene>
  );
}

function LeaderRow({ s, height, delay, leader }: { s: Standing; height: number; delay: number; leader: boolean }) {
  const team = s.team;
  return (
    <motion.div
      initial={{ opacity: 0, y: 40 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, type: "spring", stiffness: 150, damping: 18 }}
      className={`flex items-center overflow-hidden rounded-[22px] border-[3px] border-gold ${leader ? "bg-cranberry" : "bg-forest-mid/80"}`}
      style={{ height, boxShadow: leader ? "0 0 30px rgba(229,197,131,.35)" : undefined }}
    >
      <div className="relative z-10 ml-5 flex h-[76%] items-center">
        <span
          className="paper flex h-full items-center justify-center pl-6 pr-10 font-display font-black text-forest-dark"
          style={{ fontSize: height * 0.52, clipPath: "polygon(0 0, 78% 0, 100% 50%, 78% 100%, 0 100%)", minWidth: height * 1.05 }}
        >
          {s.rank}
        </span>
      </div>
      <div
        className="-ml-6 flex h-full items-center justify-center pl-12 pr-14"
        style={{ background: team.color, color: team.fg, clipPath: "polygon(0 0, 82% 0, 100% 50%, 82% 100%, 0 100%)" }}
      >
        <TeamIcon icon={team.icon} size={height * 0.46} />
      </div>
      <span className="ml-6 flex-1 truncate font-display font-black" style={{ fontSize: Math.min(56, height * 0.44) }}>
        {team.name}
      </span>
      <div className="flex items-center gap-3">
        {leader && <Laurel />}
        <span className="paper tabular rounded-full px-10 py-1 text-center font-display font-black text-cranberry" style={{ fontSize: Math.min(58, height * 0.46), minWidth: 190 }}>
          {s.total}
        </span>
        {leader && <Laurel flip />}
      </div>
      <span className="mx-8 flex items-center justify-center rounded-2xl border-[3px] border-gold/70 bg-forest-dark/70" style={{ width: height * 0.62, height: height * 0.62 }}>
        {s.movement === "up" && <ChevronUp size={height * 0.5} strokeWidth={3.5} className="text-[#7fcf7a]" />}
        {s.movement === "down" && <ChevronDown size={height * 0.5} strokeWidth={3.5} className="text-[#ff6b5e]" />}
        {(s.movement === "same" || s.movement === "new") && <Equal size={height * 0.42} strokeWidth={3.5} className="text-cream" />}
      </span>
    </motion.div>
  );
}

function Laurel({ flip = false }: { flip?: boolean }) {
  return (
    <svg width="34" height="60" viewBox="0 0 34 60" style={{ transform: flip ? "scaleX(-1)" : undefined }} aria-hidden>
      <path d="M26 58 C6 46 4 22 14 4" stroke="#E5C583" strokeWidth="2.5" fill="none" />
      {[10, 20, 30, 40, 50].map((y, i) => (
        <ellipse key={y} cx={10 + i * 0.6} cy={y} rx="7" ry="3.6" transform={`rotate(-40 ${10 + i * 0.6} ${y})`} fill="#E5C583" />
      ))}
    </svg>
  );
}

/* ---------------- Winner ---------------- */

export function championOf(room: Room): { champions: Team[]; tie: Team[] } {
  const rows = standings(room.state, FINAL_ROUND);
  const top = rows.filter((r) => r.rank === 1).map((r) => r.team);
  if (top.length > 1 && room.state.tiebreakWinnerId) {
    const w = top.find((t) => t.id === room.state.tiebreakWinnerId);
    if (w) return { champions: [w], tie: [] };
  }
  return top.length > 1 ? { champions: [], tie: top } : { champions: top, tie: [] };
}

function WinnerScene({ room, players }: SceneProps) {
  const { champions, tie } = championOf(room);
  const revealed = room.state.winnerRevealed;
  const byId = new Map(players.map((p) => [p.id, p.name]));
  const totalsMap = useMemo(() => new Map(standings(room.state, FINAL_ROUND).map((s) => [s.team.id, s.total])), [room.state]);
  const champ = champions[0];
  const [fired, setFired] = useState(false);
  useEffect(() => {
    if (revealed && champ && !fired) {
      celebrate();
      setFired(true);
    }
    if (!revealed) setFired(false);
  }, [revealed, champ, fired]);

  return (
    <Scene>
      <ShowHeader />
      <div className="flex flex-1 flex-col items-center justify-center text-center">
        {!revealed ? (
          <motion.h1
            animate={{ scale: [1, 1.04, 1] }}
            transition={{ repeat: Infinity, duration: 1.2 }}
            className="font-display text-[120px] font-black leading-tight title-shadow"
          >
            And your Christmas
            <br />
            champions are…
          </motion.h1>
        ) : tie.length > 1 ? (
          <>
            <h1 className="font-display text-[130px] font-black title-shadow">It's a tie!</h1>
            <p className="mt-6 text-[40px] text-cream/85">Sudden death Snow Blower race between</p>
            <div className="mt-10 flex gap-8">
              {tie.map((t) => (
                <TeamChip key={t.id} team={t} size="lg" />
              ))}
            </div>
          </>
        ) : champ ? (
          <>
            <motion.div initial={{ scale: 0, rotate: -30 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 120, damping: 10 }}>
              <Crown size={150} className="fill-gold text-gold" />
            </motion.div>
            <motion.div
              initial={{ scale: 0.4, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.3, type: "spring", stiffness: 110, damping: 12 }}
              className="mt-6 flex items-center gap-8 rounded-full px-20 py-6"
              style={{ background: champ.color, color: champ.fg, boxShadow: "0 0 0 6px #E5C583, 0 0 0 11px rgba(8,31,25,.7), 0 0 80px rgba(229,197,131,.5)" }}
            >
              <TeamIcon icon={champ.icon} size={110} />
              <span className="font-display text-[130px] font-black leading-none">{champ.name}</span>
            </motion.div>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.2 }} className="mt-12 flex flex-wrap justify-center gap-4">
              {champ.playerIds.map((id) => (
                <span key={id} className="rounded-full border-[3px] border-gold bg-forest-dark/60 px-8 py-2 text-[40px] font-bold">
                  {byId.get(id) ?? "Mystery guest"}
                </span>
              ))}
            </motion.div>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.8 }} className="mt-10 font-display text-[44px] italic text-gold">
              Christmas Champions {room.state.year} · {totalsMap.get(champ.id)} points
            </motion.div>
          </>
        ) : null}
      </div>
    </Scene>
  );
}

export function TeamChip({ team, size = "md" }: { team: Team; size?: "md" | "lg" }) {
  const lg = size === "lg";
  return (
    <span
      className={`inline-flex items-center gap-4 rounded-full font-display font-black ${lg ? "px-10 py-3 text-[56px]" : "px-5 py-1.5 text-[26px]"}`}
      style={{ background: team.color, color: team.fg, boxShadow: "0 0 0 3px #E5C583" }}
    >
      <TeamIcon icon={team.icon} size={lg ? 52 : 24} />
      {team.name}
    </span>
  );
}
