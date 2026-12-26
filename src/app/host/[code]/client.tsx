"use client";

import { ChevronLeft, ChevronRight, ExternalLink, Maximize, Minimize, QrCode } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { Stage16x9 } from "@/components/decor";
import { HostControls } from "@/components/host-controls";
import { SceneRouter } from "@/components/scenes";
import { Button } from "@/components/ui";
import { LAST_ROOM_KEY } from "@/components/welcome";
import { getBackend } from "@/lib/backend";
import { GAMES, ROUND_COUNT } from "@/lib/games";
import { MIN_TEAM_SIZE, STEPS, currentStep, isEntered, joinUrl } from "@/lib/logic";
import type { GameState, Player, Room } from "@/lib/types";
import { useRoom } from "@/lib/useRoom";

const STAGE_LABEL: Record<string, string> = {
  lobby: "Meet the contestants",
  "team-setup": "The Great Christmas Shuffle",
  "team-reveal": "Team reveal",
  overview: "Championship overview",
  "finale-intro": "Grand finale announcement",
  "round-intro": "Round introduction",
  instructions: "Game instructions",
  play: "Ready, steady, GO!",
  "results-entry": "Record results",
  "round-results": "Round results",
  leaderboard: "Leaderboard",
  "final-standings": "Final standings",
  winner: "Champions reveal",
};

/** Returns a reason the host can't move forward yet, or null. */
function blocker(room: Room, players: Player[]): string | null {
  const s = room.state;
  const step = currentStep(s);
  if (step.stage === "lobby" && players.length < 4) return "You need at least 4 contestants.";
  if (step.stage === "team-setup") {
    if (!s.teams.length) return "Shuffle the teams first.";
    if (s.teams.some((t) => t.playerIds.length < MIN_TEAM_SIZE)) return "Every team needs at least 2 players.";
    const assigned = new Set(s.teams.flatMap((t) => t.playerIds));
    if (players.some((p) => !assigned.has(p.id))) return "Put everyone on a team first.";
  }
  if (step.stage === "results-entry") {
    const res = s.results[step.round];
    const missing = s.teams.filter((t) => !isEntered(res, t.id));
    if (missing.length) return `Enter a result for ${missing.map((t) => t.name).join(", ")}.`;
  }
  return null;
}

function goTo(s: GameState, target: number): GameState {
  const step = Math.max(0, Math.min(STEPS.length - 1, target));
  const def = STEPS[step];
  const cur = STEPS[s.step];
  const forward = target > s.step;
  let next: GameState = { ...s, step };
  next.lobbyLocked = def.stage !== "lobby";
  // "Lock in teams": phones only learn their team once the host moves past team setup.
  if (cur.stage === "team-setup" && forward) next.teamsLocked = true;
  if (def.stage === "play" || def.stage === "results-entry") next.timer = { running: false, startedAt: null, accumulatedMs: 0 };
  if (def.stage === "play") {
    const res = s.results[def.round];
    next.activeTeamId = s.teams.find((t) => !isEntered(res, t.id))?.id ?? s.teams[0]?.id ?? null;
  }
  // Leaving results entry forwards confirms the round. Totals are derived, so re-confirming never double counts.
  if (cur.stage === "results-entry" && forward) {
    const prev = s.results[cur.round] ?? { values: {}, confirmed: false };
    next = { ...next, results: { ...next.results, [cur.round]: { ...prev, confirmed: true } } };
  }
  if (def.stage !== "winner") {
    next.winnerRevealed = false;
    next.winnerView = "champions";
  }
  return next;
}

