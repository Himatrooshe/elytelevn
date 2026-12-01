"use client";

import { useEffect, useRef } from "react";

// Old-film filter: flickering scratches, dust and hairs over a plain background.
type Scratch = { x: number; drift: number; width: number; strength: number; frames: number };

const between = (min: number, max: number) => min + Math.random() * (max - min);
const FRAME_MS = 1000 / 14;

export function Background({ video }: { video: string | null }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const player = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (video) { if (still) player.current?.pause(); return; }
    const element = canvas.current;
    const context = element?.getContext("2d");
    if (!element || !context) return;
    let width = 0, height = 0, frame = 0, last = 0;
    let scratches: Scratch[] = [];

    const scratch = (): Scratch => ({ x: between(0.04, 0.96) * width, drift: between(-3, 3), width: between(1, 3.5), strength: between(0.14, 0.34), frames: Math.round(between(10, 45)) });

    const draw = () => {
      const dark = document.documentElement.dataset.theme === "dark";
      const ink = (alpha: number) => dark ? `rgba(225,228,240,${alpha})` : `rgba(25,25,30,${alpha * 0.75})`;
      context.clearRect(0, 0, width, height);
      // The whole picture brightens now and then, like an uneven projector lamp.
      if (Math.random() < 0.12) { context.fillStyle = ink(between(0.008, 0.025)); context.fillRect(0, 0, width, height); }

      // Long vertical scratches that linger and wander sideways.
      if (!scratches.length || (scratches.length < 2 && Math.random() < 0.03)) scratches.push(scratch());
      context.lineCap = "round";
      for (const s of scratches) {
        s.x += s.drift + between(-1.5, 1.5); s.frames--;
        for (let y = between(-60, 0); y < height;) {
          const length = between(14, 90);
          if (Math.random() > 0.12) {
            context.strokeStyle = ink(s.strength * between(0.3, 1));
            context.lineWidth = s.width * between(0.5, 1.2);
            context.beginPath(); context.moveTo(s.x + between(-1, 1), y); context.lineTo(s.x + between(-1, 1), y + length); context.stroke();
          }
          y += length;
        }
      }
      scratches = scratches.filter(s => s.frames > 0);

      // Thin, brief lines.
      if (Math.random() < 0.3) {
        const x = between(0, width), y = between(0, height);
        context.strokeStyle = ink(between(0.15, 0.45)); context.lineWidth = 1;
        context.beginPath(); context.moveTo(x, y); context.lineTo(x + between(-4, 4), y + between(30, 180)); context.stroke();
      }

      // Soft specks of dust, mostly small with the odd large one.
      const specks = Math.round(between(3, 11) * Math.min(1.5, width / 900 + 0.4));
      for (let i = 0; i < specks; i++) {
        const x = between(0, width), y = between(0, height), radius = Math.random() < 0.08 ? between(4, 8) : between(0.6, 2.8), alpha = between(0.12, 0.55);
        context.fillStyle = ink(alpha * 0.3);
        context.beginPath(); context.ellipse(x, y, radius * 1.9, radius * 1.6, between(0, 3), 0, Math.PI * 2); context.fill();
        context.fillStyle = ink(alpha);
        context.beginPath(); context.ellipse(x, y, radius, radius * between(0.5, 1), between(0, 3), 0, Math.PI * 2); context.fill();
      }

      // Curled hairs caught on the film.
      if (Math.random() < 0.22) {
        let x = between(0, width), y = between(0, height), angle = between(0, Math.PI * 2);
        context.strokeStyle = ink(between(0.14, 0.32)); context.lineWidth = between(0.8, 2.2);
        context.beginPath(); context.moveTo(x, y);
        for (let i = Math.round(between(5, 14)); i > 0; i--) {
          angle += between(-0.8, 0.8);
          const midX = x + Math.cos(angle) * 12, midY = y + Math.sin(angle) * 12;
          x = midX + Math.cos(angle + between(-0.5, 0.5)) * 12; y = midY + Math.sin(angle + between(-0.5, 0.5)) * 12;
          context.quadraticCurveTo(midX, midY, x, y);
        }
        context.stroke();
      }
    };

    const resize = () => { width = element.width = window.innerWidth; height = element.height = window.innerHeight; scratches = []; draw(); };
    const loop = (time: number) => { if (time - last >= FRAME_MS) { draw(); last = time; } frame = requestAnimationFrame(loop); };
    const themeChange = new MutationObserver(draw);
    themeChange.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    window.addEventListener("resize", resize);
    resize();
    if (!still) frame = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(frame); themeChange.disconnect(); window.removeEventListener("resize", resize); };
  }, [video]);

  return <div className={`backdrop ${video ? "has-video" : ""}`} aria-hidden="true">
    {video ? <video ref={player} src={video} autoPlay muted loop playsInline/> : <canvas ref={canvas}/>}
  </div>;
}
