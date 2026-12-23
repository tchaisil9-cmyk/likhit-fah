import React, { useId } from 'react';
import { breakdownCurrency } from '../../utils/currency';
import type { Currency } from '../../types/game';

export interface CurrencyPillProps {
  amount: Currency;
  sublabel?: string;
  /** Optional click handler (e.g., to open Wealth tab or show exact breakdown popover). */
  onClick?: () => void;
  className?: string;
}

type CurrencyTier = 'gold' | 'silver' | 'cash';

interface TierTheme {
  unit: string;
  textColor: string;
  borderColor: string;
  background: string;
  shadow: string;
}

const TIER_THEMES: Record<CurrencyTier, TierTheme> = {
  gold: {
    unit: 'ทอง',
    textColor: '#ffe388',
    borderColor: '#e5b84b',
    background: 'linear-gradient(135deg, rgba(58, 42, 14, 0.94) 0%, rgba(28, 22, 12, 0.96) 100%)',
    shadow: '0 2px 10px rgba(0, 0, 0, 0.3), inset 0 1px 0 rgba(255, 240, 176, 0.32)',
  },
  silver: {
    unit: 'เงิน',
    textColor: '#eef4fa',
    borderColor: '#a7bacf',
    background: 'linear-gradient(135deg, rgba(38, 48, 60, 0.94) 0%, rgba(22, 28, 36, 0.96) 100%)',
    shadow: '0 2px 10px rgba(0, 0, 0, 0.28), inset 0 1px 0 rgba(235, 245, 255, 0.3)',
  },
  cash: {
    unit: 'อีแปะ',
    textColor: '#f5cfa4',
    borderColor: '#c47b43',
    background: 'linear-gradient(135deg, rgba(56, 33, 18, 0.94) 0%, rgba(30, 19, 12, 0.96) 100%)',
    shadow: '0 2px 10px rgba(0, 0, 0, 0.28), inset 0 1px 0 rgba(246, 196, 142, 0.26)',
  },
};

function formatFullBreakdown(gold: number, silver: number, cash: number, negative: boolean): string {
  const parts: string[] = [];
  if (gold > 0) parts.push(`${gold.toLocaleString('th-TH')} ทอง`);
  if (silver > 0) parts.push(`${silver.toLocaleString('th-TH')} เงิน`);
  if (cash > 0 || parts.length === 0) parts.push(`${cash.toLocaleString('th-TH')} อีแปะ`);
  const sign = negative && (gold > 0 || silver > 0 || cash > 0) ? '-' : '';
  return `ทั้งหมด: ${sign}${parts.join(' ')}`;
}

