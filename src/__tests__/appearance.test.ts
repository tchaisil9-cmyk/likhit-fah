import { describe, expect, it } from 'vitest';
import {
  blendHexColors,
  computeAging,
  getLifeStage,
  inheritAppearance,
  randomAppearance,
  resolveExpression,
  resolveWardrobe,
  shouldShowBeard,
} from '../engine/appearance';
import { createNewGame } from '../engine/characterFactory';
import { createSeededRng } from '../utils/rng';
import type { OriginId } from '../types/game';

const HEX_RE = /^#[0-9a-f]{6}$/i;

describe('appearance & genetics engine', () => {
  it('generates valid AppearanceDNA for all origins and both genders', () => {
    const origins: OriginId[] = [
      'peasant',
      'merchant',
      'scholar',
      'official',
      'orphan',
      'martial_clan',
    ];
    const rng = createSeededRng(101);
    for (const origin of origins) {
      for (const gender of ['male', 'female'] as const) {
        const dna = randomAppearance(gender, origin, rng);
        expect(dna.skinTone).toMatch(HEX_RE);
        expect(dna.hairColor).toMatch(HEX_RE);
        expect(dna.robeColor).toMatch(HEX_RE);
        expect(dna.robeTrimColor).toMatch(HEX_RE);
        expect(dna.overrideRobe).toBe('auto');
        if (gender === 'female') {
          expect(dna.beardStyle).toBe('none');
        }
      }
    }
  });

  it('blends hex colors accurately', () => {
    expect(blendHexColors('#000000', '#ffffff', 0)).toBe('#000000');
    expect(blendHexColors('#000000', '#ffffff', 1)).toBe('#ffffff');
    expect(blendHexColors('#000000', '#ffffff', 0.5)).toBe('#808080');
    expect(blendHexColors('#invalid', '#ffffff', 0)).toBe('#282420');
  });

  it('inherits genetic features from both parents without passing traumatic scars', () => {
    const rng = createSeededRng(42);
    const father = randomAppearance('male', 'official', rng);
    const mother = randomAppearance('female', 'scholar', rng);
    father.faceShape = 'noble';
    mother.faceShape = 'oval';
    father.skinTone = '#f4e2ce';
    mother.skinTone = '#c49164';
    father.markStyle = 'cheek_scar';
    mother.markStyle = 'beauty_mole';

    let inheritedFaceCount = 0;
    let scarCount = 0;
    for (let i = 0; i < 60; i++) {
      const child = inheritAppearance(father, mother, i % 2 === 0 ? 'male' : 'female', rng);
      expect(child.skinTone).toMatch(HEX_RE);
      expect(child.hairColor).toMatch(HEX_RE);
      if (child.faceShape === 'noble' || child.faceShape === 'oval') {
        inheritedFaceCount++;
      }
      if (child.markStyle === 'cheek_scar' || child.markStyle === 'brow_scar' || child.markStyle === 'burn_mark') {
        scarCount++;
      }
      // Skin tone R channel should be between mother (#c4 = 196) and father (#f4 = 244)
      const r = parseInt(child.skinTone.slice(1, 3), 16);
      expect(r).toBeGreaterThanOrEqual(196);
      expect(r).toBeLessThanOrEqual(244);
    }

    expect(inheritedFaceCount).toBeGreaterThan(35);
    expect(scarCount).toBe(0);
  });

  it('resolves auto wardrobe correctly for peasant, scholar, official, general, sect, emperor, empress, inner palace, prisoner, and disguised female', () => {
    const rng = createSeededRng(7);

    // Peasant
    const peasant = createNewGame({ originId: 'peasant', gender: 'male', rng });
    expect(resolveWardrobe(peasant).preset).toBe('peasant');

    // Scholar (exam rank)
    const scholar = createNewGame({ originId: 'scholar', gender: 'male', rng });
    scholar.court.examRank = 'xiucai';
    const scholarW = resolveWardrobe(scholar);
    expect(scholarW.preset).toBe('scholar');
    expect(scholarW.hat).toBe('scholar_cap');

    // Civil official high/mid/low
    const offLow = createNewGame({ originId: 'scholar', gender: 'male', rng });
    offLow.court.track = 'civil';
    offLow.court.officeRank = 8;
    expect(resolveWardrobe(offLow).preset).toBe('official_low');
    expect(resolveWardrobe(offLow).hat).toBe('official_wing_hat');

    const offMid = { ...offLow, court: { ...offLow.court, officeRank: 5 } };
    expect(resolveWardrobe(offMid).preset).toBe('official_mid');

    const offHigh = { ...offLow, court: { ...offLow.court, officeRank: 2 } };
    expect(resolveWardrobe(offHigh).preset).toBe('official_high');

    // Military general
    const general = { ...offLow, court: { ...offLow.court, track: 'military' as const, officeRank: 3 } };
    expect(resolveWardrobe(general).preset).toBe('military_general');
    expect(resolveWardrobe(general).hat).toBe('general_helm');

    // Sects (righteous / unorthodox / wandering)
    const sectState = createNewGame({ originId: 'martial_clan', gender: 'male', rng });
    sectState.jianghu.sectId = 'qingyun_sword';
    expect(resolveWardrobe(sectState).preset).toBe('sect_righteous');
    sectState.jianghu.sectId = 'blood_lotus';
    expect(resolveWardrobe(sectState).preset).toBe('sect_unorthodox');
    sectState.jianghu.sectId = 'wandering_gourd';
    expect(resolveWardrobe(sectState).preset).toBe('sect_wandering');

    // Emperor & Empress (player dynasty / crowned rebel)
    const emperor = createNewGame({ originId: 'official', gender: 'male', rng });
    emperor.dynasty.isPlayerDynasty = true;
    emperor.court.officeRank = -1;
    expect(resolveWardrobe(emperor).preset).toBe('emperor');
    expect(resolveWardrobe(emperor).hat).toBe('imperial_crown');

    const empressRuler = createNewGame({ originId: 'official', gender: 'female', rng });
    empressRuler.underworld.rebellionStage = 'crowned';
    expect(resolveWardrobe(empressRuler).preset).toBe('empress');
    expect(resolveWardrobe(empressRuler).hat).toBe('empress_coronet');

    // Female inner palace
    const palace = createNewGame({ originId: 'official', gender: 'female', rng });
    palace.court.innerPalaceRank = 1;
    expect(resolveWardrobe(palace).preset).toBe('palace_maid');
    palace.court.innerPalaceRank = 3;
    expect(resolveWardrobe(palace).preset).toBe('concubine');
    palace.court.innerPalaceRank = 4;
    expect(resolveWardrobe(palace).preset).toBe('empress');

    // Disguised female -> scholar robe & male topknot/scholar_bun
    const disguised = createNewGame({ originId: 'scholar', gender: 'female', rng });
    disguised.court.disguisedAsMale = true;
    const dw = resolveWardrobe(disguised);
    expect(dw.isDisguised).toBe(true);
    expect(dw.preset).toBe('scholar');
    expect(dw.effectiveHairStyle).toBe('topknot');
    disguised.court.examRank = 'juren';
    expect(resolveWardrobe(disguised).effectiveHairStyle).toBe('scholar_bun');

    // Prisoner overrides all
    emperor.underworld.inPrisonYears = 2;
    expect(resolveWardrobe(emperor).preset).toBe('prisoner');
  });

  it('computes aging wrinkles, graying hair, expressions, life stages, and beard rules', () => {
    const young = computeAging(18, '#1b1a18');
    expect(young.wrinkleLevel).toBe(0);
    expect(young.grayRatio).toBe(0);
    expect(young.effectiveHairColor).toBe('#1b1a18');

    const mid = computeAging(45, '#1b1a18');
    expect(mid.wrinkleLevel).toBe(1);
    expect(mid.grayRatio).toBeGreaterThan(0);

    const old = computeAging(60, '#1b1a18');
    expect(old.wrinkleLevel).toBe(2);
    expect(old.grayRatio).toBeGreaterThan(mid.grayRatio);

    const elder = computeAging(78, '#1b1a18');
    expect(elder.wrinkleLevel).toBe(3);
    expect(elder.grayRatio).toBe(0.95);
    expect(elder.effectiveHairColor).toMatch(HEX_RE);
    expect(elder.effectiveBeardColor).toMatch(HEX_RE);

    expect(resolveExpression({ health: 80, mind: 60 }, false, 'danger')).toBe('shocked');
    expect(resolveExpression({ health: 20, mind: 60 }, false)).toBe('injured');
    expect(resolveExpression({ health: 40, mind: 60 }, true)).toBe('injured');
    expect(resolveExpression({ health: 80, mind: 60 }, false, 'bad')).toBe('angry');
    expect(resolveExpression({ health: 80, mind: 60 }, false, 'good')).toBe('happy');
    expect(resolveExpression({ health: 80, mind: 85 }, false)).toBe('calm');
    expect(resolveExpression({ health: 80, mind: 20 }, false)).toBe('sad');
    expect(resolveExpression({ health: 80, mind: 55 }, false)).toBe('calm');

    expect(getLifeStage(0)).toBe('childhood');
    expect(getLifeStage(11)).toBe('childhood');
    expect(getLifeStage(12)).toBe('youth');
    expect(getLifeStage(25)).toBe('prime');
    expect(getLifeStage(45)).toBe('middle');
    expect(getLifeStage(70)).toBe('elder');

    expect(shouldShowBeard('male', 16, 'scholar_beard', false)).toBe(false);
    expect(shouldShowBeard('male', 30, 'scholar_beard', false)).toBe(true);
    expect(shouldShowBeard('male', 30, 'none', false)).toBe(false);
    expect(shouldShowBeard('female', 30, 'scholar_beard', false)).toBe(false);
    expect(shouldShowBeard('female', 30, 'scholar_beard', true)).toBe(false);
  });
});
