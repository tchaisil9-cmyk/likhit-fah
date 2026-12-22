import type { EraMood, RegionDef, RegionId } from '../types/game';

export const REGIONS: Record<RegionId, RegionDef> = {
  capital: {
    id: 'capital',
    name: 'เมืองหลวงต้าจิ้ง',
    hanzi: '帝京',
    shortTitle: 'เมืองหลวง',
    description:
      'ศูนย์กลางอำนาจแห่งใต้หล้า กำแพงวังแดงชาดสูงตระหง่าน บัณฑิตทั่วแผ่นดินหลั่งไหลมาสอบเคอจวี่ ขุนนางชิงไหวชิงพริบกันในท้องพระโรงและจวนหลัง',
    travelCost: 4000,
    travelAp: 1,
    hazardLevel: 18,
    priceModifiers: {
      silk: 1.35,
      tea: 1.2,
      herbs: 1.15,
      salt: 1.1,
      porcelain: 1.3,
      ironware: 1.05,
    },
    specialties: ['porcelain', 'silk'],
    climate: 'temperate',
    accentColor: '#b93b2f',
  },
  jiangnan: {
    id: 'jiangnan',
    name: 'เมืองท่าเจียงหนาน',
    hanzi: '江南',
    shortTitle: 'เจียงหนาน',
    description:
      'ดินแดนสายน้ำและสะพานโค้ง เรือสินค้าจอดเรียงรายแน่นคลองใหญ่ แหล่งรวมพ่อค้าวาณิชย์ ผ้าไหมงาม และหอสุราอันเลื่องชื่อ ทว่าเบื้องหลังรอยยิ้มเต็มไปด้วยเล่ห์กลการค้า',
    travelCost: 3200,
    travelAp: 1,
    hazardLevel: 24,
    priceModifiers: {
      silk: 0.72,
      tea: 0.78,
      herbs: 1.05,
      salt: 1.0,
      porcelain: 0.85,
      ironware: 1.2,
    },
    specialties: ['silk', 'tea'],
    climate: 'humid',
    accentColor: '#2e7d6f',
  },
  northern_frontier: {
    id: 'northern_frontier',
    name: 'ด่านพรมแดนเหนือ',
    hanzi: '北塞',
    shortTitle: 'พรมแดนเหนือ',
    description:
      'ทุ่งหิมะและกำแพงหินโบราณตัดขาดจากศัตรูแดนนอก เสียงม้าศึกและพายุทรายไม่เคยเงียบสงบ เหล็กกล้าและเกลือมีค่ายิ่งกว่าทองคำ ผู้รอดชีวิตที่นี่ล้วนแข็งแกร่งดังหินผา',
    travelCost: 5500,
    travelAp: 1,
    hazardLevel: 52,
    priceModifiers: {
      silk: 1.4,
      tea: 1.35,
      herbs: 1.25,
      salt: 0.9,
      porcelain: 1.45,
      ironware: 0.7,
    },
    specialties: ['ironware', 'salt'],
    climate: 'frigid',
    accentColor: '#4c6680',
  },
  yunnan_exile: {
    id: 'yunnan_exile',
    name: 'แดนป่ายูนนาน',
    hanzi: '雲南',
    shortTitle: 'แดนเนรเทศ',
    description:
      'หุบเขาหมอกพิษและป่าดงดิบชายขอบแผ่นดิน ที่ซึ่งขุนนางผู้ต้องโทษมักถูกเนรเทศมาจบชีวิต ทว่าลึกเข้าไปในป่ามีสมุนไพรหายาก ชนเผ่าลึกลับ และตำรับพิษกู่อันน่าสะพรึงกลัว',
    travelCost: 6000,
    travelAp: 1,
    hazardLevel: 58,
    priceModifiers: {
      silk: 1.45,
      tea: 0.82,
      herbs: 0.65,
      salt: 1.5,
      porcelain: 1.4,
      ironware: 1.35,
    },
    specialties: ['herbs', 'tea'],
    climate: 'humid',
    accentColor: '#5c7c47',
  },
  jianghu_valley: {
    id: 'jianghu_valley',
    name: 'หุบเขายุทธภพ',
    hanzi: '江湖谷',
    shortTitle: 'หุบเขายุทธภพ',
    description:
      'เทือกเขาสลับซับซ้อนที่อำนาจราชสำนักเอื้อมไม่ถึง เป็นชุมทางโรงเตี๊ยมจอมยุทธ์ ลานประลอง และประตูสู่สำนักใหญ่ บุญคุณความแค้นที่นี่ตัดสินกันด้วยคมกระบี่และลมปราณ',
    travelCost: 4200,
    travelAp: 1,
    hazardLevel: 44,
    priceModifiers: {
      silk: 1.15,
      tea: 0.95,
      herbs: 0.8,
      salt: 1.25,
      porcelain: 1.2,
      ironware: 0.82,
    },
    specialties: ['herbs', 'ironware'],
    climate: 'mountain',
    accentColor: '#6d5846',
  },
  fujian_coast: {
    id: 'fujian_coast',
    name: 'ชายฝั่งฝูเจี้ยน',
    hanzi: '閩海',
    shortTitle: 'ชายฝั่งฝูเจี้ยน',
    description:
      'เมืองท่าลมเค็มริมทะเลบูรพา เกลือสมุทร เครื่องเคลือบส่งออก และเรือนสำเภาต่างแดนหมุนเวียนไม่ขาดสาย แฝงไว้ด้วยโจรสลัดสายลับและขุมทรัพย์ลับใต้คลื่นทะเล',
    travelCost: 4800,
    travelAp: 1,
    hazardLevel: 38,
    priceModifiers: {
      silk: 1.12,
      tea: 0.85,
      herbs: 1.1,
      salt: 0.65,
      porcelain: 0.72,
      ironware: 1.15,
    },
    specialties: ['salt', 'porcelain'],
    climate: 'coastal',
    accentColor: '#2f5f7a',
  },
};

export const REGION_LIST: RegionDef[] = Object.values(REGIONS);

export const REGION_IDS: RegionId[] = REGION_LIST.map((r) => r.id);

/** ตัวคูณความเสี่ยงและราคาเพิ่มเติมตามสภาวะแผ่นดิน */
export const REGION_ERA_MODIFIERS: Record<
  EraMood,
  { hazardDelta: number; travelCostMult: number; flavor: string }
> = {
  prosperous: {
    hazardDelta: -8,
    travelCostMult: 0.9,
    flavor: 'ถนนหลวงปลอดภัย พ่อค้าเดินทางคึกคัก',
  },
  declining: {
    hazardDelta: 6,
    travelCostMult: 1.1,
    flavor: 'ด่านตรวจเรียกเก็บส่วยเพิ่มขึ้นเป็นเท่าตัว',
  },
  famine: {
    hazardDelta: 18,
    travelCostMult: 1.25,
    flavor: 'ผู้ลี้ภัยและโจรป่าดักปล้นเสบียงตลอดเส้นทาง',
  },
  border_war: {
    hazardDelta: 15,
    travelCostMult: 1.3,
    flavor: 'ทหารเกณฑ์ตั้งด่านเข้มงวด ขบวนม้าศึกแล่นผ่านไม่ขาดสาย',
  },
  chaos: {
    hazardDelta: 28,
    travelCostMult: 1.5,
    flavor: 'บ้านเมืองไร้ขื่อแป ทุกก้าวที่ออกจากกำแพงเมืองล้วนเดิมพันด้วยชีวิต',
  },
};
