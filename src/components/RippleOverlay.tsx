import { useEffect, useRef } from 'react';
import type { TileShape } from '../data/microGridData';

export interface ShapeRippleEvent {
  id: number;
  x: number;
  y: number;
  width: number;
  height: number;
  /** Shape of the box when the ripple was emitted ('rect' when closing from expanded card) */
  shape: TileShape | 'rect';
  cellW: number;
  cellH: number;
  gap: number;
}

interface Segment {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  nx: number;
  ny: number;
  phase: number;
  driftX: number;
  driftY: number;
  fadeBias: number;
}

interface ActiveWave {
  x: number;
  y: number;
  width: number;
  height: number;
  shape: TileShape | 'rect';
  cellW: number;
  cellH: number;
  gap: number;
  startTime: number;
  duration: number;
  maxTravel: number;
  baseAlpha: number;
  lineWidth: number;
  warpAmp: number;
  segments: Segment[];
}

interface RippleOverlayProps {
  latestRipple: ShapeRippleEvent | null;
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
    const cutX = x + cellW + gap * 0.5;
    const cutY = y + cellH + gap * 0.5;
    return [
      [x, y],
      [x + cellW, y],
      [cutX, cutY],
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

function buildSegments(
  x: number,
  y: number,
  w: number,
  h: number,
  shape: TileShape | 'rect',
  cellW: number,
  cellH: number,
  gap: number
): Segment[] {
  const verts = buildVertices(x, y, w, h, shape, cellW, cellH, gap);
  const cx = x + w / 2;
  const cy = y + h / 2;
  const segments: Segment[] = [];
  const subPerEdge = verts.length > 4 ? 4 : 5;

  for (let i = 0; i < verts.length; i++) {
    const [ax, ay] = verts[i];
    const [bx, by] = verts[(i + 1) % verts.length];

    // Outward normal for clockwise polygon
    const edx = bx - ax;
    const edy = by - ay;
    const len = Math.hypot(edx, edy) || 1;
    // Perpendicular pointing away from shape center
    let nx = edy / len;
    let ny = -edx / len;
    const midX = (ax + bx) / 2;
    const midY = (ay + by) / 2;
    if (nx * (midX - cx) + ny * (midY - cy) < 0) {
      nx = -nx;
      ny = -ny;
    }

    for (let s = 0; s < subPerEdge; s++) {
      const t1 = s / subPerEdge;
      const t2 = (s + 1) / subPerEdge;
      const sx1 = ax + edx * t1;
      const sy1 = ay + edy * t1;
      const sx2 = ax + edx * t2;
      const sy2 = ay + edy * t2;

      segments.push({
        x1: sx1,
        y1: sy1,
        x2: sx2,
        y2: sy2,
        nx,
        ny,
        phase: Math.random() * Math.PI * 2,
        driftX: (Math.random() - 0.5) * 26,
        driftY: (Math.random() - 0.5) * 26,
        fadeBias: 0.75 + Math.random() * 0.5,
      });
    }
  }

  return segments;
}

/**
 * Draws slower, shape-conforming ripples (including L-shapes) that warp and fracture
 * into dissolving fragments as they travel outward.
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
    const count = 2 + Math.floor(Math.random() * 2); // 2-3 waves

    for (let i = 0; i < count; i++) {
      wavesRef.current.push({
        x: latestRipple.x,
        y: latestRipple.y,
        width: latestRipple.width,
        height: latestRipple.height,
        shape: latestRipple.shape,
        cellW: latestRipple.cellW,
        cellH: latestRipple.cellH,
        gap: latestRipple.gap,
        startTime: now + i * (130 + Math.random() * 70),
        duration: 1250 + i * 260 + Math.random() * 220,
        maxTravel: 130 + i * 55 + Math.random() * 65,
        baseAlpha: 0.5 - i * 0.1,
        lineWidth: 1.6 - i * 0.25,
        warpAmp: 8 + i * 5 + Math.random() * 6,
        segments: buildSegments(
          latestRipple.x,
          latestRipple.y,
          latestRipple.width,
          latestRipple.height,
          latestRipple.shape,
          latestRipple.cellW,
          latestRipple.cellH,
          latestRipple.gap
        ),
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

          // Smooth deceleration as wave travels outward
          const eased = 1 - Math.pow(1 - progress, 2.4);
          const travel = eased * w.maxTravel;
          // Break apart progressively after 18% travel
          const breakFactor = Math.max(0, (progress - 0.18) / 0.82);

          ctx.lineCap = 'round';

          for (const seg of w.segments) {
            const warp = Math.sin(seg.phase + progress * 6.5) * w.warpAmp * progress;
            const driftScale = breakFactor * breakFactor;

            const ox = seg.nx * (travel + warp) + seg.driftX * driftScale;
            const oy = seg.ny * (travel + warp) + seg.driftY * driftScale;

            const mx = (seg.x1 + seg.x2) / 2 + ox;
            const my = (seg.y1 + seg.y2) / 2 + oy;

            // Shrink segment length as it breaks apart
            const shrink = Math.max(0.18, 1 - breakFactor * 0.72);
            const dx = ((seg.x2 - seg.x1) / 2) * shrink;
            const dy = ((seg.y2 - seg.y1) / 2) * shrink;

            // Slight rotation of broken fragments
            const rot = breakFactor * Math.sin(seg.phase) * 0.35;
            const cos = Math.cos(rot);
            const sin = Math.sin(rot);
            const rdx = dx * cos - dy * sin;
            const rdy = dx * sin + dy * cos;

            const segAlpha = Math.max(
              0,
              w.baseAlpha * Math.pow(1 - progress, 1.65) * seg.fadeBias
            );
            if (segAlpha < 0.01) continue;

            ctx.strokeStyle = `rgba(255, 77, 77, ${segAlpha.toFixed(3)})`;
            ctx.lineWidth = Math.max(0.5, w.lineWidth * (1 - progress * 0.55));
            ctx.beginPath();
            ctx.moveTo(mx - rdx, my - rdy);
            ctx.lineTo(mx + rdx, my + rdy);
            ctx.stroke();
          }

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
