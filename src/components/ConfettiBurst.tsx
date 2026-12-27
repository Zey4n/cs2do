"use client";

import { useEffect, useRef } from "react";

interface ConfettiBurstProps {
  trigger: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  rotation: number;
  rotationSpeed: number;
  wobble: number;
  wobbleSpeed: number;
  shape: "rect" | "circle";
  alpha: number;
  decay: number;
}

const CONFETTI_COLORS = [
  "#7B1113", // UP Maroon
  "#0F5132", // UP Forest Green
  "#D4A017", // Academic Gold
  "#3E6891", // Indigo
  "#2E7478", // Teal
  "#E05A5A", // Warm Coral
];

export function ConfettiBurst({ trigger }: ConfettiBurstProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<Particle[]>([]);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    if (trigger <= 0) return;
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = window.innerWidth;
    const height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Spawn 2 festive bursts from bottom-left and bottom-right/center
    const origins = [
      { x: width * 0.25, y: height * 0.72, angleMin: -1.35, angleMax: -0.45 },
      { x: width * 0.75, y: height * 0.72, angleMin: -2.65, angleMax: -1.75 },
      { x: width * 0.5, y: height * 0.65, angleMin: -2.2, angleMax: -0.95 },
    ];

    const perOrigin = width < 640 ? 22 : 30;
    for (const origin of origins) {
      for (let i = 0; i < perOrigin; i++) {
        const angle =
          origin.angleMin +
          Math.random() * (origin.angleMax - origin.angleMin);
        const speed = 2.4 + Math.random() * 2.6;
        particlesRef.current.push({
          x: origin.x + (Math.random() - 0.5) * 40,
          y: origin.y + (Math.random() - 0.5) * 24,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 0.6,
          size: 5 + Math.random() * 5,
          color:
            CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
          rotation: Math.random() * Math.PI * 2,
          rotationSpeed: (Math.random() - 0.5) * 0.045,
          wobble: Math.random() * Math.PI * 2,
          wobbleSpeed: 0.02 + Math.random() * 0.025,
          shape: Math.random() > 0.25 ? "rect" : "circle",
          alpha: 1,
          decay: 0.0022 + Math.random() * 0.0018,
        });
      }
    }

    const step = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      ctx.clearRect(0, 0, w, h);

      const next: Particle[] = [];
      for (const p of particlesRef.current) {
        p.vx *= 0.968;
        p.vy = p.vy * 0.965 + 0.055; // very soft float + slow drift
        p.wobble += p.wobbleSpeed;
        p.x += p.vx + Math.sin(p.wobble) * 0.65;
        p.y += p.vy;
        p.rotation += p.rotationSpeed;
        p.alpha -= p.decay;

        if (p.alpha > 0.02 && p.y < h + 40) {
          next.push(p);
          ctx.save();
          ctx.globalAlpha = Math.max(0, p.alpha);
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rotation);
          ctx.fillStyle = p.color;
          if (p.shape === "rect") {
            const tilt = Math.cos(p.wobble);
            ctx.fillRect(
              -p.size * 0.5,
              -p.size * 0.3 * tilt,
              p.size,
              Math.max(2, p.size * 0.55 * Math.abs(tilt))
            );
          } else {
            ctx.beginPath();
            ctx.arc(0, 0, p.size * 0.38, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }
      }

      particlesRef.current = next;
      if (next.length > 0) {
        rafRef.current = window.requestAnimationFrame(step);
      } else {
        ctx.clearRect(0, 0, w, h);
        rafRef.current = null;
      }
    };

    if (rafRef.current === null) {
      rafRef.current = window.requestAnimationFrame(step);
    }
  }, [trigger]);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[100]"
    />
  );
}
