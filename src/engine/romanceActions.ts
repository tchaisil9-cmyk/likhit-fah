import { FEMALE_GIVEN_NAMES, MALE_GIVEN_NAMES, ANCIENT_SURNAMES } from '../data/names';
import type { AppearanceDNA, GameState, Gender, NpcPerson } from '../types/game';
import { formatCurrency } from '../utils/currency';
import { clamp, pick, rangeInt, uid, type RngFn } from '../utils/rng';
import { getActivityRemaining, markActivityUsed } from './ageGates';
import { randomAppearance } from './appearance';
import { createChildNpc } from './characterFactory';
import { appendLog, clampStats } from './helpers';
import type { ActionResult } from './actions';

export type RomanceActionKind =
  | 'letter'
  | 'compliment'
  | 'flirt'
  | 'date'
  | 'confess_love'
  | 'meal'
  | 'intimacy'
  | 'ask_date'
  | 'propose'
  | 'wed'
  | 'borrow_money'
  | 'snoop_letters'
  | 'tease'
  | 'insult'
  | 'breakup';

export interface BetrothalItemDef {
  id: 'sandalwood_pin' | 'jade_hairpin' | 'phoenix_bracelet';
  name: string;
  cost: number;
  romanceBonus: number;
  acceptBonus: number;
  desc: string;
}

export const BETROTHAL_ITEMS: readonly BetrothalItemDef[] = [
  {
    id: 'sandalwood_pin',
    name: 'ปิ่นไม้จันทน์สลักลาย',
    cost: 1500,
    romanceBonus: 10,
    acceptBonus: 8,
    desc: 'เรียบง่ายแต่อบอุ่นใจ',
  },
  {
    id: 'jade_hairpin',
    name: 'ปิ่นหยกขาวเนื้อใส',
    cost: 6000,
    romanceBonus: 18,
    acceptBonus: 20,
    desc: 'ของหมั้นยอดนิยมในตระกูลบัณฑิต',
  },
  {
    id: 'phoenix_bracelet',
    name: 'กำไลทองหงส์คู่มังกร',
    cost: 18000,
    romanceBonus: 28,
    acceptBonus: 35,
    desc: 'ล้ำค่าสง่างาม แทบไม่เคยถูกปฏิเสธ',
  },
];

export interface WeddingTierDef {
  id: 'simple' | 'family' | 'grand';
  name: string;
  cost: number;
  prestigeGain: number;
  mindGain: number;
  affinityGain: number;
  desc: string;
}

export const WEDDING_TIERS: readonly WeddingTierDef[] = [
  {
    id: 'simple',
    name: 'พิธีเรียบง่ายในจวน',
    cost: 2000,
    prestigeGain: 2,
    mindGain: 10,
    affinityGain: 12,
    desc: 'คำนับฟ้าดินพร้อมหน้ากันเพียงสองคน',
  },
  {
    id: 'family',
    name: 'งานเลี้ยงญาติสนิท',
    cost: 10000,
    prestigeGain: 6,
    mindGain: 16,
    affinityGain: 20,
    desc: 'สุรามงคลอบอุ่น แขกผู้ใหญ่ร่วมอวยพร',
  },
  {
    id: 'grand',
    name: 'ขบวนเกี้ยวใหญ่แปดคนหาม',
    cost: 35000,
    prestigeGain: 15,
    mindGain: 24,
    affinityGain: 30,
    desc: 'แห่รอบเมืองหลวง คนทั้งแผ่นดินกล่าวขาน',
  },
];

const FEMALE_CRUSH_ROLES = [
  'คุณหนูจวนบัณฑิต',
  'บุตรสาวร้านผ้าไหม',
  'นักดนตรีผีผาหอชา',
  'ศิษย์หญิงสำนักโอสถ',
  'จิตรกรสาวแห่งเมืองหลวง',
  'แม่นางร้านขนมหวาน',
];

const MALE_CRUSH_ROLES = [
  'คุณชายตระกูลพ่อค้า',
  'บัณฑิตหนุ่มผู้ใฝ่เรียน',
  'จอมยุทธ์พเนจรรูปงาม',
  'แพทย์หนุ่มสำนักโอสถ',
  'นักเขียนกลอนหอหนังสือ',
  'นายช่างหยกฝีมือประณีต',
];

const CRUSH_SCENES = [
  'ณ งานโคมริมคลอง เจ้าได้สบตากับ「{name}」({role} · อายุ {age} ปี) ทั้งคู่สนทนากันถูกคอและแลกชื่อกันไว้เป็นคนคุย',
  'ระหว่างหลบฝนที่หอชา เจ้าได้บังเอิญร่วมโต๊ะกับ「{name}」({role} · อายุ {age} ปี) ยิ่งคุยยิ่งถูกชะตา จึงฝากชื่อไว้เป็นคนคุย',
  'หน้าแผงตำรากลางตลาดเช้า เจ้าเอื้อมมือหยิบม้วนคัมภีร์เดียวกับ「{name}」({role} · อายุ {age} ปี) เกิดรอยยิ้มเขินอายและสานต่อเป็นคนคุย',
  'ใต้ต้นเหมยริมกำแพงเมือง เจ้าได้ช่วยเก็บผ้าเช็ดหน้าให้「{name}」({role} · อายุ {age} ปี) ทั้งคู่จึงรู้จักกันในฐานะคนคุย',
];

