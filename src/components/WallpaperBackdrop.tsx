import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { GRADIENT_PRESETS, WALLPAPER_PRESETS } from '../data/defaults';
import { ViewMode, WallpaperConfig } from '../types/startpage';
import { EASE_FLUID } from '../utils/motion';

interface WallpaperBackdropProps {
  wallpaper: WallpaperConfig;
  viewMode: ViewMode;
  isSearchFocused: boolean;
  blurOnSearchFocus: boolean;
}

/**
 * 120fps GPU-composited dual-layer wallpaper backdrop.
 * Avoids animating CSS `filter: blur()` per frame by crossfading a pre-blurred
 * top layer strictly via GPU `opacity` and `transform: scale()`.
 */
export function WallpaperBackdrop({
  wallpaper,
  viewMode,
  isSearchFocused,
  blurOnSearchFocus,
}: WallpaperBackdropProps) {
  const [imageError, setImageError] = useState(false);

  const preset =
    wallpaper.type === 'preset'
      ? WALLPAPER_PRESETS.find((item) => item.id === wallpaper.value) ?? WALLPAPER_PRESETS[0]
      : null;

  const gradientPreset =
    wallpaper.type === 'gradient'
      ? GRADIENT_PRESETS.find((item) => item.id === wallpaper.value)
      : null;

  const imageSrc =
    wallpaper.type === 'preset'
      ? preset?.src ?? WALLPAPER_PRESETS[0].src
      : wallpaper.type === 'upload' || wallpaper.type === 'url'
        ? wallpaper.value
        : null;

  useEffect(() => {
    setImageError(false);
  }, [imageSrc]);

  const fallbackBackground =
    wallpaper.type === 'gradient'
      ? gradientPreset?.css ?? wallpaper.value
      : preset?.fallbackGradient ?? GRADIENT_PRESETS[0].css;

  const focusBlurActive =
    viewMode === 'grid' || (isSearchFocused && blurOnSearchFocus);

  const effectiveDim =
    viewMode === 'grid'
      ? Math.min(78, wallpaper.dim + 16)
      : isSearchFocused && blurOnSearchFocus
        ? Math.min(75, wallpaper.dim + 12)
        : wallpaper.dim;

  const baseScale = wallpaper.blur > 0 ? 1.04 : 1.0;
  const targetScale = focusBlurActive ? 1.055 : baseScale;

  return (
    <div
      className="fixed inset-0 -z-10 overflow-hidden select-none bg-slate-950"
      aria-hidden="true"
    >
      {/* Gradient or fallback canvas */}
      <motion.div
        key={`bg-${wallpaper.type}-${wallpaper.value}`}
        initial={{ opacity: 0.7 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.45, ease: EASE_FLUID }}
        className="absolute inset-0"
        style={{ background: fallbackBackground }}
      />

      {/* Unified GPU-scaled image stack */}
      <motion.div
        animate={{ scale: targetScale }}
        transition={{ duration: 0.42, ease: EASE_FLUID }}
        className="absolute inset-0 will-change-transform"
      >
        <AnimatePresence mode="sync">
          {imageSrc && !imageError && (
            <motion.div
              key={imageSrc}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.42, ease: EASE_FLUID }}
              className="absolute inset-0"
            >
              {/* Layer 1: Base sharp (or user static blur) image */}
              <img
                src={imageSrc}
                alt={preset ? preset.name : '自定义背景壁纸'}
                referrerPolicy="no-referrer"
                onError={() => setImageError(true)}
                className="absolute inset-0 h-full w-full object-cover"
                style={{
                  filter: wallpaper.blur > 0 ? `blur(${wallpaper.blur}px)` : undefined,
                  transform: wallpaper.blur > 0 ? 'scale(1.03)' : undefined,
                }}
              />

              {/* Layer 2: Pre-blurred depth-of-field layer — animated ONLY via GPU opacity */}
              <motion.img
                src={imageSrc}
                alt=""
                aria-hidden="true"
                referrerPolicy="no-referrer"
                initial={false}
                animate={{ opacity: focusBlurActive ? 1 : 0 }}
                transition={{ duration: 0.36, ease: EASE_FLUID }}
                className="pointer-events-none absolute inset-0 h-full w-full object-cover will-change-[opacity]"
                style={{
                  filter: `blur(${Math.max(16, wallpaper.blur + 12)}px) saturate(1.22)`,
                  transform: 'scale(1.06)',
                }}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>

      {/* Measured contrast dim scrim */}
      <motion.div
        animate={{ opacity: effectiveDim / 100 }}
        transition={{ duration: 0.36, ease: EASE_FLUID }}
        className="absolute inset-0 bg-slate-950 will-change-[opacity]"
      />

      {/* Subtle legibility vignette */}
      <motion.div
        animate={{ opacity: wallpaper.vignette ? 1 : 0 }}
        transition={{ duration: 0.32, ease: EASE_FLUID }}
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse at center, rgba(2,6,23,0.02) 36%, rgba(2,6,23,0.46) 100%), linear-gradient(180deg, rgba(2,6,23,0.26) 0%, rgba(2,6,23,0.04) 44%, rgba(2,6,23,0.34) 100%)',
        }}
      />
    </div>
  );
}
