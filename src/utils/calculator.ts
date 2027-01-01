/**
 * Safe recursive-descent arithmetic expression evaluator for the omni-search bar.
 * Supports +, -, *, /, %, ^, parentheses, unary signs, and × / ÷ symbols.
 * Never uses eval() or Function().
 */

interface Token {
  type: 'number' | 'op' | 'lparen' | 'rparen';
  value: string;
}

function tokenize(input: string): Token[] | null {
  const normalized = input
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/（/g, '(')
    .replace(/）/g, ')')
    .replace(/\s+/g, '');

  if (!normalized || normalized.length > 80) return null;
  if (!/^[0-9+\-*/%^().]+$/.test(normalized)) return null;
  // Require at least one operator so plain numbers don't trigger calculator
  if (!/[+\-*/%^]/.test(normalized)) return null;

  const tokens: Token[] = [];
  let i = 0;

  while (i < normalized.length) {
    const ch = normalized[i];
    if (/[0-9.]/.test(ch)) {
      let numStr = '';
      let dotCount = 0;
      while (i < normalized.length && /[0-9.]/.test(normalized[i])) {
        if (normalized[i] === '.') dotCount++;
        if (dotCount > 1) return null;
        numStr += normalized[i];
        i++;
      }
      if (numStr === '.') return null;
      tokens.push({ type: 'number', value: numStr });
    } else if ('+-*/%^'.includes(ch)) {
      tokens.push({ type: 'op', value: ch });
      i++;
    } else if (ch === '(') {
      tokens.push({ type: 'lparen', value: ch });
      i++;
    } else if (ch === ')') {
      tokens.push({ type: 'rparen', value: ch });
      i++;
    } else {
      return null;
    }
  }

  return tokens;
}

export function evaluateMathExpression(input: string): string | null {
  const tokens = tokenize(input.trim());
  if (!tokens || tokens.length < 2) return null;

  let pos = 0;

  const peek = () => tokens[pos];
  const consume = () => tokens[pos++];

  function parseExpression(): number {
    let left = parseTerm();
    while (peek() && peek().type === 'op' && (peek().value === '+' || peek().value === '-')) {
      const op = consume().value;
      const right = parseTerm();
      left = op === '+' ? left + right : left - right;
    }
    return left;
  }

  function parseTerm(): number {
    let left = parsePower();
    while (
      peek() &&
      peek().type === 'op' &&
      (peek().value === '*' || peek().value === '/' || peek().value === '%')
    ) {
      const op = consume().value;
      const right = parsePower();
      if (op === '*') left *= right;
      else if (op === '/') {
        if (right === 0) throw new Error('Division by zero');
        left /= right;
      } else {
        if (right === 0) throw new Error('Modulo by zero');
        left %= right;
      }
    }
    return left;
  }

  function parsePower(): number {
    const base = parseUnary();
    if (peek() && peek().type === 'op' && peek().value === '^') {
      consume();
      const exp = parsePower();
      return Math.pow(base, exp);
    }
    return base;
  }

  function parseUnary(): number {
    if (peek() && peek().type === 'op' && (peek().value === '+' || peek().value === '-')) {
      const op = consume().value;
      const val = parseUnary();
      return op === '-' ? -val : val;
    }
    return parsePrimary();
  }

  function parsePrimary(): number {
    const tok = peek();
    if (!tok) throw new Error('Unexpected end');
    if (tok.type === 'number') {
      consume();
      return Number(tok.value);
    }
    if (tok.type === 'lparen') {
      consume();
      const val = parseExpression();
      if (!peek() || peek().type !== 'rparen') {
        throw new Error('Missing closing parenthesis');
      }
      consume();
      return val;
    }
    throw new Error('Unexpected token');
  }

  try {
    const result = parseExpression();
    if (pos !== tokens.length) return null;
    if (!Number.isFinite(result)) return null;

    // Clean floating point artifacts (e.g. 0.1 + 0.2 -> 0.3)
    const rounded = Number(result.toPrecision(12));
    if (Math.abs(rounded) >= 1e12 || (Math.abs(rounded) > 0 && Math.abs(rounded) < 1e-6)) {
      return rounded.toExponential(4);
    }
    return rounded.toString();
  } catch {
    return null;
  }
}

