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
  /** Base point on exact starting shape */
  x: number;
  y: number;
  /** True outward edge normal */
  nx: number;
  ny: number;
  /** Direction from shape center (for convex blob target) */
  rx: number;
  ry: number;
  /** Distance from center */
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
  const subPerEdge = verts.length > 4 ? 7 : 9;

  // Clockwise polygon: outward normal for edge (a -> b) is (dy, -dx) / len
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
        phase: Math.random() * 0.5,
      });
    }
  }

  return { points, avgR: sumR / Math.max(1, points.length) };
}

/**
 * Draws continuous, gap-free ripples that start as the exact shape (including L-shapes),
 * expand outward without folding, and gradually warp into an organic blob before fizzling out.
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
        blobAmp: 15 + i * 7 + Math.random() * 8,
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

          const eased = 1 - Math.pow(1 - progress, 2.3);
          const travel = eased * w.maxTravel;
          const alpha = w.baseAlpha * Math.pow(1 - progress, 1.85);
          if (alpha < 0.008) continue;

          // Keep the crisp original shape early, then smoothly morph into a convex organic blob
          const blobness = Math.max(0, Math.min(1, (progress - 0.14) / 0.72));
          const smoothBlob = blobness * blobness * (3 - 2 * blobness);

          const displaced = w.points.map((pt) => {
            // 1. Exact shape expanded outward along true edge normal
            const shapeX = pt.x + pt.nx * (travel * (1 - smoothBlob * 0.5));
            const shapeY = pt.y + pt.ny * (travel * (1 - smoothBlob * 0.5));

            // 2. Convex organic blob target
            const wobble =
              (Math.sin(pt.angle * w.freqA + progress * 4.5 + pt.phase) * 0.65 +
                Math.cos(pt.angle * w.freqB - progress * 3.2) * 0.35) *
              w.blobAmp *
              smoothBlob;
            const blobR = w.avgR + travel + wobble;
            const blobX = w.cx + pt.rx * blobR;
            const blobY = w.cy + pt.ry * blobR;

            return {
              x: shapeX + (blobX - shapeX) * smoothBlob,
              y: shapeY + (blobY - shapeY) * smoothBlob,
            };
          });

          ctx.strokeStyle = `rgba(255, 77, 77, ${alpha.toFixed(3)})`;
          ctx.lineWidth = Math.max(0.5, w.lineWidth * (1 - progress * 0.5));
          ctx.beginPath();

          if (smoothBlob < 0.1) {
            ctx.moveTo(displaced[0].x, displaced[0].y);
            for (let k = 1; k < displaced.length; k++) {
              ctx.lineTo(displaced[k].x, displaced[k].y);
            }
            ctx.closePath();
          } else {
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
          }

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
