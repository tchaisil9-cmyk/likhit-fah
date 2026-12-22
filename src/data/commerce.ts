import type {
  BusinessDef,
  BusinessType,
  GoodsDef,
  GoodsId,
  PropertyDef,
  PropertyType,
  RegionId,
} from '../types/game';

export const BUSINESS_DEFS: Record<BusinessType, BusinessDef> = {
  inn: {
    type: 'inn',
    name: 'โรงเตี๊ยมและหอสุรา',
    hanzi: '客棧',
    description:
      'ศูนย์รวมข่าวสารแห่งยุทธภพ รายรับมั่นคงสม่ำเสมอ แต่ต้องคอยรับมือจอมยุทธ์เมาสุราและพวกกินแล้วหนี',
    baseCost: 25000,
    baseProfit: 6500,
    maxLevel: 5,
    riskFactor: 0.18,
  },
  apothecary: {
    type: 'apothecary',
    name: 'หอโอสถสมุนไพร',
    hanzi: '藥鋪',
    description:
      'ยิ่งแผ่นดินเกิดโรคระบาดหรือศึกสงคราม หอโอสถยิ่งขายดีเป็นเทน้ำเทท่า ได้ทั้งเงินและกุศล',
    baseCost: 35000,
    baseProfit: 8500,
    maxLevel: 5,
    riskFactor: 0.14,
  },
  caravan: {
    type: 'caravan',
    name: 'กองคาราวานค้าข้ามเมือง',
    hanzi: '商隊',
    description:
      'ขนส่งผ้าไหม ใบชา และเหล็กกล้าระหว่างแคว้น กำไรงามที่สุดทว่าเสี่ยงถูกโจรป่าดักปล้น',
    baseCost: 65000,
    baseProfit: 17500,
    maxLevel: 5,
    riskFactor: 0.35,
  },
  kiln: {
    type: 'kiln',
    name: 'เตาเครื่องเคลือบและหัตถกรรม',
    hanzi: '窯廠',
    description:
      'ผลิตเครื่องเคลือบส่งขายราชสำนักและท่าเรือฝูเจี้ยน สร้างกำไรก้อนโตในยุคทองรุ่งเรือง',
    baseCost: 50000,
    baseProfit: 13000,
    maxLevel: 5,
    riskFactor: 0.22,
  },
  pawnshop: {
    type: 'pawnshop',
    name: 'โรงรับจำนำและหอเงินตรา',
    hanzi: '當鋪',
    description:
      'รับจำนำหยก เครื่องประดับ และที่ดิน เงินต่อเงินยิ่งร่ำรวยเร็วในยามข้าวยากหมากแพง แต่ระวังผู้จัดการยักยอก',
    baseCost: 80000,
    baseProfit: 22000,
    maxLevel: 5,
    riskFactor: 0.28,
  },
};

export const BUSINESS_LIST: BusinessDef[] = Object.values(BUSINESS_DEFS);

export const PROPERTY_DEFS: Record<PropertyType, PropertyDef> = {
  farmland: {
    type: 'farmland',
    name: 'ที่ดินนาข้าวชานเมือง',
    hanzi: '良田',
    description: 'ไร่นาอุดมสมบูรณ์ เก็บค่าเช่าเป็นข้าวเปลือกและอีแปะทุกปี ยากที่จะสูญค่า',
    baseValue: 20000,
    yearlyYield: 2200,
    prestigeBonus: 2,
    mindBonus: 1,
  },
  courtyard: {
    type: 'courtyard',
    name: 'เรือนสี่ประสาน',
    hanzi: '四合院',
    description: 'บ้านตระกูลอันอบอุ่น มีลานดอกท้อกลางบ้าน เหมาะสำหรับอยู่กันพร้อมหน้าทั้งวงศ์',
    baseValue: 45000,
    yearlyYield: 1800,
    prestigeBonus: 6,
    mindBonus: 4,
  },
  warehouse: {
    type: 'warehouse',
    name: 'คลังสินค้าและท่าเทียบเรือ',
    hanzi: '倉庫',
    description: 'เก็บกักตุนสินค้าและปล่อยเช่าแก่กองคาราวาน ทำเงินได้งอกงามทุกฤดูกาล',
    baseValue: 60000,
    yearlyYield: 7500,
    prestigeBonus: 5,
    mindBonus: 0,
  },
  villa: {
    type: 'villa',
    name: 'สวนตากอากาศริมทะเลสาบ',
    hanzi: '別院',
    description: 'ศาลาไม้ริมน้ำล้อมรอบด้วยต้นหลิว ช่วยบำรุงจิตใจและเป็นที่พักรับรองขุนนางชั้นสูง',
    baseValue: 120000,
    yearlyYield: 6000,
    prestigeBonus: 12,
    mindBonus: 8,
  },
  mansion: {
    type: 'mansion',
    name: 'จวนอัครมหาเสนาบดี',
    hanzi: '華府',
    description: 'คฤหาสน์หลังใหญ่เสาแดงหลังคาทอง สัญลักษณ์แห่งอำนาจและเกียรติยศของตระกูลชั้นนำ',
    baseValue: 250000,
    yearlyYield: 12000,
    prestigeBonus: 24,
    mindBonus: 10,
  },
};

