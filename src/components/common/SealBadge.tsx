import React, { useId } from 'react';
import type { WarningItem } from '../../types/game';

export type SealTone = 'cinnabar' | 'gold' | 'jade' | 'ink';
export type SealVariant = 'solid' | 'outline' | 'round';

export interface SealBadgeProps {
  /** 1–4 Chinese seal characters (e.g. "天命", "狀元", "武", "長生") */
  text: string;
  size?: number;
  tone?: SealTone;
  variant?: SealVariant;
  animate?: boolean;
  reducedMotion?: boolean;
  rotate?: number;
  className?: string;
  ariaLabel?: string;
}

const SEAL_PALETTE: Record<SealTone, { fill: string; stroke: string; paper: string }> = {
  cinnabar: { fill: '#b32821', stroke: '#8c1d17', paper: '#faf1df' },
  gold: { fill: '#b5862a', stroke: '#805b16', paper: '#fbf3e0' },
  jade: { fill: '#2c6b58', stroke: '#1f4c3f', paper: '#f3f7f4' },
  ink: { fill: '#2a2420', stroke: '#181412', paper: '#f6eedb' },
};

function splitSealChars(raw: string): string[] {
  const clean = raw.trim();
  if (!clean) return ['ตรา'];
  // Keep Thai words intact on a single line so combining vowels/tone marks never break!
  if (/[\u0e00-\u0e7f]/.test(clean)) return [clean];
  return Array.from(clean).slice(0, 4);
}

