import type {
  Currency,
  DiceBetType,
  DiceMinigameState,
  DuelFighter,
  DuelMinigameState,
  DuelMove,
  ExamMinigameState,
  ExamQuestion,
  FanTanBetType,
  FanTanMinigameState,
  GameState,
  GoodsId,
  HaggleMinigameState,
  PaiGowMinigameState,
  QiRealm,
  RegionId,
} from '../types/game';
import { formatCurrency } from '../utils/currency';
import { clamp, pickMany, rangeInt, type RngFn } from '../utils/rng';

export type HaggleTactic = 'firm' | 'flatter' | 'rumor' | 'walk_threat';

// ==================== 1. IMPERIAL EXAM (สอบเคอจวี่) ====================

export function startExamMinigame(params: {
  tier: 'county' | 'provincial' | 'palace';
  questionPool: readonly ExamQuestion[];
  intellect: number;
  bonusHints?: number;
  title?: string;
  rng?: RngFn;
}): ExamMinigameState {
  const rng = params.rng ?? Math.random;
  const preferredDifficulty =
    params.tier === 'county' ? [1, 2] : params.tier === 'provincial' ? [1, 2, 3] : [2, 3];

  const matching = params.questionPool.filter((q) => preferredDifficulty.includes(q.difficulty));
  const pool = matching.length >= 5 ? matching : params.questionPool;
  const questions = pickMany(pool, 5, rng);

  const baseHints = params.intellect >= 75 ? 2 : params.intellect >= 45 ? 1 : 0;
  const hintsRemaining = clamp(baseHints + (params.bonusHints ?? 0), 0, 4);

  const tierTitle =
    params.title ??
    (params.tier === 'county'
      ? 'สนามสอบระดับอำเภอ (ถงเซิง)'
      : params.tier === 'provincial'
        ? 'สนามสอบระดับมณฑล (จวี่เหริน)'
        : 'สนามสอบหน้าพระพักตร์ (จิ้นซื่อ)');

  return {
    kind: 'exam',
    tier: params.tier,
    title: tierTitle,
    questions,
    currentIndex: 0,
    correctCount: 0,
    eliminatedOptions: [],
    hintUsedForCurrent: false,
    hintsRemaining,
    answersLog: [],
    finished: false,
    passed: false,
    feedbackText: 'จงตั้งสติและเลือกคำตอบทีละข้อด้วยความรู้ของตน',
  };
}

export function useExamHint(
  state: ExamMinigameState,
  intellect: number,
  rng: RngFn = Math.random,
): ExamMinigameState {
  if (state.finished || state.hintUsedForCurrent || state.hintsRemaining <= 0) {
    return state;
  }
  const currentQ = state.questions[state.currentIndex];
  if (!currentQ) return state;

  const wrongIndices = [0, 1, 2, 3].filter(
    (idx) => idx !== currentQ.correctIndex && !state.eliminatedOptions.includes(idx),
  );
  const removeCount = intellect >= 78 && wrongIndices.length >= 2 ? 2 : 1;
  const eliminated = pickMany(wrongIndices, removeCount, rng);

  return {
    ...state,
    eliminatedOptions: [...state.eliminatedOptions, ...eliminated],
    hintUsedForCurrent: true,
    hintsRemaining: state.hintsRemaining - 1,
    feedbackText:
      removeCount >= 2
        ? 'ปัญญาล้ำลึก ตัดตัวเลือกที่ขัดต่อหลักตำราออกได้สองข้อ'
        : 'นึกถึงถ้อยความในคัมภีร์เก่า ตัดตัวเลือกผิดออกได้หนึ่งข้อ',
  };
}

export function submitExamAnswer(
  state: ExamMinigameState,
  choiceIndex: number,
): ExamMinigameState {
  if (state.finished) return state;
  const currentQ = state.questions[state.currentIndex];
  if (!currentQ) return state;
  if (choiceIndex < 0 || choiceIndex > 3 || state.eliminatedOptions.includes(choiceIndex)) {
    return state;
  }

  const isCorrect = choiceIndex === currentQ.correctIndex;
  const nextCorrect = state.correctCount + (isCorrect ? 1 : 0);
  const nextLog = [
    ...state.answersLog,
    { questionId: currentQ.id, chosen: choiceIndex, correct: isCorrect },
  ];
  const nextIndex = state.currentIndex + 1;
  const finished = nextIndex >= state.questions.length;
  const requiredCorrect = state.tier === 'palace' ? 4 : 3;
  const passed = finished ? nextCorrect >= requiredCorrect : false;

  let feedbackText = isCorrect
    ? `ถูกต้อง! ${currentQ.explanation}`
    : `คลาดเคลื่อนไป — ${currentQ.explanation}`;

  if (finished) {
    feedbackText = passed
      ? `ผลสอบออกแล้ว! ตอบถูก ${nextCorrect}/${state.questions.length} ข้อ สอบผ่านสมศักดิ์ศรีบัณฑิต!`
      : `ผลสอบออกแล้ว ตอบถูกเพียง ${nextCorrect}/${state.questions.length} ข้อ ยังไม่ผ่านเกณฑ์ จงกลับไปหมั่นศึกษาตำรา`;
  }

  return {
    ...state,
    currentIndex: finished ? state.currentIndex : nextIndex,
    correctCount: nextCorrect,
    eliminatedOptions: [],
    hintUsedForCurrent: false,
    answersLog: nextLog,
    finished,
    passed,
    feedbackText,
  };
}

// ==================== 2. TURN-BASED DUEL (ประลองยุทธ์) ====================

export function createPlayerDuelFighter(
  state: Pick<GameState, 'character' | 'stats' | 'jianghu' | 'appearance'>,
  technique?: { name: string; duelAttackBonus: number; duelDefenseBonus: number } | null,
): DuelFighter {
  const qiBonus = state.jianghu.qiRealm * 14;
  const maxHp = Math.round(70 + state.stats.health * 0.7 + state.stats.martial * 0.8 + qiBonus);
  const maxQi = Math.round(45 + state.jianghu.qiRealm * 22 + state.stats.martial * 0.3);
  const attack = Math.round(12 + state.stats.martial * 0.42 + state.jianghu.qiRealm * 6 + (technique?.duelAttackBonus ?? 0));
  const defense = Math.round(8 + state.stats.martial * 0.25 + state.jianghu.qiRealm * 4 + (technique?.duelDefenseBonus ?? 0));

  return {
    name: state.character.fullName,
    title: state.character.customTitle ?? 'ผู้ท้าชิง',
    hp: maxHp,
    maxHp,
    qi: maxQi,
    maxQi,
    attack,
    defense,
    qiRealm: state.jianghu.qiRealm,
    techniqueName: technique?.name ?? null,
    appearance: state.appearance,
  };
}

export function startDuelMinigame(params: {
  title: string;
  player: DuelFighter;
  opponent: DuelFighter;
  opponentId?: string;
  rewardSilver: Currency;
  rewardFame: number;
  maxRounds?: number;
  isSectChallenge?: boolean;
  isVendetta?: boolean;
}): DuelMinigameState {
  return {
    kind: 'duel',
    title: params.title,
    opponentId: params.opponentId,
    player: { ...params.player },
    opponent: { ...params.opponent },
    round: 1,
    maxRounds: params.maxRounds ?? 12,
    log: [`เปิดศึกประลองระหว่าง ${params.player.name} กับ ${params.opponent.name}!`],
    lastSlash: 'none',
    lastDamageToPlayer: 0,
    lastDamageToOpponent: 0,
    rewardSilver: params.rewardSilver,
    rewardFame: params.rewardFame,
    isSectChallenge: params.isSectChallenge,
    isVendetta: params.isVendetta,
    finished: false,
    victory: false,
    feedbackText: 'เลือกกระบวนท่าของเจ้าในผลัดนี้ (หนัก > ปัดป้อง > หลบ > หนัก)',
  };
}

