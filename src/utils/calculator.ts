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
