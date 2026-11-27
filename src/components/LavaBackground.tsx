import { useEffect, useRef } from 'react';

interface Blob {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radiusRatio: number;
  color: string;
}

/**
 * Ultra-lightweight quarter-resolution canvas lava lamp.
 * Blobs drift linearly on/off screen across a wide size range and warp subtly via contrast+blur when crossing paths.
 */
export function LavaBackground() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let rafId = 0;

    // Quarter-resolution buffer for near-zero CPU/GPU cost
    const resize = () => {
      canvas.width = Math.max(160, Math.floor(window.innerWidth * 0.25));
      canvas.height = Math.max(120, Math.floor(window.innerHeight * 0.25));
    };
    resize();
    window.addEventListener('resize', resize);

    // Wide size range: tiny 0.06 embers up to huge 0.28 masses
    const blobs: Blob[] = [
      { x: -0.2, y: 0.25, vx: 0.022, vy: -0.008, radiusRatio: 0.26, color: 'rgba(185, 28, 28, 0.75)' },
      { x: 1.2, y: 0.72, vx: -0.018, vy: -0.01, radiusRatio: 0.2, color: 'rgba(225, 29, 72, 0.65)' },
      { x: 0.35, y: -0.2, vx: 0.012, vy: 0.024, radiusRatio: 0.13, color: 'rgba(255, 77, 77, 0.7)' },
      { x: 0.78, y: 1.25, vx: -0.015, vy: -0.021, radiusRatio: 0.09, color: 'rgba(244, 63, 94, 0.75)' },
      { x: 0.15, y: 1.15, vx: 0.025, vy: -0.019, radiusRatio: 0.06, color: 'rgba(255, 77, 77, 0.85)' },
      { x: 1.1, y: 0.18, vx: -0.026, vy: 0.016, radiusRatio: 0.16, color: 'rgba(153, 27, 27, 0.7)' },
    ];

    let lastTime = performance.now();

    const render = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const w = canvas.width;
      const h = canvas.height;
      const minDim = Math.min(w, h);

      ctx.clearRect(0, 0, w, h);

      for (const b of blobs) {
        if (!prefersReducedMotion) {
          b.x += b.vx * dt;
          b.y += b.vy * dt;

          // Wrap cleanly once completely off-screen
          const pad = b.radiusRatio + 0.15;
          if (b.x > 1 + pad) b.x = -pad;
          if (b.x < -pad) b.x = 1 + pad;
          if (b.y > 1 + pad) b.y = -pad;
          if (b.y < -pad) b.y = 1 + pad;
        }

        const cx = b.x * w;
        const cy = b.y * h;
        const r = b.radiusRatio * minDim * 1.45;

        const grad = ctx.createRadialGradient(cx, cy, r * 0.08, cx, cy, r);
        grad.addColorStop(0, b.color);
        grad.addColorStop(0.55, 'rgba(127, 29, 29, 0.35)');
        grad.addColorStop(1, 'rgba(69, 10, 10, 0)');

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();
      }

      if (!prefersReducedMotion) {
        rafId = requestAnimationFrame(render);
      }
    };

    rafId = requestAnimationFrame(render);

    return () => {
      window.removeEventListener('resize', resize);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden opacity-[0.14]"
    >
      <canvas
        ref={canvasRef}
        className="w-full h-full blur-[22px] contrast-[1.35]"
      />
    </div>
  );
}