const MOVE_LABELS: Record<DuelMove, string> = {
  heavy: 'จู่โจมหนัก',
  defend: 'ตั้งรับปัดป้อง',
  dodge: 'ท่าร่างหลบหลีก',
  qi: 'เดินลมปราณกระแทก',
};

function chooseOpponentMove(
  opponent: DuelFighter,
  preferred: DuelMove,
  rng: RngFn,
): DuelMove {
  const canQi = opponent.qi >= 25;
  const roll = rng();
  if (canQi && roll < 0.22) return 'qi';
  if (roll < 0.56) {
    return preferred === 'qi' && !canQi ? 'heavy' : preferred;
  }
  const pool: DuelMove[] = canQi ? ['heavy', 'defend', 'dodge', 'qi'] : ['heavy', 'defend', 'dodge'];
  return pool[Math.floor(rng() * pool.length) % pool.length];
}

function calcRawDamage(attacker: DuelFighter, defender: DuelFighter, mult: number, rng: RngFn): number {
  const variance = 0.88 + rng() * 0.24;
  const raw = (attacker.attack * mult - defender.defense * 0.45) * variance;
  return Math.max(4, Math.round(raw));
}

export function resolveDuelTurn(
  state: DuelMinigameState,
  playerMove: DuelMove,
  preferredOpponentMove: DuelMove = 'heavy',
  rng: RngFn = Math.random,
): DuelMinigameState {
  if (state.finished) return state;

  const player = { ...state.player };
  const opponent = { ...state.opponent };

  let actualPlayerMove: DuelMove = playerMove;
  let extraNote = '';
  if (actualPlayerMove === 'qi' && player.qi < 25) {
    actualPlayerMove = 'defend';
    player.qi = clamp(player.qi + 12, 0, player.maxQi);
    extraNote = 'ลมปราณไม่พอ! เปลี่ยนเป็นตั้งรับเพื่อรวบรวมปราณ ';
  }

  let opponentMove = chooseOpponentMove(opponent, preferredOpponentMove, rng);
  if (opponentMove === 'qi' && opponent.qi < 25) opponentMove = 'heavy';

  // Qi spending / regen
  if (actualPlayerMove === 'qi') player.qi = clamp(player.qi - 25, 0, player.maxQi);
  else if (actualPlayerMove === 'defend') player.qi = clamp(player.qi + 14, 0, player.maxQi);
  else if (actualPlayerMove === 'dodge') player.qi = clamp(player.qi + 10, 0, player.maxQi);
  else player.qi = clamp(player.qi + 6, 0, player.maxQi);

  if (opponentMove === 'qi') opponent.qi = clamp(opponent.qi - 25, 0, opponent.maxQi);
  else if (opponentMove === 'defend') opponent.qi = clamp(opponent.qi + 12, 0, opponent.maxQi);
  else if (opponentMove === 'dodge') opponent.qi = clamp(opponent.qi + 8, 0, opponent.maxQi);
  else opponent.qi = clamp(opponent.qi + 5, 0, opponent.maxQi);

  let dmgToOpponent = 0;
  let dmgToPlayer = 0;
  let lastSlash: DuelMinigameState['lastSlash'] = 'clash';
  let turnNarrative = '';

  if (actualPlayerMove === 'qi' && opponentMove === 'qi') {
    dmgToOpponent = calcRawDamage(player, opponent, 1.35, rng);
    dmgToPlayer = calcRawDamage(opponent, player, 1.35, rng);
    lastSlash = 'clash';
    turnNarrative = 'ลมปราณทั้งสองสายปะทะกันดังกึกก้อง!';
  } else if (actualPlayerMove === 'qi') {
    const mult = opponentMove === 'dodge' ? 0.95 : 1.7;
    dmgToOpponent = calcRawDamage(player, opponent, mult, rng);
    if (opponentMove === 'dodge') {
      dmgToPlayer = Math.round(calcRawDamage(opponent, player, 0.5, rng));
      turnNarrative = 'เจ้าปล่อยคลื่นลมปราณ ศัตรูพลิ้วกายหลบได้ครึ่งหนึ่งแล้วสวนกลับเบาๆ';
    } else {
      turnNarrative = `เจ้าทุ่มลมปราณ${player.techniqueName ? `「${player.techniqueName}」` : ''}ซัดกระแทกศัตรูจนถอยกรูด!`;
    }
    lastSlash = 'player';
  } else if (opponentMove === 'qi') {
    const mult = actualPlayerMove === 'dodge' ? 0.9 : 1.6;
    dmgToPlayer = calcRawDamage(opponent, player, mult, rng);
    if (actualPlayerMove === 'dodge') {
      dmgToOpponent = Math.round(calcRawDamage(player, opponent, 0.55, rng));
      turnNarrative = 'ศัตรูซัดลมปราณมาเต็มแรง แต่เจ้าพริ้วกายเบี่ยงหลบและสวนคมกระบี่ได้!';
    } else {
      turnNarrative = 'คลื่นลมปราณของศัตรูทะลวงการป้องกันกระแทกอกเจ้าอย่างจัง!';
    }
    lastSlash = 'opponent';
  } else if (actualPlayerMove === opponentMove) {
    dmgToOpponent = calcRawDamage(player, opponent, 0.65, rng);
    dmgToPlayer = calcRawDamage(opponent, player, 0.65, rng);
    lastSlash = 'clash';
    turnNarrative = `ทั้งสองฝ่ายใช้${MOVE_LABELS[actualPlayerMove]}เหมือนกัน ปะทะกันสูสี!`;
  } else if (
    (actualPlayerMove === 'heavy' && opponentMove === 'defend') ||
    (actualPlayerMove === 'defend' && opponentMove === 'dodge') ||
    (actualPlayerMove === 'dodge' && opponentMove === 'heavy')
  ) {
    dmgToOpponent = calcRawDamage(player, opponent, 1.35, rng);
    dmgToPlayer = Math.round(calcRawDamage(opponent, player, 0.2, rng));
    lastSlash = 'player';
    turnNarrative = `${MOVE_LABELS[actualPlayerMove]}ของเจ้าข่ม${MOVE_LABELS[opponentMove]}ของศัตรูได้อย่างเฉียบขาด!`;
  } else {
    dmgToPlayer = calcRawDamage(opponent, player, 1.3, rng);
    dmgToOpponent = Math.round(calcRawDamage(player, opponent, 0.2, rng));
    lastSlash = 'opponent';
    turnNarrative = `ศัตรูใช้${MOVE_LABELS[opponentMove]}แก้ทาง${MOVE_LABELS[actualPlayerMove]}ของเจ้าได้ทันควัน!`;
  }

  opponent.hp = clamp(opponent.hp - dmgToOpponent, 0, opponent.maxHp);
  player.hp = clamp(player.hp - dmgToPlayer, 0, player.maxHp);

  const summary = `ผลัด ${state.round}: ${extraNote}[${MOVE_LABELS[actualPlayerMove]} vs ${MOVE_LABELS[opponentMove]}] ${turnNarrative} (ศัตรู -${dmgToOpponent} / เจ้า -${dmgToPlayer})`;
  const log = [...state.log.slice(-9), summary];

  let finished = false;
  let victory = false;
  let feedbackText = turnNarrative;

  if (opponent.hp <= 0) {
    finished = true;
    victory = true;
    feedbackText = `ชัยชนะ! เจ้าสยบ${opponent.name}ลงได้ในผลัดที่ ${state.round}!`;
  } else if (player.hp <= 0) {
    finished = true;
    victory = false;
    feedbackText = `พ่ายแพ้! เจ้าไม่อาจต้านทานกระบวนท่าของ${opponent.name}ได้`;
  } else if (state.round >= state.maxRounds) {
    finished = true;
    const pRatio = player.hp / Math.max(1, player.maxHp);
    const oRatio = opponent.hp / Math.max(1, opponent.maxHp);
    victory = pRatio > oRatio || (pRatio === oRatio && player.qi >= opponent.qi);
    feedbackText = victory
      ? `ครบ ${state.maxRounds} ผลัด กรรมการตัดสินให้เจ้าเป็นฝ่ายเหนือกว่า!`
      : `ครบ ${state.maxRounds} ผลัด กระบวนท่าของ${opponent.name}คมกว่า เจ้าเป็นฝ่ายพ่ายแพ้`;
  }

  return {
    ...state,
    player,
    opponent,
    round: finished ? state.round : state.round + 1,
    log,
    lastSlash,
    lastDamageToPlayer: dmgToPlayer,
    lastDamageToOpponent: dmgToOpponent,
    finished,
    victory,
    feedbackText,
  };
}

