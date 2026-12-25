import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Award,
  BookOpen,
  Brain,
  Coins,
  Compass,
  Crown,
  Heart,
  HeartHandshake,
  Shield,
  Skull,
  Smile,
  Sparkles,
  Stethoscope,
  Swords,
  UserCheck,
  Users,
  Wind,
} from 'lucide-react';
import { QI_REALM_MAP } from '../../data/martial';
import { REGIONS } from '../../data/regions';
import { getWorkLevelInfo } from '../../engine/careerMinigames';
import { getNpcRelationLabelTh, isImprisoned } from '../../engine/helpers';
import type { Currency, GameState, LogKind, NpcPerson, StatKey, ThemeMode } from '../../types/game';
import { formatCurrencyDelta } from '../../utils/currency';
import { ChinesePortrait } from '../common/ChinesePortrait';
import { HighlightText } from '../common/HighlightText';

export type OutcomeTone = 'good' | 'neutral' | 'bad' | 'danger' | 'gold';

export interface OutcomeStatChange {
  key:
    | StatKey
    | 'qiProgress'
    | 'npcAffinity'
    | 'npcRomance'
    | 'clanPrestige'
    | 'courtMerit'
    | 'emperorFavor'
    | 'jianghuFame';
  label: string;
  before: number;
  after: number;
  delta: number;
  min: number;
  max: number;
  unit?: string;
  color: string;
  tierLabel: string;
}

export interface OutcomeStatusHighlight {
  label: string;
  value: string;
  tone: 'gold' | 'good' | 'neutral' | 'warn' | 'danger';
}

export interface ParsedInlineDelta {
  label: string;
  deltaText: string;
  isPos: boolean;
  cappedNote?: string;
}

export interface ActivityOutcomeData {
  id: string;
  title: string;
  message: string;
  kind: LogKind;
  tone: OutcomeTone;
  qualityLabel: string;
  qualityTone: 'gold' | 'good' | 'neutral' | 'bad' | 'danger';
  age: number;
  silverDelta: Currency;
  workXpDelta?: number;
  workLevelTitle?: string;
  workLevelPct?: number;
  statChanges: OutcomeStatChange[];
  /** Inline +/- tokens stripped out of the narrative that were not already shown as animated bars (e.g. capped at 100). */
  extraDeltas?: ParsedInlineDelta[];
  statusHighlights?: OutcomeStatusHighlight[];
  qiBreakthroughName?: string;
  newConditions: string[];
  curedConditions: string[];
  speakerNpc?: NpcPerson;
  choiceLabel?: string;
}

const STAT_META: Record<
  StatKey,
  { label: string; min: number; max: number; color: string }
> = {
  health: { label: 'สุขภาพ', min: 0, max: 100, color: '#249464' },
  mind: { label: 'ความสุข', min: 0, max: 100, color: '#d49a2a' },
  intellect: { label: 'ปัญญา', min: 0, max: 100, color: '#3b6ea5' },
  charisma: { label: 'เสน่ห์', min: 0, max: 100, color: '#c85a7d' },
  martial: { label: 'วรยุทธ์', min: 0, max: 100, color: '#c0392b' },
  reputation: { label: 'ชื่อเสียง', min: -100, max: 100, color: '#8f6b24' },
  karma: { label: 'ธรรมะ', min: -100, max: 100, color: '#2b7a78' },
  filial: { label: 'ความกตัญญู', min: 0, max: 100, color: '#b84a39' },
};

const STAT_ORDER: StatKey[] = [
  'intellect',
  'martial',
  'health',
  'mind',
  'filial',
  'charisma',
  'reputation',
  'karma',
];

const DEFAULT_TITLES_BY_KIND: Record<LogKind, string> = {
  life: 'กิจกรรมประจำปี',
  event: 'ลิขิตชะตาจร',
  court: 'ราชกิจในวังหลวง',
  jianghu: 'เรื่องราวยุทธภพ',
  commerce: 'การค้าและทรัพย์สิน',
  clan: 'เรือนสกุลและครอบครัว',
  underworld: 'วิถีใต้หล้า',
  health: 'สุขภาพและโอสถ',
  warning: 'เหตุเตือนภัย',
  milestone: 'หมุดหมายชีวิต',
  travel: 'การเดินทางข้ามแคว้น',
};

