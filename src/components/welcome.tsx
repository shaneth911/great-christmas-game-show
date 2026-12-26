"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { getBackend } from "@/lib/backend";
import { DEMO_NAMES, SHOW_YEAR, demoResults, generateTeams, initialState } from "@/lib/logic";
import { Stage16x9 } from "./decor";
import { WelcomeScene } from "./scenes";

export const LAST_ROOM_KEY = "gcgs:last-room";

export function Welcome() {
  const router = useRouter();
  const [resume, setResume] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [code, setCode] = useState("");

  useEffect(() => {
    const local = localStorage.getItem(LAST_ROOM_KEY);
    if (local) setResume(local);
    getBackend()
      .findMyLatestRoom()
      .then((c) => c && setResume(c))
      .catch(() => {});
  }, []);

  const start = async () => {
    setBusy(true);
    setErr(null);
    try {
      const c = await getBackend().createRoom();
      localStorage.setItem(LAST_ROOM_KEY, c);
      router.push(`/host/${c}`);
    } catch (e) {
      setErr((e as Error).message);
      setBusy(false);
    }
  };

  const startDemo = async () => {
    setBusy(true);
    setErr(null);
    try {
      const be = getBackend();
      const c = await be.createRoom({ ...initialState(), demo: true });
      const ps = await Promise.all(DEMO_NAMES.map((n) => be.addPlayer(c, n, false)));
      const teams = generateTeams(ps, 4);
      await be.setState(c, { ...initialState(), demo: true, teamCount: 4, teams, results: demoResults(teams) });
      localStorage.setItem(LAST_ROOM_KEY, c);
      router.push(`/host/${c}`);
    } catch (e) {
      setErr((e as Error).message);
      setBusy(false);
    }
  };

  const join = (e: FormEvent) => {
    e.preventDefault();
    const c = code.trim().toUpperCase();
    if (!/^[A-Z]{4}$/.test(c)) return setErr("Room codes are 4 letters.");
    router.push(`/join/${c}`);
  };

  const btn =
    "rounded-full font-display font-black transition active:translate-y-px focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-gold disabled:opacity-50";

  return (
    <main className="flex min-h-dvh flex-col bg-forest-dark">
      <Stage16x9 className="min-h-[56vw] w-full flex-1 md:min-h-0">
        <WelcomeScene year={SHOW_YEAR}>
          <div className="mt-12 flex items-center gap-8">
            <button
              onClick={start}
              disabled={busy}
              className={`${btn} bg-cranberry px-16 py-6 text-[52px] text-cream`}
              style={{ boxShadow: "0 0 0 4px #E5C583, 0 0 0 8px rgba(8,31,25,.7), 0 14px 30px rgba(0,0,0,.45)" }}
            >
              {busy ? "Raising the curtain…" : "Let the games begin!"}
            </button>
            {resume && (
              <button onClick={() => router.push(`/host/${resume}`)} className={`${btn} border-4 border-gold px-12 py-5 text-[40px] text-gold`}>
                Resume Championship
              </button>
            )}
          </div>
        </WelcomeScene>
      </Stage16x9>
      <div className="flex flex-col items-center gap-3 border-t border-gold/30 bg-forest px-4 py-4 sm:flex-row sm:justify-center">
        <form onSubmit={join} className="flex items-center gap-2">
          <label htmlFor="code" className="text-sm font-semibold text-cream/80">
            Joining from your phone?
          </label>
          <input
            id="code"
            value={code}
            onChange={(e) => {
              setCode(e.target.value.toUpperCase());
              setErr(null);
            }}
            maxLength={4}
            placeholder="CODE"
            autoCapitalize="characters"
            className="w-24 rounded-xl border-2 border-gold/60 bg-forest-dark px-3 py-2 text-center font-display text-lg font-bold tracking-[0.3em] uppercase"
          />
          <button type="submit" className="rounded-full border-2 border-gold px-4 py-2 font-bold text-gold">
            Join
          </button>
        </form>
        <button onClick={startDemo} disabled={busy} className="rounded-full px-4 py-2 text-sm font-semibold text-gold underline-offset-4 hover:underline disabled:opacity-50">
          Try a demo championship
        </button>
        {getBackend().mode === "local" && (
          <span className="rounded-full bg-gold/15 px-3 py-1 text-xs text-gold">Offline mode: Supabase isn&apos;t connected, so everything stays on this device</span>
        )}
        {err && (
          <p role="alert" className="text-sm text-[#ff9a91]">
            {err}
          </p>
        )}
      </div>
    </main>
  );
}
