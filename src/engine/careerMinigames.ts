import type {
  AbacusMinigameState,
  AbacusQuestion,
  Currency,
  GameState,
  LockpickMinigameState,
  MeridianMinigameState,
  PetitionCase,
  PetitionMinigameState,
} from '../types/game';
import { formatCurrency } from '../utils/currency';
import { clamp, pickMany, rangeInt, shuffle, type RngFn } from '../utils/rng';
import type { ActionResult } from './actions';
import { getActivityRemaining, markActivityUsed } from './ageGates';
import { appendLog, clampStats } from './helpers';

export type CareerMinigameKind = 'petition' | 'meridian' | 'abacus' | 'lockpick';
export type CareerMinigameSession =
  | PetitionMinigameState
  | MeridianMinigameState
  | AbacusMinigameState
  | LockpickMinigameState;

export const WORK_LEVEL_LABELS: Record<1 | 2 | 3 | 4, string> = {
  1: 'มือใหม่',
  2: 'ชำนาญ',
  3: 'ยอดฝีมือ',
  4: 'ปรมาจารย์',
};

export interface WorkLevelInfo {
  level: 1 | 2 | 3 | 4;
  title: string;
  currentXp: number;
  nextThreshold: number;
}

export function getWorkLevelInfo(workXp = 0): WorkLevelInfo {
  const xp = Math.max(0, Math.round(workXp));
  if (xp >= 150) {
    return { level: 4, title: WORK_LEVEL_LABELS[4], currentXp: xp, nextThreshold: 150 };
  }
  if (xp >= 80) {
    return { level: 3, title: WORK_LEVEL_LABELS[3], currentXp: xp, nextThreshold: 150 };
  }
  if (xp >= 30) {
    return { level: 2, title: WORK_LEVEL_LABELS[2], currentXp: xp, nextThreshold: 80 };
  }
  return { level: 1, title: WORK_LEVEL_LABELS[1], currentXp: xp, nextThreshold: 30 };
}

// ==================== 1. PETITION INSPECTION (ตรวจฎีกาจับพิรุธ) ====================

const PETITION_POOL: PetitionCase[] = [
  {
    id: 'pet_grain_ok',
    title: 'ฎีกาเบิกข้าวเปลือกช่วยภัยแล้ง',
    body: 'เจ้าเมืองเจียงหนานขอเบิกข้าวหลวง 300 กระสอบแจกจ่ายราษฎรที่นาแห้งแล้ง มีรายชื่อหมู่บ้านและบัญชีครบถ้วน',
    sealNote: 'ตราประทับแดงกรมคลังคมชัด · ลงนามเจ้าเมืองและผู้ตรวจการครบสองฝ่าย',
    isValid: true,
    explanation: 'เอกสารครบถ้วนและตราประทับถูกต้อง สมควรอนุมัติเพื่อช่วยราษฎร',
  },
  {
    id: 'pet_fake_seal',
    title: 'ฎีกาขอเงินซ่อมสะพานด่านเหนือ',
    body: 'เสมียนนิรนามขอเบิกเงิน 50 ตำลึงทองเพื่อซ่อมสะพานไม้เล็กๆ หนึ่งแห่ง โดยไม่แนบแผนผังหรือราคาไม้',
    sealNote: 'ตราประทับบิดเบี้ยวสีซีดผิดปกติ · ลายเซ็นผู้ตรวจการเว้นว่าง',
    isValid: false,
    explanation: 'งบประมาณสูงผิดปกติ ตราปลอมและขาดลายเซ็นรับรอง ต้องตีกลับตรวจสอบ!',
  },
  {
    id: 'pet_tax_relief_ok',
    title: 'ฎีกาขอลดหย่อนภาษีเกลือช่วงมรสุม',
    body: 'ชุมชนชายฝั่งฝูเจี้ยนประสบพายุใหญ่ ทำนาเกลือเสียหายเกินครึ่ง ขอลดภาษีชั่วคราวหนึ่งฤดู',
    sealNote: 'ตราประทับห้าเหลี่ยมถูกต้อง · แนบบันทึกสภาพอากาศจากหอดูดาวหลวง',
    isValid: true,
    explanation: 'หลักฐานพายุตรงกับรายงานหอดูดาว สมควรอนุมัติผ่อนผัน',
  },
  {
    id: 'pet_date_error',
    title: 'คำสั่งแต่งตั้งนายอำเภอกิตติมศักดิ์',
    body: 'เสนอแต่งตั้งญาติรองเสนาบดีขึ้นรับตำแหน่งนายอำเภอขั้น 7 โดยข้ามการสอบเคอจวี่ทั้งหมด',
    sealNote: 'ลงวันที่เป็น "วันที่ 32 เดือนสิบสอง" และเขียนชื่อรัชศกผิดตัวอักษร',
    isValid: false,
    explanation: 'ทั้งขัดกฎราชสำนักและลงวันที่ที่เป็นไปไม่ได้ ชัดเจนว่าเร่งปลอมแปลง!',
  },
  {
    id: 'pet_canal_repair_ok',
    title: 'ฎีกาขุดลอกคลองระบายน้ำชานเมืองหลวง',
    body: 'นายช่างกรมโยธาเสนอแรงงานและงบประมาณ 12 ตำลึงทองเพื่อขุดลอกตะกอนก่อนฤดูฝนมาถึง',
    sealNote: 'ตราประทับกรมโยธาและกรมคลังครบ · มีตารางแรงงานละเอียด',
    isValid: true,
    explanation: 'โครงการจำเป็นก่อนฤดูน้ำหลาก ตัวเลขและตราประทับสมเหตุสมผล',
  },
  {
    id: 'pet_double_pay',
    title: 'ใบเบิกค่าเลี้ยงม้าศึกซ้ำซ้อน',
    body: 'ขอเบิกค่าหญ้าม้าศึกสำหรับกองม้าที่เพิ่งถูกยุบและส่งกลับเมืองหลวงไปแล้วเมื่อเดือนก่อน',
    sealNote: 'หมึกแก้ตัวเลขจาก 4 เป็น 40 ตำลึงทองอย่างเห็นได้ชัด',
    isValid: false,
    explanation: 'มีร่องรอยแก้ไขตัวเลขและเบิกงบให้กองม้าที่ถูกยุบไปแล้ว ต้องตีกลับ!',
  },
];

