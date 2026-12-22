import React, { useEffect, useRef, useState } from 'react';
import type { EraMood, Season, ThemeMode } from '../../types/game';

export interface AmbientParticlesProps {
  mood: EraMood;
  season?: Season;
  theme?: ThemeMode;
  reducedMotion?: boolean;
  density?: 'low' | 'normal';
  className?: string;
}

type ParticleKind = 'blossom' | 'leaf' | 'dust' | 'ember' | 'ash' | 'snow' | 'mist';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rot: number;
  vrot: number;
  alpha: number;
  swayPhase: number;
  swayAmp: number;
  kind: ParticleKind;
  tint: string;
}

function prefersReducedMotionMedia(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function buildPalette(mood: EraMood, season: Season | undefined, theme: ThemeMode) {
  const isInk = theme === 'ink';
  if (season === 'winter') {
    return {
      kinds: ['snow', 'snow', 'snow', 'mist'] as ParticleKind[],
      colors: isInk
        ? ['#e6edf5', '#c8d6e5', '#f5f8fc', 'rgba(180,200,220,0.12)']
        : ['#ffffff', '#eef3f8', '#dde6ef', 'rgba(220,230,240,0.22)'],
    };
  }
  switch (mood) {
    case 'prosperous':
      return {
        kinds: ['blossom', 'blossom', 'blossom', 'mist'] as ParticleKind[],
        colors: isInk
          ? ['#f4a7b9', '#f7c5cc', '#e8879f', 'rgba(244,180,196,0.08)']
          : ['#eb94a8', '#f5b8c6', '#dc758c', 'rgba(255,235,238,0.16)'],
      };
    case 'declining':
      return {
        kinds: ['leaf', 'leaf', 'mist', 'leaf'] as ParticleKind[],
        colors: isInk
          ? ['#c48342', '#9e5d2c', 'rgba(160,165,175,0.10)', '#d19a52']
          : ['#b86d2e', '#8f4c24', 'rgba(120,108,92,0.10)', '#c98838'],
      };
    case 'famine':
      return {
        kinds: ['dust', 'dust', 'dust', 'mist'] as ParticleKind[],
        colors: isInk
          ? ['#c4a97d', '#9e845b', '#d4bb91', 'rgba(176,148,104,0.09)']
          : ['#b3905b', '#967446', '#cbb082', 'rgba(188,158,110,0.14)'],
      };
    case 'border_war':
    case 'chaos':
      return {
        kinds: ['ember', 'ash', 'ember', 'ash'] as ParticleKind[],
        colors: isInk
          ? ['#ff6a3d', '#ff9e42', '#8f8983', '#d94028']
          : ['#d94524', '#c76822', '#524943', '#9e2618'],
      };
  }
}

function createParticle(
  w: number,
  h: number,
  mood: EraMood,
  season: Season | undefined,
  theme: ThemeMode,
  randomY: boolean,
): Particle {
  const palette = buildPalette(mood, season, theme);
  const idx = Math.floor(Math.random() * palette.kinds.length);
  const kind = palette.kinds[idx];
  const tint = palette.colors[idx];

  const isRising = kind === 'ember';
  const isHorizontal = kind === 'dust' || kind === 'mist';
  const baseSize =
    kind === 'mist'
      ? 48 + Math.random() * 52
      : kind === 'blossom'
        ? 4.5 + Math.random() * 4.5
        : kind === 'leaf'
          ? 6 + Math.random() * 5.5
          : kind === 'snow'
            ? 2 + Math.random() * 3.4
            : kind === 'ember'
              ? 1.8 + Math.random() * 2.8
              : 2 + Math.random() * 3;

  return {
    x: Math.random() * w,
    y: randomY
      ? Math.random() * h
      : isRising
        ? h + baseSize * 2
        : kind === 'mist'
          ? h * (0.45 + Math.random() * 0.5)
          : -baseSize * 2,
    vx: isHorizontal
      ? 0.45 + Math.random() * 0.85
      : kind === 'ember'
        ? (Math.random() - 0.5) * 0.5
        : -0.25 + Math.random() * 0.65,
    vy: isRising
      ? -(0.45 + Math.random() * 0.95)
      : kind === 'mist'
        ? (Math.random() - 0.5) * 0.08
        : kind === 'dust'
          ? 0.08 + Math.random() * 0.28
          : kind === 'snow'
            ? 0.35 + Math.random() * 0.6
            : kind === 'ash'
              ? 0.25 + Math.random() * 0.55
              : 0.42 + Math.random() * 0.68,
    size: baseSize,
    rot: Math.random() * Math.PI * 2,
    vrot: (Math.random() - 0.5) * (kind === 'leaf' || kind === 'blossom' ? 0.025 : 0.012),
    alpha:
      kind === 'mist'
        ? 0.35 + Math.random() * 0.3
        : kind === 'ember'
          ? 0.45 + Math.random() * 0.5
          : kind === 'dust'
            ? 0.22 + Math.random() * 0.32
            : 0.42 + Math.random() * 0.45,
    swayPhase: Math.random() * Math.PI * 2,
    swayAmp: kind === 'mist' ? 0 : 0.2 + Math.random() * 0.65,
    kind,
    tint,
  };
}

function drawParticle(ctx: CanvasRenderingContext2D, p: Particle, time: number): void {
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.rot);
  ctx.globalAlpha = p.alpha;

  if (p.kind === 'blossom') {
    // Delicate peach blossom petal
    ctx.fillStyle = p.tint;
    ctx.beginPath();
    ctx.moveTo(0, -p.size);
    ctx.bezierCurveTo(p.size * 0.95, -p.size * 0.5, p.size * 0.75, p.size * 0.85, 0, p.size);
    ctx.bezierCurveTo(-p.size * 0.75, p.size * 0.85, -p.size * 0.95, -p.size * 0.5, 0, -p.size);
    ctx.fill();
  } else if (p.kind === 'leaf') {
    ctx.fillStyle = p.tint;
    ctx.beginPath();
    ctx.moveTo(0, -p.size * 1.15);
    ctx.quadraticCurveTo(p.size * 0.8, 0, 0, p.size * 1.15);
    ctx.quadraticCurveTo(-p.size * 0.8, 0, 0, -p.size * 1.15);
    ctx.fill();
    ctx.strokeStyle = 'rgba(55,30,10,0.28)';
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.moveTo(0, -p.size * 0.8);
    ctx.lineTo(0, p.size * 0.9);
    ctx.stroke();
  } else if (p.kind === 'snow') {
    ctx.fillStyle = p.tint;
    ctx.beginPath();
    ctx.arc(0, 0, p.size, 0, Math.PI * 2);
    ctx.fill();
  } else if (p.kind === 'ember') {
    const flicker = 0.65 + 0.35 * Math.sin(time * 0.008 + p.swayPhase);
    ctx.globalAlpha = p.alpha * flicker;
    ctx.fillStyle = p.tint;
    ctx.shadowColor = p.tint;
    ctx.shadowBlur = 7;
    ctx.beginPath();
    ctx.ellipse(0, 0, p.size, p.size * 0.65, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (p.kind === 'ash') {
    ctx.fillStyle = p.tint;
    ctx.beginPath();
    ctx.ellipse(0, 0, p.size * 1.1, p.size * 0.55, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (p.kind === 'dust') {
    ctx.fillStyle = p.tint;
    ctx.beginPath();
    ctx.arc(0, 0, p.size * 0.85, 0, Math.PI * 2);
    ctx.fill();
  } else if (p.kind === 'mist') {
    const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, p.size);
    grad.addColorStop(0, p.tint);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, p.size, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

export const AmbientParticles: React.FC<AmbientParticlesProps> = ({
  mood,
  season,
  theme = 'xuan',
  reducedMotion = false,
  density = 'normal',
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [osReduced, setOsReduced] = useState<boolean>(prefersReducedMotionMedia);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => setOsReduced(e.matches);
    setOsReduced(mq.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  const disabled = reducedMotion || osReduced;

  useEffect(() => {
    if (disabled) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let rafId = 0;
    let hidden = typeof document !== 'undefined' && document.hidden;

    const resize = () => {
      const parent = canvas.parentElement;
      width = parent ? parent.clientWidth : window.innerWidth;
      height = parent ? parent.clientHeight : window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();

    const baseCount = density === 'low' ? 16 : width < 640 ? 22 : 34;
    const particles: Particle[] = Array.from({ length: baseCount }, () =>
      createParticle(width, height, mood, season, theme, true),
    );

    const onVisibility = () => {
      hidden = document.hidden;
    };

    window.addEventListener('resize', resize);
    document.addEventListener('visibilitychange', onVisibility);

    let lastTime = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(48, Math.max(8, now - lastTime)) / 16.67;
      lastTime = now;

      if (!hidden) {
        ctx.clearRect(0, 0, width, height);
        for (let i = 0; i < particles.length; i++) {
          const p = particles[i];
          const sway = Math.sin(now * 0.0012 + p.swayPhase) * p.swayAmp;
          p.x += (p.vx + sway) * dt;
          p.y += p.vy * dt;
          p.rot += p.vrot * dt;

          const outBottom = p.y > height + p.size * 2.5;
          const outTop = p.y < -p.size * 2.5;
          const outRight = p.x > width + p.size * 2.5;
          const outLeft = p.x < -p.size * 2.5;

          if (p.kind === 'ember' && outTop) {
            particles[i] = createParticle(width, height, mood, season, theme, false);
          } else if (p.kind === 'mist' && (outRight || outLeft)) {
            p.x = p.vx >= 0 ? -p.size : width + p.size;
            p.y = height * (0.45 + Math.random() * 0.5);
          } else if (p.kind === 'dust' && outRight) {
            p.x = -p.size * 2;
            p.y = Math.random() * height;
          } else if (p.kind !== 'ember' && p.kind !== 'mist' && outBottom) {
            particles[i] = createParticle(width, height, mood, season, theme, false);
          } else if (outRight) {
            p.x = -p.size;
          } else if (outLeft) {
            p.x = width + p.size;
          }

          drawParticle(ctx, particles[i], now);
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [disabled, mood, season, theme, density]);

  if (disabled) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`ambient-particles-layer tm-ambient-particles ${className}`.trim()}
      style={{
        position: 'fixed',
        inset: 0,
        width: '100%',
        height: '100%',
        pointerEvents: 'none',
        zIndex: 1,
      }}
    />
  );
};