function getStatTierLabel(key: OutcomeStatChange['key'], value: number): string {
  if (key === 'npcAffinity') {
    if (value >= 75) return 'รักใคร่สนิท';
    if (value >= 40) return 'เป็นมิตร';
    if (value >= 10) return 'คุ้นเคย';
    if (value <= -50) return 'เคียดแค้น';
    if (value <= -15) return 'หมางเมิน';
    return 'เฉยชา';
  }
  if (key === 'reputation') {
    if (value >= 75) return 'เลื่องลือใต้หล้า';
    if (value >= 40) return 'มีชื่อเสียง';
    if (value >= 10) return 'เป็นที่รู้จัก';
    if (value <= -50) return 'อื้อฉาว';
    if (value <= -15) return 'น่ากังขา';
    return 'คนธรรมดา';
  }
  if (key === 'karma') {
    if (value >= 70) return 'จอมธรรมะ';
    if (value >= 30) return 'จิตกุศล';
    if (value <= -70) return 'มารร้าย';
    if (value <= -30) return 'สายอธรรม';
    return 'เป็นกลาง';
  }
  if (key === 'qiProgress') {
    if (value >= 90) return 'จ่อทะลวงด่าน';
    if (value >= 60) return 'กล้าแกร่ง';
    if (value >= 30) return 'ก้าวหน้า';
    return 'เพาะบ่ม';
  }
  if (key === 'clanPrestige') {
    if (value >= 80) return 'เกรียงไกร';
    if (value >= 50) return 'มั่นคง';
    if (value >= 25) return 'กำลังเติบโต';
    return 'เพิ่งก่อร่าง';
  }
  if (key === 'courtMerit') return 'ผลงานราชการ';
  if (key === 'emperorFavor') {
    if (value >= 80) return 'โปรดปรานยิ่ง';
    if (value >= 50) return 'ไว้วางใจ';
    return 'ทั่วไป';
  }
  if (key === 'jianghuFame') return 'ชื่อยุทธภพ';
  if (key === 'health') {
    if (value >= 85) return 'แข็งแกร่งดั่งหิน';
    if (value >= 65) return 'แข็งแรงดี';
    if (value >= 45) return 'ปกติ';
    if (value >= 25) return 'อ่อนแรง';
    return 'ทรุดโทรม';
  }
  if (key === 'mind') {
    if (value >= 85) return 'เปี่ยมสุข';
    if (value >= 65) return 'เบิกบาน';
    if (value >= 45) return 'สงบนิ่ง';
    if (value >= 25) return 'หวั่นไหว';
    return 'ทุกข์ตรม';
  }
  if (key === 'filial') {
    if (value >= 85) return 'ยอดกตัญญู';
    if (value >= 65) return 'นอบน้อมยิ่ง';
    if (value >= 45) return 'รู้คุณ';
    if (value >= 25) return 'ห่างเหิน';
    return 'เนรคุณ';
  }
  if (key === 'charisma') {
    if (value >= 85) return 'สง่าราศีล้ำ';
    if (value >= 65) return 'งามสง่า';
    if (value >= 45) return 'ดูดี';
    if (value >= 25) return 'ธรรมดา';
    return 'หม่นหมอง';
  }
  if (value >= 85) return 'ระดับตำนาน';
  if (value >= 65) return 'เชี่ยวชาญ';
  if (value >= 45) return 'คล่องแคล่ว';
  if (value >= 25) return 'กำลังพัฒนา';
  return 'เริ่มต้น';
}

function getStatIcon(key: OutcomeStatChange['key']) {
  switch (key) {
    case 'health':
      return <Heart size={14} />;
    case 'mind':
      return <Smile size={14} />;
    case 'intellect':
      return <Brain size={14} />;
    case 'charisma':
      return <Sparkles size={14} />;
    case 'martial':
      return <Swords size={14} />;
    case 'reputation':
      return <Award size={14} />;
    case 'karma':
      return <Shield size={14} />;
    case 'filial':
      return <HeartHandshake size={14} />;
    case 'qiProgress':
      return <Wind size={14} />;
    case 'npcAffinity':
      return <Users size={14} />;
    case 'clanPrestige':
      return <Crown size={14} />;
    case 'courtMerit':
      return <Award size={14} />;
    case 'emperorFavor':
      return <Crown size={14} />;
    case 'jianghuFame':
      return <Swords size={14} />;
  }
}

function getKindVisual(kind: LogKind, tone: OutcomeTone): {
  icon: React.ReactNode;
  className: string;
} {
  if (tone === 'danger') {
    return { icon: <Skull size={22} />, className: 'is-danger' };
  }
  switch (kind) {
    case 'jianghu':
      return { icon: <Swords size={22} />, className: 'is-cinnabar' };
    case 'court':
      return { icon: <Crown size={22} />, className: 'is-gold' };
    case 'commerce':
      return { icon: <Coins size={22} />, className: 'is-gold' };
    case 'clan':
      return { icon: <Users size={22} />, className: 'is-cinnabar' };
    case 'health':
      return { icon: <Stethoscope size={22} />, className: 'is-jade' };
    case 'travel':
      return { icon: <Compass size={22} />, className: 'is-indigo' };
    case 'underworld':
      return { icon: <AlertTriangle size={22} />, className: 'is-danger' };
    case 'milestone':
      return { icon: <UserCheck size={22} />, className: 'is-gold' };
    case 'warning':
      return { icon: <AlertTriangle size={22} />, className: 'is-danger' };
    case 'event':
      return { icon: <Sparkles size={22} />, className: 'is-indigo' };
    case 'life':
    default:
      return { icon: <BookOpen size={22} />, className: 'is-jade' };
  }
}

/** Extract trailing +/- stat summaries (parenthesized or bare) so prose and stat deltas stay visually separated. */
function extractNarrativeAndDeltas(raw: string): {
  narrative: string;
  parsed: ParsedInlineDelta[];
} {
  let narrative = raw.trim();
  const parsed: ParsedInlineDelta[] = [];
  const tokenRe = /([ก-๙a-zA-Z\s/]{2,26}?)\s*([+-]\s*\d+(?:\.\d+)?%?)/g;

  const parseSegment = (segment: string): ParsedInlineDelta[] => {
    const items: ParsedInlineDelta[] = [];
    const parts = segment
      .split(/[,·]+/)
      .map((p) => p.trim())
      .filter(Boolean);
    for (const part of parts) {
      tokenRe.lastIndex = 0;
      const m = /^([ก-๙a-zA-Z\s/]{1,26}?)\s*([+-]\s*\d+(?:\.\d+)?%?)$/.exec(part);
      if (m) {
        const label = m[1].replace(/\s+/g, ' ').trim();
        const deltaText = m[2].replace(/\s+/g, '');
        if (label && !label.includes('จ่าย') && !label.includes('ราคา')) {
          items.push({ label, deltaText, isPos: deltaText.startsWith('+') });
        }
      }
    }
    return items;
  };

  // 1) Strip trailing parenthesized delta list e.g. "(กตัญญู +3, ความสุข +5)"
  const parenMatch = /\s*\(([^()]*[+-]\d+(?:\.\d+)?%?(?:\s*[,·]\s*[^()]*[+-]\d+(?:\.\d+)?%?)*)\)\s*$/.exec(narrative);
  if (parenMatch) {
    const extracted = parseSegment(parenMatch[1]);
    if (extracted.length > 0) {
      parsed.push(...extracted);
      narrative = narrative.slice(0, parenMatch.index).trim();
    }
  }

  // 2) Strip trailing bare delta list e.g. "ฝึกหมัดมวยกลางลานดิน วรยุทธ์ +6, ลมปราณคืบหน้า +13%"
  const bareMatch = /\s+([ก-๙a-zA-Z/]{2,22}\s*[+-]\s*\d+(?:\.\d+)?%?(?:\s*[,·]\s*[ก-๙a-zA-Z\s/]{2,24}\s*[+-]\s*\d+(?:\.\d+)?%?)*)\s*$/.exec(narrative);
  if (bareMatch) {
    const extracted = parseSegment(bareMatch[1]);
    if (extracted.length > 0) {
      parsed.push(...extracted);
      narrative = narrative.slice(0, bareMatch.index).replace(/[,·\s—-]+$/, '').trim();
    }
  }

  // Deduplicate keeping first occurrence
  const seen = new Set<string>();
  const unique = parsed.filter((d) => {
    const k = `${d.label}:${d.deltaText}`;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });

  return { narrative: narrative || raw.trim(), parsed: unique };
}

