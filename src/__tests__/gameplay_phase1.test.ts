import { describe, expect, it } from 'vitest';
import { BUSINESS_LIST, PROPERTY_LIST } from '../data/commerce';
import {
  advanceYear,
  claimAllQuestRewards,
  claimQuestReward,
  createNewGame,
  fundGrandProject,
  getActiveQuests,
  getActivityRemaining,
  getAnnualLivingCost,
  getClaimableQuestCount,
  GRAND_PROJECTS,
  openBusiness,
} from '../engine';
import { createSeededRng } from '../utils/rng';

describe('phase 1 gameplay: economy balance, quest rewards & grand projects', () => {
  it('keeps business ROI balanced (14%-20%/yr) and scales upkeep with level and property value', () => {
    for (const biz of BUSINESS_LIST) {
      const roi = biz.baseProfit / biz.baseCost;
      expect(roi).toBeGreaterThanOrEqual(0.14);
      expect(roi).toBeLessThanOrEqual(0.2);
    }
    for (const prop of PROPERTY_LIST) {
      expect(prop.yearlyYield / prop.baseValue).toBeLessThanOrEqual(0.1);
    }

    const rng = createSeededRng(701);
    const s = createNewGame({ originId: 'merchant', rng });
    s.character.age = 30;
    const costLv1 = getAnnualLivingCost({
      ...s,
      businesses: [
        {
          id: 'b1',
          type: 'inn',
          name: 'โรงเตี๊ยมทดสอบ',
          regionId: 'capital',
          level: 1,
          capital: 28000,
          managerName: 'จาง',
          managerHonesty: 90,
          yearlyProfitBase: 4200,
          morale: 80,
        },
      ],
    });
    const costLv4 = getAnnualLivingCost({
      ...s,
      businesses: [
        {
          id: 'b1',
          type: 'inn',
          name: 'โรงเตี๊ยมทดสอบ',
          regionId: 'capital',
          level: 4,
          capital: 100000,
          managerName: 'จาง',
          managerHonesty: 90,
          yearlyProfitBase: 4200,
          morale: 80,
        },
      ],
    });
    expect(costLv4).toBeGreaterThan(costLv1);

    const mansionCost = getAnnualLivingCost({
      ...s,
      properties: [
        {
          id: 'p1',
          type: 'mansion',
          name: 'จวนหลวง',
          regionId: 'capital',
          value: 280000,
          yearlyYield: 8500,
        },
      ],
    });
    expect(mansionCost).toBeGreaterThanOrEqual(4200);
  });

  it('applies progressive wealth surtax on very high annual income', () => {
    const rng = createSeededRng(702);
    const s = createNewGame({ originId: 'merchant', rng });
    s.character.age = 35;
    s.silver = 0;
    s.dynasty.mood = 'prosperous';
    s.businesses = [
      {
        id: 'b_big',
        type: 'pawnshop',
        name: 'หอเงินตราใหญ่',
        regionId: 'capital',
        level: 5,
        capital: 500000,
        managerName: 'หลี่',
        managerHonesty: 100,
        yearlyProfitBase: 100000,
        morale: 95,
      },
    ];
    const next = advanceYear(s, { skipEvent: true, rng });
    const summaryLog = next.logs.find((l) => l.title?.startsWith('สรุปบัญชีปีที่'));
    expect(summaryLog?.text).toContain('ภาษีมั่งคั่ง');
  });

  it('supports claiming individual and all quest rewards safely without duplicates', () => {
    const rng = createSeededRng(703);
    let s = createNewGame({ originId: 'scholar', rng });
    s.character.age = 24;
    s.silver = 150000;
    s.stats.karma = 70;
    const bizRes = openBusiness(s, 'inn', rng);
    expect(bizRes.ok).toBe(true);
    s = bizRes.state;

    // Incomplete quest fails
    expect(claimQuestReward(s, 'q_adult_qi', rng).ok).toBe(false);

    const claimableBefore = getClaimableQuestCount(s);
    expect(claimableBefore).toBeGreaterThanOrEqual(3); // wealth, business, karma

    const silverBefore = s.silver;
    const single = claimQuestReward(s, 'q_adult_business', rng);
    expect(single.ok).toBe(true);
    expect(single.state.silver).toBe(silverBefore + 18000);
    // Duplicate claim fails
    expect(claimQuestReward(single.state, 'q_adult_business', rng).ok).toBe(false);

    const all = claimAllQuestRewards(single.state, rng);
    expect(all.ok).toBe(true);
    expect(getClaimableQuestCount(all.state)).toBe(0);
    expect(claimAllQuestRewards(all.state, rng).ok).toBe(false);

    const doneQuests = getActiveQuests(all.state).filter((q) => q.completed);
    expect(doneQuests.every((q) => q.claimed)).toBe(true);
  });

  it('supports late-game grand projects with age gates, yearly quota, and oncePerLife locks', () => {
    const rng = createSeededRng(704);
    let s = createNewGame({ originId: 'merchant', rng });
    s.silver = 2000000;

    // Blocked while young
    s.character.age = 15;
    expect(fundGrandProject(s, 'relief_granary', rng).ok).toBe(false);

    // Works at adult age
    s.character.age = 30;
    expect(getActivityRemaining(s, 'grand_project')).toBe(2);
    const p1 = fundGrandProject(s, 'clan_academy', rng);
    expect(p1.ok).toBe(true);
    expect(p1.state.storyFlags.proj_clan_academy).toBe(true);
    // Cannot build oncePerLife project twice
    expect(fundGrandProject(p1.state, 'clan_academy', rng).ok).toBe(false);

    // Repeatable project consumes 2nd yearly quota
    const p2 = fundGrandProject(p1.state, 'relief_granary', rng);
    expect(p2.ok).toBe(true);
    expect(getActivityRemaining(p2.state, 'grand_project')).toBe(0);
    expect(fundGrandProject(p2.state, 'frontier_supply', rng).ok).toBe(false);

    // All defined projects have unique IDs and positive cost
    expect(new Set(GRAND_PROJECTS.map((p) => p.id)).size).toBe(GRAND_PROJECTS.length);
    for (const p of GRAND_PROJECTS) {
      expect(p.cost).toBeGreaterThan(0);
    }
  });
});