export function normalizeDirectUrl(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed || /\s/.test(trimmed)) return null;
  if (/^https?:\/\/[a-zA-Z0-9-]+(\.[a-zA-Z0-9-]+)+/.test(trimmed)) {
    return trimmed;
  }
  if (/^[a-zA-Z0-9-]+(\.[a-zA-Z0-9-]+)+(\/.*)?$/.test(trimmed)) {
    // Reject simple decimal numbers like 3.14
    if (/^\d+\.\d+$/.test(trimmed)) return null;
    return `https://${trimmed}`;
  }
  return null;
}

export function getSafeFaviconUrl(rawUrl: string): string | null {
  try {
    const parsed = new URL(rawUrl.startsWith('http') ? rawUrl : `https://${rawUrl}`);
    return `https://www.google.com/s2/favicons?domain=${encodeURIComponent(parsed.hostname)}&sz=64`;
  } catch {
    return null;
  }
}

export function getDisplayHost(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl.startsWith('http') ? rawUrl : `https://${rawUrl}`);
    return parsed.hostname.replace(/^www\./, '');
  } catch {
    return rawUrl;
  }
}

export interface UnitConversionResult {
  resultText: string;
  copyValue: string;
  detail: string;
}

const LENGTH_TO_METERS: Record<string, { factor: number; label: string }> = {
  km: { factor: 1000, label: 'km' },
  m: { factor: 1, label: 'm' },
  cm: { factor: 0.01, label: 'cm' },
  mm: { factor: 0.001, label: 'mm' },
  mi: { factor: 1609.344, label: 'mi' },
  ft: { factor: 0.3048, label: 'ft' },
  in: { factor: 0.0254, label: 'in' },
  yd: { factor: 0.9144, label: 'yd' },
};

const WEIGHT_TO_GRAMS: Record<string, { factor: number; label: string }> = {
  kg: { factor: 1000, label: 'kg' },
  g: { factor: 1, label: 'g' },
  mg: { factor: 0.001, label: 'mg' },
  lb: { factor: 453.59237, label: 'lb' },
  lbs: { factor: 453.59237, label: 'lb' },
  oz: { factor: 28.349523125, label: 'oz' },
};

const DATA_TO_BYTES: Record<string, { factor: number; label: string }> = {
  tb: { factor: 1024 ** 4, label: 'TB' },
  gb: { factor: 1024 ** 3, label: 'GB' },
  mb: { factor: 1024 ** 2, label: 'MB' },
  kb: { factor: 1024, label: 'KB' },
  b: { factor: 1, label: 'B' },
};

function formatCleanNumber(val: number): string {
  if (!Number.isFinite(val)) return '0';
  const rounded = Number(val.toPrecision(7));
  if (Math.abs(rounded) >= 1e9 || (Math.abs(rounded) > 0 && Math.abs(rounded) < 1e-4)) {
    return rounded.toExponential(3);
  }
  return rounded.toString();
}