// ==================== 3. SIC BO DICE (โรงบ่อนทอยเต๋า) ====================

export function startDiceMinigame(params: {
  betAmount: Currency;
  canDetectCheat: boolean;
  maxRounds?: number;
  title?: string;
  availableBankroll?: Currency;
}): DiceMinigameState {
  const startingBankroll =
    params.availableBankroll !== undefined
      ? Math.max(0, Math.round(params.availableBankroll))
      : undefined;
  const rawBet = Math.max(500, Math.round(params.betAmount));
  const safeBet =
    startingBankroll !== undefined ? Math.min(rawBet, startingBankroll) : rawBet;
  return {
    kind: 'dice',
    title: params.title ?? 'โต๊ะทอยเต๋าโรงบ่อนกลางเมือง',
    betAmount: safeBet,
    selectedBet: 'big',
    dice: null,
    dealerSuspicion: 15,
    dealerCheated: false,
    lastRoundDealerCheated: false,
    canDetectCheat: params.canDetectCheat,
    roundsPlayed: 0,
    maxRounds: params.maxRounds ?? 5,
    netProfit: 0,
    startingBankroll,
    availableBankroll: startingBankroll,
    accuseResult: null,
    qiCheatActive: false,
    qiCheatUsedCount: 0,
    playerSuspicion: 0,
    caughtCheating: false,
    fendedOffThugs: false,
    arrestedBySoldiers: false,
    finished: false,
    feedbackText: 'เลือกข้างเดิมพันแล้วเขย่าถ้วยเต๋าด้วยตนเอง!',
    log: ['เจ้ามือยิ้มเย็น พลางวางถ้วยกระเบื้องลงบนโต๊ะไม้สัก'],
  };
}

function resolveQiCheatDetection(
  playerSuspicion: number,
  playerMartial: number,
  qiRealm: QiRealm,
  rng: RngFn,
  options?: { cheatCount?: number; highMultiplier?: boolean },
): {
  caught: boolean;
  fendedOffThugs: boolean;
  arrestedBySoldiers: boolean;
  narrative: string;
} {
  const cheatCount = Math.max(1, options?.cheatCount ?? 1);
  const roundRamp = Math.max(0, cheatCount - 1) * 0.16;
  const suspRamp = Math.max(0, playerSuspicion) * 0.0025;
  const multRamp = options?.highMultiplier ? 0.18 : 0;
  // Real non-zero catch risk starting from the very first cheat use
  const catchChance = clamp(0.05 + roundRamp + suspRamp + multRamp, 0.06, 0.92);
  if (rng() >= catchChance) {
    return { caught: false, fendedOffThugs: false, arrestedBySoldiers: false, narrative: '' };
  }
  const fendedOffThugs = playerMartial >= 55 || qiRealm >= 3;
  const arrestChance = clamp(0.35 + playerSuspicion * 0.0022, 0.35, 0.56);
  const arrestedBySoldiers = rng() < arrestChance;
  const thugMsg = fendedOffThugs
    ? 'วรยุทธ์ล้ำลึกซัดนักเลงประจำบ่อนกระเด็นไป!'
    : 'ถูกนักเลงประจำบ่อนรุมขวางทางไว้!';
  const soldierMsg = arrestedBySoldiers
    ? 'ทว่าทหารหลวงบุกเข้ามาทัน ถูกจับกุมส่งเข้าคุกหลวง!'
    : 'โชคดีที่ปลีกตัวหลบหนีทหารลาดตระเวนมาได้อย่างหวุดหวิด!';
  return {
    caught: true,
    fendedOffThugs,
    arrestedBySoldiers,
    narrative: `ความลับแตก! ถูกจับได้ว่าแผ่ปราณโกงพนัน — ${thugMsg} ${soldierMsg}`,
  };
}

export function toggleDiceQiCheat(state: DiceMinigameState): DiceMinigameState {
  if (state.finished) return state;
  const next = !state.qiCheatActive;
  return {
    ...state,
    qiCheatActive: next,
    feedbackText: next
      ? 'เตรียมแผ่ปราณบังคับลูกเต๋าในตานี้! (เพิ่มความสงสัยและเสี่ยงถูกทหารจับเข้าคุกหลวง)'
      : 'ระงับลมปราณ กลับสู่การทอยตามดวงปกติ',
  };
}

export function setDiceBet(
  state: DiceMinigameState,
  selectedBet: DiceBetType,
  betAmount?: Currency,
  maxBankroll?: Currency,
): DiceMinigameState {
  if (state.finished) return state;
  const cap = maxBankroll ?? state.availableBankroll;
  let nextBet = state.betAmount;
  if (betAmount !== undefined) {
    const requested = Math.max(500, Math.round(betAmount));
    nextBet = cap !== undefined ? Math.min(requested, Math.max(0, Math.floor(cap))) : requested;
  } else if (cap !== undefined) {
    nextBet = Math.min(nextBet, Math.max(0, Math.floor(cap)));
  }
  return {
    ...state,
    selectedBet,
    betAmount: nextBet,
  };
}

function evaluateDiceBet(bet: DiceBetType, dice: [number, number, number]): { won: boolean; mult: number } {
  const sum = dice[0] + dice[1] + dice[2];
  const isTriple = dice[0] === dice[1] && dice[1] === dice[2];

  if (bet === 'triple') {
    return { won: isTriple, mult: 8 };
  }
  if (isTriple) {
    return { won: false, mult: 1 };
  }
  if (bet === 'big') return { won: sum >= 11 && sum <= 17, mult: 1 };
  if (bet === 'small') return { won: sum >= 4 && sum <= 10, mult: 1 };
  if (bet === 'odd') return { won: sum % 2 === 1, mult: 1 };
  return { won: sum % 2 === 0, mult: 1 };
}