export const PROPERTY_LIST: PropertyDef[] = Object.values(PROPERTY_DEFS);

export const GOODS_DEFS: Record<GoodsId, GoodsDef> = {
  silk: {
    id: 'silk',
    name: 'ผ้าไหมเจียงหนาน',
    hanzi: '絲綢',
    basePrice: 3200,
    description: 'ผ้าไหมเนื้อนุ่มเงางามเป็นที่หมายปองของขุนนางเมืองหลวงและพ่อค้าต่างแดน',
    volatility: 0.35,
  },
  tea: {
    id: 'tea',
    name: 'ใบชาหลงจิ่งชั้นเลิศ',
    hanzi: '名茶',
    basePrice: 900,
    description: 'ชาเขียวกลิ่นหอมละมุน ดื่มแล้วตาสว่าง เป็นของกำนัลประจำวงบัณฑิตและแม่ทัพ',
    volatility: 0.28,
  },
  herbs: {
    id: 'herbs',
    name: 'สมุนไพรป่าลึก',
    hanzi: '靈藥',
    basePrice: 1500,
    description: 'โสมและรากไม้หายากจากยูนนานและหุบเขายุทธภพ ขายได้ราคาสูงยามเกิดโรคระบาด',
    volatility: 0.42,
  },
  salt: {
    id: 'salt',
    name: 'เกลือสมุทรต้มบริสุทธิ์',
    hanzi: '官鹽',
    basePrice: 400,
    description: 'สินค้าจำเป็นในชีวิตประจำวันและผูกขาดโดยทางการ กำไรงามหากขนขึ้นดินแดนตอนใน',
    volatility: 0.25,
  },
  porcelain: {
    id: 'porcelain',
    name: 'เครื่องเคลือบลายคราม',
    hanzi: '瓷器',
    basePrice: 2200,
    description: 'ถ้วยชามและแจกันเคลือบเงาดุจหยก ล้ำค่ายิ่งนักเมื่อส่งเข้าเมืองหลวงหรือด่านเหนือ',
    volatility: 0.32,
  },
  ironware: {
    id: 'ironware',
    name: 'เหล็กกล้าและศาสตราวุธ',
    hanzi: '精鐵',
    basePrice: 1200,
    description: 'แร่เหล็กเนื้อดีจากแดนเหนือ ราคาพุ่งทะยานราวทองคำยามสงครามและกลียุค',
    volatility: 0.45,
  },
};

export const GOODS_LIST: GoodsDef[] = Object.values(GOODS_DEFS);

export interface MarketRumorTemplate {
  id: string;
  goodsId: GoodsId;
  preferredRegion?: RegionId;
  multiplier: number;
  headline: string;
}

