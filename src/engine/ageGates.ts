import type { GameState } from '../types/game';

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
  | 'rebellion';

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
  inner_palace: { minAge: 15, label: 'เข้าคัดเลือกฝ่ายใน', lockReason: 'เปิดเมื่ออายุ 15 ปี' },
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
  concubine: { minAge: 18, label: 'รับอนุภรรยา', lockReason: 'เปิดเมื่ออายุ 18 ปี' },
  will: { minAge: 18, label: 'จัดทำพินัยกรรม', lockReason: 'เปิดเมื่ออายุ 18 ปี' },
  underworld: { minAge: 16, label: 'เส้นทางนอกคอก', lockReason: 'เปิดเมื่ออายุ 16 ปี' },
  rebellion: { minAge: 18, label: 'ก่อกบฏชิงแผ่นดิน', lockReason: 'เปิดเมื่ออายุ 18 ปี' },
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
  if (age <= 11) return 'วัยเยาว์';
  if (age <= 17) return 'วัยรุ่น';
  if (age <= 39) return 'วัยฉกรรจ์';
  if (age <= 59) return 'วัยกลางคน';
  return 'วัยชรา';
}

export interface LifeQuest {
  id: string;
  title: string;
  description: string;
  progress: number;
  target: number;
  completed: boolean;
  badge: string;
}

export function getActiveQuests(state: GameState): LifeQuest[] {
  const { age } = state.character;
  const quests: LifeQuest[] = [];

  if (age <= 5) {
    quests.push(
      {
        id: 'q_baby_health',
        title: 'เติบโตแข็งแรง',
        description: 'รักษาพลานามัยให้ถึง 75 ในวัยทารก',
        progress: Math.min(75, state.stats.health),
        target: 75,
        completed: state.stats.health >= 75,
        badge: 'กาย',
      },
      {
        id: 'q_baby_filial',
        title: 'ลูกรักกตัญญู',
        description: 'อ้อนบิดามารดาให้ค่าความกตัญญูถึง 65',
        progress: Math.min(65, state.stats.filial),
        target: 65,
        completed: state.stats.filial >= 65,
        badge: 'กตัญญู',
      },
    );
    return quests;
  }

  if (age <= 15) {
    quests.push(
      {
        id: 'q_child_smart',
        title: 'ดาวรุ่งสำนักศึกษา',
        description: 'ร่ำเรียนจนปัญญาแตะระดับ 65',
        progress: Math.min(65, state.stats.intellect),
        target: 65,
        completed: state.stats.intellect >= 65,
        badge: 'บุ๋น',
      },
      {
        id: 'q_child_martial',
        title: 'ก้าวแรกแห่งยุทธภพ',
        description: 'ฝึกฝนร่างกาย/วรยุทธ์ให้ถึง 35',
        progress: Math.min(35, state.stats.martial),
        target: 35,
        completed: state.stats.martial >= 35,
        badge: 'บู๊',
      },
    );
    return quests;
  }

  const examDone = state.court.examRank !== 'none';
  quests.push(
    {
      id: 'q_adult_exam',
      title: 'ก้าวสู่เส้นทางขุนนาง',
      description: 'สอบผ่านเคอจวี่อย่างน้อยระดับซิ่วไฉ',
      progress: examDone ? 1 : 0,
      target: 1,
      completed: examDone,
      badge: 'ราชสำนัก',
    },
    {
      id: 'q_adult_wealth',
      title: 'ตั้งตัวเป็นคหบดี',
      description: 'สะสมเงินตำลึงให้ถึง 10 ตำลึงทอง',
      progress: Math.min(100000, state.silver),
      target: 100000,
      completed: state.silver >= 100000,
      badge: 'การค้า',
    },
    {
      id: 'q_adult_qi',
      title: 'บรรลุขั้นก่อปราณ',
      description: 'ฝึกฝนลมปราณให้ถึงขั้นที่ 2 ขึ้นไป',
      progress: Math.min(2, state.jianghu.qiRealm),
      target: 2,
      completed: state.jianghu.qiRealm >= 2,
      badge: 'ยุทธภพ',
    },
    {
      id: 'q_adult_family',
      title: 'สืบสานวงศ์ตระกูล',
      description: 'มีบุตรหรือทายาทสืบสกุลอย่างน้อย 1 คน',
      progress: Math.min(1, state.npcs.filter((n) => n.relation === 'child' && n.alive).length),
      target: 1,
      completed: state.npcs.some((n) => n.relation === 'child' && n.alive),
      badge: 'ตระกูล',
    },
  );
  return quests;
}