export function rollDiceRound(
  state: DiceMinigameState,
  rng: RngFn = Math.random,
  playerMartial = 0,
  qiRealm: QiRealm = 0,
): DiceMinigameState {
  if (state.finished) return state;

  if (state.availableBankroll !== undefined && state.availableBankroll <= 0) {
    return {
      ...state,
      betAmount: 0,
      finished: true,
      feedbackText: 'ทรัพย์สินในถุงหมดเกลี้ยงแล้ว ไม่สามารถวางเดิมพันต่อได้',
    };
  }

  const effectiveBet =
    state.availableBankroll !== undefined
      ? Math.min(state.betAmount, state.availableBankroll)
      : state.betAmount;

  let d1 = rangeInt(1, 6, rng);
  let d2 = rangeInt(1, 6, rng);
  let d3 = rangeInt(1, 6, rng);
  let dice: [number, number, number] = [d1, d2, d3];

  const baseOutcome = evaluateDiceBet(state.selectedBet, dice);
  // Balanced dealer cheat rate: 10% low stake, 15% high stake
  const cheatChance = effectiveBet >= 5000 ? 0.15 : 0.10;
  let dealerCheated = false;

  const isHighMultBet = state.selectedBet === 'triple';
  const usedQiCheat = Boolean(state.qiCheatActive);
  let qiCheatUsedCount = state.qiCheatUsedCount ?? 0;
  let playerSuspicion = state.playerSuspicion ?? 0;

  if (usedQiCheat) {
    qiCheatUsedCount += 1;
    playerSuspicion = clamp(
      playerSuspicion + (isHighMultBet ? rangeInt(36, 48, rng) : rangeInt(28, 38, rng)),
      0,
      100,
    );
    // High-multiplier triple bets only nudge odds modestly instead of near-guaranteed payouts
    const nudgeChance = isHighMultBet ? 0.28 : 0.78;
    if (!baseOutcome.won && rng() < nudgeChance) {
      if (state.selectedBet === 'big') dice = [4, 5, 6];
      else if (state.selectedBet === 'small') dice = [1, 2, 3];
      else if (state.selectedBet === 'odd') dice = [2, 3, 4];
      else if (state.selectedBet === 'even') dice = [2, 3, 5];
      else dice = [4, 4, 4];
    }
  } else if (baseOutcome.won && rng() < cheatChance) {
    // Dealer uses magnet/sleeve trick to flip a winning roll into a losing one
    dealerCheated = true;
    const sum = d1 + d2 + d3;
    if (state.selectedBet === 'big' && sum >= 11) {
      dice = [2, 3, 4];
    } else if (state.selectedBet === 'small' && sum <= 10) {
      dice = [4, 4, 5];
    } else if (state.selectedBet === 'odd') {
      dice = [2, 4, 6];
    } else if (state.selectedBet === 'even') {
      dice = [3, 4, 6];
    } else {
      dice = [1, 2, 3];
    }
  }

  const finalOutcome = evaluateDiceBet(state.selectedBet, dice);
  const rawDelta = finalOutcome.won
    ? Math.round(effectiveBet * finalOutcome.mult)
    : -effectiveBet;

  const sum = dice[0] + dice[1] + dice[2];
  const betLabel: Record<DiceBetType, string> = {
    big: 'สูง',
    small: 'ต่ำ',
    triple: 'ตอง',
    odd: 'คี่',
    even: 'คู่',
  };

  const suspiciousClue = usedQiCheat
    ? ' — ไอปราณบางๆ พลิกลูกเต๋าใต้ถ้วยอย่างแนบเนียน'
    : dealerCheated
      ? state.canDetectCheat
        ? ' — สายตาเจ้าสังเกตเห็นปลายนิ้วเจ้ามือกระตุกใต้โต๊ะผิดปกติ!'
        : ' — เสียงลูกเต๋าหยุดกะทันหันพิกล'
      : '';

  const nextRounds = state.roundsPlayed + 1;
  const detect = usedQiCheat
    ? resolveQiCheatDetection(playerSuspicion, playerMartial, qiRealm, rng, {
        cheatCount: qiCheatUsedCount,
        highMultiplier: isHighMultBet,
      })
    : { caught: false, fendedOffThugs: false, arrestedBySoldiers: false, narrative: '' };
  const thugPenalty = detect.caught && !detect.fendedOffThugs ? effectiveBet : 0;

  let nextAvailable = state.availableBankroll;
  let nextProfit: number;
  if (state.availableBankroll !== undefined) {
    nextAvailable = Math.max(0, state.availableBankroll + rawDelta - thugPenalty);
    nextProfit =
      state.startingBankroll !== undefined
        ? nextAvailable - state.startingBankroll
        : state.netProfit + (nextAvailable - state.availableBankroll);
  } else {
    nextProfit = state.netProfit + rawDelta - thugPenalty;
  }

  const bustedOut = nextAvailable !== undefined && nextAvailable <= 0;
  const finished = nextRounds >= state.maxRounds || detect.caught || bustedOut;
  const msg = `ตาที่ ${nextRounds}: ออก [${dice.join('-')}] รวม ${sum} แต้ม (แทง${betLabel[state.selectedBet]}) ${
    finalOutcome.won ? `ชนะ +${formatCurrency(rawDelta, { compact: true })}` : `แพ้ ${formatCurrency(rawDelta, { compact: true })}`
  }${suspiciousClue}`;

  return {
    ...state,
    betAmount: nextAvailable !== undefined ? Math.min(state.betAmount, nextAvailable) : state.betAmount,
    dice,
    dealerCheated,
    lastRoundDealerCheated: dealerCheated,
    dealerSuspicion: clamp(state.dealerSuspicion + (dealerCheated ? 28 : 4), 0, 100),
    roundsPlayed: nextRounds,
    netProfit: nextProfit,
    availableBankroll: nextAvailable,
    accuseResult: null,
    qiCheatActive: false,
    qiCheatUsedCount,
    playerSuspicion,
    caughtCheating: detect.caught,
    fendedOffThugs: detect.fendedOffThugs,
    arrestedBySoldiers: detect.arrestedBySoldiers,
    finished,
    feedbackText: detect.caught
      ? detect.narrative
      : bustedOut
        ? `เงินทุนหมดเกลี้ยงแล้ว! ${msg}`
        : finished
          ? `ครบ ${state.maxRounds} ตาแล้ว ผลสุทธิ ${formatCurrency(nextProfit, { compact: true, signed: true })}`
          : msg,
    log: detect.caught
      ? [...state.log.slice(-7), msg, detect.narrative]
      : [...state.log.slice(-8), msg],
  };
}

export function accuseDiceDealer(
  state: DiceMinigameState,
  intellect: number,
  rng: RngFn = Math.random,
): DiceMinigameState {
  if (state.finished || !state.dice) return state;

  const detectChance = state.dealerCheated
    ? state.canDetectCheat
      ? 0.92
      : clamp(0.45 + intellect / 200, 0.45, 0.85)
    : 0;

  if (state.dealerCheated && rng() < detectChance) {
    const compensation = Math.round(state.betAmount * 2);
    const nextAvailable =
      state.availableBankroll !== undefined ? state.availableBankroll + compensation : undefined;
    const nextProfit =
      state.startingBankroll !== undefined && nextAvailable !== undefined
        ? nextAvailable - state.startingBankroll
        : state.netProfit + compensation;
    const msg = `จับได้คาหนังคาเขา! ลูกเต๋ามีตะกั่วถ่วง เจ้ามือยอมจ่ายค่าปิดปาก ${formatCurrency(compensation, { compact: true })}`;
    return {
      ...state,
      dealerCheated: false,
      lastRoundDealerCheated: false,
      dealerSuspicion: 0,
      netProfit: nextProfit,
      availableBankroll: nextAvailable,
      accuseResult: msg,
      feedbackText: msg,
      finished: true,
      log: [...state.log.slice(-8), msg],
    };
  }

  const penalty = Math.round(state.betAmount);
  const nextAvailable =
    state.availableBankroll !== undefined ? Math.max(0, state.availableBankroll - penalty) : undefined;
  const nextProfit =
    state.startingBankroll !== undefined && nextAvailable !== undefined
      ? nextAvailable - state.startingBankroll
      : state.netProfit - penalty;
  const msg = state.dealerCheated
    ? 'เจ้ามือไหวพริบไวสลับเต๋าทัน เจ้าไม่มีหลักฐานจึงถูกปรับเงินเสียหน้า!'
    : 'ตรวจไม่พบกลโกง เจ้ามือและนักเลงประจำบ่อนไม่พอใจ สั่งปรับเงินชดเชยชื่อเสียง!';

  return {
    ...state,
    netProfit: nextProfit,
    availableBankroll: nextAvailable,
    betAmount: nextAvailable !== undefined ? Math.min(state.betAmount, nextAvailable) : state.betAmount,
    accuseResult: msg,
    feedbackText: msg,
    dealerSuspicion: clamp(state.dealerSuspicion - 15, 0, 100),
    finished: state.roundsPlayed >= state.maxRounds || (nextAvailable !== undefined && nextAvailable <= 0),
    log: [...state.log.slice(-8), msg],
  };
}

