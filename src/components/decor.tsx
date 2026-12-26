"use client";

import { Bell, CandyCane, Flame, Gift, Megaphone, Snowflake, Star, TreePine, Wind, type LucideProps } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import type { GameIconKey } from "@/lib/games";
import type { TeamIconKey } from "@/lib/types";

/* 16:9 stage: everything for the TV is designed at 1920 x 1080 and scaled to fit. */
export function Stage16x9({ children, className = "" }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => {
      const { width, height } = e.contentRect;
      setScale(Math.min(width / 1920, height / 1080));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return (
    <div ref={ref} className={`relative overflow-hidden bg-forest-dark ${className}`}>
      <div
        className="absolute left-1/2 top-1/2 h-[1080px] w-[1920px] origin-center"
        style={{ transform: `translate(-50%, -50%) scale(${scale})`, opacity: scale ? 1 : 0 }}
      >
        {children}
      </div>
    </div>
  );
}

/* Gold marquee frame with chasing bulbs. */
export function Marquee({ w = 1920, h = 1080, inset = 26, radius = 70 }: { w?: number; h?: number; inset?: number; radius?: number }) {
  const track = 46;
  const x = inset + track / 2;
  const rw = w - x * 2;
  const rh = h - x * 2;
  const r = radius;
  const perimeter = 2 * (rw + rh) - 8 * r + 2 * Math.PI * r;
  const n = Math.round(perimeter / 96);
  const gap = perimeter / (2 * n);
  const rectProps = { x, y: x, width: rw, height: rh, rx: r, fill: "none" } as const;
  return (
    <svg className="pointer-events-none absolute inset-0" width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden>
      <defs>
        <filter id="bulb-glow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="5" />
        </filter>
      </defs>
      <rect {...rectProps} stroke="#000" strokeOpacity={0.35} strokeWidth={track + 18} />
      <rect {...rectProps} stroke="#2a1c0c" strokeWidth={track} />
      <rect {...rectProps} x={x - track / 2} y={x - track / 2} width={rw + track} height={rh + track} rx={r + track / 2} stroke="#E5C583" strokeWidth={4} />
      <rect {...rectProps} x={x + track / 2} y={x + track / 2} width={rw - track} height={rh - track} rx={Math.max(r - track / 2, 4)} stroke="#E5C583" strokeWidth={3} />
      {[0, 1].map((layer) => (
        <g key={layer} className={layer ? "bulbs-b" : "bulbs-a"}>
          <rect {...rectProps} stroke="#ffcf6a" strokeWidth={22} strokeLinecap="round" strokeDasharray={`0 ${gap * 2}`} strokeDashoffset={-layer * gap} filter="url(#bulb-glow)" opacity={0.8} />
          <rect {...rectProps} stroke="#fff4cf" strokeWidth={14} strokeLinecap="round" strokeDasharray={`0 ${gap * 2}`} strokeDashoffset={-layer * gap} />
        </g>
      ))}
    </svg>
  );
}

export function Sparkle({ size = 40, className = "", style }: { size?: number; className?: string; style?: CSSProperties }) {
  return (
    <svg width={size} height={size} viewBox="-1 -1 2 2" className={className} style={style} aria-hidden>
      <path d="M0,-1 C.1,-.1 .1,-.1 1,0 C.1,.1 .1,.1 0,1 C-.1,.1 -.1,.1 -1,0 C-.1,-.1 -.1,-.1 0,-1Z" fill="#E5C583" />
    </svg>
  );
}

/* A fir sprig with berries for the corners. Drawn procedurally so it scales cleanly. */
export function PineSprig({ size = 340, flip = false, rotate = 0, className = "", style }: { size?: number; flip?: boolean; rotate?: number; className?: string; style?: CSSProperties }) {
  const needles = useMemo(() => {
    const out: { x1: number; y1: number; x2: number; y2: number; c: string }[] = [];
    const branches = [
      { sx: 0, sy: 0, ex: 300, ey: 120, len: 26 },
      { sx: 40, sy: 16, ex: 150, ey: 230, len: 22 },
      { sx: 120, sy: 48, ex: 290, ey: 20, len: 20 },
    ];
    branches.forEach((b, bi) => {
      const steps = 34;
      for (let i = 2; i < steps; i++) {
        const t = i / steps;
        const x = b.sx + (b.ex - b.sx) * t;
        const y = b.sy + (b.ey - b.sy) * t;
        const ang = Math.atan2(b.ey - b.sy, b.ex - b.sx);
        const l = b.len * (1 - t * 0.45);
        for (const side of [-1, 1]) {
          const a = ang + side * 0.95;
          out.push({ x1: x, y1: y, x2: x + Math.cos(a) * l, y2: y + Math.sin(a) * l, c: (i + bi + (side > 0 ? 1 : 0)) % 3 === 0 ? "#3f7a4f" : "#2b5c3b" });
        }
      }
    });
    return out;
  }, []);
  return (
    <svg
      width={size}
      height={size}
      viewBox="-20 -20 340 280"
      className={`pointer-events-none ${className}`}
      style={{ transform: `${flip ? "scaleX(-1) " : ""}rotate(${rotate}deg)`, ...style }}
      aria-hidden
    >
      <path d="M0,0 L300,120 M40,16 L150,230 M120,48 L290,20" stroke="#5a3d22" strokeWidth={4} strokeLinecap="round" />
      {needles.map((n, i) => (
        <line key={i} x1={n.x1} y1={n.y1} x2={n.x2} y2={n.y2} stroke={n.c} strokeWidth={3.2} strokeLinecap="round" />
      ))}
      {[
        [96, 62],
        [114, 76],
        [92, 84],
      ].map(([cx, cy], i) => (
        <g key={i}>
          <circle cx={cx} cy={cy} r={11} fill="#B83C36" />
          <circle cx={cx - 3} cy={cy - 4} r={3} fill="#f6b3a6" opacity={0.8} />
        </g>
      ))}
    </svg>
  );
}

export function CornerSprigs({ size = 360 }: { size?: number }) {
  return (
    <>
      <PineSprig size={size} className="absolute -left-6 -top-6" />
      <PineSprig size={size} flip className="absolute -right-6 -top-6" />
      <PineSprig size={size} rotate={180} flip className="absolute -bottom-6 -left-6" />
      <PineSprig size={size} rotate={180} className="absolute -bottom-6 -right-6" />
    </>
  );
}

export function Snowfall({ count = 28 }: { count?: number }) {
  const flakes = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        left: (i * 37.7) % 100,
        size: 3 + ((i * 7) % 5),
        dur: 11 + ((i * 13) % 9),
        delay: -((i * 5.3) % 18),
        drift: ((i % 5) - 2) * 18,
        o: 0.25 + ((i * 3) % 5) / 12,
      })),
    [count],
  );
  return (
    <div className="snow pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      {flakes.map((f, i) => (
        <span
          key={i}
          className="absolute top-0 rounded-full bg-cream"
          style={
            {
              left: `${f.left}%`,
              width: f.size,
              height: f.size,
              opacity: f.o,
              animation: `fall ${f.dur}s linear ${f.delay}s infinite`,
              "--drift": `${f.drift}px`,
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}

/* "THE GREAT CHRISTMAS" + red "GAME SHOW" pill used at the top of most scenes. */
export function ShowHeader({ scale = 1 }: { scale?: number }) {
  return (
    <div className="flex flex-col items-center" style={{ transform: `scale(${scale})`, transformOrigin: "top center" }}>
      <div className="flex items-center gap-5 font-display text-[30px] font-semibold uppercase tracking-[0.32em] text-cream">
        <span className="h-[2px] w-24 bg-gold/70" />
        The Great Christmas
        <span className="h-[2px] w-24 bg-gold/70" />
      </div>
      <RedPill className="mt-3 px-10 py-1.5 text-[34px]">Game Show</RedPill>
    </div>
  );
}

export function RedPill({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <span
      className={`inline-block rounded-full bg-cranberry font-display font-bold uppercase tracking-[0.08em] text-cream ${className}`}
      style={{ boxShadow: "0 0 0 3px #E5C583, 0 0 0 6px rgba(8,31,25,.7), 0 8px 20px rgba(0,0,0,.4)" }}
    >
      {children}
    </span>
  );
}

/* Cream banner with diamond studs, like "MEET THE CONTESTANTS". */
export function Plaque({ children, className = "", lines = true }: { children: ReactNode; className?: string; lines?: boolean }) {
  return (
    <div className="flex items-center justify-center gap-6">
      {lines && <span className="h-[3px] w-40 bg-gold/70" />}
      <div
        className={`paper relative rounded-full px-20 py-3 text-center font-display font-black uppercase text-forest ${className}`}
        style={{ boxShadow: "0 0 0 4px #E5C583, 0 0 0 7px rgba(8,31,25,.7), 0 12px 28px rgba(0,0,0,.4)" }}
      >
        <span className="absolute left-7 top-1/2 h-3 w-3 -translate-y-1/2 rotate-45 bg-gold-deep" />
        {children}
        <span className="absolute right-7 top-1/2 h-3 w-3 -translate-y-1/2 rotate-45 bg-gold-deep" />
      </div>
      {lines && <span className="h-[3px] w-40 bg-gold/70" />}
    </div>
  );
}

export function Ribbon({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <span
      className={`relative inline-block bg-cranberry px-10 py-2 font-sans font-extrabold uppercase tracking-[0.08em] text-cream ${className}`}
      style={{
        clipPath: "polygon(0 0, 100% 0, calc(100% - 22px) 50%, 100% 100%, 0 100%, 22px 50%)",
        boxShadow: "inset 0 0 0 3px #E5C583",
      }}
    >
      {children}
    </span>
  );
}

const ICONS: Record<TeamIconKey, (p: LucideProps) => ReactNode> = {
  gift: (p) => <Gift {...p} />,
  tree: (p) => <TreePine {...p} />,
  bell: (p) => <Bell {...p} />,
  snowflake: (p) => <Snowflake {...p} />,
  star: (p) => <Star {...p} />,
  candy: (p) => <CandyCane {...p} />,
};

export function TeamIcon({ icon, ...p }: { icon: TeamIconKey } & LucideProps) {
  return <>{ICONS[icon]({ strokeWidth: 2, ...p })}</>;
}

const GAME_ICONS: Record<GameIconKey, (p: LucideProps) => ReactNode> = {
  wind: (p) => <Wind {...p} />,
  flame: (p) => <Flame {...p} />,
  candy: (p) => <CandyCane {...p} />,
  gift: (p) => <Gift {...p} />,
  bell: (p) => <Bell {...p} />,
  megaphone: (p) => <Megaphone {...p} />,
};

export function GameIcon({ icon, ...p }: { icon: GameIconKey } & LucideProps) {
  return <>{GAME_ICONS[icon]({ strokeWidth: 2, "aria-hidden": true, ...p })}</>;
}

/* Base TV scene: velvet, marquee, sprigs and optional snow. */
export function Scene({ children, snow = true, sprigs = true }: { children: ReactNode; snow?: boolean; sprigs?: boolean }) {
  return (
    <div className="velvet absolute inset-0 overflow-hidden">
      {snow && <Snowfall />}
      <Marquee />
      {sprigs && <CornerSprigs />}
      <div className="absolute inset-[96px] flex flex-col">{children}</div>
    </div>
  );
}
