"use client";

import { useEffect, useRef, useState } from "react";
import { m } from "motion/react";

interface Star {
  x: number;
  y: number;
  radius: number;
  depth: number;
  baseAlpha: number;
  twinklePhase: number;
  twinkleSpeed: number;
  vx: number;
  vy: number;
  tint: string;
  isDiffraction: boolean;
}

interface Meteor {
  x: number;
  y: number;
  vx: number;
  vy: number;
  length: number;
  life: number;
  maxLife: number;
}

const STAR_TINTS = [
  "245, 243, 255", // Starlight white
  "220, 234, 255", // Ice blue
  "255, 214, 228", // Carina rose
  "255, 230, 190", // Warm gold dust
  "190, 244, 242", // Aurora cyan
];

const DIFFRACTION_SPRITE_PX = 64;

function createDiffractionSprite(tint: string): HTMLCanvasElement {
  const sprite = document.createElement("canvas");
  sprite.width = DIFFRACTION_SPRITE_PX;
  sprite.height = DIFFRACTION_SPRITE_PX;
  const sctx = sprite.getContext("2d");
  if (!sctx) return sprite;

  const half = DIFFRACTION_SPRITE_PX / 2;
  const gradH = sctx.createLinearGradient(0, half, DIFFRACTION_SPRITE_PX, half);
  gradH.addColorStop(0, `rgba(${tint}, 0)`);
  gradH.addColorStop(0.5, `rgba(${tint}, 0.9)`);
  gradH.addColorStop(1, `rgba(${tint}, 0)`);
  sctx.strokeStyle = gradH;
  sctx.lineWidth = 1.8;
  sctx.beginPath();
  sctx.moveTo(2, half);
  sctx.lineTo(DIFFRACTION_SPRITE_PX - 2, half);
  sctx.stroke();

  const gradV = sctx.createLinearGradient(half, 0, half, DIFFRACTION_SPRITE_PX);
  gradV.addColorStop(0, `rgba(${tint}, 0)`);
  gradV.addColorStop(0.5, `rgba(${tint}, 0.9)`);
  gradV.addColorStop(1, `rgba(${tint}, 0)`);
  sctx.strokeStyle = gradV;
  sctx.beginPath();
  sctx.moveTo(half, 2);
  sctx.lineTo(half, DIFFRACTION_SPRITE_PX - 2);
  sctx.stroke();

  return sprite;
}

function createStars(width: number, height: number, isCompact: boolean): Star[] {
  const areaFactor = Math.min(1.4, Math.max(0.65, (width * height) / (1280 * 780)));
  const farCount = Math.round((isCompact ? 45 : 95) * areaFactor);
  const midCount = Math.round((isCompact ? 28 : 54) * areaFactor);
  const nearCount = Math.round((isCompact ? 10 : 18) * areaFactor);
  const diffractionSlots = isCompact ? 3 : 6;

  const stars: Star[] = [];

  for (let i = 0; i < farCount; i++) {
    stars.push({
      x: Math.random() * width,
      y: Math.random() * height,
      radius: 0.45 + Math.random() * 0.7,
      depth: 0.25,
      baseAlpha: 0.26 + Math.random() * 0.34,
      twinklePhase: Math.random() * Math.PI * 2,
      twinkleSpeed: 0.7 + Math.random() * 1.1,
      vx: -3.2 - Math.random() * 2.2,
      vy: 1.1 + Math.random() * 1.2,
      tint: STAR_TINTS[i % 2],
      isDiffraction: false,
    });
  }

  for (let i = 0; i < midCount; i++) {
    stars.push({
      x: Math.random() * width,
      y: Math.random() * height,
      radius: 0.8 + Math.random() * 0.85,
      depth: 0.58,
      baseAlpha: 0.45 + Math.random() * 0.4,
      twinklePhase: Math.random() * Math.PI * 2,
      twinkleSpeed: 1.1 + Math.random() * 1.5,
      vx: -5.8 - Math.random() * 3.5,
      vy: 2.0 + Math.random() * 1.8,
      tint: STAR_TINTS[i % STAR_TINTS.length],
      isDiffraction: false,
    });
  }

  for (let i = 0; i < nearCount; i++) {
    const isDiffraction = i < diffractionSlots;
    stars.push({
      x: Math.random() * width,
      y: Math.random() * height,
      radius: isDiffraction ? 1.5 + Math.random() * 0.7 : 1.1 + Math.random() * 0.75,
      depth: 1.0,
      baseAlpha: isDiffraction ? 0.78 + Math.random() * 0.2 : 0.62 + Math.random() * 0.3,
      twinklePhase: Math.random() * Math.PI * 2,
      twinkleSpeed: 1.4 + Math.random() * 1.8,
      vx: -9.5 - Math.random() * 4.5,
      vy: 3.1 + Math.random() * 2.4,
      tint: STAR_TINTS[(i + 2) % STAR_TINTS.length],
      isDiffraction,
    });
  }

  return stars;
}

