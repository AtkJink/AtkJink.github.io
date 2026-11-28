import { type RefObject, useEffect, useId, useMemo, useRef } from 'react';

const GAP = 5;
const WIPE_SETTINGS_STORAGE_KEY = 'atkjink_wipe_settings';
export const LOCKED_WIPE_DURATION_MS = 1200;

export type WipeFlipAxis = 'rotateY' | 'rotateX' | 'scale';

export interface WipeSettings {
  durationMs: number;
  bandPx: number;
  flipAxis: WipeFlipAxis;
  rippleIntensity: number;
  cubeOpacity: number;
}

export const DEFAULT_WIPE_SETTINGS: WipeSettings = {
  durationMs: LOCKED_WIPE_DURATION_MS,
  bandPx: 120,
  flipAxis: 'rotateY',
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
}

function buildFlipTransform(axis: WipeFlipAxis, deg: number, scale: number): string {
  if (axis === 'rotateX') {
    return `perspective(650px) rotateX(${deg.toFixed(1)}deg) scale(${scale.toFixed(3)})`;
  }
  if (axis === 'scale') {
    const rad = (deg * Math.PI) / 180;
    const s = Math.max(0.06, Math.abs(Math.cos(rad)) * scale);
    return `scale(${s.toFixed(3)})`;
  }
  return `perspective(650px) rotateY(${deg.toFixed(1)}deg) scale(${scale.toFixed(3)})`;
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
        const dist = Math.hypot(cx - transition.originX, cy - transition.originY);
        if (dist > maxDist) maxDist = dist;
        tiles.push({ key: `${c}-${r}`, left, top, dist });
      }
    }

    return { width, height, cellW, cellH, tiles, maxDist };
  }, [transition]);

  // Apply a specific wave progress [0..1] to discrete cube mask + flipping cubes
  const applyFrame = useMemo(() => {
    return (p: number, currentLayout: NonNullable<typeof layout>, cfg: WipeSettings) => {
      const band = Math.max(24, cfg.bandPx);
      const maxTravel = currentLayout.maxDist + band * 1.35;
      const waveR = p * maxTravel;

      currentLayout.tiles.forEach((tile) => {
        const el = tileRefs.current.get(tile.key);
        const maskRect = maskRectRefs.current.get(tile.key);
        const signed = waveR - tile.dist;

        // Ahead of wave: show old view, hide flipping tile
        if (signed <= -band) {
          if (maskRect) maskRect.setAttribute('fill-opacity', '0');
          if (el) el.style.opacity = '0';
          return;
        }

        // Behind wave: show new view, hide flipping tile
        if (signed >= band) {
          if (maskRect) maskRect.setAttribute('fill-opacity', '1');
          if (el) el.style.opacity = '0';
          return;
        }

        const local = (signed + band) / (band * 2); // 0..1 across wave band
        const boost = 1 - Math.abs(signed) / band; // 0..1 peak at center of wave
        const deg = local * 180;
        const scale = 1 + boost * 0.18 * cfg.rippleIntensity;
        const borderAlpha = Math.min(1, (0.25 + boost * 0.75) * cfg.rippleIntensity);
        const bgMix = Math.min(1, boost * cfg.rippleIntensity);

        // Discrete cube mask swaps at exact 90deg midpoint (zero circular clip edge!)
        if (maskRect) {
          maskRect.setAttribute('fill-opacity', local >= 0.5 ? '1' : '0');
        }

        if (el) {
          el.style.opacity = `${cfg.cubeOpacity}`;
          el.style.transform = buildFlipTransform(cfg.flipAxis, deg, scale);
          el.style.borderColor = `rgba(255, 77, 77, ${borderAlpha.toFixed(2)})`;
          el.style.backgroundColor = `rgb(${Math.round(13 + bgMix * 42)}, ${Math.round(
            9 + bgMix * 7
          )}, ${Math.round(11 + bgMix * 11)})`;
        }
      });
    };
  }, []);

  // Attach discrete SVG cube mask to revealRef while transition is active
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

  // Animate when unpaused, or render frozen frame when paused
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