function fail(state: GameState, message: string): ActionResult {
  return { ok: false, state, message, tone: 'bad' };
}

function ok(
  state: GameState,
  message: string,
  title: string,
  tone: 'good' | 'gold' | 'info' | 'bad' = 'good',
  rng: RngFn = Math.random,
): ActionResult {
  const actionTone: ActionResult['tone'] =
    tone === 'gold' ? 'good' : tone === 'info' ? 'neutral' : tone;
  const logTone = tone === 'info' ? 'neutral' : tone;
  return {
    ok: true,
    tone: actionTone,
    message,
    state: {
      ...state,
      logs: appendLog(
        state.logs,
        {
          year: state.dynasty.yearNumber,
          age: state.character.age,
          kind: 'clan',
          title,
          text: message,
          tone: logTone,
        },
        rng,
      ),
    },
  };
}

function clampNpc(npc: NpcPerson, patch: Partial<NpcPerson>): NpcPerson {
  return {
    ...npc,
    ...patch,
    affinity: clamp(patch.affinity ?? npc.affinity, -100, 100),
    romance: clamp(patch.romance ?? npc.romance ?? 30, 0, 100),
  };
}

function updateNpc(state: GameState, npcId: string, fn: (n: NpcPerson) => NpcPerson): NpcPerson[] {
  return state.npcs.map((n) => (n.id === npcId ? fn(n) : n));
}

/** Meet a new romantic crush (คนคุย) from a lantern festival / tea house. */
export function meetNewCrush(state: GameState, rng: RngFn = Math.random): ActionResult {
  if (state.character.age < 14) {
    return fail(state, 'ต้องอายุ 14 ปีขึ้นไปจึงจะเริ่มพูดคุยสานสัมพันธ์ได้');
  }
  if (state.npcs.some((n) => n.alive && n.relation === 'spouse')) {
    return fail(state, 'มีภรรยาเอกอยู่แล้ว สามารถหาได้เฉพาะภรรยารองผ่านแม่สื่อเท่านั้น');
  }
  if (getActivityRemaining(state, 'meet_crush') < 1) {
    return fail(state, 'ปีนี้เจ้าออกไปพบปะผู้คนครบโควตาแล้ว ลองใหม่อีกปีหน้า');
  }
  const activeCrushes = state.npcs.filter((n) => n.alive && n.relation === 'crush');
  if (activeCrushes.length >= 4) {
    return fail(state, 'เจ้ามีคนคุยอยู่ถึง 4 คนแล้ว จัดการความสัมพันธ์เดิมก่อนนะ');
  }

  const targetGender: Gender = state.character.gender === 'male' ? 'female' : 'male';
  const surname = pick(ANCIENT_SURNAMES, rng).th;
  const given = pick(targetGender === 'male' ? MALE_GIVEN_NAMES : FEMALE_GIVEN_NAMES, rng);
  const fullName = `${surname}${given}`;
  const ageDelta = rangeInt(-4, 4, rng);
  const npcAge = Math.max(15, state.character.age + ageDelta);
  const roleTitle = pick(targetGender === 'male' ? MALE_CRUSH_ROLES : FEMALE_CRUSH_ROLES, rng);
  const encounterText = pick(CRUSH_SCENES, rng)
    .replace('{name}', fullName)
    .replace('{role}', roleTitle)
    .replace('{age}', String(npcAge));
  const startRomance = rangeInt(18, 38, rng);
  const startAffinity = rangeInt(22, 46, rng);

  const crush: NpcPerson = {
    id: uid('crush', rng),
    name: fullName,
    gender: targetGender,
    relation: 'crush',
    age: npcAge,
    alive: true,
    affinity: startAffinity,
    romance: startRomance,
    romanceStage: 'talking',
    stats: {
      health: rangeInt(72, 95, rng),
      intellect: rangeInt(35, 80, rng),
      charisma: rangeInt(48, 88, rng),
      martial: rangeInt(15, 60, rng),
    },
    roleTitle,
    traits: [],
    memoryFlags: [],
    appearance: randomAppearance(targetGender, state.character.originId, rng),
    regionId: state.character.regionId,
  };

  return ok(
    {
      ...state,
      yearlyActionCounts: markActivityUsed(state, 'meet_crush'),
      npcs: [...state.npcs, crush],
      stats: clampStats({ ...state.stats, mind: state.stats.mind + 4 }),
    },
    encounterText,
    'พบคนคุยใหม่',
    'gold',
    rng,
  );
}