export function buildOutcomeData(
  prevState: GameState,
  nextState: GameState,
  options: {
    message: string;
    tone?: OutcomeTone;
    fallbackTitle?: string;
    fallbackKind?: LogKind;
    speakerNpc?: NpcPerson;
    choiceLabel?: string;
  },
): ActivityOutcomeData {
  const prevLastId = prevState.logs[prevState.logs.length - 1]?.id;
  const nextLastLog = nextState.logs[nextState.logs.length - 1];
  const latestLog =
    nextLastLog && nextLastLog.id !== prevLastId ? nextLastLog : undefined;

  const kind: LogKind = latestLog?.kind ?? options.fallbackKind ?? 'life';
  const title = latestLog?.title || options.fallbackTitle || DEFAULT_TITLES_BY_KIND[kind];
  const rawTone: OutcomeTone = options.tone ?? latestLog?.tone ?? 'neutral';

  const silverDelta = nextState.silver - prevState.silver;
  const prevWorkXp = prevState.workXp ?? 0;
  const nextWorkXp = nextState.workXp ?? 0;
  const workXpDelta = nextWorkXp > prevWorkXp ? nextWorkXp - prevWorkXp : undefined;
  const workInfo = workXpDelta ? getWorkLevelInfo(nextWorkXp) : undefined;
  const workLevelPct = workInfo
    ? Math.min(100, Math.round((workInfo.currentXp / Math.max(1, workInfo.nextThreshold)) * 100))
    : undefined;
  const statChanges: OutcomeStatChange[] = [];

  // Detect single-NPC shifts across affinity, romance, relation, romanceStage, pregnancy, or newly added NPCs!
  const npcDiffs: Array<{
    prev?: NpcPerson;
    npc: NpcPerson;
    affBefore: number;
    affAfter: number;
    affDelta: number;
    romBefore: number;
    romAfter: number;
    romDelta: number;
    stageChanged: boolean;
    newlyAdded: boolean;
    becamePregnant: boolean;
  }> = [];
  const prevNpcMap = new Map(prevState.npcs.map((n) => [n.id, n]));
  const nextNpcIds = new Set(nextState.npcs.map((n) => n.id));
  for (const n of nextState.npcs) {
    if (!n.alive) continue;
    const prevN = prevNpcMap.get(n.id);
    if (!prevN) {
      npcDiffs.push({
        npc: n,
        affBefore: n.affinity,
        affAfter: n.affinity,
        affDelta: 0,
        romBefore: n.romance ?? 0,
        romAfter: n.romance ?? 0,
        romDelta: 0,
        stageChanged: false,
        newlyAdded: true,
        becamePregnant: Boolean(n.pregnant),
      });
      continue;
    }
    const affDelta = Math.round(n.affinity) - Math.round(prevN.affinity);
    const prevRom = prevN.romance ?? (prevN.relation === 'spouse' ? 75 : prevN.relation === 'lover' ? 60 : 30);
    const nextRom = n.romance ?? prevRom;
    const romDelta = Math.round(nextRom) - Math.round(prevRom);
    const stageChanged =
      prevN.relation !== n.relation ||
      prevN.romanceStage !== n.romanceStage ||
      prevN.betrothalItem !== n.betrothalItem ||
      prevN.hasPrenup !== n.hasPrenup;
    const becamePregnant = Boolean(!prevN.pregnant && n.pregnant);
    if (affDelta !== 0 || romDelta !== 0 || stageChanged || becamePregnant) {
      npcDiffs.push({
        prev: prevN,
        npc: n,
        affBefore: Math.round(prevN.affinity),
        affAfter: Math.round(n.affinity),
        affDelta,
        romBefore: Math.round(prevRom),
        romAfter: Math.round(nextRom),
        romDelta,
        stageChanged,
        newlyAdded: false,
        becamePregnant,
      });
    }
  }

  let resolvedSpeaker = options.speakerNpc;
  if (resolvedSpeaker) {
    // Always use freshest live NPC object so relation pill shows updated status (e.g. คู่หมั้น instead of คนรัก!)
    const freshSpeaker = nextState.npcs.find((n) => n.id === resolvedSpeaker!.id);
    if (freshSpeaker) resolvedSpeaker = freshSpeaker;
  } else if (npcDiffs.length === 1) {
    resolvedSpeaker = npcDiffs[0].npc;
  }

  // If 1 specific NPC changed affinity / romance, surface dedicated animated bars FIRST!
  if (npcDiffs.length === 1) {
    const diff = npcDiffs[0];
    if (diff.affDelta !== 0) {
      statChanges.push({
        key: 'npcAffinity',
        label: `ความสัมพันธ์กับ${diff.npc.name}`,
        before: diff.affBefore,
        after: diff.affAfter,
        delta: diff.affDelta,
        min: -100,
        max: 100,
        color: diff.affDelta >= 0 ? '#1f7a58' : '#c0392b',
        tierLabel: getStatTierLabel('npcAffinity', diff.affAfter),
      });
    }
    if (diff.romDelta !== 0) {
      statChanges.push({
        key: 'npcRomance',
        label: `โรแมนติกกับ${diff.npc.name}`,
        before: diff.romBefore,
        after: diff.romAfter,
        delta: diff.romDelta,
        min: 0,
        max: 100,
        unit: '%',
        color: diff.romDelta >= 0 ? '#d9487f' : '#9b4a57',
        tierLabel: diff.romAfter >= 80 ? 'คลั่งรัก' : diff.romAfter >= 55 ? 'หวานชื่น' : diff.romAfter >= 30 ? 'เริ่มมีใจ' : 'แผ่วเบา',
      });
    }
  }

  // Build universal game-wide status highlight strips (shown clearly under เรื่องราวที่เกิดขึ้น)
  const statusHighlights: OutcomeStatusHighlight[] = [];

  // 1. Relationship & romance stage changes
  for (const diff of npcDiffs) {
    if (diff.newlyAdded && diff.npc.relation === 'crush') {
      statusHighlights.push({
        label: 'สถานะความสัมพันธ์',
        value: `พบคนคุยใหม่: ${diff.npc.name}`,
        tone: 'gold',
      });
    } else if (diff.newlyAdded && diff.npc.relation === 'spouse') {
      statusHighlights.push({
        label: 'สถานะสมรส',
        value: `แต่งงานกับ ${diff.npc.name}`,
        tone: 'gold',
      });
    } else if (diff.newlyAdded && diff.npc.relation === 'concubine') {
      statusHighlights.push({
        label: 'สถานะเรือนหลัง',
        value: `รับภรรยารอง: ${diff.npc.name}`,
        tone: 'gold',
      });
    } else if (diff.prev && (diff.prev.relation !== diff.npc.relation || diff.prev.romanceStage !== diff.npc.romanceStage)) {
      const prevLabel = getNpcRelationLabelTh(diff.prev, prevState.character.age, prevState.character.motherId);
      const nextLabel = getNpcRelationLabelTh(diff.npc, nextState.character.age, nextState.character.motherId);
      statusHighlights.push({
        label: 'สถานะความสัมพันธ์',
        value: `${prevLabel} → ${nextLabel}`,
        tone: diff.npc.relation === 'rival' ? 'danger' : 'gold',
      });
    }
    if (diff.prev && !diff.prev.betrothalItem && diff.npc.betrothalItem) {
      statusHighlights.push({
        label: 'ของหมั้น',
        value: diff.npc.betrothalItem,
        tone: 'gold',
      });
    }
    if (diff.prev && !diff.prev.hasPrenup && diff.npc.hasPrenup) {
      statusHighlights.push({
        label: 'หนังสือสินสอด',
        value: 'ลงนามก่อนสมรสแล้ว',
        tone: 'good',
      });
    }
    if (diff.becamePregnant) {
      statusHighlights.push({
        label: 'ผลการตั้งครรภ์',
        value: `ตั้งท้องแล้ว! (${diff.npc.name} · คลอดปีหน้า)`,
        tone: 'gold',
      });
    }
  }
  // Breakup removal (crush / lover left npcs list)
  for (const prevN of prevState.npcs) {
    if (prevN.alive && (prevN.relation === 'crush' || prevN.relation === 'lover') && !nextNpcIds.has(prevN.id)) {
      statusHighlights.push({
        label: 'สถานะความสัมพันธ์',
        value: `ยุติความสัมพันธ์กับ ${prevN.name}`,
        tone: 'danger',
      });
    }
  }

  // 2. Court / Imperial Palace rank changes
  if (prevState.court.officeRank !== nextState.court.officeRank) {
    statusHighlights.push({
      label: 'ตำแหน่งราชสำนัก',
      value: `${prevState.court.officeTitle || 'สามัญชน'} → ${nextState.court.officeTitle || 'สามัญชน'}`,
      tone: nextState.court.officeRank > prevState.court.officeRank ? 'gold' : 'warn',
    });
  }
  if (prevState.court.innerPalaceRank !== nextState.court.innerPalaceRank) {
    statusHighlights.push({
      label: 'ตำแหน่งวังใน',
      value: `${prevState.court.innerPalaceTitle || 'สามัญ'} → ${nextState.court.innerPalaceTitle || 'สามัญ'}`,
      tone: nextState.court.innerPalaceRank > prevState.court.innerPalaceRank ? 'gold' : 'warn',
    });
  }

  // 3. Jianghu Sect changes
  const sectRankLabels = ['นอกสำนัก', 'ศิษย์นอก', 'ศิษย์ใน', 'ศิษย์เอก', 'ผู้อาวุโส', 'เจ้าสำนัก'];
  if (prevState.jianghu.sectId !== nextState.jianghu.sectId) {
    statusHighlights.push({
      label: 'สำนักยุทธ์',
      value: nextState.jianghu.sectId
        ? `เข้าสังกัด (${sectRankLabels[nextState.jianghu.sectRank] ?? 'ศิษย์'})`
        : 'ถอนตัวออกจากสำนักแล้ว',
      tone: nextState.jianghu.sectId ? 'good' : 'neutral',
    });
  } else if (prevState.jianghu.sectRank !== nextState.jianghu.sectRank && nextState.jianghu.sectId) {
    statusHighlights.push({
      label: 'ตำแหน่งในสำนัก',
      value: `${sectRankLabels[prevState.jianghu.sectRank] ?? 'ศิษย์'} → ${sectRankLabels[nextState.jianghu.sectRank] ?? 'ศิษย์'}`,
      tone: nextState.jianghu.sectRank > prevState.jianghu.sectRank ? 'gold' : 'warn',
    });
  }

  // 4. Prison status changes
  if (!isImprisoned(prevState) && isImprisoned(nextState)) {
    const yrs = Math.max(nextState.prison?.yearsRemaining ?? 0, nextState.underworld.inPrisonYears ?? 0);
    statusHighlights.push({
      label: 'สถานะอิสรภาพ',
      value: `ถูกคุมขังในคุกหลวง (${yrs} ปี)`,
      tone: 'danger',
    });
  } else if (isImprisoned(prevState) && !isImprisoned(nextState)) {
    statusHighlights.push({
      label: 'สถานะอิสรภาพ',
      value: 'พ้นโทษเป็นไทแล้ว!',
      tone: 'good',
    });
  }

  // 5. Wealth assets & region changes
  if (nextState.businesses.length > prevState.businesses.length) {
    const added = nextState.businesses[nextState.businesses.length - 1];
    statusHighlights.push({
      label: 'กิจการใหม่',
      value: added?.name ?? `+${nextState.businesses.length - prevState.businesses.length} แห่ง`,
      tone: 'good',
    });
  }
  if (nextState.properties.length > prevState.properties.length) {
    const added = nextState.properties[nextState.properties.length - 1];
    statusHighlights.push({
      label: 'อสังหาฯ ใหม่',
      value: added?.name ?? `+${nextState.properties.length - prevState.properties.length} แห่ง`,
      tone: 'good',
    });
  }
  if (nextState.heirlooms.length > prevState.heirlooms.length) {
    const added = nextState.heirlooms[nextState.heirlooms.length - 1];
    statusHighlights.push({
      label: 'ของวิเศษใหม่',
      value: added?.name ?? `+${nextState.heirlooms.length - prevState.heirlooms.length} ชิ้น`,
      tone: 'gold',
    });
  }
  if (prevState.character.regionId !== nextState.character.regionId) {
    const fromName = REGIONS[prevState.character.regionId]?.name ?? prevState.character.regionId;
    const toName = REGIONS[nextState.character.regionId]?.name ?? nextState.character.regionId;
    statusHighlights.push({
      label: 'ย้ายถิ่นฐาน',
      value: `${fromName} → ${toName}`,
      tone: 'good',
    });
  }

  for (const key of STAT_ORDER) {
    const before = Math.round(prevState.stats[key] ?? 0);
    const after = Math.round(nextState.stats[key] ?? 0);
    const delta = after - before;
    if (delta === 0) continue;
    const meta = STAT_META[key];
    statChanges.push({
      key,
      label: meta.label,
      before,
      after,
      delta,
      min: meta.min,
      max: meta.max,
      color: meta.color,
      tierLabel: getStatTierLabel(key, after),
    });
  }

  let qiBreakthroughName: string | undefined;
  if (nextState.jianghu.qiRealm > prevState.jianghu.qiRealm) {
    qiBreakthroughName = QI_REALM_MAP[nextState.jianghu.qiRealm]?.name;
    statChanges.push({
      key: 'qiProgress',
      label: `ลมปราณ · ขั้น${qiBreakthroughName ?? ''}`,
      before: prevState.jianghu.qiProgress,
      after: 100,
      delta: Math.max(1, 100 - prevState.jianghu.qiProgress + nextState.jianghu.qiProgress),
      min: 0,
      max: 100,
      unit: '%',
      color: '#1d7a64',
      tierLabel: 'ทะลวงด่าน!',
    });
  } else if (nextState.jianghu.qiProgress !== prevState.jianghu.qiProgress) {
    const before = Math.round(prevState.jianghu.qiProgress);
    const after = Math.round(nextState.jianghu.qiProgress);
    const delta = after - before;
    statChanges.push({
      key: 'qiProgress',
      label: 'ลมปราณ',
      before,
      after,
      delta,
      min: 0,
      max: 100,
      unit: '%',
      color: '#1d7a64',
      tierLabel: getStatTierLabel('qiProgress', after),
    });
  }

  // Additional progression metrics: clanPrestige, court merit, emperorFavor, jianghuFame
  const prestigeDelta = Math.round(nextState.clanPrestige) - Math.round(prevState.clanPrestige);
  if (prestigeDelta !== 0) {
    statChanges.push({
      key: 'clanPrestige',
      label: 'บารมีตระกูล',
      before: Math.round(prevState.clanPrestige),
      after: Math.round(nextState.clanPrestige),
      delta: prestigeDelta,
      min: 0,
      max: 100,
      color: '#b8841f',
      tierLabel: getStatTierLabel('clanPrestige', nextState.clanPrestige),
    });
  }
  const meritDelta = Math.round(nextState.court.merit) - Math.round(prevState.court.merit);
  if (meritDelta !== 0) {
    statChanges.push({
      key: 'courtMerit',
      label: 'ผลงานราชการ',
      before: Math.min(100, Math.round(prevState.court.merit)),
      after: Math.min(100, Math.round(nextState.court.merit)),
      delta: meritDelta,
      min: 0,
      max: 100,
      color: '#8c6d3f',
      tierLabel: `${Math.round(nextState.court.merit)}`,
    });
  }
  const favorDelta = Math.round(nextState.court.emperorFavor) - Math.round(prevState.court.emperorFavor);
  if (favorDelta !== 0) {
    statChanges.push({
      key: 'emperorFavor',
      label: 'ความโปรดปราน',
      before: Math.round(prevState.court.emperorFavor),
      after: Math.round(nextState.court.emperorFavor),
      delta: favorDelta,
      min: 0,
      max: 100,
      color: '#c99738',
      tierLabel: getStatTierLabel('emperorFavor', nextState.court.emperorFavor),
    });
  }
  const fameDelta = Math.round(nextState.jianghu.jianghuFame) - Math.round(prevState.jianghu.jianghuFame);
  if (fameDelta !== 0) {
    statChanges.push({
      key: 'jianghuFame',
      label: 'ชื่อเสียงยุทธภพ',
      before: Math.min(100, Math.round(prevState.jianghu.jianghuFame)),
      after: Math.min(100, Math.round(nextState.jianghu.jianghuFame)),
      delta: fameDelta,
      min: 0,
      max: 100,
      color: '#2d6a64',
      tierLabel: `${Math.round(nextState.jianghu.jianghuFame)}`,
    });
  }

  const prevCondIds = new Set(prevState.character.conditions.map((c) => c.id));
  const nextCondIds = new Set(nextState.character.conditions.map((c) => c.id));
  const newConditions = nextState.character.conditions
    .filter((c) => !prevCondIds.has(c.id))
    .map((c) => c.name);
  const curedConditions = prevState.character.conditions
    .filter((c) => !nextCondIds.has(c.id))
    .map((c) => c.name);

  const { narrative, parsed: inlineDeltas } = extractNarrativeAndDeltas(options.message);
  const shownStats = statChanges.slice(0, 6);
  const shownLabelSet = new Set(shownStats.map((s) => s.label));
  const extraDeltas: ParsedInlineDelta[] = inlineDeltas
    .filter((d) => {
      for (const lbl of shownLabelSet) {
        if (d.label.includes(lbl) || lbl.includes(d.label)) return false;
      }
      return true;
    })
    .map((d) => {
      // Tag clearly if the player's stat is already maxed/minned so they know why the bar didn't move
      let cappedNote: string | undefined;
      if (d.label.includes('ลมปราณ') && nextState.jianghu.qiRealm >= 5 && nextState.jianghu.qiProgress >= 100) {
        cappedNote = 'เต็มขั้น 5';
      } else if (d.label.includes('วรยุทธ์') && nextState.stats.martial >= 100) {
        cappedNote = 'เต็ม 100';
      } else if (d.label.includes('ปัญญา') && nextState.stats.intellect >= 100) {
        cappedNote = 'เต็ม 100';
      } else if ((d.label.includes('สุขภาพ') || d.label.includes('กาย')) && nextState.stats.health >= 100) {
        cappedNote = 'เต็ม 100';
      } else if ((d.label.includes('ความสุข') || d.label.includes('ขวัญ')) && nextState.stats.mind >= 100) {
        cappedNote = 'เต็ม 100';
      } else if (d.label.includes('เสน่ห์') && nextState.stats.charisma >= 100) {
        cappedNote = 'เต็ม 100';
      } else if (d.label.includes('กตัญญู') && nextState.stats.filial >= 100) {
        cappedNote = 'เต็ม 100';
      } else if (d.label.includes('ชื่อเสียง') && nextState.stats.reputation >= 100) {
        cappedNote = 'เต็ม 100';
      } else if ((d.label.includes('ธรรมะ') || d.label.includes('คุณธรรม')) && nextState.stats.karma >= 100) {
        cappedNote = 'เต็ม 100';
      }
      return cappedNote ? { ...d, cappedNote } : d;
    });

  const coreNet = statChanges
    .filter((s) => s.key !== 'qiProgress')
    .reduce((sum, s) => sum + s.delta, 0);
  const hasInlinePositive = extraDeltas.some((d) => d.isPos);

  let qualityLabel = 'บันทึก';
  let qualityTone: ActivityOutcomeData['qualityTone'] = 'neutral';

  if (qiBreakthroughName || rawTone === 'gold' || coreNet >= 14 || silverDelta >= 10000) {
    qualityLabel = qiBreakthroughName ? 'ทะลวงขั้น!' : 'วิเศษ!';
    qualityTone = 'gold';
  } else if (rawTone === 'danger' || (newConditions.length > 0 && coreNet < 0)) {
    qualityLabel = 'วิกฤต!';
    qualityTone = 'danger';
  } else if (rawTone === 'bad' || (coreNet < 0 && silverDelta <= 0 && newConditions.length === 0)) {
    qualityLabel = 'ไม่ราบรื่น';
    qualityTone = 'bad';
  } else if (
    rawTone === 'good' ||
    coreNet > 0 ||
    silverDelta > 0 ||
    curedConditions.length > 0 ||
    hasInlinePositive
  ) {
    qualityLabel = 'ราบรื่น';
    qualityTone = 'good';
  }

  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    title,
    message: narrative,
    kind,
    tone: rawTone,
    qualityLabel,
    qualityTone,
    age: nextState.character.age,
    silverDelta,
    workXpDelta,
    workLevelTitle: workInfo?.title,
    workLevelPct,
    statChanges: shownStats,
    extraDeltas,
    statusHighlights,
    qiBreakthroughName,
    newConditions,
    curedConditions,
    speakerNpc: resolvedSpeaker,
    choiceLabel: options.choiceLabel,
  };
}