export const SealBadge: React.FC<SealBadgeProps> = ({
  text,
  size = 44,
  tone = 'cinnabar',
  variant = 'solid',
  animate = false,
  reducedMotion = false,
  rotate = -3,
  className = '',
  ariaLabel,
}) => {
  const uid = useId().replace(/:/g, '');
  const colors = SEAL_PALETTE[tone];
  const chars = splitSealChars(text);
  const isOutline = variant === 'outline';
  const isRound = variant === 'round';
  const fg = isOutline ? colors.fill : colors.paper;
  const bg = isOutline ? 'transparent' : colors.fill;
  const shouldAnimate = animate && !reducedMotion;

  const renderChars = () => {
    const isThai = /[\u0e00-\u0e7f]/.test(chars[0] ?? '');
    if (isThai) {
      const label = chars[0];
      const len = label.replace(/[\u0e31\u0e34-\u0e3a\u0e47-\u0e4e]/g, '').length;
      const fontSize = len <= 2 ? 33 : len <= 3 ? 27 : len <= 4 ? 22 : len <= 6 ? 17 : 14;
      return (
        <text
          x="50"
          y="52"
          textAnchor="middle"
          dominantBaseline="central"
          fill={fg}
          fontSize={fontSize}
          fontWeight="800"
          fontFamily='"Noto Sans Thai", "Sarabun", "Leelawadee UI", sans-serif'
        >
          {label}
        </text>
      );
    }
    const fontFamily = '"Noto Serif SC", "PingFang SC", "Songti SC", "KaiTi", serif';
    if (chars.length === 1) {
      return (
        <text
          x="50"
          y="53"
          textAnchor="middle"
          dominantBaseline="central"
          fill={fg}
          fontSize="52"
          fontWeight="800"
          fontFamily={fontFamily}
        >
          {chars[0]}
        </text>
      );
    }
    if (chars.length === 2) {
      return (
        <>
          <text
            x="50"
            y="31"
            textAnchor="middle"
            dominantBaseline="central"
            fill={fg}
            fontSize="36"
            fontWeight="800"
            fontFamily={fontFamily}
          >
            {chars[0]}
          </text>
          <text
            x="50"
            y="69"
            textAnchor="middle"
            dominantBaseline="central"
            fill={fg}
            fontSize="36"
            fontWeight="800"
            fontFamily={fontFamily}
          >
            {chars[1]}
          </text>
        </>
      );
    }
    if (chars.length === 3) {
      return (
        <>
          <text
            x="67"
            y="32"
            textAnchor="middle"
            dominantBaseline="central"
            fill={fg}
            fontSize="28"
            fontWeight="800"
            fontFamily={fontFamily}
          >
            {chars[0]}
          </text>
          <text
            x="67"
            y="68"
            textAnchor="middle"
            dominantBaseline="central"
            fill={fg}
            fontSize="28"
            fontWeight="800"
            fontFamily={fontFamily}
          >
            {chars[1]}
          </text>
          <text
            x="33"
            y="50"
            textAnchor="middle"
            dominantBaseline="central"
            fill={fg}
            fontSize="30"
            fontWeight="800"
            fontFamily={fontFamily}
          >
            {chars[2]}
          </text>
        </>
      );
    }
    // Traditional Chinese seal reading order: right column top-bottom, then left column top-bottom
    return (
      <>
        <text x="68" y="31" textAnchor="middle" dominantBaseline="central" fill={fg} fontSize="29" fontWeight="800" fontFamily={fontFamily}>
          {chars[0]}
        </text>
        <text x="68" y="69" textAnchor="middle" dominantBaseline="central" fill={fg} fontSize="29" fontWeight="800" fontFamily={fontFamily}>
          {chars[1]}
        </text>
        <text x="32" y="31" textAnchor="middle" dominantBaseline="central" fill={fg} fontSize="29" fontWeight="800" fontFamily={fontFamily}>
          {chars[2]}
        </text>
        <text x="32" y="69" textAnchor="middle" dominantBaseline="central" fill={fg} fontSize="29" fontWeight="800" fontFamily={fontFamily}>
          {chars[3]}
        </text>
      </>
    );
  };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      className={`tm-seal-badge ${shouldAnimate ? 'anim-seal-stamp' : ''} ${className}`.trim()}
      style={{
        display: 'inline-block',
        flexShrink: 0,
        transform: rotate ? `rotate(${rotate}deg)` : undefined,
        filter: isOutline ? undefined : 'drop-shadow(0 1px 2px rgba(0,0,0,0.2))',
      }}
      role="img"
      aria-label={ariaLabel ?? `ตราประทับ ${text}`}
    >
      <defs>
        <mask id={`seal-wear-${uid}`}>
          <rect x="0" y="0" width="100" height="100" fill="#ffffff" />
          {/* Authentic hand-carved ink speckles & notched edge wear */}
          <circle cx="9" cy="18" r="1.8" fill="#000000" opacity="0.55" />
          <circle cx="91" cy="79" r="2.2" fill="#000000" opacity="0.5" />
          <circle cx="48" cy="7" r="1.6" fill="#000000" opacity="0.45" />
          <circle cx="15" cy="92" r="2.1" fill="#000000" opacity="0.4" />
          <circle cx="82" cy="12" r="1.4" fill="#000000" opacity="0.45" />
          <circle cx="62" cy="94" r="1.5" fill="#000000" opacity="0.5" />
          <path d="M2 52 L6 50 L4 56 Z" fill="#000000" opacity="0.45" />
          <path d="M98 34 L94 36 L96 41 Z" fill="#000000" opacity="0.45" />
        </mask>
      </defs>
      <g mask={`url(#seal-wear-${uid})`}>
        {isRound ? (
          <>
            <circle
              cx="50"
              cy="50"
              r="45"
              fill={bg}
              stroke={colors.stroke}
              strokeWidth={isOutline ? '5' : '3'}
            />
            <circle
              cx="50"
              cy="50"
              r="38"
              fill="none"
              stroke={isOutline ? colors.fill : colors.paper}
              strokeWidth="1.8"
              opacity="0.72"
            />
          </>
        ) : (
          <>
            <rect
              x="5"
              y="5"
              width="90"
              height="90"
              rx="10"
              ry="10"
              fill={bg}
              stroke={colors.stroke}
              strokeWidth={isOutline ? '5' : '3'}
            />
            <rect
              x="12"
              y="12"
              width="76"
              height="76"
              rx="5"
              ry="5"
              fill="none"
              stroke={isOutline ? colors.fill : colors.paper}
              strokeWidth="1.8"
              opacity="0.62"
            />
          </>
        )}
        {renderChars()}
      </g>
    </svg>
  );
};