/** Run any romantic progression action across คนคุย → คนรัก → คู่หมั้น → แต่งงาน (ภรรยา/คู่ครอง). */
export function doRomanceAction(
  state: GameState,
  npcId: string,
  action: RomanceActionKind,
  options: {
    betrothalId?: BetrothalItemDef['id'];
    weddingTierId?: WeddingTierDef['id'];
    withPrenup?: boolean;
    rng?: RngFn;
  } = {},
): ActionResult {
  const rng = options.rng ?? Math.random;
  const npc = state.npcs.find((n) => n.id === npcId && n.alive);
  if (!npc) return fail(state, 'ไม่พบบุคคลนี้ในความสัมพันธ์');

  const isRomantic =
    npc.relation === 'crush' ||
    npc.relation === 'lover' ||
    npc.relation === 'spouse' ||
    npc.relation === 'concubine';
  if (!isRomantic) return fail(state, 'ไม่สามารถทำกิจกรรมเชิงชู้สาวกับบุคคลนี้ได้');

  const currentRomance = npc.romance ?? (npc.relation === 'spouse' ? 75 : npc.relation === 'lover' ? 60 : 30);

  // Instant / breakup / transition actions
  if (action === 'breakup') {
    const label =
      npc.relation === 'crush'
        ? 'ตัดใจจากคนคุย'
        : npc.relation === 'lover'
          ? npc.romanceStage === 'engaged'
            ? 'ถอนหมั้น'
            : 'เลิกรา'
          : 'หย่าขาด';
    const isMarried = npc.relation === 'spouse' || npc.relation === 'concubine';
    const divorceCost = isMarried
      ? npc.hasPrenup
        ? Math.min(state.silver, 1000)
        : Math.min(state.silver, Math.round(state.silver * 0.25))
      : 0;
    const nextNpcs =
      npc.relation === 'crush' || npc.relation === 'lover'
        ? state.npcs.filter((n) => n.id !== npc.id)
        : updateNpc(state, npc.id, (n) =>
            clampNpc(n, {
              relation: 'rival',
              roleTitle: 'อดีตคู่ครองที่แยกทางกัน',
              affinity: -20,
              romance: 0,
              isPrimarySpouse: false,
            }),
          );
    return ok(
      {
        ...state,
        silver: Math.max(0, state.silver - divorceCost),
        npcs: nextNpcs,
        stats: clampStats({ ...state.stats, mind: state.stats.mind - (isMarried ? 14 : 6) }),
      },
      isMarried
        ? npc.hasPrenup
          ? `เจ้าทำพิธีหย่าขาดกับ「${npc.name}」ตามหนังสือสินสอด เสียค่าธรรมเนียมเพียง ${formatCurrency(divorceCost, { compact: true })}`
          : `เจ้าลงนามหนังสือหย่ากับ「${npc.name}」 แบ่งสินสมรสออกไป ${formatCurrency(divorceCost, { compact: true })}`
        : `เจ้าตัดสินใจ${label}กับ「${npc.name}」 จบความสัมพันธ์ลงอย่างเงียบๆ`,
      label,
      'bad',
      rng,
    );
  }

  if (action === 'ask_date') {
    if (npc.relation !== 'crush') return fail(state, 'บุคคลนี้ไม่ใช่คนคุย');
    const chance = clamp((currentRomance + npc.affinity) / 145 + (state.stats.charisma - 40) * 0.004, 0.22, 0.96);
    if (rng() < chance) {
      return ok(
        {
          ...state,
          npcs: updateNpc(state, npc.id, (n) =>
            clampNpc(n, {
              relation: 'lover',
              romanceStage: 'dating',
              affinity: n.affinity + 12,
              romance: currentRomance + 18,
            }),
          ),
          stats: clampStats({ ...state.stats, mind: state.stats.mind + 8 }),
        },
        `「${npc.name}」ยิ้มเขินอายและพยักหน้ารับคำขอคบ ทั้งคู่เลื่อนขั้นเป็นคนรักกันแล้ว!`,
        'คบหาเป็นคนรัก',
        'gold',
        rng,
      );
    }
    return ok(
      {
        ...state,
        npcs: updateNpc(state, npc.id, (n) =>
          clampNpc(n, { affinity: n.affinity - 4, romance: currentRomance - 6 }),
        ),
        stats: clampStats({ ...state.stats, mind: state.stats.mind - 5 }),
      },
      `「${npc.name}」ตอบอย่างสุภาพว่ายังไม่พร้อมรีบร้อน ลองทำความรู้จักกันให้มากขึ้นก่อนนะ`,
      'ขอคบไม่สำเร็จ',
      'bad',
      rng,
    );
  }

  if (action === 'propose') {
    if (npc.relation !== 'lover' || npc.romanceStage === 'engaged') {
      return fail(state, 'ต้องเป็นคนรักก่อนจึงจะสู่ขอหมั้นหมายได้');
    }
    const item = BETROTHAL_ITEMS.find((b) => b.id === options.betrothalId) ?? BETROTHAL_ITEMS[0];
    if (state.silver < item.cost) {
      return fail(state, `ทรัพย์ไม่พอซื้อ「${item.name}」 (${formatCurrency(item.cost, { compact: true })})`);
    }
    const chance = clamp((currentRomance + npc.affinity + item.acceptBonus) / 160, 0.25, 0.98);
    if (rng() < chance) {
      return ok(
        {
          ...state,
          silver: state.silver - item.cost,
          clanPrestige: clamp(state.clanPrestige + 3, 0, 100),
          npcs: updateNpc(state, npc.id, (n) =>
            clampNpc(n, {
              romanceStage: 'engaged',
              betrothalItem: item.name,
              affinity: n.affinity + 16,
              romance: currentRomance + item.romanceBonus,
            }),
          ),
          stats: clampStats({ ...state.stats, mind: state.stats.mind + 12 }),
        },
        `「${npc.name}」น้ำตาคลอรับ「${item.name}」ไว้แนบอก ตอบตกลงหมั้นหมายแล้ว!`,
        'หมั้นหมายสำเร็จ',
        'gold',
        rng,
      );
    }
    return ok(
      {
        ...state,
        npcs: updateNpc(state, npc.id, (n) =>
          clampNpc(n, { affinity: n.affinity - 6, romance: currentRomance - 8 }),
        ),
        stats: clampStats({ ...state.stats, mind: state.stats.mind - 8 }),
      },
      `「${npc.name}」ยังลังเลกับคำขอหมั้นหมาย (ลองเพิ่มค่าโรแมนติกหรือเลือกของหมั้นที่ล้ำค่าขึ้น)`,
      'คำขอหมั้นถูกปฏิเสธ',
      'bad',
      rng,
    );
  }

  if (action === 'wed') {
    if (npc.relation !== 'lover' || npc.romanceStage !== 'engaged') {
      return fail(state, 'ต้องหมั้นหมายกันก่อนจึงจะจัดงานมงคลวิวาห์ได้');
    }
    const tier = WEDDING_TIERS.find((t) => t.id === options.weddingTierId) ?? WEDDING_TIERS[0];
    if (state.silver < tier.cost) {
      return fail(state, `ทรัพย์ไม่พอจัด「${tier.name}」 (${formatCurrency(tier.cost, { compact: true })})`);
    }
    const hasPrimarySpouse = state.npcs.some((n) => n.alive && n.relation === 'spouse');
    const newRelation = hasPrimarySpouse ? 'concubine' : 'spouse';
    const prenupPenalty = options.withPrenup ? -4 : 0;
    return ok(
      {
        ...state,
        silver: state.silver - tier.cost,
        clanPrestige: clamp(state.clanPrestige + tier.prestigeGain, 0, 100),
        npcs: updateNpc(state, npc.id, (n) =>
          clampNpc(n, {
            relation: newRelation,
            romanceStage: 'married',
            isPrimarySpouse: newRelation === 'spouse',
            hasPrenup: Boolean(options.withPrenup),
            roleTitle: newRelation === 'spouse' ? 'ภรรยาเอกแห่งจวน' : 'ภรรยารองเรือนหลัง',
            affinity: n.affinity + tier.affinityGain + prenupPenalty,
            romance: currentRomance + 18,
          }),
        ),
        stats: clampStats({ ...state.stats, mind: state.stats.mind + tier.mindGain }),
      },
      `จัด「${tier.name}」กับ「${npc.name}」สำเร็จ${
        options.withPrenup ? ' (ลงนามหนังสือสินสอดก่อนสมรสเรียบร้อย)' : ''
      } บัดนี้ครองเรือนในฐานะ${newRelation === 'spouse' ? 'คู่แต่งงานเอก' : 'ภรรยารอง'}แล้ว!`,
      'งานมงคลวิวาห์',
      'gold',
      rng,
    );
  }

  // Risky actions (each with its own independent yearly quota)
  if (
    action === 'borrow_money' ||
    action === 'snoop_letters' ||
    action === 'tease' ||
    action === 'insult'
  ) {
    const riskyQuotaKey =
      action === 'borrow_money'
        ? 'romance_borrow'
        : action === 'snoop_letters'
          ? 'romance_snoop'
          : action === 'tease'
            ? 'romance_tease'
            : 'romance_insult';
    if (getActivityRemaining(state, riskyQuotaKey, npc.id) < 1) {
      return fail(state, `ปีนี้เจ้าทำกิจกรรมนี้กับ「${npc.name}」ครบโควตาแล้ว ลองใหม่อีกปีหน้า`);
    }
    const nextCounts = markActivityUsed(state, riskyQuotaKey, npc.id);
    if (action === 'borrow_money') {
      const success = npc.affinity >= 35 && rng() < 0.72;
      if (success) {
        const gain = rangeInt(1500, 4500, rng);
        return ok(
          {
            ...state,
            yearlyActionCounts: nextCounts,
            silver: state.silver + gain,
            npcs: updateNpc(state, npc.id, (n) => clampNpc(n, { affinity: n.affinity - 6 })),
          },
          `「${npc.name}」ใจอ่อนหยิบเงินส่วนตัวให้เจ้ายืม ${formatCurrency(gain, { compact: true })}`,
          'ขอยืมเงินสำเร็จ',
          'good',
          rng,
        );
      }
      return ok(
        {
          ...state,
          yearlyActionCounts: nextCounts,
          npcs: updateNpc(state, npc.id, (n) => clampNpc(n, { affinity: n.affinity - 10, romance: currentRomance - 6 })),
        },
        `「${npc.name}」ขมวดคิ้วปฏิเสธการให้ยืมเงิน บรรยากาศระหว่างกันเย็นลง`,
        'ขอยืมเงินไม่สำเร็จ',
        'bad',
        rng,
      );
    }

    if (action === 'snoop_letters') {
      const caught = rng() < 0.45;
      const foundSecret = rng() < 0.22;
      if (foundSecret) {
        return ok(
          {
            ...state,
            yearlyActionCounts: nextCounts,
            npcs: updateNpc(state, npc.id, (n) =>
              clampNpc(n, { affinity: n.affinity - 18, romance: currentRomance - 20 }),
            ),
            stats: clampStats({ ...state.stats, mind: state.stats.mind - 10 }),
          },
          `เจ้าเปิดหีบไม้พบจดหมายปริศนาจากคนนอกจวน! ความไว้ใจต่อ「${npc.name}」สั่นคลอนหนัก`,
          'แอบตรวจหีบจดหมาย',
          'bad',
          rng,
        );
      }
      if (caught) {
        return ok(
          {
            ...state,
            yearlyActionCounts: nextCounts,
            npcs: updateNpc(state, npc.id, (n) =>
              clampNpc(n, { affinity: n.affinity - 14, romance: currentRomance - 12 }),
            ),
          },
          `「${npc.name}」จับได้คาหนังคาเขาว่าเจ้าแอบค้นหีบจดหมาย! ไม่มีสิ่งใดผิดปกติแต่โดนงอนหนัก`,
          'ถูกจับได้ว่าแอบค้นของ',
          'bad',
          rng,
        );
      }
      return ok(
        {
          ...state,
          yearlyActionCounts: nextCounts,
          stats: clampStats({ ...state.stats, mind: state.stats.mind + 3 }),
        },
        `เจ้าแอบดูจดหมายของ「${npc.name}」เงียบๆ ไม่พบสิ่งผิดปกติ สบายใจขึ้นเปราะหนึ่ง`,
        'แอบตรวจหีบจดหมาย',
        'info',
        rng,
      );
    }

    if (action === 'tease') {
      const funny = rng() < 0.65;
      return ok(
        {
          ...state,
          yearlyActionCounts: nextCounts,
          npcs: updateNpc(state, npc.id, (n) =>
            clampNpc(n, {
              affinity: n.affinity + (funny ? 6 : -8),
              romance: currentRomance + (funny ? 5 : -5),
            }),
          ),
          stats: clampStats({ ...state.stats, mind: state.stats.mind + (funny ? 4 : -2) }),
        },
        funny
          ? `เจ้าแกล้งหยอก「${npc.name}」จนอีกฝ่ายหัวเราะขำขัน บรรยากาศสดใสขึ้น`
          : `เจ้าแกล้งแรงไปหน่อย 「${npc.name}」ทำหน้าบึ้งไม่ยอมคุยด้วย`,
        'หยอกเย้าแกล้งกัน',
        funny ? 'good' : 'bad',
        rng,
      );
    }

    // insult
    return ok(
      {
        ...state,
        yearlyActionCounts: nextCounts,
        npcs: updateNpc(state, npc.id, (n) =>
          clampNpc(n, { affinity: n.affinity - 22, romance: currentRomance - 18 }),
        ),
        stats: clampStats({ ...state.stats, karma: state.stats.karma - 4, mind: state.stats.mind - 4 }),
      },
      `เจ้าเอ่ยถ้อยคำรุนแรงใส่「${npc.name}」 อีกฝ่ายนิ่งเงียบด้วยความผิดหวัง`,
      'ต่อว่า/ดูถูก',
      'bad',
      rng,
    );
  }

  // Standard sweet romantic actions (each with its own independent yearly quota!)
  const sweetQuotaKey =
    action === 'letter'
      ? 'romance_letter'
      : action === 'compliment'
        ? 'romance_compliment'
        : action === 'flirt'
          ? 'romance_flirt'
          : action === 'date'
            ? 'romance_date'
            : action === 'confess_love'
              ? 'romance_confess'
              : action === 'meal'
                ? 'romance_meal'
                : 'romance_intimacy';
  if (getActivityRemaining(state, sweetQuotaKey, npc.id) < 1) {
    return fail(state, `ปีนี้เจ้าทำกิจกรรมนี้กับ「${npc.name}」ครบโควตาแล้ว ลองใหม่อีกปีหน้า`);
  }
  const nextCounts = markActivityUsed(state, sweetQuotaKey, npc.id);

  if (action === 'letter') {
    const aff = rangeInt(4, 8, rng);
    const rom = rangeInt(6, 12, rng);
    return ok(
      {
        ...state,
        yearlyActionCounts: nextCounts,
        npcs: updateNpc(state, npc.id, (n) => clampNpc(n, { affinity: n.affinity + aff, romance: currentRomance + rom })),
        stats: clampStats({ ...state.stats, mind: state.stats.mind + 3 }),
      },
      `เจ้าฝากจดหมายกลอนสั้นๆ ส่งถึง「${npc.name}」 อีกฝ่ายอ่านแล้วยิ้มไม่หุบ`,
      'ส่งจดหมายรัก',
      'good',
      rng,
    );
  }

  if (action === 'compliment') {
    const aff = rangeInt(5, 9, rng);
    const rom = rangeInt(7, 13, rng);
    return ok(
      {
        ...state,
        yearlyActionCounts: nextCounts,
        npcs: updateNpc(state, npc.id, (n) => clampNpc(n, { affinity: n.affinity + aff, romance: currentRomance + rom })),
        stats: clampStats({ ...state.stats, mind: state.stats.mind + 3 }),
      },
      `เจ้าเอ่ยชมท่วงท่าและแววตาของ「${npc.name}」 จนแก้มแดงระเรื่อ`,
      'ชมโฉม',
      'good',
      rng,
    );
  }

  if (action === 'flirt') {
    const charmBonus = state.stats.charisma >= 55;
    const okFlirt = rng() < (charmBonus ? 0.85 : 0.62);
    return ok(
      {
        ...state,
        yearlyActionCounts: nextCounts,
        npcs: updateNpc(state, npc.id, (n) =>
          clampNpc(n, {
            affinity: n.affinity + (okFlirt ? 7 : -3),
            romance: currentRomance + (okFlirt ? 14 : -4),
          }),
        ),
        stats: clampStats({ ...state.stats, mind: state.stats.mind + (okFlirt ? 4 : -2) }),
      },
      okFlirt
        ? `คำหยอดหวานของเจ้าทำให้「${npc.name}」หัวใจเต้นแรงไม่เป็นจังหวะ`
        : `เจ้าพูดหยอดเก้อไปนิด 「${npc.name}」ยิ้มแห้งๆ แล้วเปลี่ยนเรื่องคุย`,
      'หยอดคำหวาน',
      okFlirt ? 'good' : 'info',
      rng,
    );
  }

  if (action === 'date' || action === 'meal') {
    const cost = action === 'date' ? 600 : 400;
    if (state.silver < cost) {
      return fail(state, `ทรัพย์ไม่พอ (${formatCurrency(cost, { compact: true })})`);
    }
    const romGain = action === 'date' ? rangeInt(12, 20, rng) : rangeInt(6, 12, rng);
    const affGain = action === 'date' ? rangeInt(8, 14, rng) : rangeInt(9, 14, rng);
    return ok(
      {
        ...state,
        yearlyActionCounts: nextCounts,
        silver: state.silver - cost,
        npcs: updateNpc(state, npc.id, (n) =>
          clampNpc(n, { affinity: n.affinity + affGain, romance: currentRomance + romGain }),
        ),
        stats: clampStats({ ...state.stats, mind: state.stats.mind + 6 }),
      },
      action === 'date'
        ? `เจ้าชวน「${npc.name}」เดินเล่นชมโคมริมแม่น้ำยามค่ำ เก็บความทรงจำแสนหวานกลับจวน`
        : `เจ้าร่วมโต๊ะดื่มชาเสวยสำรับกับ「${npc.name}」 พูดคุยอย่างออกรส`,
      action === 'date' ? 'ชวนเดินชมโคม' : 'ชวนร่วมโต๊ะอาหาร',
      'good',
      rng,
    );
  }

  if (action === 'confess_love') {
    const romGain = rangeInt(14, 22, rng);
    const affGain = rangeInt(10, 16, rng);
    return ok(
      {
        ...state,
        yearlyActionCounts: nextCounts,
        npcs: updateNpc(state, npc.id, (n) =>
          clampNpc(n, { affinity: n.affinity + affGain, romance: currentRomance + romGain }),
        ),
        stats: clampStats({ ...state.stats, mind: state.stats.mind + 8 }),
      },
      `เจ้ากุมมือ「${npc.name}」เอ่ยคำรักอย่างจริงใจ อีกฝ่ายซบไหล่ตอบรับด้วยความอบอุ่น`,
      'บอกรักซาบซึ้ง',
      'gold',
      rng,
    );
  }

  // intimacy (ร่วมหออุ่นเตียง) — 1-year pregnancy system (baby is delivered next year!)
  const alreadyPregnant = Boolean(npc.pregnant);
  const canConceive =
    !alreadyPregnant &&
    (npc.relation === 'spouse' || npc.relation === 'concubine' || npc.relation === 'lover') &&
    state.character.age >= 18 &&
    npc.age <= 44;
  const conceiveChance = canConceive
    ? npc.age <= 25
      ? 0.32
      : npc.age <= 32
        ? 0.24
        : npc.age <= 38
          ? 0.16
          : 0.08
    : 0;
  const becamePregnant = canConceive && rng() < conceiveChance;

  const nextNpcs = updateNpc(state, npc.id, (n) =>
    clampNpc(n, {
      affinity: n.affinity + 12,
      romance: currentRomance + 18,
      ...(becamePregnant ? { pregnant: true } : {}),
    }),
  );

  const storyText = `เจ้าและ「${npc.name}」ใช้ค่ำคืนอันแสนเร่าร้อนและแนบชิดร่วมกัน ความรักลึกซึ้งยิ่งขึ้น`;
  const pregnancyLine = alreadyPregnant
    ? 'ผลการตั้งครรภ์: ตั้งครรภ์อยู่แล้ว (ทายาทจะคลอดในปีหน้า)'
    : becamePregnant
      ? 'ผลการตั้งครรภ์: ตั้งท้องแล้ว! (ทายาทจะคลอดในปีหน้า)'
      : 'ผลการตั้งครรภ์: ไม่ตั้งท้องในครั้งนี้';

  return ok(
    {
      ...state,
      yearlyActionCounts: nextCounts,
      npcs: nextNpcs,
      stats: clampStats({ ...state.stats, mind: state.stats.mind + 10 }),
    },
    `${storyText}\n\n${pregnancyLine}`,
    becamePregnant ? 'ตั้งครรภ์ทายาทแล้ว!' : 'ร่วมหออุ่นเตียง',
    becamePregnant ? 'gold' : 'good',
    rng,
  );
}