function spawnMeteor(width: number, height: number): Meteor {
  const startX = width * (0.28 + Math.random() * 0.68);
  const startY = height * (0.04 + Math.random() * 0.34);
  const speed = 640 + Math.random() * 260;
  const angle = Math.PI * (0.72 + Math.random() * 0.12);
  return {
    x: startX,
    y: startY,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    length: 85 + Math.random() * 65,
    life: 0,
    maxLife: 0.95 + Math.random() * 0.35,
  };
}

export function CosmosBackdrop() {
  const [isCosmos, setIsCosmos] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sheenRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const syncTheme = () => {
      setIsCosmos(document.documentElement.dataset.theme === "cosmos");
    };
    syncTheme();

    const observer = new MutationObserver(syncTheme);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });

    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!isCosmos) return;
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    const finePointerQuery = window.matchMedia(
      "(hover: hover) and (pointer: fine)"
    );

    const diffractionSprites = new Map<string, HTMLCanvasElement>();
    for (const tint of STAR_TINTS) {
      diffractionSprites.set(tint, createDiffractionSprite(tint));
    }

    let width = 1280;
    let height = 720;
    let initialized = false;
    let stars: Star[] = [];
    const meteors: Meteor[] = [];
    let nextMeteorIn = 3.2;
    let minFrameMs = 0;

    const pointerTarget = { x: 0, y: 0 };
    const pointerSmooth = { x: 0, y: 0 };

    const updateSize = () => {
      const rect = container.getBoundingClientRect();
      const isCompact = window.innerWidth < 768 || !finePointerQuery.matches;
      minFrameMs = isCompact ? 33 : 0;

      const nextWidth = Math.max(
        320,
        container.clientWidth || Math.round(rect.width)
      );
      const nextHeight = Math.max(
        320,
        container.clientHeight || Math.round(rect.height)
      );

      if (
        initialized &&
        isCompact &&
        nextWidth === width &&
        Math.abs(nextHeight - height) < 240
      ) {
        return;
      }

      const cssZoom =
        parseFloat(getComputedStyle(document.documentElement).zoom) || 1;
      const dprCap = isCompact ? 1.5 : 2;
      const scaleFactor =
        Math.min(dprCap, window.devicePixelRatio || 1) *
        (Number.isFinite(cssZoom) && cssZoom > 0 ? cssZoom : 1);

      width = nextWidth;
      height = nextHeight;
      initialized = true;

      canvas.width = Math.round(width * scaleFactor);
      canvas.height = Math.round(height * scaleFactor);
      ctx.setTransform(scaleFactor, 0, 0, scaleFactor, 0, 0);

      stars = createStars(width, height, window.innerWidth < 768);
    };

    updateSize();

    const handlePointerMove = (e: PointerEvent) => {
      if (!finePointerQuery.matches) return;
      const rect = container.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const nx = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      const ny = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
      pointerTarget.x = (nx - 0.5) * 2;
      pointerTarget.y = (ny - 0.5) * 2;

      if (sheenRef.current) {
        sheenRef.current.style.setProperty(
          "--cosmos-mx",
          `${(nx * 100).toFixed(2)}%`
        );
        sheenRef.current.style.setProperty(
          "--cosmos-my",
          `${(ny * 100).toFixed(2)}%`
        );
      }
    };

    const handlePointerLeave = () => {
      pointerTarget.x = 0;
      pointerTarget.y = 0;
    };

    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;

    const drawFrame = (now: number) => {
      if (document.hidden) {
        rafId = 0;
        return;
      }

      if (minFrameMs > 0 && now - lastTime < minFrameMs) {
        rafId = window.requestAnimationFrame(drawFrame);
        return;
      }

      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      elapsed += dt;

      // Smooth spring damping toward desktop cursor target without React re-renders
      const lerp = 1 - Math.exp(-5.5 * dt);
      pointerSmooth.x += (pointerTarget.x - pointerSmooth.x) * lerp;
      pointerSmooth.y += (pointerTarget.y - pointerSmooth.y) * lerp;

      ctx.clearRect(0, 0, width, height);

      const parallaxRange = 16;
      for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        if (s.x < -8) s.x = width + 8;
        if (s.y > height + 8) s.y = -8;

        const px = s.x - pointerSmooth.x * s.depth * parallaxRange;
        const py = s.y - pointerSmooth.y * s.depth * parallaxRange;

        const twinkle =
          0.62 + 0.38 * Math.sin(elapsed * s.twinkleSpeed + s.twinklePhase);
        const alpha = Math.min(1, s.baseAlpha * twinkle);

        ctx.fillStyle = `rgba(${s.tint}, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(px, py, s.radius, 0, Math.PI * 2);
        ctx.fill();

        if (s.isDiffraction) {
          const sprite = diffractionSprites.get(s.tint);
          if (sprite) {
            const spikeSize = s.radius * (9.2 + 2.8 * twinkle);
            const halfSize = spikeSize / 2;
            ctx.globalAlpha = Math.min(1, alpha * 0.72);
            ctx.drawImage(
              sprite,
              px - halfSize,
              py - halfSize,
              spikeSize,
              spikeSize
            );
            ctx.globalAlpha = 1;
          }
        }
      }

      // Periodic diagonal shooting stars
      nextMeteorIn -= dt;
      if (nextMeteorIn <= 0) {
        meteors.push(spawnMeteor(width, height));
        nextMeteorIn = 8.5 + Math.random() * 6.0;
      }

      for (let i = meteors.length - 1; i >= 0; i--) {
        const meteor = meteors[i];
        meteor.life += dt;
        if (meteor.life >= meteor.maxLife) {
          meteors.splice(i, 1);
          continue;
        }

        meteor.x += meteor.vx * dt;
        meteor.y += meteor.vy * dt;

        const progress = meteor.life / meteor.maxLife;
        const opacity = Math.sin(progress * Math.PI);
        const speed = Math.hypot(meteor.vx, meteor.vy);
        const tailX = meteor.x - (meteor.vx / speed) * meteor.length;
        const tailY = meteor.y - (meteor.vy / speed) * meteor.length;

        const tailGrad = ctx.createLinearGradient(
          tailX,
          tailY,
          meteor.x,
          meteor.y
        );
        tailGrad.addColorStop(0, "rgba(223, 87, 123, 0)");
        tailGrad.addColorStop(0.55, `rgba(190, 214, 255, ${(opacity * 0.42).toFixed(3)})`);
        tailGrad.addColorStop(1, `rgba(255, 250, 255, ${(opacity * 0.95).toFixed(3)})`);

        ctx.strokeStyle = tailGrad;
        ctx.lineWidth = 1.65;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(tailX, tailY);
        ctx.lineTo(meteor.x, meteor.y);
        ctx.stroke();

        ctx.fillStyle = `rgba(255, 250, 255, ${(opacity * 0.95).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(meteor.x, meteor.y, 1.5, 0, Math.PI * 2);
        ctx.fill();
      }

      rafId = window.requestAnimationFrame(drawFrame);
    };

    const startLoop = () => {
      if (rafId || document.hidden) return;
      lastTime = performance.now();
      rafId = window.requestAnimationFrame(drawFrame);
    };

    const handleVisibility = () => {
      if (document.hidden) {
        if (rafId) {
          window.cancelAnimationFrame(rafId);
          rafId = 0;
        }
      } else {
        startLoop();
      }
    };

    window.addEventListener("resize", updateSize);
    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    window.addEventListener("pointerleave", handlePointerLeave);
    document.addEventListener("visibilitychange", handleVisibility);

    startLoop();

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", updateSize);
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerleave", handlePointerLeave);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [isCosmos]);

  if (!isCosmos) {
    return null;
  }

  return (
    <m.div
      ref={containerRef}
      aria-hidden="true"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
      className="pointer-events-none fixed top-0 left-0 z-0 h-[100lvh] w-full overflow-hidden"
      style={{
        background:
          "linear-gradient(155deg, #05040d 0%, #090717 48%, #050814 100%)",
      }}
    >
      {/* Drifting Nebula Cloud 1 — Carina Rose-Magenta & Violet */}
      <div
        className="absolute -top-[28%] -left-[18%] h-[115%] w-[95%] will-change-transform"
        style={{
          background:
            "radial-gradient(ellipse 62% 52% at 44% 46%, rgba(164, 46, 118, 0.34) 0%, rgba(104, 42, 168, 0.16) 44%, transparent 72%)",
          animation: "cs2do-nebula-drift-a 32s ease-in-out infinite",
        }}
      />

      {/* Drifting Nebula Cloud 2 — Cosmic Cerulean-Teal */}
      <div
        className="absolute -right-[20%] -bottom-[28%] h-[110%] w-[90%] will-change-transform"
        style={{
          background:
            "radial-gradient(ellipse 58% 54% at 54% 52%, rgba(22, 134, 154, 0.30) 0%, rgba(46, 62, 164, 0.14) 46%, transparent 72%)",
          animation: "cs2do-nebula-drift-b 38s ease-in-out infinite",
        }}
      />

      {/* Drifting Nebula Cloud 3 — Distant Stardust Gold & Amethyst */}
      <div
        className="absolute -top-[14%] right-[4%] h-[78%] w-[64%] will-change-transform"
        style={{
          background:
            "radial-gradient(ellipse 54% 48% at 52% 45%, rgba(212, 142, 58, 0.17) 0%, rgba(128, 66, 204, 0.12) 45%, transparent 70%)",
          animation: "cs2do-nebula-drift-c 44s ease-in-out infinite",
        }}
      />

      {/* Whisper-fine Celestial Orbital Coordinate Arcs */}
      <svg
        viewBox="0 0 800 800"
        fill="none"
        className="absolute -top-[18%] -right-[14%] h-[820px] w-[820px] opacity-[0.07]"
        style={{
          animation: "cs2do-orbit-spin 150s linear infinite",
        }}
      >
        <circle
          cx="400"
          cy="400"
          r="210"
          stroke="#dcd2ff"
          strokeWidth="1"
          strokeDasharray="3 10"
        />
        <circle
          cx="400"
          cy="400"
          r="305"
          stroke="#dcd2ff"
          strokeWidth="0.9"
          strokeDasharray="1 14"
        />
        <circle
          cx="400"
          cy="400"
          r="380"
          stroke="#eab86b"
          strokeWidth="0.75"
          strokeOpacity="0.65"
        />
      </svg>

      {/* Multi-depth Parallax Starfield, JWST Diffraction Stars & Meteors */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 block h-full w-full"
      />

      {/* Cursor-linked Starlight Sheen */}
      <div
        ref={sheenRef}
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(460px circle at var(--cosmos-mx, 50%) var(--cosmos-my, 28%), rgba(208, 192, 255, 0.08), transparent 72%)",
        }}
      />
    </m.div>
  );
}
