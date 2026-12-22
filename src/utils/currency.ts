import type { Currency } from '../types/game';

/** 1,000 อีแปะ = 1 ตำลึงเงิน */
export const CASH_PER_SILVER_TAEL = 1000;
/** 10 ตำลึงเงิน = 1 ตำลึงทอง (= 10,000 อีแปะ) */
export const SILVER_PER_GOLD_TAEL = 10;
export const CASH_PER_GOLD_TAEL = CASH_PER_SILVER_TAEL * SILVER_PER_GOLD_TAEL;

export interface BrokenDownCurrency {
  gold: number;
  silver: number;
  cash: number;
  negative: boolean;
}

export function breakdownCurrency(amount: Currency): BrokenDownCurrency {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  const negative = safe < 0;
  const abs = Math.abs(safe);
  const gold = Math.floor(abs / CASH_PER_GOLD_TAEL);
  const remAfterGold = abs % CASH_PER_GOLD_TAEL;
  const silver = Math.floor(remAfterGold / CASH_PER_SILVER_TAEL);
  const cash = remAfterGold % CASH_PER_SILVER_TAEL;
  return { gold, silver, cash, negative };
}

export function toCash(gold = 0, silver = 0, cash = 0): Currency {
  return Math.round(
    gold * CASH_PER_GOLD_TAEL + silver * CASH_PER_SILVER_TAEL + cash,
  );
}

/**
 * Format อีแปะ into ancient Chinese Thai denominations:
 * e.g. 23,450 -> "2 ตำลึงทอง 3 ตำลึงเงิน 450 อีแปะ"
 */
export function formatCurrency(
  amount: Currency,
  options?: { compact?: boolean; signed?: boolean },
): string {
  const { gold, silver, cash, negative } = breakdownCurrency(amount);
  const sign = negative ? '-' : options?.signed && amount > 0 ? '+' : '';

  if (gold === 0 && silver === 0 && cash === 0) {
    return '0 อีแปะ';
  }

  if (options?.compact) {
    if (gold > 0) {
      if (silver > 0 && gold < 100) {
        return `${sign}${gold.toLocaleString('en-US')}.${silver} ตำลึงทอง`;
      }
      return `${sign}${gold.toLocaleString('en-US')} ตำลึงทอง`;
    }
    if (silver > 0) {
      return `${sign}${silver.toLocaleString('en-US')} ตำลึงเงิน`;
    }
    return `${sign}${cash.toLocaleString('en-US')} อีแปะ`;
  }

  const parts: string[] = [];
  if (gold > 0) parts.push(`${gold.toLocaleString('en-US')} ตำลึงทอง`);
  if (silver > 0) parts.push(`${silver.toLocaleString('en-US')} ตำลึงเงิน`);
  if (cash > 0) parts.push(`${cash.toLocaleString('en-US')} อีแปะ`);
  return `${sign}${parts.join(' ')}`;
}

/** Short label focusing on silver taels (common in Wuxia dialogue). */
export function formatSilverTaels(amount: Currency): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  const taels = safe / CASH_PER_SILVER_TAEL;
  if (Math.abs(safe) < CASH_PER_SILVER_TAEL) {
    return `${safe.toLocaleString('en-US')} อีแปะ`;
  }
  const formatted = Number.isInteger(taels)
    ? taels.toLocaleString('en-US')
    : taels.toFixed(1);
  return `${formatted} ตำลึงเงิน`;
}

/** Format signed delta for floating toast or button hints. */
export function formatCurrencyDelta(delta: Currency): string {
  return formatCurrency(delta, { compact: true, signed: true });
}
