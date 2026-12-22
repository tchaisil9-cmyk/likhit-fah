import { describe, expect, it } from 'vitest';
import {
  CASH_PER_GOLD_TAEL,
  CASH_PER_SILVER_TAEL,
  SILVER_PER_GOLD_TAEL,
  breakdownCurrency,
  formatCurrency,
  formatCurrencyDelta,
  formatSilverTaels,
  toCash,
} from '../utils/currency';

describe('currency utilities (อีแปะ / ตำลึงเงิน / ตำลึงทอง)', () => {
  it('defines consistent ancient Chinese denomination ratios', () => {
    expect(CASH_PER_SILVER_TAEL).toBe(1000);
    expect(SILVER_PER_GOLD_TAEL).toBe(10);
    expect(CASH_PER_GOLD_TAEL).toBe(10000);
  });

  it('converts gold/silver/cash to อีแปะ and breaks down accurately', () => {
    expect(toCash(0, 0, 0)).toBe(0);
    expect(toCash(0, 1, 0)).toBe(1000);
    expect(toCash(1, 0, 0)).toBe(10000);
    expect(toCash(2, 3, 450)).toBe(23450);

    expect(breakdownCurrency(0)).toEqual({
      gold: 0,
      silver: 0,
      cash: 0,
      negative: false,
    });
    expect(breakdownCurrency(23450)).toEqual({
      gold: 2,
      silver: 3,
      cash: 450,
      negative: false,
    });
    expect(breakdownCurrency(-15250)).toEqual({
      gold: 1,
      silver: 5,
      cash: 250,
      negative: true,
    });
    expect(breakdownCurrency(Number.NaN)).toEqual({
      gold: 0,
      silver: 0,
      cash: 0,
      negative: false,
    });
    expect(breakdownCurrency(Number.POSITIVE_INFINITY)).toEqual({
      gold: 0,
      silver: 0,
      cash: 0,
      negative: false,
    });
  });

  it('formats full Thai currency labels accurately', () => {
    expect(formatCurrency(0)).toBe('0 อีแปะ');
    expect(formatCurrency(450)).toBe('450 อีแปะ');
    expect(formatCurrency(3000)).toBe('3 ตำลึงเงิน');
    expect(formatCurrency(20000)).toBe('2 ตำลึงทอง');
    expect(formatCurrency(23450)).toBe('2 ตำลึงทอง 3 ตำลึงเงิน 450 อีแปะ');
    expect(formatCurrency(-12050)).toBe('-1 ตำลึงทอง 2 ตำลึงเงิน 50 อีแปะ');
    expect(formatCurrency(5000, { signed: true })).toBe('+5 ตำลึงเงิน');
    expect(formatCurrency(0, { signed: true })).toBe('0 อีแปะ');
  });

  it('formats compact Thai currency and signed deltas cleanly', () => {
    expect(formatCurrency(23450, { compact: true })).toBe('2.3 ตำลึงทอง');
    expect(formatCurrency(20000, { compact: true })).toBe('2 ตำลึงทอง');
    expect(formatCurrency(1250000, { compact: true })).toBe('125 ตำลึงทอง');
    expect(formatCurrency(4500, { compact: true })).toBe('4 ตำลึงเงิน');
    expect(formatCurrency(320, { compact: true })).toBe('320 อีแปะ');

    expect(formatCurrencyDelta(15000)).toBe('+1.5 ตำลึงทอง');
    expect(formatCurrencyDelta(-3000)).toBe('-3 ตำลึงเงิน');
    expect(formatCurrencyDelta(0)).toBe('0 อีแปะ');
  });

  it('formats silver taels nicely for dialogue', () => {
    expect(formatSilverTaels(0)).toBe('0 อีแปะ');
    expect(formatSilverTaels(850)).toBe('850 อีแปะ');
    expect(formatSilverTaels(5000)).toBe('5 ตำลึงเงิน');
    expect(formatSilverTaels(2500)).toBe('2.5 ตำลึงเงิน');
    expect(formatSilverTaels(Number.NaN)).toBe('0 อีแปะ');
  });

  it('never leaks undefined/NaN across wide range of values', () => {
    for (const amount of [-999999, -1, 0, 1, 999, 1000, 9999, 10000, 500000, 12345678]) {
      const full = formatCurrency(amount);
      const compact = formatCurrency(amount, { compact: true, signed: true });
      const taels = formatSilverTaels(amount);
      for (const s of [full, compact, taels]) {
        expect(s).not.toMatch(/undefined|NaN|null/i);
        expect(s.length).toBeGreaterThan(0);
      }
    }
  });
});
