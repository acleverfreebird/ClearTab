import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useRef } from 'react';
import { AmbientEffect } from '../types/startpage';
import { EASE_FLUID } from '../utils/motion';

interface AmbientOverlayProps {
  effect: AmbientEffect;
}

interface SnowFlake {
  x: number;
  y: number;
  radius: number;
  speedY: number;
  driftAmp: number;
  driftFreq: number;
  phase: number;
  opacity: number;
  windBias: number;
}

interface SakuraPetal {
  x: number;
  y: number;
  size: number;
  speedY: number;
  speedX: number;
  swayAmp: number;
  swayFreq: number;
  phase: number;
  rotation: number;
  rotationSpeed: number;
  flip: number;
  flipSpeed: number;
  opacity: number;
  paletteIndex: number;
}

const SAKURA_PALETTES: [string, string][] = [
  ['#fff1f5', '#fbcfe8'],
  ['#ffe4ee', '#f9a8d4'],
  ['#ffd6e7', '#f472b6'],
  ['#fff5f8', '#fda4af'],
];

function SnowCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    // Pre-render a crisp luminous soft-edged snow sprite once for 120fps performance
    const spriteSize = 32;
    const sprite = document.createElement('canvas');
    sprite.width = spriteSize;
    sprite.height = spriteSize;
    const sCtx = sprite.getContext('2d');
    if (sCtx) {
      const half = spriteSize / 2;
      const grad = sCtx.createRadialGradient(half, half, 0, half, half, half);
      grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
      grad.addColorStop(0.45, 'rgba(255, 255, 255, 0.85)');
      grad.addColorStop(0.75, 'rgba(240, 248, 255, 0.25)');
      grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
      sCtx.fillStyle = grad;
      sCtx.fillRect(0, 0, spriteSize, spriteSize);
    }

    const createFlake = (randomY: boolean): SnowFlake => {
      const depth = Math.random(); // 0 = far, 1 = near
      const radius = 1.1 + depth * depth * 3.6;
      return {
        x: Math.random() * width,
        y: randomY ? Math.random() * height : -radius * 3 - Math.random() * 40,
        radius,
        speedY: 16 + depth * 42,
        driftAmp: 10 + depth * 22,
        driftFreq: 0.35 + Math.random() * 0.55,
        phase: Math.random() * Math.PI * 2,
        opacity: 0.32 + depth * 0.6,
        windBias: -4 + Math.random() * 14,
      };
    };

    const getTargetCount = (w: number) => Math.max(48, Math.min(115, Math.round(w / 14)));
    let flakes: SnowFlake[] = Array.from({ length: getTargetCount(width) }, () => createFlake(true));

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const target = getTargetCount(width);
      if (flakes.length < target) {
        while (flakes.length < target) flakes.push(createFlake(true));
      } else if (flakes.length > target) {
        flakes = flakes.slice(0, target);
      }
    };

    resize();
    window.addEventListener('resize', resize);

    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;

    const drawFrame = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      if (!prefersReducedMotion) {
        elapsed += dt;
      }

      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        if (!prefersReducedMotion) {
          f.y += f.speedY * dt;
          f.x += (f.windBias + Math.sin(elapsed * f.driftFreq + f.phase) * f.driftAmp) * dt;

          if (f.y > height + f.radius * 3) {
            flakes[i] = createFlake(false);
            continue;
          }
          if (f.x < -20) f.x = width + 20;
          if (f.x > width + 20) f.x = -20;
        }

        const drawSize = f.radius * 2.8;
        ctx.globalAlpha = f.opacity;
        ctx.drawImage(sprite, f.x - drawSize / 2, f.y - drawSize / 2, drawSize, drawSize);
      }
      ctx.globalAlpha = 1;

      if (!prefersReducedMotion && !document.hidden) {
        rafId = window.requestAnimationFrame(drawFrame);
      }
    };

    const handleVisibility = () => {
      if (!document.hidden && !prefersReducedMotion) {
        lastTime = performance.now();
        window.cancelAnimationFrame(rafId);
        rafId = window.requestAnimationFrame(drawFrame);
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);
    rafId = window.requestAnimationFrame(drawFrame);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, []);

  return <canvas ref={canvasRef} className="block h-full w-full" aria-hidden="true" />;
}

function SakuraCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    // Pre-render 4 delicate notched cherry-blossom petal sprites for silky GPU-like canvas draws
    const petalSprites = SAKURA_PALETTES.map(([light, deep]) => {
      const s = 48;
      const off = document.createElement('canvas');
      off.width = s;
      off.height = s;
      const oCtx = off.getContext('2d');
      if (oCtx) {
        oCtx.translate(s / 2, s / 2);
        const grad = oCtx.createLinearGradient(0, -18, 0, 18);
        grad.addColorStop(0, light);
        grad.addColorStop(0.65, deep);
        grad.addColorStop(1, '#f472b6');

        oCtx.beginPath();
        // Rounded base tapering up to classic sakura twin-lobe notch
        oCtx.moveTo(0, 16);
        oCtx.bezierCurveTo(-13, 10, -15, -8, -5, -16);
        oCtx.quadraticCurveTo(-1.5, -18, 0, -11.5);
        oCtx.quadraticCurveTo(1.5, -18, 5, -16);
        oCtx.bezierCurveTo(15, -8, 13, 10, 0, 16);
        oCtx.closePath();

        oCtx.fillStyle = grad;
        oCtx.fill();

        // Subtle luminous rim highlight
        oCtx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
        oCtx.lineWidth = 0.9;
        oCtx.stroke();
      }
      return off;
    });

    const createPetal = (randomY: boolean): SakuraPetal => {
      const depth = Math.random();
      const size = 9 + depth * 11;
      return {
        x: Math.random() * (width + 180) - 90,
        y: randomY ? Math.random() * height : -size * 2 - Math.random() * 80,
        size,
        speedY: 24 + depth * 36,
        speedX: 12 + depth * 22,
        swayAmp: 14 + depth * 26,
        swayFreq: 0.6 + Math.random() * 0.7,
        phase: Math.random() * Math.PI * 2,
        rotation: Math.random() * Math.PI * 2,
        rotationSpeed: (Math.random() - 0.5) * 1.4,
        flip: Math.random() * Math.PI * 2,
        flipSpeed: 1.1 + Math.random() * 1.4,
        opacity: 0.48 + depth * 0.42,
        paletteIndex: Math.floor(Math.random() * petalSprites.length),
      };
    };

    const getTargetCount = (w: number) => Math.max(24, Math.min(54, Math.round(w / 32)));
    let petals: SakuraPetal[] = Array.from({ length: getTargetCount(width) }, () => createPetal(true));

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const target = getTargetCount(width);
      if (petals.length < target) {
        while (petals.length < target) petals.push(createPetal(true));
      } else if (petals.length > target) {
        petals = petals.slice(0, target);
      }
    };

    resize();
    window.addEventListener('resize', resize);

    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;

    const drawFrame = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      if (!prefersReducedMotion) {
        elapsed += dt;
      }

      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < petals.length; i++) {
        const p = petals[i];
        if (!prefersReducedMotion) {
          p.y += p.speedY * dt;
          p.x += (p.speedX + Math.sin(elapsed * p.swayFreq + p.phase) * p.swayAmp) * dt;
          p.rotation += p.rotationSpeed * dt;
          p.flip += p.flipSpeed * dt;

          if (p.y > height + 36 || p.x > width + 80) {
            petals[i] = createPetal(false);
            continue;
          }
        }

        const scaleY = 0.35 + Math.abs(Math.cos(p.flip)) * 0.65;
        const sprite = petalSprites[p.paletteIndex];

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.scale(1, scaleY);
        ctx.globalAlpha = p.opacity;
        ctx.drawImage(sprite, -p.size / 2, -p.size / 2, p.size, p.size);
        ctx.restore();
      }

      if (!prefersReducedMotion && !document.hidden) {
        rafId = window.requestAnimationFrame(drawFrame);
      }
    };

    const handleVisibility = () => {
      if (!document.hidden && !prefersReducedMotion) {
        lastTime = performance.now();
        window.cancelAnimationFrame(rafId);
        rafId = window.requestAnimationFrame(drawFrame);
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);
    rafId = window.requestAnimationFrame(drawFrame);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, []);

  return <canvas ref={canvasRef} className="block h-full w-full" aria-hidden="true" />;
}

