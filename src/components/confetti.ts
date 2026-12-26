"use client";

import confetti from "canvas-confetti";

const COLOURS = ["#E5C583", "#B83C36", "#FFF0D2", "#2E6E47", "#ffcf6a"];

export function celebrate(big = true) {
  if (typeof window === "undefined" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const end = Date.now() + (big ? 3200 : 1200);
  const frame = () => {
    confetti({ particleCount: 6, angle: 60, spread: 70, origin: { x: 0, y: 0.7 }, colors: COLOURS, zIndex: 9999 });
    confetti({ particleCount: 6, angle: 120, spread: 70, origin: { x: 1, y: 0.7 }, colors: COLOURS, zIndex: 9999 });
    if (Date.now() < end) requestAnimationFrame(frame);
  };
  confetti({ particleCount: 160, spread: 100, startVelocity: 55, origin: { y: 0.55 }, colors: COLOURS, zIndex: 9999 });
  frame();
}
