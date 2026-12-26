"use client";

import { Maximize } from "lucide-react";
import { useEffect, useState } from "react";
import { Scene, ShowHeader, Stage16x9 } from "@/components/decor";
import { SceneRouter } from "@/components/scenes";
import { useRoom } from "@/lib/useRoom";

export function DisplayClient({ code }: { code: string }) {
  const { room, players, loaded } = useRoom(code);
  const [showFs, setShowFs] = useState(true);

  useEffect(() => {
    let t = setTimeout(() => setShowFs(false), 6000);
    const onMove = () => {
      setShowFs(true);
      clearTimeout(t);
      t = setTimeout(() => setShowFs(false), 3000);
    };
    window.addEventListener("pointermove", onMove);
    return () => {
      clearTimeout(t);
      window.removeEventListener("pointermove", onMove);
    };
  }, []);

  return (
    <main className={`h-dvh w-screen bg-forest-dark ${showFs ? "" : "cursor-none"}`}>
      <Stage16x9 className="h-full w-full">
        {room ? (
          <SceneRouter room={room} players={players} />
        ) : (
          <Scene>
            <ShowHeader />
            <div className="flex flex-1 items-center justify-center font-display text-[70px] font-black">
              {loaded ? `We can't find show ${code}` : "Warming up the studio…"}
            </div>
          </Scene>
        )}
      </Stage16x9>
      {showFs && (
        <button
          onClick={() => document.documentElement.requestFullscreen?.()}
          className="fixed right-4 top-4 flex cursor-pointer items-center gap-2 rounded-full border-2 border-gold bg-forest-dark/80 px-4 py-2 text-sm font-bold text-gold"
        >
          <Maximize size={16} /> Full screen
        </button>
      )}
    </main>
  );
}
