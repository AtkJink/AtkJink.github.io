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

interface ActiveWave {
  x: number;
  y: number;
  width: number;
  height: number;
  cx: number;
  cy: number;
  shape: TileShape | 'rect';
  cellW: number;
  cellH: number;
  gap: number;
  startTime: number;
  duration: number;
  maxTravel: number;
  baseAlpha: number;
  lineWidth: number;
  blobAmp: number;
  freqA: number;
  freqB: number;
  phaseOffset: number;
}

interface RippleOverlayProps {
  latestRipple: ShapeRippleEvent | null;
  speedMultiplier: number;
}

/**
 * Exact outward dilation of rectangles and L-shapes by distance `d`.
 * The inner L-indent shifts diagonally by (-d, -d) / (+d, -d) so edges never cross.
 */
function buildDilatedVertices(
  x: number,
  y: number,
  w: number,
  h: number,
  shape: TileShape | 'rect',
  cellW: number,
  cellH: number,
  gap: number,
  d: number
): [number, number][] {
  if (shape === 'L-bl') {
    const cutY = y + cellH + gap * 0.5;
    return [
      [x - d, y - d],
      [x + cellW + d, y - d],
      [x + cellW + d, cutY - d],
      [x + w + d, cutY - d],
      [x + w + d, y + h + d],
      [x - d, y + h + d],
    ];
  }
  if (shape === 'L-br') {
    const cutX = x + cellW + gap * 0.5;
    const cutY = y + cellH + gap * 0.5;
    return [
      [cutX - d, y - d],
      [x + w + d, y - d],
      [x + w + d, y + h + d],
      [x - d, y + h + d],
      [x - d, cutY - d],
      [cutX - d, cutY - d],
    ];
  }
  return [
    [x - d, y - d],
    [x + w + d, y - d],
    [x + w + d, y + h + d],
    [x - d, y + h + d],
  ];
}

function samplePerimeter(
  verts: [number, number][],
  cx: number,
  cy: number
): { x: number; y: number; angle: number; dist: number }[] {
  const pts: { x: number; y: number; angle: number; dist: number }[] = [];
  const subPerEdge = verts.length > 4 ? 10 : 12;

  for (let i = 0; i < verts.length; i++) {
    const [ax, ay] = verts[i];
    const [bx, by] = verts[(i + 1) % verts.length];
    const edx = bx - ax;
    const edy = by - ay;

    for (let s = 0; s < subPerEdge; s++) {
      const t = s / subPerEdge;
      const px = ax + edx * t;
      const py = ay + edy * t;
      const dx = px - cx;
      const dy = py - cy;
      pts.push({
        x: px,
        y: py,
        angle: Math.atan2(dy, dx),
        dist: Math.hypot(dx, dy) || 1,
      });
    }
  }
  return pts;
}

/**
 * Draws continuous, gap-free ripples that start on the exact shape border (never self-intersecting),
 * smoothly bend into dynamic organic blobs as they travel, and fizzle out naturally.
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
    const speed = Math.max(0.15, speedMultiplier);

    for (let i = 0; i < count; i++) {
      wavesRef.current.push({
        x: latestRipple.x,
        y: latestRipple.y,
        width: latestRipple.width,
        height: latestRipple.height,
        cx: latestRipple.x + latestRipple.width / 2,
        cy: latestRipple.y + latestRipple.height / 2,
        shape: latestRipple.shape,
        cellW: latestRipple.cellW,
        cellH: latestRipple.cellH,
        gap: latestRipple.gap,
        startTime: now + (i * (130 + Math.random() * 65)) / speed,
        duration: (1300 + i * 260 + Math.random() * 220) / speed,
        maxTravel: 125 + i * 50 + Math.random() * 60,
        baseAlpha: 0.46 - i * 0.1,
        lineWidth: 1.6 - i * 0.25,
        blobAmp: 18 + i * 8 + Math.random() * 10,
        freqA: 2 + Math.floor(Math.random() * 2),
        freqB: 3 + Math.floor(Math.random() * 3),
        phaseOffset: Math.random() * Math.PI * 2,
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

          // Build exact non-intersecting dilated shape at current travel distance
          const dilatedVerts = buildDilatedVertices(
            w.x,
            w.y,
            w.width,
            w.height,
            w.shape,
            w.cellW,
            w.cellH,
            w.gap,
            travel
          );
          const pts = samplePerimeter(dilatedVerts, w.cx, w.cy);

          // Compute average radius of dilated shape for smooth relaxation into a blob
          let avgDist = 0;
          for (const p of pts) avgDist += p.dist;
          avgDist /= Math.max(1, pts.length);

          const relax = Math.pow(progress, 1.35) * 0.72;
          const bendPower = Math.pow(progress, 1.25);

          const displaced = pts.map((pt) => {
            const rx = (pt.x - w.cx) / pt.dist;
            const ry = (pt.y - w.cy) / pt.dist;

            // Smoothly relax corners/indents toward average radius without crossing
            const relaxedDist = pt.dist + (avgDist - pt.dist) * relax;
            const bend =
              (Math.sin(pt.angle * w.freqA + progress * 5.2 + w.phaseOffset) * 0.65 +
                Math.cos(pt.angle * w.freqB - progress * 3.6) * 0.35) *
              w.blobAmp *
              bendPower;

            const finalR = relaxedDist + bend;
            return {
              x: w.cx + rx * finalR,
              y: w.cy + ry * finalR,
            };
          });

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
