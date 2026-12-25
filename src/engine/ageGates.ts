import type { CoreStats, Currency, GameState } from '../types/game';

export type AgeGateKey =
  | 'baby_actions'
  | 'listen_story'
  | 'village_play'
  | 'study_books'
  | 'basic_body'
  | 'practice_martial'
  | 'cultivate_qi'
  | 'join_sect'
  | 'duel'
  | 'tongsheng_exam'
  | 'imperial_exam'
  | 'court_politics'
  | 'inner_palace'
  | 'disguise'
  | 'travel_region'
  | 'commerce_business'
  | 'property'
  | 'caravan_haggle'
  | 'dice_hall'
  | 'marry'
  | 'concubine'
  | 'will'
  | 'charity'
  | 'underworld'
  | 'rebellion'
  | 'adopt_child'
  | 'tavern'
  | 'opera'
  | 'temple'
  | 'rename'
  | 'pet';

export interface AgeGateRule {
  minAge: number;
  label: string;
  lockReason: string;
}

export const AGE_GATES: Record<AgeGateKey, AgeGateRule> = {
  baby_actions: { minAge: 0, label: 'กิจกรรมวัยทารก', lockReason: '' },
  listen_story: { minAge: 4, label: 'ฟังนิทาน/คัดลายมือ', lockReason: 'เปิดเมื่ออายุ 4 ปี' },
  village_play: { minAge: 4, label: 'วิ่งเล่นกับสหาย', lockReason: 'เปิดเมื่ออายุ 4 ปี' },
  study_books: { minAge: 6, label: 'ร่ำเรียนสำนักศึกษา', lockReason: 'เปิดเมื่ออายุ 6 ปี' },
  basic_body: { minAge: 6, label: 'ฝึกพื้นฐานร่างกาย', lockReason: 'เปิดเมื่ออายุ 6 ปี' },
  practice_martial: { minAge: 12, label: 'ฝึกเพลงหมัดกระบี่', lockReason: 'เปิดเมื่ออายุ 12 ปี' },
  cultivate_qi: { minAge: 12, label: 'เดินลมปราณ', lockReason: 'เปิดเมื่ออายุ 12 ปี' },
  join_sect: { minAge: 12, label: 'ฝากตัวเข้าสำนักยุทธ์', lockReason: 'เปิดเมื่ออายุ 12 ปี' },
  tongsheng_exam: { minAge: 12, label: 'สอบเคอจวี่เบื้องต้น', lockReason: 'เปิดเมื่ออายุ 12 ปี' },
  duel: { minAge: 14, label: 'ประลองยุทธ์', lockReason: 'เปิดเมื่ออายุ 14 ปี' },
  inner_palace: { minAge: 14, label: 'เข้าคัดเลือกฝ่ายใน', lockReason: 'เปิดเมื่ออายุ 14 ปี' },
  charity: { minAge: 14, label: 'บริจาคทำบุญ', lockReason: 'เปิดเมื่ออายุ 14 ปี' },
  travel_region: { minAge: 16, label: 'เดินทางข้ามแคว้น', lockReason: 'เปิดเมื่ออายุ 16 ปี' },
  imperial_exam: { minAge: 16, label: 'สอบเคอจวี่ระดับมณฑล/หลวง', lockReason: 'เปิดเมื่ออายุ 16 ปี' },
  court_politics: { minAge: 16, label: 'การเมืองราชสำนัก', lockReason: 'เปิดเมื่ออายุ 16 ปี' },
  disguise: { minAge: 16, label: 'ปลอมตัวเป็นชายสอบขุนนาง', lockReason: 'เปิดเมื่ออายุ 16 ปี' },
  commerce_business: { minAge: 16, label: 'เปิดกิจการค้า', lockReason: 'เปิดเมื่ออายุ 16 ปี' },
  property: { minAge: 16, label: 'ซื้อขายอสังหาริมทรัพย์', lockReason: 'เปิดเมื่ออายุ 16 ปี' },
  caravan_haggle: { minAge: 16, label: 'กองคาราวานค้าขาย', lockReason: 'เปิดเมื่ออายุ 16 ปี' },
  dice_hall: { minAge: 18, label: 'โรงบ่อนทอยเต๋า', lockReason: 'เปิดเมื่ออายุ 18 ปี' },
  marry: { minAge: 16, label: 'สู่ขอ/ออกเรือน', lockReason: 'เปิดเมื่ออายุ 16 ปี' },
  concubine: { minAge: 18, label: 'รับภรรยารอง', lockReason: 'เปิดเมื่ออายุ 18 ปี' },
  will: { minAge: 18, label: 'จัดทำพินัยกรรม', lockReason: 'เปิดเมื่ออายุ 18 ปี' },
  underworld: { minAge: 16, label: 'เส้นทางนอกคอก', lockReason: 'เปิดเมื่ออายุ 16 ปี' },
  rebellion: { minAge: 18, label: 'ก่อกบฏชิงแผ่นดิน', lockReason: 'เปิดเมื่ออายุ 18 ปี' },
  adopt_child: { minAge: 20, label: 'รับบุตรบุญธรรม', lockReason: 'เปิดเมื่ออายุ 20 ปี' },
  tavern: { minAge: 16, label: 'โรงเตี๊ยม/สุราอาหาร', lockReason: 'เปิดเมื่ออายุ 16 ปี' },
  opera: { minAge: 12, label: 'ชมโรงงิ้ว', lockReason: 'เปิดเมื่ออายุ 12 ปี' },
  temple: { minAge: 6, label: 'เข้าวัดสงบจิต', lockReason: 'เปิดเมื่ออายุ 6 ปี' },
  rename: { minAge: 18, label: 'เปลี่ยนชื่อ-นามสกุล', lockReason: 'เปิดเมื่ออายุ 18 ปี' },
  pet: { minAge: 6, label: 'สัตว์เลี้ยง', lockReason: 'เปิดเมื่ออายุ 6 ปี' },
};