export function startPetitionMinigame(
  _state?: Pick<GameState, 'court'>,
  rng: RngFn = Math.random,
): PetitionMinigameState {
  const cases = pickMany(PETITION_POOL, 3, rng);
  return {
    kind: 'petition',
    title: 'ตรวจฎีกาจับพิรุธ',
    cases,
    currentIndex: 0,
    correctCount: 0,
    answersLog: [],
    finished: false,
    score: 0,
    feedbackText: 'อ่านเนื้อหาฎีกาและตราประทับให้ถี่ถ้วน แล้วตัดสินอนุมัติหรือตีกลับ',
  };
}

export function submitPetitionChoice(
  session: PetitionMinigameState,
  approved: boolean,
): PetitionMinigameState {
  if (session.finished) return session;
  const current = session.cases[session.currentIndex];
  if (!current) return session;

  const correct = approved === current.isValid;
  const nextCorrect = session.correctCount + (correct ? 1 : 0);
  const nextLog = [
    ...session.answersLog,
    { caseId: current.id, approved, correct },
  ];
  const nextIndex = session.currentIndex + 1;
  const finished = nextIndex >= session.cases.length;

  return {
    ...session,
    currentIndex: finished ? session.currentIndex : nextIndex,
    correctCount: nextCorrect,
    answersLog: nextLog,
    finished,
    score: nextCorrect,
    feedbackText: finished
      ? `ตรวจฎีกาครบทั้ง 3 ฉบับ! แม่นยำ ${nextCorrect}/3 ฉบับ — ${current.explanation}`
      : `${correct ? 'สายตาเฉียบคม!' : 'พลาดพิรุธไปนิด!'} ${current.explanation}`,
  };
}

// ==================== 2. MERIDIAN SEQUENCE (จุดชีพจรเดินลมปราณ) ====================

const MERIDIAN_POINTS = [
  'ไป่ฮุ่ย (กระหม่อม)',
  'ถานจง (กลางอก)',
  'ตันเถียน (ท้องน้อย)',
  'เหอกู่ (ง่ามมือ)',
  'จู่ซานหลี่ (หน้าแข้ง)',
];

