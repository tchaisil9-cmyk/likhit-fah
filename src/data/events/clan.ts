import type { EventDefinition } from '../../types/game';

/**
 * เหตุการณ์วงศ์ตระกูล เรือนใน อนุภรรยา การวางยา/ใส่ร้าย เลี้ยงบุตร และศึกพินัยกรรม (22 เหตุการณ์)
 */
export const CLAN_EVENTS: EventDefinition[] = [
  {
    id: 'cl_arranged_marriage_offer',
    category: 'clan',
    title: 'แม่สื่อหอบเทียบแดงสู่ประตูบ้าน',
    hanzi: '提親',
    narrative:
      'แม่สื่อยิ้มแย้มเดินเข้ามาพร้อมห่อผ้าแดงและเทียบวันเดือนปีเกิด "คุณหนูคุณชายตระกูลใหญ่ฝั่งตะวันออกหมายปองเจ้า หากเกี่ยวดองกันได้ตระกูลทั้งสองคงเจริญรุ่งเรืองยิ่งนัก!"',
    weight: 16,
    oncePerLife: true,
    requirements: { minAge: 18, maxAge: 34 },
    choices: [
      {
        id: 'accept_noble_match',
        label: 'ตอบรับการสมรสเพื่อเกียรติยศและเส้นสายตระกูล',
        hint: 'ใช้ 5,000 อีแปะ · เกียรติ +10 · บารมีตระกูล +5 · ได้คู่ครอง',
        costSilver: 5000,
        resultText:
          'ขบวนเกี้ยวแดงประดับโคมมงคลแห่แหนทั่วถนน! แม้เริ่มต้นด้วยผลประโยชน์ของสองบ้าน ทว่าความเคารพกันก็อาจผลิบานเป็นความรักในวันหน้า',
        effect: {
          stats: { reputation: 10, filial: 8, mind: 6 },
          clanPrestige: 5,
          spawnNpc: {
            relation: 'spouse',
            roleTitle: 'คู่ครองตามประเพณี',
            affinity: 55,
            memoryFlag: 'arranged_marriage_honor',
          },
        },
      },
      {
        id: 'meet_in_person_first',
        label: 'ขอพบหน้าสนทนากันก่อนตัดสินใจผูกชะตา',
        hint: 'ทดสอบบารมี · สร้างรักแท้ได้',
        resultText: 'ทั้งสองได้พบกันหลังม่านไม้ไผ่ในศาลาชมดอกเหมย',
        effect: {},
        statCheck: {
          stat: 'charisma',
          difficulty: 44,
          successText:
            'เพียงสบตาและสนทนาไม่กี่ประโยคต่างก็รู้สึกถูกใจกันอย่างยิ่ง! งานแต่งงานครั้งนี้เปี่ยมด้วยความสุขแท้จริง!',
          successEffect: {
            stats: { mind: 12, charisma: 4, reputation: 8 },
            clanPrestige: 4,
            spawnNpc: {
              relation: 'spouse',
              roleTitle: 'คู่ครองคู่ใจ',
              affinity: 78,
              memoryFlag: 'fell_in_love_before_wedding',
            },
          },
          failText:
            'นิสัยใจคอต่างกันราวฟ้ากับเหว เจ้าจึงขอถอนหมั้นอย่างสุภาพแม้ญาติผู้ใหญ่จะบ่นเล็กน้อย',
          failEffect: {
            stats: { mind: 2, filial: -3 },
          },
        },
      },
      {
        id: 'refuse_keep_freedom',
        label: 'ปฏิเสธเพราะยังไม่พร้อมผูกมัดในตอนนี้',
        hint: 'กตัญญู -4 · จิตใจ +4',
        resultText:
          'แม่สื่อพยักหน้าอย่างเสียดายก่อนเก็บเทียบแดงกลับไป ญาติผู้ใหญ่บ่นพึมพำแต่ก็ไม่อาจบังคับใจเจ้าได้',
        effect: {
          stats: { filial: -4, mind: 4 },
        },
      },
    ],
  },
  {
    id: 'cl_wife_concubine_jealousy',
    category: 'clan',
    title: 'พายุหึงหวงระหว่างภรรยาเอกกับอนุภรรยา!',
    hanzi: '爭風',
    narrative:
      'เสียงถ้วยชาแตกกระจายดังมาจากเรือนหลัง! ภรรยาเอกยืนตัวสั่นด้วยความโกรธขณะที่อนุภรรยาแสร้งร้องไห้เช็ดน้ำตา "ท่านพี่! นางหาว่าข้าขโมยปิ่นหยกของท่านแม่!"',
    dangerWarning: 'ความขัดแย้งในเรือนในพุ่งสูง! หากจัดการพลาดอาจเกิดการวางยาหรือใส่ร้าย!',
    weight: 18,
    requirements: { hasSpouse: true, hasConcubine: true },
    choices: [
      {
        id: 'favor_primary_spouse',
        label: 'เข้าข้างภรรยาเอกเพื่อรักษากฎระเบียบในบ้าน',
        hint: 'กตัญญู +4 · ภรรยาเอกพอใจ · อนุภรรยาแค้น!',
        resultText:
          'ภรรยาเอกเชิดหน้าพอใจและกอดแขนเจ้า ทว่าอนุภรรยากลับก้มหน้าซ่อนแววตาอาฆาตไว้ใต้แพขนตา...',
        effect: {
          stats: { filial: 4, mind: -2 },
          npcAffinityDelta: { relation: 'spouse', amount: 14 },
          npcJealousyDelta: 18,
          addNpcMemory: { relation: 'concubine', flag: 'humiliated' },
        },
      },
      {
        id: 'favor_concubine',
        label: 'ปลอบโยนอนุภรรยาเพราะสงสารที่นางไร้ญาติขาดมิตร',
        hint: 'อนุภรรยาซาบซึ้ง · ภรรยาเอกโกรธจัด!',
        resultText:
          'อนุภรรยาซบไหล่เจ้าสะอื้นเบาๆ ขณะที่ภรรยาเอกเดินกระแทกส้นเท้ากลับเรือนใหญ่อย่างเย็นชา!',
        effect: {
          stats: { mind: -4, karma: -2 },
          npcAffinityDelta: { relation: 'concubine', amount: 16 },
          npcJealousyDelta: 24,
          addNpcMemory: { relation: 'spouse', flag: 'betrayed' },
        },
      },
      {
        id: 'mediate_fairly',
        label: 'สอบสวนข้อเท็จจริงและสั่งสงบศึกอย่างเที่ยงธรรม',
        hint: 'ทดสอบปัญญา · ลดความหึงหวงทั้งบ้าน',
        resultText: 'เจ้าสั่งสาวใช้ทั้งสองฝ่ายให้แยกกันเล่าเหตุการณ์อย่างละเอียด',
        effect: {},
        statCheck: {
          stat: 'intellect',
          difficulty: 52,
          successText:
            'เจ้าจับได้ว่าสาวใช้จอมยุแยงเป็นต้นเหตุของเรื่องทั้งหมด! ทั้งภรรยาเอกและอนุภรรยาต่างยอมรับในความเที่ยงธรรมของเจ้า!',
          successEffect: {
            stats: { intellect: 4, mind: 6, reputation: 4 },
            npcJealousyDelta: -18,
            npcAffinityDelta: { relation: 'spouse', amount: 8 },
          },
          failText:
            'ไม่ว่าพูดอย่างไรทั้งสองฝ่ายก็ยังค้างคาใจ บรรยากาศบนโต๊ะอาหารเย็นตึงเครียดไปอีกหลายเดือน',
          failEffect: {
            npcJealousyDelta: 10,
            stats: { mind: -6 },
          },
        },
      },
    ],
  },
  {
    id: 'cl_inner_court_poison_tea',
    category: 'clan',
    title: 'ถ้วยยาต้มต้องสงสัยในเรือนหลัง!',
    hanzi: '下毒',
    narrative:
      'กลิ่นเหม็นเขียวจางๆ ลอยออกมาจากชามยาบำรุงที่ถูกส่งเข้ามาจากเรือนข้าง นางกำนัลประจำตัวตัวสั่นเทากระซิบ "นายท่าน... เมื่อครู่ข้าเห็นเงาคนแอบเทผงขาวลงในหม้อต้มเจ้าค่ะ!"',
    dangerWarning: 'มีคนลอบวางยาในวงศ์ตระกูล! ต้องรีบสืบหาความจริงก่อนตกเป็นเหยื่อ!',
    weight: 16,
    requirements: { hasSpouse: true, hasConcubine: true },
    choices: [
      {
        id: 'catch_culprit_quietly',
        label: 'แกล้งล้มป่วยเพื่อล่อคนวางยาเผยตัวจริง',
        hint: 'ทดสอบปัญญา · จับตัวการได้คาหนังคาเขา',
        resultText: 'เจ้าส่งเสียงโอดครวญแสร้งสลบลงบนเตียงแล้วแอบหรี่ตามองผ่านม่าน',
        effect: {},
        statCheck: {
          stat: 'intellect',
          difficulty: 54,
          successText:
            'เงาร่างหนึ่งแอบเข้ามาตรวจลมหายใจและหยิบซองพิษกลับไป เจ้าจับข้อมืออีกฝ่ายไว้ทันควัน! จัดการปัญหาเรือนในได้อย่างเด็ดขาด!',
          successEffect: {
            stats: { mind: 8, reputation: 4, intellect: 4 },
            npcJealousyDelta: -28,
            setFlags: { caught_household_poisoner: true },
          },
          failText:
            'คนร้ายไหวตัวทันรีบหนีออกไปในเงามืด เหลือเพียงความหวาดระแวงที่กัดกินจิตใจคนทั้งเรือน',
          failEffect: {
            stats: { mind: -10 },
            npcJealousyDelta: 12,
          },
        },
      },
      {
        id: 'summon_doctor_check',
        label: 'ตามหมอจีนมาตรวจสอบและล้างครัวใหม่ทั้งหมด',
        hint: 'ใช้ 5,000 อีแปะ · ปลอดภัยแน่นอน · ถอนพิษได้',
        costSilver: 5000,
        resultText:
          'หมอเฒ่ายืนยันว่ามีผงพิษเย็นผสมอยู่จริง! เจ้าปลดบ่าวรับใช้ต้องสงสัยและจัดเวรยามครัวใหม่จนปลอดภัย',
        effect: {
          stats: { mind: 6, health: 4 },
          cureCondition: 'palace_cold_poison',
          npcJealousyDelta: -15,
        },
      },
      {
        id: 'drink_not_believe',
        label: 'หัวเราะหาว่าสาวใช้คิดมากแล้วดื่มลงไป',
        hint: 'เสี่ยงติดพิษเย็นวังหลังรุนแรง!',
        resultText:
          'ไม่กี่อึดใจมือเท้าเจ้าก็เย็นเฉียบดั่งน้ำแข็งและกระอักเลือด! นั่นไม่ใช่เรื่องคิดมากเลย!',
        effect: {
          stats: { health: -18, mind: -10 },
          addCondition: 'palace_cold_poison',
        },
      },
    ],
  },
  {
    id: 'cl_concubine_framing_jade',
    category: 'clan',
    title: 'คดีปิ่นหยกประจำตระกูลหายสาบสูญ',
    hanzi: '構陷',
    narrative:
      'ปิ่นหยกขาวที่ท่านย่าทิ้งไว้หายไปจากหีบไม้! วันรุ่งขึ้นบ่าวรับใช้กลับพบมันซ่อนอยู่ใต้หมอนในเรือนรอง อนุภรรยาคุกเข่าร่ำไห้สาบานว่าตนถูกใส่ร้าย!',
    weight: 16,
    requirements: { hasSpouse: true, hasConcubine: true },
    choices: [
      {
        id: 'believe_evidence_punish',
        label: 'เชื่อตามหลักฐานและสั่งกักบริเวณเรือนรอง',
        hint: 'ภรรยาเอกพอใจ · อนุภรรยาแค้นฝังใจ!',
        resultText:
          'อนุภรรยาก้มหน้าเช็ดน้ำตาเงียบๆ ไม่โต้เถียงอีกต่อไป ทว่าความเย็นชาที่เกิดขึ้นกลับทำให้บรรยากาศในบ้านหนาวเหน็บ',
        effect: {
          npcAffinityDelta: { relation: 'concubine', amount: -25 },
          npcJealousyDelta: 20,
          addNpcMemory: { relation: 'concubine', flag: 'framed_in_house' },
          stats: { mind: -4 },
        },
      },
      {
        id: 'investigate_real_thief',
        label: 'สอบสวนละเอียดไม่ยอมตัดสินจากหลักฐานผิวเผิน',
        hint: 'ทดสอบปัญญา · คืนความเป็นธรรมให้เรือนใน',
        resultText: 'เจ้าตรวจดูรอยฝุ่นบนตัวปิ่นและซักถามบ่าวที่เดินผ่านเรือนนั้นทุกคน',
        effect: {},
        statCheck: {
          stat: 'intellect',
          difficulty: 50,
          successText:
            'พบว่าบ่าวขี้โกงถูกติดสินบนให้เอามาใส่ร้าย! การตัดสินอันเฉียบคมของเจ้าทำให้ทั้งภรรยาเอกและอนุภรรยายำเกรงไม่กล้าก่อเรื่องอีก!',
          successEffect: {
            stats: { intellect: 5, reputation: 6, karma: 8 },
            npcJealousyDelta: -22,
          },
          failText:
            'ไม่มีใครยอมปริปากรับสารภาพ จึงได้แต่ยึดปิ่นคืนและตักเตือนทุกเรือนให้สงบเสงี่ยม',
          failEffect: {
            stats: { mind: -5 },
            npcJealousyDelta: 6,
          },
        },
      },
      {
        id: 'replace_quietly_peace',
        label: 'ซื้อปิ่นใหม่แทนและสั่งห้ามทุกคนพูดถึงอีก',
        hint: 'ใช้ 6,000 อีแปะ · ลดความขัดแย้ง',
        costSilver: 6000,
        resultText:
          'เงินทองช่วยดับไฟริษยาได้ชั่วคราว แต่เจ้าก็รู้ดีว่าความเงียบนี้เปราะบางยิ่งนัก',
        effect: {
          npcJealousyDelta: -10,
          stats: { mind: 2 },
        },
      },
    ],
  },
  {
    id: 'cl_child_education_choice',
    category: 'clan',
    title: 'เส้นทางอนาคตของบุตรสุดที่รัก',
    hanzi: '教子',
    narrative:
      'บุตรของเจ้าโตพอที่จะเลือกอาจารย์ประจำตัวแล้ว นั่งคุกเข่าตรงหน้าพร้อมแววตาใสซื่อรอฟังคำชี้แนะจากผู้เป็นพ่อแม่ว่าจะให้มุ่งไปในทิศทางใด',
    speakerRelation: 'child',
    speakerTitle: 'บุตรของเจ้า',
    weight: 16,
    requirements: { hasChild: true },
    choices: [
      {
        id: 'hire_imperial_tutor',
        label: 'จ้างบัณฑิตหลวงมาสอนคัมภีร์เตรียมสอบเคอจวี่',
        hint: 'ใช้ 6,000 อีแปะ · กตัญญู +4 · บารมีตระกูล +3',
        costSilver: 6000,
        resultText:
          'เสียงท่องตำราดังก้องทุกเช้า บุตรของเจ้าเริ่มเขียนเรียงความได้อย่างงดงามสมเป็นความหวังของวงศ์ตระกูล!',
        effect: {
          clanPrestige: 3,
          npcAffinityDelta: { relation: 'child', amount: 12 },
          addNpcMemory: { relation: 'child', flag: 'funded_elite_tutor' },
          stats: { filial: 4, reputation: 4 },
        },
      },
      {
        id: 'train_martial_discipline',
        label: 'สอนเพลงกระบี่และลมปราณด้วยตนเองยามเช้า',
        hint: 'พลานามัย +3 · วรยุทธ์ +4 · บุตรใกล้ชิดมาก',
        resultText:
          'เหงื่อท่วมกายเคียงข้างกันกลางลานบ้านสร้างสายใยอันแน่นแฟ้นยิ่งกว่าถ้อยคำใดๆ บุตรของเจ้าเติบโตอย่างแข็งแกร่งกล้าหาญ!',
        effect: {
          stats: { health: 3, martial: 4, mind: 6 },
          npcAffinityDelta: { relation: 'child', amount: 18 },
          addNpcMemory: { relation: 'child', flag: 'trained_together' },
        },
      },
      {
        id: 'teach_trade_ledger',
        label: 'พาลูกเข้าออกโกดังสอนคิดบัญชีและการต่อรอง',
        hint: 'เงิน +3,000 อีแปะ · ปัญญา +3 · บุตรไหวพริบดี',
        resultText:
          '"โลกนี้จะรอดได้ต้องรู้จักคุณค่าของเงินทุกอีแปะ!" บุตรเจ้าเรียนรู้การค้าขายอย่างรวดเร็วจนช่วยแบ่งเบาภาระได้มาก',
        effect: {
          silver: 3000,
          stats: { intellect: 3, mind: 4 },
          npcAffinityDelta: { relation: 'child', amount: 12 },
        },
      },
    ],
  },
  {
    id: 'cl_will_inheritance_quarrel',
    category: 'clan',
    title: 'พายุพินัยกรรมและการแย่งชิงมรดก!',
    hanzi: '爭產',
    narrative:
      'ข่าวเรื่องเจ้าเริ่มร่างพินัยกรรมแพร่ไปถึงเรือนหลัง! ทายาทและญาติต่างเริ่มกระซิบกระซาบจับตาว่าใครจะได้สัดส่วนมรดกมากกว่ากัน บรรยากาศโต๊ะอาหารเย็นเต็มไปด้วยรอยยิ้มแฝงมีด!',
    dangerWarning: 'หากแบ่งมรดกไม่ยุติธรรม ทายาทที่ไม่พอใจอาจแตกคอกลายเป็นคู่ปรับข้ามรุ่น!',
    weight: 16,
    requirements: { hasChild: true, minAge: 42 },
    choices: [
      {
        id: 'promise_equal_split',
        label: 'ประกาศแบ่งมรดกอย่างเที่ยงธรรมตามความกตัญญูและผลงาน',
        hint: 'กตัญญู +8 · ธรรมะ +8 · ลดความแตกแยก',
        resultText:
          'คำประกาศอันชัดเจนและยุติธรรมทำให้เปลวไฟริษยาในเรือนหลังสงบลง ลูกหลานต่างก้มศีรษะยอมรับในดุลพินิจของเจ้า',
        effect: {
          stats: { filial: 8, karma: 8, mind: 6 },
          npcAffinityDelta: { relation: 'child', amount: 12 },
          clanPrestige: 4,
          setFlags: { clan_fair_will: true },
        },
      },
      {
        id: 'give_all_eldest_favorite',
        label: 'ยืนกรานมอบอำนาจและทรัพย์ส่วนใหญ่ให้ทายาทคนโปรดเพียงผู้เดียว',
        hint: 'บารมีตระกูล +3 · ทายาทอื่นอาจแปรพักตร์!',
        resultText:
          'ทายาทคนโปรดยิ้มรับอย่างสง่างาม ทว่าบุตรคนอื่นกลับก้มหน้ากำหมัดแน่น ความขุ่นเคืองนี้พร้อมจะปะทุเป็นศัตรูทันทีที่เจ้าสิ้นลม!',
        effect: {
          clanPrestige: 3,
          stats: { karma: -6, mind: -4 },
          addNpcMemory: { relation: 'child', flag: 'disinherited' },
          setFlags: { vendetta_heir_bitter_will: true },
        },
      },
      {
        id: 'withhold_will_test_filial',
        label: 'เก็บพินัยกรรมไว้เป็นความลับเพื่อทดสอบความกตัญญู',
        hint: 'ปัญญา +4 · จิตใจ -3 · ลูกหลานระแวงกัน',
        resultText:
          'ทุกคนต่างพยายามเอาอกเอาใจเจ้าเป็นพิเศษ ทว่าไม่มีใครรู้เลยว่าความอ่อนโยนเหล่านั้นมาจากใจจริงหรือเพราะเงินทอง',
        effect: {
          stats: { intellect: 4, mind: -3 },
        },
      },
    ],
  },
  {
    id: 'cl_rebellious_child_tavern',
    category: 'clan',
    title: 'บุตรหลานมั่วสุมในบ่อนยามดึก',
    hanzi: '逆子',
    narrative:
      'พ่อบ้านหน้าตาตื่นวิ่งมารายงาน "นายท่าน! คุณชายคุณหนูแอบหนีออกจากจวนไปเล่นพนันจนเป็นหนี้บ่อนเกือบห้าพันอีแปะแล้วขอรับ!"',
    speakerRelation: 'child',
    speakerTitle: 'บุตรของเจ้า',
    weight: 14,
    requirements: { hasChild: true, minAge: 38 },
    choices: [
      {
        id: 'pay_debt_and_discipline',
        label: 'ไปใช้หนี้ให้แล้วสั่งคุกเข่าสำนึกผิดหน้าห้องบรรพชน',
        hint: 'ใช้ 5,000 อีแปะ · เกียรติ +6 · บุตรกลับมาตั้งตัว',
        costSilver: 5000,
        resultText:
          'ไม้เรียวและสายตาผิดหวังของเจ้าทำให้บุตรร่ำไห้สาบานจะเลิกข้องเกี่ยวกับโรงบ่อนไปชั่วชีวิต!',
        effect: {
          stats: { reputation: 6, filial: 5, mind: -2 },
          npcAffinityDelta: { relation: 'child', amount: -4 },
          addNpcMemory: { relation: 'child', flag: 'saved_from_debt_disciplined' },
        },
      },
      {
        id: 'teach_hard_lesson',
        label: 'ปล่อยให้ทำงานชดใช้หนี้ด้วยตัวเองหนึ่งเดือน',
        hint: 'ปัญญา +5 · บารมี +3 · บุตรเติบโตขึ้น',
        resultText:
          'ความเหน็ดเหนื่อยจากงานหนักสอนบุตรของเจ้าได้ดีกว่าคำบ่นพันประโยค กลับมาบ้านอีกทีก็เป็นผู้ใหญ่ขึ้นอย่างผิดหูผิดตา!',
        effect: {
          stats: { intellect: 5, charisma: 3, mind: 4 },
          npcAffinityDelta: { relation: 'child', amount: 6 },
        },
      },
      {
        id: 'cover_quietly_spoil',
        label: 'แอบจ่ายหนี้ให้เงียบๆ โดยไม่ดุด่าแม้แต่คำเดียว',
        hint: 'ใช้ 5,500 อีแปะ · บุตรรักแต่เสียคน!',
        costSilver: 5500,
        resultText:
          'บุตรยิ้มดีใจขอบคุณเจ้า ทว่าในใจกลับคิดว่าไม่ว่าก่อเรื่องใหญ่แค่ไหนก็มีพ่อแม่คอยเช็ดล้างให้เสมอ...',
        effect: {
          stats: { mind: -4, reputation: -4 },
          npcAffinityDelta: { relation: 'child', amount: 14 },
          clanPrestige: -2,
        },
      },
    ],
  },
  {
    id: 'cl_parent_birthday_banquet',
    category: 'clan',
    title: 'งานแซยิดบิดามารดา',
    hanzi: '壽宴',
    narrative:
      'ครบรอบวันเกิดสำคัญของบิดามารดา ญาติมิตรทั่วทั้งตำบลรอคอยดูว่าเจ้าจะจัดงานใหญ่สมความกตัญญูและฐานะของตระกูลเพียงใด',
    weight: 14,
    requirements: { minAge: 20, maxAge: 52 },
    choices: [
      {
        id: 'grand_banquet',
        label: 'จัดงานเลี้ยงใหญ่พร้อมคณะงิ้วและของขวัญล้ำค่า',
        hint: 'ใช้ 7,500 อีแปะ · กตัญญู +16 · บารมีตระกูล +5',
        costSilver: 7500,
        resultText:
          'เสียงกลองงิ้วและเสียงหัวเราะดังก้องทั่วจวน บิดามารดายิ้มกว้างจนน้ำตาคลอ ชื่อเสียงความกตัญญูของเจ้าหอมฟุ้งไปทั่วเมือง!',
        effect: {
          stats: { filial: 16, reputation: 12, mind: 8 },
          clanPrestige: 5,
          npcAffinityDelta: { relation: 'father', amount: 18 },
        },
      },
      {
        id: 'cook_noodles_home',
        label: 'ทำบะหมี่อายุยืนด้วยมือตนเองและนั่งล้อมวงอบอุ่น',
        hint: 'กตัญญู +12 · จิตใจ +10 · ประหยัดเงิน',
        resultText:
          'แม้ไม่มีดนตรีหรูหรา แต่รอยยิ้มอบอุ่นและกลิ่นน้ำซุปหอมกรุ่นก็ทำให้ค่ำคืนนี้มีค่ายิ่งกว่าทองคำทั้งหีบ',
        effect: {
          stats: { filial: 12, mind: 10, karma: 6 },
          npcAffinityDelta: { relation: 'mother', amount: 16 },
        },
      },
      {
        id: 'send_gift_only',
        label: 'ส่งเงินขวัญถุงไปแทนเพราะติดราชกิจหรือการค้า',
        hint: 'ใช้ 3,000 อีแปะ · กตัญญู +4 · จิตใจ -2',
        costSilver: 3000,
        resultText:
          'บิดามารดารับของขวัญด้วยรอยยิ้มบางๆ ทว่าแววตาเหงาหงอยก็อดทำให้เจ้าสะท้อนใจไม่ได้',
        effect: {
          stats: { filial: 4, mind: -2 },
        },
      },
    ],
  },
  {
    id: 'cl_spouse_anniversary_moon',
    category: 'clan',
    title: 'ชมจันทร์เพ็ญเคียงคู่ครอง',
    hanzi: '花好',
    narrative:
      'แสงจันทร์สีเงินทาบลงบนสระบัว คู่ครองของเจ้าถือจอกสุราดอกท้อมานั่งเคียงข้าง ถอนหายใจเบาๆ "ผ่านร้อนผ่านหนาวมาด้วยกันนานปีแล้ว ยังจำวันแรกที่พบกันได้หรือไม่?"',
    speakerRelation: 'spouse',
    speakerTitle: 'คู่ครอง',
    weight: 14,
    requirements: { hasSpouse: true },
    choices: [
      {
        id: 'gift_silk_and_vow',
        label: 'มอบผ้าไหมชั้นดีและเอ่ยคำสาบานรักมั่นชั่วนิรันดร์',
        hint: 'ใช้ 4,000 อีแปะ · จิตใจ +14 · ลดความหึงหวง',
        costSilver: 4000,
        resultText:
          'คู่ครองซบไหล่เจ้าด้วยรอยยิ้มอ่อนโยน ความเหน็ดเหนื่อยจากราชสำนักและยุทธภพสลายไปสิ้นในคืนนั้น',
        effect: {
          stats: { mind: 14, charisma: 4, filial: 4 },
          npcAffinityDelta: { relation: 'spouse', amount: 22 },
          npcJealousyDelta: -18,
          addNpcMemory: { relation: 'spouse', flag: 'gifted_treasure' },
        },
      },
      {
        id: 'discuss_family_future',
        label: 'พูดคุยวางแผนอนาคตลูกหลานและฐานะตระกูลร่วมกัน',
        hint: 'ปัญญา +4 · จิตใจ +8 · บารมีตระกูล +3',
        resultText:
          'คู่ครองให้คำแนะนำอันเฉียบคมหลายข้อที่เจ้ามองข้ามไป การมีคู่คิดที่ดีช่วยให้ตระกูลมั่นคงยิ่งกว่ากำแพงเหล็ก!',
        effect: {
          stats: { intellect: 4, mind: 8 },
          clanPrestige: 3,
          npcAffinityDelta: { relation: 'spouse', amount: 14 },
        },
      },
      {
        id: 'leave_for_work',
        label: 'ขอตัวกลับห้องหนังสือเพราะยังเคลียร์งานไม่เสร็จ',
        hint: 'ปัญญา +2 · คู่ครองน้อยใจ',
        resultText:
          'คู่ครองพยักหน้าเงียบๆ เก็บจอกสุรากลับเข้าเรือนเพียงลำพัง ใต้แสงจันทร์ที่พลันหนาวเหน็บขึ้นถนัดตา',
        effect: {
          stats: { intellect: 2, mind: -4 },
          npcAffinityDelta: { relation: 'spouse', amount: -8 },
          npcJealousyDelta: 8,
        },
      },
    ],
  },
  {
    id: 'cl_clan_ancestral_hall_repair',
    category: 'clan',
    title: 'หอบรรพชนทรุดโทรมตามกาลเวลา',
    hanzi: '祠堂',
    narrative:
      'ฝนฤดูมรสุมซัดหลังคาหอบรรพชนจนรั่วหยดลงหน้าป้ายชื่อปู่ย่าตายาย ผู้เฒ่าในตระกูลรวมตัวกันมาขอให้เจ้าเป็นหัวเรี่ยวหัวแรงบูรณะ',
    weight: 14,
    requirements: { minAge: 24 },
    choices: [
      {
        id: 'fund_full_renovation',
        label: 'ออกเงินทั้งหมดซ่อมหอบรรพชนให้สง่างามดั่งใหม่',
        hint: 'ใช้ 10,000 อีแปะ · บารมีตระกูล +9 · กตัญญู +16',
        costSilver: 10000,
        resultText:
          'หลังคากระเบื้องสีครามและเสาไม้แดงส่องประกายสง่างาม! แซ่ของเจ้าถูกกล่าวขวัญด้วยความเคารพไปทั้งหัวเมือง!',
        effect: {
          clanPrestige: 9,
          stats: { filial: 16, reputation: 14, karma: 10 },
        },
      },
      {
        id: 'mobilize_clan_labor',
        label: 'ชวนญาติพี่น้องลงแรงช่วยกันซ่อมแซมประหยัดค่าใช้จ่าย',
        hint: 'ใช้ 3,000 อีแปะ · กตัญญู +10 · ความสามัคคีเพิ่ม',
        costSilver: 3000,
        resultText:
          'เสียงหัวเราะและหยาดเหงื่อของญาติพี่น้องเชื่อมใจคนทั้งตระกูลให้แน่นแฟ้นยิ่งขึ้นกว่าเดิม!',
        effect: {
          clanPrestige: 5,
          stats: { filial: 10, charisma: 4, mind: 6 },
        },
      },
      {
        id: 'refuse_save_silver',
        label: 'ปฏิเสธอ้างว่าเป็นภาระของคนทั้งตระกูลไม่ใช่เจ้าคนเดียว',
        hint: 'กตัญญู -10 · บารมีตระกูล -4',
        resultText:
          'ผู้เฒ่าในตระกูลส่ายหน้าอย่างผิดหวังและซุบซิบว่าเจ้าลืมรากเหง้าตนเองเสียแล้ว',
        effect: {
          clanPrestige: -4,
          stats: { filial: -10, reputation: -6 },
        },
      },
    ],
  },
  {
    id: 'cl_sibling_business_loan',
    category: 'clan',
    title: 'พี่น้องร่วมสายเลือดมายืมเงินก้อนโต',
    hanzi: '借銀',
    narrative:
      'พี่น้องของเจ้าเดินเข้ามาด้วยสีหน้าอับอาย ก้มหน้าขอยืมเงินไปพยุงกิจการที่กำลังจะล้มละลาย "ขอเพียงครั้งนี้ครั้งเดียว หากข้าฟื้นตัวได้จะคืนให้ครบทุกอีแปะ!"',
    speakerRelation: 'sibling',
    speakerTitle: 'พี่น้องร่วมสายเลือด',
    weight: 14,
    requirements: { minAge: 20, minSilver: 6000 },
    choices: [
      {
        id: 'lend_generously',
        label: 'ให้ยืมเงินเต็มจำนวนโดยไม่คิดดอกเบี้ย',
        hint: 'ใช้ 6,000 อีแปะ · กตัญญู +10 · ธรรมะ +10',
        costSilver: 6000,
        resultText:
          'อีกฝ่ายกุมมือเจ้าร่ำไห้ด้วยความซาบซึ้ง พี่น้องร่วมสายเลือดเป็นกำลังหนุนสำคัญที่สุดในวันที่ฟ้าถล่ม!',
        effect: {
          stats: { filial: 10, karma: 10, mind: 6 },
          npcAffinityDelta: { relation: 'sibling', amount: 24 },
          addNpcMemory: { relation: 'sibling', flag: 'saved_life' },
          setFlags: { clan_sibling_debt_owed: true },
        },
      },
      {
        id: 'help_with_strategy_only',
        label: 'ไม่ให้เงินสด แต่ไปช่วยดูบัญชีและแก้ธุรกิจให้',
        hint: 'ทดสอบปัญญา · ช่วยได้โดยไม่เสียเงิน',
        resultText: 'เจ้าเดินทางไปตรวจหน้าร้านและสมุดบัญชีของพี่น้องอย่างละเอียด',
        effect: {},
        statCheck: {
          stat: 'intellect',
          difficulty: 48,
          successText:
            'เจ้าชี้จุดรั่วไหลและปรับสินค้าใหม่จนร้านกลับมาทำกำไรได้อีกครั้ง! ทั้งเงินเจ้าก็ปลอดภัยและพี่น้องก็นับถือเจ้าหมดใจ!',
          successEffect: {
            stats: { intellect: 5, filial: 8, reputation: 4 },
            npcAffinityDelta: { relation: 'sibling', amount: 18 },
          },
          failText:
            'เจ้าหาวิธีแก้ไม่ทันการ พี่น้องจึงยังผิดหวังที่เจ้าไม่ยอมควักเงินช่วยเหลือ',
          failEffect: {
            npcAffinityDelta: { relation: 'sibling', amount: -8 },
            stats: { mind: -4 },
          },
        },
      },
      {
        id: 'refuse_loan_coldly',
        label: 'ปฏิเสธเด็ดขาด "เงินทองไม่เข้าใครออกใคร"',
        hint: 'ความสัมพันธ์พี่น้องพังทลาย!',
        resultText:
          'อีกฝ่ายเงยหน้ามองเจ้าด้วยสายตาเจ็บปวดแล้วเดินออกจากจวนไปโดยไม่หันกลับมาอีกเลย',
        effect: {
          npcAffinityDelta: { relation: 'sibling', amount: -26 },
          addNpcMemory: { relation: 'sibling', flag: 'betrayed' },
          stats: { filial: -8, mind: -4 },
        },
      },
    ],
  },
  {
    id: 'cl_child_marriage_alliance',
    category: 'clan',
    title: 'เลือกคู่ครองให้ทายาท',
    hanzi: '聯姻',
    narrative:
      'บุตรของเจ้าเติบโตสง่างามจนมีสองตระกูลส่งเทียบเชิญมาสู่ขอ ฝ่ายหนึ่งคือจวนขุนนางผู้มีอำนาจ อีกฝ่ายคือคนธรรมดาที่บุตรเจ้าแอบมอบหัวใจให้แล้ว',
    speakerRelation: 'child',
    speakerTitle: 'บุตรของเจ้า',
    weight: 14,
    requirements: { hasChild: true, minAge: 36 },
    choices: [
      {
        id: 'bless_love_match',
        label: 'เห็นแก่ความสุขของลูก อนุญาตให้แต่งกับคนที่รัก',
        hint: 'ธรรมะ +10 · บุตรรักและกตัญญูพุ่งสูง',
        resultText:
          'บุตรของเจ้าร้องไห้ดีใจคุกเข่าขอบคุณไม่หยุด บ้านเรือนที่เปี่ยมรักย่อมมั่นคงยิ่งกว่าเกี้ยวทองคำ!',
        effect: {
          stats: { karma: 10, mind: 10, filial: 6 },
          npcAffinityDelta: { relation: 'child', amount: 26 },
          addNpcMemory: { relation: 'child', flag: 'allowed_true_love' },
        },
      },
      {
        id: 'force_noble_alliance',
        label: 'บังคับให้แต่งกับจวนขุนนางเพื่ออนาคตวงศ์ตระกูล',
        hint: 'บารมีตระกูล +7 · เกียรติ +10 · บุตรขุ่นเคือง',
        resultText:
          'ตระกูลทั้งสองเกี่ยวดองกันอย่างโอ่อ่า ทว่าสายตาเศร้าสร้อยของบุตรในวันแต่งงานจะคอยหลอกหลอนเจ้าไปอีกนาน',
        effect: {
          clanPrestige: 7,
          stats: { reputation: 10, mind: -6 },
          npcAffinityDelta: { relation: 'child', amount: -20 },
          addNpcMemory: { relation: 'child', flag: 'forced_marriage' },
        },
      },
      {
        id: 'let_child_wait',
        label: 'ขอให้ชะลอออกไปอีกปีเพื่อพิจารณาอย่างรอบคอบ',
        hint: 'ปัญญา +3 · จิตใจ +2',
        resultText:
          'ทั้งสองตระกูลต่างยอมรอด้วยความเกรงใจ เปิดเวลาให้เจ้าและบุตรได้รู้จักอีกฝ่ายมากขึ้น',
        effect: {
          stats: { intellect: 3, mind: 2 },
        },
      },
    ],
  },
  {
    id: 'cl_in_laws_interference',
    category: 'clan',
    title: 'ญาติฝ่ายคู่ครองขอก้าวเข้ามาคุมกิจการ',
    hanzi: '外戚',
    narrative:
      'พี่เขยหรือญาติฝ่ายคู่ครองถือวิสาสะเดินเข้าจวนมาขอเบิกเงินกองกลางและแต่งตั้งคนของตนเองเป็นพ่อบ้านใหญ่ อ้างว่าทำเพื่อช่วยแบ่งเบาภาระ!',
    weight: 14,
    requirements: { hasSpouse: true },
    choices: [
      {
        id: 'stand_firm_ban_meddling',
        label: 'ตอกกลับนุ่มนวลแต่เด็ดขาดไม่ให้คนนอกแทรกแซง',
        hint: 'บารมี +6 · ปัญญา +4 · รักษาทรัพย์ตระกูล',
        resultText:
          'คำพูดมีหลักการและสายตาคมกริบทำให้ญาติฝ่ายคู่ครองต้องรีบถอยทัพกลับไปอย่างเก้อเขิน!',
        effect: {
          stats: { charisma: 6, intellect: 4, mind: 4 },
          npcAffinityDelta: { relation: 'spouse', amount: -4 },
        },
      },
      {
        id: 'give_small_post',
        label: 'มอบตำแหน่งเล็กๆ พอเป็นหน้าเป็นตาโดยไม่ให้แตะคลังเงิน',
        hint: 'ใช้ 3,000 อีแปะ · คู่ครองปลื้ม · สงบทั้งสองบ้าน',
        costSilver: 3000,
        resultText:
          'ความฉลาดทางการทูตของเจ้าช่วยรักษาทั้งเงินทองและหน้าตาความสัมพันธ์ระหว่างสองตระกูลไว้ได้อย่างลงตัว!',
        effect: {
          stats: { intellect: 5, charisma: 4 },
          npcAffinityDelta: { relation: 'spouse', amount: 12 },
        },
      },
      {
        id: 'allow_takeover',
        label: 'ยอมปล่อยให้เข้ามาจัดการเพราะไม่อยากทะเลาะ',
        hint: 'เสียเงิน 12% · บารมีตระกูล -3',
        resultText:
          'เพียงไม่กี่เดือนเงินในคลังก็ร่อยหรอลงอย่างน่าใจหาย บ่าวเก่าในบ้านต่างส่ายหน้าอย่างเอือมระอา',
        effect: {
          silverPercent: -0.12,
          clanPrestige: -3,
          stats: { mind: -6 },
        },
      },
    ],
  },
  {
    id: 'cl_clan_feast_gossip',
    category: 'clan',
    title: 'เสียงซุบซิบนินทากลางงานเลี้ยงญาติ',
    hanzi: '閒言',
    narrative:
      'ลุงรองผู้ขี้อิจฉาแกล้งหัวเราะเสียงดังกลางงานเลี้ยงตระกูล "ได้ข่าวว่าช่วงนี้เจ้าไม่ค่อยแวะไปไหว้ศาลเจ้า แถมยังมีคนเห็นยุ่งกับเรื่องแปลกๆ ข้างนอกเสียด้วย!"',
    weight: 13,
    requirements: { minAge: 22 },
    choices: [
      {
        id: 'silence_with_gift',
        label: 'ยกจอกคารวะพร้อมมอบของขวัญล้ำค่าตอกกลับอย่างสุภาพ',
        hint: 'ใช้ 3,500 อีแปะ · บารมี +7 · เกียรติ +8',
        costSilver: 3500,
        resultText:
          'ความสง่างามและใจกว้างทำให้ลุงรองหน้าแดงก่ำจนพูดไม่ออก ญาติทั้งโต๊ะพากันชื่นชมเจ้าไม่ขาดปาก!',
        effect: {
          stats: { charisma: 7, reputation: 8, mind: 5 },
          clanPrestige: 3,
        },
      },
      {
        id: 'sharp_verbal_counter',
        label: 'ยิ้มเย็นแล้วเอ่ยแฉความล้มเหลวของอีกฝ่ายกลับไปเบาๆ',
        hint: 'ทดสอบปัญญา · สะใจแต่เสี่ยงสร้างศัตรูในบ้าน',
        resultText: 'เจ้าวางตะเกียบลงอย่างแช่มช้าก่อนเอ่ยประโยคเดียวกลางความเงียบ',
        effect: {},
        statCheck: {
          stat: 'intellect',
          difficulty: 48,
          successText:
            'ทั้งโต๊ะหัวเราะครืน ลุงรองถึงกับสำลักเหล้ารีบขอตัวกลับบ้านไปก่อนใคร!',
          successEffect: {
            stats: { intellect: 4, mind: 8, charisma: 3 },
          },
          failText:
            'ญาติผู้ใหญ่ติงว่าเจ้าไม่มีสัมมาคารวะกับผู้อาวุโส เสียบรรยากาศงานเลี้ยงไปทั้งหมด',
          failEffect: {
            stats: { filial: -6, reputation: -4 },
          },
        },
      },
      {
        id: 'smile_ignore',
        label: 'ยิ้มรับไม่โต้เถียงแล้วดื่มชาสงบๆ',
        hint: 'ธรรมะ +6 · จิตใจ +4',
        resultText:
          'ทองแท้ไม่กลัวไฟ คำนินทาไร้มูลย่อมสลายไปเองเมื่อเวลาผ่านไป',
        effect: {
          stats: { karma: 6, mind: 4 },
        },
      },
    ],
  },
  {
    id: 'cl_grandchild_first_lesson',
    category: 'clan',
    title: 'รอยยิ้มบริสุทธิ์ของหลานตัวน้อย',
    hanzi: '含飴',
    narrative:
      'เมื่อยามแก่เฒ่ามาเยือน หลานตัวน้อยคลานมานั่งบนตักเจ้า ลูบเส้นผมสีดอกเลาแล้วเอ่ยเสียงใส "ท่านปู่ท่านย่า... เล่าเรื่องยุทธภพและราชสำนักสมัยก่อนให้ฟังหน่อยนะเจ้าคะ!"',
    weight: 16,
    requirements: { minAge: 50 },
    choices: [
      {
        id: 'tell_righteous_legacy',
        label: 'เล่าเรื่องคุณธรรม บุญคุณ และความภาคภูมิใจของวงศ์ตระกูล',
        hint: 'จิตใจ +14 · ธรรมะ +10 · บารมีตระกูล +5',
        resultText:
          'แววตาใสซื่อเป็นประกายระยับ เจ้าสัมผัสได้ว่าจิตวิญญาณของตระกูลจะยังคงยืนหยัดสืบต่อไปอีกหลายชั่วคน!',
        effect: {
          stats: { mind: 14, karma: 10, filial: 8 },
          clanPrestige: 5,
          setFlags: { clan_grandchild_virtue: true },
        },
      },
      {
        id: 'pass_secret_wisdom',
        label: 'แอบสอนเคล็ดการเอาตัวรอดและจดจำมิตรศัตรูของบ้านเรา',
        hint: 'ปัญญา +4 · จิตใจ +8 · บุญคุณ/หนี้แค้นสืบต่อ',
        resultText:
          'หลานตัวน้อยพยักหน้าอย่างจริงจังเกินวัย เจ้าอมยิ้มด้วยความอุ่นใจว่าไม่ว่าโลกหน้าจะเปลี่ยนไปอย่างไร เด็กคนนี้จะไม่เป็นเหยื่อใครง่ายๆ',
        effect: {
          stats: { intellect: 4, mind: 8 },
          clanPrestige: 3,
          setFlags: { clan_grandchild_wisdom: true },
        },
      },
      {
        id: 'give_sweets_play',
        label: 'ป้อนขนมและหัวเราะเล่นกันใต้ต้นท้ออย่างเรียบง่าย',
        hint: 'พลานามัย +6 · จิตใจ +16',
        resultText:
          'ความสุขเรียบง่ายในบั้นปลายชีวิตคือรางวัลที่ยิ่งใหญ่ที่สุดเหนือยศฐาบรรดาศักดิ์ทั้งปวง',
        effect: {
          stats: { health: 6, mind: 16 },
        },
      },
    ],
  },
  {
    id: 'cl_orphan_relative_adoption',
    category: 'clan',
    title: 'ญาติผู้น้อยกำพร้ามาขอพึ่งพิง',
    hanzi: '收養',
    narrative:
      'ฝนตกหนัก เด็กชายหญิงกำพร้าจากสาขาย่อยของตระกูลยืนกอดห่อผ้าเปียกปอนอยู่หน้าประตู ผู้เฒ่าเล่าว่าพ่อแม่ของเขาเพิ่งเสียชีวิตจากไข้ระบาด',
    weight: 12,
    requirements: { minAge: 24 },
    choices: [
      {
        id: 'adopt_into_house',
        label: 'รับเข้าบ้านเลี้ยงดูเสมือนลูกหลานแท้ๆ',
        hint: 'ใช้ 5,000 อีแปะ · ธรรมะ +18 · บุญคุณตระกูล +6',
        costSilver: 5000,
        resultText:
          'เด็กน้อยคุกเข่าคำนับทั้งน้ำตา ญาติมิตรทั้งตระกูลต่างชื่นชมหัวใจอันกว้างใหญ่ของเจ้าอย่างแท้จริง!',
        effect: {
          stats: { karma: 18, reputation: 12, filial: 10 },
          clanPrestige: 6,
          setFlags: { clan_adopted_kin: true },
        },
      },
      {
        id: 'pay_boarding_school',
        label: 'ส่งเงินให้เรียนในสำนักศึกษาและมีที่พักดีๆ',
        hint: 'ใช้ 3,000 อีแปะ · ธรรมะ +10 · เกียรติ +6',
        costSilver: 3000,
        resultText:
          'เจ้าช่วยมอบโอกาสให้เขาลืมตาอ้าปากได้โดยไม่สร้างความตึงเครียดให้เรือนใน',
        effect: {
          stats: { karma: 10, reputation: 6 },
        },
      },
      {
        id: 'turn_away',
        label: 'ปฏิเสธเพราะภาระในบ้านมากพออยู่แล้ว',
        hint: 'อธรรม -10 · กตัญญู -6',
        resultText:
          'เงาร่างเล็กๆ เดินหายเข้าไปในม่านฝน ทิ้งความหนาวเหน็บไว้บนพื้นหินหน้าประตู',
        effect: {
          stats: { karma: -10, filial: -6, mind: -5 },
        },
      },
    ],
  },
  {
    id: 'cl_concubine_secret_letter',
    category: 'clan',
    title: 'จดหมายลับซ่อนในลิ้นชักเรือนรอง!',
    hanzi: '密信',
    narrative:
      'สาวใช้คนสนิทแอบนำจดหมายที่ตกอยู่ใต้โต๊ะเครื่องแป้งเรือนรองมาให้ ลายมือในนั้นเขียนติดต่อกับขุนนางคู่แข่งหรือคนนอกบ้านอย่างน่าสงสัย!',
    dangerWarning: 'ภัยเงียบภายในจวน! อาจนำไปสู่การรั่วไหลความลับหรือการทรยศ!',
    weight: 14,
    requirements: { hasConcubine: true },
    choices: [
      {
        id: 'confront_and_banish',
        label: 'เรียกมาซักถามต่อหน้าและส่งกลับบ้านเดิมทันที',
        hint: 'ลดภัยในบ้าน · ความสัมพันธ์พังทลาย',
        resultText:
          'เจ้าเผชิญหน้าอย่างเย็นเยียบและปิดประตูเรือนรองลงตลอดกาล ตัดไฟตั้งแต่ต้นลมก่อนความลับใหญ่จะรั่วไหล',
        effect: {
          npcAffinityDelta: { relation: 'concubine', amount: -35 },
          npcJealousyDelta: -20,
          stats: { mind: 4, intellect: 4 },
        },
      },
      {
        id: 'use_as_double_agent',
        label: 'เก็บไว้เงียบๆ แล้วส่งข่าวลวงผ่านนางกลับไปหลอกศัตรู',
        hint: 'ทดสอบปัญญา · พลิกวิกฤตเป็นชัยชนะ',
        resultText: 'เจ้าแสร้งทำเป็นไม่รู้เรื่องแล้วแอบวางเอกสารปลอมไว้บนโต๊ะทำงาน',
        effect: {},
        statCheck: {
          stat: 'intellect',
          difficulty: 56,
          successText:
            'ศัตรูหลงกลข่าวลวงจนก้าวพลาดครั้งใหญ่! เจ้ากวาดทั้งเงินและชื่อเสียงกลับมาได้อย่างเหนือชั้น!',
          successEffect: {
            silver: 14000,
            merit: 18,
            stats: { intellect: 6, reputation: 10 },
          },
          failText:
            'นางจับได้ว่าเจ้ารู้ทันแล้วจึงรีบหลบหนีไปพร้อมทรัพย์สินบางส่วน',
          failEffect: {
            silverPercent: -0.08,
            stats: { mind: -8 },
          },
        },
      },
      {
        id: 'listen_her_story',
        label: 'ถามเหตุผลแท้จริงอย่างใจเย็นก่อนลงโทษ',
        hint: 'ธรรมะ +8 · อาจพบว่านางถูกข่มขู่',
        resultText:
          'นางทรุดตัวร้องไห้สารภาพว่าญาติทางบ้านถูกศัตรูจับเป็นตัวประกัน! เจ้าจึงส่งคนไปช่วยเคลียร์เรื่องให้จนนางซาบซึ้งภักดีไปตลอดกาล!',
        effect: {
          stats: { karma: 8, mind: 6 },
          npcAffinityDelta: { relation: 'concubine', amount: 26 },
          npcJealousyDelta: -14,
          addNpcMemory: { relation: 'concubine', flag: 'saved_life' },
        },
      },
    ],
  },
  {
    id: 'cl_plague_household_lockdown',
    category: 'clan',
    title: 'ไข้ระบาดบุกจวนกลางฤดูร้อน',
    hanzi: '疫癘',
    narrative:
      'บ่าวรับใช้สามคนล้มป่วยมีไข้สูงพร้อมผื่นแดง! ชาวบ้านละแวกนั้นพากันปิดประตูหนีด้วยความหวาดกลัว หมอแนะนำให้รีบจัดการกักบริเวณและหายาต้มด่วน!',
    dangerWarning: 'โรคระบาดแพร่กระจายในบ้าน! รีบแก้ไขก่อนทุกคนในตระกูลติดเชื้อ!',
    weight: 13,
    requirements: { minAge: 20, eraMoods: ['famine', 'chaos', 'declining'] },
    choices: [
      {
        id: 'hire_best_healers',
        label: 'ทุ่มเงินจ้างหมอหลวงและต้มสมุนไพรล้างอากาศทั้งจวน',
        hint: 'ใช้ 9,000 อีแปะ · หายโรคระบาด · ธรรมะ +14',
        costSilver: 9000,
        resultText:
          'กลิ่นสมุนไพรต้มฟุ้งกระจายไปทั่วทุกห้อง บ่าวและครอบครัวรอดพ้นมัจจุราชมาได้ทั้งหมด ชื่อเสียงความเมตตาของเจ้าเลื่องลือยิ่งขึ้น!',
        effect: {
          cureCondition: 'plague',
          stats: { karma: 14, reputation: 12, health: 6 },
          peopleSupport: 8,
        },
      },
      {
        id: 'quarantine_strictly',
        label: 'แยกผู้ป่วยออกเรือนท้ายสวนอย่างเคร่งครัด',
        hint: 'ปัญญา +5 · ลดโอกาสลุกลาม',
        resultText:
          'ความเด็ดขาดและสุขอนามัยช่วยหยุดยั้งโรคระบาดไม่ให้ลามเข้าเรือนใหญ่ได้ทันเวลา',
        effect: {
          stats: { intellect: 5, health: 2, mind: -3 },
        },
      },
      {
        id: 'ignore_fate',
        label: 'ปล่อยให้ดวงชะตาตัดสินโดยไม่ยอมเสียเงิน',
        hint: 'เสี่ยงติดโรคระบาดรุนแรง!',
        resultText:
          'ไม่กี่วันต่อมาเจ้าก็เริ่มปวดศีรษะและไอหนัก ไข้ระบาดลุกลามเข้าสู่เรือนใหญ่จนได้!',
        effect: {
          addCondition: 'plague',
          stats: { health: -16, mind: -10 },
        },
      },
    ],
  },
  {
    id: 'cl_family_portrait_painter',
    category: 'clan',
    title: 'จิตรกรหลวงรับวาดภาพบรรพชน',
    hanzi: '家像',
    narrative:
      'ช่างเขียนภาพชื่อดังแวะผ่านเมือง เสนอวาดภาพเหมือนประจำตระกูลด้วยหมึกซวนและสีแร่ธรรมชาติให้แขวนไว้ในห้องโถงสืบไปอีกร้อยปี',
    weight: 11,
    requirements: { minAge: 28, minSilver: 6000 },
    choices: [
      {
        id: 'commission_grand_scroll',
        label: 'ว่าจ้างวาดม้วนภาพใหญ่รวมทั้งครอบครัว',
        hint: 'ใช้ 7,000 อีแปะ · บารมีตระกูล +7 · จิตใจ +10',
        costSilver: 7000,
        resultText:
          'เมื่อคลี่ม้วนภาพออกทุกคนต่างตะลึงในความมีชีวิตชีวาและสง่างาม มันกลายเป็นมรดกทางใจของตระกูลสืบไป!',
        effect: {
          clanPrestige: 7,
          stats: { mind: 10, reputation: 8, filial: 6 },
        },
      },
      {
        id: 'paint_parents_only',
        label: 'ขอให้วาดภาพบิดามารดาคู่กันก่อนเพื่อแสดงความกตัญญู',
        hint: 'ใช้ 4,500 อีแปะ · กตัญญู +14 · ธรรมะ +6',
        costSilver: 4500,
        resultText:
          'บิดามารดามองภาพเหมือนด้วยรอยยิ้มเปี่ยมสุข ซาบซึ้งที่เจ้าให้เกียรติท่านเหนือตัวเองเสมอ',
        effect: {
          stats: { filial: 14, karma: 6, mind: 6 },
        },
      },
      {
        id: 'decline_vanity',
        label: 'ปฏิเสธเพราะคุณงามความดีสำคัญกว่าภาพวาด',
        hint: 'จิตใจ +4 · ธรรมะ +4',
        resultText:
          'ชื่อเสียงในใจผู้คนย่อมคงทนยิ่งกว่าสีหมึกบนกระดาษซวน',
        effect: {
          stats: { mind: 4, karma: 4 },
        },
      },
    ],
  },
  {
    id: 'cl_child_rival_tension',
    category: 'clan',
    title: 'พี่น้องร่วมอุทรแตกคอแย่งตำแหน่งทายาท!',
    hanzi: '骨肉',
    narrative:
      'ลานบ้านยามค่ำตึงเครียดจนแทบขาดผึง บุตรสองคนยืนจ้องหน้ากันด้วยแววตาเย็นชาเพราะข่าวลือว่าเจ้ากำลังจะยกฐานะผู้นำตระกูลให้คนใดคนหนึ่ง',
    speakerRelation: 'child',
    speakerTitle: 'บุตรของเจ้า',
    weight: 14,
    requirements: { hasChild: true, minAge: 40 },
    choices: [
      {
        id: 'reconcile_ancestral_oath',
        label: 'พาทั้งคู่ไปจุดธูปสาบานสามัคคีหน้าป้ายบรรพชน',
        hint: 'กตัญญู +8 · บารมีตระกูล +5 · ดับไฟอิจฉา',
        resultText:
          'ท่ามกลางควันธูป ทั้งสองก้มหน้ารับคำสั่งสอนและยอมประสานมือกัน "สายเลือดเดียวกันไม่อาจตัดขาดได้!"',
        effect: {
          stats: { filial: 8, mind: 8, karma: 6 },
          clanPrestige: 5,
          npcAffinityDelta: { relation: 'child', amount: 14 },
        },
      },
      {
        id: 'divide_roles_clearly',
        label: 'แบ่งหน้าที่ชัดแจ้ง คนหนึ่งคุมชื่อเสียง อีกคนคุมคลังเงิน',
        hint: 'ปัญญา +6 · ลดความขัดแย้งอย่างยั่งยืน',
        resultText:
          'เมื่อแต่ละคนมีเวทีให้แสดงฝีมือของตัวเอง ความระแวงจึงแปรเปลี่ยนเป็นความร่วมมืออันแข็งแกร่ง!',
        effect: {
          stats: { intellect: 6, mind: 6 },
          clanPrestige: 4,
        },
      },
      {
        id: 'let_them_compete',
        label: 'ปล่อยให้แข่งกันเอง ผู้แกร่งที่สุดจึงคู่ควรเป็นผู้นำ',
        hint: 'บารมี +3 · เสี่ยงสร้างศัตรูในตระกูลข้ามรุ่น!',
        resultText:
          'แววตาของทั้งคู่ลุกโชนด้วยความทะเยอทะยาน และความไร้ปรานีที่อาจหันกลับมาทำร้ายกันเองในอนาคต...',
        effect: {
          stats: { charisma: 3, karma: -6, mind: -4 },
          setFlags: { vendetta_heir_competition: true },
        },
      },
    ],
  },
  {
    id: 'cl_tomb_sweeping_qingming',
    category: 'clan',
    title: 'เช็งเม้งกลางสายฝนพรำ',
    hanzi: '清明',
    narrative:
      'ควันธูปลอยคลอสายฝนปรอยเหนือเนินสุสานบรรพชน เจ้าก้มกราบป้ายศิลาด้วยหัวใจที่นิ่งสงบ ทบทวนทั้งบุญคุณและบาปกรรมที่ตระกูลเคยฝากไว้บนแผ่นดินนี้',
    weight: 14,
    requirements: { minAge: 20 },
    choices: [
      {
        id: 'solemn_vow_filial',
        label: 'กราบสาบานจะรักษาเกียรติยศและไม่ทอดทิ้งคนในบ้าน',
        hint: 'กตัญญู +12 · จิตใจ +8 · บารมีตระกูล +3',
        resultText:
          'สายลมอุ่นพัดผ่านควันธูปร้าวกับคำอวยพรจากบรรพบุรุษ ความหนักอึ้งในอกเจ้าคลายลงอย่างประหลาด',
        effect: {
          stats: { filial: 12, mind: 8, karma: 6 },
          clanPrestige: 3,
        },
      },
      {
        id: 'burn_gold_paper_generous',
        label: 'บริจาคข้าวสารแก่ผู้ยากไร้ริมทางเพื่ออุทิศบุญ',
        hint: 'ใช้ 3,000 อีแปะ · ธรรมะ +14 · เกียรติ +8',
        costSilver: 3000,
        resultText:
          'ชาวบ้านต่างอวยพรให้ดวงวิญญาณบรรพชนและลูกหลานเจ้าอยู่เย็นเป็นสุขตราบนานเท่านาน',
        effect: {
          stats: { karma: 14, reputation: 8, filial: 8 },
          peopleSupport: 6,
        },
      },
      {
        id: 'quick_ritual_rush',
        label: 'ปักธูปอย่างเร่งรีบแล้วกลับไปจัดการงานต่อ',
        hint: 'จิตใจ +1 · กตัญญู -3',
        resultText:
          'เสียงฝนกระทบกระเบื้องสุสานคล้ายเสียงถอนหายใจอันเงียบงันตามหลังฝีเท้าเจ้าไป',
        effect: {
          stats: { mind: 1, filial: -3 },
        },
      },
    ],
  },
  {
    id: 'cl_concubine_asks_status',
    category: 'clan',
    title: 'อนุภรรยาเอ่ยขอยกฐานะเทียบเท่า',
    hanzi: '位份',
    narrative:
      'อนุภรรยาที่อยู่เคียงข้างมานานคุกเข่าตรงหน้าพร้อมน้ำตาคลอ "ข้ารับใช้ท่านมาหลายปีไม่เคยบกพร่อง... ไม่เคยหวังแทนที่ภรรยาเอก เพียงอยากได้เกียรติยศคุ้มหัวลูกบ้างเท่านั้น"',
    speakerRelation: 'concubine',
    speakerTitle: 'อนุภรรยา',
    weight: 14,
    requirements: { hasConcubine: true },
    choices: [
      {
        id: 'grant_silver_respect',
        label: 'มอบสินทรัพย์ส่วนตัวและรับรองอนาคตให้บุตรนางอย่างดี',
        hint: 'ใช้ 6,000 อีแปะ · บรรเทาความหึงหวงทั้งสองฝ่าย',
        costSilver: 6000,
        resultText:
          'นางเช็ดน้ำตาก้มกราบด้วยความตื้นตัน ภรรยาเอกเองก็ยอมรับได้เพราะตำแหน่งหลักของตนไม่สั่นคลอน!',
        effect: {
          stats: { karma: 8, intellect: 4, mind: 6 },
          npcAffinityDelta: { relation: 'concubine', amount: 22 },
          npcJealousyDelta: -16,
        },
      },
      {
        id: 'elevate_her_publicly',
        label: 'ออกหน้ายกฐานะนางให้สูงขึ้นกลางวงญาติ',
        hint: 'อนุภรรยาปลื้ม · ภรรยาเอกแค้นหนัก!',
        resultText:
          'ความกล้าหาญของเจ้าทำให้นางซาบซึ้งใจสุดขีด แต่ไฟหึงหวงในเรือนใหญ่ก็ปะทุขึ้นจนแทบควบคุมไม่ได้!',
        effect: {
          npcAffinityDelta: { relation: 'concubine', amount: 28 },
          npcJealousyDelta: 26,
          stats: { mind: -4 },
          addNpcMemory: { relation: 'spouse', flag: 'humiliated' },
        },
      },
      {
        id: 'remind_strict_order',
        label: 'เตือนให้นางรู้จักที่ต่ำที่สูงตามธรรมเนียมโบราณ',
        hint: 'กตัญญู +3 · อนุภรรยาใจสลาย',
        resultText:
          'น้ำตาเม็ดสุดท้ายหยดลงพื้นกระเบื้อง นับแต่นี้นางยังคงอยู่ใต้หลังคาเดียวกันแต่หัวใจได้ตายด้านไปเสียแล้ว',
        effect: {
          stats: { filial: 3, mind: -4 },
          npcAffinityDelta: { relation: 'concubine', amount: -22 },
          addNpcMemory: { relation: 'concubine', flag: 'humiliated' },
        },
      },
    ],
  },
];