/* -------------------------------------------------------------------------- */
/*                                  StatBar                                   */
/* -------------------------------------------------------------------------- */

export interface StatBarProps {
  label: string;
  hanzi?: string;
  value: number;
  /** Default 0..100; set signed=true for -100..+100 stats (reputation, karma) */
  signed?: boolean;
  color?: string;
  negativeColor?: string;
  icon?: React.ReactNode;
  delta?: number | null;
  dangerBelow?: number;
  compact?: boolean;
  reducedMotion?: boolean;
  sublabel?: string;
  className?: string;
}

export const StatBar: React.FC<StatBarProps> = ({
  label,
  hanzi,
  value,
  signed = false,
  color = 'var(--accent-cinnabar, #b22b22)',
  negativeColor = '#8f3d32',
  icon,
  delta,
  dangerBelow,
  compact = false,
  reducedMotion = false,
  sublabel,
  className = '',
}) => {
  const clamped = signed
    ? Math.max(-100, Math.min(100, Math.round(value)))
    : Math.max(0, Math.min(100, Math.round(value)));
  const isDanger = !signed && dangerBelow !== undefined && clamped <= dangerBelow;
  const barColor = isDanger
    ? '#c62828'
    : signed && clamped < 0
      ? negativeColor
      : color;
  const displayValue = signed && clamped > 0 ? `+${clamped}` : `${clamped}`;
  const hasDelta = delta !== undefined && delta !== null && delta !== 0;

  return (
    <div
      className={`tm-statbar ${isDanger ? 'tm-statbar-danger' : ''} ${compact ? 'tm-statbar-compact' : ''} ${className}`.trim()}
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: compact ? 2 : 4,
        width: '100%',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 6,
          fontSize: compact ? '0.72rem' : '0.82rem',
          lineHeight: 1.2,
        }}
      >
        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 5,
            color: isDanger ? '#b82520' : 'var(--text-primary, #2b221a)',
            fontWeight: 600,
            minWidth: 0,
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }}
        >
          {icon && <span style={{ display: 'inline-flex', opacity: 0.85 }}>{icon}</span>}
          <span>{label}</span>
          {sublabel && (
            <span style={{ fontSize: '0.7rem', color: 'var(--text-muted, #7a664f)', fontWeight: 400 }}>
              {sublabel}
            </span>
          )}
        </span>

        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, flexShrink: 0 }}>
          {hasDelta && (
            <span
              className={reducedMotion ? '' : 'anim-float-delta'}
              style={{
                fontSize: '0.7rem',
                fontWeight: 700,
                color: delta! > 0 ? '#2b7a59' : '#c03028',
              }}
            >
              {delta! > 0 ? `+${delta}` : delta}
            </span>
          )}
          <span
            style={{
              fontVariantNumeric: 'tabular-nums',
              fontWeight: 700,
              color: isDanger ? '#c62828' : 'var(--text-primary, #2b221a)',
              fontSize: compact ? '0.74rem' : '0.84rem',
            }}
          >
            {displayValue}
          </span>
        </span>
      </div>

      <div
        role="progressbar"
        aria-label={label}
        aria-valuemin={signed ? -100 : 0}
        aria-valuemax={100}
        aria-valuenow={clamped}
        style={{
          position: 'relative',
          width: '100%',
          height: compact ? 6 : 8,
          borderRadius: 999,
          background: 'var(--bg-surface-muted, rgba(120, 96, 68, 0.18))',
          border: '1px solid var(--border-subtle, rgba(120, 96, 68, 0.24))',
          overflow: 'hidden',
        }}
      >
        {signed ? (
          <>
            <div
              style={{
                position: 'absolute',
                left: '50%',
                top: 0,
                bottom: 0,
                width: 1,
                background: 'var(--text-muted, rgba(90,72,50,0.45))',
                zIndex: 2,
              }}
            />
            <div
              className={!reducedMotion && hasDelta ? 'anim-stat-pulse' : ''}
              style={{
                position: 'absolute',
                top: 0,
                bottom: 0,
                left: clamped >= 0 ? '50%' : `${50 + clamped / 2}%`,
                width: `${Math.abs(clamped) / 2}%`,
                background: `linear-gradient(90deg, ${barColor}, ${barColor})`,
                borderRadius: 999,
                transition: reducedMotion ? 'none' : 'left 320ms ease, width 320ms ease, background 250ms ease',
              }}
            />
          </>
        ) : (
          <div
            className={!reducedMotion && hasDelta ? 'anim-stat-pulse' : ''}
            style={{
              height: '100%',
              width: `${clamped}%`,
              background: isDanger
                ? 'linear-gradient(90deg, #9e1b18, #e0463c)'
                : barColor,
              borderRadius: 999,
              transition: reducedMotion ? 'none' : 'width 320ms cubic-bezier(0.22, 1, 0.36, 1), background 250ms ease',
              boxShadow: isDanger && !reducedMotion ? '0 0 8px rgba(210, 48, 38, 0.55)' : undefined,
            }}
          />
        )}
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/*                               FloatingDelta                                */
/* -------------------------------------------------------------------------- */

