"use client";

import { AnimatePresence, motion } from "motion/react";
import { QRCodeSVG } from "qrcode.react";
import { Check, ChevronDown, ChevronUp, Equal, Gavel, Lock, Sparkles, Star, TriangleAlert, Trophy, Users } from "lucide-react";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { FINAL_ROUND, GAMES, ROUND_COUNT } from "@/lib/games";
import {
  currentStep,
  formatMs,
  formatPoints,
  joinUrl,
  performanceLabel,
  scoreRound,
  standings,
  teamSizes,
  timerElapsed,
  type Standing,
} from "@/lib/logic";
import type { GameState, Player, Room, Team } from "@/lib/types";
import { useNow } from "@/lib/useRoom";
import { celebrate } from "./confetti";
import { GameIcon, Plaque, RedPill, Ribbon, Scene, ShowHeader, Sparkle, TeamIcon } from "./decor";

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
  const s = room.state;
  let key = `${step.stage}-${step.round}`;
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
      body = <OverviewScene state={s} round={step.round} />;
      break;
    case "finale-intro":
      body = <FinaleIntroScene />;
      break;
    case "round-intro":
      body = <RoundIntroScene round={step.round} />;
      break;
    case "instructions":
      body = <InstructionsScene state={s} round={step.round} />;
      break;
    case "play":
      body = <PlayScene state={s} round={step.round} />;
      break;
    case "results-entry":
      body = <JudgesScene round={step.round} />;
      break;
    case "round-results":
      body = <RoundResultsScene state={s} players={players} round={step.round} />;
      break;
    case "leaderboard":
      body = <LeaderboardScene state={s} round={step.round} />;
      break;
    case "final-standings":
      body = s.secretFinale ? <SealedScene /> : <LeaderboardScene state={s} round={step.round} final />;
      key += s.secretFinale ? "-sealed" : "";
      break;
    case "winner":
      body =
        s.winnerRevealed && s.winnerView === "standings" ? (
          <LeaderboardScene state={s} round={FINAL_ROUND} final title="Final Results" />
        ) : (
          <WinnerScene room={room} players={players} />
        );
      key += s.winnerView;
      break;
  }
  return (
    <>
      <AnimatePresence mode="wait">
        <motion.div key={key} className="absolute inset-0" {...fade}>
          {body}
        </motion.div>
      </AnimatePresence>
      {s.demo && (
        <span className="absolute left-1/2 top-[34px] z-20 -translate-x-1/2 rounded-full bg-gold px-5 py-1 text-[20px] font-extrabold uppercase tracking-[0.25em] text-forest-dark">
          Demo championship
        </span>
      )}
    </>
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
        background: "repeating-linear-gradient(90deg, #8e2a25 0 14px, #b83c36 14px 34px, #a1322d 34px 46px, #7a221e 46px 52px)",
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

/* ---------------- Shared bits ---------------- */

function RoundDots({ round }: { round: number }) {
  return (
    <div className="flex items-center gap-3" aria-label={`Round ${Math.min(round + 1, ROUND_COUNT)} of ${ROUND_COUNT}`}>
      {GAMES.map((g, i) => (
        <span key={g.id} className={`h-4 rounded-full border-2 border-gold ${i < round ? "w-4 bg-gold" : i === round ? "w-12 bg-cranberry" : "w-4"}`} />
      ))}
    </div>
  );
}

function SafetyNote({ text }: { text: string }) {
  return (
    <div className="flex items-start gap-3 rounded-2xl border-2 border-gold/60 bg-forest-dark/60 px-6 py-4 text-[22px]">
      <TriangleAlert className="mt-0.5 shrink-0 text-gold" size={28} />
      <span>{text}</span>
    </div>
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
              <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-gold font-display text-[36px] font-black text-forest-dark">{i + 1}</span>
              <span className="text-[27px] font-extrabold uppercase leading-tight tracking-wide">{t}</span>
            </li>
          ))}
          <li className="py-6 text-center text-[20px] text-cream/75">
            or visit <span className="break-all font-bold text-gold">{url.replace(/^https?:\/\//, "")}</span>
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
  const now = useNow(true, 120);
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
        <div className="flex h-[110px] items-center gap-6">
          {ready ? (
            <span className="font-display text-[64px] italic text-gold">The teams are ready…</span>
          ) : (
            players.slice(0, 5).map((_, i) => {
              const p = players[(Math.floor(now / 120) + i * 3) % players.length];
              return (
                <motion.span
                  key={i}
                  animate={{ y: [0, -14, 0], rotate: [-4, 4, -4] }}
                  transition={{ repeat: Infinity, duration: 0.6, delay: i * 0.1 }}
                  className="paper rounded-2xl px-6 py-3 font-display text-[36px] font-black text-forest-dark"
                >
                  {p?.name}
                </motion.span>
              );
            })
          )}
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
        <Plaque className="text-[64px] leading-tight">Meet Your Teammates!</Plaque>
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
            <div className="flex flex-col items-center gap-3 px-3 py-6" style={{ background: team.color, color: team.fg }}>
              <TeamIcon icon={team.icon} size={big ? 64 : 48} />
              <span className={`text-center font-display font-black leading-tight ${big ? "text-[44px]" : teams.length > 4 ? "text-[26px]" : "text-[32px]"}`}>{team.name}</span>
            </div>
            <ul className="flex flex-col gap-3 p-6">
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

function OverviewScene({ state, round }: { state: GameState; round: number }) {
  return (
    <Scene>
      <ShowHeader />
      <div className="mt-6">
        <Plaque className="text-[60px] leading-tight">Six Games. One Winner.</Plaque>
      </div>
      <div className="mt-10 grid flex-1 grid-cols-3 grid-rows-2 gap-7 px-8 pb-4">
        {GAMES.map((g, i) => {
          const done = !!state.results[i]?.confirmed && i < round;
          const current = i === round;
          const status = done ? "Completed" : current ? "Up next" : "Upcoming";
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
              className={`relative flex flex-col gap-3 rounded-[24px] border-[3px] p-6 ${
                current ? "border-gold bg-cranberry" : done ? "border-gold/40 bg-forest-dark/50" : "border-gold/60 bg-forest-mid/60"
              }`}
              style={current ? { boxShadow: "0 0 0 6px rgba(229,197,131,.35), 0 20px 40px rgba(0,0,0,.4)" } : undefined}
            >
              <div className="flex items-center gap-4">
                <span className={`flex h-[64px] w-[64px] shrink-0 items-center justify-center rounded-full font-display text-[34px] font-black ${current ? "bg-cream text-cranberry" : "bg-gold text-forest-dark"}`}>
                  {done ? <Check size={36} strokeWidth={3} /> : i + 1}
                </span>
                <GameIcon icon={g.icon} size={42} className={done ? "text-gold/60" : "text-gold"} />
                <span
                  className={`ml-auto rounded-full px-4 py-1 text-[18px] font-extrabold uppercase tracking-wider ${
                    current ? "bg-cream text-cranberry" : done ? "border-2 border-gold/50 text-gold" : "border-2 border-cream/40 text-cream/80"
                  }`}
                >
                  {status}
                </span>
              </div>
              <div className={done ? "opacity-75" : ""}>
                <div className="font-display text-[42px] font-black leading-tight">{g.title}</div>
                <div className="mt-1 text-[21px] leading-snug text-cream/85">{g.description}</div>
              </div>
              <div className="mt-auto flex items-center justify-between gap-3">
                {g.multiplier > 1 ? (
                  <RedPill className="px-4 py-0.5 text-[20px]">Double points ×{g.multiplier}</RedPill>
                ) : (
                  <span className="text-[20px] font-bold text-gold">Points ×{g.multiplier}</span>
                )}
                {winners.length > 0 && (
                  <span className="flex min-w-0 items-center gap-2 truncate text-[19px] font-bold text-gold">
                    <Trophy size={20} className="shrink-0" /> {winners.map((w) => w.name).join(" & ")}
                  </span>
                )}
              </div>
            </motion.div>
          );
        })}
      </div>
    </Scene>
  );
}

/* ---------------- Grand finale ---------------- */

function FinaleIntroScene() {
  return (
    <Scene>
      <div className="flex flex-1 flex-col items-center justify-center text-center">
        <motion.div
          initial={{ opacity: 0, letterSpacing: "0.8em" }}
          animate={{ opacity: 1, letterSpacing: "0.35em" }}
          transition={{ duration: 1.2 }}
          className="font-display text-[40px] font-semibold uppercase text-gold"
        >
          The Grand Finale
        </motion.div>
        <motion.div
          initial={{ scale: 0.3, opacity: 0, rotate: -6 }}
          animate={{ scale: 1, opacity: 1, rotate: 0 }}
          transition={{ delay: 0.6, type: "spring", stiffness: 120, damping: 11 }}
          className="mt-8 font-display text-[170px] font-black uppercase leading-[0.95] text-cream title-shadow"
        >
          Double points.
        </motion.div>
        <motion.div
          initial={{ scale: 0.3, opacity: 0, rotate: 6 }}
          animate={{ scale: 1, opacity: 1, rotate: 0 }}
          transition={{ delay: 1.4, type: "spring", stiffness: 120, damping: 11 }}
          className="mt-4 rounded-full bg-cranberry px-16 py-4 font-display text-[124px] font-black uppercase leading-none text-cream"
          style={{ boxShadow: "0 0 0 6px #E5C583, 0 0 0 11px rgba(8,31,25,.7), 0 0 90px rgba(229,197,131,.45)" }}
        >
          Double the drama.
        </motion.div>
        <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 2.4 }} className="mt-14 max-w-[1250px] text-[36px] leading-snug text-cream/90">
          Every point in the final round counts twice. First place takes the biggest haul of the night, so it&apos;s all to play for!
        </motion.p>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 3 }} className="mt-10 flex items-center gap-5 text-[34px] font-extrabold uppercase tracking-[0.2em] text-gold">
          <Sparkle size={34} className="twinkle" /> Next: Holiday Holler <Sparkle size={34} className="twinkle" />
        </motion.div>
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
        <motion.div initial={{ opacity: 0, y: -30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="flex flex-col items-center gap-5">
          <Ribbon className="text-[36px]">{final ? "The Grand Finale" : `Round ${round + 1} of ${ROUND_COUNT}`}</Ribbon>
          <RoundDots round={round} />
        </motion.div>
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.6 }} className="mt-8 font-display text-[40px] italic text-gold">
          Your next challenge…
        </motion.div>
        <motion.div
          initial={{ opacity: 0, scale: 0.7 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 1.1, type: "spring", stiffness: 160, damping: 14 }}
          className="mt-4 flex items-center gap-10"
        >
          <span className="flex h-[150px] w-[150px] shrink-0 items-center justify-center rounded-full bg-gold text-forest-dark" style={{ boxShadow: "0 0 0 6px rgba(8,31,25,.7), 0 0 0 10px #E5C583" }}>
            <GameIcon icon={g.icon} size={88} />
          </span>
          <h1 className="font-display text-[160px] font-black leading-none text-cream title-shadow">{g.title}</h1>
        </motion.div>
        <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.8 }} className="mt-8 text-[38px] font-semibold text-cream/90">
          {g.tagline}
        </motion.p>
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 2.2 }} className="mt-8 flex items-center gap-6 text-[28px] font-bold">
          <span className="rounded-full border-[3px] border-gold px-6 py-2">{g.who}</span>
          <span className="rounded-full border-[3px] border-gold px-6 py-2">{g.scoring}</span>
          {g.multiplier > 1 ? (
            <RedPill className="px-6 py-2 text-[28px]">Double points ×{g.multiplier}</RedPill>
          ) : (
            <span className="rounded-full border-[3px] border-gold px-6 py-2">Points ×1</span>
          )}
        </motion.div>
      </div>
    </Scene>
  );
}

