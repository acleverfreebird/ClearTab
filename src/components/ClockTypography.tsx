import { ClockFontFamily, ClockFontWeight } from '../types/startpage';

export interface ClockFontOption {
  id: ClockFontFamily;
  label: string;
  subtitle: string;
}

export const CLOCK_FONT_OPTIONS: ClockFontOption[] = [
  { id: 'default', label: '极简现代', subtitle: '几何无衬线' },
  { id: 'minecraft', label: 'MC 像素', subtitle: '经典方块风' },
  { id: 'rounded', label: '圆润清新', subtitle: '柔和圆体' },
  { id: 'serif', label: '优雅衬线', subtitle: '报刊表盘风' },
  { id: 'mono', label: '极客等宽', subtitle: '代码数字感' },
  { id: 'cyber', label: '科技数显', subtitle: '未来仪表风' },
  { id: 'poster', label: '醒目凝缩', subtitle: '海报大字风' },
];

export const CLOCK_WEIGHT_OPTIONS: { id: ClockFontWeight; label: string }[] = [
  { id: 'light', label: '纤细' },
  { id: 'normal', label: '标准' },
  { id: 'medium', label: '适中' },
  { id: 'bold', label: '加粗' },
];

/**
 * Authentic Minecraft (Mojangles) 5x7 pixel-grid bitmap glyphs for digits & clock symbols.
 * Works 100% offline inside both web and local MV3 browser extensions without external fonts.
 */
const MC_GLYPHS: Record<string, string[]> = {
  '0': [
    '01110',
    '10001',
    '10011',
    '10101',
    '11001',
    '10001',
    '01110',
  ],
  '1': [
    '00100',
    '01100',
    '00100',
    '00100',
    '00100',
    '00100',
    '01110',
  ],
  '2': [
    '01110',
    '10001',
    '00001',
    '00110',
    '01000',
    '10000',
    '11111',
  ],
  '3': [
    '01110',
    '10001',
    '00001',
    '00110',
    '00001',
    '10001',
    '01110',
  ],
  '4': [
    '00010',
    '00110',
    '01010',
    '10010',
    '11111',
    '00010',
    '00010',
  ],
  '5': [
    '11111',
    '10000',
    '11110',
    '00001',
    '00001',
    '10001',
    '01110',
  ],
  '6': [
    '00110',
    '01000',
    '10000',
    '11110',
    '10001',
    '10001',
    '01110',
  ],
  '7': [
    '11111',
    '00001',
    '00010',
    '00100',
    '01000',
    '01000',
    '01000',
  ],
  '8': [
    '01110',
    '10001',
    '10001',
    '01110',
    '10001',
    '10001',
    '01110',
  ],
  '9': [
    '01110',
    '10001',
    '10001',
    '01111',
    '00001',
    '00010',
    '01100',
  ],
  ':': [
    '0',
    '0',
    '1',
    '0',
    '0',
    '1',
    '0',
  ],
  A: [
    '01110',
    '10001',
    '10001',
    '11111',
    '10001',
    '10001',
    '10001',
  ],
  P: [
    '11110',
    '10001',
    '10001',
    '11110',
    '10000',
    '10000',
    '10000',
  ],
  M: [
    '10001',
    '11011',
    '10101',
    '10001',
    '10001',
    '10001',
    '10001',
  ],
  ' ': [
    '00',
    '00',
    '00',
    '00',
    '00',
    '00',
    '00',
  ],
};

function MinecraftPixelClock({
  text,
  period,
  weight,
  compact,
  tone = 'light',
}: {
  text: string;
  period?: string;
  weight: ClockFontWeight;
  compact?: boolean;
  tone?: 'light' | 'auto';
}) {
  // Authentic Minecraft §l bold duplicates every pixel +1 unit horizontally.
  // Medium adds a subtle 0.45px horizontal thickening; light uses slim 0.88px blocks.
  const isBold = weight === 'bold';
  const isMedium = weight === 'medium';
  const isLight = weight === 'light';
  const extraBoldShift = isBold ? 1 : isMedium ? 0.45 : 0;
  const pixelWidth = isLight ? 0.86 : 1.02;
  const pixelHeight = isLight ? 0.88 : 1.02;
  const charGap = isBold ? 2 : 1.4;

  const rects: { x: number; y: number; w: number; h: number }[] = [];
  let cursorX = 0;

  for (const ch of text) {
    const grid = MC_GLYPHS[ch];
    if (!grid) continue;
    const cols = grid[0].length;
    for (let row = 0; row < grid.length; row++) {
      for (let col = 0; col < cols; col++) {
        if (grid[row][col] === '1') {
          const baseX = cursorX + col;
          const baseY = row;
          rects.push({ x: baseX, y: baseY, w: pixelWidth, h: pixelHeight });
          if (extraBoldShift > 0) {
            rects.push({
              x: baseX + extraBoldShift,
              y: baseY,
              w: pixelWidth,
              h: pixelHeight,
            });
          }
        }
      }
    }
    cursorX += cols + extraBoldShift + charGap;
  }

  const totalWidth = Math.max(1, cursorX - charGap + 1.2);
  const totalHeight = 8.2; // 7 rows + 1 unit pixel shadow

  const fillColor = tone === 'light' ? '#ffffff' : 'currentColor';
  const shadowColor =
    tone === 'light' ? 'rgba(15, 23, 42, 0.56)' : 'rgba(15, 23, 42, 0.22)';

  return (
    <span className="inline-flex items-baseline justify-center">
      <svg
        viewBox={`0 0 ${totalWidth} ${totalHeight}`}
        aria-label={period ? `${text} ${period}` : text}
        role="img"
        shapeRendering="crispEdges"
        className={
          compact
            ? 'h-[26px] w-auto overflow-visible'
            : 'h-[44px] sm:h-[54px] w-auto overflow-visible drop-shadow-[0_4px_16px_rgba(2,6,23,0.3)]'
        }
      >
        {/* Classic Minecraft 1px bottom-right hard shadow */}
        <g transform="translate(0.75, 0.75)" fill={shadowColor}>
          {rects.map((r, i) => (
            <rect key={`s-${i}`} x={r.x} y={r.y} width={r.w} height={r.h} />
          ))}
        </g>
        {/* Crisp foreground pixel blocks */}
        <g fill={fillColor}>
          {rects.map((r, i) => (
            <rect key={`f-${i}`} x={r.x} y={r.y} width={r.w} height={r.h} />
          ))}
        </g>
      </svg>

      {period && (
        <span
          className={`clock-font-minecraft ml-2 uppercase tracking-wider ${
            compact ? 'text-[10px]' : 'text-sm sm:text-base'
          } ${isBold ? 'font-bold' : 'font-normal'} ${
            tone === 'light' ? 'text-white/85 drop-shadow-[2px_2px_0_rgba(15,23,42,0.55)]' : 'opacity-75'
          }`}
        >
          {period}
        </span>
      )}
    </span>
  );
}