export interface AgeGateStatus {
  unlocked: boolean;
  minAge: number;
  reason: string;
}

export function checkAgeGate(age: number, key: AgeGateKey): AgeGateStatus {
  const rule = AGE_GATES[key];
  if (age >= rule.minAge) {
    return { unlocked: true, minAge: rule.minAge, reason: '' };
  }
  return { unlocked: false, minAge: rule.minAge, reason: rule.lockReason };
}

export function getLifeStageThaiLabel(age: number): string {
  if (age <= 3) return 'วัยทารก';
  if (age <= 11) return 'วัยเด็ก';
  if (age <= 17) return 'วัยรุ่น';
  if (age <= 39) return 'วัยหนุ่มสาว';
  if (age <= 59) return 'วัยกลางคน';
  return 'วัยสูงอายุ';
}

export interface QuestReward {
  silver?: Currency;
  clanPrestige?: number;
  merit?: number;
  jianghuFame?: number;
  stats?: Partial<CoreStats>;
  label: string;
}

export interface LifeQuest {
  id: string;
  title: string;
  description: string;
  progress: number;
  target: number;
  completed: boolean;
  claimed: boolean;
  reward: QuestReward;
  badge: string;
}

export function getActiveQuests(state: GameState): LifeQuest[] {
  const { age } = state.character;
  const claimedSet = new Set(state.claimedQuestIds ?? []);
  const make = (q: Omit<LifeQuest, 'claimed'>): LifeQuest => ({
    ...q,
    claimed: claimedSet.has(q.id),
  });
  const quests: LifeQuest[] = [];

  if (age <= 5) {
    quests.push(
      make({
        id: 'q_baby_health',
        title: 'เติบโตแข็งแรง',
        description: 'รักษาสุขภาพให้ถึง 75 ในวัยทารก',
        progress: Math.min(75, state.stats.health),
        target: 75,
        completed: state.stats.health >= 75,
        badge: 'สุขภาพ',
        reward: {
          silver: 1500,
          stats: { health: 6, mind: 4 },
          label: '1 ตำลึงเงิน 500 อีแปะ · สุขภาพ +6 · ความสุข +4',
        },
      }),
      make({
        id: 'q_baby_filial',
        title: 'ลูกรักกตัญญู',
        description: 'อ้อนบิดามารดาให้ค่าความกตัญญูถึง 65',
        progress: Math.min(65, state.stats.filial),
        target: 65,
        completed: state.stats.filial >= 65,
        badge: 'กตัญญู',
        reward: {
          silver: 2000,
          clanPrestige: 2,
          stats: { charisma: 4 },
          label: '2 ตำลึงเงิน · เสน่ห์ +4 · บารมีตระกูล +2',
        },
      }),
    );
    return quests;
  }

  if (age <= 15) {
    quests.push(
      make({
        id: 'q_child_smart',
        title: 'ดาวรุ่งสำนักศึกษา',
        description: 'ร่ำเรียนจนปัญญาแตะระดับ 65',
        progress: Math.min(65, state.stats.intellect),
        target: 65,
        completed: state.stats.intellect >= 65,
        badge: 'ปัญญา',
        reward: {
          silver: 5000,
          stats: { intellect: 5, reputation: 5 },
          label: '5 ตำลึงเงิน · ปัญญา +5 · ชื่อเสียง +5',
        },
      }),
      make({
        id: 'q_child_martial',
        title: 'ก้าวแรกแห่งยุทธภพ',
        description: 'ฝึกฝนร่างกาย/วรยุทธ์ให้ถึง 35',
        progress: Math.min(35, state.stats.martial),
        target: 35,
        completed: state.stats.martial >= 35,
        badge: 'วรยุทธ์',
        reward: {
          silver: 5000,
          stats: { martial: 6, health: 5 },
          label: '5 ตำลึงเงิน · วรยุทธ์ +6 · สุขภาพ +5',
        },
      }),
    );
    return quests;
  }

  const examDone = state.court.examRank !== 'none';
  const bizDone = state.businesses.length >= 1;
  const goodDone = state.character.totalCharityGiven >= 20000 || state.stats.karma >= 60;
  quests.push(
    make({
      id: 'q_adult_exam',
      title: 'ก้าวสู่เส้นทางขุนนาง',
      description: 'สอบผ่านเคอจวี่อย่างน้อยระดับซิ่วไฉ',
      progress: examDone ? 1 : 0,
      target: 1,
      completed: examDone,
      badge: 'ราชสำนัก',
      reward: {
        silver: 15000,
        merit: 12,
        clanPrestige: 4,
        stats: { reputation: 10 },
        label: '1 ทอง 5 เงิน · ผลงาน +12 · ชื่อเสียง +10 · บารมี +4',
      },
    }),
    make({
      id: 'q_adult_wealth',
      title: 'ตั้งตัวเป็นคหบดี',
      description: 'สะสมเงินตำลึงให้ถึง 10 ตำลึงทอง',
      progress: Math.min(100000, state.silver),
      target: 100000,
      completed: state.silver >= 100000,
      badge: 'การค้า',
      reward: {
        silver: 25000,
        clanPrestige: 5,
        stats: { reputation: 8, mind: 6 },
        label: '2 ทอง 5 เงิน · ชื่อเสียง +8 · บารมี +5',
      },
    }),
    make({
      id: 'q_adult_business',
      title: 'เถ้าแก่แห่งแผ่นดิน',
      description: 'เปิดกิจการการค้าส่วนตัวให้ได้ 1 แห่ง',
      progress: Math.min(1, state.businesses.length),
      target: 1,
      completed: bizDone,
      badge: 'กิจการ',
      reward: {
        silver: 18000,
        clanPrestige: 4,
        stats: { intellect: 4, reputation: 6 },
        label: '1 ทอง 8 เงิน · ปัญญา +4 · ชื่อเสียง +6 · บารมี +4',
      },
    }),
    make({
      id: 'q_adult_qi',
      title: 'บรรลุขั้นก่อปราณ',
      description: 'ฝึกฝนลมปราณให้ถึงขั้นที่ 2 ขึ้นไป',
      progress: Math.min(2, state.jianghu.qiRealm),
      target: 2,
      completed: state.jianghu.qiRealm >= 2,
      badge: 'ยุทธภพ',
      reward: {
        silver: 20000,
        jianghuFame: 15,
        stats: { health: 8, martial: 6 },
        label: '2 ทอง · ชื่อเสียงยุทธภพ +15 · วรยุทธ์ +6 · สุขภาพ +8',
      },
    }),
    make({
      id: 'q_adult_family',
      title: 'สืบสานวงศ์ตระกูล',
      description: 'มีบุตรหรือทายาทสืบสกุลอย่างน้อย 1 คน',
      progress: Math.min(1, state.npcs.filter((n) => n.relation === 'child' && n.alive).length),
      target: 1,
      completed: state.npcs.some((n) => n.relation === 'child' && n.alive),
      badge: 'ตระกูล',
      reward: {
        silver: 12000,
        clanPrestige: 6,
        stats: { mind: 10, filial: 5 },
        label: '1 ทอง 2 เงิน · บารมีตระกูล +6 · ความสุข +10',
      },
    }),
    make({
      id: 'q_adult_karma',
      title: 'ผู้ทรงคุณธรรมแห่งยุค',
      description: 'บริจาครวม 2 ตำลึงทอง หรือมีคุณธรรมถึง 60',
      progress: goodDone
        ? 100
        : Math.max(
            Math.min(100, Math.round((state.character.totalCharityGiven / 20000) * 100)),
            Math.min(100, Math.round((Math.max(0, state.stats.karma) / 60) * 100)),
          ),
      target: 100,
      completed: goodDone,
      badge: 'คุณธรรม',
      reward: {
        silver: 16000,
        clanPrestige: 6,
        stats: { reputation: 12, mind: 8 },
        label: '1 ทอง 6 เงิน · ชื่อเสียง +12 · ความสุข +8 · บารมี +6',
      },
    }),
  );
  return quests;
}

