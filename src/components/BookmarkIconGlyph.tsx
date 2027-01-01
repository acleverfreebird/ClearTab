import { useEffect, useState } from 'react';
import { BookmarkItem } from '../types/startpage';
import { getSafeFaviconUrl } from '../utils/calculator';
import {
  buildGradientFromHex,
  getGradientIconMeta,
  GRADIENT_ICON_LIST,
  GradientIconMeta,
  GradientIconSvg,
  normalizeIconKey,
  resolveSmartSiteIcon,
} from './GradientIcons';

export const BOOKMARK_GLYPH_OPTIONS: GradientIconMeta[] = GRADIENT_ICON_LIST.filter(
  (item) => item.selectable !== false
);

interface BookmarkIconGlyphProps {
  bookmark: Pick<BookmarkItem, 'title' | 'url' | 'iconMode' | 'iconKey' | 'color'>;
  size?: 'sm' | 'md' | 'lg' | 'tile';
}

export function BookmarkIconGlyph({ bookmark, size = 'md' }: BookmarkIconGlyphProps) {
  const [faviconFailed, setFaviconFailed] = useState(false);

  const smartMatch =
    bookmark.iconMode === 'favicon'
      ? resolveSmartSiteIcon(bookmark.url, bookmark.title)
      : null;

  const faviconUrl =
    bookmark.iconMode === 'favicon' && !smartMatch
      ? getSafeFaviconUrl(bookmark.url)
      : null;

  useEffect(() => {
    setFaviconFailed(false);
  }, [faviconUrl]);

  const useSquircle = size !== 'sm';

  const boxClass =
    size === 'tile'
      ? 'h-[68px] w-[68px] sm:h-[74px] sm:w-[74px] rounded-[22px] text-[24px]'
      : size === 'lg'
        ? 'h-12 w-12 rounded-[15px] text-lg'
        : size === 'sm'
          ? 'h-7 w-7 rounded-[8px] text-xs'
          : 'h-[42px] w-[42px] rounded-[13px] text-[15px]';

  // Generous calm whitespace around compact centered glyphs (LimeStart proportion)
  const glyphClass =
    size === 'tile'
      ? 'h-[30px] w-[30px] sm:h-[32px] sm:w-[32px]'
      : size === 'lg'
        ? 'h-6 w-6'
        : size === 'sm'
          ? 'h-[16px] w-[16px]'
          : 'h-[22px] w-[22px]';

  // Outer wrapper carries drop-shadow so SVG squircle clip-path never clips the soft elevation
  const shadowWrapClass =
    size === 'tile'
      ? 'drop-shadow-[0_6px_16px_rgba(2,6,23,0.16)]'
      : size === 'sm'
        ? ''
        : 'drop-shadow-[0_2px_6px_rgba(2,6,23,0.16)]';

  // Matte satin warm-pearl off-white tile surface matching LimeStart's calm tactile finish
  const surfaceClass =
    size === 'sm'
      ? 'bg-[#f0f1f3] shadow-[0_1px_4px_rgba(2,6,23,0.08)] ring-1 ring-black/[0.05] dark:bg-slate-800/90 dark:ring-white/[0.08]'
      : 'bg-[#eeeeef]/96';

  const tileClasses = `flex shrink-0 items-center justify-center ${surfaceClass} ${boxClass} ${
    useSquircle ? 'squircle-clip' : ''
  }`;

  let content = null;

  // 1. Smart mode: curated LimeStart gradient vector ICO for popular sites
  if (bookmark.iconMode === 'favicon' && smartMatch) {
    content = (
      <GradientIconSvg
        iconKey={smartMatch.iconKey}
        gradient={smartMatch.gradient}
        className={glyphClass}
      />
    );
  } else if (bookmark.iconMode === 'favicon' && faviconUrl && !faviconFailed) {
    // 2. Smart mode fallback for arbitrary sites: clean favicon inside silky pearl tile
    content = (
      <img
        src={faviconUrl}
        alt={bookmark.title}
        referrerPolicy="no-referrer"
        onError={() => setFaviconFailed(true)}
        className={`${glyphClass} rounded-[6px] object-contain`}
      />
    );
  } else if (bookmark.iconMode === 'icon') {
    // 3. Explicit curated gradient icon mode
    const key = normalizeIconKey(bookmark.iconKey);
    const meta = getGradientIconMeta(key);
    const useSignatureGradient =
      !bookmark.color ||
      bookmark.color.toLowerCase() === meta.defaultColor.toLowerCase();
    const gradient = useSignatureGradient
      ? meta.gradient
      : buildGradientFromHex(bookmark.color);

    content = <GradientIconSvg iconKey={key} gradient={gradient} className={glyphClass} />;
  } else {
    // 4. Luminous 2-stop gradient monogram (used for 'monogram' mode and offline favicon fallback)
    const initial = (bookmark.title.trim() || '?').slice(0, 1).toUpperCase();
    const [gradFrom, gradTo] = buildGradientFromHex(bookmark.color);
    content = (
      <span
        className="font-display font-bold select-none bg-clip-text text-transparent leading-none"
        style={{
          backgroundImage: `linear-gradient(135deg, ${gradFrom} 0%, ${gradTo} 100%)`,
        }}
      >
        {initial}
      </span>
    );
  }

  if (!useSquircle) {
    return <div className={tileClasses}>{content}</div>;
  }

  return (
    <div className={`inline-flex shrink-0 ${shadowWrapClass}`}>
      <div className={tileClasses}>{content}</div>
    </div>
  );
}