export function cashOutDiceSession(state: DiceMinigameState): DiceMinigameState {
  if (state.roundsPlayed < 1) return state;
  return {
    ...state,
    finished: true,
    feedbackText: `เจ้าลุกจากโต๊ะเต๋าพร้อมผลสุทธิ ${formatCurrency(state.netProfit, { compact: true, signed: true })}`,
  };
}

// ==================== 3B. FAN-TAN (ทายถ้วยซ่อนเม็ด) ====================

const FANTAN_LABELS: Record<FanTanBetType, string> = {
  rem1: 'เศษ 1',
  rem2: 'เศษ 2',
  rem3: 'เศษ 3',
  rem4: 'เศษ 4',
  odd: 'คี่',
  even: 'คู่',
};

export function startFanTanMinigame(params: {
  betAmount: Currency;
  maxRounds?: number;
  title?: string;
  availableBankroll?: Currency;
}): FanTanMinigameState {
  const startingBankroll =
    params.availableBankroll !== undefined
      ? Math.max(0, Math.round(params.availableBankroll))
      : undefined;
  const rawBet = Math.max(500, Math.round(params.betAmount));
  const safeBet =
    startingBankroll !== undefined ? Math.min(rawBet, startingBankroll) : rawBet;
  return {
    kind: 'fantan',
    title: params.title ?? 'ทายถ้วยซ่อนเม็ด (ฟานถาน)',
    betAmount: safeBet,
    selectedBet: 'odd',
    beadCount: null,
    remainder: null,
    roundsPlayed: 0,
    maxRounds: params.maxRounds ?? 5,
    netProfit: 0,
    startingBankroll,
    availableBankroll: startingBankroll,
    qiCheatActive: false,
    qiCheatUsedCount: 0,
    playerSuspicion: 0,
    caughtCheating: false,
    fendedOffThugs: false,
    arrestedBySoldiers: false,
    finished: false,
    feedbackText: 'เจ้ามือคว่ำถ้วยกระเบื้องครอบเม็ดหยก เลือกแทงเศษ 1–4 หรือคู่/คี่',
    log: ['เจ้ามือหยิบไม้ไผ่เขี่ยเม็ดหยกเข้าใต้ถ้วยกระเบื้องอย่างชำนาญ'],
  };
}

export function setFanTanBet(
  state: FanTanMinigameState,
  selectedBet: FanTanBetType,
  betAmount?: Currency,
  maxBankroll?: Currency,
): FanTanMinigameState {
  if (state.finished) return state;
  const cap = maxBankroll ?? state.availableBankroll;
  let nextBet = state.betAmount;
  if (betAmount !== undefined) {
    const requested = Math.max(500, Math.round(betAmount));
    nextBet = cap !== undefined ? Math.min(requested, Math.max(0, Math.floor(cap))) : requested;
  } else if (cap !== undefined) {
    nextBet = Math.min(nextBet, Math.max(0, Math.floor(cap)));
  }
  return {
    ...state,
    selectedBet,
    betAmount: nextBet,
  };
}

export function toggleFanTanQiCheat(state: FanTanMinigameState): FanTanMinigameState {
  if (state.finished) return state;
  const next = !state.qiCheatActive;
  return {
    ...state,
    qiCheatActive: next,
    feedbackText: next
      ? 'เตรียมแผ่ปราณสัมผัสจำนวนเม็ดหยกใต้ถ้วย! (เพิ่มความสงสัยและเสี่ยงถูกทหารจับเข้าคุกหลวง)'
      : 'ระงับลมปราณ กลับสู่การทายตามปกติ',
  };
}

export function playFanTanRound(
  state: FanTanMinigameState,
  rng: RngFn = Math.random,
  playerMartial = 0,
  qiRealm: QiRealm = 0,
): FanTanMinigameState {
  if (state.finished) return state;

  if (state.availableBankroll !== undefined && state.availableBankroll <= 0) {
    return {
      ...state,
      betAmount: 0,
      finished: true,
      feedbackText: 'ทรัพย์สินในถุงหมดเกลี้ยงแล้ว ไม่สามารถวางเดิมพันต่อได้',
    };
  }

  const effectiveBet =
    state.availableBankroll !== undefined
      ? Math.min(state.betAmount, state.availableBankroll)
      : state.betAmount;

  let beads = rangeInt(12, 36, rng);
  const toRem = (n: number): 1 | 2 | 3 | 4 => ((n % 4) === 0 ? 4 : (n % 4) as 1 | 2 | 3 | 4);
  const evalWin = (bet: FanTanBetType, rem: 1 | 2 | 3 | 4): { won: boolean; mult: number } => {
    if (bet === 'odd') return { won: rem === 1 || rem === 3, mult: 1 };
    if (bet === 'even') return { won: rem === 2 || rem === 4, mult: 1 };
    const want = Number(bet.slice(3));
    return { won: rem === want, mult: 3 };
  };

  const isHighMultBet = state.selectedBet.startsWith('rem');
  const usedQiCheat = state.qiCheatActive;
  let qiCheatUsedCount = state.qiCheatUsedCount;
  let playerSuspicion = state.playerSuspicion;

  if (usedQiCheat) {
    qiCheatUsedCount += 1;
    playerSuspicion = clamp(
      playerSuspicion + (isHighMultBet ? rangeInt(30, 42, rng) : rangeInt(26, 36, rng)),
      0,
      100,
    );
    const currentOutcome = evalWin(state.selectedBet, toRem(beads));
    const nudgeChance = isHighMultBet ? 0.58 : 0.78;
    if (!currentOutcome.won && rng() < nudgeChance) {
      if (state.selectedBet === 'odd') beads = beads % 2 === 1 ? beads : beads + 1;
      else if (state.selectedBet === 'even') beads = beads % 2 === 0 ? beads : beads + 1;
      else {
        const want = Number(state.selectedBet.slice(3));
        beads = 16 + want;
      }
    }
  }

  const remainder = toRem(beads);
  const outcome = evalWin(state.selectedBet, remainder);
  const rawDelta = outcome.won ? Math.round(effectiveBet * outcome.mult) : -effectiveBet;
  const detect = usedQiCheat
    ? resolveQiCheatDetection(playerSuspicion, playerMartial, qiRealm, rng, {
        cheatCount: qiCheatUsedCount,
        highMultiplier: isHighMultBet,
      })
    : { caught: false, fendedOffThugs: false, arrestedBySoldiers: false, narrative: '' };
  const thugPenalty = detect.caught && !detect.fendedOffThugs ? effectiveBet : 0;

  let nextAvailable = state.availableBankroll;
  let nextProfit: number;
  if (state.availableBankroll !== undefined) {
    nextAvailable = Math.max(0, state.availableBankroll + rawDelta - thugPenalty);
    nextProfit =
      state.startingBankroll !== undefined
        ? nextAvailable - state.startingBankroll
        : state.netProfit + (nextAvailable - state.availableBankroll);
  } else {
    nextProfit = state.netProfit + rawDelta - thugPenalty;
  }

  const nextRounds = state.roundsPlayed + 1;
  const bustedOut = nextAvailable !== undefined && nextAvailable <= 0;
  const finished = nextRounds >= state.maxRounds || detect.caught || bustedOut;
  const msg = `ตาที่ ${nextRounds}: เปิดถ้วยพบ ${beads} เม็ด (เศษ ${remainder}) แทง${FANTAN_LABELS[state.selectedBet]} ${
    outcome.won ? `ชนะ +${formatCurrency(rawDelta, { compact: true })}` : `แพ้ ${formatCurrency(rawDelta, { compact: true })}`
  }${usedQiCheat ? ' — แผ่ปราณหยั่งรู้ใต้ถ้วย!' : ''}`;

  return {
    ...state,
    betAmount: nextAvailable !== undefined ? Math.min(state.betAmount, nextAvailable) : state.betAmount,
    beadCount: beads,
    remainder,
    roundsPlayed: nextRounds,
    netProfit: nextProfit,
    availableBankroll: nextAvailable,
    qiCheatActive: false,
    qiCheatUsedCount,
    playerSuspicion,
    caughtCheating: detect.caught,
    fendedOffThugs: detect.fendedOffThugs,
    arrestedBySoldiers: detect.arrestedBySoldiers,
    finished,
    feedbackText: detect.caught
      ? detect.narrative
      : bustedOut
        ? `เงินทุนหมดเกลี้ยงแล้ว! ${msg}`
        : finished
          ? `ครบ ${state.maxRounds} ตาแล้ว ผลสุทธิ ${formatCurrency(nextProfit, { compact: true, signed: true })}`
          : msg,
    log: detect.caught
      ? [...state.log.slice(-7), msg, detect.narrative]
      : [...state.log.slice(-8), msg],
  };
}

