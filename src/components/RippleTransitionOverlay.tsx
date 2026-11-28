import { type RefObject, useEffect, useMemo, useRef } from 'react';

const GAP = 5;
const WIPE_SETTINGS_STORAGE_KEY = 'atkjink_wipe_settings';

export type WipeFlipAxis = 'rotateY' | 'rotateX' | 'scale';

export interface WipeSettings {
  durationMs: number;
  bandPx: number;
  flipAxis: WipeFlipAxis;
  rippleIntensity: number;
  cubeOpacity: number;
}

export const DEFAULT_WIPE_SETTINGS: WipeSettings = {
  durationMs: 760,
  bandPx: 120,
  flipAxis: 'rotateY',
  rippleIntensity: 1,
  cubeOpacity: 0.85,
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
  revealRef: RefObject<HTMLDivElement | null>;
  settings?: WipeSettings;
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
    const rad = (deg * Math.PI) / 180;
    const s = Math.max(0.08, Math.abs(Math.cos(rad)) * scale);
    return `scale(${s.toFixed(3)})`;
  }
  return `perspective(650px) rotateY(${deg.toFixed(1)}deg) scale(${scale.toFixed(3)})`;
}

export function RippleTransitionOverlay({
  transition,
  revealRef,
  settings = DEFAULT_WIPE_SETTINGS,
  onComplete,
}: RippleTransitionOverlayProps) {
  const tileRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const onCompleteRef = useRef(onComplete);
  const settingsRef = useRef(settings);

  useEffect(() => {
    onCompleteRef.current = onComplete;
    settingsRef.current = settings;
  }, [onComplete, settings]);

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

    return { cellW, cellH, tiles, maxDist };
  }, [transition]);

  useEffect(() => {
    if (!transition || !layout) return;

    const cfg = settingsRef.current;
    const band = Math.max(24, cfg.bandPx);
    const durationMs = Math.max(200, cfg.durationMs);
    const maxTravel = layout.maxDist + band * 1.35;
    const startTime = performance.now();
    let rafId = 0;

    if (revealRef.current) {
      revealRef.current.style.clipPath = `circle(0px at ${transition.originX}px ${transition.originY}px)`;
    }

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const p = Math.min(1, elapsed / durationMs);
      const waveR = p * maxTravel;

      // Single continuous reveal behind the traveling wave
      if (revealRef.current) {
        revealRef.current.style.clipPath = `circle(${waveR.toFixed(1)}px at ${transition.originX}px ${transition.originY}px)`;
      }

      // Classic cube-ripple + 0->180deg flip right along the wave front (no canvas circle light)
      layout.tiles.forEach((tile) => {
        const el = tileRefs.current.get(tile.key);
        if (!el) return;

        const signed = waveR - tile.dist;
        if (signed <= -band || signed >= band) {
          el.style.opacity = '0';
          return;
        }

        const local = (signed + band) / (band * 2); // 0..1 across the wave band
        const boost = 1 - Math.abs(signed) / band; // peaks at 1.0 right on the wave
        const deg = local * 180;
        const scale = 1 + boost * 0.18 * cfg.rippleIntensity;
        const alpha = Math.sin(local * Math.PI) * cfg.cubeOpacity;
        const borderAlpha = Math.min(1, (0.2 + boost * 0.8) * cfg.rippleIntensity);
        const bgAlpha = Math.min(0.95, boost * 0.85 * cfg.rippleIntensity);

        el.style.opacity = alpha.toFixed(3);
        el.style.transform = buildFlipTransform(cfg.flipAxis, deg, scale);
        el.style.borderColor = `rgba(255, 77, 77, ${borderAlpha.toFixed(2)})`;
        el.style.backgroundColor = `rgba(55, 16, 22, ${bgAlpha.toFixed(2)})`;
      });

      if (p < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        if (revealRef.current) {
          revealRef.current.style.clipPath = '';
        }
        onCompleteRef.current();
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      if (revealRef.current) {
        revealRef.current.style.clipPath = '';
      }
    };
  }, [transition, layout, revealRef]);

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
          className="absolute rounded-[4px] border"
        />
      ))}
    </div>
  );
}
