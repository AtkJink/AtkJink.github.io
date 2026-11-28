import { type RefObject, useEffect, useId, useMemo, useRef } from 'react';

const GAP = 5;
const WIPE_SETTINGS_STORAGE_KEY = 'atkjink_wipe_settings';
export const LOCKED_WIPE_DURATION_MS = 1200;

export type WipeStyle = 'pulse' | 'shrink' | 'spin' | 'iris' | 'scatter';

export interface WipeSettings {
  durationMs: number;
  bandPx: number;
  style: WipeStyle;
  rippleCount: number;
  rippleIntensity: number;
  cubeOpacity: number;
}

export const DEFAULT_WIPE_SETTINGS: WipeSettings = {
  durationMs: LOCKED_WIPE_DURATION_MS,
  bandPx: 120,
  style: 'pulse',
  rippleCount: 2,
  rippleIntensity: 1,
  cubeOpacity: 1,
};

export function loadWipeSettings(): WipeSettings {
  try {
    const raw = localStorage.getItem(WIPE_SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_WIPE_SETTINGS;
    return {
      ...DEFAULT_WIPE_SETTINGS,
      ...JSON.parse(raw),
      durationMs: LOCKED_WIPE_DURATION_MS,
    };
  } catch {
    return DEFAULT_WIPE_SETTINGS;
  }
}

export function saveWipeSettings(settings: WipeSettings): void {
  try {
    localStorage.setItem(
      WIPE_SETTINGS_STORAGE_KEY,
      JSON.stringify({ ...settings, durationMs: LOCKED_WIPE_DURATION_MS })
    );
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
  paused?: boolean;
  progress?: number;
  onProgressChange?: (p: number) => void;
  onComplete: () => void;
}

interface TileMeta {
  key: string;
  left: number;
  top: number;
  dist: number;
  nx: number;
  ny: number;
}

function applyTileStyle(
  el: HTMLDivElement,
  style: WipeStyle,
  local: number,
  boost: number,
  intensity: number,
  nx: number,
  ny: number
) {
  if (style === 'shrink') {
    const s = Math.max(0.06, Math.abs(Math.cos(local * Math.PI)) * (1 + boost * 0.1 * intensity));
    el.style.transform = `scale(${s.toFixed(3)})`;
    el.style.clipPath = '';
    return;
  }
  if (style === 'spin') {
    const deg = local * 180;
    const s = 1 + boost * 0.18 * intensity;
    el.style.transform = `rotate(${deg.toFixed(1)}deg) scale(${s.toFixed(3)})`;
    el.style.clipPath = '';
    return;
  }
  if (style === 'iris') {
    const inset = (Math.sin(local * Math.PI) * 44).toFixed(1);
    const s = 1 + boost * 0.12 * intensity;
    el.style.transform = `scale(${s.toFixed(3)})`;
    el.style.clipPath = `inset(${inset}% round 4px)`;
    return;
  }
  if (style === 'scatter') {
    const push = Math.sin(local * Math.PI) * 14 * intensity;
    const rot = Math.sin(local * Math.PI) * 18 * (nx >= 0 ? 1 : -1);
    const s = 1 - Math.sin(local * Math.PI) * 0.22;
    el.style.transform = `translate3d(${(nx * push).toFixed(1)}px, ${(ny * push).toFixed(
      1
    )}px, 0) rotate(${rot.toFixed(1)}deg) scale(${s.toFixed(3)})`;
    el.style.clipPath = '';
    return;
  }
  // 'pulse'
  const s = 1 + boost * 0.24 * intensity;
  el.style.transform = `scale(${s.toFixed(3)})`;
  el.style.clipPath = '';
}

export function RippleTransitionOverlay({
  transition,
  revealRef,
  settings = DEFAULT_WIPE_SETTINGS,
  paused = false,
  progress,
  onProgressChange,
  onComplete,
}: RippleTransitionOverlayProps) {
  const rawMaskId = useId();
  const maskId = `wipe-mask-${rawMaskId.replace(/:/g, '')}`;

  const tileRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const blockerRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const maskRectRefs = useRef<Map<string, SVGRectElement>>(new Map());
  const onCompleteRef = useRef(onComplete);
  const onProgressRef = useRef(onProgressChange);
  const settingsRef = useRef(settings);
  const progressRef = useRef(progress ?? 0);

  useEffect(() => {
    onCompleteRef.current = onComplete;
    onProgressRef.current = onProgressChange;
    settingsRef.current = settings;
  }, [onComplete, onProgressChange, settings]);

  useEffect(() => {
    if (typeof progress === 'number') {
      progressRef.current = progress;
    }
  }, [progress]);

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
        const dx = cx - transition.originX;
        const dy = cy - transition.originY;
        const dist = Math.hypot(dx, dy);
        if (dist > maxDist) maxDist = dist;
        tiles.push({
          key: `${c}-${r}`,
          left,
          top,
          dist,
          nx: dist > 0.1 ? dx / dist : 0,
          ny: dist > 0.1 ? dy / dist : 0,
        });
      }
    }

    return { width, height, cellW, cellH, tiles, maxDist };
  }, [transition]);

  const applyFrame = useMemo(() => {
    return (p: number, currentLayout: NonNullable<typeof layout>, cfg: WipeSettings) => {
      const band = Math.max(24, cfg.bandPx);
      const count = Math.max(1, Math.min(5, Math.round(cfg.rippleCount)));
      const ringSpacing = band * 1.15;
      const totalTail = (count - 1) * ringSpacing;
      const maxTravel = currentLayout.maxDist + band * 1.35 + totalTail;
      const primaryWaveR = p * maxTravel;

      currentLayout.tiles.forEach((tile) => {
        const el = tileRefs.current.get(tile.key);
        const blocker = blockerRefs.current.get(tile.key);
        const maskRect = maskRectRefs.current.get(tile.key);

        const primarySigned = primaryWaveR - tile.dist;

        // Swap old -> new cleanly at midpoint of primary wave
        if (maskRect) {
          maskRect.setAttribute('fill-opacity', primarySigned >= 0 ? '1' : '0');
        }

        // Solid #050506 blocker prevents ANY old cube glow/border bleed-through while primary wave is on this cell
        const inPrimaryBand = primarySigned > -band && primarySigned < band;
        if (blocker) {
          blocker.style.opacity = inPrimaryBand ? '1' : '0';
        }

        // Compute strongest ripple across 1..count waves
        let bestBoost = 0;
        let bestLocal = 0;
        let active = false;

        for (let i = 0; i < count; i++) {
          const waveR = primaryWaveR - i * ringSpacing;
          const signed = waveR - tile.dist;
          if (signed > -band && signed < band) {
            const boost = 1 - Math.abs(signed) / band;
            if (boost > bestBoost) {
              bestBoost = boost;
              bestLocal = (signed + band) / (band * 2);
              active = true;
            }
          }
        }

        if (!el) return;

        if (!active) {
          el.style.opacity = '0';
          return;
        }

        const borderAlpha = Math.min(1, (0.25 + bestBoost * 0.75) * cfg.rippleIntensity);
        const bgMix = Math.min(1, bestBoost * cfg.rippleIntensity);

        el.style.opacity = `${cfg.cubeOpacity}`;
        applyTileStyle(el, cfg.style, bestLocal, bestBoost, cfg.rippleIntensity, tile.nx, tile.ny);
        el.style.borderColor = `rgba(255, 77, 77, ${borderAlpha.toFixed(2)})`;
        el.style.backgroundColor = `rgb(${Math.round(13 + bgMix * 48)}, ${Math.round(
          9 + bgMix * 8
        )}, ${Math.round(11 + bgMix * 12)})`;
      });
    };
  }, []);

  useEffect(() => {
    const revealEl = revealRef.current;
    if (!transition || !layout || !revealEl) return;

    revealEl.style.maskImage = `url(#${maskId})`;
    revealEl.style.webkitMaskImage = `url(#${maskId})`;
    revealEl.style.maskRepeat = 'no-repeat';
    revealEl.style.webkitMaskRepeat = 'no-repeat';

    return () => {
      revealEl.style.maskImage = '';
      revealEl.style.webkitMaskImage = '';
      revealEl.style.maskRepeat = '';
      revealEl.style.webkitMaskRepeat = '';
    };
  }, [transition, layout, revealRef, maskId]);

  useEffect(() => {
    if (!transition || !layout) return;

    if (paused) {
      applyFrame(progressRef.current, layout, settings);
      return;
    }

    const startProgress = progressRef.current;
    const startTime = performance.now() - startProgress * LOCKED_WIPE_DURATION_MS;
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const p = Math.max(0, Math.min(1, elapsed / LOCKED_WIPE_DURATION_MS));
      progressRef.current = p;
      onProgressRef.current?.(p);

      applyFrame(p, layout, settingsRef.current);

      if (p < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        onCompleteRef.current();
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [transition, layout, paused, settings, progress, applyFrame]);

  if (!transition || !layout) return null;

  return (
    <>
      <svg
        width={0}
        height={0}
        aria-hidden="true"
        className="fixed top-0 left-0 pointer-events-none"
      >
        <defs>
          <mask
            id={maskId}
            maskUnits="userSpaceOnUse"
            x={0}
            y={0}
            width={layout.width}
            height={layout.height}
          >
            <rect x={0} y={0} width={layout.width} height={layout.height} fill="black" />
            {layout.tiles.map((tile) => (
              <rect
                key={`m-${tile.key}`}
                ref={(el) => {
                  if (el) maskRectRefs.current.set(tile.key, el);
                  else maskRectRefs.current.delete(tile.key);
                }}
                x={tile.left - 1}
                y={tile.top - 1}
                width={layout.cellW + 2}
                height={layout.cellH + 2}
                rx={4}
                fill="white"
                fillOpacity={0}
              />
            ))}
          </mask>
        </defs>
      </svg>

      {/* Solid blocker layer prevents old cubes from bleeding around shrinking/spinning tiles */}
      <div className="fixed inset-0 z-[99] pointer-events-none overflow-hidden">
        {layout.tiles.map((tile) => (
          <div
            key={`b-${tile.key}`}
            ref={(el) => {
              if (el) blockerRefs.current.set(tile.key, el);
              else blockerRefs.current.delete(tile.key);
            }}
            style={{
              left: tile.left - 1,
              top: tile.top - 1,
              width: layout.cellW + 2,
              height: layout.cellH + 2,
              opacity: 0,
            }}
            className="absolute bg-[#050506]"
          />
        ))}
      </div>

      <div className="fixed inset-0 z-[100] pointer-events-none overflow-hidden">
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
    </>
  );
}
