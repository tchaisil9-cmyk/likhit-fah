import { describe, expect, it } from 'vitest';
import { EXAM_QUESTIONS } from '../data/court';
import * as minigames from '../engine/minigames';
import { createNewGame } from '../engine/characterFactory';
import { createSeededRng } from '../utils/rng';

describe('minigames state machines (ZERO skip / auto-resolve)', () => {
  it('exposes NO skip, auto-resolve, or instant-win helper functions', () => {
    const exportedKeys = Object.keys(minigames);
    for (const key of exportedKeys) {
      expect(key).not.toMatch(/skip|auto.?resolve|instant.?win|fast.?finish|bypass/i);
    }
  });

  it('has 40+ valid Imperial Exam questions with 4 Thai choices and valid correctIndex', () => {
    expect(EXAM_QUESTIONS.length).toBeGreaterThanOrEqual(40);
    const ids = new Set<string>();
    for (const q of EXAM_QUESTIONS) {
      expect(ids.has(q.id)).toBe(false);
      ids.add(q.id);
      expect(q.choices).toHaveLength(4);
      expect(q.correctIndex).toBeGreaterThanOrEqual(0);
      expect(q.correctIndex).toBeLessThanOrEqual(3);
      expect(q.question.trim().length).toBeGreaterThan(5);
      expect(q.explanation.trim().length).toBeGreaterThan(5);
      expect([1, 2, 3]).toContain(q.difficulty);
    }
  });

  it('runs Imperial Exam minigame interactively to pass and fail states with hints', () => {
    const rng = createSeededRng(10);
    let exam = minigames.startExamMinigame({
      tier: 'palace',
      questionPool: EXAM_QUESTIONS,
      intellect: 85,
      rng,
    });
    expect(exam.questions).toHaveLength(5);
    expect(exam.hintsRemaining).toBe(2);
    expect(exam.finished).toBe(false);

    // Use hint on Q1 -> removes 2 wrong answers at high intellect
    exam = minigames.useExamHint(exam, 85, rng);
    expect(exam.eliminatedOptions).toHaveLength(2);
    expect(exam.hintsRemaining).toBe(1);
    expect(exam.hintUsedForCurrent).toBe(true);

    // Cannot submit eliminated answer
    const beforeBlocked = exam;
    expect(minigames.submitExamAnswer(exam, exam.eliminatedOptions[0])).toBe(beforeBlocked);

    // Answer all 5 correctly -> pass
    for (let i = 0; i < 5; i++) {
      const q = exam.questions[exam.currentIndex];
      exam = minigames.submitExamAnswer(exam, q.correctIndex);
    }
    expect(exam.finished).toBe(true);
    expect(exam.passed).toBe(true);
    expect(exam.correctCount).toBe(5);

    // Answer all 5 wrong -> fail
    let failExam = minigames.startExamMinigame({
      tier: 'county',
      questionPool: EXAM_QUESTIONS,
      intellect: 30,
      rng,
    });
    for (let i = 0; i < 5; i++) {
      const q = failExam.questions[failExam.currentIndex];
      const wrongIdx = (q.correctIndex + 1) % 4;
      failExam = minigames.submitExamAnswer(failExam, wrongIdx);
    }
    expect(failExam.finished).toBe(true);
    expect(failExam.passed).toBe(false);
    expect(failExam.correctCount).toBe(0);
  });

  it('runs turn-based Duel minigame with counter triangle and Qi management', () => {
    const rng = createSeededRng(20);
    const state = createNewGame({ originId: 'martial_clan', gender: 'male', rng });
    state.stats.martial = 65;
    state.jianghu.qiRealm = 2;
    const player = minigames.createPlayerDuelFighter(state, {
      name: 'เพลงกระบี่เมฆคราม',
      duelAttackBonus: 8,
      duelDefenseBonus: 5,
    });
    const opponent = {
      name: 'ศิษย์สำนักอธรรม',
      title: 'มือกระบี่',
      hp: 100,
      maxHp: 100,
      qi: 40,
      maxQi: 80,
      attack: 26,
      defense: 14,
      qiRealm: 1 as const,
      techniqueName: null,
      appearance: state.appearance,
    };

    const duel = minigames.startDuelMinigame({
      title: 'ประลองยุทธ์',
      player,
      opponent,
      rewardSilver: 8000,
      rewardFame: 12,
    });

    // Triangle test: heavy beats defend
    const heavyVsDefend = minigames.resolveDuelTurn(duel, 'heavy', 'defend', () => 0.4);
    expect(heavyVsDefend.lastSlash).toBe('player');
    expect(heavyVsDefend.lastDamageToOpponent).toBeGreaterThan(heavyVsDefend.lastDamageToPlayer);

    // Qi attack consumes 25 Qi
    const qiBefore = duel.player.qi;
    const afterQi = minigames.resolveDuelTurn(duel, 'qi', 'defend', () => 0.4);
    expect(afterQi.player.qi).toBe(qiBefore - 25);

    // Low Qi falls back to defend safely
    const lowQiDuel = { ...duel, player: { ...duel.player, qi: 10 } };
    const afterLowQi = minigames.resolveDuelTurn(lowQiDuel, 'qi', 'heavy', () => 0.4);
    expect(afterLowQi.player.qi).toBeGreaterThan(10);

    // Complete duel naturally
    let live = duel;
    for (let r = 0; r < 15 && !live.finished; r++) {
      live = minigames.resolveDuelTurn(live, r % 2 === 0 ? 'qi' : 'heavy', 'defend', rng);
    }
    expect(live.finished).toBe(true);
    expect(live.log.length).toBeGreaterThanOrEqual(2);
  });

  it('runs Sic Bo Dice minigame with valid rolls, cheating detection, and cash-out', () => {
    const rng = createSeededRng(30);
    let dice = minigames.startDiceMinigame({
      betAmount: 6000,
      canDetectCheat: true,
      maxRounds: 5,
    });
    expect(dice.betAmount).toBe(6000);
    dice = minigames.setDiceBet(dice, 'small', 100);
    // Minimum bet clamped to 500 อีแปะ
    expect(dice.betAmount).toBe(500);
    expect(dice.selectedBet).toBe('small');

    // Cannot cash out before rolling at least 1 round
    expect(minigames.cashOutDiceSession(dice).finished).toBe(false);

    // Force a cheated roll via dealerCheated state and accuse with high detection
    dice = minigames.rollDiceRound(dice, rng);
    expect(dice.dice).not.toBeNull();
    for (const d of dice.dice!) {
      expect(d).toBeGreaterThanOrEqual(1);
      expect(d).toBeLessThanOrEqual(6);
    }

    const cheatedState = { ...dice, dealerCheated: true, canDetectCheat: true, finished: false };
    const caught = minigames.accuseDiceDealer(cheatedState, 90, () => 0.01);
    expect(caught.finished).toBe(true);
    expect(caught.accuseResult).toContain('จับได้คาหนังคาเขา');
    expect(caught.netProfit).toBe(cheatedState.netProfit + cheatedState.betAmount * 2);

    // False accusation incurs penalty
    const honestState = { ...dice, dealerCheated: false, finished: false };
    const penalised = minigames.accuseDiceDealer(honestState, 90, () => 0.01);
    expect(penalised.netProfit).toBe(honestState.netProfit - honestState.betAmount);

    // Cash out works after >= 1 round
    expect(minigames.cashOutDiceSession(dice).finished).toBe(true);
  });

  it('runs Merchant Haggling minigame honoring patience and market bounds', () => {
    const rng = createSeededRng(40);
    let haggle = minigames.startHaggleMinigame({
      goodsId: 'silk',
      goodsName: 'ผ้าไหม',
      regionId: 'jiangnan',
      regionName: 'เมืองท่าเจียงหนาน',
      mode: 'buy',
      quantity: 4,
      marketPrice: 10000,
      rumorHint: 'ผ้าไหมกำลังเป็นที่ต้องการ',
    });

    const startMerchant = haggle.merchantPrice;
    expect(startMerchant).toBeGreaterThan(haggle.marketPrice);
    expect(haggle.merchantPatience).toBe(100);

    // Lowball drains patience and moves price down without dropping below floor
    const floorBuy = Math.round(10000 * 0.82);
    haggle = minigames.submitHaggleOffer(haggle, 9000, 80, 80, 'rumor', rng);
    expect(haggle.merchantPrice).toBeLessThanOrEqual(startMerchant);
    expect(haggle.merchantPrice).toBeGreaterThanOrEqual(floorBuy);
    expect(haggle.merchantPatience).toBeLessThan(100);

    // Accept merchant price closes deal cleanly
    const accepted = minigames.acceptMerchantPrice(haggle);
    expect(accepted.finished).toBe(true);
    expect(accepted.dealClosed).toBe(true);
    expect(accepted.finalUnitPrice).toBe(haggle.merchantPrice);

    // Excessive lowball with walk_threat drains patience until failure
    let stubborn = minigames.startHaggleMinigame({
      goodsId: 'tea',
      goodsName: 'ใบชา',
      regionId: 'capital',
      regionName: 'เมืองหลวง',
      mode: 'buy',
      quantity: 2,
      marketPrice: 10000,
      rumorHint: 'ทดสอบ',
    });
    for (let i = 0; i < 6 && !stubborn.finished; i++) {
      stubborn = minigames.submitHaggleOffer(stubborn, 1000, 10, 10, 'walk_threat', rng);
    }
    expect(stubborn.finished).toBe(true);
    expect(stubborn.dealClosed).toBe(false);
    expect(stubborn.merchantPatience).toBe(0);

    // Fair market price offer (buy >= 0.98 * market) has high acceptance and exact currency formatting (no sub-tael rounding)
    const fairStart = minigames.startHaggleMinigame({
      goodsId: 'tea',
      goodsName: 'ใบชา',
      regionId: 'capital',
      regionName: 'เมืองหลวง',
      mode: 'buy',
      quantity: 2,
      marketPrice: 2500, // 2 ตำลึงเงิน 500 อีแปะ
      rumorHint: 'ทดสอบราคากลาง',
    });
    expect(fairStart.log[0]).toMatch(/อีแปะ|ตำลึงเงิน/);
    const fairBuy = minigames.submitHaggleOffer(fairStart, 2500, 70, 70, 'flatter', () => 0.1);
    expect(fairBuy.finished).toBe(true);
    expect(fairBuy.dealClosed).toBe(true);
    expect(fairBuy.finalUnitPrice).toBe(2500);
    expect(fairBuy.feedbackText).toContain('500 อีแปะ');

    // Mirror check for sell mode: fair sell offer <= 1.02 * market accepts cleanly
    const fairSellStart = minigames.startHaggleMinigame({
      goodsId: 'silk',
      goodsName: 'ผ้าไหม',
      regionId: 'jiangnan',
      regionName: 'เมืองท่าเจียงหนาน',
      mode: 'sell',
      quantity: 2,
      marketPrice: 3000,
      rumorHint: 'ทดสอบขายราคากลาง',
    });
    const fairSell = minigames.submitHaggleOffer(fairSellStart, 3000, 70, 70, 'flatter', () => 0.1);
    expect(fairSell.finished).toBe(true);
    expect(fairSell.dealClosed).toBe(true);
    expect(fairSell.finalUnitPrice).toBe(3000);
  });
});