/* ---------------- Instructions ---------------- */

function InstructionsScene({ state, round }: { state: GameState; round: number }) {
  const g = GAMES[round];
  const jokers = state.teams.filter((t) => t.jokerRound === round && round !== FINAL_ROUND);
  return (
    <Scene>
      <div className="flex items-center justify-between px-6">
        <Ribbon className="text-[28px]">{round === FINAL_ROUND ? "Grand Finale · Double points" : `Round ${round + 1} of ${ROUND_COUNT}`}</Ribbon>
        <RoundDots round={round} />
        <span className="flex items-center gap-3 rounded-full border-[3px] border-gold px-6 py-2 text-[26px] font-bold">
          <Users className="text-gold" size={28} /> {g.who}
        </span>
      </div>
      <h1 className="mt-5 flex items-center justify-center gap-6 text-center font-display text-[100px] font-black leading-none title-shadow">
        <GameIcon icon={g.icon} size={80} className="text-gold" /> {g.title}
      </h1>
      <div className="mt-8 grid flex-1 grid-cols-[1.45fr_1fr] gap-12 px-6">
        <div className="flex flex-col gap-6">
          <ol className="flex flex-col gap-6">
            {g.steps.map((s, i) => (
              <motion.li key={i} initial={{ opacity: 0, x: -30 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3 + i * 0.35 }} className="flex items-start gap-6">
                <span className="flex h-[68px] w-[68px] shrink-0 items-center justify-center rounded-full bg-gold font-display text-[38px] font-black text-forest-dark">{i + 1}</span>
                <span className="pt-2 text-[38px] font-semibold leading-snug">{s}</span>
              </motion.li>
            ))}
          </ol>
          {g.safety && <SafetyNote text={g.safety} />}
        </div>
        <div className="flex flex-col gap-5">
          <div className="paper rounded-[24px] p-7 text-forest-dark" style={{ boxShadow: "0 0 0 4px #E5C583, 0 14px 30px rgba(0,0,0,.4)" }}>
            <div className="font-display text-[32px] font-black uppercase tracking-wide text-cranberry">You&apos;ll need</div>
            <ul className="mt-2 space-y-1.5 text-[27px] font-semibold">
              {g.kit.map((k) => (
                <li key={k} className="flex gap-3">
                  <Star size={22} className="mt-2 shrink-0 fill-gold-deep text-gold-deep" /> {k}
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-[24px] border-[3px] border-gold/60 p-7">
            <div className="font-display text-[32px] font-black uppercase tracking-wide text-gold">Scoring</div>
            <p className="mt-1 text-[27px] font-semibold">
              {g.scoring} · Points ×{g.multiplier}
            </p>
            <ul className="mt-2 space-y-1 text-[24px] text-cream/90">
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

function Stopwatch({ state, round }: { state: GameState; round: number }) {
  const g = GAMES[round];
  const t = state.timer;
  const now = useNow(t.running, 50);
  const elapsed = timerElapsed(t, now);
  const limit = g.limitSeconds * 1000;
  const over = limit > 0 && elapsed > limit;
  return (
    <div className="flex flex-col items-center">
      <div className={`tabular font-display text-[330px] font-black leading-none title-shadow ${over ? "text-[#ff8a7f]" : "text-cream"}`} role="timer">
        {formatMs(elapsed)}
      </div>
      <div className="mt-6 h-5 w-[900px] overflow-hidden rounded-full border-2 border-gold/70 bg-forest-dark">
        <div className="h-full bg-gold" style={{ width: `${Math.min(100, (elapsed / limit) * 100)}%` }} />
      </div>
      <div className="mt-4 text-[26px] text-cream/80">
        {over ? "Over time! Finish up…" : !t.running && elapsed > 0 ? "Paused" : `Time limit ${g.limitSeconds} seconds`}
      </div>
    </div>
  );
}

function PlayScene({ state, round }: { state: GameState; round: number }) {
  const g = GAMES[round];
  const t = state.timer;
  const now = useNow(t.running, 50);
  const team = state.teams.find((x) => x.id === state.activeTeamId) ?? null;
  const countdown = t.running && t.startedAt !== null && now < t.startedAt ? Math.ceil((t.startedAt - now) / 1000) : null;
  const justStarted = t.running && t.startedAt !== null && now >= t.startedAt && now - t.startedAt < 900 && t.accumulatedMs === 0;
  return (
    <Scene>
      <div className="flex items-center justify-between px-6">
        <Ribbon className="text-[28px]">{round === FINAL_ROUND ? "Grand Finale" : `Round ${round + 1} of ${ROUND_COUNT}`}</Ribbon>
        <span className="flex items-center gap-4 font-display text-[48px] font-black">
          <GameIcon icon={g.icon} size={44} className="text-gold" />
          {g.title}
        </span>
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
          <div className="mt-6">
            <Stopwatch state={state} round={round} />
          </div>
        ) : (
          <>
            <div className="mt-10 font-display text-[200px] font-black leading-none text-cream title-shadow">One breath!</div>
            <p className="mt-6 text-[34px] text-cream/85">Shout MERRY CHRISTMAS. Most tealights out wins.</p>
          </>
        )}
        {g.safety && (
          <div className="mt-10 max-w-[1300px]">
            <SafetyNote text={g.safety} />
          </div>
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
            className="absolute inset-0 flex items-center justify-center bg-forest-dark/85"
          >
            <span className={`font-display font-black title-shadow ${countdown !== null ? "text-[520px] text-gold" : "text-[360px] text-cranberry"}`}>{countdown ?? "GO!"}</span>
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

function RoundResultsScene({ state, players, round }: { state: GameState; players: Player[]; round: number }) {
  const res = state.results[round];
  const scores = scoreRound(state, round).sort((a, b) => (a.place ?? 99) - (b.place ?? 99) || b.points - a.points);
  const teams = new Map(state.teams.map((t) => [t.id, t]));
  const names = new Map(players.map((p) => [p.id, p.name]));
  const rowH = Math.min(120, 580 / Math.max(scores.length, 1));
  return (
    <Scene>
      <ShowHeader />
      <div className="mt-5">
        <Plaque className="text-[60px] leading-tight">The Results Are In!</Plaque>
      </div>
      <div className="mt-3 text-center font-display text-[34px] italic text-gold">
        {GAMES[round].title}
        {round === FINAL_ROUND && " · Double points"}
      </div>
      <div className="mt-2 flex px-[72px] text-[18px] font-extrabold uppercase tracking-[0.2em] text-cream/60">
        <span className="flex-1 pl-[190px]">Team</span>
        <span className="w-[260px] text-right">Performance</span>
        <span className="w-[260px] text-right">Round points</span>
      </div>
      <div className="mt-2 flex flex-1 flex-col gap-4 px-10">
        {scores.map((s, i) => {
          const team = teams.get(s.teamId)!;
          const playedBy = res?.players?.[s.teamId];
          return (
            <motion.div
              key={s.teamId}
              initial={{ opacity: 0, x: 120 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: (scores.length - 1 - i) * 0.7 + 0.3, type: "spring", stiffness: 140, damping: 18 }}
              className={`flex items-center gap-7 rounded-[22px] border-[3px] border-gold px-8 ${s.place === 1 ? "bg-cranberry" : "bg-forest-mid/70"}`}
              style={{ height: rowH }}
            >
              <span className="paper flex h-[72px] w-[72px] shrink-0 items-center justify-center rounded-2xl font-display text-[42px] font-black text-forest-dark">{s.place ?? "–"}</span>
              <span className="flex h-[72px] w-[72px] shrink-0 items-center justify-center rounded-2xl" style={{ background: team.color, color: team.fg }}>
                <TeamIcon icon={team.icon} size={40} />
              </span>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="flex items-center gap-4 truncate font-display text-[42px] font-black leading-tight">
                  {team.name}
                  {s.place === 1 && <Trophy className="shrink-0 text-gold" size={34} aria-label="Round winner" />}
                </span>
                {playedBy && names.get(playedBy) && <span className="text-[20px] text-cream/75">played by {names.get(playedBy)}</span>}
              </span>
              <span className="tabular w-[260px] text-right text-[32px] font-bold text-cream/90">{performanceLabel(res, s.teamId, round)}</span>
              <span className="flex w-[260px] items-center justify-end gap-3">
                {s.multiplier > 1 && <span className="rounded-full bg-gold px-3 py-1 text-[18px] font-extrabold uppercase text-forest-dark">{s.joker ? "Joker ×2" : "×2"}</span>}
                {s.adjustment !== 0 && (
                  <span className="text-[18px] font-bold text-gold">
                    {s.adjustment > 0 ? "+" : ""}
                    {formatPoints(s.adjustment)} adj.
                  </span>
                )}
                <span className="paper min-w-[130px] rounded-full px-5 py-2 text-center font-display text-[44px] font-black text-cranberry">+{formatPoints(s.points)}</span>
              </span>
            </motion.div>
          );
        })}
      </div>
    </Scene>
  );
}

/* ---------------- Leaderboard ---------------- */

export function LeaderboardScene({ state, round, final = false, title }: { state: GameState; round: number; final?: boolean; title?: string }) {
  const rows = useMemo(() => standings(state, round), [state, round]);
  const finalKey = rows.map((r) => r.team.id).join();
  // Start in the previous order, then move into the new order so teams visibly climb and fall.
  const prevOrder = useMemo(() => [...rows].sort((a, b) => (a.prevRank ?? a.rank) - (b.prevRank ?? b.rank)).map((r) => r.team.id), [rows]);
  const [order, setOrder] = useState(prevOrder);
  useEffect(() => {
    setOrder(prevOrder);
    const t = setTimeout(() => setOrder(finalKey.split(",")), 1800);
    return () => clearTimeout(t);
  }, [finalKey, prevOrder.join()]); // eslint-disable-line react-hooks/exhaustive-deps
  const byId = new Map(rows.map((r) => [r.team.id, r]));
  const gap = 16;
  const rowH = Math.min(126, (610 - gap * (rows.length - 1)) / Math.max(rows.length, 1));
  return (
    <Scene>
      <div className="flex flex-col items-center">
        <div className="flex items-center gap-5 font-display text-[30px] font-semibold uppercase tracking-[0.32em]">
          <span className="h-[2px] w-24 bg-gold/70" /> The Great Christmas <span className="h-[2px] w-24 bg-gold/70" />
        </div>
        <RedPill className="mt-3 px-10 py-1.5 text-[34px]">Game Show</RedPill>
        <h1 className="mt-2 flex items-center gap-10 font-display text-[112px] font-black uppercase leading-none title-shadow">
          <Sparkle size={56} className="twinkle" />
          {title ?? (final ? "Final Standings" : "Leaderboard")}
          <Sparkle size={56} className="twinkle" style={{ animationDelay: "-1.5s" }} />
        </h1>
      </div>
      <div className="mt-7 flex flex-1 flex-col px-4" style={{ gap }}>
        {order.map((id, i) => {
          const r = byId.get(id);
          return r ? <LeaderRow key={id} s={r} height={rowH} delay={i * 0.12} leader={r.rank === 1} /> : null;
        })}
      </div>
      <div className="mt-5 flex items-center justify-center gap-6">
        <RoundDots round={Math.min(round + 1, ROUND_COUNT)} />
        <span className="paper rounded-full px-10 py-2 text-[24px] font-extrabold uppercase tracking-[0.24em] text-forest">
          {final ? `Championship standings · all ${ROUND_COUNT} rounds` : `The Christmas standings · after round ${round + 1} of ${ROUND_COUNT}`}
        </span>
      </div>
    </Scene>
  );
}

function LeaderRow({ s, height, delay, leader }: { s: Standing; height: number; delay: number; leader: boolean }) {
  const team = s.team;
  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 40 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, type: "spring", stiffness: 150, damping: 20, layout: { duration: 0.9, ease: [0.2, 0.8, 0.2, 1] } }}
      className={`flex shrink-0 items-center overflow-hidden rounded-[22px] border-[3px] border-gold ${leader ? "bg-cranberry" : "bg-forest-mid/80"}`}
      style={{ height, boxShadow: leader ? "0 0 30px rgba(229,197,131,.35)" : undefined }}
    >
      <div className="relative z-10 ml-5 flex h-[76%] items-center">
        <span
          className="paper flex h-full items-center justify-center pl-6 pr-10 font-display font-black text-forest-dark"
          style={{ fontSize: height * 0.5, clipPath: "polygon(0 0, 78% 0, 100% 50%, 78% 100%, 0 100%)", minWidth: height * 1.05 }}
        >
          {s.rank}
        </span>
      </div>
      <div className="-ml-6 flex h-full items-center justify-center pl-12 pr-14" style={{ background: team.color, color: team.fg, clipPath: "polygon(0 0, 82% 0, 100% 50%, 82% 100%, 0 100%)" }}>
        <TeamIcon icon={team.icon} size={height * 0.46} />
      </div>
      <span className="ml-6 flex-1 truncate font-display font-black" style={{ fontSize: Math.min(54, height * 0.42) }}>
        {team.name}
      </span>
      {s.latest !== null && (
        <span className="mr-5 rounded-full border-2 border-gold/70 px-4 py-1 text-[22px] font-extrabold text-gold" title="Points this round">
          +{formatPoints(s.latest)} this round
        </span>
      )}
      <div className="flex items-center gap-3">
        {leader && <Laurel />}
        <span className="paper tabular rounded-full px-8 py-1 text-center font-display font-black text-cranberry" style={{ fontSize: Math.min(56, height * 0.44), minWidth: 170 }}>
          {formatPoints(s.total)}
        </span>
        {leader && <Laurel flip />}
      </div>
      <span
        className="mx-7 flex items-center justify-center rounded-2xl border-[3px] border-gold/70 bg-forest-dark/70"
        style={{ width: height * 0.62, height: height * 0.62 }}
        aria-label={s.movement === "up" ? "Moved up" : s.movement === "down" ? "Moved down" : "No change"}
      >
        {s.movement === "up" && <ChevronUp size={height * 0.5} strokeWidth={3.5} className="text-[#7fcf7a]" />}
        {s.movement === "down" && <ChevronDown size={height * 0.5} strokeWidth={3.5} className="text-[#ff6b5e]" />}
        {(s.movement === "same" || s.movement === "new") && <Equal size={height * 0.42} strokeWidth={3.5} className="text-cream" />}
      </span>
    </motion.div>
  );
}

function Laurel({ flip = false }: { flip?: boolean }) {
  return (
    <svg width="30" height="56" viewBox="0 0 34 60" style={{ transform: flip ? "scaleX(-1)" : undefined }} aria-hidden>
      <path d="M26 58 C6 46 4 22 14 4" stroke="#E5C583" strokeWidth="2.5" fill="none" />
      {[10, 20, 30, 40, 50].map((y, i) => (
        <ellipse key={y} cx={10 + i * 0.6} cy={y} rx="7" ry="3.6" transform={`rotate(-40 ${10 + i * 0.6} ${y})`} fill="#E5C583" />
      ))}
    </svg>
  );
}

function SealedScene() {
  return (
    <Scene>
      <ShowHeader />
      <div className="flex flex-1 flex-col items-center justify-center text-center">
        <Lock size={140} className="text-gold" />
        <h1 className="mt-8 font-display text-[110px] font-black title-shadow">The standings are sealed</h1>
        <p className="mt-4 text-[38px] text-cream/85">Who&apos;s won? Nobody knows… until the big reveal.</p>
      </div>
    </Scene>
  );
}

/* ---------------- Winner ---------------- */

export function championOf(room: Pick<Room, "state">): { champions: Team[]; tied: Team[] } {
  const rows = standings(room.state, FINAL_ROUND);
  const top = rows.filter((r) => r.rank === 1).map((r) => r.team);
  if (top.length > 1 && room.state.tiebreakWinnerId) {
    const w = top.find((t) => t.id === room.state.tiebreakWinnerId);
    if (w) return { champions: [w], tied: top };
  }
  return { champions: top, tied: top.length > 1 ? top : [] };
}

function WinnerScene({ room, players }: SceneProps) {
  const { champions } = championOf(room);
  const revealed = room.state.winnerRevealed;
  const byId = new Map(players.map((p) => [p.id, p.name]));
  const rows = useMemo(() => standings(room.state, FINAL_ROUND), [room.state]);
  const totalOf = new Map(rows.map((s) => [s.team.id, s.total]));
  const joint = champions.length > 1;
  const [beat, setBeat] = useState(0);
  const champKey = champions.map((c) => c.id).join();
  // Suspense: a fast drumroll pulse, then the plaque lands.
  useEffect(() => {
    if (!revealed) return setBeat(0);
    setBeat(1);
    const t = setTimeout(() => setBeat(2), 1800);
    return () => clearTimeout(t);
  }, [revealed, champKey]);
  useEffect(() => {
    if (beat === 2 && champKey) celebrate();
  }, [beat, champKey]);

  const podium = rows.filter((r) => !champions.some((c) => c.id === r.team.id)).slice(0, joint ? 1 : 2);

  return (
    <Scene>
      <ShowHeader />
      <div className="flex flex-1 flex-col items-center justify-center text-center">
        {beat < 2 ? (
          <motion.h1 animate={{ scale: [1, 1.04, 1] }} transition={{ repeat: Infinity, duration: beat === 1 ? 0.3 : 1.2 }} className="font-display text-[120px] font-black leading-tight title-shadow">
            And your Christmas
            <br />
            champions are…
          </motion.h1>
        ) : (
          <>
            <motion.div initial={{ scale: 0, rotate: -30 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 120, damping: 10 }}>
              <Trophy size={120} className="fill-gold/30 text-gold" strokeWidth={1.6} />
            </motion.div>
            <div className="mt-2 text-[30px] font-extrabold uppercase tracking-[0.3em] text-gold">{joint ? "Joint Christmas Champions" : `Christmas Champions ${room.state.year}`}</div>
            <div className="mt-5 flex gap-8">
              {champions.map((champ, i) => (
                <motion.div
                  key={champ.id}
                  initial={{ scale: 0.4, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ delay: 0.3 + i * 0.3, type: "spring", stiffness: 110, damping: 12 }}
                  className="flex flex-col items-center gap-5"
                >
                  <div
                    className="flex items-center gap-6 rounded-full px-14 py-5"
                    style={{ background: champ.color, color: champ.fg, boxShadow: "0 0 0 6px #E5C583, 0 0 0 11px rgba(8,31,25,.7), 0 0 80px rgba(229,197,131,.5)" }}
                  >
                    <TeamIcon icon={champ.icon} size={joint ? 60 : 88} />
                    <span className={`font-display font-black leading-none ${joint ? "text-[60px]" : "text-[100px]"}`}>{champ.name}</span>
                  </div>
                  <div className="flex max-w-[1200px] flex-wrap justify-center gap-3">
                    {champ.playerIds.map((id) => (
                      <span key={id} className="rounded-full border-[3px] border-gold bg-forest-dark/60 px-6 py-1.5 text-[32px] font-bold">
                        {byId.get(id) ?? "Mystery guest"}
                      </span>
                    ))}
                  </div>
                  <div className="font-display text-[40px] italic text-gold">{formatPoints(totalOf.get(champ.id) ?? 0)} championship points</div>
                </motion.div>
              ))}
            </div>
            {podium.length > 0 && (
              <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.4 }} className="mt-8 flex items-end gap-6">
                {podium.map((r) => (
                  <div key={r.team.id} className="flex flex-col items-center gap-2">
                    <TeamChip team={r.team} />
                    <div
                      className="flex w-[300px] flex-col items-center justify-center rounded-t-2xl border-[3px] border-b-0 border-gold bg-forest-mid font-display"
                      style={{ height: r.rank === 2 ? 104 : 78 }}
                    >
                      <span className="text-[42px] font-black leading-none">{r.rank === 2 ? "2nd" : r.rank === 3 ? "3rd" : `${r.rank}th`}</span>
                      <span className="text-[22px] text-gold">{formatPoints(r.total)} pts</span>
                    </div>
                  </div>
                ))}
              </motion.div>
            )}
          </>
        )}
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
