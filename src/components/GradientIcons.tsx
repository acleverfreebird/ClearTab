import { useId } from 'react';

export type GradientIconKey =
  | 'translate'
  | 'ai'
  | 'image'
  | 'note'
  | 'cloud'
  | 'mail'
  | 'music'
  | 'video'
  | 'wallpaper'
  | 'sun'
  | 'appgrid'
  | 'code'
  | 'terminal'
  | 'book'
  | 'design'
  | 'qa'
  | 'podcast'
  | 'globe'
  | 'compass'
  | 'briefcase'
  | 'layers'
  | 'bookmark'
  | 'shuffle';

export interface GradientIconMeta {
  key: GradientIconKey;
  label: string;
  defaultColor: string;
  gradient: readonly [string, string];
  /** Whether to show in the user-selectable BookmarkModal icon picker */
  selectable?: boolean;
}

export const GRADIENT_ICON_LIST: GradientIconMeta[] = [
  { key: 'translate', label: '翻译', defaultColor: '#2596d4', gradient: ['#3cc4f4', '#2494d4'], selectable: true },
  { key: 'ai', label: 'AI 工具', defaultColor: '#65a30d', gradient: ['#a3e635', '#5ea500'], selectable: true },
  { key: 'image', label: '图片', defaultColor: '#f05a5b', gradient: ['#ff9c84', '#f05a5b'], selectable: true },
  { key: 'note', label: '便笺', defaultColor: '#e5930b', gradient: ['#ffd859', '#e5930b'], selectable: true },
  { key: 'cloud', label: '云盘', defaultColor: '#2370df', gradient: ['#66b0ff', '#2370df'], selectable: true },
  { key: 'mail', label: '邮箱', defaultColor: '#e06a38', gradient: ['#ff9b6a', '#e06a38'], selectable: true },
  { key: 'music', label: '音乐', defaultColor: '#f04d5a', gradient: ['#ff858d', '#f04d5a'], selectable: true },
  { key: 'video', label: '视频', defaultColor: '#ec488a', gradient: ['#ff84b7', '#ec488a'], selectable: true },
  { key: 'wallpaper', label: '壁纸', defaultColor: '#7682f6', gradient: ['#5ea8fc', '#8a75f5'], selectable: true },
  { key: 'sun', label: '主题', defaultColor: '#e5930b', gradient: ['#fbbf24', '#d97706'], selectable: true },
  { key: 'code', label: '开发', defaultColor: '#334155', gradient: ['#64748b', '#1e293b'], selectable: true },
  { key: 'terminal', label: '终端', defaultColor: '#059669', gradient: ['#34d399', '#059669'], selectable: true },
  { key: 'book', label: '阅读', defaultColor: '#0284c7', gradient: ['#38bdf8', '#0369a1'], selectable: true },
  { key: 'design', label: '设计', defaultColor: '#7c3aed', gradient: ['#c084fc', '#7c3aed'], selectable: true },
  { key: 'qa', label: '问答', defaultColor: '#0ea5e9', gradient: ['#38bdf8', '#0284c7'], selectable: true },
  { key: 'podcast', label: '播客', defaultColor: '#4f46e5', gradient: ['#38bdf8', '#4f46e5'], selectable: true },
  { key: 'globe', label: '网页', defaultColor: '#0ea5e9', gradient: ['#2dd4bf', '#0284c7'], selectable: true },
  { key: 'compass', label: '探索', defaultColor: '#dc2626', gradient: ['#fb7185', '#dc2626'], selectable: true },
  { key: 'briefcase', label: '办公', defaultColor: '#4f46e5', gradient: ['#60a5fa', '#4338ca'], selectable: true },
  { key: 'layers', label: '工具', defaultColor: '#0284c7', gradient: ['#38bdf8', '#2563eb'], selectable: true },
  { key: 'bookmark', label: '收藏', defaultColor: '#ea580c', gradient: ['#fb923c', '#e11d48'], selectable: true },
  { key: 'appgrid', label: '应用网格', defaultColor: '#7682f6', gradient: ['#5ea8fc', '#9078f6'], selectable: false },
  { key: 'shuffle', label: '随机切换', defaultColor: '#0ea5e9', gradient: ['#38bdf8', '#0284c7'], selectable: false },
];

const ICON_META_MAP = new Map<string, GradientIconMeta>(
  GRADIENT_ICON_LIST.map((item) => [item.key, item])
);