export function evaluateUnitConversion(input: string): UnitConversionResult | null {
  const trimmed = input.trim().toLowerCase();
  if (!trimmed || trimmed.length > 48) return null;

  // Shorthand single temperature: e.g. "28c", "28°c", "77f", "77℉"
  const quickTemp = trimmed.match(/^(-?\d+(?:\.\d+)?)\s*(°?c|℃|°?f|℉)$/);
  if (quickTemp) {
    const val = Number(quickTemp[1]);
    const isCelsius = quickTemp[2].includes('c') || quickTemp[2] === '℃';
    if (isCelsius) {
      const converted = formatCleanNumber((val * 9) / 5 + 32);
      return {
        resultText: `${converted} °F`,
        copyValue: converted,
        detail: `${val} °C → 华氏度 · 点击或回车复制`,
      };
    } else {
      const converted = formatCleanNumber(((val - 32) * 5) / 9);
      return {
        resultText: `${converted} °C`,
        copyValue: converted,
        detail: `${val} °F → 摄氏度 · 点击或回车复制`,
      };
    }
  }

  // Explicit conversion: e.g. "10 km to mi", "100c in f", "2gb -> mb", "5kg=lb"
  const match = trimmed.match(
    /^(-?\d+(?:\.\d+)?)\s*(°?[a-z℃℉]+)\s*(?:to|in|->|=|转)\s*(°?[a-z℃℉]+)$/
  );
  if (!match) return null;

  const value = Number(match[1]);
  const fromRaw = match[2].replace('°', '').replace('℃', 'c').replace('℉', 'f');
  const toRaw = match[3].replace('°', '').replace('℃', 'c').replace('℉', 'f');

  if (!Number.isFinite(value) || fromRaw === toRaw) return null;

  // Temperature
  if ((fromRaw === 'c' || fromRaw === 'f' || fromRaw === 'k') && (toRaw === 'c' || toRaw === 'f' || toRaw === 'k')) {
    const celsius =
      fromRaw === 'c' ? value : fromRaw === 'f' ? ((value - 32) * 5) / 9 : value - 273.15;
    const target =
      toRaw === 'c' ? celsius : toRaw === 'f' ? (celsius * 9) / 5 + 32 : celsius + 273.15;
    const unitLabel = toRaw === 'k' ? 'K' : `°${toRaw.toUpperCase()}`;
    const fromLabel = fromRaw === 'k' ? 'K' : `°${fromRaw.toUpperCase()}`;
    const formatted = formatCleanNumber(target);
    return {
      resultText: `${formatted} ${unitLabel}`,
      copyValue: formatted,
      detail: `${value} ${fromLabel} 温度换算 · 点击或回车复制`,
    };
  }

  // Length / Weight / Data tables
  const tables = [
    { map: LENGTH_TO_METERS, name: '长度换算' },
    { map: WEIGHT_TO_GRAMS, name: '重量换算' },
    { map: DATA_TO_BYTES, name: '存储换算' },
  ];

  for (const table of tables) {
    const fromUnit = table.map[fromRaw];
    const toUnit = table.map[toRaw];
    if (fromUnit && toUnit) {
      const converted = (value * fromUnit.factor) / toUnit.factor;
      const formatted = formatCleanNumber(converted);
      return {
        resultText: `${formatted} ${toUnit.label}`,
        copyValue: formatted,
        detail: `${value} ${fromUnit.label} ${table.name} · 点击或回车复制`,
      };
    }
  }

  return null;
}

export interface ColorPreviewResult {
  hex: string;
  rgb: string;
  hsl: string;
}

export function parseColorQuery(input: string): ColorPreviewResult | null {
  const trimmed = input.trim();
  const match = trimmed.match(/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/);
  if (!match) return null;

  const raw = match[1];
  const full =
    raw.length === 3
      ? raw
          .split('')
          .map((ch) => ch + ch)
          .join('')
      : raw;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);

  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === rn) h = (gn - bn) / d + (gn < bn ? 6 : 0);
    else if (max === gn) h = (bn - rn) / d + 2;
    else h = (rn - gn) / d + 4;
    h /= 6;
  }

  return {
    hex: `#${full.toUpperCase()}`,
    rgb: `rgb(${r}, ${g}, ${b})`,
    hsl: `hsl(${Math.round(h * 360)}, ${Math.round(s * 100)}%, ${Math.round(l * 100)}%)`,
  };
}

export interface TimestampPreviewResult {
  primary: string;
  secondary: string;
  copyValue: string;
}

export function parseTimestampQuery(input: string): TimestampPreviewResult | null {
  const trimmed = input.trim().toLowerCase();
  if (!trimmed) return null;

  if (trimmed === 'now' || trimmed === 'timestamp' || trimmed === '时间戳') {
    const now = Date.now();
    const sec = Math.floor(now / 1000);
    return {
      primary: String(sec),
      secondary: `当前 Unix 秒级时间戳 · ${new Date(now).toLocaleString('zh-CN', { hour12: false })}`,
      copyValue: String(sec),
    };
  }

  if (/^\d{10}$/.test(trimmed) || /^\d{13}$/.test(trimmed)) {
    const ms = trimmed.length === 10 ? Number(trimmed) * 1000 : Number(trimmed);
    const date = new Date(ms);
    if (Number.isNaN(date.getTime()) || date.getFullYear() < 1970 || date.getFullYear() > 2150) {
      return null;
    }
    const formatted = date.toLocaleString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    });
    return {
      primary: formatted,
      secondary: `${trimmed.length === 10 ? '秒级' : '毫秒级'}时间戳解析 · 点击或回车复制`,
      copyValue: formatted,
    };
  }

  return null;
}
