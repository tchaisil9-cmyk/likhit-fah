import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Baby,
  Coins,
  Crown,
  Dices,
  Flame,
  Gem,
  HeartPulse,
  Lock,
  PackagePlus,
  RefreshCw,
  ScrollText,
  Skull,
  Sparkles,
  Swords,
  Unlock,
  Users,
  Wind,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
import { CIVIL_RANKS, DUEL_OPPONENTS, EXAM_QUESTIONS, GOODS_DEFS, QI_REALM_MAP, REGION_LIST } from '../../data';
import { ALL_EVENTS } from '../../data/events';
import {
  addConditionIfAbsent,
  buildAncestorRecord,
  clampStats,
  createChildNpc,
  createPlayerDuelFighter,
  normalizeWillShares,
  randomAppearance,
  resolveEvent,
  selectYearlyEvent,
  startDiceMinigame,
  startDuelMinigame,
  startExamMinigame,
  startFanTanMinigame,
  startHaggleMinigame,
  startPaiGowMinigame,
} from '../../engine';
import type { EraMood, ExamRank, GameState, LifeStage, QiRealm, RegionId } from '../../types/game';
import { clamp } from '../../utils/rng';
import type { ActivityOutcomeData } from './ActivityOutcomeModal';

export interface DevPanelModalProps {
  open: boolean;
  state: GameState;
  reducedMotion: boolean;
  onClose: () => void;
  onApplyState: (next: GameState, toastMsg?: string) => void;
  onAdvanceYear: () => void;
  onPreviewOutcome: (data: ActivityOutcomeData) => void;
  onJumpTo?: (target: 'caravan' | 'exam') => void;
  onDisableDevMode: () => void;
}

type DevTab = 'time' | 'stats' | 'world' | 'test';

function computeLifeStage(age: number): LifeStage {
  if (age <= 11) return 'childhood';
  if (age <= 17) return 'youth';
  if (age <= 39) return 'prime';
  if (age <= 59) return 'middle';
  return 'elder';
}

const MOOD_OPTIONS: Array<{ id: EraMood; label: string }> = [
  { id: 'prosperous', label: 'รุ่งเรือง' },
  { id: 'declining', label: 'เสื่อมโทรม' },
  { id: 'famine', label: 'ข้าวยากหมากแพง' },
  { id: 'border_war', label: 'สงครามชายแดน' },
  { id: 'chaos', label: 'กลียุค' },
];

const EXAM_PRESETS: Array<{ rank: ExamRank; officeRank: number; label: string }> = [
  { rank: 'none', officeRank: 0, label: 'ราษฎร' },
  { rank: 'xiucai', officeRank: 0, label: 'ซิ่วไฉ' },
  { rank: 'juren', officeRank: 9, label: 'ขุนนางขั้น 9' },
  { rank: 'jinshi', officeRank: 5, label: 'ขุนนางขั้น 5' },
  { rank: 'zhuangyuan', officeRank: 1, label: 'จอหงวน/ขั้น 1' },
];

