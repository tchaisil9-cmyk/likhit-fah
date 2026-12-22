import { describe, expect, it } from 'vitest';
import {
  ALL_EVENTS,
  CHAIN_EVENTS,
  CHILDHOOD_EVENTS,
  STORY_CHAIN_IDS,
} from '../data/events';
import { ILLNESSES } from '../data/health';
import { DUEL_OPPONENT_MAP, MANUAL_MAP, SECTS } from '../data/martial';
import { REGIONS } from '../data/regions';
import { HEIRLOOM_MAP } from '../data/titles';
import {
  applyEventChoice,
  continueAsHeir,
  createChildNpc,
  createNewGame,
  interpolateThaiText,
  isEventEligible,
  resolveEvent,
} from '../engine';
import { createSeededRng } from '../utils/rng';

describe('eventEngine & narrative event corpus (120+ events, 15+ chains)', () => {
  it('contains 120+ unique events and 15+ story chains with zero duplicate IDs', () => {
    expect(ALL_EVENTS.length).toBeGreaterThanOrEqual(120);
    expect(STORY_CHAIN_IDS.length).toBeGreaterThanOrEqual(15);
    expect(CHAIN_EVENTS.length).toBeGreaterThanOrEqual(15);

    const ids = ALL_EVENTS.map((e) => e.id);
    const uniqueIds = new Set(ids);
    expect(uniqueIds.size).toBe(ids.length);
  });

  it('has ZERO raw placeholder leaks, undefined/NaN strings, or invalid ID references across all events', () => {
    const rng = createSeededRng(111);
    const state = createNewGame({ originId: 'official', surname: 'เฉิน', givenName: 'อี้', rng });
    state.character.age = 24;
    state.silver = 500000;

    const badTokenRe = /\{[a-zA-Z0-9_]*\}|undefined|NaN|\[object Object\]/i;

    for (const ev of ALL_EVENTS) {
      expect(ev.title.trim().length).toBeGreaterThan(0);
      expect(ev.narrative.trim().length).toBeGreaterThan(0);
      expect(ev.choices.length).toBeGreaterThanOrEqual(1);

      const resolved = resolveEvent(ev, state);
      expect(resolved.title).not.toMatch(badTokenRe);
      expect(resolved.narrative).not.toMatch(badTokenRe);

      // Verify requirement cross-references
      if (ev.requirements?.regions) {
        for (const rid of ev.requirements.regions) {
          expect(REGIONS[rid]).toBeDefined();
        }
      }
      if (ev.requirements?.sectIds) {
        for (const sid of ev.requirements.sectIds) {
          expect(SECTS[sid]).toBeDefined();
        }
      }
      if (ev.requirements?.hasCondition) {
        expect(ILLNESSES[ev.requirements.hasCondition]).toBeDefined();
      }

      for (const ch of resolved.choices) {
        expect(ch.label.trim().length).toBeGreaterThan(0);
        expect(ch.label).not.toMatch(badTokenRe);
        if (ch.hint) expect(ch.hint).not.toMatch(badTokenRe);
        if (ch.disabledReason) expect(ch.disabledReason).not.toMatch(badTokenRe);

        const raw = ch.rawChoice;
        expect(raw.resultText).not.toMatch(badTokenRe);
        if (raw.statCheck) {
          expect(raw.statCheck.successText).not.toMatch(badTokenRe);
          expect(raw.statCheck.failText).not.toMatch(badTokenRe);
        }

        // Cross-check effect IDs
        const effects = [
          raw.effect,
          raw.statCheck?.successEffect,
          raw.statCheck?.failEffect,
        ].filter(Boolean);
        for (const eff of effects) {
          if (eff!.addCondition) expect(ILLNESSES[eff!.addCondition]).toBeDefined();
          if (eff!.cureCondition) expect(ILLNESSES[eff!.cureCondition]).toBeDefined();
          if (eff!.addManualId) expect(MANUAL_MAP[eff!.addManualId]).toBeDefined();
          if (eff!.addHeirloomId) expect(HEIRLOOM_MAP[eff!.addHeirloomId]).toBeDefined();
          if (eff!.joinSectId) expect(SECTS[eff!.joinSectId]).toBeDefined();
          if (eff!.moveRegion) expect(REGIONS[eff!.moveRegion]).toBeDefined();
          if (eff!.triggerMinigame?.opponentId) {
            expect(DUEL_OPPONENT_MAP[eff!.triggerMinigame.opponentId]).toBeDefined();
          }
        }
      }
    }
  });

  it('protects childhood events from unfair instant deathCause', () => {
    expect(CHILDHOOD_EVENTS.length).toBeGreaterThanOrEqual(15);
    for (const ev of CHILDHOOD_EVENTS) {
      for (const ch of ev.choices) {
        expect(ch.effect.deathCause).toBeUndefined();
        expect(ch.statCheck?.successEffect.deathCause).toBeUndefined();
        expect(ch.statCheck?.failEffect.deathCause).toBeUndefined();
      }
    }
  });

  it('interpolates supported tokens and strips unknown tokens safely', () => {
    const rng = createSeededRng(222);
    const state = createNewGame({ originId: 'scholar', surname: 'หวัง', givenName: 'หลี่', rng });
    state.jianghu.sectId = 'qingyun_sword';
    const text = interpolateThaiText(
      'เจ้า{playerName} แห่ง{regionName} {unknown_key_here} สังกัด{sectName} วัย {age} ปี',
      state,
    );
    expect(text).toContain('หวังหลี่');
    expect(text).toContain(REGIONS[state.character.regionId].name);
    expect(text).toContain(SECTS.qingyun_sword.name);
    expect(text).not.toMatch(/\{|\}|unknown_key_here/);
  });

  it('applies NPC memory flags and carries cross-generation vendetta/favor flags to heirs', () => {
    const rng = createSeededRng(333);
    let state = createNewGame({ originId: 'official', surname: 'ซ่ง', givenName: 'เหอ', rng });
    state.character.age = 35;
    state.storyFlags.clan_saved_village = true;
    state.storyFlags.vendetta_old_minister = true;
    state.storyFlags.temp_personal_flag = true;
    state.jianghu.vendettas = ['vendetta_blood_lotus'];

    const child = createChildNpc(state, null, 'female', rng);
    child.age = 18;
    state.npcs.push(child);

    // Trigger a synthetic event setting NPC memory flag
    state.activeEvent = resolveEvent(
      {
        id: 'test_mem_event',
        category: 'clan',
        title: 'ทดสอบความทรงจำ',
        narrative: 'เหตุการณ์ทดสอบความทรงจำ',
        weight: 10,
        choices: [
          {
            id: 'save',
            label: 'ช่วยชีวิต',
            resultText: 'ช่วยชีวิตสำเร็จ',
            effect: {
              addNpcMemory: { relation: 'child', flag: 'saved_life' },
            },
          },
        ],
      },
      state,
    );

    const applied = applyEventChoice(state, 'save', rng);
    state = applied.state;
    const savedChild = state.npcs.find((n) => n.id === child.id)!;
    expect(savedChild.memoryFlags).toContain('saved_life');

    // Add a rival with memory flag and verify persistence across generations
    state.npcs.push({
      id: 'rival_1',
      name: 'เสิ่นจง',
      gender: 'male',
      relation: 'rival',
      age: 40,
      alive: true,
      affinity: -80,
      stats: { health: 70, intellect: 60, charisma: 50, martial: 70 },
      roleTitle: 'ศัตรูตระกูล',
      traits: [],
      memoryFlags: ['humiliated'],
      appearance: state.appearance,
      regionId: state.character.regionId,
    });

    // Check isEventEligible honors requiredMemoryFlag
    expect(
      isEventEligible(
        {
          id: 'ev_need_mem',
          category: 'clan',
          title: 'แค้นเก่า',
          narrative: 'ศัตรูจำได้',
          weight: 5,
          requirements: { requiredMemoryFlag: 'humiliated' },
          choices: [{ id: 'ok', label: 'รับมือ', resultText: 'จบ', effect: {} }],
        },
        state,
      ),
    ).toBe(true);

    // Continue as heir -> verify clan_ & vendetta_ flags and rival memory persist, temp flag does not
    const nextGen = continueAsHeir(state, child.id, rng);
    expect(nextGen.generation).toBe(2);
    expect(nextGen.storyFlags.clan_saved_village).toBe(true);
    expect(nextGen.storyFlags.vendetta_old_minister).toBe(true);
    expect(nextGen.storyFlags.vendetta_inherited).toBe(true);
    expect(nextGen.storyFlags.temp_personal_flag).toBeUndefined();
    expect(nextGen.jianghu.vendettas).toContain('vendetta_blood_lotus');
    const carriedRival = nextGen.npcs.find((n) => n.id === 'rival_1');
    expect(carriedRival?.memoryFlags).toContain('humiliated');
  });
});