export function startMeridianMinigame(
  _state?: Pick<GameState, 'jianghu'>,
  rng: RngFn = Math.random,
): MeridianMinigameState {
  const mkSeq = (len: number) =>
    Array.from({ length: len }, () => rangeInt(0, MERIDIAN_POINTS.length - 1, rng));
  const rounds = [mkSeq(3), mkSeq(4), mkSeq(4)];
  return {
    kind: 'meridian',
    title: 'จุดชีพจรเดินลมปราณ',
    pointLabels: [...MERIDIAN_POINTS],
    rounds,
    currentRound: 0,
    correctRounds: 0,
    attemptsLog: [],
    finished: false,
    score: 0,
    feedbackText: 'จดจำลำดับแสงชีพจร แล้วแตะจุดลมปราณตามลำดับให้ถูกต้องทั้ง 3 รอบ',
  };
}

export function submitMeridianSequence(
  session: MeridianMinigameState,
  tappedPoints: number[],
): MeridianMinigameState {
  if (session.finished) return session;
  const target = session.rounds[session.currentRound];
  if (!target) return session;

  const correct =
    tappedPoints.length === target.length &&
    target.every((pt, idx) => tappedPoints[idx] === pt);
  const nextCorrect = session.correctRounds + (correct ? 1 : 0);
  const nextLog = [
    ...session.attemptsLog,
    { round: session.currentRound + 1, input: [...tappedPoints], correct },
  ];
  const nextRound = session.currentRound + 1;
  const finished = nextRound >= session.rounds.length;

  return {
    ...session,
    currentRound: finished ? session.currentRound : nextRound,
    correctRounds: nextCorrect,
    attemptsLog: nextLog,
    finished,
    score: nextCorrect,
    feedbackText: finished
      ? `โคจรลมปราณครบ 3 รอบ! เดินเส้นชีพจรแม่นยำ ${nextCorrect}/3 รอบ`
      : correct
        ? 'ลมปราณไหลเวียนราบรื่นดุจสายน้ำ! เตรียมจำลำดับรอบถัดไป'
        : 'ชีพจรติดขัดเล็กน้อย แต่ยังประคองลมปราณไว้ได้ เตรียมลุยรอบถัดไป',
  };
}

// ==================== 3. ABACUS MATH (ดีดลูกคิดทอนเงินเร็ว) ====================

function buildAbacusQuestion(idx: number, rng: RngFn): AbacusQuestion {
  const mode = idx % 3;
  let prompt = '';
  let answer = 1000;
  let explanation = '';

  if (mode === 0) {
    const qty = rangeInt(3, 6, rng);
    const unit = rangeInt(2, 5, rng) * 500;
    answer = qty * unit;
    prompt = `ลูกค้าซื้อใบชา ${qty} ห่อ ราคาห่อละ ${formatCurrency(unit)} รวมเป็นเงินเท่าใด?`;
    explanation = `${qty} × ${formatCurrency(unit)} = ${formatCurrency(answer)}`;
  } else if (mode === 1) {
    const paid = rangeInt(4, 10, rng) * 1000;
    const cost = rangeInt(1, 3, rng) * 1000 + rangeInt(1, 1, rng) * 500;
    answer = paid - cost;
    prompt = `ลูกค้าจ่าย ${formatCurrency(paid)} ค่าผ้าไหมราคา ${formatCurrency(cost)} ต้องทอนเงินเท่าใด?`;
    explanation = `${formatCurrency(paid)} - ${formatCurrency(cost)} = ${formatCurrency(answer)}`;
  } else {
    const priceA = rangeInt(2, 5, rng) * 500;
    const priceB = rangeInt(1, 4, rng) * 1000;
    answer = priceA + priceB;
    prompt = `ค่าเกลือสมุทร ${formatCurrency(priceA)} บวกค่าเครื่องเคลือบ ${formatCurrency(priceB)} รวมเท่าใด?`;
    explanation = `${formatCurrency(priceA)} + ${formatCurrency(priceB)} = ${formatCurrency(answer)}`;
  }

  const distractors = new Set<number>([answer]);
  const deltas = [500, -500, 1000, -1000, 1500, 2000];
  for (const d of shuffle(deltas, rng)) {
    if (distractors.size >= 4) break;
    const cand = answer + d;
    if (cand > 0) distractors.add(cand);
  }
  while (distractors.size < 4) {
    distractors.add(answer + distractors.size * 500);
  }

  const choicesArr = shuffle(Array.from(distractors), rng) as [
    Currency,
    Currency,
    Currency,
    Currency,
  ];
  const correctIndex = choicesArr.indexOf(answer) as 0 | 1 | 2 | 3;

  return {
    id: `aba_${idx}_${answer}`,
    prompt,
    choices: choicesArr,
    correctIndex,
    explanation,
  };
}