export const MARKET_RUMOR_TEMPLATES: MarketRumorTemplate[] = [
  {
    id: 'rumor_silk_boom',
    goodsId: 'silk',
    preferredRegion: 'capital',
    multiplier: 1.55,
    headline: 'ราชสำนักจัดงานเฉลิมพระชนมพรรษา กว้านซื้อผ้าไหมทั่วตลาดเมืองหลวง',
  },
  {
    id: 'rumor_silk_glut',
    goodsId: 'silk',
    preferredRegion: 'jiangnan',
    multiplier: 0.68,
    headline: 'ปีนี้ไหมเจียงหนานผลผลิตล้นโกดัง พ่อค้ายอมลดราคาระบายของ',
  },
  {
    id: 'rumor_tea_shortage',
    goodsId: 'tea',
    preferredRegion: 'northern_frontier',
    multiplier: 1.48,
    headline: 'กองทัพด่านเหนือต้องการใบชาแลกม้าศึก ราคาพุ่งสูงเท่าตัว',
  },
  {
    id: 'rumor_tea_harvest',
    goodsId: 'tea',
    preferredRegion: 'jiangnan',
    multiplier: 0.72,
    headline: 'ฤดูเก็บใบชาวสันต์ได้ผลเกินคาด ราคาชาตกต่ำทั่วเจียงหนาน',
  },
  {
    id: 'rumor_herbs_plague',
    goodsId: 'herbs',
    multiplier: 1.7,
    headline: 'ข่าวโรคระบาดแพร่สะพัด หอโอสถแย่งกันกว้านซื้อสมุนไพรอย่างบ้าคลั่ง',
  },
  {
    id: 'rumor_herbs_yunnan',
    goodsId: 'herbs',
    preferredRegion: 'yunnan_exile',
    multiplier: 0.62,
    headline: 'ชาวเขาในป่ายูนนานพบแหล่งโสมเก่า นำออกขายราคาถูกเหลือเชื่อ',
  },
  {
    id: 'rumor_salt_ban',
    goodsId: 'salt',
    preferredRegion: 'yunnan_exile',
    multiplier: 1.6,
    headline: 'ขบวนเกลือหลวงถูกโจรป่าปล้นกลางทาง เกลือขาดตลาดอย่างหนัก',
  },
  {
    id: 'rumor_salt_tide',
    goodsId: 'salt',
    preferredRegion: 'fujian_coast',
    multiplier: 0.65,
    headline: 'แดดดีน้ำทะเลนิ่ง ชายฝั่งฝูเจี้ยนต้มเกลือได้มากมายเกินคาด',
  },
  {
    id: 'rumor_porcelain_tribute',
    goodsId: 'porcelain',
    preferredRegion: 'capital',
    multiplier: 1.5,
    headline: 'อัครเสนาบดีสั่งซื้อเครื่องเคลือบลายครามชุดใหญ่ไปรับรองทูตต่างแดน',
  },
  {
    id: 'rumor_iron_war',
    goodsId: 'ironware',
    preferredRegion: 'northern_frontier',
    multiplier: 1.68,
    headline: 'ศัตรูแดนนอกรวมพลใกล้ด่าน ช่างตีเหล็กกว้านซื้อเหล็กกล้าไม่เกี่ยงราคา',
  },
  {
    id: 'rumor_iron_jianghu',
    goodsId: 'ironware',
    preferredRegion: 'jianghu_valley',
    multiplier: 1.45,
    headline: 'งานชุมนุมยุทธภพใกล้เปิดฉาก เหล็กหลอมศาสตราวุธขายดีเป็นพิเศษ',
  },
  {
    id: 'rumor_kiln_accident',
    goodsId: 'porcelain',
    preferredRegion: 'fujian_coast',
    multiplier: 1.42,
    headline: 'เตาหลวงใหญ่พังทลาย เครื่องเคลือบสมบูรณ์ในตลาดเหลือเพียงน้อยนิด',
  },
];

export interface ManagerArchetype {
  id: string;
  title: string;
  honestyMin: number;
  honestyMax: number;
  description: string;
}

export const MANAGER_ARCHETYPES: ManagerArchetype[] = [
  {
    id: 'old_steward',
    title: 'พ่อบ้านเฒ่าซื่อสัตย์',
    honestyMin: 78,
    honestyMax: 96,
    description: 'รับใช้ตระกูลมานานหลายสิบปี บัญชีสะอาดทุกอีแปะ',
  },
  {
    id: 'young_abacus',
    title: 'เสมียนหนุ่มหัวไว',
    honestyMin: 55,
    honestyMax: 80,
    description: 'ดีดลูกคิดคล่องแคล่ว หากไม่คอยตรวจบัญชีก็อาจมีเผลอหยิบฉวยบ้าง',
  },
  {
    id: 'smooth_broker',
    title: 'นายหน้าปากหวาน',
    honestyMin: 35,
    honestyMax: 68,
    description: 'ทำกำไรเก่งเกินใคร แต่เบื้องหลังมักซ่อนตัวเลขขาดทุนปลอมไว้เสมอ',
  },
  {
    id: 'disgraced_clerk',
    title: 'อดีตเสมียนกรมคลัง',
    honestyMin: 25,
    honestyMax: 58,
    description: 'รู้จักช่องโหว่ภาษีและการค้าทุกซอกทุกมุม ดาบสองคมที่ต้องจับตามองใกล้ชิด',
  },
];