export const DevPanelModal: React.FC<DevPanelModalProps> = ({
  open,
  state,
  reducedMotion,
  onClose,
  onApplyState,
  onAdvanceYear,
  onPreviewOutcome,
  onJumpTo,
  onDisableDevMode,
}) => {
  const [tab, setTab] = useState<DevTab>('time');

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const setAge = (targetAge: number) => {
    const safeAge = clamp(Math.round(targetAge), 0, 110);
    const delta = safeAge - state.character.age;
    const next: GameState = {
      ...state,
      character: {
        ...state.character,
        age: safeAge,
        lifeStage: computeLifeStage(safeAge),
      },
      dynasty: {
        ...state.dynasty,
        reignYear: Math.max(1, state.dynasty.reignYear + delta),
        yearNumber: Math.max(1, state.dynasty.yearNumber + delta),
      },
      npcs: state.npcs.map((n) =>
        n.alive ? { ...n, age: Math.max(0, n.age + delta) } : n,
      ),
      yearlyActionCounts: {},
    };
    onApplyState(next, `[Dev] ตั้งอายุเป็น ${safeAge} ปี และรีเซ็ตโควตาปีนี้แล้ว`);
  };

  const resetQuotas = () => {
    onApplyState(
      {
        ...state,
        yearlyActionCounts: {},
        court: { ...state.court, lastExamYear: 0 },
      },
      '[Dev] รีเซ็ตโควตากิจกรรมปีนี้และสิทธิ์สอบเคอจวี่แล้ว',
    );
  };

  const addMoney = (amount: number, label: string) => {
    onApplyState(
      { ...state, silver: Math.max(0, state.silver + amount) },
      `[Dev] ${label}`,
    );
  };

  const setMoney = (amount: number, label: string) => {
    onApplyState(
      { ...state, silver: Math.max(0, amount) },
      `[Dev] ${label}`,
    );
  };

  const modStat = (
    key: keyof GameState['stats'],
    delta: number,
  ) => {
    const nextStats = clampStats({
      ...state.stats,
      [key]: state.stats[key] + delta,
    });
    onApplyState({ ...state, stats: nextStats }, `[Dev] ปรับค่า ${key} ${delta > 0 ? `+${delta}` : delta}`);
  };

  const maxAllStats = () => {
    onApplyState(
      {
        ...state,
        character: { ...state.character, conditions: [] },
        stats: clampStats({
          health: 100,
          mind: 100,
          intellect: 100,
          charisma: 100,
          martial: 100,
          reputation: 85,
          karma: 80,
          filial: 100,
        }),
      },
      '[Dev] ฟื้นฟูค่าพลังเต็ม 100 และล้างโรคทั้งหมดแล้ว',
    );
  };

  const stepQiRealm = (delta: number) => {
    const nextRealm = clamp(state.jianghu.qiRealm + delta, 0, 5) as QiRealm;
    onApplyState(
      {
        ...state,
        jianghu: { ...state.jianghu, qiRealm: nextRealm, qiProgress: 0 },
      },
      `[Dev] ปรับขั้นลมปราณเป็น「${QI_REALM_MAP[nextRealm]?.name ?? nextRealm}」`,
    );
  };

  const applyRankPreset = (rank: ExamRank, officeRank: number, label: string) => {
    const civilTitle =
      officeRank === 0
        ? 'ราษฎรสามัญ'
        : CIVIL_RANKS.find((r) => r.rank === officeRank)?.title ?? `ขุนนางขั้น ${officeRank}`;
    onApplyState(
      {
        ...state,
        court: {
          ...state.court,
          examRank: rank,
          officeRank,
          officeTitle: civilTitle,
          track: officeRank !== 0 ? 'civil' : 'none',
          emperorFavor: officeRank !== 0 ? Math.max(state.court.emperorFavor, 60) : state.court.emperorFavor,
        },
      },
      `[Dev] เปลี่ยนตำแหน่งเป็น「${label}」แล้ว`,
    );
  };

  const setRegion = (regionId: RegionId) => {
    onApplyState(
      {
        ...state,
        character: { ...state.character, regionId },
      },
      `[Dev] ย้ายไปยัง「${REGION_LIST.find((r) => r.id === regionId)?.shortTitle ?? regionId}」แล้ว`,
    );
  };

  const setMood = (mood: EraMood) => {
    onApplyState(
      {
        ...state,
        dynasty: { ...state.dynasty, mood },
      },
      `[Dev] เปลี่ยนบรรยากาศยุคเป็น「${MOOD_OPTIONS.find((m) => m.id === mood)?.label ?? mood}」`,
    );
  };

  const triggerRandomEvent = () => {
    const def =
      selectYearlyEvent(ALL_EVENTS, state, { rng: Math.random }) ??
      ALL_EVENTS[Math.floor(Math.random() * ALL_EVENTS.length)];
    const resolved = resolveEvent(def, state);
    onClose();
    onApplyState(
      { ...state, phase: 'event', activeEvent: resolved },
      `[Dev] เปิดเหตุการณ์「${resolved.title}」`,
    );
  };

  const launchExam = () => {
    const session = startExamMinigame({
      tier: 'county',
      questionPool: EXAM_QUESTIONS,
      intellect: state.stats.intellect,
    });
    onClose();
    onApplyState({ ...state, phase: 'minigame', activeMinigame: session });
  };

  const launchDuel = () => {
    const opp = DUEL_OPPONENTS[Math.floor(Math.random() * Math.min(4, DUEL_OPPONENTS.length))];
    const playerFighter = createPlayerDuelFighter(state);
    const session = startDuelMinigame({
      title: `[Dev] ประลองกับ${opp.name}`,
      player: playerFighter,
      opponent: {
        name: opp.name,
        title: opp.title,
        hp: opp.maxHp,
        maxHp: opp.maxHp,
        qi: opp.maxQi,
        maxQi: opp.maxQi,
        attack: Math.round(10 + opp.martial * 0.4),
        defense: Math.round(6 + opp.martial * 0.25),
        qiRealm: opp.qiRealm,
        techniqueName: null,
        appearance: randomAppearance('male', 'martial_clan'),
      },
      opponentId: opp.id,
      rewardSilver: opp.rewardSilver,
      rewardFame: opp.rewardFame,
    });
    onClose();
    onApplyState({ ...state, phase: 'minigame', activeMinigame: session });
  };

  const launchDice = () => {
    const session = startDiceMinigame({
      betAmount: 1000,
      canDetectCheat: true,
      title: '[Dev] โรงบ่อนทอยเต๋า',
    });
    onClose();
    onApplyState({ ...state, phase: 'minigame', activeMinigame: session });
  };

  const launchFanTan = () => {
    const session = startFanTanMinigame({
      betAmount: 1000,
      title: '[Dev] โรงบ่อนทายถ้วยซ่อนเม็ด (Fan-Tan)',
    });
    onClose();
    onApplyState({ ...state, phase: 'minigame', activeMinigame: session });
  };

  const launchPaiGow = () => {
    const session = startPaiGowMinigame({
      betAmount: 1000,
      title: '[Dev] โรงบ่อนไพ่แต้มจีน (Pai Gow)',
    });
    onClose();
    onApplyState({ ...state, phase: 'minigame', activeMinigame: session });
  };

  const imprisonTwoYears = () => {
    const prevRem = state.prison?.yearsRemaining ?? 0;
    const nextRem = prevRem + 2;
    const nextTotal = (state.prison?.totalSentence ?? 0) + 2;
    onClose();
    onApplyState(
      {
        ...state,
        phase: 'playing',
        activeEvent: null,
        activeMinigame: null,
        prison: {
          yearsRemaining: nextRem,
          totalSentence: nextTotal,
          reason: '[Dev] ทดสอบต้องโทษคุกหลวง 2 ปี',
          escapeAttempts: state.prison?.escapeAttempts ?? 0,
          bribeCost: Math.max(3500, nextRem * 4000),
          arrestedYear: state.prison?.arrestedYear ?? state.dynasty.yearNumber,
        },
        underworld: {
          ...state.underworld,
          inPrisonYears: nextRem,
        },
      },
      `[Dev] ส่งเข้าคุกหลวง (+2 ปี → เหลือ ${nextRem} ปี)`,
    );
  };

  const releaseFromPrison = () => {
    onApplyState(
      {
        ...state,
        prison: null,
        underworld: {
          ...state.underworld,
          inPrisonYears: 0,
        },
      },
      '[Dev] ปล่อยตัวออกจากคุกหลวงแล้ว',
    );
  };

  const addTestHeirloom = (pawned: boolean) => {
    const id = `dev-heirloom-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    const value = pawned ? 12000 : 18000;
    onApplyState(
      {
        ...state,
        heirlooms: [
          ...state.heirlooms,
          {
            id,
            name: pawned ? 'ปิ่นหยกจำนำ (ทดสอบ)' : 'จี้หยกมังกร (ทดสอบ)',
            hanzi: '',
            category: 'jade',
            rarity: pawned ? 'rare' : 'imperial',
            description: pawned
              ? 'ของวิเศษทดสอบที่ติดจำนำอยู่กับโรงรับจำนำ'
              : 'ของวิเศษทดสอบสำหรับตรวจสอบการตั้งโชว์ มอบ และขาย',
            bonuses: { charisma: 3, reputation: 4 },
            value,
            generationAcquired: state.generation,
            pawned,
            pawnDebt: pawned ? Math.round(value * 0.65) : undefined,
            displayed: false,
          },
        ],
      },
      pawned ? '[Dev] เพิ่มของวิเศษติดจำนำ 1 ชิ้นแล้ว' : '[Dev] เพิ่มของวิเศษ 1 ชิ้นเข้ากระเป๋าแล้ว',
    );
  };

  const addCaravanCargo = () => {
    const existing = state.cargo.find((c) => c.goodsId === 'silk');
    const unitCost = GOODS_DEFS.silk.basePrice;
    const nextCargo = existing
      ? state.cargo.map((c) =>
          c.goodsId === 'silk' ? { ...c, quantity: c.quantity + 5 } : c,
        )
      : [...state.cargo, { goodsId: 'silk' as const, quantity: 5, unitCostPaid: unitCost }];
    onApplyState(
      { ...state, cargo: nextCargo },
      '[Dev] เพิ่มผ้าไหม +5 หน่วยลงเกวียนคาราวานแล้ว',
    );
  };

  const launchHaggle = () => {
    const goods = GOODS_DEFS.silk;
    const region = REGION_LIST.find((r) => r.id === state.character.regionId) ?? REGION_LIST[0];
    const session = startHaggleMinigame({
      goodsId: 'silk',
      goodsName: goods.name,
      regionId: region.id,
      regionName: region.shortTitle,
      mode: 'buy',
      quantity: 2,
      marketPrice: goods.basePrice,
      rumorHint: '[Dev] ทดสอบต่อรองราคาคาราวาน',
    });
    onClose();
    onApplyState({ ...state, phase: 'minigame', activeMinigame: session });
  };

  const addChildDev = () => {
    const partner = state.npcs.find((n) => n.alive && (n.relation === 'spouse' || n.relation === 'concubine'));
    const child = createChildNpc(state, partner ?? null);
    const nextNpcs = normalizeWillShares([...state.npcs, child]);
    onApplyState({ ...state, npcs: nextNpcs }, `[Dev] เพิ่มบุตร「${child.name}」เข้าสกุลแล้ว`);
  };

  const shiftAllNpcAffinity = (delta: number) => {
    onApplyState(
      {
        ...state,
        npcs: state.npcs.map((n) =>
          n.alive ? { ...n, affinity: clamp(n.affinity + delta, -100, 100) } : n,
        ),
      },
      `[Dev] ปรับความสัมพันธ์ NPC ทุกคน ${delta > 0 ? `+${delta}` : delta}`,
    );
  };

  const setJealousyAll = (val: number) => {
    onApplyState(
      {
        ...state,
        npcs: state.npcs.map((n) =>
          n.alive && (n.relation === 'spouse' || n.relation === 'concubine')
            ? { ...n, jealousy: val }
            : n,
        ),
      },
      `[Dev] ตั้งไฟหึงหวงเรือนหลังเป็น ${val}%`,
    );
  };

  const giveTestIllness = () => {
    onApplyState(
      {
        ...state,
        character: {
          ...state.character,
          conditions: addConditionIfAbsent(state.character.conditions, 'qi_deviation', 'โหมดนักพัฒนา'),
        },
      },
      '[Dev] เพิ่มอาการ「ธาตุไฟเข้าแทรก」แล้ว',
    );
  };

  const clearIllnesses = () => {
    onApplyState(
      { ...state, character: { ...state.character, conditions: [] } },
      '[Dev] ล้างโรคภัยและพิษทั้งหมดแล้ว',
    );
  };

  const triggerDeathPreview = () => {
    const deadState: GameState = {
      ...state,
      phase: 'death',
      character: {
        ...state.character,
        alive: false,
        causeOfDeath: 'ทดสอบจบชีวิตผ่านโหมดนักพัฒนา',
      },
    };
    const record = buildAncestorRecord(deadState);
    onClose();
    onApplyState({ ...deadState, deathSummary: record });
  };

  const previewPopup = (qualityTone: ActivityOutcomeData['qualityTone']) => {
    onClose();
    onPreviewOutcome({
      id: `dev-preview-${Date.now()}`,
      title: 'ทดสอบป๊อปอัปผลกิจกรรม',
      message:
        qualityTone === 'gold'
          ? 'แสงสีทองสว่างวาบกลางลานฝึก ปราณทั้งร่างหลอมรวมเป็นหนึ่งเดียวดั่งสายน้ำไหล!'
          : qualityTone === 'good'
            ? 'วันนี้การฝึกฝนราบรื่นดีเยี่ยม จิตใจสงบนิ่งและก้าวหน้ากว่าทุกครา'
            : qualityTone === 'bad'
              ? 'เสียสมาธิไปชั่วครู่ กระบวนท่าติดขัดเล็กน้อยแต่ยังพอประคองตัวได้'
              : 'ลมปราณตีกลับรุนแรง! ร่างกายสั่นสะท้านจนต้องรีบถอยตั้งหลัก',
      kind: qualityTone === 'gold' ? 'jianghu' : qualityTone === 'danger' ? 'warning' : 'life',
      tone: qualityTone === 'danger' ? 'danger' : qualityTone === 'bad' ? 'bad' : qualityTone === 'gold' ? 'gold' : 'good',
      qualityLabel:
        qualityTone === 'gold'
          ? 'วิเศษ!'
          : qualityTone === 'good'
            ? 'ราบรื่น'
            : qualityTone === 'bad'
              ? 'ไม่ราบรื่น'
              : 'วิกฤต!',
      qualityTone,
      age: state.character.age,
      silverDelta: qualityTone === 'gold' ? 12000 : qualityTone === 'bad' ? -500 : 0,
      statChanges: [
        {
          key: 'martial',
          label: 'วรยุทธ์',
          before: Math.max(0, state.stats.martial - 8),
          after: state.stats.martial,
          delta: qualityTone === 'danger' || qualityTone === 'bad' ? -6 : 8,
          min: 0,
          max: 100,
          color: '#c0392b',
          tierLabel: qualityTone === 'gold' ? 'ระดับตำนาน' : 'คล่องแคล่ว',
        },
        {
          key: 'health',
          label: 'พลานามัย',
          before: Math.max(0, state.stats.health - 4),
          after: state.stats.health,
          delta: qualityTone === 'danger' ? -12 : 4,
          min: 0,
          max: 100,
          color: '#249464',
          tierLabel: qualityTone === 'danger' ? 'อ่อนแรง' : 'แข็งแรงดี',
        },
      ],
      newConditions: qualityTone === 'danger' ? ['ธาตุไฟเข้าแทรก'] : [],
      curedConditions: [],
    });
  };

  return createPortal(
    <div
      className="tm-modal-backdrop tm-dev-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="dev-panel-title"
      onClick={onClose}
    >
      <div
        className={`tm-dev-panel ${reducedMotion ? '' : 'anim-sheet-up'}`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="tm-row-between">
          <div className="tm-row" style={{ gap: '0.45rem' }}>
            <span className="tm-dev-badge-icon"><Wrench size={16} /></span>
            <div>
              <h2 id="dev-panel-title" style={{ margin: 0, fontSize: '1.02rem' }}>
                โหมดนักพัฒนา (Dev Mode)
              </h2>
              <div className="tm-muted" style={{ fontSize: '0.72rem' }}>
                อายุ {state.character.age} ปี · ปี {state.dynasty.reignYear} · {REGION_LIST.find((r) => r.id === state.character.regionId)?.shortTitle}
              </div>
            </div>
          </div>
          <button type="button" className="tm-icon-btn" onClick={onClose} aria-label="ปิด">
            <X size={18} />
          </button>
        </div>

        {/* Sub-tabs */}
        <div className="tm-option-pills" style={{ gap: '0.32rem' }}>
          <button type="button" className={`tm-pill-btn ${tab === 'time' ? 'active' : ''}`} onClick={() => setTab('time')}>
            อายุ/เวลา
          </button>
          <button type="button" className={`tm-pill-btn ${tab === 'stats' ? 'active' : ''}`} onClick={() => setTab('stats')}>
            เงิน/พลัง
          </button>
          <button type="button" className={`tm-pill-btn ${tab === 'world' ? 'active' : ''}`} onClick={() => setTab('world')}>
            ยศ/โลก
          </button>
          <button type="button" className={`tm-pill-btn ${tab === 'test' ? 'active' : ''}`} onClick={() => setTab('test')}>
            มินิเกม/NPC
          </button>
        </div>

        {/* Tab: Time & Age */}
        {tab === 'time' && (
          <div className="tm-stack" style={{ gap: '0.55rem' }}>
            <div className="tm-dev-grid">
              <button type="button" className="tm-btn tm-btn-sm tm-btn-primary" onClick={() => { onClose(); onAdvanceYear(); }}>
                <Zap size={14} /> +1 ปี (ปกติ)
              </button>
              <button type="button" className="tm-btn tm-btn-sm" onClick={() => setAge(state.character.age + 5)}>
                +5 ปี (ข้ามวัย)
              </button>
              <button type="button" className="tm-btn tm-btn-sm" onClick={() => setAge(state.character.age + 10)}>
                +10 ปี
              </button>
              <button type="button" className="tm-btn tm-btn-sm tm-btn-jade" onClick={resetQuotas}>
                <RefreshCw size={14} /> รีเซ็ตโควตาปีนี้
              </button>
            </div>

            <div className="tm-muted" style={{ fontSize: '0.76rem', fontWeight: 700 }}>
              วาร์ปไปช่วงอายุ (ปลดล็อกกิจกรรม &amp; เปลี่ยนหน้าตาตามวัย)
            </div>
            <div className="tm-dev-grid-3">
              {[0, 6, 12, 16, 18, 25, 40, 65, 80].map((a) => (
                <button
                  key={a}
                  type="button"
                  className={`tm-btn tm-btn-sm ${state.character.age === a ? 'tm-btn-gold' : ''}`}
                  onClick={() => setAge(a)}
                >
                  อายุ {a}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Tab: Money & Stats */}
        {tab === 'stats' && (
          <div className="tm-stack" style={{ gap: '0.55rem' }}>
            <div className="tm-muted" style={{ fontSize: '0.76rem', fontWeight: 700 }}>
              ทดสอบเงิน (สลับเช็กไอคอน ทอง / เงิน / อีแปะ)
            </div>
            <div className="tm-dev-grid">
              <button type="button" className="tm-btn tm-btn-sm tm-btn-gold" onClick={() => addMoney(100000, 'เพิ่ม +10 ตำลึงทอง')}>
                <Coins size={13} /> +10 ทอง
              </button>
              <button type="button" className="tm-btn tm-btn-sm" onClick={() => setMoney(5000, 'ตั้งเงินเป็น 5 ตำลึงเงิน')}>
                ตั้ง 5 เงิน
              </button>
              <button type="button" className="tm-btn tm-btn-sm" onClick={() => setMoney(500, 'ตั้งเงินเป็น 500 อีแปะ')}>
                ตั้ง 500 อีแปะ
              </button>
              <button type="button" className="tm-btn tm-btn-sm tm-btn-danger" onClick={() => setMoney(0, 'ล้างเงินเป็น 0')}>
                ตั้ง 0 อีแปะ
              </button>
            </div>

            <button type="button" className="tm-btn tm-btn-sm tm-btn-jade tm-btn-block" onClick={maxAllStats}>
              <Sparkles size={14} /> ค่าพลังเต็ม 100 + ล้างโรคทั้งหมด
            </button>

            <div className="tm-dev-stat-list">
              {(
                [
                  ['health', 'พลานามัย'],
                  ['mind', 'ขวัญใจ'],
                  ['intellect', 'ปัญญา'],
                  ['martial', 'วรยุทธ์'],
                  ['charisma', 'รูปโฉม/บารมี'],
                  ['reputation', 'เกียรติยศ'],
                  ['karma', 'ธรรมะ'],
                ] as Array<[keyof GameState['stats'], string]>
              ).map(([key, label]) => (
                <div key={key} className="tm-row-between" style={{ fontSize: '0.82rem' }}>
                  <span>
                    {label}: <strong>{state.stats[key]}</strong>
                  </span>
                  <div className="tm-row" style={{ gap: '0.3rem' }}>
                    <button type="button" className="tm-btn tm-btn-sm" onClick={() => modStat(key, -20)}>
                      -20
                    </button>
                    <button type="button" className="tm-btn tm-btn-sm" onClick={() => modStat(key, 20)}>
                      +20
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Tab: World, Rank & Qi */}
        {tab === 'world' && (
          <div className="tm-stack" style={{ gap: '0.55rem' }}>
            <div className="tm-muted" style={{ fontSize: '0.76rem', fontWeight: 700 }}>
              ลมปราณปัจจุบัน: {QI_REALM_MAP[state.jianghu.qiRealm]?.name} (ขั้น {state.jianghu.qiRealm}/5)
            </div>
            <div className="tm-dev-grid">
              <button type="button" className="tm-btn tm-btn-sm" onClick={() => stepQiRealm(-1)}>
                <Wind size={13} /> ลดขั้น -1
              </button>
              <button type="button" className="tm-btn tm-btn-sm tm-btn-jade" onClick={() => stepQiRealm(1)}>
                <Wind size={13} /> เลื่อนขั้น +1
              </button>
            </div>

            <div className="tm-muted" style={{ fontSize: '0.76rem', fontWeight: 700 }}>
              ตำแหน่งราชสำนัก (ทดสอบชุดขุนนาง &amp; แท็บการงาน)
            </div>
            <div className="tm-dev-grid-3">
              {EXAM_PRESETS.map((p) => (
                <button
                  key={p.label}
                  type="button"
                  className={`tm-btn tm-btn-sm ${state.court.officeRank === p.officeRank && state.court.examRank === p.rank ? 'tm-btn-gold' : ''}`}
                  onClick={() => applyRankPreset(p.rank, p.officeRank, p.label)}
                >
                  <Crown size={12} /> {p.label}
                </button>
              ))}
            </div>

            <div className="tm-muted" style={{ fontSize: '0.76rem', fontWeight: 700 }}>
              ย้ายดินแดน (ทดสอบฉากหลังสีน้ำ)
            </div>
            <div className="tm-dev-grid">
              {REGION_LIST.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  className={`tm-btn tm-btn-sm ${state.character.regionId === r.id ? 'tm-btn-primary' : ''}`}
                  onClick={() => setRegion(r.id)}
                >
                  {r.shortTitle}
                </button>
              ))}
            </div>

            <div className="tm-muted" style={{ fontSize: '0.76rem', fontWeight: 700 }}>
              บรรยากาศยุค (ทดสอบเพลง &amp; อนุภาค)
            </div>
            <div className="tm-dev-grid-3">
              {MOOD_OPTIONS.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  className={`tm-btn tm-btn-sm ${state.dynasty.mood === m.id ? 'tm-btn-primary' : ''}`}
                  onClick={() => setMood(m.id)}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Tab: Minigames, Events, NPC & Previews */}
        {tab === 'test' && (
          <div className="tm-stack" style={{ gap: '0.55rem' }}>
            <div className="tm-muted" style={{ fontSize: '0.76rem', fontWeight: 700 }}>
              เปิดมินิเกม &amp; เหตุการณ์ทันที
            </div>
            <div className="tm-dev-grid">
              <button type="button" className="tm-btn tm-btn-sm tm-btn-gold" onClick={triggerRandomEvent}>
                <Sparkles size={13} /> สุ่มเหตุการณ์จร
              </button>
              <button type="button" className="tm-btn tm-btn-sm" onClick={launchExam}>
                <ScrollText size={13} /> สอบเคอจวี่
              </button>
              <button type="button" className="tm-btn tm-btn-sm" onClick={launchDuel}>
                <Swords size={13} /> ประลองยุทธ์
              </button>
              <button type="button" className="tm-btn tm-btn-sm" onClick={launchDice}>
                <Dices size={13} /> ทอยเต๋า
              </button>
              <button type="button" className="tm-btn tm-btn-sm" onClick={launchFanTan}>
                <Coins size={13} /> Fan-Tan
              </button>
              <button type="button" className="tm-btn tm-btn-sm" onClick={launchPaiGow}>
                <Sparkles size={13} /> Pai Gow
              </button>
              <button type="button" className="tm-btn tm-btn-sm" onClick={launchHaggle}>
                <Coins size={13} /> ต่อรองคาราวาน
              </button>
              <button type="button" className="tm-btn tm-btn-sm tm-btn-danger" onClick={triggerDeathPreview}>
                <Skull size={13} /> จบชีวิต/ดูมรดก
              </button>
            </div>

            <div className="tm-muted" style={{ fontSize: '0.76rem', fontWeight: 700 }}>
              QA รอบ 8: คุกหลวง · ของวิเศษ · คาราวาน
            </div>
            <div className="tm-dev-grid">
              <button type="button" className="tm-btn tm-btn-sm tm-btn-danger" onClick={imprisonTwoYears}>
                <Lock size={13} /> ขังคุก 2 ปี
              </button>
              <button type="button" className="tm-btn tm-btn-sm tm-btn-jade" onClick={releaseFromPrison}>
                <Unlock size={13} /> ปล่อยพ้นคุก
              </button>
              <button type="button" className="tm-btn tm-btn-sm tm-btn-gold" onClick={() => addTestHeirloom(false)}>
                <Gem size={13} /> +ของวิเศษ
              </button>
              <button type="button" className="tm-btn tm-btn-sm" onClick={() => addTestHeirloom(true)}>
                <Gem size={13} /> +ของติดจำนำ
              </button>
              <button type="button" className="tm-btn tm-btn-sm tm-btn-jade" onClick={addCaravanCargo}>
                <PackagePlus size={13} /> +5 สินค้าคาราวาน
              </button>
              {onJumpTo && (
                <button
                  type="button"
                  className="tm-btn tm-btn-sm"
                  onClick={() => {
                    onJumpTo('caravan');
                    onClose();
                  }}
                >
                  <Coins size={13} /> ไปหน้าคาราวาน
                </button>
              )}
              {onJumpTo && (
                <button
                  type="button"
                  className="tm-btn tm-btn-sm"
                  onClick={() => {
                    onJumpTo('exam');
                    onClose();
                  }}
                >
                  <ScrollText size={13} /> ไปหน้าสอบ/งาน
                </button>
              )}
            </div>

            <div className="tm-muted" style={{ fontSize: '0.76rem', fontWeight: 700 }}>
              NPC &amp; สุขภาพ
            </div>
            <div className="tm-dev-grid">
              <button type="button" className="tm-btn tm-btn-sm tm-btn-jade" onClick={addChildDev}>
                <Baby size={13} /> เพิ่มบุตร 1 คน
              </button>
              <button type="button" className="tm-btn tm-btn-sm" onClick={() => shiftAllNpcAffinity(25)}>
                <Users size={13} /> มิตรทุกคน +25
              </button>
              <button type="button" className="tm-btn tm-btn-sm" onClick={() => shiftAllNpcAffinity(-25)}>
                <Users size={13} /> มิตรทุกคน -25
              </button>
              <button type="button" className="tm-btn tm-btn-sm" onClick={() => setJealousyAll(80)}>
                <Flame size={13} /> หึงหวง 80%
              </button>
              <button type="button" className="tm-btn tm-btn-sm tm-btn-danger" onClick={giveTestIllness}>
                <HeartPulse size={13} /> ติดธาตุไฟ
              </button>
              <button type="button" className="tm-btn tm-btn-sm tm-btn-jade" onClick={clearIllnesses}>
                <HeartPulse size={13} /> หายป่วยหมด
              </button>
            </div>

            <div className="tm-muted" style={{ fontSize: '0.76rem', fontWeight: 700 }}>
              พรีวิวป๊อปอัปผลลัพธ์
            </div>
            <div className="tm-dev-grid">
              <button type="button" className="tm-btn tm-btn-sm tm-btn-gold" onClick={() => previewPopup('gold')}>
                วิเศษ!
              </button>
              <button type="button" className="tm-btn tm-btn-sm tm-btn-jade" onClick={() => previewPopup('good')}>
                ราบรื่น
              </button>
              <button type="button" className="tm-btn tm-btn-sm" onClick={() => previewPopup('bad')}>
                ไม่ราบรื่น
              </button>
              <button type="button" className="tm-btn tm-btn-sm tm-btn-danger" onClick={() => previewPopup('danger')}>
                วิกฤต!
              </button>
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="tm-row" style={{ gap: '0.5rem', marginTop: '0.2rem' }}>
          <button
            type="button"
            className="tm-btn tm-btn-sm"
            style={{ flex: 1 }}
            onClick={() => {
              onDisableDevMode();
              onClose();
            }}
          >
            ปิด Dev Mode
          </button>
          <button type="button" className="tm-btn tm-btn-sm tm-btn-primary" style={{ flex: 1 }} onClick={onClose}>
            ซ่อนแผง
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
};
