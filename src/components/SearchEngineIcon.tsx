import { Globe } from 'lucide-react';

interface SearchEngineIconProps {
  engineId: string;
  shortLabel?: string;
  className?: string;
}

/**
 * Crisp monochrome minimalist brand SVG icons inspired by LimeStart.
 */
export function SearchEngineIcon({
  engineId,
  shortLabel,
  className = 'h-[18px] w-[18px]',
}: SearchEngineIconProps) {
  switch (engineId) {
    case 'baidu':
      // Classic Baidu paw silhouette
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <ellipse cx="6.2" cy="10.2" rx="2.0" ry="2.6" transform="rotate(-14 6.2 10.2)" />
          <ellipse cx="10.0" cy="6.6" rx="2.0" ry="2.6" transform="rotate(-5 10.0 6.6)" />
          <ellipse cx="14.4" cy="6.6" rx="2.0" ry="2.6" transform="rotate(6 14.4 6.6)" />
          <ellipse cx="18.0" cy="10.3" rx="2.0" ry="2.6" transform="rotate(16 18.0 10.3)" />
          <path d="M12 11.4c-3.1 0-5.8 2.4-6.3 5.2-.3 1.8 1.0 3.3 2.9 3.3 1.2 0 2.2-.4 3.4-.4s2.2.4 3.4.4c1.9 0 3.2-1.5 2.9-3.3-.5-2.8-3.2-5.2-6.3-5.2Z" />
        </svg>
      );

    case 'bing':
      // Clean geometric Bing ribbon 'b'
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M5.5 3.2 9.4 4.6v11.9l5.5-3.1-2.6-1.2-1.6-4.0 8.0 2.8v4.1L9.5 20.8 5.5 18.5V3.2Z" />
        </svg>
      );

    case 'google':
      // Geometric monochrome Google 'G'
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M12.2 10.3v3.5h5.0c-.2 1.2-1.4 3.6-5.0 3.6-3.0 0-5.4-2.5-5.4-5.4s2.4-5.4 5.4-5.4c1.7 0 2.8.7 3.5 1.3l2.4-2.3C16.6 4.2 14.6 3.3 12.2 3.3 7.3 3.3 3.4 7.2 3.4 12s3.9 8.7 8.8 8.7c5.1 0 8.4-3.6 8.4-8.5 0-.6-.1-1.1-.2-1.9h-8.2Z" />
        </svg>
      );

    case 'yandex':
      // Minimalist Yandex 'Y'
      return (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={className}
          aria-hidden="true"
        >
          <path d="M7.5 4.2 12 12.8l4.5-8.6" />
          <path d="M12 12.8v7.2" />
        </svg>
      );

    case 'duckduckgo':
      // Minimalist circular outline DuckDuckGo mark
      return (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.65"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={className}
          aria-hidden="true"
        >
          <circle cx="12" cy="12" r="9.2" />
          <path d="M8.5 16.5c.3-3.5.9-7.4 3.1-8.5 1.8-.9 3.6.2 3.6 2 0 1.4-.9 2.3-1.6 2.8 1.5.2 2.8.8 2.8 1.6 0 .8-1.4 1.2-3 1.1-.5 1.2-.8 2.2-.8 3.2" />
          <circle cx="12.2" cy="10.2" r="0.8" fill="currentColor" stroke="none" />
        </svg>
      );

    case 'github':
      // Monochrome GitHub mark
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path
            fillRule="evenodd"
            clipRule="evenodd"
            d="M12 2.5a9.5 9.5 0 0 0-3 18.52c.48.09.65-.2.65-.46v-1.6c-2.65.58-3.21-1.12-3.21-1.12-.44-1.1-1.06-1.4-1.06-1.4-.87-.59.06-.58.06-.58.96.07 1.46.98 1.46.98.85 1.46 2.24 1.04 2.79.8.08-.62.33-1.04.6-1.28-2.12-.24-4.34-1.06-4.34-4.7 0-1.04.37-1.89.98-2.56-.1-.24-.42-1.21.09-2.52 0 0 .8-.26 2.62.98a9.1 9.1 0 0 1 4.76 0c1.82-1.24 2.62-.98 2.62-.98.51 1.31.19 2.28.09 2.52.61.67.98 1.52.98 2.56 0 3.65-2.23 4.46-4.35 4.7.34.29.65.87.65 1.76v2.6c0 .26.17.55.66.46A9.5 9.5 0 0 0 12 2.5Z"
          />
        </svg>
      );

    case 'zhihu':
      // Crisp geometric '知' badge
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <text
            x="12"
            y="17"
            textAnchor="middle"
            fontSize="15"
            fontWeight="700"
            fontFamily="PingFang SC, Microsoft YaHei, sans-serif"
          >
            知
          </text>
        </svg>
      );

    case 'bilibili':
      // Minimalist Bilibili small TV icon
      return (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={className}
          aria-hidden="true"
        >
          <path d="m8 4 3 3m5-3-3 3" />
          <rect x="4" y="7" width="16" height="12" rx="3" />
          <path d="M9.5 12v2m5-2v2" />
        </svg>
      );

    default:
      if (shortLabel) {
        return (
          <span className="inline-flex h-[18px] w-[18px] items-center justify-center text-[11px] font-bold">
            {shortLabel.slice(0, 1).toUpperCase()}
          </span>
        );
      }
      return <Globe className={className} aria-hidden="true" />;
  }
}