export function getClaimableQuestCount(state: GameState): number {
  return getActiveQuests(state).filter((q) => q.completed && !q.claimed).length;
}

// ==================== PER-ACTIVITY YEARLY LIMITS ====================

export const ACTIVITY_LIMITS = {
  baby_comfort: 1,
  baby_steps: 1,
  child_play: 2,
  study_books: 2,
  practice_martial: 2,
  cultivate_qi: 1,
  learn_manual: 2,
  travel_region: 1,
  duel: 1,
  dice_hall: 3,
  charity: 1,
  caravan: 2,
  open_business: 2,
  upgrade_business: 2,
  buy_property: 2,
  marry: 1,
  concubine: 1,
  meet_crush: 2,
  matchmaker_hire: 1,
  matchmaker_reroll: 1,
  romance_letter: 2,
  romance_compliment: 2,
  romance_flirt: 2,
  romance_date: 2,
  romance_confess: 1,
  romance_intimacy: 2,
  romance_meal: 2,
  romance_borrow: 1,
  romance_snoop: 1,
  romance_tease: 1,
  romance_insult: 1,
  have_child: 2,
  educate_child: 1,
  discipline_child: 1,
  family_time: 1,
  reconcile: 1,
  send_gift: 3,
  npc_chat: 3,
  npc_time: 2,
  npc_support: 1,
  npc_mend: 1,
  npc_baby_bond: 2,
  exam: 1,
  court_case: 1,
  memorial: 1,
  frame_rival: 1,
  bribe: 1,
  work_hard: 2,
  work_slack: 1,
  work_raise: 1,
  commoner_job: 2,
  bank_tx: 3,
  luxury_buy: 2,
  career_minigame: 1,
  tavern_visit: 2,
  opera_visit: 2,
  temple_visit: 2,
  pet_care: 2,
  rename_char: 1,
  adopt_child: 1,
  inner_palace: 1,
  sect_join: 1,
  sect_challenge: 1,
  pay_grudge: 1,
  underworld_action: 1,
  recruit_followers: 1,
  gather_supplies: 1,
  win_support: 1,
  launch_rebellion: 1,
  prison_train: 1,
  prison_bribe: 1,
  prison_escape: 1,
  grand_project: 2,
} as const;

export type ActivityLimitKey = keyof typeof ACTIVITY_LIMITS;

export function getActivityLimit(key: ActivityLimitKey): number {
  return ACTIVITY_LIMITS[key];
}

function quotaStorageKey(key: ActivityLimitKey, scopeId?: string): string {
  return scopeId ? `${key}:${scopeId}` : key;
}

export function getActivityUsed(
  state: GameState,
  key: ActivityLimitKey,
  scopeId?: string,
): number {
  return state.yearlyActionCounts?.[quotaStorageKey(key, scopeId)] ?? 0;
}

export function getActivityRemaining(
  state: GameState,
  key: ActivityLimitKey,
  scopeId?: string,
): number {
  return Math.max(0, getActivityLimit(key) - getActivityUsed(state, key, scopeId));
}

export function markActivityUsed(
  state: GameState,
  key: ActivityLimitKey,
  scopeId?: string,
): Record<string, number> {
  const prev = state.yearlyActionCounts ?? {};
  const storageKey = quotaStorageKey(key, scopeId);
  return {
    ...prev,
    [storageKey]: (prev[storageKey] ?? 0) + 1,
  };
}
