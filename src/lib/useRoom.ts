"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { getBackend } from "./backend";
import { normaliseState } from "./logic";
import type { GameState, Player, Room } from "./types";

export function useRoom(code: string | null) {
  const [room, setRoom] = useState<Room | null>(null);
  const [players, setPlayers] = useState<Player[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const latest = useRef<GameState | null>(null);
  const pendingUntil = useRef(0);

  useEffect(() => {
    if (!code) return;
    setLoaded(false);
    const unsub = getBackend().subscribe(code, (r, p) => {
      if (r) r = { ...r, state: normaliseState(r.state) };
      // Ignore stale echoes for a moment after a local write so the host UI never jumps back.
      if (r && Date.now() < pendingUntil.current && latest.current) r = { ...r, state: latest.current };
      if (r) latest.current = r.state;
      setRoom(r);
      setPlayers(p);
      setLoaded(true);
    });
    return unsub;
  }, [code]);

  const update = useCallback(
    (fn: (s: GameState) => GameState) => {
      if (!code || !latest.current) return;
      const next = fn(latest.current);
      latest.current = next;
      pendingUntil.current = Date.now() + 1500;
      setRoom((r) => (r ? { ...r, state: next } : r));
      getBackend()
        .setState(code, next)
        .then(() => setSaveError(null))
        .catch((e: Error) => setSaveError(e.message));
    },
    [code],
  );

  return { room, players, loaded, update, saveError };
}

/** Re-renders every `ms` while `active`. */
export function useNow(active: boolean, ms = 100) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active) return;
    const id = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(id);
  }, [active, ms]);
  return now;
}