const FONT_CLASS_MAP: Record<ClockFontFamily, string> = {
  default: 'clock-font-default tracking-[0.02em]',
  minecraft: 'clock-font-minecraft tracking-[0.04em]',
  rounded: 'clock-font-rounded tracking-[0.03em]',
  serif: 'clock-font-serif tracking-[0.02em]',
  mono: 'clock-font-mono tracking-[-0.02em]',
  cyber: 'clock-font-cyber tracking-[0.06em]',
  poster: 'clock-font-poster tracking-[0.06em]',
};

const WEIGHT_CLASS_MAP: Record<ClockFontWeight, string> = {
  light: 'font-light',
  normal: 'font-normal',
  medium: 'font-medium',
  bold: 'font-bold',
};

function getHeroSizeClass(fontFamily: ClockFontFamily, compact: boolean): string {
  if (compact) {
    if (fontFamily === 'poster') return 'text-[30px]';
    if (fontFamily === 'cyber') return 'text-[22px]';
    if (fontFamily === 'mono') return 'text-[23px]';
    return 'text-[26px]';
  }
  if (fontFamily === 'poster') return 'text-[66px] sm:text-[78px]';
  if (fontFamily === 'cyber') return 'text-[46px] sm:text-[56px]';
  if (fontFamily === 'mono') return 'text-[48px] sm:text-[58px]';
  return 'text-[54px] sm:text-[64px]';
}

interface ClockTimeDisplayProps {
  hours: string;
  minutes: string;
  seconds?: string;
  period?: string;
  fontFamily: ClockFontFamily;
  fontWeight: ClockFontWeight;
  compact?: boolean;
  tone?: 'light' | 'auto';
}

export function ClockTimeDisplay({
  hours,
  minutes,
  seconds,
  period,
  fontFamily,
  fontWeight,
  compact = false,
  tone = 'light',
}: ClockTimeDisplayProps) {
  const fullText = seconds ? `${hours}:${minutes}:${seconds}` : `${hours}:${minutes}`;

  if (fontFamily === 'minecraft') {
    return (
      <MinecraftPixelClock
        text={fullText}
        period={period}
        weight={fontWeight}
        compact={compact}
        tone={tone}
      />
    );
  }

  // Bebas Neue is naturally display-bold; apply subtle stroke/scale hint when bold is selected
  const extraPosterWeight =
    fontFamily === 'poster' && fontWeight === 'bold'
      ? '[text-shadow:0_0_1px_currentColor,0_2px_18px_rgba(2,6,23,0.32)]'
      : '';

  const colorAndShadow =
    tone === 'light'
      ? 'text-white drop-shadow-[0_2px_18px_rgba(2,6,23,0.28)]'
      : 'text-current';

  return (
    <div
      className={`leading-none tabular-nums ${FONT_CLASS_MAP[fontFamily]} ${
        WEIGHT_CLASS_MAP[fontWeight]
      } ${getHeroSizeClass(fontFamily, compact)} ${colorAndShadow} ${extraPosterWeight}`}
    >
      <span>{hours}</span>
      <span className="mx-0.5 opacity-90">:</span>
      <span>{minutes}</span>
      {seconds && (
        <>
          <span className="mx-0.5 opacity-70">:</span>
          <span className="opacity-90">{seconds}</span>
        </>
      )}
      {period && (
        <span
          className={`ml-2 align-baseline font-normal tracking-wide ${
            compact ? 'text-xs opacity-75' : 'text-lg sm:text-xl text-white/80'
          }`}
        >
          {period}
        </span>
      )}
    </div>
  );
}