export interface FloatingDeltaItem {
  id: string;
  label: string;
  delta: number | string;
  tone?: 'good' | 'bad' | 'gold' | 'neutral';
}

export interface FloatingDeltaProps {
  items: FloatingDeltaItem[];
  reducedMotion?: boolean;
  className?: string;
}

const DELTA_TONES: Record<NonNullable<FloatingDeltaItem['tone']>, { color: string; bg: string; border: string }> = {
  good: { color: '#1f6e52', bg: 'rgba(232, 248, 240, 0.94)', border: 'rgba(44, 125, 93, 0.42)' },
  bad: { color: '#a8221b', bg: 'rgba(253, 236, 234, 0.94)', border: 'rgba(184, 48, 40, 0.42)' },
  gold: { color: '#8f6214', bg: 'rgba(254, 246, 224, 0.95)', border: 'rgba(184, 134, 42, 0.48)' },
  neutral: { color: '#4c3e30', bg: 'rgba(247, 240, 226, 0.94)', border: 'rgba(120, 96, 68, 0.35)' },
};

export const FloatingDelta: React.FC<FloatingDeltaProps> = ({
  items,
  reducedMotion = false,
  className = '',
}) => {
  if (!items || items.length === 0) return null;

  return (
    <div
      className={`tm-floating-delta-layer ${className}`.trim()}
      aria-live="polite"
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 6,
        pointerEvents: 'none',
      }}
    >
      {items.map((item) => {
        const numeric = typeof item.delta === 'number' ? item.delta : null;
        const resolvedTone: NonNullable<FloatingDeltaItem['tone']> =
          item.tone ?? (numeric !== null ? (numeric >= 0 ? 'good' : 'bad') : 'neutral');
        const palette = DELTA_TONES[resolvedTone];
        const formattedDelta =
          numeric !== null ? (numeric > 0 ? `+${numeric}` : `${numeric}`) : item.delta;

        return (
          <div
            key={item.id}
            className={reducedMotion ? '' : 'anim-float-delta'}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '4px 10px',
              borderRadius: 999,
              fontSize: '0.82rem',
              fontWeight: 700,
              color: palette.color,
              background: palette.bg,
              border: `1px solid ${palette.border}`,
              boxShadow: '0 4px 12px rgba(20, 14, 10, 0.16)',
              whiteSpace: 'nowrap',
            }}
          >
            <span>{item.label}</span>
            <span style={{ fontVariantNumeric: 'tabular-nums' }}>{formattedDelta}</span>
          </div>
        );
      })}
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/*                               WarningBanner                                */
/* -------------------------------------------------------------------------- */

