"use client";

import { useEffect, useRef } from "react";

const GRID_STEP = 28;
const DISTURB_RADIUS = 165;
const MAX_DISPLACE = 5.5;

/**
 * Full-viewport dull clinical dot matrix + cursor-following sage ambient glow.
 * Rendered at z-0 before BackgroundDna so it stays behind the DNA helix and foreground UI.
 */
export function InteractiveDotBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const glowRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const glow = glowRef.current;
    if (!canvas || !glow) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    let reducedMotion = motionQuery.matches;
    let isDark = document.documentElement.getAttribute("data-theme") === "dark";

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    let targetX = width * 0.22;
    let targetY = height * 0.2;
    let glowX = targetX;
    let glowY = targetY;
    let pointerActive = false;
    let rafId = 0;

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      if (!pointerActive) {
        targetX = width * 0.22;
        targetY = height * 0.2;
        glowX = targetX;
        glowY = targetY;
      }
      glow.style.transform = `translate3d(${glowX}px, ${glowY}px, 0)`;
    };

    const drawFrame = (timeMs: number) => {
      const timeSec = timeMs * 0.001;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      // Muted, low-contrast sage-olive tones so the lattice reads softly in both themes.
      const rgb = isDark ? "148, 168, 135" : "92, 111, 93";
      const baseAlpha = isDark ? 0.12 : 0.13;
      const boostAlpha = isDark ? 0.17 : 0.19;
      const radiusSq = DISTURB_RADIUS * DISTURB_RADIUS;
      const fadeMargin = 32;

      const offsetX = ((width % GRID_STEP) * 0.5) || GRID_STEP * 0.5;
      const offsetY = ((height % GRID_STEP) * 0.5) || GRID_STEP * 0.5;

      for (let gx = offsetX; gx < width; gx += GRID_STEP) {
        const edgeX = Math.min(gx / fadeMargin, (width - gx) / fadeMargin, 1);
        if (edgeX <= 0) continue;

        for (let gy = offsetY; gy < height; gy += GRID_STEP) {
          const edgeY = Math.min(gy / fadeMargin, (height - gy) / fadeMargin, 1);
          const edgeFade = Math.min(edgeX, edgeY);
          if (edgeFade <= 0) continue;

          const dx = gx - glowX;
          const dy = gy - glowY;
          const distSq = dx * dx + dy * dy;

          let drawX = gx;
          let drawY = gy;
          let alpha = baseAlpha * edgeFade;
          let dotRadius = 0.85;

          if (distSq < radiusSq && distSq > 0.001) {
            const dist = Math.sqrt(distSq);
            const falloff = 1 - dist / DISTURB_RADIUS;
            const smooth = falloff * falloff;

            const wave = reducedMotion
              ? 1
              : 0.78 + 0.22 * Math.sin(timeSec * 2.4 - dist * 0.055);
            const shift = MAX_DISPLACE * smooth * wave;
            const invDist = 1 / dist;

            drawX += dx * invDist * shift;
            drawY += dy * invDist * shift;
            alpha = (baseAlpha + boostAlpha * smooth) * edgeFade;
            dotRadius = 0.85 + 0.3 * smooth;
          }

          ctx.fillStyle = `rgba(${rgb}, ${alpha.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(drawX, drawY, dotRadius, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    };

    const tick = (now: number) => {
      glowX += (targetX - glowX) * 0.1;
      glowY += (targetY - glowY) * 0.1;
      glow.style.transform = `translate3d(${glowX}px, ${glowY}px, 0)`;
      drawFrame(now);
      if (!reducedMotion) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      pointerActive = true;
      targetX = event.clientX;
      targetY = event.clientY;
    };

    const onMotionChange = (event: MediaQueryListEvent) => {
      reducedMotion = event.matches;
      window.cancelAnimationFrame(rafId);
      if (reducedMotion) {
        glowX = targetX;
        glowY = targetY;
        glow.style.transform = `translate3d(${glowX}px, ${glowY}px, 0)`;
        drawFrame(0);
      } else {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const themeObserver = new MutationObserver(() => {
      isDark = document.documentElement.getAttribute("data-theme") === "dark";
      if (reducedMotion) drawFrame(0);
    });
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });

    resize();
    if (reducedMotion) {
      drawFrame(0);
    } else {
      rafId = window.requestAnimationFrame(tick);
    }

    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    motionQuery.addEventListener("change", onMotionChange);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onPointerMove);
      motionQuery.removeEventListener("change", onMotionChange);
      themeObserver.disconnect();
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
    >
      <div
        ref={glowRef}
        className="hero-sage-glow absolute left-0 top-0 -ml-[230px] -mt-[230px] h-[460px] w-[460px] rounded-full will-change-transform sm:-ml-[280px] sm:-mt-[280px] sm:h-[560px] sm:w-[560px]"
        style={{ transform: "translate3d(22vw, 20vh, 0)" }}
      />
      <canvas ref={canvasRef} className="relative block h-full w-full" />
    </div>
  );
}