export type MatchmakerPurpose = 'crush' | 'spouse' | 'concubine';

export const MATCHMAKER_FEES: Record<MatchmakerPurpose, number> = {
  crush: 1000,
  spouse: 5000,
  concubine: 8000,
};

export interface MatchmakerCandidate {
  id: string;
  name: string;
  gender: Gender;
  age: number;
  roleTitle: string;
  appearance: AppearanceDNA;
  stats: {
    health: number;
    intellect: number;
    charisma: number;
    martial: number;
  };
  startAffinity: number;
  startRomance: number;
}

/** Generate 3–4 single opposite-sex candidates presented by the matchmaker (แม่สื่อ). */
export function generateMatchmakerCandidates(
  state: GameState,
  count = 4,
  rng: RngFn = Math.random,
): MatchmakerCandidate[] {
  const targetGender: Gender = state.character.gender === 'male' ? 'female' : 'male';
  const roles = targetGender === 'female' ? FEMALE_CRUSH_ROLES : MALE_CRUSH_ROLES;
  const existingNames = new Set(state.npcs.map((n) => n.name));
  const usedNames = new Set<string>();
  const out: MatchmakerCandidate[] = [];

  for (let i = 0; i < count; i++) {
    let fullName = '';
    for (let attempt = 0; attempt < 10; attempt++) {
      const surname = pick(ANCIENT_SURNAMES, rng).th;
      const given = pick(targetGender === 'male' ? MALE_GIVEN_NAMES : FEMALE_GIVEN_NAMES, rng);
      const candidateName = `${surname}${given}`;
      if (!existingNames.has(candidateName) && !usedNames.has(candidateName)) {
        fullName = candidateName;
        usedNames.add(candidateName);
        break;
      }
    }
    if (!fullName) {
      fullName = `${pick(ANCIENT_SURNAMES, rng).th}${pick(
        targetGender === 'male' ? MALE_GIVEN_NAMES : FEMALE_GIVEN_NAMES,
        rng,
      )}`;
    }
    const npcAge = Math.max(16, state.character.age + rangeInt(-5, 4, rng));
    out.push({
      id: uid('mm', rng),
      name: fullName,
      gender: targetGender,
      age: npcAge,
      roleTitle: pick(roles, rng),
      appearance: randomAppearance(targetGender, state.character.originId, rng),
      stats: {
        health: rangeInt(70, 96, rng),
        intellect: rangeInt(35, 85, rng),
        charisma: rangeInt(45, 92, rng),
        martial: rangeInt(15, 68, rng),
      },
      startAffinity: rangeInt(30, 56, rng),
      startRomance: rangeInt(24, 48, rng),
    });
  }

  return out;
}

