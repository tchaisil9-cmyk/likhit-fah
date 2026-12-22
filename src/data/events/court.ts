import type { EventDefinition } from '../../types/game';

/**
 * เหตุการณ์ราชสำนัก ขุนนาง วังหลัง และการปลอมตัวเป็นชาย (22 เหตุการณ์)
 */
export const COURT_EVENTS: EventDefinition[] = [
  {
    id: 'ct_imperial_exam_scroll',
    category: 'court',
    title: 'กระดิ่งทองเปิดสนามสอบเคอจวี่',
    hanzi: '科舉',
    narrative:
      'ประตูสนามสอบหลวงเปิดออกท่ามกลางเสียงฆ้องกึกก้อง เหล่าบัณฑิตนับพันเบียดเสียดเข้าสู่ห้องสอบไม้แคบๆ กลิ่นหมึกจีนลอยคละคลุ้ง ชะตาชีวิตที่จะพลิกจากสามัญชนสู่ขุนนางอยู่ในปลายพู่กันของเจ้าแล้ว',
    weight: 16,
    requirements: { minAge: 18, maxAge: 55 },
    choices: [
      {
        id: 'enter_exam',
        label: 'ก้าวเข้าสู่ห้องสอบด้วยตนเอง',
        hint: 'เริ่มมินิเกมสอบเคอจวี่',
        resultText: 'เจ้าฝนหมึกจนดำขลับ สูดหายใจลึก และเตรียมตอบคำถามจากราชสำนัก!',
        effect: {
          triggerMinigame: {
            kind: 'exam',
            examTier: 'provincial',
            contextTitle: 'สนามสอบเคอจวี่ระดับมณฑล',
          },
        },
      },
      {
        id: 'bribe_examiner',
        label: 'แอบยัดเงินซื้อแนวข้อสอบจากเสมียน',
        hint: 'ใช้ 8,000 อีแปะ · อธรรม -12 · เสี่ยงถูกสอบสวน',
        costSilver: 8000,
        resultText:
          'เสมียนแอบยื่นกระดาษโน้ตเล็กๆ ใส่แขนเสื้อเจ้า แม้มันช่วยให้เจ้าเข้าใจโครงข้อสอบชัดเจนขึ้น แต่หากเรื่องแดงขึ้นมาโทษถึงขั้นตัดสิทธิ์และเนรเทศ!',
        effect: {
          stats: { intellect: 4, karma: -12 },
          corruption: 18,
          investigationRisk: 14,
          setFlags: { bribed_exam_once: true },
        },
      },
      {
        id: 'study_one_more_year',
        label: 'ถอนตัวกลับไปขัดเกลาปัญญาอีกปี',
        hint: 'ปัญญา +8 · จิตใจ +2',
        resultText:
          'เจ้าไม่เร่งร้อนแย่งชิงปีนี้ เดินออกจากประตูสนามสอบอย่างสงบเพื่อซุ่มอ่านคัมภีร์ให้ลึกซึ้งกว่าเดิม',
        effect: {
          stats: { intellect: 8, mind: 2 },
        },
      },
    ],
  },
  {
    id: 'ct_morning_memorial_storm',
    category: 'court',
    title: 'พายุฎีกาในท้องพระโรงยามเช้า',
    hanzi: '早朝',
    narrative:
      'เหล่าขุนนางยืนเรียงรายใต้เสามังกรทอง ฎีกาเรื่องการเก็บภาษีเกลือเพิ่มท่ามกลางปีแล้งถูกชูขึ้นหน้าพระพักตร์ เสียงกระซิบเครียดตึงไปทั่วท้องพระโรง สายพระเนตรของโอรสสวรรค์กวาดลงมามองเจ้า',
    weight: 16,
    requirements: { hasOffice: true },
    choices: [
      {
        id: 'oppose_tax_boldly',
        label: 'ถวายฎีกาค้านภาษีอย่างตรงไปตรงมา',
        hint: 'ทดสอบปัญญา · ธรรมะ +10 · เสี่ยงขัดพระทัย',
        resultText: 'เจ้าก้าวออกจากแถว ชูป้ายงาช้างขึ้นเหนือศีรษะแล้วทูลเสียงกังวาน',
        effect: {},
        statCheck: {
          stat: 'intellect',
          difficulty: 52,
          successText:
            'ถ้อยคำเปี่ยมเหตุผลและตัวเลขชัดเจนของเจ้าทำให้ทั้งท้องพระโรงเงียบกริบ จักรพรรดิพยักหน้าช้าๆ ตรัสชมว่าเจ้าเป็นเสาหลักผู้ห่วงใยราษฎร!',
          successEffect: {
            stats: { reputation: 12, karma: 10, intellect: 3 },
            merit: 18,
            emperorFavor: 12,
            peopleSupport: 8,
            dynastyStability: 4,
          },
          failText:
            'พระพักตร์โอรสสวรรค์ขุ่นมัว ขุนนางฝ่ายตรงข้ามรีบซ้ำเติมว่าเจ้าบังอาจขัดพระราชโองการ เจ้าถูกตำหนิกลางท้องพระโรงอย่างหนัก',
          failEffect: {
            stats: { mind: -8, reputation: 4, karma: 8 },
            emperorFavor: -14,
            investigationRisk: 10,
          },
        },
      },
      {
        id: 'support_court_treasury',
        label: 'หนุนเก็บภาษีเพื่อเติมคลังหลวง',
        hint: 'ความโปรดปราน +8 · อธรรม -10 · ใจราษฎร -8',
        resultText:
          'เจ้ากล่าวสรรเสริญความมั่นคงของราชสำนัก จักรพรรดิทรงพอพระทัยมาก ทว่าเสียงสาปแช่งจากชาวนาเริ่มกระซิบตามหลังชื่อของเจ้า',
        effect: {
          stats: { karma: -10, reputation: -6 },
          emperorFavor: 8,
          merit: 10,
          peopleSupport: -8,
          corruption: 6,
        },
      },
      {
        id: 'propose_compromise',
        label: 'เสนอเก็บภาษีฟุ่มเฟือยแทนภาษีเกลือ',
        hint: 'ปัญญา +4 · เกียรติ +8 · ผลงาน +14',
        resultText:
          'ข้อเสนอสายกลางนี้ลดแรงกระแทกทั้งฝ่ายราชสำนักและราษฎร เหล่าขุนนางสายปฏิรูปพากันพยักหน้ามองเจ้าด้วยความชื่นชม',
        effect: {
          stats: { intellect: 4, reputation: 8, karma: 6 },
          merit: 14,
          emperorFavor: 6,
          dynastyStability: 3,
        },
      },
    ],
  },
  {
    id: 'ct_silk_box_bribe',
    category: 'court',
    title: 'กล่องผ้าไหมยามวิกาล',
    hanzi: '賄賂',
    narrative:
      'ยามดึก พ่อบ้านกระซิบว่ามีผู้ส่งกล่องไม้แกะสลักใบใหญ่มาวางไว้หลังประตูเรือน ข้างในซ่อนแท่งเงินขาววับวาวและใบชาชั้นยอด พร้อมกระดาษแผ่นเล็กเขียนเพียงคำว่า "ขอท่านโปรดเมตตาคดีเหมืองเหล็ก"',
    weight: 15,
    requirements: { hasOffice: true },
    choices: [
      {
        id: 'accept_bribe',
        label: 'ปิดปากเงียบและรับสินบนไว้',
        hint: 'เงิน +18,000 อีแปะ · ทุจริต +18 · เสี่ยงถูกสอบสวน',
        resultText:
          'น้ำหนักของแท่งเงินในมือเย็นเฉียบ เจ้าล็อกมันลงหีบใต้พื้นห้อง แม้ฐานะร่ำรวยขึ้นในพริบตา แต่เงานักตรวจราชสำนักก็เริ่มทอดตัวใกล้เข้ามาแล้ว',
        effect: {
          silver: 18000,
          stats: { karma: -12, reputation: -4 },
          corruption: 18,
          investigationRisk: 14,
        },
      },
      {
        id: 'report_bribe',
        label: 'ส่งมอบกล่องสินบนต่อศาลตรวจการทันที',
        hint: 'ธรรมะ +14 · ผลงาน +15 · เกียรติ +12',
        resultText:
          'เจ้าเปิดโปงผู้ติดสินบนต่อหน้าเหล่าขุนนาง ชื่อเสียงความซื่อสัตย์มือสะอาดของเจ้าดังกระฉ่อน ทว่าผู้มีอิทธิพลเบื้องหลังคดีก็จดจำชื่อเจ้าไว้แล้ว!',
        effect: {
          stats: { karma: 14, reputation: 12, mind: 4 },
          merit: 15,
          emperorFavor: 8,
          corruption: -6,
          addVendetta: 'ขุนนางกลุ่มเหมืองเหล็ก',
        },
      },
      {
        id: 'return_politely',
        label: 'ส่งกล่องคืนอย่างสุภาพไม่รับไม่เปิดโปง',
        hint: 'ธรรมะ +4 · ปัญญา +4 · รักษาสมดุล',
        resultText:
          'เจ้าไม่ยอมเปื้อนมือและไม่สร้างศัตรูโดยไม่จำเป็น อีกฝ่ายเข้าใจเจตนาทันทีและรีบเก็บคนกลับไปในความมืด',
        effect: {
          stats: { karma: 4, intellect: 4, reputation: 2 },
        },
      },
    ],
  },
  {
    id: 'ct_faction_dinner_invite',
    category: 'court',
    title: 'งานเลี้ยงลับของขั้วอำนาจ',
    hanzi: '黨爭',
    narrative:
      'ขันทีผู้มีอิทธิพลหรือเสนาบดีฝ่ายปฏิรูปส่งเทียบเชิญสีแดงชาดมาถึงจวน ชวนเจ้าไปจิบสุราชมเงาจันทร์คืนนี้ ทุกสายตาในราชสำนักรู้ดีว่าผู้ที่ก้าวเข้าประตูนั้นคือผู้ที่เลือกข้างแล้ว',
    weight: 14,
    requirements: { hasOffice: true },
    choices: [
      {
        id: 'align_firmly',
        label: 'ถวายคำสาบานเข้าร่วมขั้วอำนาจเพื่อก้าวหน้าเร็ว',
        hint: 'ผลงาน +18 · เงิน +6,000 อีแปะ · เกมการเมืองเข้มข้น',
        resultText:
          'เจ้าชนจอกสุราภายใต้แสงตะเกียงแดง เส้นทางเลื่อนขั้นเปิดกว้างขึ้นทันตา แต่หากขั้วนี้ล้มเมื่อใด เจ้าก็ไม่อาจรอดพ้นคมขวานได้เช่นกัน',
        effect: {
          silver: 6000,
          merit: 18,
          stats: { charisma: 5, karma: -5, reputation: 4 },
          investigationRisk: 8,
          setFlags: { pledged_court_faction: true },
        },
      },
      {
        id: 'stay_neutral_tact',
        label: 'ไปร่วมงานอย่างนอบน้อมแต่ไม่รับปากเลือกข้าง',
        hint: 'ปัญญา +6 · เกียรติ +5 · ปลอดภัยที่สุด',
        resultText:
          'เจ้ายิ้มแย้มสนทนาเรื่องบทกวีและดินฟ้าอากาศอย่างไหลลื่น จนอีกฝ่ายดึงตัวไปไม่ได้และไม่กล้าถือสาเป็นศัตรู',
        effect: {
          stats: { intellect: 6, reputation: 5, mind: 3 },
        },
      },
      {
        id: 'decline_sick',
        label: 'อ้างว่าล้มป่วยและเก็บตัวในห้องหนังสือ',
        hint: 'ธรรมะ +5 · จิตใจ +3 · ความโปรดปราน -3',
        resultText:
          'เจ้าตัดขาดจากวังวนการเมืองยามค่ำคืน ทิ้งให้แสงตะเกียงในเรือนส่องเพียงตัวอักษรเงียบสงบ',
        effect: {
          stats: { karma: 5, mind: 3, intellect: 3 },
          emperorFavor: -3,
        },
      },
    ],
  },
  {
    id: 'ct_rival_frame_trap',
    category: 'court',
    title: 'กับดักใส่ร้ายในหอจดหมายเหตุ',
    hanzi: '誣陷',
    narrative:
      'ศัตรูทางการเมืองแอบสอดจดหมายปลอมที่มีลายมือคล้ายเจ้าไว้ในหีบเอกสาร กล่าวหาว่าเจ้าสมคบคิดกับพวกกบฏชายแดน! ยามตรวจการกำลังมุ่งหน้ามาที่จวนของเจ้าแล้ว!',
    dangerWarning: 'เสี่ยงถูกสอบสวน เนรเทศ หรือปลดออกจากราชการ!',
    weight: 12,
    requirements: { hasOffice: true },
    choices: [
      {
        id: 'prove_forgery',
        label: 'ชี้รอยหมึกและตราประทับปลอมต่อหน้าผู้ตรวจการ',
        hint: 'ทดสอบปัญญา · ชนะจะพลิกเกมใส่ร้ายคืน',
        resultText: 'เจ้าหยิบจดหมายขึ้นมาส่องกับแสงแดดด้วยมืออันมั่นคง',
        effect: {},
        statCheck: {
          stat: 'intellect',
          difficulty: 58,
          successText:
            'เจ้าชี้ให้เห็นว่าหมึกที่ใช้เป็นหมึกเจียงหนานซึ่งเจ้าไม่เคยครอบครอง และพบลายน้ำลับของผู้สมคบคิด! ศัตรูหน้าซีดเผือดถูกจับกุมแทนเจ้าทันที!',
          successEffect: {
            stats: { reputation: 14, intellect: 5, mind: 6 },
            merit: 20,
            emperorFavor: 10,
            investigationRisk: -20,
          },
          failText:
            'ข้อโต้แย้งของเจ้ายังมีช่องโหว่ ศาลจึงมีคำสั่งระงับตำแหน่งชั่วคราวและลดความโปรดปรานอย่างหนัก',
          failEffect: {
            stats: { mind: -12, reputation: -12 },
            emperorFavor: -18,
            investigationRisk: 22,
            demoteOffice: true,
          },
        },
      },
      {
        id: 'bribe_inspector',
        label: 'ใช้เงินก้อนโตปิดปากผู้ตรวจการชั่วคราว',
        hint: 'ใช้ 15,000 อีแปะ · ทุจริต +15 · รอดตัวหวุดหวิด',
        costSilver: 15000,
        resultText:
          'จดหมายปลอมหายวับไปในเตาถ่านภายในพริบตา เจ้าโล่งอกไปคราหนึ่งแต่ต้องจ่ายราคาหนักด้วยเงินตราและความสะอาดในประวัติ',
        effect: {
          stats: { karma: -10, mind: -3 },
          corruption: 15,
          investigationRisk: -10,
        },
      },
      {
        id: 'plead_emperor_mercy',
        label: 'ถอดหมวกขุนนางคุกเข่าหน้าประตูวังขอความเมตตา',
        hint: 'ความโปรดปราน -10 · ลดเสี่ยงประหาร',
        resultText:
          'ความภักดีและความอ่อนน้อมของเจ้าทำให้โอรสสวรรค์ไม่ลงดาบหนักนัก เพียงสั่งกักบริเวณพิจารณาความผิดเท่านั้น',
        effect: {
          stats: { mind: -8, filial: 4, karma: 4 },
          emperorFavor: -10,
          investigationRisk: 8,
        },
      },
    ],
  },
  {
    id: 'ct_execution_edict_warning',
    category: 'court',
    title: 'ราชโองการเตือนก่อนคมดาบลง',
    hanzi: '危詔',
    narrative:
      'ขันทีผู้ส่งสารก้าวเข้ามาด้วยสีหน้าเย็นชา วางม้วนผ้าเหลืองลงกลางโต๊ะ "ฝ่าบาททรงกริ้วเรื่องข้อกล่าวหาของท่านยิ่งนัก... หากภายในปีนี้ยังไม่มีทางออก คงเหลือเพียงทางไปแดนเนรเทศหรือลานประหารเท่านั้น!"',
    dangerWarning: 'วิกฤตสูงสุด! หากไม่แก้ไขมีสิทธิ์ถูกประหารหรือเนรเทศ!',
    weight: 8,
    requirements: { hasOffice: true },
    choices: [
      {
        id: 'beg_patron_and_pay',
        label: 'ทุ่มทรัพย์วิ่งเต้นหาผู้ค้ำประกันหน้าพระพักตร์',
        hint: 'ใช้ 22,000 อีแปะ · ลดความเสี่ยงสอบสวนหนัก',
        costSilver: 22000,
        resultText:
          'ทองคำเปิดประตูที่ปิดตายได้เสมอ ขุนนางใหญ่ยอมถวายฎีการับรองให้เจ้า รัศมีคมดาบเหนือคอหอยค่อยๆ ถอยห่างออกไป',
        effect: {
          investigationRisk: -35,
          corruption: 10,
          emperorFavor: 6,
          stats: { mind: 6 },
        },
      },
      {
        id: 'resign_to_exile',
        label: 'ยื่นใบลาออกขอลดโทษเป็นเนรเทศแดนใต้',
        hint: 'รักษาชีวิต · ถูกเนรเทศสู่ยูนนาน',
        resultText:
          'เจ้าวางตราประจำตำแหน่งลงอย่างสงบ เสียเกียรติยศแต่ยังมีลมหายใจ ขบวนคุมตัวมุ่งหน้าสู่แดนป่ายูนนานเพื่อรอวันฟ้าเปลี่ยนสี',
        effect: {
          dismissOffice: true,
          exile: true,
          moveRegion: 'yunnan_exile',
          investigationRisk: -40,
          stats: { mind: -10, reputation: -15 },
        },
      },
      {
        id: 'defy_with_evidence',
        label: 'งัดหลักฐานสุดท้ายเข้าเฝ้าท้าชนศัตรู',
        hint: 'ทดสอบบารมี · ชนะรอดพ้น พ่ายอาจถึงตาย!',
        resultText: 'เจ้าก้าวเข้าท้องพระโรงด้วยความมุ่งมั่นสุดท้าย ไม่มีสิ่งใดจะเสียอีกแล้ว!',
        effect: {},
        statCheck: {
          stat: 'charisma',
          difficulty: 66,
          successText:
            'เสียงและแววตาอันแน่วแน่ของเจ้าสั่นสะเทือนทั้งท้องพระโรง หลักฐานชิ้นสุดท้ายมัดตัวศัตรูจนดิ้นไม่หลุด! จักรพรรดิทรงยกโทษให้เจ้าทั้งหมด!',
          successEffect: {
            investigationRisk: -50,
            emperorFavor: 18,
            merit: 25,
            stats: { reputation: 18, mind: 14 },
          },
          failText:
            'คำโต้แย้งของเจ้าไม่อาจดับพระพิโรธได้ ทหารองครักษ์พุ่งเข้าจับกุมเจ้าและสั่งลงอาญาเนรเทศขั้นเด็ดขาด!',
          failEffect: {
            dismissOffice: true,
            exile: true,
            moveRegion: 'yunnan_exile',
            stats: { health: -16, mind: -18, reputation: -20 },
          },
        },
      },
    ],
  },
  {
    id: 'ct_disguise_close_call_bath',
    category: 'court',
    title: 'ความลับใต้ชุดขุนนางเกือบแตก!',
    hanzi: '露餡',
    narrative:
      'ระหว่างออกตรวจราชการต่างเมือง ขุนนางรุ่นพี่ชวนเจ้าไปแช่น้ำพุร้อนและเปลี่ยนเสื้อผ้าด้วยกันในห้องแคบ! "เหตุใดท่านขุนนางน้องจึงผูกผ้าแน่นเช่นนั้นเล่า ไม่ร้อนหรือ?"',
    dangerWarning: 'ความเสี่ยงปลอมตัวเป็นชายพุ่งสูง! หากความลับแตกอาจถูกปลดหรือประหาร!',
    weight: 18,
    requirements: { isDisguised: true, gender: 'female' },
    choices: [
      {
        id: 'bluff_old_scar',
        label: 'อ้างว่าเป็นแผลธนูจากวัยเยาว์ไม่กล้าเปลื้องผ้า',
        hint: 'ทดสอบปัญญา · ลดความเสี่ยงปลอมตัว',
        resultText: 'เจ้าฝืนยิ้มขมขื่นและแสร้งแตะหน้าอกเบาๆ ราวกับปวดแผลเก่า',
        effect: {},
        statCheck: {
          stat: 'intellect',
          difficulty: 52,
          successText:
            'อีกฝ่ายทำหน้าเห็นอกเห็นใจ รีบขออภัยที่ละลาบละล้วงและยกสุราปลอบใจเจ้า เจ้าถอนหายใจเงียบๆ รอดพ้นภัยร้ายไปอีกครา!',
          successEffect: {
            disguiseRisk: -15,
            stats: { mind: 4, intellect: 3 },
          },
          failText:
            'สายตาของอีกฝ่ายยังเต็มไปด้วยความสงสัย ข่าวลือแปลกๆ เริ่มกระซิบกันในหมู่ขุนนางอย่างเงียบเชียบ!',
          failEffect: {
            disguiseRisk: 22,
            stats: { mind: -8 },
          },
        },
      },
      {
        id: 'feint_illness_leave',
        label: 'แกล้งเวียนศีรษะแล้วรีบขอกลับห้องทันที',
        hint: 'ความเสี่ยงปลอมตัว +8 · ปลอดภัยกว่าถูกจับจ้อง',
        resultText:
          'เจ้ารีบยกมือกุมขมับและถอยตัวออกจากห้องน้ำพุร้อนได้ทันท่วงที แม้ดูเสียมารยาทอยู่บ้างแต่ความลับยังปลอดภัยดี',
        effect: {
          disguiseRisk: 8,
          stats: { mind: -4 },
        },
      },
      {
        id: 'reveal_to_ally',
        label: 'เสี่ยงเปิดใจกับเขาเพื่อหาคนคอยช่วยปกปิด',
        hint: 'ทดสอบบารมี · เสี่ยงสูงมากแต่ผลตอบแทนคุ้ม',
        resultText: 'เจ้าปิดประตูลงกลอนแล้วจ้องลึกเข้าไปในดวงตาอีกฝ่าย',
        effect: {},
        statCheck: {
          stat: 'charisma',
          difficulty: 64,
          successText:
            'อีกฝ่ายตะลึงจนพูดไม่ออกก่อนคุกเข่าลงอย่างนับถือ "ความกล้าหาญของท่านยิ่งกว่าบุรุษทั้งราชสำนัก!" เขาช่วยเจ้าปิดบังความลับได้อย่างแนบเนียน!',
          successEffect: {
            disguiseRisk: -25,
            stats: { charisma: 6, mind: 10 },
            setFlags: { disguise_trusted_ally: true },
          },
          failText:
            'อีกฝ่ายตกใจจนหน้าซีด รีบผลักประตูวิ่งหนีไป! เจ้าใจหายวาบรู้ดีว่าความลับกำลังจะรั่วถึงพระกรรณ!',
          failEffect: {
            exposeDisguise: true,
            disguiseRisk: 35,
            investigationRisk: 25,
            stats: { mind: -14, reputation: -15 },
          },
        },
      },
    ],
  },
  {
    id: 'ct_disguise_voice_check',
    category: 'court',
    title: 'เสียงกระซิบสงสัยหลังม่านขุนนาง',
    hanzi: '男裝',
    narrative:
      'เสมียนชราผู้หนึ่งสังเกตว่าผิวพรรณของเจ้าขาวผ่องผิดบุรุษและไร้เงาหนวดเครา เขาเอ่ยถามกลางวงน้ำชาด้วยรอยยิ้มรู้ทัน "ท่านขุนนางบ้านเดิมอยู่แคว้นใด เหตุใดน้ำเสียงจึงคล้ายสตรีเจียงหนานนัก?"',
    dangerWarning: 'หากความเสี่ยงปลอมตัวสูงเกินไปอาจถูกเปิดโปง!',
    weight: 16,
    requirements: { isDisguised: true, gender: 'female', minDisguiseRisk: 20 },
    choices: [
      {
        id: 'lower_voice_stern',
        label: 'กดเสียงทุ้มต่ำและตวาดกลับด้วยอำนาจขุนนาง',
        hint: 'บารมี +4 · ความเสี่ยงปลอมตัว -12',
        resultText:
          'แววตาเย็นเฉียบของเจ้าทำให้เสมียนชราตัวสั่นรีบก้มหน้าขอขมา ไม่กล้าตั้งข้อสงสัยต่อหน้าผู้อื่นอีก',
        effect: {
          disguiseRisk: -12,
          stats: { charisma: 4, mind: 3 },
        },
      },
      {
        id: 'slip_tael_silence',
        label: 'แอบยื่นตำลึงเงินให้เพื่อปิดปากอย่างเงียบๆ',
        hint: 'ใช้ 7,500 อีแปะ · ความเสี่ยงปลอมตัว -20',
        costSilver: 7500,
        resultText:
          'เสมียนชรารีบเก็บเงินเข้าแขนเสื้อแล้วพยักหน้ายิ้มแฉ่ง "ข้าน้อยแก่แล้ว ตาฝาดไปเองขอรับ!"',
        effect: {
          disguiseRisk: -20,
          corruption: 6,
        },
      },
      {
        id: 'confess_and_resign',
        label: 'เกรงภัย จึงตัดสินใจเผยตัวและถอนตัวจากชุดชาย',
        hint: 'เลิกปลอมตัว · รักษาชีวิตไว้ก่อน',
        resultText:
          'เจ้าเลือกวางหมวกปีกก่อนที่จะสายเกินไป ชื่อเสียงในราชสำนักสั่นคลอนแต่ก็รอดพ้นโทษประหารมาได้',
        effect: {
          exposeDisguise: true,
          stats: { mind: 2, reputation: -10 },
        },
      },
    ],
  },
  {
    id: 'ct_inner_palace_poisoned_soup',
    category: 'court',
    title: 'ชามรังนกต้องสงสัยในตำหนักเย็น',
    hanzi: '毒湯',
    narrative:
      'นางกำนัลหน้าซีดยกชามรังนกร้อนๆ เข้ามาวางตรงหน้า "สนมเอกทรงเมตตาส่งมาบำรุงสุขภาพให้ท่านเพคะ" ทว่ากลิ่นหอมหวานกลับแฝงกลิ่นฝาดเย็นผิดปกติที่ปลายจมูก!',
    weight: 16,
    requirements: { gender: 'female', minInnerPalaceRank: 1 },
    choices: [
      {
        id: 'silver_needle_test',
        label: 'แอบใช้ปิ่นเงินจุ่มทดสอบก่อนดื่ม',
        hint: 'ทดสอบปัญญา · จับคนวางยาได้คาหนังคาเขา',
        resultText: 'เจ้าขยับปิ่นเงินบนผมอย่างใจเย็นแล้วแอบแตะขอบชาม',
        effect: {},
        statCheck: {
          stat: 'intellect',
          difficulty: 48,
          successText:
            'ปลายปิ่นเงินเปลี่ยนเป็นสีดำคล้ำในพริบตา! เจ้าเก็บหลักฐานส่งถึงขันทีใหญ่ ทำให้ตำหนักสนมเอกถูกสอบสวนและเจ้าได้เลื่อนความโปรดปรานขึ้น!',
          successEffect: {
            emperorFavor: 14,
            innerPalaceRankDelta: 0,
            stats: { reputation: 8, mind: 6 },
            addVendetta: 'ตำหนักสนมเอกวังหลัง',
          },
          failText:
            'นางกำนัลไหวตัวทันรีบปัดชามตกแตกกระจาย เจ้าไม่มีหลักฐานเอาผิด ซ้ำยังต้องหวาดระแวงศัตรูในเงามืดต่อไป',
          failEffect: {
            stats: { mind: -8 },
          },
        },
      },
      {
        id: 'pour_to_plant',
        label: 'แสร้งขอบคุณแล้วแอบเทใส่กระถางดอกไม้',
        hint: 'ปลอดภัยไร้พิษ · ปัญญา +4',
        resultText:
          'รุ่งเช้าดอกโบตั๋นในกระถางเหี่ยวเฉาดำคล้ำทั้งกอ! เจ้าลูบแขนตัวเองด้วยความขนลุกและจดจำรอยยิ้มอาบยาพิษของตำหนักนั้นไว้แน่น',
        effect: {
          stats: { intellect: 4, mind: -2 },
        },
      },
      {
        id: 'drink_carelessly',
        label: 'ดื่มลงไปเพราะเกรงจะดูเสียมารยาท',
        hint: 'เสี่ยงติดพิษเย็นวังหลัง!',
        resultText:
          'ไม่กี่อึดใจ ความเย็นยะเยือกก็แล่นพล่านในกระเพาะจนเจ้าทรุดลงกับพื้น นี่คือพิษเย็นวังหลังอันลือลั่น!',
        effect: {
          stats: { health: -16, mind: -8 },
          addCondition: 'palace_cold_poison',
        },
      },
    ],
  },
  {
    id: 'ct_inner_palace_lantern_audience',
    category: 'court',
    title: 'ตะเกียงทองหน้าตำหนักในคืนฝนพรำ',
    hanzi: '恩寵',
    narrative:
      'ขันทีถือโคมไฟเหลืองทองมาคุกเข่าหน้าตำหนักเจ้า "ฝ่าบาทเสด็จชมฝนที่ศาลาไผ่ ทรงรับสั่งถามถึงท่าน..." นี่คือโอกาสทองที่อาจพลิกชีวิตในวังหลังได้ภายในคืนเดียว',
    weight: 15,
    requirements: { gender: 'female', minInnerPalaceRank: 1 },
    choices: [
      {
        id: 'play_guzheng_moon',
        label: 'ดีดกู่เจิงขับขานบทเพลงสงบใจ',
        hint: 'ทดสอบบารมี · เลื่อนฐานะในวังหลังได้',
        resultText: 'นิ้วเรียวของเจ้าจรดลงบนสายกู่เจิงท่ามกลางเสียงเม็ดฝน',
        effect: {},
        statCheck: {
          stat: 'charisma',
          difficulty: 52,
          successText:
            'เสียงพิณก้องกังวานผสานสายฝนจนโอรสสวรรค์ทอดพระเนตรด้วยความหลงใหล ทรงพระราชทานปิ่นหงส์ทองและโปรดปรานเจ้าเหนือใครในวังหลัง!',
          successEffect: {
            emperorFavor: 20,
            stats: { charisma: 6, reputation: 10, mind: 8 },
            silver: 10000,
          },
          failText:
            'พระทัยยังคงขุ่นมัวจากราชกิจชายแดน แม้เจ้าพยายามเต็มที่ก็ได้รับเพียงคำชมตามมารยาทเท่านั้น',
          failEffect: {
            emperorFavor: 4,
            stats: { mind: -4 },
          },
        },
      },
      {
        id: 'whisper_statecraft',
        label: 'ทูลถ้อยคำให้กำลังใจและแนะทางแก้ปัญหาบ้านเมือง',
        hint: 'ทดสอบปัญญา · เป็นคู่คิดในราชสำนัก',
        resultText: 'เจ้าเอ่ยวาจาเรียบง่ายทว่าเปี่ยมด้วยสติปัญญาเหนือสตรีทั่วไป',
        effect: {},
        statCheck: {
          stat: 'intellect',
          difficulty: 55,
          successText:
            'โอรสสวรรค์แย้มพระสรวลอย่างแท้จริงเป็นครั้งแรกในรอบหลายเดือน "นอกจากจะงดงามแล้ว ยังมองแผ่นดินทะลุปรุโปร่ง!"',
          successEffect: {
            emperorFavor: 22,
            merit: 15,
            stats: { intellect: 5, reputation: 12 },
          },
          failText:
            'ทรงขมวดคิ้วตรัสเบาๆ ว่าสตรีไม่ควรยุ่งเกี่ยวราชกิจมากเกินไป เจ้าจึงรีบเงียบและก้มศีรษะขออภัย',
          failEffect: {
            emperorFavor: -6,
            stats: { mind: -5 },
          },
        },
      },
      {
        id: 'stay_modest_quiet',
        label: 'รินชาร้อนถวายเงียบๆ ไม่โอ้อวด',
        hint: 'ความโปรดปราน +8 · ปลอดภัยจากการอิจฉา',
        resultText:
          'ความสงบเงียบและอ่อนโยนทำให้ฝ่าบาทผ่อนคลายยิ่งนัก นี่คือศิลปะการเอาตัวรอดชั้นสูงในวังหลัง',
        effect: {
          emperorFavor: 8,
          stats: { mind: 5, karma: 4 },
        },
      },
    ],
  },
  {
    id: 'ct_disaster_relief_mission',
    category: 'court',
    title: 'ภารกิจราชทูตบรรเทาอุทกภัย',
    hanzi: '賑災',
    narrative:
      'แม่น้ำฮวงโหแตกเขื่อน น้ำท่วมมิดหมู่บ้านนับสิบ ราชสำนักมอบเงินบรรเทาทุกข์ให้เจ้าคุมไปแจกจ่าย ทว่าเจ้าเมืองท้องถิ่นกลับกระซิบชวนให้หักเงินบางส่วนเข้ากระเป๋าตัวเองเสีย',
    weight: 14,
    requirements: { hasOffice: true },
    choices: [
      {
        id: 'distribute_every_coin',
        label: 'แจกทุกอีแปะถึงมือราษฎรและสั่งขังเจ้าเมืองชั่ว',
        hint: 'ธรรมะ +16 · ผลงาน +22 · ใจราษฎร +12',
        resultText:
          'ราษฎรนับพันก้มกราบเรียกเจ้าว่าบิดาผู้ชุบชีวิต ข่าวความเที่ยงธรรมเดินทางกลับสู่เมืองหลวงรวดเร็วปานสายฟ้า!',
        effect: {
          stats: { karma: 16, reputation: 14, mind: 6 },
          merit: 22,
          emperorFavor: 10,
          peopleSupport: 12,
          dynastyStability: 5,
        },
      },
      {
        id: 'skim_secretly',
        label: 'ยอมร่วมมือหักค่าดำเนินการเข้ากระเป๋า',
        hint: 'เงิน +22,000 อีแปะ · อธรรม -18 · ทุจริต +22',
        resultText:
          'ถุงเงินหนักอึ้งเต็มเกวียนขากลับ ทว่าแววตาหิวโหยของเด็กน้อยข้างถนนตามหลอกหลอนเจ้าในความฝันไปนานนับเดือน',
        effect: {
          silver: 22000,
          stats: { karma: -18, reputation: -8, mind: -6 },
          corruption: 22,
          investigationRisk: 18,
          peopleSupport: -10,
        },
      },
      {
        id: 'buy_grain_smartly',
        label: 'นำเงินไปซื้อข้าวจากเมืองข้างเคียงตัดราคาพ่อค้า',
        hint: 'ทดสอบปัญญา · ช่วยคนได้มากและได้ผลงาน',
        resultText: 'เจ้าตรวจสอบราคาตลาดและส่งคาราวานด่วนไปซื้อข้าวถูกมาเลี้ยงชาวบ้าน',
        effect: {},
        statCheck: {
          stat: 'intellect',
          difficulty: 50,
          successText:
            'ข้าวสารที่ได้มีปริมาณมากกว่าเดิมเกือบเท่าตัว! ทั้งราชสำนักและราษฎรต่างสรรเสริญฝีมือบริหารของเจ้าอย่างล้นหลาม!',
          successEffect: {
            stats: { intellect: 5, reputation: 16, karma: 12 },
            merit: 28,
            emperorFavor: 14,
            peopleSupport: 14,
          },
          failText:
            'พายุฝนซ้ำเติมทำให้ข้าวมาส่งช้าไปสองวัน ผลงานจึงเป็นเพียงเสมอตัวเท่านั้น',
          failEffect: {
            merit: 8,
            stats: { mind: -4 },
          },
        },
      },
    ],
  },
  {
    id: 'ct_military_border_command',
    category: 'court',
    title: 'ศึกต้านทัพนอกด่าน',
    hanzi: '禦敵',
    narrative:
      'ทหารม้าต่างเผ่านับพันบุกประชิดด่านประตูเหนือ ควันไฟพวยพุ่งเหนือหอคอย แม่ทัพสั่งให้เจ้าเลือกกลยุทธ์รับมือท่ามกลางเสียงกลองศึกที่ดังสั่นสะเทือนพื้นดิน!',
    weight: 14,
    requirements: { hasOffice: true, eraMoods: ['border_war', 'chaos'] },
    choices: [
      {
        id: 'lead_cavalry_charge',
        label: 'ชักทวนนำกองม้าทะลวงค่ายข้าศึก',
        hint: 'ทดสอบวรยุทธ์ · ชนะได้ผลงานใหญ่ พ่ายเจ็บหนัก',
        resultText: 'เจ้ากู่ร้องกึกก้องควบม้าพุ่งฝ่าห่าธนูตรงไปยังธงแม่ทัพศัตรู!',
        effect: {},
        statCheck: {
          stat: 'martial',
          difficulty: 56,
          successText:
            'คมทวนของเจ้าฟาดธงข้าศึกขาดสะบั้น! ทัพศัตรูแตกฮือหนีกลับนอกด่าน เกียรติยศของเจ้าสลักไว้เหนือประตูเมืองเหนือ!',
          successEffect: {
            stats: { martial: 8, reputation: 18, charisma: 6 },
            merit: 30,
            emperorFavor: 16,
            dynastyStability: 8,
            silver: 12000,
          },
          failText:
            'ลูกธนูเสียบเข้าที่สีข้างจนเจ้าพลัดตกหลังม้า ทหารองครักษ์ต้องหามกลับเข้าด่านพร้อมบาดแผลเรื้อรัง',
          failEffect: {
            stats: { health: -20, mind: -10 },
            addCondition: 'chronic_wound',
            dynastyStability: -4,
          },
        },
      },
      {
        id: 'ambush_fire_plan',
        label: 'วางแผนล่อเข้าช่องเขาแล้วจุดไฟล้อม',
        hint: 'ทดสอบปัญญา · ชนะอย่างเหนือชั้น',
        resultText: 'เจ้ากางแผนที่และส่งหน่วยลอบจุดเชื้อเพลิงตามสันเขา',
        effect: {},
        statCheck: {
          stat: 'intellect',
          difficulty: 54,
          successText:
            'เปลวไฟลุกท่วมช่องเขาจนทัพม้าศัตรูเสียกระบวน คว้าชัยได้โดยแทบไม่เสียกำลังพลแม้แต่น้อย!',
          successEffect: {
            stats: { intellect: 6, reputation: 16, karma: 6 },
            merit: 26,
            emperorFavor: 14,
            dynastyStability: 6,
          },
          failText:
            'ลมเปลี่ยนทิศกะทันหันทำให้แผนไฟล้มเหลว ต้องตั้งรับอย่างยากลำบากจนด่านเสียหายเล็กน้อย',
          failEffect: {
            stats: { mind: -8, reputation: -4 },
            dynastyStability: -4,
          },
        },
      },
      {
        id: 'hold_wall_defensive',
        label: 'ปิดประตูเมืองตั้งมั่นรอทัพเสริม',
        hint: 'ผลงาน +10 · ปลอดภัยแต่เสียเวลา',
        resultText:
          'กำแพงหินหนารับแรงกระแทกได้ตลอดสามวันจนทัพศัตรูขาดเสบียงถอยไปเอง แม้ไม่หวือหวาแต่ก็รักษาชีวิตทหารไว้ได้มาก',
        effect: {
          merit: 10,
          stats: { mind: 3, karma: 4 },
        },
      },
    ],
  },
  {
    id: 'ct_scholar_literary_inquisition',
    category: 'court',
    title: 'คดีอักษรต้องห้าม',
    hanzi: '文字獄',
    narrative:
      'บทความเก่าที่เจ้าเคยเขียนถูกศัตรูนำมาตีความบิดเบือนว่าพาดพิงโอรสสวรรค์! เสียงกระซิบในศาลตรวจการเริ่มเย็นยะเยือกดุจน้ำแข็งกลางฤดูหนาว',
    weight: 12,
    requirements: { hasOffice: true },
    choices: [
      {
        id: 'redefine_classical_meaning',
        label: 'อ้างคัมภีร์โบราณพลิกความหมายให้เป็นคำสรรเสริญ',
        hint: 'ทดสอบปัญญา · แก้ต่างได้สุดยอด',
        resultText: 'เจ้าก้มคำนับแล้วชี้ทุกตัวอักษรเทียบเคียงคำสอนยุคชุนชิว',
        effect: {},
        statCheck: {
          stat: 'intellect',
          difficulty: 56,
          successText:
            'คำอธิบายของเจ้าเฉียบขาดจนไม่มีใครโต้แย้งได้ จักรพรรดิถึงกับหัวเราะและทรงสั่งลงโทษคนฟ้องแทน!',
          successEffect: {
            stats: { intellect: 6, reputation: 12, mind: 8 },
            emperorFavor: 12,
            investigationRisk: -15,
          },
          failText:
            'เจ้าถูกสั่งตัดเงินเดือนครึ่งปีและถูกจับตามองอย่างเข้มงวดไปอีกหลายเดือน',
          failEffect: {
            silverPercent: -0.15,
            emperorFavor: -12,
            investigationRisk: 14,
            stats: { mind: -8 },
          },
        },
      },
      {
        id: 'burn_drafts_deny',
        label: 'เผาต้นฉบับเก่าทิ้งแล้วปฏิเสธเสียงแข็ง',
        hint: 'ความเสี่ยงสอบสวน +10 · เสี่ยงน้อยลงในอนาคต',
        resultText:
          'เปลวไฟกลืนกระดาษไปจนหมดสิ้น ไม่มีใครเอาผิดเด็ดขาดได้แต่สายตาหวาดระแวงก็ยังจับจ้องมาที่เจ้า',
        effect: {
          investigationRisk: 10,
          stats: { karma: -4, mind: -5 },
        },
      },
      {
        id: 'humble_self_punish',
        label: 'กราบทูลขอรับโทษโบยเล็กน้อยเพื่อแสดงความจงรักภักดี',
        hint: 'พลานามัย -10 · ความโปรดปราน +4',
        resultText:
          'ความอ่อนน้อมยอมรับความผิดทำให้พายุการเมืองสงบลงอย่างรวดเร็ว แม้แผ่นหลังจะเจ็บระบมจนนอนคว่ำอยู่หลายวัน',
        effect: {
          stats: { health: -10, mind: -4, filial: 4 },
          emperorFavor: 4,
          investigationRisk: -12,
        },
      },
    ],
  },
  {
    id: 'ct_emperor_illness_succession',
    category: 'court',
    title: 'เงามรณะเหนือบัลลังก์มังกร',
    hanzi: '儲位',
    narrative:
      'โอรสสวรรค์ทรงประชวรหนัก ไม่เสด็จออกว่าราชการมาหลายเดือน องค์ชายใหญ่และองค์ชายสามต่างเริ่มระดมขุนนางและทหารวังซุ่มเคลื่อนไหวยามราตรี แผ่นดินกำลังยืนอยู่บนปากเหว!',
    weight: 13,
    requirements: { hasOffice: true, minAge: 28 },
    choices: [
      {
        id: 'back_eldest_prince',
        label: 'สนับสนุนองค์ชายใหญ่ตามธรรมเนียมราชวงศ์',
        hint: 'เกียรติ +10 · ผลงาน +18 · ลุ้นผลวันหน้า',
        resultText:
          'ขุนนางสายจารีตพากันสรรเสริญจุดยืนของเจ้า ขณะที่องค์ชายสามเริ่มจดชื่อเจ้าไว้ในบัญชีแค้นอย่างเงียบเชียบ',
        effect: {
          stats: { reputation: 10, karma: 6 },
          merit: 18,
          setFlags: { succession_choice: 'eldest' },
        },
      },
      {
        id: 'back_talented_third',
        label: 'หนุนองค์ชายสามผู้เฉียบแหลมและใกล้ชิดกองทัพ',
        hint: 'เงิน +10,000 อีแปะ · ผลงาน +20 · เสี่ยงสูง',
        resultText:
          'องค์ชายสามยิ้มลึกลับจับมือเจ้าแน่น "หากวันหน้าข้าครองแผ่นดิน อำนาจครึ่งราชสำนักจะเป็นของท่าน!"',
        effect: {
          silver: 10000,
          merit: 20,
          stats: { charisma: 5, karma: -6 },
          setFlags: { succession_choice: 'third' },
        },
      },
      {
        id: 'guard_palace_only',
        label: 'ประกาศภักดีต่อราชบัลลังก์เท่านั้น ไม่เลือกองค์ชายใด',
        hint: 'ธรรมะ +10 · ปัญญา +6 · รักษาตัวรอด',
        resultText:
          'คำประกาศอันสงบสุขุมของเจ้าทำให้ทั้งสองฝ่ายต่างต้องเกรงใจและไม่กล้าบุ่มบ่ามลงมือในคืนนั้น',
        effect: {
          stats: { karma: 10, intellect: 6, reputation: 8 },
          dynastyStability: 5,
        },
      },
    ],
  },
  {
    id: 'ct_foreign_envoy_riddle',
    category: 'court',
    title: 'ทูตต่างแดนท้าประชันปัญญา',
    hanzi: '使節',
    narrative:
      'คณะราชทูตจากแคว้นตะวันตกมาถึงเมืองหลวง กลับยิ้มเยาะตั้งปริศนากดขี่ศักดิ์ศรีแผ่นดินกลางงานเลี้ยง "หากราชสำนักนี้ไร้ผู้ตอบได้ ก็จงยอมยกเมืองชายแดนสามแห่งเสียเถิด!"',
    weight: 12,
    requirements: { hasOffice: true },
    choices: [
      {
        id: 'answer_diplomacy',
        label: 'ก้าวออกตอบปริศนาด้วยปฏิภาณอันคมคาย',
        hint: 'ทดสอบปัญญา · ชนะได้ความโปรดปรานสูงมาก',
        resultText: 'เจ้าก้าวขึ้นกลางท้องพระโรง คำนับอย่างสง่างามก่อนเอ่ยคำตอบที่บาดลึก',
        effect: {},
        statCheck: {
          stat: 'intellect',
          difficulty: 56,
          successText:
            'ราชทูตหน้าซีดเหงื่อแตกพลั่ก ไม่กล้าเอ่ยคำดูแคลนอีกตลอดงาน! จักรพรรดิทรงปรบพระหัตถ์พระราชทานรางวัลอย่างงาม!',
          successEffect: {
            stats: { intellect: 6, reputation: 18, charisma: 6 },
            merit: 26,
            emperorFavor: 16,
            silver: 12000,
            clanPrestige: 5,
          },
          failText:
            'คำตอบของเจ้ายังไม่เด็ดขาดพอ แต่ความกล้าหาญก็ช่วยประคองศักดิ์ศรีราชสำนักไว้ได้บางส่วน',
          failEffect: {
            stats: { reputation: 2, mind: -5 },
            emperorFavor: -4,
          },
        },
      },
      {
        id: 'challenge_martial_envoy',
        label: 'ท้าองครักษ์ทูตประลองยุทธ์แสดงแสนยานุภาพ',
        hint: 'เริ่มมินิเกมประลองยุทธ์',
        resultText: 'เจ้าก้าวออกมาท้าประลอง "คำพูดสู้คมกระบี่ไม่ได้ เชิญองครักษ์ท่านออกมารับมือ!"',
        effect: {
          stats: { martial: 3 },
          triggerMinigame: {
            kind: 'duel',
            contextTitle: 'ประลองศักดิ์ศรีต่อหน้าคณะราชทูต',
          },
        },
      },
      {
        id: 'defer_to_elders',
        label: 'นั่งเงียบปล่อยให้อัครเสนาบดีเป็นผู้รับหน้า',
        hint: 'ปลอดภัย · เสียโอกาสสร้างชื่อ',
        resultText:
          'เจ้าไม่เสี่ยงออกหน้าแทนราชสำนัก รักษาตัวรอดไปได้อีกงานหนึ่งท่ามกลางบรรยากาศอึดอัด',
        effect: {
          stats: { mind: 1 },
        },
      },
    ],
  },
  {
    id: 'ct_exile_hardship_yunnan',
    category: 'court',
    title: 'ชีวิตใต้หมอกพิษแดนเนรเทศ',
    hanzi: '流放',
    narrative:
      'เจ้าถูกปลดจากอาภรณ์ขุนนางมาสวมผ้าหยาบในดินแดนยูนนาน ยุงป่าและลมร้อนกรีดผิวไม่เว้นวัน ทว่าเจ้าเมืองชายแดนกลับแอบเคารพความรู้ของเจ้าและชวนมาช่วยวางแผนพัฒนาท้องถิ่น',
    weight: 16,
    requirements: { isExiled: true },
    choices: [
      {
        id: 'teach_locals',
        label: 'เปิดโรงเรียนสอนหนังสือและวิชาเกษตรให้ชาวบ้าน',
        hint: 'ธรรมะ +14 · ปัญญา +5 · ใจราษฎร +12',
        resultText:
          'แม้ไร้ยศศักดิ์ในเมืองหลวง แต่ชาวบ้านแดนไกลต่างยกให้เจ้าเป็นอาจารย์ผู้ชุบชีวิต ข่าวดีนี้ค่อยๆ ลอยกลับไปถึงเมืองหลวง',
        effect: {
          stats: { karma: 14, intellect: 5, reputation: 10, mind: 8 },
          peopleSupport: 12,
          emperorFavor: 6,
          investigationRisk: -15,
        },
      },
      {
        id: 'study_herbs_survive',
        label: 'ศึกษาสมุนไพรป่าเพื่อเอาตัวรอดจากโรคระบาด',
        hint: 'พลานามัย +8 · ถอนพิษและไข้ป่า',
        resultText:
          'เจ้าเรียนรู้วิธีอยู่ร่วมกับป่าดงดิบ ร่างกายแข็งแรงขึ้นและไม่ต้องหวาดกลัวพิษร้ายเหมือนนักโทษคนอื่น',
        effect: {
          stats: { health: 8, mind: 4 },
          cureCondition: 'gu_poison',
        },
      },
      {
        id: 'plot_return_rebel',
        label: 'แอบติดต่อกองกำลังใต้ดินรอวันล้างแค้น',
        hint: 'อธรรม -10 · กำลังพล +30 · ความก้าวหน้ากบฏ +10',
        resultText:
          'ความอัปยศจากการถูกเนรเทศจุดไฟแค้นจนลุกโชน เจ้าเริ่มซ่องสุมเครือข่ายคนนอกกฎหมายใต้เงาภูเขาสูง',
        effect: {
          stats: { karma: -10, martial: 4 },
          followers: 30,
          rebellionProgress: 10,
          notoriety: 10,
        },
      },
    ],
  },
  {
    id: 'ct_promote_ceremony_praise',
    category: 'court',
    title: 'ราชโองการชมเชยยามฤดูใบไม้ผลิ',
    hanzi: '嘉獎',
    narrative:
      'เสียงประกาศราชโองการดังก้องทั่วลานจวน! ผลงานการบริหารอันโดดเด่นในรอบปีที่ผ่านมาเข้าพระเนตรโอรสสวรรค์ พระองค์ทรงพระราชทานแพรพรรณและเงินบำเหน็จก้อนใหญ่',
    weight: 12,
    requirements: { hasOffice: true },
    choices: [
      {
        id: 'accept_and_share',
        label: 'แบ่งเงินรางวัลครึ่งหนึ่งให้ลูกน้องและคนยากไร้',
        hint: 'ธรรมะ +10 · เกียรติ +12 · ใจราษฎร +8',
        resultText:
          'ความใจกว้างของเจ้าทำให้ข้าราชการชั้นผู้น้อยซาบซึ้งใจและพร้อมทุ่มเททำงานถวายชีวิต',
        effect: {
          silver: 7000,
          stats: { karma: 10, reputation: 12, charisma: 4 },
          peopleSupport: 8,
          merit: 10,
        },
      },
      {
        id: 'keep_all_build_clan',
        label: 'เก็บเงินทั้งหมดไว้เสริมฐานะวงศ์ตระกูล',
        hint: 'เงิน +14,000 อีแปะ · บารมีตระกูล +4',
        resultText:
          'เรือนจวนของเจ้าประดับโคมใหม่หรูหรา ชื่อเสียงตระกูลขยับขึ้นอีกระดับในหมู่ขุนนางเมืองหลวง',
        effect: {
          silver: 14000,
          clanPrestige: 4,
          stats: { mind: 6 },
        },
      },
      {
        id: 'humble_decline_bonus',
        label: 'กราบทูลขอให้โอนเงินรางวัลไปสร้างฝายชลประทาน',
        hint: 'ความโปรดปราน +14 · ธรรมะ +14 · ผลงาน +18',
        resultText:
          'โอรสสวรรค์ถึงกับทรงลุกขึ้นยืนชื่นชม "แผ่นดินมีขุนนางเช่นเจ้า ไฉนจะไม่รุ่งเรือง!"',
        effect: {
          emperorFavor: 14,
          merit: 18,
          stats: { karma: 14, reputation: 16 },
          dynastyStability: 5,
        },
      },
    ],
  },
  {
    id: 'ct_imperial_library_archive',
    category: 'court',
    title: 'ความลับในหอคัมภีร์ต้องห้าม',
    hanzi: '秘閣',
    narrative:
      'ระหว่างค้นหาบัญชีภาษีเก่า เจ้าพบม้วนบันทึกที่ปิดผนึกตราแดงชาดซ่อนอยู่หลังตู้ไม้ ข้างในบันทึกเรื่องราวการทุจริตครั้งมโหฬารของขุนนางระดับสูงเมื่อยี่สิบปีก่อน!',
    weight: 11,
    requirements: { hasOffice: true },
    choices: [
      {
        id: 'expose_truth',
        label: 'นำบันทึกลับถวายโอรสสวรรค์ล้างบางคนชั่ว',
        hint: 'ธรรมะ +12 · ผลงาน +24 · เพิ่มศัตรูทรงอำนาจ',
        resultText:
          'แผ่นดินสะเทือน! ขุนนางใหญ่ถูกสั่งริบทรัพย์หลายตระกูล เจ้าขึ้นชื่อเป็นขุนนางเหล็กกล้า ทว่าญาติพี่น้องของพวกมันต่างจองเวรเจ้า!',
        effect: {
          merit: 24,
          emperorFavor: 12,
          stats: { karma: 12, reputation: 15 },
          addVendetta: 'กลุ่มขุนนางเก่าหอคัมภีร์',
        },
      },
      {
        id: 'leverage_silently',
        label: 'เก็บไว้เป็นไพ่ตายต่อรองเพื่อผลประโยชน์ระยะยาว',
        hint: 'เงิน +15,000 อีแปะ · อธรรม -10 · ทุจริต +12',
        resultText:
          'ผู้มีส่วนเกี่ยวข้องถึงกับเหงื่อตก รีบส่งของกำนัลมหาศาลมาอุดปากเจ้าอย่างนอบน้อม บัดนี้เจ้าถือสายบังเหียนในเงามืดแล้ว!',
        effect: {
          silver: 15000,
          stats: { karma: -10, intellect: 5 },
          corruption: 12,
          setFlags: { holds_court_blackmail: true },
        },
      },
      {
        id: 'seal_it_back',
        label: 'ปิดผนึกกลับที่เดิมเพื่อรักษาความสงบในบ้านเมือง',
        hint: 'จิตใจ +4 · ปัญญา +4',
        resultText:
          'บางความจริงมีน้ำหนักมากเกินกว่าที่จะขุดขึ้นมาในวันที่ราชสำนักยังไม่มั่นคง เจ้าเดินออกจากหอคัมภีร์อย่างเงียบงัน',
        effect: {
          stats: { mind: 4, intellect: 4 },
        },
      },
    ],
  },
  {
    id: 'ct_river_inspection_ambush',
    category: 'court',
    title: 'มือสังหารกลางขบวนตรวจราชการ',
    hanzi: '刺駕',
    narrative:
      'เกี้ยวราชการหยุดกะทันหันกลางดงไม้! เสียงลูกธนูเหล็กแหวกอากาศพุ่งทะลุม่านแดงเข้ามาเฉียดไหล่เจ้าเพียงเส้นผม ชายชุดดำสามคนกระโจนลงจากกิ่งไม้พร้อมดาบโค้ง!',
    dangerWarning: 'อันตรายถึงชีวิต! เลือกรับมืออย่างรอบคอบ!',
    weight: 11,
    requirements: { hasOffice: true, minAge: 22 },
    choices: [
      {
        id: 'duel_assassin',
        label: 'ชักกระบี่ป้องกันตัวสู้ตายกับหัวหน้ามือสังหาร',
        hint: 'เริ่มมินิเกมประลองยุทธ์',
        resultText: 'เจ้าถีบประตูเกี้ยวออกพร้อมตวัดกระบี่รับคมดาบของเงามืด!',
        effect: {
          jianghuFame: 8,
          triggerMinigame: {
            kind: 'duel',
            contextTitle: 'ดวลชีวิตกับมือสังหารทางการเมือง',
          },
        },
      },
      {
        id: 'shield_and_retreat',
        label: 'สั่งองครักษ์คุ้มกันแล้วควบม้าหนีเข้าอำเภอใกล้เคียง',
        hint: 'ทดสอบพลานามัย · ปลอดภัยกว่าปะทะตรงๆ',
        resultText: 'เจ้ากลิ้งตัวหลบห่าธนูขึ้นหลังม้าแล้วควบตะบึงฝ่าฝุ่นตลบ',
        effect: {},
        statCheck: {
          stat: 'health',
          difficulty: 50,
          successText:
            'ขบวนควบม้าเข้าสู่เขตกำแพงเมืองได้ทันเวลา มือสังหารจึงต้องล่าถอยไปในความมืด!',
          successEffect: {
            stats: { mind: 4, intellect: 3 },
            merit: 6,
          },
          failText:
            'ลูกธนูเฉี่ยวแผ่นหลังจนเลือดซึม ทิ้งบาดแผลเรื้อรังไว้เตือนใจว่าอำนาจย่อมมาพร้อมคมดาบ',
          failEffect: {
            stats: { health: -16, mind: -8 },
            addCondition: 'chronic_wound',
          },
        },
      },
      {
        id: 'yell_bribe_turn',
        label: 'ตะโกนเสนอจ่ายสองเท่าของค่าจ้างให้พวกมันปล่อยตัว',
        hint: 'ใช้ 12,000 อีแปะ · ซื้อทางรอด',
        costSilver: 12000,
        resultText:
          'หัวหน้ามือสังหารชะงักแล้วหัวเราะเย็น "ขุนนางฉลาดรู้จักรักษาลมหายใจ!" มันรับถุงเงินแล้วโยนชื่อผู้ว่าจ้างทิ้งไว้ให้ก่อนหายตัวไป',
        effect: {
          stats: { karma: -4, intellect: 4 },
          addVendetta: 'ผู้บงการลอบสังหารขุนนาง',
        },
      },
    ],
  },
  {
    id: 'ct_inner_palace_alliance',
    category: 'court',
    title: 'สาส์นลับจากตำหนักพระสนมรอง',
    hanzi: '結盟',
    narrative:
      'นางกำนัลเก่าแก่ลอบส่งผ้าเช็ดหน้าปักลายเมฆาแดงพร้อมจดหมายสั้นๆ "ศัตรูของศัตรูคือมิตร หากเราร่วมมือกัน ตำแหน่งสูงสุดในวังหลังก็อยู่ไม่ไกลเกินเอื้อม"',
    weight: 14,
    requirements: { gender: 'female', minInnerPalaceRank: 1 },
    choices: [
      {
        id: 'form_alliance',
        label: 'ตกลงผูกพันธมิตรลับในวังหลัง',
        hint: 'ความโปรดปราน +14 · บารมี +6 · เล่นเกมลึกขึ้น',
        resultText:
          'สองตำหนักจับมือกันใต้เงาจันทร์ ข่าวสารและเส้นสายไหลเวียนหากันอย่างลับๆ ทำให้ศัตรูไม่อาจเล่นงานเจ้าได้ง่ายๆ อีก',
        effect: {
          emperorFavor: 14,
          stats: { charisma: 6, intellect: 4, karma: -4 },
          setFlags: { inner_palace_alliance: true },
        },
      },
      {
        id: 'report_plot',
        label: 'นำจดหมายไปทูลไทเฮาเพื่อแสดงความบริสุทธิ์',
        hint: 'ธรรมะ +8 · เกียรติ +10 · สร้างศัตรูในวัง',
        resultText:
          'ไทเฮาพยักหน้าอย่างเมตตาและชมเชยความซื่อตรงของเจ้า แต่ตำหนักสนมรองก็เริ่มมองเจ้าด้วยสายตาอาฆาต',
        effect: {
          stats: { karma: 8, reputation: 10 },
          emperorFavor: 10,
          addVendetta: 'ตำหนักสนมรองวังหลัง',
        },
      },
      {
        id: 'burn_letter',
        label: 'เผาจดหมายทิ้งไม่ขอข้องเกี่ยวกับเกมอำนาจ',
        hint: 'จิตใจ +6 · ปลอดภัยที่สุด',
        resultText:
          'เถ้ากระดาษปลิวหายไปตามลมยามค่ำคืน ในวังอันหนาวเหน็บนี้ การไม่ไว้ใจใครเลยอาจเป็นเกราะที่แข็งแกร่งที่สุด',
        effect: {
          stats: { mind: 6, intellect: 3 },
        },
      },
    ],
  },
  {
    id: 'ct_peasant_petition_gate',
    category: 'court',
    title: 'กลองร้องทุกข์ดังก้องหน้าศาล',
    hanzi: '鳴冤',
    narrative:
      'เสียงกลองร้องทุกข์ดังกระหึ่มยามเช้า หญิงม่ายอุ้มลูกน้อยคุกเข่าหน้าประตูจวนทั้งน้ำตา "บุตรชายข้าน้อยถูกหลานชายเสนาบดีขับรถม้าชนตายกลับไม่มีใครกล้ารับคดี!"',
    weight: 14,
    requirements: { hasOffice: true },
    choices: [
      {
        id: 'champion_widow',
        label: 'รับคดีและตัดสินลงโทษตามกฎหมายไม่เว้นใคร',
        hint: 'ธรรมะ +18 · ใจราษฎร +14 · เสี่ยงขัดใจเสนาบดี',
        resultText:
          'คำตัดสินของเจ้าดังกระฉ่อนไปทั่วแผ่นดิน ราษฎรจุดธูปสรรเสริญหน้าศาล ทว่าเสนาบดีก็ส่งจดหมายเตือนเย็นเฉียบมาถึงจวนเจ้า!',
        effect: {
          stats: { karma: 18, reputation: 16, mind: 6 },
          peopleSupport: 14,
          merit: 20,
          addVendetta: 'จวนเสนาบดีใหญ่',
        },
      },
      {
        id: 'secret_compensation',
        label: 'ไกล่เกลี่ยเงียบๆ บังคับอีกฝ่ายจ่ายค่าทำขวัญมหาศาล',
        hint: 'ธรรมะ +6 · ปัญญา +5 · รักษาสมดุล',
        resultText:
          'แม้ไม่ได้เห็นผู้กระทำผิดถูกจองจำ แต่หญิงม่ายก็ได้รับเงินพอเลี้ยงลูกตลอดชีวิตโดยไม่ถูกกลั่นแกล้งคืน',
        effect: {
          stats: { karma: 6, intellect: 5, reputation: 4 },
          merit: 8,
          silver: 4000,
        },
      },
      {
        id: 'dismiss_case',
        label: 'อ้างว่าหลักฐานไม่พอเพื่อไม่ให้ชนอำนาจใหญ่',
        hint: 'อธรรม -14 · เงิน +8,000 อีแปะ · เกียรติ -12',
        resultText:
          'หญิงม่ายก้มกราบทั้งน้ำตาแห่งความสิ้นหวังแล้วเดินจากไป วันรุ่งขึ้นถุงเงินขอบคุณจากจวนเสนาบดีก็มาวางอยู่บนโต๊ะเจ้า',
        effect: {
          silver: 8000,
          stats: { karma: -14, reputation: -12, mind: -8 },
          corruption: 14,
          peopleSupport: -10,
        },
      },
    ],
  },
  {
    id: 'ct_grand_banquet_toast',
    category: 'court',
    title: 'จอกสุราพระราชทานในคืนสารท',
    hanzi: '賜酒',
    narrative:
      'แสงโคมสว่างไสวทั่วสวนหลวง จักรพรรดิทรงรินสุราดอกหอมหมื่นลี้ด้วยพระองค์เองและตรัสให้เจ้าแต่งถ้อยคำอวยพรแผ่นดินต่อหน้าขุนนางทั้งราชสำนัก',
    weight: 12,
    requirements: { hasOffice: true },
    choices: [
      {
        id: 'toast_people_prosperity',
        label: 'อวยพรให้ราษฎรอยู่เย็นเป็นสุขและแผ่นดินสงบ',
        hint: 'ความโปรดปราน +10 · ธรรมะ +8 · เกียรติ +10',
        resultText:
          'ถ้อยคำสง่างามไร้การประจบประแจงทำให้ทั้งท้องพระโรงเงียบสงบด้วยความนับถือ โอรสสวรรค์ยิ้มพึงพอพระทัยอย่างยิ่ง',
        effect: {
          emperorFavor: 10,
          stats: { karma: 8, reputation: 10, charisma: 4 },
          clanPrestige: 3,
        },
      },
      {
        id: 'toast_flatter_emperor',
        label: 'กล่าวสรรเสริญพระปรีชาสามารถอย่างสุดซึ้ง',
        hint: 'ความโปรดปราน +16 · เงิน +6,000 อีแปะ · ธรรมะ -3',
        resultText:
          'พระองค์ทรงพระสรวลก้องและพระราชทานแพรไหมสีทองให้ทันที แม้ขุนนางสายตรงฉินบางคนจะแอบเบ้ปากก็ตาม',
        effect: {
          emperorFavor: 16,
          silver: 6000,
          stats: { charisma: 5, karma: -3 },
        },
      },
      {
        id: 'toast_subtle_warning',
        label: 'แทรกคำเตือนเรื่องภัยแล้งและชายแดนไว้ในกลอน',
        hint: 'ทดสอบปัญญา · ผลตอบแทนสูงมากหากสำเร็จ',
        resultText: 'เจ้าเอ่ยกวีอ่อนหวานแต่ซ่อนนัยลึกซึ้งไว้ในวรรคสุดท้าย',
        effect: {},
        statCheck: {
          stat: 'intellect',
          difficulty: 56,
          successText:
            'โอรสสวรรค์นิ่งอึ้งไปอึดใจก่อนถอนพระทัยอย่างซาบซึ้ง "ท่ามกลางคนประจบพันคน มีเพียงเจ้าที่กล้าพูดความจริงอย่างนุ่มนวล!"',
          successEffect: {
            emperorFavor: 18,
            merit: 22,
            stats: { intellect: 5, reputation: 16, karma: 10 },
            dynastyStability: 5,
          },
          failText:
            'บรรยากาศงานเลี้ยงเงียบอึมครึมลงทันที ทรงวางจอกสุราลงเบาๆ ทำให้เจ้าต้องก้มหน้ารับความกดดันไปตลอดคืน',
          failEffect: {
            emperorFavor: -10,
            stats: { mind: -6 },
          },
        },
      },
    ],
  },
];
