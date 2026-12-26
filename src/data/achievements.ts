import type { AchievementDef } from '../types/game';

/** ตราความสำเร็จถาวรข้ามทุกตระกูล (EXACTLY 28 ตรา) */
export const ACHIEVEMENTS: AchievementDef[] = [
  // Court (5)
  {
    id: 'ach_first_exam',
    title: 'ก้าวแรกสู่ทำเนียบ',
    category: 'court',
    description: 'สอบผ่านการสอบเคอจวี่เป็นครั้งแรก',
    rarity: 'common',
    checkKey: 'passed_any_exam',
  },
  {
    id: 'ach_zhuangyuan',
    title: 'จอหงวนอันดับหนึ่ง',
    category: 'court',
    description: 'คว้าอันดับหนึ่งในการสอบเคอจวี่หน้าพระที่นั่ง',
    rarity: 'legendary',
    checkKey: 'is_zhuangyuan',
  },
  {
    id: 'ach_grand_minister',
    title: 'เหนือหมื่นคน ใต้หนึ่งคน',
    category: 'court',
    description: 'ก้าวขึ้นสู่ตำแหน่งอัครมหาเสนาบดีหรือมหาแม่ทัพสูงสุด',
    rarity: 'legendary',
    checkKey: 'rank_supreme',
  },
  {
    id: 'ach_empress',
    title: 'หงส์เหนือบัลลังก์',
    category: 'court',
    description: 'ตัวละครหญิงขึ้นสู่ตำแหน่งฮองเฮาหรือไทเฮาแห่งวังหลัง',
    rarity: 'legendary',
    checkKey: 'is_empress',
  },
  {
    id: 'ach_mulan_secret',
    title: 'บุปผาในคราบขุนนาง',
    category: 'court',
    description: 'ปลอมตัวเป็นชายสอบเคอจวี่หรือรับราชการได้สำเร็จ',
    rarity: 'rare',
    checkKey: 'disguised_success',
  },

  // Jianghu (5)
  {
    id: 'ach_join_sect',
    title: 'ศิษย์แห่งยุทธภพ',
    category: 'jianghu',
    description: 'ฝากตัวเข้าเป็นศิษย์ของสำนักยุทธ์แห่งใดแห่งหนึ่ง',
    rarity: 'common',
    checkKey: 'joined_sect',
  },
  {
    id: 'ach_sect_leader',
    title: 'ประมุขยอดสำนัก',
    category: 'jianghu',
    description: 'ไต่เต้าขึ้นเป็นเจ้าสำนักยุทธ์ได้อย่างเกรียงไกร',
    rarity: 'legendary',
    checkKey: 'is_sect_leader',
  },
  {
    id: 'ach_qi_master',
    title: 'บรรลุขั้นปรมาจารย์',
    category: 'jianghu',
    description: 'ฝึกฝนลมปราณจนก้าวถึงขั้นปรมาจารย์ขึ้นไป',
    rarity: 'rare',
    checkKey: 'qi_realm_4',
  },
  {
    id: 'ach_qi_sovereign',
    title: 'ราชันยุทธภพ',
    category: 'jianghu',
    description: 'บรรลุจุดสูงสุดของวิถีลมปราณมนุษย์ (ขั้น 5)',
    rarity: 'legendary',
    checkKey: 'qi_realm_5',
  },
  {
    id: 'ach_duel_veteran',
    title: 'คมกระบี่สิบศึก',
    category: 'jianghu',
    description: 'ชนะการประลองยุทธ์สะสมครบ 5 ครั้งขึ้นไป',
    rarity: 'rare',
    checkKey: 'duel_wins_5',
  },

  // Commerce (5)
  {
    id: 'ach_first_business',
    title: 'เถ้าแก่เปิดร้าน',
    category: 'commerce',
    description: 'ก่อตั้งกิจการการค้าเป็นแห่งแรกในชีวิต',
    rarity: 'common',
    checkKey: 'owns_business',
  },
  {
    id: 'ach_millionaire_cash',
    title: 'ทองคำเต็มท้องพระคลัง',
    category: 'commerce',
    description: 'ครอบครองทรัพย์สินเงินสดตั้งแต่ 50 ตำลึงทอง (500,000 อีแปะ) ขึ้นไป',
    rarity: 'rare',
    checkKey: 'wealth_50_gold',
  },
  {
    id: 'ach_tycoon_empire',
    title: 'อาณาจักรการค้า',
    category: 'commerce',
    description: 'เป็นเจ้าของกิจการตั้งแต่ 3 แห่งและอสังหาฯ ตั้งแต่ 2 แห่งขึ้นไป',
    rarity: 'rare',
    checkKey: 'business_empire',
  },
  {
    id: 'ach_caravan_road',
    title: 'เจ้าแห่งเส้นทางค้า',
    category: 'commerce',
    description: 'ต่อรองการค้าคาราวานสำเร็จครบ 3 ครั้งขึ้นไป',
    rarity: 'common',
    checkKey: 'caravans_3',
  },
  {
    id: 'ach_catch_cheater',
    title: 'ตาเหยี่ยวแห่งโรงบ่อน',
    category: 'commerce',
    description: 'จับผิดเจ้ามือโกงในการทอยเต๋าได้สำเร็จ',
    rarity: 'rare',
    checkKey: 'caught_cheater',
  },

  // Clan (4)
  {
    id: 'ach_married',
    title: 'เกี้ยวมงคลร่วมหอ',
    category: 'clan',
    description: 'เข้าพิธีวิวาห์สร้างครอบครัวเป็นครั้งแรก',
    rarity: 'common',
    checkKey: 'has_spouse',
  },
  {
    id: 'ach_big_family',
    title: 'กิ่งก้านสาขาแผ่ไพศาล',
    category: 'clan',
    description: 'มีบุตรธิดาสืบสายโลหิตตั้งแต่ 4 คนขึ้นไป',
    rarity: 'rare',
    checkKey: 'children_4',
  },
  {
    id: 'ach_filial_paragon',
    title: 'ความกตัญญูสะเทือนฟ้า',
    category: 'clan',
    description: 'รักษาค่าความกตัญญูถึงระดับ 95 ขึ้นไป',
    rarity: 'common',
    checkKey: 'filial_95',
  },
  {
    id: 'ach_philanthropist',
    title: 'มือแห่งเมตตา',
    category: 'clan',
    description: 'บริจาคทรัพย์ช่วยเหลือผู้ยากไร้รวมกว่า 50 ตำลึงเงิน',
    rarity: 'rare',
    checkKey: 'charity_50000',
  },

  // Underworld (5)
  {
    id: 'ach_outlaw',
    title: 'ก้าวสู่โลกใต้ดิน',
    category: 'underworld',
    description: 'เข้าร่วมเส้นทางโจรป่า สายลับ มือสังหาร หรือพรรคกระยาจก',
    rarity: 'common',
    checkKey: 'has_underworld_role',
  },
  {
    id: 'ach_survive_prison',
    title: 'รอดพ้นกรงขัง',
    category: 'underworld',
    description: 'เคยต้องโทษจำคุกแต่ยังคงมีชีวิตสืบชะตาต่อไปได้',
    rarity: 'common',
    checkKey: 'survived_prison',
  },
  {
    id: 'ach_karma_saint',
    title: 'ธรรมะค้ำจุนโลก',
    category: 'underworld',
    description: 'บรรลุค่าธรรมะ +85 ขึ้นไป',
    rarity: 'rare',
    checkKey: 'karma_high',
  },
  {
    id: 'ach_karma_demon',
    title: 'อธรรมสะท้านแผ่นดิน',
    category: 'underworld',
    description: 'ดำดิ่งสู่เส้นทางอธรรมจนค่ากรรมต่ำกว่า -85',
    rarity: 'rare',
    checkKey: 'karma_low',
  },
  {
    id: 'ach_new_dynasty',
    title: 'ลิขิตฟ้าเปลี่ยนบัลลังก์',
    category: 'underworld',
    description: 'ก่อกบฏสำเร็จและสถาปนาราชวงศ์ใหม่ในชื่อตระกูลของตน!',
    rarity: 'legendary',
    checkKey: 'player_dynasty',
  },

  // Legacy (4)
  {
    id: 'ach_gen_3',
    title: 'สืบสกุลสามชั่วรุ่น',
    category: 'legacy',
    description: 'สืบชะตาตระกูลต่อเนื่องไปถึงรุ่นที่ 3',
    rarity: 'common',
    checkKey: 'generation_3',
  },
  {
    id: 'ach_gen_5',
    title: 'วงศ์ตระกูลหมื่นปี',
    category: 'legacy',
    description: 'สืบชะตาตระกูลต่อเนื่องไปถึงรุ่นที่ 5',
    rarity: 'legendary',
    checkKey: 'generation_5',
  },
  {
    id: 'ach_long_life',
    title: 'อายุยืนเก้าสิบปี',
    category: 'legacy',
    description: 'มีชีวิตยืนยาวจนถึงอายุ 90 ปีขึ้นไป',
    rarity: 'rare',
    checkKey: 'age_90',
  },
  {
    id: 'ach_grudge_paid',
    title: 'แค้นต้องชำระ',
    category: 'legacy',
    description: 'ชำระหนี้แค้นเก่าในยุทธภพหรือของวงศ์ตระกูลได้สำเร็จ',
    rarity: 'rare',
    checkKey: 'grudge_paid',
  },
];

export const ACHIEVEMENT_MAP: Record<string, AchievementDef> = ACHIEVEMENTS.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<string, AchievementDef>
);