export function cashOutFanTanSession(state: FanTanMinigameState): FanTanMinigameState {
  if (state.roundsPlayed < 1) return state;
  return {
    ...state,
    finished: true,
    feedbackText: `เจ้าลุกจากโต๊ะฟานถานพร้อมผลสุทธิ ${formatCurrency(state.netProfit, { compact: true, signed: true })}`,
  };
}

// ==================== 3C. PAI GOW (ไพ่แต้มจีนโบราณ) ====================

export function startPaiGowMinigame(params: {
  betAmount: Currency;
  maxRounds?: number;
  title?: string;
  availableBankroll?: Currency;
}): PaiGowMinigameState {
  const startingBankroll =
    params.availableBankroll !== undefined
      ? Math.max(0, Math.round(params.availableBankroll))
      : undefined;
  const rawBet = Math.max(500, Math.round(params.betAmount));
  const safeBet =
    startingBankroll !== undefined ? Math.min(rawBet, startingBankroll) : rawBet;
  return {
    kind: 'paigow',
    title: params.title ?? 'ไพ่แต้มจีนโบราณ (ไพ่เก้า)',
    betAmount: safeBet,
    playerTiles: null,
    dealerTiles: null,
    playerScore: null,
    dealerScore: null,
    lastOutcome: null,
    roundsPlayed: 0,
    maxRounds: params.maxRounds ?? 5,
    netProfit: 0,
    startingBankroll,
    availableBankroll: startingBankroll,
    qiCheatActive: false,
    qiCheatUsedCount: 0,
    playerSuspicion: 0,
    caughtCheating: false,
    fendedOffThugs: false,
    arrestedBySoldiers: false,
    finished: false,
    feedbackText: 'เปิดไพ่กระดูกหยก 2 ใบเทียบแต้มกับเจ้ามือ (คู่เสมอชนะไพ่เดี่ยว!)',
    log: ['เจ้ามือสับไพ่กระดูกโบราณเสียงดังก้องทั่ววง'],
  };
}

export function setPaiGowBet(
  state: PaiGowMinigameState,
  betAmount: Currency,
  maxBankroll?: Currency,
): PaiGowMinigameState {
  if (state.finished) return state;
  const cap = maxBankroll ?? state.availableBankroll;
  const requested = Math.max(500, Math.round(betAmount));
  const nextBet = cap !== undefined ? Math.min(requested, Math.max(0, Math.floor(cap))) : requested;
  return {
    ...state,
    betAmount: nextBet,
  };
}

export function togglePaiGowQiCheat(state: PaiGowMinigameState): PaiGowMinigameState {
  if (state.finished) return state;
  const next = !state.qiCheatActive;
  return {
    ...state,
    qiCheatActive: next,
    feedbackText: next
      ? 'เตรียมใช้ลมปราณสลับไพ่ในแขนเสื้อ! (เพิ่มความสงสัยและเสี่ยงถูกทหารจับเข้าคุกหลวง)'
      : 'ระงับลมปราณ กลับสู่การเปิดไพ่ตามดวงปกติ',
  };
}