function toPct(val: number, min: number, max: number): number {
  const ratio = (val - min) / (max - min);
  return Math.max(0, Math.min(100, ratio * 100));
}

export interface ActivityOutcomeModalProps {
  data: ActivityOutcomeData;
  theme: ThemeMode;
  reducedMotion: boolean;
  onClose: () => void;
}

export const ActivityOutcomeModal: React.FC<ActivityOutcomeModalProps> = ({
  data,
  theme,
  reducedMotion,
  onClose,
}) => {
  const [barReady, setBarReady] = useState(reducedMotion);

  // Trigger smooth animated progress bar fill shortly after pop-in
  useEffect(() => {
    if (reducedMotion) {
      setBarReady(true);
      return;
    }
    setBarReady(false);
    const timer = window.setTimeout(() => setBarReady(true), 80);
    return () => window.clearTimeout(timer);
  }, [data.id, reducedMotion]);

  // Close quickly with Enter, Space, or Escape
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
        const target = e.target as HTMLElement | null;
        if (target?.tagName === 'INPUT' || target?.tagName === 'TEXTAREA') return;
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const kindVisual = getKindVisual(data.kind, data.tone);
  const isNegative = data.qualityTone === 'bad' || data.qualityTone === 'danger';
  const cardAnim = reducedMotion
    ? ''
    : isNegative
      ? 'anim-outcome-shake'
      : 'anim-outcome-pop';

  return (
    <div
      className="tm-modal-backdrop tm-outcome-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="activity-outcome-title"
      onClick={onClose}
    >
      <div
        className={`tm-outcome-card ${cardAnim}`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header: speaker NPC portrait OR colored category icon + title + quality pill */}
        <div className="tm-outcome-head">
          {data.speakerNpc ? (
            <div className={`tm-npc-round-avatar ${reducedMotion ? '' : 'anim-outcome-icon'}`}>
              <ChinesePortrait
                dna={data.speakerNpc.appearance}
                age={data.speakerNpc.age}
                gender={data.speakerNpc.gender}
                expression={
                  isNegative ? 'sad' : data.qualityTone === 'gold' || data.qualityTone === 'good' ? 'happy' : 'calm'
                }
                size={46}
                theme={theme}
                showFrame={false}
                transparentBg
                reducedMotion={reducedMotion}
              />
            </div>
          ) : (
            <div className={`tm-outcome-icon ${kindVisual.className} ${reducedMotion ? '' : 'anim-outcome-icon'}`}>
              {kindVisual.icon}
            </div>
          )}

          <div className="tm-outcome-title-wrap">
            <h2 id="activity-outcome-title" className="tm-outcome-title">
              {data.title}
            </h2>
            {data.speakerNpc && (
              <div className="tm-outcome-speaker-meta">
                <span>{data.speakerNpc.name}</span>
                <span className="tm-outcome-rel-pill">
                  {getNpcRelationLabelTh(data.speakerNpc, data.age)}
                </span>
              </div>
            )}
          </div>

          <span className={`tm-outcome-quality tone-${data.qualityTone} ${reducedMotion ? '' : 'anim-outcome-chip'}`}>
            {data.qualityLabel}
          </span>
        </div>

        {/* Choice recap line (matches One More Life's "คุณเลือก: ...") */}
        {data.choiceLabel && (
          <div className="tm-outcome-choice-recap">
            <span className="tm-muted">เจ้าเลือก:</span>{' '}
            <strong>{data.choiceLabel}</strong>
          </div>
        )}

        {/* Breakthrough highlight */}
        {data.qiBreakthroughName && (
          <div className="tm-outcome-breakthrough">
            <Sparkles size={15} />
            <span>บรรลุขั้น「{data.qiBreakthroughName}」แล้ว!</span>
          </div>
        )}

        {/* Narrative body (บทความ) clearly separated from status highlights & stat deltas */}
        {(() => {
          const marker = '\n\nผลการตั้งครรภ์:';
          const idx = data.message.indexOf(marker);
          const storyOnly = idx >= 0 ? data.message.slice(0, idx) : data.message;
          const pregRaw = idx >= 0 ? data.message.slice(idx + marker.length).trim() : null;
          const mergedHighlights: OutcomeStatusHighlight[] = [...(data.statusHighlights ?? [])];
          const hasPregHighlight = mergedHighlights.some((h) => h.label === 'ผลการตั้งครรภ์');
          if (pregRaw && !hasPregHighlight) {
            const isPregnant = pregRaw.includes('ตั้งท้องแล้ว');
            const isAlready = pregRaw.includes('ตั้งครรภ์อยู่แล้ว');
            mergedHighlights.push({
              label: 'ผลการตั้งครรภ์',
              value: pregRaw,
              tone: isPregnant ? 'gold' : isAlready ? 'warn' : 'neutral',
            });
          }
          return (
            <>
              <div className="tm-outcome-story-box">
                <div className="tm-outcome-section-label">เรื่องราวที่เกิดขึ้น</div>
                <p className="tm-outcome-message">
                  <HighlightText text={storyOnly} />
                </p>
              </div>
              {mergedHighlights.length > 0 && (
                <div className="tm-stack" style={{ gap: '0.35rem', marginTop: '0.45rem' }}>
                  {mergedHighlights.map((item, i) => {
                    const palette =
                      item.tone === 'gold'
                        ? {
                            border: 'var(--accent-gold)',
                            bg: 'rgba(184, 132, 31, 0.14)',
                            text: 'var(--accent-gold)',
                          }
                        : item.tone === 'good'
                          ? {
                              border: 'rgba(31, 122, 88, 0.5)',
                              bg: 'rgba(31, 122, 88, 0.12)',
                              text: '#1f7a58',
                            }
                          : item.tone === 'warn'
                            ? {
                                border: '#d49a2a',
                                bg: 'rgba(212, 154, 42, 0.11)',
                                text: 'var(--accent-gold)',
                              }
                            : item.tone === 'danger'
                              ? {
                                  border: 'var(--danger-border)',
                                  bg: 'var(--danger-bg)',
                                  text: 'var(--danger-text)',
                                }
                              : {
                                  border: 'var(--border-subtle)',
                                  bg: 'rgba(120, 114, 108, 0.08)',
                                  text: 'var(--text-primary)',
                                };
                    return (
                      <div
                        key={`${item.label}-${i}`}
                        className="tm-card"
                        style={{
                          padding: '0.54rem 0.76rem',
                          borderRadius: 12,
                          borderWidth: 1.5,
                          borderColor: palette.border,
                          background: palette.bg,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: '0.5rem',
                          flexWrap: 'wrap',
                        }}
                      >
                        <span style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--text-muted)' }}>
                          {item.label}
                        </span>
                        <strong style={{ fontSize: '0.82rem', color: palette.text, textAlign: 'right' }}>
                          {item.value}
                        </strong>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          );
        })()}

        {/* Stat/Money/Condition change summary clearly separated */}
        {(data.silverDelta !== 0 ||
          data.statChanges.length > 0 ||
          (data.extraDeltas && data.extraDeltas.length > 0) ||
          (data.workXpDelta !== undefined && data.workXpDelta > 0) ||
          data.newConditions.length > 0 ||
          data.curedConditions.length > 0) && (
          <div className="tm-outcome-section-label" style={{ marginTop: '0.1rem' }}>
            ผลต่อสถานะ (+ / -)
          </div>
        )}

        {/* Money delta line */}
        {data.silverDelta !== 0 && (
          <div className={`tm-outcome-money ${data.silverDelta > 0 ? 'is-pos' : 'is-neg'}`}>
            <span className="tm-outcome-money-icon" aria-hidden="true">
              {data.silverDelta > 0 ? '💰' : '🪙'}
            </span>
            <span>เงิน</span>
            <strong>{formatCurrencyDelta(data.silverDelta)}</strong>
          </div>
        )}

        {/* Extra inline delta pills (e.g. stat gains already capped at 100) */}
        {data.extraDeltas && data.extraDeltas.length > 0 && (
          <div className="tm-outcome-extra-chips">
            {data.extraDeltas.map((d, idx) => (
              <span
                key={`${d.label}-${idx}`}
                className={`tm-outcome-extra-chip ${d.isPos ? 'is-pos' : 'is-neg'}`}
              >
                <span>{d.label}</span>
                <strong>{d.deltaText}</strong>
                {d.cappedNote && <small>({d.cappedNote})</small>}
              </span>
            ))}
          </div>
        )}

        {/* Work XP progress bar */}
        {data.workXpDelta !== undefined && data.workXpDelta > 0 && (
          <div className="tm-outcome-stats-box" style={{ marginBottom: '0.45rem' }}>
            <div className="tm-outcome-stat-row">
              <div className="tm-outcome-stat-top">
                <span className="tm-outcome-stat-name" style={{ color: 'var(--accent-gold)' }}>
                  <Award size={14} />
                  <span>ประสบการณ์ทำงาน</span>
                </span>
                <span className="tm-outcome-stat-delta is-pos">+{data.workXpDelta} XP</span>
              </div>
              <div className="tm-outcome-stat-bar-row">
                <span className="tm-outcome-tier-pill">{data.workLevelTitle ?? 'มือใหม่'}</span>
                <div className="tm-outcome-track" aria-hidden="true">
                  <div
                    className="tm-outcome-fill"
                    style={{
                      width: `${barReady ? data.workLevelPct ?? 0 : 0}%`,
                      background: 'var(--accent-gold-bright)',
                    }}
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* New/Cured condition pills */}
        {(data.newConditions.length > 0 || data.curedConditions.length > 0) && (
          <div className="tm-outcome-cond-row">
            {data.newConditions.map((name) => (
              <span key={`new-${name}`} className="tm-badge tm-badge-cinnabar">
                <AlertTriangle size={12} /> ติดอาการ「{name}」
              </span>
            ))}
            {data.curedConditions.map((name) => (
              <span key={`cure-${name}`} className="tm-badge tm-badge-jade">
                <Stethoscope size={12} /> หายจาก「{name}」
              </span>
            ))}
          </div>
        )}

        {/* Animated stat progress bars panel */}
        {data.statChanges.length > 0 && (
          <div className="tm-outcome-stats-box">
            {data.statChanges.map((sc, idx) => {
              const beforePct = toPct(sc.before, sc.min, sc.max);
              const afterPct = toPct(sc.after, sc.min, sc.max);
              const currentPct = barReady ? afterPct : beforePct;
              const isPos = sc.delta > 0;
              const deltaText = `${isPos ? '+' : ''}${sc.delta}${sc.unit ?? ''}`;
              return (
                <div key={sc.key} className="tm-outcome-stat-row">
                  <div className="tm-outcome-stat-top">
                    <span className="tm-outcome-stat-name" style={{ color: sc.color }}>
                      {getStatIcon(sc.key)}
                      <span>{sc.label}</span>
                    </span>
                    <span
                      className={`tm-outcome-stat-delta ${isPos ? 'is-pos' : 'is-neg'} ${reducedMotion ? '' : 'anim-outcome-chip'}`}
                      style={reducedMotion ? undefined : { animationDelay: `${110 + idx * 55}ms` }}
                    >
                      {deltaText}
                    </span>
                  </div>
                  <div className="tm-outcome-stat-bar-row">
                    <span className="tm-outcome-tier-pill">{sc.tierLabel}</span>
                    <div className="tm-outcome-track" aria-hidden="true">
                      <div
                        className="tm-outcome-fill"
                        style={{
                          width: `${currentPct}%`,
                          background: isPos ? sc.color : '#c0392b',
                          transitionDelay: reducedMotion ? '0ms' : `${idx * 65}ms`,
                        }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Primary Confirm Button */}
        <button
          type="button"
          className="tm-outcome-confirm-btn"
          onClick={onClose}
          autoFocus
        >
          ตกลง
        </button>
      </div>
    </div>
  );
};
