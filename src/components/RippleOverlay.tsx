import { useEffect, useRef } from 'react';
import type { TileShape } from '../data/microGridData';

export interface ShapeRippleEvent {
  id: number;
  x: number;
  y: number;
  width: number;
  height: number;
  /** 'rect' on open (expanded shape), or node.shape on close (original shape) */
  shape: TileShape | 'rect';
  cellW: number;
  cellH: number;
  gap: number;
}

interface ContourPoint {
  x: number;
  y: number;
  nx: number;
  ny: number;
  rx: number;
  ry: number;
  baseR: number;
  angle: number;
  phase: number;
}

interface ActiveWave {
  cx: number;
  cy: number;
  avgR: number;
  startTime: number;
  duration: number;
  maxTravel: number;
  baseAlpha: number;
  lineWidth: number;
  blobAmp: number;
  freqA: number;
  freqB: number;
  points: ContourPoint[];
}

interface RippleOverlayProps {
  latestRipple: ShapeRippleEvent | null;
  speedMultiplier: number;
}

function buildVertices(
  x: number,
  y: number,
  w: number,
  h: number,
  shape: TileShape | 'rect',
  cellW: number,
  cellH: number,
  gap: number
): [number, number][] {
  if (shape === 'L-bl') {
    const cutY = y + cellH + gap * 0.5;
    return [
      [x, y],
      [x + cellW, y],
      [x + cellW, cutY],
      [x + w, cutY],
      [x + w, y + h],
      [x, y + h],
    ];
  }
  if (shape === 'L-br') {
    const cutX = x + cellW + gap * 0.5;
    const cutY = y + cellH + gap * 0.5;
    return [
      [cutX, y],
      [x + w, y],
      [x + w, y + h],
      [x, y + h],
      [x, cutY],
      [cutX, cutY],
    ];
  }
  return [
    [x, y],
    [x + w, y],
    [x + w, y + h],
    [x, y + h],
  ];
}

function buildContourPoints(
  x: number,
  y: number,
  w: number,
  h: number,
  shape: TileShape | 'rect',
  cellW: number,
  cellH: number,
  gap: number
): { points: ContourPoint[]; avgR: number } {
  const verts = buildVertices(x, y, w, h, shape, cellW, cellH, gap);
  const cx = x + w / 2;
  const cy = y + h / 2;
  const points: ContourPoint[] = [];
  const subPerEdge = verts.length > 4 ? 10 : 12;

  let sumR = 0;
  for (let i = 0; i < verts.length; i++) {
    const [ax, ay] = verts[i];
    const [bx, by] = verts[(i + 1) % verts.length];
    const edx = bx - ax;
    const edy = by - ay;
    const len = Math.hypot(edx, edy) || 1;
    const nx = edy / len;
    const ny = -edx / len;

    for (let s = 0; s < subPerEdge; s++) {
      const t = s / subPerEdge;
      const px = ax + edx * t;
      const py = ay + edy * t;
      const dx = px - cx;
      const dy = py - cy;
      const baseR = Math.hypot(dx, dy) || 1;
      sumR += baseR;

      points.push({
        x: px,
        y: py,
        nx,
        ny,
        rx: dx / baseR,
        ry: dy / baseR,
        baseR,
        angle: Math.atan2(dy, dx),
        phase: Math.random() * 0.4,
      });
    }
  }

  return { points, avgR: sumR / Math.max(1, points.length) };
}

/**
 * Draws continuous, gap-free ripples that start on the exact shape border,
 * smoothly bend their straight lines into dynamic organic blobs as they travel,
 * and fizzle out naturally.
 */
export function RippleOverlay({ latestRipple, speedMultiplier }: RippleOverlayProps) {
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
    const count = 2 + Math.floor(Math.random() * 2);

    const cx = latestRipple.x + latestRipple.width / 2;
    const cy = latestRipple.y + latestRipple.height / 2;
    const { points, avgR } = buildContourPoints(
      latestRipple.x,
      latestRipple.y,
      latestRipple.width,
      latestRipple.height,
      latestRipple.shape,
      latestRipple.cellW,
      latestRipple.cellH,
      latestRipple.gap
    );

    const speed = Math.max(0.15, speedMultiplier);

    for (let i = 0; i < count; i++) {
      wavesRef.current.push({
        cx,
        cy,
        avgR,
        startTime: now + (i * (130 + Math.random() * 65)) / speed,
        duration: (1300 + i * 260 + Math.random() * 220) / speed,
        maxTravel: 125 + i * 50 + Math.random() * 60,
        baseAlpha: 0.46 - i * 0.1,
        lineWidth: 1.6 - i * 0.25,
        blobAmp: 18 + i * 8 + Math.random() * 10,
        freqA: 2 + Math.floor(Math.random() * 2),
        freqB: 3 + Math.floor(Math.random() * 3),
        points,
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

          const eased = 1 - Math.pow(1 - progress, 2.2);
          const travel = eased * w.maxTravel;
          const alpha = w.baseAlpha * Math.pow(1 - progress, 1.85);
          if (alpha < 0.008) continue;

          // Smoothly increase bending & radial relaxation from 0 (exact shape) -> 1 (organic blob)
          const relax = Math.pow(progress, 1.35) * 0.7;
          const bendPower = Math.pow(progress, 1.25);

          const displaced = w.points.map((pt) => {
            // Gradually relax point radius toward avgR so corners soften without snapping
            const targetX = w.cx + pt.rx * w.avgR;
            const targetY = w.cy + pt.ry * w.avgR;
            const baseX = pt.x + (targetX - pt.x) * relax;
            const baseY = pt.y + (targetY - pt.y) * relax;

            // Blend outward direction from exact edge normal -> radial direction
            const dirX = pt.nx + (pt.rx - pt.nx) * relax;
            const dirY = pt.ny + (pt.ry - pt.ny) * relax;
            const dirLen = Math.hypot(dirX, dirY) || 1;

            // Continuous organic wave bending along the perimeter
            const bend =
              (Math.sin(pt.angle * w.freqA + progress * 5.2 + pt.phase) * 0.65 +
                Math.cos(pt.angle * w.freqB - progress * 3.6) * 0.35) *
              w.blobAmp *
              bendPower;

            const offset = travel + bend;
            return {
              x: baseX + (dirX / dirLen) * offset,
              y: baseY + (dirY / dirLen) * offset,
            };
          });

          // Always render as a continuous smooth curve (dense sampling keeps t=0 crisp with zero snap!)
          ctx.strokeStyle = `rgba(255, 77, 77, ${alpha.toFixed(3)})`;
          ctx.lineWidth = Math.max(0.5, w.lineWidth * (1 - progress * 0.5));
          ctx.beginPath();

          const n = displaced.length;
          const firstMidX = (displaced[n - 1].x + displaced[0].x) / 2;
          const firstMidY = (displaced[n - 1].y + displaced[0].y) / 2;
          ctx.moveTo(firstMidX, firstMidY);
          for (let k = 0; k < n; k++) {
            const curr = displaced[k];
            const next = displaced[(k + 1) % n];
            const midX = (curr.x + next.x) / 2;
            const midY = (curr.y + next.y) / 2;
            ctx.quadraticCurveTo(curr.x, curr.y, midX, midY);
          }
          ctx.closePath();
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