export function playPaiGowRound(
  state: PaiGowMinigameState,
  rng: RngFn = Math.random,
  playerMartial = 0,
  qiRealm: QiRealm = 0,
): PaiGowMinigameState {
  if (state.finished) return state;

  if (state.availableBankroll !== undefined && state.availableBankroll <= 0) {
    return {
      ...state,
      betAmount: 0,
      finished: true,
      feedbackText: 'ทรัพย์สินในถุงหมดเกลี้ยงแล้ว ไม่สามารถวางเดิมพันต่อได้',
    };
  }

  const effectiveBet =
    state.availableBankroll !== undefined
      ? Math.min(state.betAmount, state.availableBankroll)
      : state.betAmount;

  let playerTiles: [number, number] = [rangeInt(1, 6, rng), rangeInt(1, 6, rng)];
  let dealerTiles: [number, number] = [rangeInt(1, 6, rng), rangeInt(1, 6, rng)];

  const scoreTiles = (t: [number, number]) => ({
    mod: (t[0] + t[1]) % 10,
    isPair: t[0] === t[1],
  });

  const usedQiCheat = state.qiCheatActive;
  let qiCheatUsedCount = state.qiCheatUsedCount;
  let playerSuspicion = state.playerSuspicion;

  if (usedQiCheat) {
    qiCheatUsedCount += 1;
    playerSuspicion = clamp(playerSuspicion + rangeInt(27, 37, rng), 0, 100);
    if (rng() < 0.78) {
      playerTiles = [4, 5]; // 9 points!
      if (dealerTiles[0] === dealerTiles[1]) dealerTiles = [2, 3];
    }
  }

  const pEval = scoreTiles(playerTiles);
  const dEval = scoreTiles(dealerTiles);
  let lastOutcome: 'win' | 'lose' | 'push' = 'push';
  if (pEval.isPair && !dEval.isPair) lastOutcome = 'win';
  else if (!pEval.isPair && dEval.isPair) lastOutcome = 'lose';
  else if (pEval.isPair && dEval.isPair) {
    lastOutcome = playerTiles[0] > dealerTiles[0] ? 'win' : playerTiles[0] < dealerTiles[0] ? 'lose' : 'push';
  } else {
    lastOutcome = pEval.mod > dEval.mod ? 'win' : pEval.mod < dEval.mod ? 'lose' : 'push';
  }

  const rawDelta = lastOutcome === 'win' ? effectiveBet : lastOutcome === 'lose' ? -effectiveBet : 0;
  const detect = usedQiCheat
    ? resolveQiCheatDetection(playerSuspicion, playerMartial, qiRealm, rng, {
        cheatCount: qiCheatUsedCount,
      })
    : { caught: false, fendedOffThugs: false, arrestedBySoldiers: false, narrative: '' };
  const thugPenalty = detect.caught && !detect.fendedOffThugs ? effectiveBet : 0;

  let nextAvailable = state.availableBankroll;
  let nextProfit: number;
  if (state.availableBankroll !== undefined) {
    nextAvailable = Math.max(0, state.availableBankroll + rawDelta - thugPenalty);
    nextProfit =
      state.startingBankroll !== undefined
        ? nextAvailable - state.startingBankroll
        : state.netProfit + (nextAvailable - state.availableBankroll);
  } else {
    nextProfit = state.netProfit + rawDelta - thugPenalty;
  }

  const nextRounds = state.roundsPlayed + 1;
  const bustedOut = nextAvailable !== undefined && nextAvailable <= 0;
  const finished = nextRounds >= state.maxRounds || detect.caught || bustedOut;
  const label = lastOutcome === 'win' ? `ชนะ +${formatCurrency(rawDelta, { compact: true })}` : lastOutcome === 'lose' ? `แพ้ ${formatCurrency(rawDelta, { compact: true })}` : 'เสมอ';
  const msg = `ตาที่ ${nextRounds}: เจ้า [${playerTiles.join('+')}=${pEval.isPair ? 'คู่!' : `${pEval.mod} แต้ม`}] vs เจ้ามือ [${dealerTiles.join('+')}=${dEval.isPair ? 'คู่!' : `${dEval.mod} แต้ม`}] → ${label}${usedQiCheat ? ' — สลับไพ่ด้วยลมปราณ!' : ''}`;

  return {
    ...state,
    betAmount: nextAvailable !== undefined ? Math.min(state.betAmount, nextAvailable) : state.betAmount,
    playerTiles,
    dealerTiles,
    playerScore: pEval.mod,
    dealerScore: dEval.mod,
    lastOutcome,
    roundsPlayed: nextRounds,
    netProfit: nextProfit,
    availableBankroll: nextAvailable,
    qiCheatActive: false,
    qiCheatUsedCount,
    playerSuspicion,
    caughtCheating: detect.caught,
    fendedOffThugs: detect.fendedOffThugs,
    arrestedBySoldiers: detect.arrestedBySoldiers,
    finished,
    feedbackText: detect.caught
      ? detect.narrative
      : bustedOut
        ? `เงินทุนหมดเกลี้ยงแล้ว! ${msg}`
        : finished
          ? `ครบ ${state.maxRounds} ตาแล้ว ผลสุทธิ ${formatCurrency(nextProfit, { compact: true, signed: true })}`
          : msg,
    log: detect.caught
      ? [...state.log.slice(-7), msg, detect.narrative]
      : [...state.log.slice(-8), msg],
  };
}

export function cashOutPaiGowSession(state: PaiGowMinigameState): PaiGowMinigameState {
  if (state.roundsPlayed < 1) return state;
  return {
    ...state,
    finished: true,
    feedbackText: `เจ้าลุกจากโต๊ะไพ่แต้มพร้อมผลสุทธิ ${formatCurrency(state.netProfit, { compact: true, signed: true })}`,
  };
}

// ==================== 4. MERCHANT HAGGLING (ต่อรองการค้า) ====================

export function startHaggleMinigame(params: {
  title?: string;
  goodsId: GoodsId;
  goodsName: string;
  regionId: RegionId;
  regionName: string;
  mode: 'buy' | 'sell';
  quantity: number;
  marketPrice: Currency;
  rumorHint: string;
  maxRounds?: number;
  escortHired?: boolean;
}): HaggleMinigameState {
  const market = Math.max(100, Math.round(params.marketPrice));
  const merchantPrice =
    params.mode === 'buy'
      ? Math.round(market * 1.28)
      : Math.round(market * 0.74);
  const initialOffer =
    params.mode === 'buy'
      ? Math.round(market * 0.9)
      : Math.round(market * 1.1);

  return {
    kind: 'haggle',
    title:
      params.title ??
      (params.mode === 'buy'
        ? `ต่อรองซื้อ${params.goodsName} ณ ${params.regionName}`
        : `ต่อรองขาย${params.goodsName} ณ ${params.regionName}`),
    goodsId: params.goodsId,
    goodsName: params.goodsName,
    regionId: params.regionId,
    regionName: params.regionName,
    mode: params.mode,
    quantity: Math.max(1, Math.round(params.quantity)),
    marketPrice: market,
    currentOffer: initialOffer,
    merchantPrice,
    merchantPatience: 100,
    round: 1,
    maxRounds: params.maxRounds ?? 5,
    rumorHint: params.rumorHint,
    log: [
      params.mode === 'buy'
        ? `พ่อค้าเปิดราคาขาย${params.goodsName}ที่ ${formatCurrency(merchantPrice)} ต่อหน่วย (ราคากลาง ${formatCurrency(market)})`
        : `พ่อค้าเสนอรับซื้อ${params.goodsName}ที่ ${formatCurrency(merchantPrice)} ต่อหน่วย (ราคากลาง ${formatCurrency(market)})`,
    ],
    finished: false,
    dealClosed: false,
    finalUnitPrice: merchantPrice,
    escortHired: Boolean(params.escortHired),
    banditEvent: null,
    feedbackText:
      params.mode === 'buy'
        ? `พ่อค้าเปิดราคาที่ ${formatCurrency(merchantPrice)}/หน่วย (สูงกว่าราคากลาง ${formatCurrency(merchantPrice - market)}) ลองต่อรองหรือยื่นราคายุติธรรมใกล้ราคากลาง`
        : `พ่อค้าเปิดรับซื้อที่ ${formatCurrency(merchantPrice)}/หน่วย (ต่ำกว่าราคากลาง ${formatCurrency(market - merchantPrice)}) ลองต่อรองหรือยื่นราคายุติธรรมใกล้ราคากลาง`,
  };
}