export function startAbacusMinigame(
  _state?: Pick<GameState, 'businesses'>,
  rng: RngFn = Math.random,
): AbacusMinigameState {
  const questions = [0, 1, 2].map((i) => buildAbacusQuestion(i, rng));
  return {
    kind: 'abacus',
    title: 'ดีดลูกคิดทอนเงินเร็ว',
    questions,
    currentIndex: 0,
    correctCount: 0,
    answersLog: [],
    finished: false,
    score: 0,
    feedbackText: 'คิดเลขการค้าให้แม่นยำและฉับไวทั้ง 3 บิล',
  };
}

export function submitAbacusAnswer(
  session: AbacusMinigameState,
  choiceIndex: number,
): AbacusMinigameState {
  if (session.finished) return session;
  const current = session.questions[session.currentIndex];
  if (!current || choiceIndex < 0 || choiceIndex > 3) return session;

  const correct = choiceIndex === current.correctIndex;
  const nextCorrect = session.correctCount + (correct ? 1 : 0);
  const nextLog = [
    ...session.answersLog,
    { questionId: current.id, chosen: choiceIndex, correct },
  ];
  const nextIndex = session.currentIndex + 1;
  const finished = nextIndex >= session.questions.length;

  return {
    ...session,
    currentIndex: finished ? session.currentIndex : nextIndex,
    correctCount: nextCorrect,
    answersLog: nextLog,
    finished,
    score: nextCorrect,
    feedbackText: finished
      ? `ปิดบัญชีครบ 3 บิล! คำนวณถูก ${nextCorrect}/3 ข้อ — ${current.explanation}`
      : `${correct ? 'ดีดลูกคิดเฉียบขาด!' : 'คลาดเคลื่อนไปนิด!'} ${current.explanation}`,
  };
}

// ==================== 4. LOCKPICK MECHANISM (สะเดาะกลอนลับ) ====================

export function startLockpickMinigame(
  _state?: Pick<GameState, 'underworld'>,
  rng: RngFn = Math.random,
): LockpickMinigameState {
  const secret: [number, number, number] = [
    rangeInt(0, 9, rng),
    rangeInt(0, 9, rng),
    rangeInt(0, 9, rng),
  ];
  return {
    kind: 'lockpick',
    title: 'สะเดาะกลอนลับ',
    secret,
    attemptsRemaining: 6,
    maxAttempts: 6,
    history: [],
    finished: false,
    unlocked: false,
    score: 0,
    feedbackText: 'หมุนเฟืองกลอนทั้ง 3 ช่อง (0–9) แล้วฟังเสียงสลักบอกว่าสูงหรือต่ำเกินไป',
  };
}

export function submitLockpickGuess(
  session: LockpickMinigameState,
  guess: [number, number, number],
): LockpickMinigameState {
  if (session.finished) return session;
  const safeGuess: [number, number, number] = [
    clamp(Math.round(guess[0]), 0, 9),
    clamp(Math.round(guess[1]), 0, 9),
    clamp(Math.round(guess[2]), 0, 9),
  ];
  const clues = [0, 1, 2].map((i) =>
    safeGuess[i] === session.secret[i]
      ? 'correct'
      : safeGuess[i] > session.secret[i]
        ? 'high'
        : 'low',
  ) as ['correct' | 'high' | 'low', 'correct' | 'high' | 'low', 'correct' | 'high' | 'low'];

  const history = [...session.history, { guess: safeGuess, clues }];
  const unlocked = clues.every((c) => c === 'correct');
  const attemptsRemaining = Math.max(0, session.attemptsRemaining - 1);
  const finished = unlocked || attemptsRemaining <= 0;
  const correctSlots = clues.filter((c) => c === 'correct').length;

  const score = unlocked
    ? attemptsRemaining >= 3
      ? 3
      : 2
    : correctSlots >= 2
      ? 1
      : 0;

  return {
    ...session,
    attemptsRemaining,
    history,
    finished,
    unlocked,
    score,
    feedbackText: unlocked
      ? `คลิ๊ก! กลอนลับเปิดออกสำเร็จ (รหัส ${session.secret.join('-')})`
      : finished
        ? `กลไกดีดล็อกแน่นหนาเกินไป (รหัสที่แท้จริงคือ ${session.secret.join('-')})`
        : `เข้าสลักแล้ว ${correctSlots}/3 ช่อง เหลือโอกาสลองอีก ${attemptsRemaining} ครั้ง`,
  };
}