/**
 * Hire the matchmaker for a chosen single candidate:
 * - 'crush': adds as คนคุย (age 14+, max 4 crushes, quota meet_crush)
 * - 'spouse': marries as ภรรยาเอก/คู่แต่งงาน (age 16+, only when player has NO spouse yet)
 * - 'concubine': welcomes as ภรรยารอง (age 16+, requires existing primary spouse)
 */
export function hireMatchmaker(
  state: GameState,
  candidate: MatchmakerCandidate,
  purpose: MatchmakerPurpose,
  rng: RngFn = Math.random,
): ActionResult {
  const hasSpouse = state.npcs.some((n) => n.alive && n.relation === 'spouse');
  const cost = MATCHMAKER_FEES[purpose];

  if (getActivityRemaining(state, 'matchmaker_hire') < 1) {
    return fail(state, 'ปีนี้เจ้าเลือกคู่ผ่านแม่สื่อไปแล้ว ลองใหม่อีกปีหน้า');
  }

  if (purpose === 'crush') {
    if (hasSpouse) {
      return fail(state, 'มีภรรยาเอกอยู่แล้ว — แม่สื่อจัดหาได้เฉพาะภรรยารองเท่านั้น');
    }
    if (state.character.age < 14) {
      return fail(state, 'ต้องอายุ 14 ปีขึ้นไปจึงจะจ้างแม่สื่อแนะนำคนคุยได้');
    }
    if (getActivityRemaining(state, 'meet_crush') < 1) {
      return fail(state, 'ปีนี้เจ้าพบปะแนะนำคนคุยครบโควตาแล้ว ลองปีหน้า');
    }
    const activeCrushes = state.npcs.filter((n) => n.alive && n.relation === 'crush');
    if (activeCrushes.length >= 4) {
      return fail(state, 'เจ้ามีคนคุยอยู่ถึง 4 คนแล้ว จัดการความสัมพันธ์เดิมก่อนนะ');
    }
    if (state.silver < cost) {
      return fail(state, `ทรัพย์ไม่พอจ่ายค่าแม่สื่อ (${formatCurrency(cost, { compact: true })})`);
    }
    const nextCounts = {
      ...markActivityUsed(state, 'meet_crush'),
      matchmaker_hire: (state.yearlyActionCounts?.matchmaker_hire ?? 0) + 1,
    };
    const npc: NpcPerson = {
      id: uid('crush', rng),
      name: candidate.name,
      gender: candidate.gender,
      relation: 'crush',
      age: candidate.age,
      alive: true,
      affinity: candidate.startAffinity,
      romance: candidate.startRomance,
      romanceStage: 'talking',
      stats: { ...candidate.stats },
      roleTitle: candidate.roleTitle,
      traits: [],
      memoryFlags: [],
      appearance: candidate.appearance,
      regionId: state.character.regionId,
    };
    return ok(
      {
        ...state,
        silver: state.silver - cost,
        yearlyActionCounts: nextCounts,
        npcs: [...state.npcs, npc],
        stats: clampStats({ ...state.stats, mind: state.stats.mind + 4 }),
      },
      `แม่สื่อพาเจ้ามารู้จักกับ「${candidate.name}」(${candidate.roleTitle} · อายุ ${candidate.age} ปี) ทั้งคู่ตกลงเริ่มเป็นคนคุยกันแล้ว`,
      'แม่สื่อแนะนำคนคุย',
      'gold',
      rng,
    );
  }

  if (purpose === 'spouse') {
    return fail(state, 'หากยังไม่มีภรรยาเอก ต้องเริ่มสานสัมพันธ์จากคนคุย → คนรัก → คู่หมั้น → แต่งงาน');
  }

  // purpose === 'concubine' (ภรรยารอง)
  if (state.character.age < 16) {
    return fail(state, 'ต้องอายุ 16 ปีขึ้นไปจึงจะรับภรรยารองได้');
  }
  if (!hasSpouse) {
    return fail(state, 'ต้องแต่งภรรยาเอกก่อนจึงจะรับภรรยารองได้');
  }
  if (getActivityRemaining(state, 'concubine') < 1) {
    return fail(state, 'ปีนี้เจ้ารับภรรยารองเข้าเรือนไปแล้ว ลองปีหน้า');
  }
  if (state.silver < cost) {
    return fail(state, `ทรัพย์ไม่พอค่าแม่สื่อและสินสอด (${formatCurrency(cost, { compact: true })})`);
  }
  const existingPartners = state.npcs.map((n) =>
    n.alive && (n.relation === 'spouse' || n.relation === 'concubine')
      ? { ...n, jealousy: clamp((n.jealousy ?? 0) + rangeInt(10, 22, rng), 0, 100) }
      : n,
  );
  const npc: NpcPerson = {
    id: uid('conc', rng),
    name: candidate.name,
    gender: candidate.gender,
    relation: 'concubine',
    age: candidate.age,
    alive: true,
    affinity: Math.max(48, candidate.startAffinity + 10),
    romance: Math.max(46, candidate.startRomance + 14),
    romanceStage: 'married',
    isPrimarySpouse: false,
    jealousy: rangeInt(5, 18, rng),
    stats: { ...candidate.stats },
    roleTitle: 'ภรรยารองเรือนหลัง',
    traits: [],
    memoryFlags: [],
    appearance: candidate.appearance,
    regionId: state.character.regionId,
  };
  const nextCounts = {
    ...markActivityUsed(state, 'concubine'),
    matchmaker_hire: (state.yearlyActionCounts?.matchmaker_hire ?? 0) + 1,
  };
  return ok(
    {
      ...state,
      silver: state.silver - cost,
      yearlyActionCounts: nextCounts,
      npcs: [...existingPartners, npc],
      clanPrestige: clamp(state.clanPrestige + 1, 0, 100),
      stats: clampStats({ ...state.stats, mind: state.stats.mind + 6 }),
    },
    `แม่สื่อพา「${candidate.name}」(${candidate.roleTitle} · อายุ ${candidate.age} ปี) เข้าเรือนเป็นภรรยารองสำเร็จ (ระวังไฟหึงหวงในจวน!)`,
    'รับภรรยารอง',
    'gold',
    rng,
  );
}
