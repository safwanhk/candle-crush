"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

interface Particle {
  x: number;
  y: number;
  alpha: number;
  size: number;
  rot: number;
  spin: number;
  image: HTMLImageElement;
  onVilla: boolean;
}

const GLOW_SPRITE_SIZE = 96;

function createGlowSprite(): HTMLCanvasElement | null {
  const sprite = document.createElement("canvas");
  sprite.width = GLOW_SPRITE_SIZE;
  sprite.height = GLOW_SPRITE_SIZE;
  const sctx = sprite.getContext("2d");
  if (!sctx) return null;

  const half = GLOW_SPRITE_SIZE / 2;
  const grad = sctx.createRadialGradient(half, half, 0, half, half, half);
  grad.addColorStop(0, "rgba(60, 60, 250, 0.72)");
  grad.addColorStop(0.42, "rgba(116, 98, 255, 0.4)");
  grad.addColorStop(0.72, "rgba(153, 69, 255, 0.18)");
  grad.addColorStop(1, "rgba(153, 69, 255, 0)");

  sctx.fillStyle = grad;
  sctx.fillRect(0, 0, GLOW_SPRITE_SIZE, GLOW_SPRITE_SIZE);
  return sprite;
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

/**
 * Lightweight Castoria cube trail with an elevated live Villa cursor halo.
 * Skips touch devices & reduced-motion, idles when empty, and uses a single
 * pre-baked 96x96 offscreen radial glow sprite (zero per-frame shadowBlur).
 */
export function TechCursor() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pathname = usePathname();
  const isVillaRouteRef = useRef(false);

  useEffect(() => {
    isVillaRouteRef.current = Boolean(pathname?.startsWith("/villa"));
  }, [pathname]);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const coarse = window.matchMedia("(pointer: coarse)").matches;
    if (reduce || coarse) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    const glowSprite = createGlowSprite();
    const particles: Particle[] = [];
    let raf = 0;
    let running = false;
    let lastSpawn = 0;
    let img: HTMLImageElement | null = null;

    let pointerInside = false;
    let hoveringVilla = false;
    let pointerX = 0;
    let pointerY = 0;
    let haloX = 0;
    let haloY = 0;
    let haloInitialized = false;
    let villaIntensity = 0;

    const resize = () => {
      const dpr = Math.min(1.25, window.devicePixelRatio || 1);
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      canvas.style.width = `${window.innerWidth}px`;
      canvas.style.height = `${window.innerHeight}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const cube = new Image();
    cube.src = "/castoria-logo.png";
    cube.onload = () => {
      img = cube;
    };

    const isVillaActive = () =>
      pointerInside &&
      (isVillaRouteRef.current ||
        window.location.pathname.startsWith("/villa") ||
        hoveringVilla);

    const stop = () => {
      running = false;
      cancelAnimationFrame(raf);
      raf = 0;
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    };

    const tick = (now: number) => {
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

      const targetIntensity = isVillaActive() ? 1 : 0;
      villaIntensity += (targetIntensity - villaIntensity) * 0.14;

      if (haloInitialized) {
        haloX += (pointerX - haloX) * 0.22;
        haloY += (pointerY - haloY) * 0.22;
      }

      // Draw Castoria logo trail particles
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.y -= p.onVilla ? 0.72 : 0.65;
        p.rot += p.spin;
        p.alpha -= p.onVilla ? 0.055 : 0.07;
        if (p.alpha <= 0) {
          particles.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.translate(p.x, p.y);
        if (p.onVilla && glowSprite) {
          const glowSize = p.size * 2.25;
          ctx.globalAlpha = p.alpha * 0.62;
          ctx.drawImage(
            glowSprite,
            -glowSize / 2,
            -glowSize / 2,
            glowSize,
            glowSize,
          );
        }
        ctx.rotate(p.rot);
        ctx.globalAlpha = p.alpha;
        ctx.drawImage(p.image, -p.size / 2, -p.size / 2, p.size, p.size);
        ctx.restore();
      }

      // Draw live highlighted Castoria Villa cursor halo + orbiting miniature logo badge
      if (villaIntensity > 0.015 && haloInitialized) {
        const pulse = Math.sin(now * 0.0052);
        const glowRadius = 82 + pulse * 6;

        if (glowSprite) {
          ctx.save();
          ctx.globalAlpha = 0.78 * villaIntensity;
          ctx.drawImage(
            glowSprite,
            haloX - glowRadius / 2,
            haloY - glowRadius / 2,
            glowRadius,
            glowRadius,
          );
          ctx.restore();
        }

        // Razor-sharp pulsing cobalt-periwinkle ring (r = 18..21)
        const ringRadius = 19.5 + pulse * 1.5;
        ctx.save();
        ctx.beginPath();
        ctx.arc(haloX, haloY, ringRadius, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(124, 133, 255, ${(0.72 + pulse * 0.14) * villaIntensity})`;
        ctx.lineWidth = 1.25;
        ctx.stroke();
        ctx.restore();

        // Crisp miniature Castoria logo badge gently orbiting beside the pointer
        if (img) {
          const orbitAngle = now * 0.0022;
          const badgeSize = 18;
          const badgeCenterX = haloX + 19 + Math.cos(orbitAngle) * 2.6;
          const badgeCenterY = haloY - 19 + Math.sin(orbitAngle) * 2.6;
          const bx = badgeCenterX - badgeSize / 2;
          const by = badgeCenterY - badgeSize / 2;

          ctx.save();
          if (glowSprite) {
            ctx.globalAlpha = 0.65 * villaIntensity;
            ctx.drawImage(
              glowSprite,
              badgeCenterX - 18,
              badgeCenterY - 18,
              36,
              36,
            );
          }

          ctx.globalAlpha = 0.96 * villaIntensity;
          drawRoundedRectPath(ctx, bx, by, badgeSize, badgeSize, 4.5);
          ctx.save();
          ctx.clip();
          ctx.drawImage(img, bx, by, badgeSize, badgeSize);
          ctx.restore();

          drawRoundedRectPath(ctx, bx, by, badgeSize, badgeSize, 4.5);
          ctx.strokeStyle = `rgba(165, 174, 255, ${0.88 * villaIntensity})`;
          ctx.lineWidth = 1;
          ctx.stroke();
          ctx.restore();
        }
      }

      if (particles.length === 0 && targetIntensity === 0 && villaIntensity <= 0.015) {
        villaIntensity = 0;
        stop();
        return;
      }

      raf = requestAnimationFrame(tick);
    };

    const start = () => {
      if (running) return;
      running = true;
      raf = requestAnimationFrame(tick);
    };

    const onMove = (e: MouseEvent) => {
      pointerInside = true;
      pointerX = e.clientX;
      pointerY = e.clientY;

      if (!haloInitialized) {
        haloX = pointerX;
        haloY = pointerY;
        haloInitialized = true;
      }

      const targetEl =
        e.target instanceof Element ? e.target : null;
      hoveringVilla = Boolean(targetEl?.closest("#villa, .lounge"));

      const onVilla = isVillaActive();
      if (onVilla) {
        start();
      }

      if (!img) return;
      const now = performance.now();
      if (now - lastSpawn < (onVilla ? 45 : 55)) return;
      lastSpawn = now;

      particles.push({
        x: e.clientX,
        y: e.clientY,
        alpha: onVilla ? 0.92 : 0.75,
        size: onVilla ? 18 + Math.random() * 8 : 14 + Math.random() * 8,
        rot: (Math.random() - 0.5) * 0.5,
        spin: (Math.random() - 0.5) * 0.06,
        image: img,
        onVilla,
      });
      if (particles.length > 22) particles.splice(0, particles.length - 22);
      start();
    };

    const onLeave = () => {
      pointerInside = false;
      hoveringVilla = false;
    };

    window.addEventListener("resize", resize);
    window.addEventListener("mousemove", onMove, { passive: true });
    document.addEventListener("mouseleave", onLeave);
    window.addEventListener("blur", onLeave);

    return () => {
      stop();
      window.removeEventListener("resize", resize);
      window.removeEventListener("mousemove", onMove);
      document.removeEventListener("mouseleave", onLeave);
      window.removeEventListener("blur", onLeave);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden
      className="pointer-events-none fixed inset-0 z-[60] h-full w-full"
    />
  );
}

export default TechCursor;
