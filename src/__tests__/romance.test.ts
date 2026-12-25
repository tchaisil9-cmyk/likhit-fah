import { describe, expect, it } from 'vitest';
import {
  BETROTHAL_ITEMS,
  WEDDING_TIERS,
  createNewGame,
  doRomanceAction,
  getNpcRelationLabelTh,
  meetNewCrush,
} from '../engine';
import { createSeededRng } from '../utils/rng';

describe('romance progression system (คนคุย → คนรัก → คู่หมั้น → แต่งงาน)', () => {
  it('progresses cleanly through all stages with betrothal gift and prenup wedding', () => {
    const rng = createSeededRng(777);
    let state = createNewGame({ gender: 'male', originId: 'orphan', rng });
    state = {
      ...state,
      silver: 100000,
      character: { ...state.character, age: 22 },
      stats: { ...state.stats, charisma: 90 },
    };

    // 1. Meet crush (คนคุย)
    const met = meetNewCrush(state, rng);
    expect(met.ok).toBe(true);
    state = met.state;
    const crush = state.npcs.find((n) => n.relation === 'crush');
    expect(crush).toBeDefined();
    expect(getNpcRelationLabelTh(crush!, 22)).toBe('คนคุย');

    // Boost romance via letter + compliment + date
    let res = doRomanceAction(state, crush!.id, 'letter', { rng });
    expect(res.ok).toBe(true);
    state = res.state;
    res = doRomanceAction(state, crush!.id, 'date', { rng });
    expect(res.ok).toBe(true);
    state = res.state;

    // 2. Ask to date (คนคุย → คนรัก)
    state = {
      ...state,
      npcs: state.npcs.map((n) => (n.id === crush!.id ? { ...n, affinity: 85, romance: 90 } : n)),
    };
    res = doRomanceAction(state, crush!.id, 'ask_date', { rng: () => 0.1 });
    expect(res.ok).toBe(true);
    state = res.state;
    let lover = state.npcs.find((n) => n.id === crush!.id)!;
    expect(lover.relation).toBe('lover');
    expect(lover.romanceStage).toBe('dating');
    expect(getNpcRelationLabelTh(lover, 22)).toBe('คนรัก');

    // 3. Propose engagement with phoenix bracelet (คนรัก → คู่หมั้น)
    res = doRomanceAction(state, lover.id, 'propose', {
      betrothalId: 'phoenix_bracelet',
      rng: () => 0.05,
    });
    expect(res.ok).toBe(true);
    state = res.state;
    lover = state.npcs.find((n) => n.id === lover.id)!;
    expect(lover.romanceStage).toBe('engaged');
    expect(lover.betrothalItem).toBe(BETROTHAL_ITEMS[2].name);
    expect(getNpcRelationLabelTh(lover, 22)).toBe('คู่หมั้น');

    // 4. Grand wedding with prenup (คู่หมั้น → แต่งงาน)
    const beforeSilver = state.silver;
    res = doRomanceAction(state, lover.id, 'wed', {
      weddingTierId: 'grand',
      withPrenup: true,
      rng,
    });
    expect(res.ok).toBe(true);
    state = res.state;
    const spouse = state.npcs.find((n) => n.id === lover.id)!;
    expect(spouse.relation).toBe('spouse');
    expect(spouse.romanceStage).toBe('married');
    expect(spouse.hasPrenup).toBe(true);
    expect(state.silver).toBe(beforeSilver - WEDDING_TIERS[2].cost);
    expect(getNpcRelationLabelTh(spouse, 22)).toBe('คู่แต่งงาน');

    // 5. Divorce with prenup charges small fee only (<= 1000)
    const silverBeforeDivorce = state.silver;
    res = doRomanceAction(state, spouse.id, 'breakup', { rng });
    expect(res.ok).toBe(true);
    expect(silverBeforeDivorce - res.state.silver).toBeLessThanOrEqual(1000);
    expect(res.state.npcs.find((n) => n.id === spouse.id)?.relation).toBe('rival');
  });

  it('blocks crush meeting under age 14 and caps crushes at 4', () => {
    const rng = createSeededRng(888);
    let state = createNewGame({ gender: 'female', originId: 'orphan', rng });
    expect(meetNewCrush(state, rng).ok).toBe(false);

    state = { ...state, character: { ...state.character, age: 18 } };
    for (let i = 0; i < 4; i++) {
      state = { ...state, yearlyActionCounts: {} };
      const r = meetNewCrush(state, rng);
      expect(r.ok).toBe(true);
      state = r.state;
    }
    state = { ...state, yearlyActionCounts: {} };
    expect(meetNewCrush(state, rng).ok).toBe(false);
  });
});
