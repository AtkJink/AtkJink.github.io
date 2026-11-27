import { useEffect, useRef } from 'react';

export interface ShapeRippleEvent {
  id: number;
  x: number;
  y: number;
  width: number;
  height: number;
}

interface ActiveWave {
  x: number;
  y: number;
  width: number;
  height: number;
  startTime: number;
  duration: number;
  maxTravel: number;
  baseAlpha: number;
  lineWidth: number;
}

interface RippleOverlayProps {
  latestRipple: ShapeRippleEvent | null;
}

/**
 * Lightweight canvas overlay that draws true traveling waves expanding outward
 * from the exact shape/bounds of the clicked box and fading out naturally.
 */
export function RippleOverlay({ latestRipple }: RippleOverlayProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const wavesRef = useRef<ActiveWave[]>([]);
  const rafRef = useRef<number>(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);
    return () => {
      window.removeEventListener('resize', resize);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  useEffect(() => {
    if (!latestRipple) return;
    const now = performance.now();
    const count = 2 + Math.floor(Math.random() * 2); // 2-3 traveling waves

    for (let i = 0; i < count; i++) {
      wavesRef.current.push({
        x: latestRipple.x,
        y: latestRipple.y,
        width: latestRipple.width,
        height: latestRipple.height,
        startTime: now + i * (75 + Math.random() * 45),
        duration: 620 + i * 160 + Math.random() * 140,
        maxTravel: 110 + i * 45 + Math.random() * 60,
        baseAlpha: 0.45 - i * 0.1,
        lineWidth: 1.5 - i * 0.3,
      });
    }

    if (!rafRef.current) {
      const draw = (t: number) => {
        const canvas = canvasRef.current;
        const ctx = canvas?.getContext('2d');
        if (!canvas || !ctx) {
          rafRef.current = 0;
          return;
        }

        ctx.clearRect(0, 0, canvas.width, canvas.height);

        const nextWaves: ActiveWave[] = [];
        for (const w of wavesRef.current) {
          if (t < w.startTime) {
            nextWaves.push(w);
            continue;
          }
          const elapsed = t - w.startTime;
          const progress = elapsed / w.duration;
          if (progress >= 1) continue;

          // Ease-out travel + smooth quadratic fade-out
          const eased = 1 - Math.pow(1 - progress, 2.2);
          const expand = eased * w.maxTravel;
          const alpha = w.baseAlpha * Math.pow(1 - progress, 1.8);

          const rx = w.x - expand;
          const ry = w.y - expand;
          const rw = w.width + expand * 2;
          const rh = w.height + expand * 2;
          const radius = Math.min(28, 4 + expand * 0.25);

          ctx.strokeStyle = `rgba(255, 77, 77, ${alpha.toFixed(3)})`;
          ctx.lineWidth = Math.max(0.5, w.lineWidth * (1 - progress * 0.5));
          ctx.beginPath();
          ctx.roundRect(rx, ry, rw, rh, radius);
          ctx.stroke();

          nextWaves.push(w);
        }

        wavesRef.current = nextWaves;
        if (nextWaves.length > 0) {
          rafRef.current = requestAnimationFrame(draw);
        } else {
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          rafRef.current = 0;
        }
      };

      rafRef.current = requestAnimationFrame(draw);
    }
  }, [latestRipple]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-30"
    />
  );
}
