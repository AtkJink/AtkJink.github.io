import { type RefObject, useEffect, useId, useMemo, useRef } from 'react';

const GAP = 5;
export const LOCKED_WIPE_DURATION_MS = 1000;
export const LOCKED_WIPE_BAND_PX = 120;
export const LOCKED_WIPE_RIPPLE_INTENSITY = 1.5;
export const LOCKED_WIPE_CUBE_OPACITY = 0.4;

export type WipeStyle = 'pulse';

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
  bandPx: LOCKED_WIPE_BAND_PX,
  style: 'pulse',
  rippleCount: 1,
  rippleIntensity: LOCKED_WIPE_RIPPLE_INTENSITY,
  cubeOpacity: LOCKED_WIPE_CUBE_OPACITY,
};

export function loadWipeSettings(): WipeSettings {
  return DEFAULT_WIPE_SETTINGS;
}

export function saveWipeSettings(_settings: WipeSettings): void {
  // Preset is locked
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
  maskX: number;
  maskY: number;
  maskW: number;
  maskH: number;
  dist: number;
  phase: -1 | 0 | 1;
}

export function RippleTransitionOverlay({
  transition,
  revealRef,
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
  const progressRef = useRef(progress ?? 0);

  useEffect(() => {
    onCompleteRef.current = onComplete;
    onProgressRef.current = onProgressChange;
  }, [onComplete, onProgressChange]);

  useEffect(() => {
    if (typeof progress === 'number') {
      progressRef.current = progress;
    } else if (transition) {
      progressRef.current = 0;
    }
  }, [progress, transition]);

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
    const halfGap = GAP / 2 + 1;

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

        // Mask rect spans full cell + gap (and viewport edges) so old cubes never bleed through gaps
        const maskX = c === 0 ? 0 : left - halfGap;
        const maskY = r === 0 ? 0 : top - halfGap;
        const maskRight = c === cols - 1 ? width : left + cellW + halfGap;
        const maskBottom = r === rows - 1 ? height : top + cellH + halfGap;

        tiles.push({
          key: `${c}-${r}`,
          left,
          top,
          maskX,
          maskY,
          maskW: maskRight - maskX,
          maskH: maskBottom - maskY,
          dist,
          phase: -1,
        });
      }
    }

    return { width, height, cellW, cellH, tiles, maxDist };
  }, [transition]);

  const applyFrame = useMemo(() => {
    return (p: number, currentLayout: NonNullable<typeof layout>, forceAll = false) => {
      const band = LOCKED_WIPE_BAND_PX;
      const maxTravel = currentLayout.maxDist + band * 1.25;
      const waveR = p * maxTravel;

      for (let i = 0; i < currentLayout.tiles.length; i++) {
        const tile = currentLayout.tiles[i];
        const signed = waveR - tile.dist;

        if (signed <= -band) {
          if (forceAll || tile.phase !== -1) {
            tile.phase = -1;
            const maskRect = maskRectRefs.current.get(tile.key);
            const el = tileRefs.current.get(tile.key);
            if (maskRect) maskRect.setAttribute('fill-opacity', '0');
            if (el) el.style.opacity = '0';
          }
          continue;
        }

        if (signed >= band) {
          if (forceAll || tile.phase !== 1) {
            tile.phase = 1;
            const maskRect = maskRectRefs.current.get(tile.key);
            const el = tileRefs.current.get(tile.key);
            if (maskRect) maskRect.setAttribute('fill-opacity', '1');
            if (el) el.style.opacity = '0';
          }
          continue;
        }

        tile.phase = 0;
        const maskRect = maskRectRefs.current.get(tile.key);
        const el = tileRefs.current.get(tile.key);
        if (maskRect) {
          maskRect.setAttribute('fill-opacity', signed >= 0 ? '1' : '0');
        }

        if (el) {
          const boost = 1 - Math.abs(signed) / band;
          const scale = 1 + boost * 0.24 * LOCKED_WIPE_RIPPLE_INTENSITY;
          const borderAlpha = Math.min(1, (0.25 + boost * 0.75) * LOCKED_WIPE_RIPPLE_INTENSITY);
          const bgMix = Math.min(1, boost * LOCKED_WIPE_RIPPLE_INTENSITY);

          el.style.opacity = `${LOCKED_WIPE_CUBE_OPACITY}`;
          el.style.transform = `scale(${scale.toFixed(3)})`;
          el.style.borderColor = `rgba(255, 77, 77, ${borderAlpha.toFixed(2)})`;
          el.style.backgroundColor = `rgb(${Math.round(13 + bgMix * 48)}, ${Math.round(
            9 + bgMix * 8
          )}, ${Math.round(11 + bgMix * 12)})`;
        }
      }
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
      applyFrame(progressRef.current, layout, true);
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

      applyFrame(p, layout);

      if (p < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        onCompleteRef.current();
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [transition, layout, paused, progress, applyFrame]);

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
                x={tile.maskX}
                y={tile.maskY}
                width={tile.maskW}
                height={tile.maskH}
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
              willChange: 'transform, opacity',
            }}
            className="absolute rounded-[4px] border"
          />
        ))}
      </div>
    </>
  );
}