export interface WarningBannerProps {
  warnings: WarningItem[];
  onRemedy?: (warning: WarningItem) => void;
  remedyButtonLabel?: string;
  reducedMotion?: boolean;
  compact?: boolean;
  className?: string;
}

export const WarningBanner: React.FC<WarningBannerProps> = ({
  warnings,
  onRemedy,
  remedyButtonLabel = 'หาทางแก้ไข',
  reducedMotion = false,
  compact = false,
  className = '',
}) => {
  if (!warnings || warnings.length === 0) return null;

  return (
    <div
      className={`tm-warning-stack ${className}`.trim()}
      role="alert"
      style={{ display: 'flex', flexDirection: 'column', gap: compact ? 6 : 8, width: '100%' }}
    >
      {warnings.map((w) => {
        const isCritical = w.severity === 'critical';
        return (
          <div
            key={w.id}
            className={`tm-warning-banner ${isCritical ? 'is-critical' : 'is-warn'} ${isCritical && !reducedMotion ? 'anim-warning-pulse' : ''}`}
            style={{
              display: 'flex',
              alignItems: 'flex-start',
              gap: 10,
              padding: compact ? '8px 10px' : '10px 12px',
              borderRadius: 10,
              border: isCritical ? '1.5px solid var(--danger-border, #c9332a)' : '1px solid var(--border-gold, rgba(196, 118, 28, 0.65))',
              background: isCritical
                ? 'var(--danger-bg, rgba(186, 38, 30, 0.13))'
                : 'var(--accent-gold-soft, rgba(196, 132, 34, 0.12))',
              color: 'var(--text-primary, #2b1d18)',
              boxShadow: isCritical ? '0 2px 10px rgba(179, 40, 33, 0.18)' : undefined,
            }}
          >
            <SealBadge
              text={isCritical ? 'ภัย' : 'เตือน'}
              size={compact ? 28 : 34}
              tone={isCritical ? 'cinnabar' : 'gold'}
              animate={isCritical}
              reducedMotion={reducedMotion}
              rotate={-4}
              ariaLabel={isCritical ? 'เตือนภัยวิกฤต' : 'คำเตือน'}
            />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div
                style={{
                  fontWeight: 700,
                  fontSize: compact ? '0.8rem' : '0.88rem',
                  color: isCritical ? 'var(--danger-text, #c02d24)' : 'var(--accent-gold, #9c6212)',
                  lineHeight: 1.25,
                }}
              >
                {w.title}
              </div>
              {!compact && (
                <div
                  style={{
                    fontSize: '0.78rem',
                    lineHeight: 1.38,
                    marginTop: 2,
                    color: 'var(--text-secondary, #5a4634)',
                  }}
                >
                  {w.description}
                </div>
              )}
              {w.remedyHint && (
                <div
                  style={{
                    fontSize: '0.74rem',
                    lineHeight: 1.3,
                    marginTop: 3,
                    color: isCritical ? 'var(--danger-text, #a82c24)' : 'var(--accent-gold, #7f5414)',
                    fontStyle: 'normal',
                  }}
                >
                  ทางรอด: {w.remedyHint}
                </div>
              )}
            </div>
            {onRemedy && (
              <button
                type="button"
                onClick={() => onRemedy(w)}
                className="btn-secondary"
                style={{
                  flexShrink: 0,
                  fontSize: '0.74rem',
                  padding: '5px 9px',
                  borderRadius: 7,
                  border: isCritical ? '1px solid var(--danger-border, #b82921)' : '1px solid var(--border-gold, #a87420)',
                  background: isCritical ? 'var(--accent-cinnabar-soft, rgba(184, 41, 33, 0.14))' : 'var(--accent-gold-soft, rgba(168, 116, 32, 0.12))',
                  color: isCritical ? 'var(--danger-text, #b32821)' : 'var(--accent-gold, #8a5812)',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                {remedyButtonLabel}
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
};