export function submitHaggleOffer(
  state: HaggleMinigameState,
  offerUnitPrice: Currency,
  charisma: number,
  intellect: number,
  tactic: HaggleTactic = 'firm',
  rng: RngFn = Math.random,
): HaggleMinigameState {
  if (state.finished) return state;

  const offer = Math.max(100, Math.round(offerUnitPrice));
  const market = state.marketPrice;
  const isBuy = state.mode === 'buy';

  const tacticLabel: Record<HaggleTactic, string> = {
    firm: 'ต่อรองหนักแน่น',
    flatter: 'ชมเชยผูกไมตรี',
    rumor: 'อ้างข่าวลือตลาด',
    walk_threat: 'ขู่เดินหนี',
  };

  // Accept immediately when player meets/crosses merchant's current asking/bid price
  if ((isBuy && offer >= state.merchantPrice) || (!isBuy && offer <= state.merchantPrice)) {
    return {
      ...state,
      currentOffer: offer,
      finished: true,
      dealClosed: true,
      finalUnitPrice: state.merchantPrice,
      feedbackText: `ตกลงซื้อขายสำเร็จทันทีที่ ${formatCurrency(state.merchantPrice)} ต่อหน่วย! (เจ้าเสนอ ${formatCurrency(offer)} ถึงราคาที่พ่อค้าตั้งไว้แล้ว)`,
      log: [...state.log.slice(-8), `ปิดการค้าที่ราคา ${formatCurrency(state.merchantPrice)}/หน่วย`],
    };
  }

  // Fair market price check: offering near/above fair value when buying (or near/below when selling) has a high fair acceptance chance
  const isFairMarketOffer = isBuy
    ? offer >= Math.round(market * 0.98)
    : offer <= Math.round(market * 1.02);

  if (isFairMarketOffer) {
    const fairBase =
      tactic === 'flatter' || tactic === 'rumor'
        ? 0.78
        : tactic === 'walk_threat'
          ? 0.72
          : 0.64;
    const bonusBeyondFair = isBuy
      ? offer >= Math.round(market * 1.05)
        ? 0.18
        : 0
      : offer <= Math.round(market * 0.95)
        ? 0.18
        : 0;
    const statBonus = clamp((charisma + intellect) * 0.002, 0, 0.22);
    const acceptChance = clamp(fairBase + bonusBeyondFair + statBonus, 0.5, 0.96);

    if (rng() < acceptChance) {
      return {
        ...state,
        currentOffer: offer,
        finished: true,
        dealClosed: true,
        finalUnitPrice: offer,
        feedbackText: `(${tacticLabel[tactic]}) ราคานี้ยุติธรรมใกล้เคียงราคากลาง (${formatCurrency(market)}) พ่อค้าจึงยอมตกลง${isBuy ? 'ขาย' : 'รับซื้อ'}ที่ ${formatCurrency(offer)} ต่อหน่วย!`,
        log: [
          ...state.log.slice(-8),
          `รอบ ${state.round}: เจ้าเสนอราคายุติธรรม ${formatCurrency(offer)} [${tacticLabel[tactic]}] → พ่อค้าตกลงปิดดีล!`,
        ],
      };
    }
  }

  const deviation = isBuy
    ? (state.merchantPrice - offer) / market
    : (offer - state.merchantPrice) / market;

  // Persuasion score from stats & tactic
  let tacticBonus = 0;
  let patienceCost = isFairMarketOffer ? 10 : 18;
  if (tactic === 'flatter') {
    tacticBonus = charisma * 0.25;
    patienceCost = isFairMarketOffer ? 8 : 11;
  } else if (tactic === 'rumor') {
    tacticBonus = intellect * 0.3;
    patienceCost = isFairMarketOffer ? 9 : 15;
  } else if (tactic === 'walk_threat') {
    tacticBonus = charisma * 0.18 + 12;
    patienceCost = isFairMarketOffer ? 18 : 30;
  } else {
    tacticBonus = (charisma + intellect) * 0.12;
    patienceCost = isFairMarketOffer ? 10 : 18;
  }

  // Excessive lowball/highball drains more patience
  if (deviation > 0.45) patienceCost += 22;
  else if (deviation > 0.28) patienceCost += 12;

  const persuasion = clamp(28 + tacticBonus + (isFairMarketOffer ? 22 : 0) + rng() * 18, 10, 95);
  const concedeRatio = clamp(persuasion / (isFairMarketOffer ? 120 : 170), 0.15, 0.55);

  const floorPrice = isBuy ? Math.round(market * 0.82) : Math.round(market * 1.24);
  const newMerchantPrice = isBuy
    ? Math.max(floorPrice, Math.round(state.merchantPrice - (state.merchantPrice - offer) * concedeRatio))
    : Math.min(floorPrice, Math.round(state.merchantPrice + (offer - state.merchantPrice) * concedeRatio));

  const nextPatience = clamp(state.merchantPatience - patienceCost, 0, 100);
  const gap = Math.abs(newMerchantPrice - offer);
  const withinMargin = gap <= Math.max(100, Math.round(market * 0.05));

  const nextRound = state.round + 1;
  let finished = false;
  let dealClosed = false;
  let finalUnitPrice = newMerchantPrice;
  let feedbackText = '';

  if (withinMargin || (isBuy && offer >= newMerchantPrice) || (!isBuy && offer <= newMerchantPrice)) {
    finished = true;
    dealClosed = true;
    finalUnitPrice = Math.round((offer + newMerchantPrice) / 2);
    feedbackText = `พ่อค้าพยักหน้าด้วยความนับถือ! ปิดการค้าที่ ${formatCurrency(finalUnitPrice)} ต่อหน่วย`;
  } else if (nextPatience <= 0) {
    finished = true;
    dealClosed = false;
    feedbackText = `พ่อค้าหมดความอดทน (ราคาห่างจากที่ต้องการ ${formatCurrency(gap)}/หน่วย) ปิดร้านไล่แขก การเจรจาล่มลง!`;
  } else if (nextRound > state.maxRounds) {
    finished = true;
    dealClosed = false;
    feedbackText = `ต่อรองยืดเยื้อจนครบ ${state.maxRounds} รอบ (ยังห่างกัน ${formatCurrency(gap)}/หน่วย) พ่อค้าจึงยุติการเจรจา`;
  } else if (isFairMarketOffer) {
    feedbackText = `(${tacticLabel[tactic]}) พ่อค้ายังลังเลขอต่อรองอีกเล็กน้อย เพราะราคาเปิดยัง${isBuy ? 'สูงกว่า' : 'ต่ำกว่า'}ข้อเสนอเจ้าอยู่ ${formatCurrency(gap)}/หน่วย จึงขยับมาที่ ${formatCurrency(newMerchantPrice)}/หน่วย (ความอดทนเหลือ ${nextPatience}%)`;
  } else {
    const whyStubborn = isBuy
      ? offer < Math.round(market * 0.9)
        ? 'ข้อเสนอต่ำกว่าราคากลางมาก พ่อค้าจึงยอมลดได้ไม่เยอะ'
        : `ยังห่างจากราคาพ่อค้าอยู่ ${formatCurrency(gap)}/หน่วย`
      : offer > Math.round(market * 1.1)
        ? 'ข้อเสนอสูงกว่าราคากลางมาก พ่อค้าจึงยอมเพิ่มได้ไม่เยอะ'
        : `ยังห่างจากราคาพ่อค้าอยู่ ${formatCurrency(gap)}/หน่วย`;
    feedbackText = `(${tacticLabel[tactic]}) ${whyStubborn} — พ่อค้าขยับราคามาที่ ${formatCurrency(newMerchantPrice)}/หน่วย (ความอดทนเหลือ ${nextPatience}%)`;
  }

  return {
    ...state,
    currentOffer: offer,
    merchantPrice: newMerchantPrice,
    merchantPatience: nextPatience,
    round: finished ? state.round : nextRound,
    finished,
    dealClosed,
    finalUnitPrice,
    feedbackText,
    log: [
      ...state.log.slice(-8),
      `รอบ ${state.round}: เจ้าเสนอ ${formatCurrency(offer)} [${tacticLabel[tactic]}] → พ่อค้าตอบ ${formatCurrency(newMerchantPrice)}`,
    ],
  };
}

export function acceptMerchantPrice(state: HaggleMinigameState): HaggleMinigameState {
  if (state.finished) return state;
  return {
    ...state,
    finished: true,
    dealClosed: true,
    finalUnitPrice: state.merchantPrice,
    feedbackText: `เจ้ายอมรับราคา ${formatCurrency(state.merchantPrice)} ต่อหน่วย การค้าลุล่วง!`,
    log: [...state.log.slice(-8), `ตกลงรับราคาของพ่อค้าที่ ${formatCurrency(state.merchantPrice)}/หน่วย`],
  };
}

export function getQiRealmHintBonus(qiRealm: QiRealm): number {
  return qiRealm >= 4 ? 1 : 0;
}
