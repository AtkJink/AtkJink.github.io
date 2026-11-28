import { useEffect, useMemo, useRef } from 'react';

const GAP = 5;
const WIPE_SETTINGS_STORAGE_KEY = 'atkjink_wipe_settings';

export type WipeFlipAxis = 'rotateY' | 'rotateX' | 'scale';

export interface WipeSettings {
  coverMs: number;
  revealMs: number;
  bandPx: number;
  flipAxis: WipeFlipAxis;
  ringWidth: number;
  ringGlow: number;
  trailingRing: boolean;
}

export const DEFAULT_WIPE_SETTINGS: WipeSettings = {
  coverMs: 460,
  revealMs: 440,
  bandPx: 110,
  flipAxis: 'rotateY',
  ringWidth: 3.5,
  ringGlow: 22,
  trailingRing: true,
};

export function loadWipeSettings(): WipeSettings {
  try {
    const raw = localStorage.getItem(WIPE_SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_WIPE_SETTINGS;
    return { ...DEFAULT_WIPE_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_WIPE_SETTINGS;
  }
}

export function saveWipeSettings(settings: WipeSettings): void {
  try {
    localStorage.setItem(WIPE_SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage errors
  }
}

export interface RippleTransitionState {
  id: number;
  originX: number;
  originY: number;
}

interface RippleTransitionOverlayProps {
  transition: RippleTransitionState | null;
  settings?: WipeSettings;
  onMidpointSwap: () => void;
  onComplete: () => void;
}

interface TileMeta {
  key: string;
  left: number;
  top: number;
  dist: number;
}

function buildFlipTransform(axis: WipeFlipAxis, deg: number, scale: number): string {
  if (axis === 'rotateX') {
    return `perspective(650px) rotateX(${deg.toFixed(1)}deg) scale(${scale.toFixed(3)})`;
  }
  if (axis === 'scale') {
    const s = Math.max(0.08, Math.abs(Math.cos((deg * Math.PI) / 180)) * scale);
    return `scale(${s.toFixed(3)})`;
  }
  return `perspective(650px) rotateY(${deg.toFixed(1)}deg) scale(${scale.toFixed(3)})`;
}

export function RippleTransitionOverlay({
  transition,
  settings = DEFAULT_WIPE_SETTINGS,
  onMidpointSwap,
  onComplete,
}: RippleTransitionOverlayProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const tileRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const onMidpointRef = useRef(onMidpointSwap);
  const onCompleteRef = useRef(onComplete);
  const settingsRef = useRef(settings);

  useEffect(() => {
    onMidpointRef.current = onMidpointSwap;
    onCompleteRef.current = onComplete;
    settingsRef.current = settings;
  }, [onMidpointSwap, onComplete, settings]);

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

    const cfg = settingsRef.current;
    const canvas = canvasRef.current;
    if (canvas) {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = layout.width * dpr;
      canvas.height = layout.height * dpr;
      const ctx = canvas.getContext('2d');
      ctx?.scale(dpr, dpr);
    }

    const band = Math.max(24, cfg.bandPx);
    const coverMs = Math.max(120, cfg.coverMs);
    const revealMs = Math.max(120, cfg.revealMs);
    const startTime = performance.now();
    let swapped = false;
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const ctx = canvasRef.current?.getContext('2d') ?? null;

      if (ctx) {
        ctx.clearRect(0, 0, layout.width, layout.height);
      }

      if (elapsed < coverMs) {
        const p = elapsed / coverMs;
        const waveR = p * (layout.maxDist + band * 1.4);

        layout.tiles.forEach((tile) => {
          const el = tileRefs.current.get(tile.key);
          if (!el) return;
          const local = Math.max(0, Math.min(1, (waveR - (tile.dist - band)) / (band * 1.6)));
          if (local <= 0.01) {
            el.style.opacity = '0';
            el.style.transform = buildFlipTransform(cfg.flipAxis, 0, 0.92);
          } else {
            const deg = local * 90;
            const edgeGlow = Math.sin(local * Math.PI);
            el.style.opacity = '1';
            el.style.transform = buildFlipTransform(cfg.flipAxis, deg, 0.96 + edgeGlow * 0.08);
            el.style.borderColor = `rgba(255, 77, 77, ${(0.35 + edgeGlow * 0.65).toFixed(2)})`;
          }
        });

        if (ctx) {
          ctx.save();
          ctx.beginPath();
          ctx.arc(transition.originX, transition.originY, Math.max(2, waveR), 0, Math.PI * 2);
          ctx.strokeStyle = '#ff4d4d';
          ctx.lineWidth = cfg.ringWidth;
          ctx.shadowColor = '#ff4d4d';
          ctx.shadowBlur = cfg.ringGlow;
          ctx.stroke();

          if (cfg.trailingRing && waveR > 28) {
            ctx.beginPath();
            ctx.arc(transition.originX, transition.originY, waveR - 22, 0, Math.PI * 2);
            ctx.strokeStyle = 'rgba(255, 77, 77, 0.55)';
            ctx.lineWidth = Math.max(1, cfg.ringWidth * 0.5);
            ctx.shadowBlur = cfg.ringGlow * 0.55;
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

      const revealElapsed = elapsed - coverMs;
      const p2 = Math.min(1, revealElapsed / revealMs);
      const revealR = p2 * (layout.maxDist + band * 1.4);

      layout.tiles.forEach((tile) => {
        const el = tileRefs.current.get(tile.key);
        if (!el) return;
        const local = Math.max(0, Math.min(1, (revealR - (tile.dist - band)) / (band * 1.6)));
        if (local >= 0.99) {
          el.style.opacity = '0';
        } else {
          const deg = 90 + local * 90;
          const edgeGlow = Math.sin(local * Math.PI);
          el.style.opacity = (1 - Math.pow(local, 2.2)).toFixed(3);
          el.style.transform = buildFlipTransform(cfg.flipAxis, deg, 0.96 + edgeGlow * 0.08);
          el.style.borderColor = `rgba(255, 77, 77, ${(0.35 + edgeGlow * 0.65).toFixed(2)})`;
        }
      });

      if (ctx) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(transition.originX, transition.originY, Math.max(2, revealR), 0, Math.PI * 2);
        ctx.strokeStyle = '#ff4d4d';
        ctx.lineWidth = Math.max(1, cfg.ringWidth * 0.85);
        ctx.shadowColor = '#ff4d4d';
        ctx.shadowBlur = cfg.ringGlow * 0.9;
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
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full pointer-events-none" />
    </div>
  );
}