// ==================== LAUNCHER & COMPLETION ====================

export function launchCareerMinigame(
  state: GameState,
  kind: CareerMinigameKind,
  rng: RngFn = Math.random,
): ActionResult {
  if (getActivityRemaining(state, 'career_minigame') < 1) {
    return {
      state,
      ok: false,
      message: 'ปีนี้เจ้าปฏิบัติงานพิเศษประจำตำแหน่งไปแล้ว ลองปีหน้า',
      tone: 'bad',
    };
  }

  let session: CareerMinigameSession;
  if (kind === 'petition') session = startPetitionMinigame(state, rng);
  else if (kind === 'meridian') session = startMeridianMinigame(state, rng);
  else if (kind === 'abacus') session = startAbacusMinigame(state, rng);
  else session = startLockpickMinigame(state, rng);

  return {
    state: {
      ...state,
      activeMinigame: session,
      phase: 'minigame',
    },
    ok: true,
    message: `เริ่มภารกิจพิเศษ: ${session.title}`,
    tone: 'neutral',
  };
}

export function finishCareerMinigame(
  state: GameState,
  session: CareerMinigameSession,
  rng: RngFn = Math.random,
): ActionResult {
  const score = clamp(session.score, 0, 3);
  const xpGain = 6 + score * 3; // 6..15 XP -> covers brief's +6..+14+
  const silverBonus =
    session.kind === 'petition'
      ? 2000 + score * 1500
      : session.kind === 'abacus'
        ? 2500 + score * 2000
        : session.kind === 'lockpick'
          ? 2000 + score * 2500
          : 1500 + score * 1000;

  const prevXp = state.workXp ?? 0;
  const nextXp = prevXp + xpGain;
  const levelInfo = getWorkLevelInfo(nextXp);

  const court = { ...state.court };
  const jianghu = { ...state.jianghu };
  let stats = { ...state.stats };
  let logKind: GameState['logs'][number]['kind'] = 'life';

  if (session.kind === 'petition') {
    court.merit += 6 + score * 5;
    court.emperorFavor = clamp(court.emperorFavor + score * 3, 0, 100);
    stats = clampStats({ ...stats, reputation: stats.reputation + score * 2, mind: stats.mind + 3 });
    logKind = 'court';
  } else if (session.kind === 'meridian') {
    jianghu.qiProgress = clamp(jianghu.qiProgress + 8 + score * 8, 0, 100);
    jianghu.sectMerit += 5 + score * 4;
    stats = clampStats({ ...stats, martial: stats.martial + score, mind: stats.mind + 4 });
    logKind = 'jianghu';
  } else if (session.kind === 'abacus') {
    stats = clampStats({ ...stats, intellect: stats.intellect + (score >= 2 ? 2 : 1), reputation: stats.reputation + score });
    logKind = 'commerce';
  } else {
    stats = clampStats({ ...stats, martial: stats.martial + (score >= 2 ? 2 : 0), mind: stats.mind + 3 });
    logKind = 'underworld';
  }

  const msg = `${session.title}: ผลงาน ${score}/3 — รับเบี้ยรางวัล ${formatCurrency(silverBonus)} และประสบการณ์ทำงาน +${xpGain} XP (ระดับ「${levelInfo.title}」)`;

  const nextState: GameState = {
    ...state,
    silver: state.silver + silverBonus,
    workXp: nextXp,
    workLevel: levelInfo.level,
    court,
    jianghu,
    stats,
    yearlyActionCounts: markActivityUsed(state, 'career_minigame'),
    activeMinigame: null,
    phase: 'playing',
    logs: appendLog(
      state.logs,
      {
        year: state.dynasty.yearNumber,
        age: state.character.age,
        kind: logKind,
        title: session.title,
        text: msg,
        tone: score >= 2 ? 'good' : 'neutral',
      },
      rng,
    ),
  };

  return {
    state: nextState,
    ok: true,
    message: msg,
    tone: score >= 2 ? 'good' : 'neutral',
  };
}
