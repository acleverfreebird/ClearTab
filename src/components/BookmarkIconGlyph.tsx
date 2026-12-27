import {
  Bookmark,
  BookOpen,
  Briefcase,
  Code2,
  Compass,
  Film,
  Globe,
  Layers,
  Mail,
  Music,
  PenTool,
  Terminal,
} from 'lucide-react';
import { ComponentType, useEffect, useState } from 'react';
import { BookmarkItem } from '../types/startpage';
import { getSafeFaviconUrl } from '../utils/calculator';

export const BOOKMARK_GLYPH_OPTIONS: { key: string; label: string; Icon: ComponentType<{ className?: string }> }[] = [
  { key: 'globe', label: '网页', Icon: Globe },
  { key: 'compass', label: '探索', Icon: Compass },
  { key: 'code', label: '开发', Icon: Code2 },
  { key: 'terminal', label: '终端', Icon: Terminal },
  { key: 'design', label: '设计', Icon: PenTool },
  { key: 'layers', label: '工具', Icon: Layers },
  { key: 'book', label: '阅读', Icon: BookOpen },
  { key: 'briefcase', label: '办公', Icon: Briefcase },
  { key: 'mail', label: '邮箱', Icon: Mail },
  { key: 'film', label: '视频', Icon: Film },
  { key: 'music', label: '音乐', Icon: Music },
  { key: 'bookmark', label: '收藏', Icon: Bookmark },
];

interface BookmarkIconGlyphProps {
  bookmark: Pick<BookmarkItem, 'title' | 'url' | 'iconMode' | 'iconKey' | 'color'>;
  size?: 'sm' | 'md' | 'lg' | 'tile';
}

export function BookmarkIconGlyph({ bookmark, size = 'md' }: BookmarkIconGlyphProps) {
  const [faviconFailed, setFaviconFailed] = useState(false);
  const faviconUrl = bookmark.iconMode === 'favicon' ? getSafeFaviconUrl(bookmark.url) : null;

  useEffect(() => {
    setFaviconFailed(false);
  }, [faviconUrl]);

  const boxClass =
    size === 'tile'
      ? 'h-[68px] w-[68px] sm:h-[74px] sm:w-[74px] rounded-[20px] text-2xl'
      : size === 'lg'
        ? 'h-12 w-12 rounded-xl text-lg'
        : size === 'sm'
          ? 'h-8 w-8 rounded-lg text-xs'
          : 'h-10 w-10 rounded-xl text-sm';

  const imgClass =
    size === 'tile'
      ? 'h-7 w-7 sm:h-8 sm:w-8'
      : size === 'lg'
        ? 'h-6 w-6'
        : size === 'sm'
          ? 'h-4 w-4'
          : 'h-5 w-5';

  const surfaceClass =
    size === 'tile'
      ? 'bg-white/93 shadow-[0_6px_22px_rgba(2,6,23,0.14)] ring-1 ring-white/50'
      : 'bg-white/95 shadow-[0_2px_10px_rgba(2,6,23,0.14)] ring-1 ring-black/5';

  if (bookmark.iconMode === 'favicon' && faviconUrl && !faviconFailed) {
    return (
      <div
        className={`flex shrink-0 items-center justify-center ${surfaceClass} ${boxClass}`}
      >
        <img
          src={faviconUrl}
          alt={bookmark.title}
          referrerPolicy="no-referrer"
          onError={() => setFaviconFailed(true)}
          className={`${imgClass} rounded-md object-contain`}
        />
      </div>
    );
  }

  if (bookmark.iconMode === 'icon') {
    const matched =
      BOOKMARK_GLYPH_OPTIONS.find((item) => item.key === bookmark.iconKey) ??
      BOOKMARK_GLYPH_OPTIONS[0];
    const Icon = matched.Icon;
    return (
      <div
        className={`flex shrink-0 items-center justify-center ${surfaceClass} ${boxClass}`}
        style={{ color: bookmark.color }}
      >
        <Icon className={imgClass} />
      </div>
    );
  }

  // Monogram fallback (clean bright LimeStart tile with tinted letter)
  const initial = (bookmark.title.trim() || '?').slice(0, 1).toUpperCase();
  return (
    <div
      className={`flex shrink-0 items-center justify-center font-display font-semibold ${surfaceClass} ${boxClass}`}
      style={{ color: bookmark.color }}
    >
      {initial}
    </div>
  );
}
