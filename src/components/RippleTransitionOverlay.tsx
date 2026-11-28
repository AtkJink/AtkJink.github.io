import { useEffect, useMemo, useRef } from 'react';

const GAP = 5;
const COVER_DURATION_MS = 460;
const REVEAL_DURATION_MS = 440;

export interface RippleTransitionState {
  id: number;
  originX: number;
  originY: number;
}

interface RippleTransitionOverlayProps {
  transition: RippleTransitionState | null;
  onMidpointSwap: () => void;
  onComplete: () => void;
}

interface TileMeta {
  key: string;
  left: number;
  top: number;
  dist: number;
}

export function RippleTransitionOverlay({
  transition,
  onMidpointSwap,
  onComplete,
}: RippleTransitionOverlayProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const tileRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const onMidpointRef = useRef(onMidpointSwap);
  const onCompleteRef = useRef(onComplete);

  useEffect(() => {
    onMidpointRef.current = onMidpointSwap;
    onCompleteRef.current = onComplete;
  }, [onMidpointSwap, onComplete]);

  const layout = useMemo(() => {
    if (!transition) return null;
    const width = window.innerWidth;
    const height = window.innerHeight;
    const pad = width < 640 ? 6 : 8;
    const innerW = width - pad * 2;
    const innerH = height - pad * 2;
    const target = width < 640 ? 54 : 62;
    const cols = Math.max(6, Math.floor((innerW + GAP) / (target + GAP)));
    const rows = Math.max(8, Math.floor((innerH + GAP) / (target + GAP)));
    const cellW = (innerW - GAP * (cols - 1)) / cols;
    const cellH = (innerH - GAP * (rows - 1)) / rows;

    const tiles: TileMeta[] = [];
    let maxDist = 1;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const left = pad + c * (cellW + GAP);
        const top = pad + r * (cellH + GAP);
        const cx = left + cellW / 2;
        const cy = top + cellH / 2;
        const dist = Math.hypot(cx - transition.originX, cy - transition.originY);
        if (dist > maxDist) maxDist = dist;
        tiles.push({ key: `${c}-${r}`, left, top, dist });
      }
    }

    return { width, height, cellW, cellH, tiles, maxDist };
  }, [transition]);

  useEffect(() => {
    if (!transition || !layout) return;

    const canvas = canvasRef.current;
    if (canvas) {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = layout.width * dpr;
      canvas.height = layout.height * dpr;
      const ctx = canvas.getContext('2d');
      ctx?.scale(dpr, dpr);
    }

    const band = 110;
    const startTime = performance.now();
    let swapped = false;
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const ctx = canvasRef.current?.getContext('2d') ?? null;

      if (ctx) {
        ctx.clearRect(0, 0, layout.width, layout.height);
      }

      if (elapsed < COVER_DURATION_MS) {
        const p = elapsed / COVER_DURATION_MS;
        const waveR = p * (layout.maxDist + band * 1.4);

        // Flip squares closed behind the prominent ripple
        layout.tiles.forEach((tile) => {
          const el = tileRefs.current.get(tile.key);
          if (!el) return;
          const local = Math.max(0, Math.min(1, (waveR - (tile.dist - band)) / (band * 1.6)));
          if (local <= 0.01) {
            el.style.opacity = '0';
            el.style.transform = 'perspective(650px) rotateY(0deg) scale(0.92)';
          } else {
            const deg = (local * 90).toFixed(1);
            const edgeGlow = Math.sin(local * Math.PI);
            el.style.opacity = '1';
            el.style.transform = `perspective(650px) rotateY(${deg}deg) scale(${(0.96 + edgeGlow * 0.08).toFixed(3)})`;
            el.style.borderColor = `rgba(255, 77, 77, ${(0.35 + edgeGlow * 0.65).toFixed(2)})`;
          }
        });

        // Prominent, non-diminishing coral ripple ring
        if (ctx) {
          ctx.save();
          ctx.beginPath();
          ctx.arc(transition.originX, transition.originY, Math.max(2, waveR), 0, Math.PI * 2);
          ctx.strokeStyle = '#ff4d4d';
          ctx.lineWidth = 3.5;
          ctx.shadowColor = '#ff4d4d';
          ctx.shadowBlur = 22;
          ctx.stroke();

          if (waveR > 28) {
            ctx.beginPath();
            ctx.arc(transition.originX, transition.originY, waveR - 22, 0, Math.PI * 2);
            ctx.strokeStyle = 'rgba(255, 77, 77, 0.55)';
            ctx.lineWidth = 1.8;
            ctx.shadowBlur = 12;
            ctx.stroke();
          }
          ctx.restore();
        }

        rafId = requestAnimationFrame(tick);
        return;
      }

      if (!swapped) {
        swapped = true;
        onMidpointRef.current();
      }

      const revealElapsed = elapsed - COVER_DURATION_MS;
      const p2 = Math.min(1, revealElapsed / REVEAL_DURATION_MS);
      const revealR = p2 * (layout.maxDist + band * 1.4);

      // Flip squares open radially to reveal the new sub-hub
      layout.tiles.forEach((tile) => {
        const el = tileRefs.current.get(tile.key);
        if (!el) return;
        const local = Math.max(0, Math.min(1, (revealR - (tile.dist - band)) / (band * 1.6)));
        if (local >= 0.99) {
          el.style.opacity = '0';
        } else {
          const deg = (90 + local * 90).toFixed(1);
          const edgeGlow = Math.sin(local * Math.PI);
          el.style.opacity = (1 - Math.pow(local, 2.2)).toFixed(3);
          el.style.transform = `perspective(650px) rotateY(${deg}deg) scale(${(0.96 + edgeGlow * 0.08).toFixed(3)})`;
          el.style.borderColor = `rgba(255, 77, 77, ${(0.35 + edgeGlow * 0.65).toFixed(2)})`;
        }
      });

      if (ctx) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(transition.originX, transition.originY, Math.max(2, revealR), 0, Math.PI * 2);
        ctx.strokeStyle = '#ff4d4d';
        ctx.lineWidth = 3;
        ctx.shadowColor = '#ff4d4d';
        ctx.shadowBlur = 20;
        ctx.stroke();
        ctx.restore();
      }

      if (p2 < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        onCompleteRef.current();
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [transition, layout]);

  if (!transition || !layout) return null;

  return (
    <div className="fixed inset-0 z-[100] pointer-events-auto overflow-hidden">
      {layout.tiles.map((tile) => (
        <div
          key={tile.key}
          ref={(el) => {
            if (el) tileRefs.current.set(tile.key, el);
            else tileRefs.current.delete(tile.key);
          }}
          style={{
            left: tile.left,
            top: tile.top,
            width: layout.cellW,
            height: layout.cellH,
            opacity: 0,
          }}
          className="absolute rounded-[4px] border bg-gradient-to-br from-[#230e12] via-[#10090c] to-[#080709]"
        />
      ))}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full pointer-events-none"
      />
    </div>
  );
}