interface LanternSpec {
  id: string;
  char: string;
  positionClass: string;
  cordHeight: number;
  scale: number;
  swayAngle: number;
  duration: number;
  delay: number;
}

const LANTERNS: LanternSpec[] = [
  {
    id: 'left-outer',
    char: '福',
    positionClass: 'left-[3.5%] sm:left-[5%]',
    cordHeight: 50,
    scale: 1,
    swayAngle: 2.3,
    duration: 5.4,
    delay: 0,
  },
  {
    id: 'left-inner',
    char: '春',
    positionClass: 'hidden md:block left-[12.5%]',
    cordHeight: 30,
    scale: 0.78,
    swayAngle: 2.8,
    duration: 4.7,
    delay: 0.6,
  },
  {
    id: 'right-inner',
    char: '安',
    positionClass: 'hidden md:block right-[14%]',
    cordHeight: 32,
    scale: 0.78,
    swayAngle: 2.6,
    duration: 5.0,
    delay: 1.1,
  },
  {
    id: 'right-outer',
    char: '喜',
    positionClass: 'right-[4.5%] sm:right-[6%]',
    cordHeight: 58,
    scale: 1,
    swayAngle: 2.1,
    duration: 5.8,
    delay: 0.3,
  },
];

function HangingLantern({ spec }: { spec: LanternSpec }) {
  const gradBodyId = `lantern-body-${spec.id}`;
  const gradGoldId = `lantern-gold-${spec.id}`;
  const gradGlowId = `lantern-glow-${spec.id}`;
  const svgHeight = spec.cordHeight + 132;

  return (
    <motion.div
      initial={{ opacity: 0, y: -24 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      transition={{ duration: 0.45, ease: EASE_FLUID, delay: spec.delay * 0.12 }}
      className={`absolute top-0 ${spec.positionClass}`}
    >
      <motion.div
        animate={{ rotate: [-spec.swayAngle, spec.swayAngle, -spec.swayAngle] }}
        transition={{
          duration: spec.duration,
          repeat: Infinity,
          ease: 'easeInOut',
          delay: spec.delay,
        }}
        style={{ transformOrigin: 'top center' }}
        className="will-change-transform"
      >
        <div style={{ transform: `scale(${spec.scale})`, transformOrigin: 'top center' }}>
        <svg
          width="84"
          height={svgHeight}
          viewBox={`0 0 84 ${svgHeight}`}
          fill="none"
          aria-hidden="true"
          className="overflow-visible drop-shadow-[0_10px_24px_rgba(220,38,38,0.34)]"
        >
          <defs>
            <radialGradient id={gradGlowId} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#fbbf24" stopOpacity="0.42" />
              <stop offset="55%" stopColor="#ef4444" stopOpacity="0.18" />
              <stop offset="100%" stopColor="#ef4444" stopOpacity="0" />
            </radialGradient>

            <radialGradient id={gradBodyId} cx="50%" cy="42%" r="60%">
              <stop offset="0%" stopColor="#ff6b4a" />
              <stop offset="48%" stopColor="#dc2626" />
              <stop offset="85%" stopColor="#b91c1c" />
              <stop offset="100%" stopColor="#881313" />
            </radialGradient>

            <linearGradient id={gradGoldId} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#b45309" />
              <stop offset="35%" stopColor="#fde68a" />
              <stop offset="65%" stopColor="#f59e0b" />
              <stop offset="100%" stopColor="#92400e" />
            </linearGradient>
          </defs>

          {/* Soft warm ambient halo behind lantern */}
          <circle cx="42" cy={spec.cordHeight + 37} r="44" fill={`url(#${gradGlowId})`} />

          {/* Hanging silk cord */}
          <line
            x1="42"
            y1="0"
            x2="42"
            y2={spec.cordHeight + 4}
            stroke={`url(#${gradGoldId})`}
            strokeWidth="1.6"
            strokeOpacity="0.88"
          />

          {/* Top decorative knot bead */}
          <circle cx="42" cy={spec.cordHeight + 3} r="2.8" fill={`url(#${gradGoldId})`} />

          {/* Top gold cap */}
          <rect
            x="27"
            y={spec.cordHeight + 6}
            width="30"
            height="6.5"
            rx="2.5"
            fill={`url(#${gradGoldId})`}
          />

          {/* Lantern main ribbed body */}
          <ellipse
            cx="42"
            cy={spec.cordHeight + 38}
            rx="32"
            ry="27.5"
            fill={`url(#${gradBodyId})`}
          />

          {/* Subtle golden structural ribs */}
          <ellipse
            cx="42"
            cy={spec.cordHeight + 38}
            rx="22"
            ry="27"
            stroke="#fbbf24"
            strokeOpacity="0.34"
            strokeWidth="1"
          />
          <ellipse
            cx="42"
            cy={spec.cordHeight + 38}
            rx="11"
            ry="27.2"
            stroke="#fbbf24"
            strokeOpacity="0.32"
            strokeWidth="1"
          />

          {/* Subtle inner warm highlight */}
          <ellipse
            cx="42"
            cy={spec.cordHeight + 38}
            rx="12.5"
            ry="12.5"
            fill="#991b1b"
            fillOpacity="0.35"
            stroke="#fde68a"
            strokeOpacity="0.45"
            strokeWidth="0.9"
          />

          {/* Delicate calligraphy character */}
          <text
            x="42"
            y={spec.cordHeight + 43.5}
            textAnchor="middle"
            fill="#fef3c7"
            fontSize="15"
            fontWeight="600"
            fontFamily="'PingFang SC', 'Noto Serif SC', serif"
            style={{ opacity: 0.94 }}
          >
            {spec.char}
          </text>

          {/* Bottom gold cap */}
          <rect
            x="28"
            y={spec.cordHeight + 63.5}
            width="28"
            height="6"
            rx="2.5"
            fill={`url(#${gradGoldId})`}
          />

          {/* Bottom gold tassel ring & flowing silk strands */}
          <circle
            cx="42"
            cy={spec.cordHeight + 73}
            r="3"
            stroke={`url(#${gradGoldId})`}
            strokeWidth="1.5"
          />
          <g opacity="0.92">
            <line
              x1="42"
              y1={spec.cordHeight + 76}
              x2="42"
              y2={spec.cordHeight + 114}
              stroke="#ef4444"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
            <line
              x1="40.5"
              y1={spec.cordHeight + 76}
              x2="38.5"
              y2={spec.cordHeight + 109}
              stroke="#dc2626"
              strokeWidth="1.3"
              strokeLinecap="round"
            />
            <line
              x1="43.5"
              y1={spec.cordHeight + 76}
              x2="45.5"
              y2={spec.cordHeight + 109}
              stroke="#dc2626"
              strokeWidth="1.3"
              strokeLinecap="round"
            />
            {/* Gold tassel cuff */}
            <rect
              x="39"
              y={spec.cordHeight + 76}
              width="6"
              height="4.5"
              rx="1.5"
              fill={`url(#${gradGoldId})`}
            />
          </g>
        </svg>
        </div>
      </motion.div>
    </motion.div>
  );
}

export function AmbientOverlay({ effect }: AmbientOverlayProps) {
  return (
    <div
      className="pointer-events-none fixed inset-0 z-[6] overflow-hidden select-none"
      aria-hidden="true"
    >
      <AnimatePresence mode="wait">
        {effect === 'snow' && (
          <motion.div
            key="ambient-snow"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.45, ease: EASE_FLUID }}
            className="h-full w-full"
          >
            <SnowCanvas />
          </motion.div>
        )}

        {effect === 'sakura' && (
          <motion.div
            key="ambient-sakura"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.45, ease: EASE_FLUID }}
            className="h-full w-full"
          >
            <SakuraCanvas />
          </motion.div>
        )}

        {effect === 'lantern' && (
          <motion.div
            key="ambient-lantern"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35, ease: EASE_FLUID }}
            className="relative h-full w-full"
          >
            {LANTERNS.map((spec) => (
              <HangingLantern key={spec.id} spec={spec} />
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