export function HostClient({ code }: { code: string }) {
  const { room, players, loaded, update, saveError } = useRoom(code);
  const [isHost, setIsHost] = useState<boolean | null>(null);
  const [full, setFull] = useState(false);
  const stageRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    localStorage.setItem(LAST_ROOM_KEY, code);
  }, [code]);

  useEffect(() => {
    if (!room) return;
    getBackend()
      .myId()
      .then((id) => setIsHost(!!id && id === room.host_id));
  }, [room?.host_id]); // eslint-disable-line react-hooks/exhaustive-deps

  const move = useCallback(
    (dir: 1 | -1) => {
      if (!room) return;
      if (dir === 1 && blocker(room, players)) return;
      update((s) => goTo(s, s.step + dir));
    },
    [room, players, update],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (["INPUT", "SELECT", "TEXTAREA"].includes(t.tagName)) return;
      if (e.key === "ArrowRight" || e.key === "PageDown") move(1);
      if (e.key === "ArrowLeft" || e.key === "PageUp") move(-1);
    };
    const onFs = () => setFull(!!document.fullscreenElement);
    window.addEventListener("keydown", onKey);
    document.addEventListener("fullscreenchange", onFs);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("fullscreenchange", onFs);
    };
  }, [move]);

  const toggleFull = () => {
    if (document.fullscreenElement) document.exitFullscreen();
    else stageRef.current?.requestFullscreen?.();
  };

  if (!loaded) return <Centre>Warming up the studio…</Centre>;
  if (!room)
    return (
      <Centre>
        <p>We couldn't find championship {code}.</p>
        <Link href="/host" className="mt-4 inline-block text-gold underline">
          Start a new one
        </Link>
      </Centre>
    );
  if (isHost === false)
    return (
      <Centre>
        <p>Championship {code} is hosted on another device.</p>
        <p className="mt-2 text-sm text-cream/70">Hosting is tied to the browser that created it.</p>
        <div className="mt-4 flex justify-center gap-4">
          <Link href={`/display/${code}`} className="text-gold underline">
            Watch the TV view
          </Link>
          <Link href="/host" className="text-gold underline">
            Host a new show
          </Link>
        </div>
      </Centre>
    );

  const step = currentStep(room.state);
  const block = blocker(room, players);
  const isLast = room.state.step >= STEPS.length - 1;
  const roundLabel = ["lobby", "team-setup", "team-reveal"].includes(step.stage)
    ? "Pre-show"
    : `Round ${step.round + 1} of ${ROUND_COUNT} · ${GAMES[step.round].title}`;

  return (
    <main className="flex min-h-dvh flex-col bg-forest-dark text-cream">
      <header className="flex flex-wrap items-center gap-3 border-b border-gold/30 bg-forest px-4 py-2.5">
        <Link href="/host" className="font-display text-lg font-black">
          The Great Christmas <span className="rounded-full bg-cranberry px-2 py-0.5 text-sm">Game Show</span>
        </Link>
        <span className="rounded-lg border border-gold/50 px-2 py-0.5 font-display font-bold tracking-[0.2em] text-gold">{code}</span>
        {getBackend().mode === "local" && <span className="rounded-full bg-gold/15 px-2 py-0.5 text-xs text-gold">Offline mode · this device only</span>}
        {room.state.demo && <span className="rounded-full bg-gold px-2 py-0.5 text-xs font-bold text-forest-dark">Demo championship</span>}
        <div className="ml-auto flex flex-wrap gap-2">
          <a href={joinUrl(code)} target="_blank" rel="noreferrer" className="hidden items-center gap-1 rounded-full px-3 py-1.5 text-sm font-semibold hover:bg-cream/10 sm:flex">
            <QrCode size={16} /> Join link
          </a>
          <a
            href={`/display/${code}`}
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-1 rounded-full border-2 border-gold px-3 py-1.5 text-sm font-bold text-gold hover:bg-gold/10"
          >
            <ExternalLink size={16} /> Open TV display
          </a>
        </div>
      </header>

      <div className="grid flex-1 gap-4 p-4 lg:grid-cols-[minmax(0,1.45fr)_minmax(340px,1fr)]">
        <div className="flex flex-col gap-2">
          <div ref={stageRef} className="group relative">
            <Stage16x9 className={full ? "h-screen w-screen" : "aspect-video w-full rounded-xl ring-2 ring-gold/40"}>
              <SceneRouter room={room} players={players} />
            </Stage16x9>
            <div
              className={`absolute bottom-3 right-3 flex gap-2 transition ${full ? "opacity-0 hover:opacity-100 focus-within:opacity-100" : "opacity-80"}`}
            >
              {full && (
                <>
                  <Button size="sm" variant="secondary" onClick={() => move(-1)} aria-label="Back">
                    <ChevronLeft size={18} />
                  </Button>
                  <Button size="sm" onClick={() => move(1)} disabled={!!block || isLast} aria-label="Next">
                    <ChevronRight size={18} />
                  </Button>
                </>
              )}
              <Button size="sm" variant="secondary" onClick={toggleFull} aria-label={full ? "Exit full screen" : "Full screen"}>
                {full ? <Minimize size={16} /> : <Maximize size={16} />}
              </Button>
            </div>
          </div>
          <p className="text-xs text-cream/55">
            Live preview of the TV. Use <b>Open TV display</b> on the TV, or go full screen here. Arrow keys move back and forward.
          </p>
        </div>

        <aside className="flex flex-col gap-4">
          <div>
            <div className="text-xs font-bold uppercase tracking-[0.2em] text-gold">{roundLabel}</div>
            <h1 className="font-display text-2xl font-black">{STAGE_LABEL[step.stage]}</h1>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-forest">
              <div className="h-full bg-gold transition-all" style={{ width: `${(room.state.step / (STEPS.length - 1)) * 100}%` }} />
            </div>
          </div>
          <HostControls room={room} players={players} update={update} />
          {saveError && (
            <p role="alert" className="rounded-xl bg-cranberry/30 px-3 py-2 text-sm">
              {saveError}
            </p>
          )}
        </aside>
      </div>

      <footer className="sticky bottom-0 flex items-center gap-3 border-t border-gold/30 bg-forest/95 px-4 py-3 backdrop-blur">
        <Button variant="secondary" onClick={() => move(-1)} disabled={room.state.step === 0}>
          <ChevronLeft size={18} /> Back
        </Button>
        <span className="flex-1 text-center text-sm text-gold">{block ?? ""}</span>
        <Button size="lg" onClick={() => move(1)} disabled={!!block || isLast}>
          {nextLabel(room.state)} <ChevronRight size={20} />
        </Button>
      </footer>
    </main>
  );
}

function nextLabel(s: GameState): string {
  const next = STEPS[s.step + 1];
  if (!next) return "That's a wrap!";
  const cur = STEPS[s.step];
  if (cur.stage === "results-entry") return "Confirm results";
  if (cur.stage === "team-setup") return "Lock in teams";
  if (cur.stage === "instructions") return "Start challenge";
  if (cur.stage === "leaderboard") return "Next round";
  return (
    {
      "team-setup": "Team setup",
      "team-reveal": "Reveal teams",
      overview: "Championship overview",
      "finale-intro": "The grand finale",
      "round-intro": `Round ${next.round + 1}`,
      instructions: "Instructions",
      play: "Start challenge",
      "results-entry": "Record results",
      "round-results": "The results are in!",
      leaderboard: "The Christmas standings",
      "final-standings": "Final standings",
      winner: "Crown the champions",
      lobby: "Next",
    } as Record<string, string>
  )[next.stage];
}

function Centre({ children }: { children: React.ReactNode }) {
  return <main className="velvet flex min-h-dvh items-center justify-center p-6 text-center font-display text-2xl">{<div>{children}</div>}</main>;
}