const GoldSyceeIcon: React.FC<{ uid: string }> = ({ uid }) => (
  <svg width="21" height="17" viewBox="0 0 28 22" fill="none" aria-hidden="true" style={{ flexShrink: 0 }}>
    <defs>
      <linearGradient id={`tm-gold-ingot-${uid}`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#fff6bf" />
        <stop offset="48%" stopColor="#f0bd42" />
        <stop offset="100%" stopColor="#a66c0e" />
      </linearGradient>
    </defs>
    {/* Golden Sycee Ingot (元寶) */}
    <ellipse cx="14" cy="8.6" rx="6.6" ry="4.4" fill={`url(#tm-gold-ingot-${uid})`} stroke="#6e4406" strokeWidth="1.2" />
    <path
      d="M2 10.6 Q5 5.2 9.5 8.4 Q14 11.6 18.5 8.4 Q23 5.2 26 10.6 Q23.5 19.2 14 20.2 Q4.5 19.2 2 10.6 Z"
      fill={`url(#tm-gold-ingot-${uid})`}
      stroke="#6e4406"
      strokeWidth="1.3"
      strokeLinejoin="round"
    />
    <path d="M7.5 13.7 Q14 16.4 20.5 13.7" stroke="#fff7cc" strokeWidth="1.2" strokeLinecap="round" opacity="0.78" />
  </svg>
);

const SilverSyceeIcon: React.FC<{ uid: string }> = ({ uid }) => (
  <svg width="21" height="17" viewBox="0 0 28 22" fill="none" aria-hidden="true" style={{ flexShrink: 0 }}>
    <defs>
      <linearGradient id={`tm-silver-ingot-${uid}`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#ffffff" />
        <stop offset="45%" stopColor="#d3e0ec" />
        <stop offset="100%" stopColor="#6f8398" />
      </linearGradient>
    </defs>
    {/* Silver Sycee Ingot (銀元寶) */}
    <ellipse cx="14" cy="8.6" rx="6.6" ry="4.4" fill={`url(#tm-silver-ingot-${uid})`} stroke="#3d4d5e" strokeWidth="1.2" />
    <path
      d="M2 10.6 Q5 5.2 9.5 8.4 Q14 11.6 18.5 8.4 Q23 5.2 26 10.6 Q23.5 19.2 14 20.2 Q4.5 19.2 2 10.6 Z"
      fill={`url(#tm-silver-ingot-${uid})`}
      stroke="#3d4d5e"
      strokeWidth="1.3"
      strokeLinejoin="round"
    />
    <path d="M7.5 13.7 Q14 16.4 20.5 13.7" stroke="#f7fbff" strokeWidth="1.25" strokeLinecap="round" opacity="0.86" />
  </svg>
);

const CopperCoinIcon: React.FC<{ uid: string }> = ({ uid }) => (
  <svg width="19" height="19" viewBox="0 0 24 24" fill="none" aria-hidden="true" style={{ flexShrink: 0 }}>
    <defs>
      <linearGradient id={`tm-copper-coin-${uid}`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#f2bf85" />
        <stop offset="50%" stopColor="#c97b3b" />
        <stop offset="100%" stopColor="#7a3f15" />
      </linearGradient>
      <mask id={`tm-coin-hole-${uid}`}>
        <rect x="0" y="0" width="24" height="24" fill="#ffffff" />
        <rect x="8.6" y="8.6" width="6.8" height="6.8" rx="0.8" fill="#000000" />
      </mask>
    </defs>
    {/* Traditional Ancient Chinese Square-Hole Copper Cash Coin (方孔錢) */}
    <g mask={`url(#tm-coin-hole-${uid})`}>
      <circle cx="12" cy="12" r="10.2" fill={`url(#tm-copper-coin-${uid})`} stroke="#54290c" strokeWidth="1.4" />
      <circle cx="12" cy="12" r="7.9" fill="none" stroke="#f7d5a8" strokeWidth="0.9" opacity="0.52" />
    </g>
    <rect x="8.6" y="8.6" width="6.8" height="6.8" rx="0.8" fill="none" stroke="#54290c" strokeWidth="1.2" />
  </svg>
);

/**
 * Tier-aware ancient Chinese currency capsule showing ONLY the highest non-zero unit:
 * - gold > 0: Golden Sycee Ingot (元寶) + "N ทอง"
 * - silver > 0: Silver Sycee Ingot (銀元寶) + "N เงิน"
 * - otherwise: Square-Hole Copper Cash Coin (方孔錢) + "N อีแปะ"
 * Full denomination breakdown is exposed via `title` tooltip and `aria-label`.
 */
export const CurrencyPill: React.FC<CurrencyPillProps> = ({
  amount,
  sublabel,
  onClick,
  className = '',
}) => {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const { gold, silver, cash, negative } = breakdownCurrency(amount);

  const tier: CurrencyTier = gold > 0 ? 'gold' : silver > 0 ? 'silver' : 'cash';
  const primaryValue = tier === 'gold' ? gold : tier === 'silver' ? silver : cash;
  const sign = negative && primaryValue > 0 ? '-' : '';
  const theme = TIER_THEMES[tier];
  const fullBreakdown = formatFullBreakdown(gold, silver, cash, negative);
  const displayText = `${sign}${primaryValue.toLocaleString('th-TH')}`;

  const capsuleStyle: React.CSSProperties = {
    background: theme.background,
    borderColor: theme.borderColor,
    boxShadow: theme.shadow,
    color: theme.textColor,
    cursor: onClick ? 'pointer' : 'default',
    font: 'inherit',
  };

  const inner = (
    <>
      {tier === 'gold' && <GoldSyceeIcon uid={uid} />}
      {tier === 'silver' && <SilverSyceeIcon uid={uid} />}
      {tier === 'cash' && <CopperCoinIcon uid={uid} />}
      <span className="tm-currency-values">
        <span className="tm-currency-seg" style={{ color: theme.textColor }}>
          <strong>{displayText}</strong>{' '}
          <small>{theme.unit}</small>
        </span>
      </span>
    </>
  );

  return (
    <div className={`tm-currency-stack ${className}`.trim()}>
      {onClick ? (
        <button
          type="button"
          className={`tm-currency-capsule tm-currency-tier-${tier}`}
          style={capsuleStyle}
          title={fullBreakdown}
          aria-label={`ทรัพย์สิน ${displayText} ${theme.unit} (${fullBreakdown})`}
          onClick={onClick}
        >
          {inner}
        </button>
      ) : (
        <div
          className={`tm-currency-capsule tm-currency-tier-${tier}`}
          style={capsuleStyle}
          title={fullBreakdown}
          aria-label={`ทรัพย์สิน ${displayText} ${theme.unit} (${fullBreakdown})`}
        >
          {inner}
        </div>
      )}
      {sublabel && <div className="tm-currency-sub">{sublabel}</div>}
    </div>
  );
};