/** Map legacy icon keys from earlier versions cleanly to our gradient set */
const LEGACY_KEY_MAP: Record<string, GradientIconKey> = {
  film: 'video',
};

export function normalizeIconKey(key?: string): GradientIconKey {
  if (!key) return 'globe';
  if (ICON_META_MAP.has(key)) return key as GradientIconKey;
  if (LEGACY_KEY_MAP[key]) return LEGACY_KEY_MAP[key];
  return 'globe';
}

export function getGradientIconMeta(key?: string): GradientIconMeta {
  const normalized = normalizeIconKey(key);
  return ICON_META_MAP.get(normalized) ?? GRADIENT_ICON_LIST[0];
}

function clampByte(n: number): number {
  return Math.max(0, Math.min(255, Math.round(n)));
}

function hexToRgb(hex: string): [number, number, number] | null {
  const cleaned = hex.trim().replace(/^#/, '');
  if (!/^[0-9a-fA-F]{6}$/.test(cleaned)) return null;
  return [
    parseInt(cleaned.slice(0, 2), 16),
    parseInt(cleaned.slice(2, 4), 16),
    parseInt(cleaned.slice(4, 6), 16),
  ];
}

function rgbToHex(r: number, g: number, b: number): string {
  return `#${clampByte(r).toString(16).padStart(2, '0')}${clampByte(g).toString(16).padStart(2, '0')}${clampByte(b).toString(16).padStart(2, '0')}`;
}

/**
 * Generates a luminous top-left to bottom-right 2-stop gradient from any hex color,
 * preserving the crisp, soft-lit LimeStart icon aesthetic for custom tints and monograms.
 */
export function buildGradientFromHex(hex: string): [string, string] {
  const rgb = hexToRgb(hex);
  if (!rgb) return ['#38bdf8', '#0284c7'];
  const [r, g, b] = rgb;
  // Blend ~28% toward white for top-left highlight, deepen ~10% for bottom-right depth
  const light = rgbToHex(r + (255 - r) * 0.28, g + (255 - g) * 0.28, b + (255 - b) * 0.28);
  const deep = rgbToHex(r * 0.9, g * 0.9, b * 0.92);
  return [light, deep];
}

interface SmartSiteRule {
  match: (host: string, titleLower: string) => boolean;
  iconKey: GradientIconKey;
  gradient: readonly [string, string];
}

const SMART_SITE_RULES: SmartSiteRule[] = [
  // Translation
  {
    match: (h, t) =>
      h.includes('deepl.') ||
      h.includes('translate.') ||
      h.includes('fanyi.') ||
      t.includes('翻译'),
    iconKey: 'translate',
    gradient: ['#38bdf8', '#0284c7'],
  },
  // AI assistants & tools
  {
    match: (h, t) =>
      h.includes('openai.com') ||
      h.includes('chatgpt.com') ||
      h.includes('claude.ai') ||
      h.includes('gemini.google') ||
      h.includes('deepseek.com') ||
      h.includes('perplexity.ai') ||
      h.includes('moonshot.cn') ||
      h.includes('doubao.com') ||
      t.includes('ai ') ||
      t.startsWith('ai'),
    iconKey: 'ai',
    gradient: ['#a3e635', '#5ea500'],
  },
  // Video platforms
  {
    match: (h) => h.includes('bilibili.com'),
    iconKey: 'video',
    gradient: ['#f97bb3', '#e03e84'],
  },
  {
    match: (h) => h.includes('youtube.com') || h === 'youtu.be',
    iconKey: 'video',
    gradient: ['#ff7676', '#dc2626'],
  },
  {
    match: (h) => h.includes('netflix.com') || h.includes('iqiyi.com') || h.includes('v.qq.com'),
    iconKey: 'video',
    gradient: ['#f43f5e', '#b91c1c'],
  },
  // Music & Podcasts
  {
    match: (h) => h.includes('music.163.com'),
    iconKey: 'music',
    gradient: ['#fb7185', '#e11d48'],
  },
  {
    match: (h) => h.includes('spotify.com'),
    iconKey: 'music',
    gradient: ['#4ade80', '#16a34a'],
  },
  {
    match: (h) => h.includes('y.qq.com') || h.includes('music.apple.com'),
    iconKey: 'music',
    gradient: ['#fb7185', '#e11d48'],
  },
  {
    match: (h) => h.includes('xiaoyuzhoufm.com') || h.includes('podcasts.'),
    iconKey: 'podcast',
    gradient: ['#38bdf8', '#4f46e5'],
  },
  // Mail
  {
    match: (h, t) =>
      h.startsWith('mail.') ||
      h.includes('gmail.') ||
      h.includes('outlook.') ||
      t.includes('邮箱'),
    iconKey: 'mail',
    gradient: ['#fda05a', '#df5a21'],
  },
  // Cloud drives & file transfer
  {
    match: (h, t) =>
      h.includes('drive.google') ||
      h.includes('pan.baidu') ||
      h.includes('alipan.com') ||
      h.includes('aliyundrive.com') ||
      h.includes('icloud.com') ||
      h.includes('dropbox.com') ||
      t.includes('网盘') ||
      t.includes('快传'),
    iconKey: 'cloud',
    gradient: ['#60a5fa', '#2563eb'],
  },
  // Notes & Docs
  {
    match: (h) => h.includes('notion.so') || h.includes('notion.site'),
    iconKey: 'note',
    gradient: ['#fcd34d', '#ea8c00'],
  },
  {
    match: (h) => h.includes('yuque.com'),
    iconKey: 'note',
    gradient: ['#4ade80', '#16a34a'],
  },
  {
    match: (h) => h.includes('feishu.cn') || h.includes('larksuite.com'),
    iconKey: 'briefcase',
    gradient: ['#38bdf8', '#2563eb'],
  },
  {
    match: (h) => h.includes('linear.app'),
    iconKey: 'briefcase',
    gradient: ['#818cf8', '#4f46e5'],
  },
  // Code & Dev
  {
    match: (h) => h.includes('github.com'),
    iconKey: 'code',
    gradient: ['#64748b', '#1e293b'],
  },
  {
    match: (h) => h.includes('typescriptlang.org'),
    iconKey: 'code',
    gradient: ['#60a5fa', '#2563eb'],
  },
  {
    match: (h) => h.includes('developer.mozilla.org'),
    iconKey: 'book',
    gradient: ['#64748b', '#1e293b'],
  },
  {
    match: (h) => h.includes('tailwindcss.com'),
    iconKey: 'layers',
    gradient: ['#38bdf8', '#0284c7'],
  },
  {
    match: (h) => h.includes('stackoverflow.com'),
    iconKey: 'qa',
    gradient: ['#fb923c', '#ea580c'],
  },
  {
    match: (h) => h.includes('vercel.com'),
    iconKey: 'terminal',
    gradient: ['#475569', '#0f172a'],
  },
  {
    match: (h) => h.includes('caniuse.com'),
    iconKey: 'compass',
    gradient: ['#fbbf24', '#d97706'],
  },
  // Reading, Q&A & Knowledge
  {
    match: (h) => h.includes('zhihu.com'),
    iconKey: 'qa',
    gradient: ['#38bdf8', '#0284c7'],
  },
  {
    match: (h) => h.includes('weread.qq.com'),
    iconKey: 'book',
    gradient: ['#38bdf8', '#0284c7'],
  },
  {
    match: (h) => h.includes('douban.com'),
    iconKey: 'book',
    gradient: ['#4ade80', '#16a34a'],
  },
  {
    match: (h) => h.includes('sspai.com'),
    iconKey: 'compass',
    gradient: ['#fb7185', '#dc2626'],
  },
  {
    match: (h) => h.includes('wikipedia.org'),
    iconKey: 'globe',
    gradient: ['#94a3b8', '#475569'],
  },
  // Design & Images
  {
    match: (h) => h.includes('figma.com'),
    iconKey: 'design',
    gradient: ['#c084fc', '#7c3aed'],
  },
  {
    match: (h) => h.includes('excalidraw.com'),
    iconKey: 'design',
    gradient: ['#8894fb', '#5b5ee1'],
  },
  {
    match: (h) => h.includes('dribbble.com'),
    iconKey: 'design',
    gradient: ['#f472b6', '#db2777'],
  },
  {
    match: (h) => h.includes('behance.net'),
    iconKey: 'image',
    gradient: ['#60a5fa', '#1d4ed8'],
  },
  {
    match: (h) => h.includes('lucide.dev'),
    iconKey: 'layers',
    gradient: ['#fb923c', '#e11d48'],
  },
  {
    match: (h) => h.includes('awwwards.com'),
    iconKey: 'compass',
    gradient: ['#64748b', '#1e293b'],
  },
  {
    match: (h, t) =>
      h.includes('unsplash.com') ||
      h.includes('pinterest.com') ||
      h.includes('huaban.com') ||
      h.includes('pixiv.net') ||
      t.includes('图片') ||
      t.includes('壁纸'),
    iconKey: 'image',
    gradient: ['#ff9482', '#ea5252'],
  },
];

export interface SmartSiteIconMatch {
  iconKey: GradientIconKey;
  gradient: readonly [string, string];
}

export function resolveSmartSiteIcon(rawUrl: string, title = ''): SmartSiteIconMatch | null {
  let host = '';
  try {
    const parsed = new URL(rawUrl.startsWith('http') ? rawUrl : `https://${rawUrl}`);
    host = parsed.hostname.toLowerCase();
  } catch {
    host = rawUrl.toLowerCase();
  }
  const titleLower = title.trim().toLowerCase();

  for (const rule of SMART_SITE_RULES) {
    if (rule.match(host, titleLower)) {
      return { iconKey: rule.iconKey, gradient: rule.gradient };
    }
  }
  return null;
}

interface GradientIconSvgProps {
  iconKey: GradientIconKey;
  gradient?: readonly [string, string];
  className?: string;
}

/**
 * LimeStart-inspired luminous 2-stop gradient vector icon set.
 * Uses React useId() per instance so linearGradient IDs never collide across tiles or dock.
 */
export function GradientIconSvg({
  iconKey,
  gradient,
  className = 'h-7 w-7',
}: GradientIconSvgProps) {
  const uid = useId().replace(/:/g, '');
  const gradId = `ct-ico-${uid}`;
  const softId = `ct-soft-${uid}`;
  const [from, to] = gradient ?? getGradientIconMeta(iconKey).gradient;

  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <defs>
        <linearGradient id={gradId} x1="4" y1="3" x2="28" y2="29" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={from} />
          <stop offset="100%" stopColor={to} />
        </linearGradient>
        <linearGradient id={softId} x1="4" y1="3" x2="28" y2="29" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={from} stopOpacity="0.45" />
          <stop offset="100%" stopColor={to} stopOpacity="0.7" />
        </linearGradient>
      </defs>

      {iconKey === 'translate' && (
        <g stroke={`url(#${gradId})`} strokeWidth="2.35" strokeLinecap="round" strokeLinejoin="round">
          {/* Crisp "文" */}
          <path d="M11 5.5v2.8" />
          <path d="M5.2 8.8h11.6" />
          <path d="M14.2 8.8c-.7 4.4-3.3 8.1-8 10.6" />
          <path d="M8.1 11.4c1.6 3 4.3 5.5 7.4 7.1" />
          {/* Crisp "A" */}
          <path d="M17.2 26.2l4.7-11.4 4.7 11.4" />
          <path d="M18.9 22.6h6" />
        </g>
      )}

      {iconKey === 'ai' && (
        <g stroke={`url(#${gradId})`} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M16 5.2c3.2 0 5.5 2.4 5.5 5.3 0 1.4-.6 2.8-1.6 3.7l-4.9 3.6" />
          <path d="M25.4 10.6c1.6 2.8.7 6-1.8 7.5-1.2.7-2.7.9-4 .5l-5.6-2.4" />
          <path d="M25.4 21.4c-1.6 2.8-4.8 3.6-7.3 2.2-1.2-.7-2.1-1.9-2.4-3.2l-.7-6.1" />
          <path d="M16 26.8c-3.2 0-5.5-2.4-5.5-5.3 0-1.4.6-2.8 1.6-3.7l4.9-3.6" />
          <path d="M6.6 21.4c-1.6-2.8-.7-6 1.8-7.5 1.2-.7 2.7-.9 4-.5l5.6 2.4" />
          <path d="M6.6 10.6c1.6-2.8 4.8-3.6 7.3-2.2 1.2.7 2.1 1.9 2.4 3.2l.7 6.1" />
        </g>
      )}

      {iconKey === 'image' && (
        <>
          <rect x="4.5" y="5" width="23" height="22" rx="4.5" fill={`url(#${gradId})`} />
          <path
            d="M8.4 23.6l4.4-5.4a.85.85 0 0 1 1.32 0l1.95 2.45 2.75-3.65a.85.85 0 0 1 1.36.02l4.42 6.58H8.4z"
            fill="#ffffff"
            fillOpacity="0.93"
          />
        </>
      )}

      {iconKey === 'note' && (
        <>
          <path
            d="M7.5 4.8h11.1l6.4 6.4v12.8c0 1.8-1.45 3.2-3.25 3.2H7.5c-1.8 0-3.25-1.4-3.25-3.2V8c0-1.8 1.45-3.2 3.25-3.2z"
            fill={`url(#${gradId})`}
          />
          <path
            d="M18.6 4.8v4.8c0 .88.72 1.6 1.6 1.6H25l-6.4-6.4z"
            fill="#ffffff"
            fillOpacity="0.88"
          />
        </>
      )}

      {iconKey === 'cloud' && (
        <path
          d="M10.4 24.5h12.3a5.3 5.3 0 0 0 .9-10.52A7.5 7.5 0 0 0 9.15 11.7a5.65 5.65 0 0 0 1.25 12.8z"
          fill={`url(#${gradId})`}
        />
      )}

      {iconKey === 'mail' && (
        <>
          <rect x="4" y="6.8" width="24" height="18.4" rx="4.2" fill={`url(#${gradId})`} />
          <path
            d="M6.8 10.2l7.95 5.75a2.1 2.1 0 0 0 2.5 0l7.95-5.75"
            stroke="#ffffff"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeOpacity="0.92"
          />
        </>
      )}

      {iconKey === 'music' && (
        <>
          <rect x="4.5" y="4.5" width="23" height="23" rx="4.8" fill={`url(#${gradId})`} />
          <path
            d="M15.2 20.8a2.55 2.55 0 1 1-2.55-2.55c.43 0 .84.11 1.2.3V11.2c0-.58.42-1.08.99-1.18l5.15-.9c.66-.11 1.26.39 1.26 1.06v2.22c0 .54-.38 1-.91 1.11l-3.79.77v6.52h-1.35z"
            fill="#ffffff"
            fillOpacity="0.95"
          />
        </>
      )}

      {iconKey === 'video' && (
        <>
          <path
            d="M16 6.8c6.2 0 10.2.38 11.45 1.85 1.18 1.38 1.35 3.65 1.35 7.35s-.17 5.97-1.35 7.35C26.2 24.82 22.2 25.2 16 25.2s-10.2-.38-11.45-1.85C3.37 21.97 3.2 19.7 3.2 16s.17-5.97 1.35-7.35C5.8 7.18 9.8 6.8 16 6.8z"
            fill={`url(#${gradId})`}
          />
          <path
            d="M13.8 12.1c0-.95 1.04-1.53 1.85-1.04l5.95 3.65c.78.47.78 1.61 0 2.08l-5.95 3.65c-.81.49-1.85-.09-1.85-1.04V12.1z"
            fill="#ffffff"
            fillOpacity="0.95"
          />
        </>
      )}

      {iconKey === 'wallpaper' && (
        <>
          <path
            d="M4 9.2A3.2 3.2 0 0 1 7.2 6h4.9c.95 0 1.84.42 2.45 1.15l1.2 1.45H24.8A3.2 3.2 0 0 1 28 11.8v11a3.2 3.2 0 0 1-3.2 3.2H7.2A3.2 3.2 0 0 1 4 22.8V9.2z"
            fill={`url(#${gradId})`}
          />
          <path
            d="M8.5 22.6l4.6-5.2a.85.85 0 0 1 1.3 0l2.1 2.4 2.15-2.6a.85.85 0 0 1 1.33.03l3.62 5.37H8.5z"
            fill="#ffffff"
            fillOpacity="0.93"
          />
        </>
      )}

      {iconKey === 'sun' && (
        <g fill={`url(#${gradId})`}>
          <circle cx="16" cy="16" r="5.6" />
          <rect x="14.8" y="3.8" width="2.4" height="4.2" rx="1.2" />
          <rect x="14.8" y="24" width="2.4" height="4.2" rx="1.2" />
          <rect x="3.8" y="14.8" width="4.2" height="2.4" rx="1.2" />
          <rect x="24" y="14.8" width="4.2" height="2.4" rx="1.2" />
          <rect x="6.9" y="6.9" width="2.4" height="4.2" rx="1.2" transform="rotate(-45 8.1 9)" />
          <rect x="22.7" y="20.9" width="2.4" height="4.2" rx="1.2" transform="rotate(-45 23.9 23)" />
          <rect x="22.7" y="6.9" width="2.4" height="4.2" rx="1.2" transform="rotate(45 23.9 9)" />
          <rect x="6.9" y="20.9" width="2.4" height="4.2" rx="1.2" transform="rotate(45 8.1 23)" />
        </g>
      )}

      {iconKey === 'appgrid' && (
        <g fill={`url(#${gradId})`}>
          <rect x="5" y="5" width="5.8" height="5.8" rx="1.8" />
          <rect x="13.1" y="5" width="5.8" height="5.8" rx="1.8" />
          <rect x="21.2" y="5" width="5.8" height="5.8" rx="1.8" />
          <rect x="5" y="13.1" width="5.8" height="5.8" rx="1.8" />
          <rect x="13.1" y="13.1" width="5.8" height="5.8" rx="1.8" />
          <rect x="21.2" y="13.1" width="5.8" height="5.8" rx="1.8" />
          <rect x="5" y="21.2" width="5.8" height="5.8" rx="1.8" />
          <rect x="13.1" y="21.2" width="5.8" height="5.8" rx="1.8" />
          <rect x="21.2" y="21.2" width="5.8" height="5.8" rx="1.8" />
        </g>
      )}

      {iconKey === 'code' && (
        <>
          <rect x="4" y="5.5" width="24" height="21" rx="5.5" fill={`url(#${gradId})`} />
          <path
            d="M12.2 12.2L8.4 16l3.8 3.8M19.8 12.2L23.6 16l-3.8 3.8M17.3 11.2l-2.6 9.6"
            stroke="#ffffff"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeOpacity="0.94"
          />
        </>
      )}

      {iconKey === 'terminal' && (
        <>
          <rect x="4" y="5.5" width="24" height="21" rx="5.5" fill={`url(#${gradId})`} />
          <path
            d="M9.5 12.4l4.1 3.6-4.1 3.6M16.2 19.6h6.2"
            stroke="#ffffff"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeOpacity="0.94"
          />
        </>
      )}

      {iconKey === 'book' && (
        <>
          <path
            d="M4.5 8.5A2.5 2.5 0 0 1 7 6h6.2A2.8 2.8 0 0 1 16 8.8v16.4c-.9-.9-2.1-1.4-3.4-1.4H7a2.5 2.5 0 0 1-2.5-2.5V8.5z"
            fill={`url(#${gradId})`}
          />
          <path
            d="M27.5 8.5A2.5 2.5 0 0 0 25 6h-6.2A2.8 2.8 0 0 0 16 8.8v16.4c.9-.9 2.1-1.4 3.4-1.4H25a2.5 2.5 0 0 0 2.5-2.5V8.5z"
            fill={`url(#${softId})`}
          />
          <path
            d="M8.5 11.2h4.2M8.5 15h3.5"
            stroke="#ffffff"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeOpacity="0.88"
          />
        </>
      )}

      {iconKey === 'design' && (
        <>
          <path
            d="M16 4.2l8.6 10.6c.6.74.66 1.78.15 2.58L20.5 24h-9l-4.25-6.54a2.2 2.2 0 0 1 .15-2.58L16 4.2z"
            fill={`url(#${gradId})`}
          />
          <rect x="10.2" y="25.2" width="11.6" height="2.8" rx="1.4" fill={`url(#${softId})`} />
          <circle cx="16" cy="15.2" r="2.2" fill="#ffffff" fillOpacity="0.94" />
          <path d="M16 4.8v8.4" stroke="#ffffff" strokeWidth="1.8" strokeOpacity="0.85" />
        </>
      )}

      {iconKey === 'qa' && (
        <>
          <path
            d="M5 10.2A5.2 5.2 0 0 1 10.2 5h11.6A5.2 5.2 0 0 1 27 10.2v8.2a5.2 5.2 0 0 1-5.2 5.2h-6.6l-4.9 3.6c-.7.52-1.7.02-1.7-.86V23.4A5.2 5.2 0 0 1 5 18.4v-8.2z"
            fill={`url(#${gradId})`}
          />
          <circle cx="11.6" cy="14.3" r="1.65" fill="#ffffff" fillOpacity="0.94" />
          <circle cx="16" cy="14.3" r="1.65" fill="#ffffff" fillOpacity="0.94" />
          <circle cx="20.4" cy="14.3" r="1.65" fill="#ffffff" fillOpacity="0.94" />
        </>
      )}

      {iconKey === 'podcast' && (
        <>
          <circle cx="16" cy="16" r="11.5" fill={`url(#${gradId})`} />
          <circle cx="16" cy="16" r="2.4" fill="#ffffff" fillOpacity="0.95" />
          <path
            d="M11.6 11.6a6.2 6.2 0 0 0 0 8.8M20.4 11.6a6.2 6.2 0 0 1 0 8.8"
            stroke="#ffffff"
            strokeWidth="2"
            strokeLinecap="round"
            strokeOpacity="0.92"
          />
          <path
            d="M8.9 9a10 10 0 0 0 0 14M23.1 9a10 10 0 0 1 0 14"
            stroke="#ffffff"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeOpacity="0.58"
          />
        </>
      )}

      {iconKey === 'globe' && (
        <>
          <circle cx="16" cy="16" r="11.2" fill={`url(#${gradId})`} />
          <ellipse
            cx="16"
            cy="16"
            rx="4.8"
            ry="10.4"
            stroke="#ffffff"
            strokeWidth="1.75"
            strokeOpacity="0.88"
          />
          <path
            d="M5.6 16h20.8M7.5 11h17M7.5 21h17"
            stroke="#ffffff"
            strokeWidth="1.6"
            strokeOpacity="0.82"
          />
        </>
      )}

      {iconKey === 'compass' && (
        <>
          <circle cx="16" cy="16" r="11.4" fill={`url(#${gradId})`} />
          <path
            d="M21 11l-2.9 7.1L11 21l2.9-7.1L21 11z"
            fill="#ffffff"
            fillOpacity="0.94"
          />
          <circle cx="16" cy="16" r="1.45" fill={`url(#${gradId})`} />
        </>
      )}

      {iconKey === 'briefcase' && (
        <>
          <path
            d="M12.2 8.2V6.8c0-1.1.9-2 2-2h3.6c1.1 0 2 .9 2 2v1.4"
            stroke={`url(#${gradId})`}
            strokeWidth="2.3"
            strokeLinecap="round"
          />
          <rect x="4" y="8.4" width="24" height="17.8" rx="4.5" fill={`url(#${gradId})`} />
          <path
            d="M4.5 15.2c4.4 1.6 8.3 2.1 11.5 2.1s7.1-.5 11.5-2.1"
            stroke="#ffffff"
            strokeWidth="1.8"
            strokeOpacity="0.82"
          />
          <rect x="14.2" y="15.2" width="3.6" height="3.2" rx="1" fill="#ffffff" fillOpacity="0.95" />
        </>
      )}

      {iconKey === 'layers' && (
        <>
          <path
            d="M16 5.2l11 5.6-11 5.6-11-5.6 11-5.6z"
            fill={`url(#${gradId})`}
          />
          <path
            d="M6.4 16.4L16 21.3l9.6-4.9"
            stroke={`url(#${gradId})`}
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeOpacity="0.82"
          />
          <path
            d="M6.4 21.2L16 26.1l9.6-4.9"
            stroke={`url(#${gradId})`}
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeOpacity="0.52"
          />
        </>
      )}

      {iconKey === 'bookmark' && (
        <>
          <path
            d="M8 6.8A2.8 2.8 0 0 1 10.8 4h10.4A2.8 2.8 0 0 1 24 6.8v19.8c0 1.05-1.18 1.67-2.04 1.06L16 23.45l-5.96 4.21C9.18 28.27 8 27.65 8 26.6V6.8z"
            fill={`url(#${gradId})`}
          />
          <circle cx="16" cy="12.2" r="2.3" fill="#ffffff" fillOpacity="0.9" />
        </>
      )}

      {iconKey === 'shuffle' && (
        <g stroke={`url(#${gradId})`} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M5.5 10.2h4.2c2.2 0 3.7 1.3 5.5 4.2l1.6 2.6c1.8 2.9 3.3 4.2 5.5 4.2h4.2" />
          <path d="M23.2 18.2l3.3 3-3.3 3" />
          <path d="M5.5 21.2h4.2c1.8 0 3.2-.9 4.5-2.6" />
          <path d="M17.8 12.8c1.3-1.7 2.7-2.6 4.5-2.6h4.2" />
          <path d="M23.2 7.2l3.3 3-3.3 3" />
        </g>
      )}
    </svg>
  );
}
