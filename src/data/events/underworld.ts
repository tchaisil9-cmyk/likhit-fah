import type { EventDefinition } from '../../types/game';

/**
 * เหตุการณ์นอกคอก โจรป่า สายลับ มือสังหาร พรรคกระยาจก ชีวิตในคุก และก่อกบฏชิงบัลลังก์ (18 เหตุการณ์)
 */
export const UNDERWORLD_EVENTS: EventDefinition[] = [
  {
    id: 'uw_bandit_camp_recruit',
    category: 'underworld',
    title: 'ค่ายโจรป่ากลางหุบเขาเมฆดำ',
    hanzi: '綠林',
    narrative:
      'กองไฟลุกโชนกลางค่ายโจร ชายฉกรรจ์นับร้อยชูจอกสุราร้องเฮ "ราชสำนักกดขี่ราษฎร! มาร่วมสาบานกับพวกเรา ปล้นคนชั่วมาแบ่งคนจน ชีวิตจะมันสะใจกว่าการเป็นทาสขุนนางเยอะ!"',
    weight: 16,
    requirements: { minAge: 18 },
    choices: [
      {
        id: 'join_bandit_raid',
        label: 'ร่วมปล้นขบวนขุนนางกังฉินแบ่งทรัพย์ให้ชาวบ้าน',
        hint: 'เงิน +16,000 อีแปะ · กำลังพล +20 · ค่าหัว +18 · อธรรม -8',
        resultText:
          'ทองคำของขุนนางชั่วไหลเข้าค่าย ชาวบ้านยากไร้ได้รับส่วนแบ่งจนสรรเสริญชื่อเจ้า ทว่าป้ายประกาศจับก็แปะทั่วประตูเมืองแล้ว!',
        effect: {
          silver: 16000,
          followers: 20,
          supplies: 18,
          peopleSupport: 8,
          notoriety: 18,
          bounty: 8000,
          stats: { karma: -8, martial: 4 },
        },
      },
      {
        id: 'win_respect_duel',
        label: 'ท้าหัวหน้าโจรประลองเพื่อชิงอำนาจคุมค่าย',
        hint: 'เริ่มมินิเกมประลองยุทธ์',
        resultText: 'เจ้าถีบถังสุรากระเด็นแล้วชี้กระบี่ขึ้นท้าทายจ่าฝูง!',
        effect: {
          followers: 25,
          notoriety: 10,
          triggerMinigame: {
            kind: 'duel',
            contextTitle: 'ชิงตำแหน่งหัวหน้าค่ายเมฆดำ',
          },
        },
      },
      {
        id: 'refuse_leave_camp',
        label: 'ชนจอกตามมารยาทแล้วถอนตัวกลับทางเดิม',
        hint: 'ธรรมะ +4 · ปลอดภัยจากหมายจับ',
        resultText:
          'เจ้าไม่ต้องการให้ชีวิตแปดเปื้อนหมายจับ จึงขอตัวเดินลงจากเขาอย่างสงบ',
        effect: {
          stats: { karma: 4, mind: 2 },
        },
      },
    ],
  },
  {
    id: 'uw_beggar_guild_secrets',
    category: 'underworld',
    title: 'ข่าวลับจากพรรคกระยาจกใต้สะพาน',
    hanzi: '丐幫',
    narrative:
      'ขอทานเฒ่าถือไม้ไผ่สีเขียวกระซิบข้างหูเจ้า "ทั่วแผ่นดินมีสายตาของพวกเราอยู่ทุกตรอก... อยากซื้อข่าวลับเรื่องขุนนางทุจริต หรือเรื่องขุมทรัพย์ที่ซ่อนอยู่หรือไม่?"',
    weight: 15,
    requirements: { minAge: 18 },
    choices: [
      {
        id: 'buy_secret_intel',
        label: 'จ่ายเงินซื้อข่าวลับสุดยอดจากพรรค',
        hint: 'ใช้ 4,000 อีแปะ · เงินคืน +12,000 · ปัญญา +5',
        costSilver: 4000,
        resultText:
          'เบาะแสนำพาเจ้าไปพบสมบัติที่โจรป่าซ่อนไว้และจุดอ่อนของศัตรูทางการเมืองได้อย่างแม่นยำ!',
        effect: {
          silver: 12000,
          stats: { intellect: 5, charisma: 3 },
          peopleSupport: 4,
          setFlags: { bought_beggar_intel: true },
        },
      },
      {
        id: 'donate_beggars_warmth',
        label: 'เลี้ยงข้าวร้อนและเสื้อผ้าให้พี่น้องพรรคกระยาจก',
        hint: 'ใช้ 5,000 อีแปะ · ธรรมะ +14 · ใจราษฎร +12',
        costSilver: 5000,
        resultText:
          'น้ำใจของเจ้าทำให้ชื่อแซ่ถูกส่งต่อกันในหมู่ขอทานทั่วทั้งแผ่นดิน วันหน้าไม่ว่าเจ้าตกอับที่ใดก็จะมีคนยื่นมือช่วย!',
        effect: {
          stats: { karma: 14, reputation: 8 },
          peopleSupport: 12,
          followers: 15,
          setFlags: { clan_beggar_guild_ally: true },
        },
      },
      {
        id: 'walk_past_beggars',
        label: 'ส่ายหน้าเดินผ่านไปอย่างเฉยชา',
        hint: 'ไม่มีผลกระทบ',
        resultText:
          'เสียงหัวเราะเบาๆ ของขอทานเฒ่าดังตามหลังมาก่อนจางหายไปในเสียงตลาด',
        effect: {},
      },
    ],
  },
  {
    id: 'uw_shadow_assassin_contract',
    category: 'underworld',
    title: 'สาส์นดำว่าจ้างสังหารยามวิกาล',
    hanzi: '暗殺',
    narrative:
      'กล่องไม้สีดำถูกสอดเข้ามาใต้ประตู ข้างในมีตั๋วเงินก้อนมหึมากับป้ายชื่อขุนนางกังฉินผู้ขูดรีดราษฎรจนตายไปนับสิบ "ปลิดชีพมันในคืนเดือนดับ... ทองคำทั้งหมดจะเป็นของเจ้า!"',
    dangerWarning: 'ภารกิจสังหารเสี่ยงสูง! อาจเพิ่มค่าหัวหรือถูกจับขังคุก!',
    weight: 14,
    requirements: { minAge: 18, underworldRoles: ['assassin', 'spy', 'bandit', 'rebel_leader'] },
    choices: [
      {
        id: 'execute_contract',
        label: 'สวมชุดดำบุกจวนปลิดชีพเป้าหมายอย่างเยือกเย็น',
        hint: 'ทดสอบวรยุทธ์ · สำเร็จได้เงินมหาศาล',
        resultText: 'เงาของเจ้าทาบไปบนหลังคากระเบื้องในคืนเดือนมืดสนิท!',
        effect: {},
        statCheck: {
          stat: 'martial',
          difficulty: 56,
          successText:
            'คมมีดเดียวจบสิ้น! ไร้ร่องรอย ไร้เสียงกรีดร้อง เช้าวันรุ่งขึ้นเงินรางวัลก้อนโตก็ถูกส่งถึงมือเจ้าอย่างเงียบเชียบ!',
          successEffect: {
            silver: 26000,
            notoriety: 16,
            bounty: 10000,
            stats: { karma: -12, martial: 4 },
            peopleSupport: 8,
            dynastyStability: -4,
          },
          failText:
            'ยามองครักษ์ไหวตัวทัน! เจ้าต้องฝ่าคมธนูหนีเอาตัวรอดพร้อมบาดแผลสาหัสและค่าหัวพุ่งทะยาน!',
          failEffect: {
            stats: { health: -18, mind: -8 },
            notoriety: 24,
            bounty: 14000,
            addCondition: 'chronic_wound',
          },
        },
      },
      {
        id: 'warn_target_for_silver',
        label: 'แอบนำสาส์นไปขู่เรียกเงินจากเป้าหมายแทน',
        hint: 'เงิน +14,000 อีแปะ · อธรรม -10 · สร้างศัตรูสองฝ่าย',
        resultText:
          'ขุนนางผู้นั้นหน้าซีดเผือดรีบควักเงินซื้อชีวิตตัวเอง ทว่าเจ้าก็รู้ดีว่านักฆ่าตัวจริงคงไม่ปล่อยเจ้าไว้แน่',
        effect: {
          silver: 14000,
          stats: { karma: -10, intellect: 4 },
          addVendetta: 'องค์กรนักฆ่าเงาดำ',
        },
      },
      {
        id: 'burn_black_box',
        label: 'เผาสัญญาทิ้งไม่ยอมเป็นเครื่องมือของใคร',
        hint: 'ธรรมะ +6 · จิตใจ +4',
        resultText:
          'เถ้าดำปลิวว่อนในอากาศ เจ้าล้างมือจากงานคืนนี้และเก็บคมดาบกลับเข้าฝักอย่างเงียบงัน',
        effect: {
          stats: { karma: 6, mind: 4 },
        },
      },
    ],
  },
  {
    id: 'uw_spy_palace_cipher',
    category: 'underworld',
    title: 'สืบข่าวลับหลังกำแพงวังหลวง',
    hanzi: '密探',
    narrative:
      'สายข่าวในคราบคนขนฟืนส่งกระดาษเข้ารหัสลับออกมาจากประตูหลังวัง ข้างในซ่อนตารางเคลื่อนทัพและรายชื่อขุนนางที่กำลังแตกคอกัน!',
    weight: 14,
    requirements: { minAge: 18, underworldRoles: ['spy', 'assassin', 'rebel_leader'] },
    choices: [
      {
        id: 'decode_cipher',
        label: 'ถอดรหัสลับเพื่อหาจุดอ่อนราชสำนัก',
        hint: 'ทดสอบปัญญา · กบฏคืบหน้าและได้เงิน',
        resultText: 'เจ้ากางกระดาษเหนือแสงเทียนเพื่อไขปริศนาตัวอักษรสลับตำแหน่ง',
        effect: {},
        statCheck: {
          stat: 'intellect',
          difficulty: 52,
          successText:
            'รหัสถูกไขกระจ่าง! ข้อมูลล้ำค่านี้สั่นคลอนความมั่นคงของราชสำนักและเสริมพลังให้แผนการของเจ้าอย่างมหาศาล!',
          successEffect: {
            rebellionProgress: 12,
            dynastyStability: -6,
            silver: 12000,
            stats: { intellect: 5 },
          },
          failText:
            'รหัสซับซ้อนเกินไปแถมยังเกือบถูกหน่วยตรวจการณ์จับได้ จึงรีบทำลายหลักฐานทิ้งเสียก่อน',
          failEffect: {
            notoriety: 8,
            stats: { mind: -4 },
          },
        },
      },
      {
        id: 'sell_intel_underworld',
        label: 'ขายข้อมูลให้กองกำลังนอกคอกรับเงินก้อนงาม',
        hint: 'เงิน +18,000 อีแปะ · อธรรม -10 · ความมั่นคง -5',
        resultText:
          'ทองคำไหลเข้ากระเป๋าอย่างรวดเร็ว ขณะที่เงามืดแห่งความวุ่นวายเริ่มแผ่คลุมเหนือเมืองหลวง',
        effect: {
          silver: 18000,
          stats: { karma: -10 },
          dynastyStability: -5,
          notoriety: 12,
        },
      },
      {
        id: 'hand_to_officials',
        label: 'พลิกลิ้นนำข่าวไปมอบให้ราชสำนักล้างค่าหัว',
        hint: 'ค่าหัว -20 · ธรรมะ +8 · ออกจากสายลับ',
        resultText:
          'ข้อมูลของเจ้าช่วยราชสำนักสกัดแผนป่วนเมืองได้ทัน เจ้าจึงได้รับการลดหย่อนโทษและเริ่มต้นชีวิตใหม่อย่างใสสะอาดขึ้น',
        effect: {
          notoriety: -20,
          bounty: -10000,
          stats: { karma: 8, reputation: 10 },
        },
      },
    ],
  },
  {
    id: 'uw_prison_survival_riot',
    category: 'underworld',
    title: 'นรกในคุกหลวงยามรัตติกาล',
    hanzi: '大牢',
    narrative:
      'กลิ่นอับชื้นและเสียงโซ่ตรวนดังก้องไปทั่วคุกมืด! นักโทษขาใหญ่เดินเข้ามาแย่งชามข้าวของเจ้า ส่วนผู้คุมยืนหัวเราะเยาะอยู่หลังลูกกรงเหล็ก',
    dangerWarning: 'อยู่ในคุกหลวง! รักษาสุขภาพและหาทางรอดพ้นก่อนสิ้นใจในที่คุมขัง!',
    weight: 22,
    requirements: { inPrison: true },
    choices: [
      {
        id: 'fight_cell_boss',
        label: 'ลุกขึ้นสู้สยบนักโทษขาใหญ่ให้ทั้งคุกยำเกรง',
        hint: 'เริ่มมินิเกมประลองยุทธ์',
        resultText: 'เจ้าคว้าถ้วยข้าวไม้ฟาดพื้นและตั้งท่าสู้ไม่ถอย!',
        effect: {
          followers: 10,
          triggerMinigame: {
            kind: 'duel',
            contextTitle: 'ศึกชิงความเป็นใหญ่ในคุกหลวง',
          },
        },
      },
      {
        id: 'bribe_warden',
        label: 'ติดสินบนผู้คุมเพื่อขออาหารดีและลดโทษ',
        hint: 'ใช้ 10,000 อีแปะ · พลานามัย +10 · ปลอดภัยขึ้น',
        costSilver: 10000,
        resultText:
          'เงินทองทำให้ลูกกรงเหล็กอ่อนตัวลงได้! เจ้าได้ห้องขังแห้งสะอาดและชามข้าวร้อนๆ พร้อมความหวังวันพ้นโทษ',
        effect: {
          stats: { health: 10, mind: 8 },
          notoriety: -8,
        },
      },
      {
        id: 'endure_meditate_qi',
        label: 'อดทนสงบใจเดินลมปราณรักษาพลังกายไว้',
        hint: 'ลมปราณ +18 · จิตใจ +6 · พลานามัย +4',
        resultText:
          'แม้ร่างกายถูกจองจำแต่จิตใจเจ้ายังคงโบยบินเหนือขุนเขา! ลมปราณค่อยๆ แข็งแกร่งขึ้นท่ามกลางความมืดมิด',
        effect: {
          qiProgress: 18,
          stats: { mind: 6, health: 4 },
        },
      },
    ],
  },
  {
    id: 'uw_prison_escape_tunnel',
    category: 'underworld',
    title: 'อุโมงค์ลับใต้พื้นหินห้องขัง',
    hanzi: '越獄',
    narrative:
      'นักโทษเฒ่ากระซิบบอกเจ้าใต้แสงจันทร์ลอดช่องลม "ใต้ก้อนหินมุมตะวันตกมีอุโมงค์ระบายน้ำเก่าไปออกนอกกำแพงเมือง... คืนนี้ผู้คุมเมาหลับ เจ้ากล้าหนีไหม?"',
    weight: 18,
    requirements: { inPrison: true },
    choices: [
      {
        id: 'crawl_escape',
        label: 'มุดอุโมงค์หลบหนีฝ่าความมืดออกไป',
        hint: 'ทดสอบวรยุทธ์ · สำเร็จหนีรอด พลาดเจ็บและถูกจับเพิ่ม',
        resultText: 'เจ้าถอดรองเท้าและค่อยๆ งัดหินมุมห้องขังขึ้นอย่างเงียบเชียบ!',
        effect: {},
        statCheck: {
          stat: 'martial',
          difficulty: 52,
          successText:
            'ลมเย็นนอกกำแพงเมืองปะทะใบหน้า! เจ้าหลุดพ้นจากนรกเหล็กและกลับมามีอิสระอีกครั้ง ทว่าค่าหัวก็พุ่งกระฉูด!',
          successEffect: {
            imprisonYears: -5,
            notoriety: 22,
            bounty: 12000,
            stats: { mind: 12, reputation: -6 },
          },
          failText:
            'เสียงหินหล่นปลุกผู้คุม! เจ้าถูกเฆี่ยนตีและเพิ่มความระมัดระวังในการคุมขังมากขึ้น',
          failEffect: {
            stats: { health: -16, mind: -10 },
            addCondition: 'chronic_wound',
          },
        },
      },
      {
        id: 'report_escape_clemency',
        label: 'แจ้งแผนแหกคุกต่อผู้คุมเพื่อขอแลกกับการลดโทษ',
        hint: 'ธรรมะ +4 · ค่าหัว -15 · นักโทษแค้น!',
        resultText:
          'ผู้คุมชื่นชมความร่วมมือและเสนอเรื่องขอลดโทษให้เจ้า ทว่าเพื่อนร่วมคุกต่างมองเจ้าด้วยสายตาคนทรยศ!',
        effect: {
          imprisonYears: -2,
          notoriety: -15,
          stats: { karma: 4, mind: -4 },
          addVendetta: 'นักโทษแหกคุกหลวง',
        },
      },
      {
        id: 'stay_serve_time',
        label: 'ปฏิเสธเพราะไม่อยากเป็นโจรหนีคุกไปตลอดชีวิต',
        hint: 'จิตใจ +5 · เกียรติ +4',
        resultText:
          'เจ้าหลับตาลงปล่อยให้นักโทษเฒ่าหายไปในเงามืด เลือกรับชะตากรรมอย่างสง่างาม',
        effect: {
          stats: { mind: 5, reputation: 4 },
        },
      },
    ],
  },
  {
    id: 'uw_bounty_hunters_inn',
    category: 'underworld',
    title: 'มือปราบค่าหัวล้อมโรงเตี๊ยม!',
    hanzi: '通緝',
    narrative:
      'เจ้าเห็นใบหน้าตัวเองวาดแปะอยู่ข้างป้ายประกาศจับ! เพียงอึดใจเสียงเกือกม้าและดาบกระทบฝักก็ดังล้อมหน้าหลังโรงเตี๊ยมไว้หมดแล้ว!',
    dangerWarning: 'ค่าหัวสูงเกินไป! มือปราบทางการกำลังบุกจับกุม!',
    weight: 18,
    requirements: { minNotoriety: 35 },
    choices: [
      {
        id: 'fight_bounty_leader',
        label: 'ทะลวงวงล้อมดวลกับหัวหน้ามือปราบ',
        hint: 'เริ่มมินิเกมประลองยุทธ์',
        resultText: 'เจ้าถีบหน้าต่างชั้นสองกระโดดลงกลางวงล้อมอย่างองอาจ!',
        effect: {
          notoriety: 8,
          triggerMinigame: {
            kind: 'duel',
            opponentId: 'opp_escort_captain',
            contextTitle: 'ฝ่าวงล้อมมือปราบทางการ',
          },
        },
      },
      {
        id: 'bribe_sheriff_escape',
        label: 'แอบยื่นเงินก้อนใหญ่ซื้อมือปราบให้แกล้งมองไม่เห็น',
        hint: 'ใช้ 15,000 อีแปะ · ค่าหัว -20 · หนีรอดปลอดภัย',
        costSilver: 15000,
        resultText:
          'หัวหน้ามือปราบแอบซุกตั๋วเงินเข้าอกเสื้อก่อนตะโกน "ไม่มีคนร้ายที่นี่ แยกย้ายไปตรวจเมืองอื่น!"',
        effect: {
          notoriety: -20,
          bounty: -8000,
          stats: { mind: 6 },
        },
      },
      {
        id: 'disguise_slip_away',
        label: 'ปลอมตัวเป็นคนยกถังขี้เถ้าเดินสวนออกไปเงียบๆ',
        hint: 'ทดสอบปัญญา · พ้นอันตรายไร้เลือด',
        resultText: 'เจ้าคลุมผ้าสกปรกปิดหน้าแล้วเดินก้มหลังออกจากประตูหลังครัว',
        effect: {},
        statCheck: {
          stat: 'intellect',
          difficulty: 54,
          successText:
            'มือปราบปิดจมูกโบกมือไล่ให้เจ้ารีบเดินผ่านไป! หลุดพ้นจากวงล้อมได้อย่างน่าทึ่ง!',
          successEffect: {
            notoriety: -10,
            stats: { intellect: 5, mind: 6 },
          },
          failText:
            'สายตาคมกริบของหัวหน้ามือปราบจับพิรุธได้! เจ้าถูกจับตัวส่งเข้าคุกหลวงทันที!',
          failEffect: {
            imprisonYears: 2,
            stats: { mind: -12, health: -8 },
          },
        },
      },
    ],
  },
  {
    id: 'uw_rebel_whisper_meeting',
    category: 'underworld',
    title: 'เสียงกระซิบก่อการใต้เงาฟ้าครึ้ม',
    hanzi: '密謀',
    narrative:
      'แผ่นดินเริ่มสั่นคลอน เหล่าผู้ทุกข์ยากและนักสู้ไร้สังกัดมารวมตัวในโรงเตี๊ยมร้าง ชายตาเดียวทุบโต๊ะ "เมื่อโอรสสวรรค์ไม่เห็นหัวราษฎร ฟ้าดินย่อมรอคอยผู้ถือดาบคนใหม่!"',
    weight: 16,
    requirements: { minAge: 20, eraMoods: ['declining', 'famine', 'chaos', 'border_war'] },
    choices: [
      {
        id: 'pledge_secret_banner',
        label: 'ชูธงลับรวบรวมสมัครพรรคพวกเพื่อการใหญ่',
        hint: 'กำลังพล +40 · เสบียง +25 · ความก้าวหน้ากบฏ +14',
        resultText:
          'คำสาบานดังแผ่วเบาแต่มั่นคงดุจขุนเขา เมล็ดพันธุ์แห่งการผลัดแผ่นดินได้ถูกหว่านลงแล้ว!',
        effect: {
          followers: 40,
          supplies: 25,
          peopleSupport: 10,
          rebellionProgress: 14,
          dynastyStability: -5,
          notoriety: 15,
          setFlags: { rebellion_whispered: true },
        },
      },
      {
        id: 'fund_underground_cells',
        label: 'สนับสนุนเงินทองสร้างเครือข่ายเสบียงล่วงหน้า',
        hint: 'ใช้ 12,000 อีแปะ · เสบียง +45 · ความก้าวหน้ากบฏ +16',
        costSilver: 12000,
        resultText:
          'คลังลับตามเมืองท่าและหมู่บ้านป่าเริ่มสะสมข้าวสารและอาวุธอย่างเงียบเชียบ',
        effect: {
          supplies: 45,
          followers: 25,
          rebellionProgress: 16,
          peopleSupport: 8,
        },
      },
      {
        id: 'stay_out_of_treason',
        label: 'เตือนสติและถอนตัว เพราะโทษกบฏคือประหารเก้าชั่วโคตร',
        hint: 'ธรรมะ +6 · จิตใจ +3 · ปลอดภัย',
        resultText:
          'เจ้าไม่ยอมเอาเลือดเนื้อของคนทั้งตระกูลไปเดิมพันกับบัลลังก์มังกร จึงรีบเดินออกจากโรงเตี๊ยมร้างทันที',
        effect: {
          stats: { karma: 6, mind: 3 },
        },
      },
    ],
  },
  {
    id: 'uw_rebel_raid_armory',
    category: 'underworld',
    title: 'ปล้นคลังแสงหลวงกลางคืนไร้จันทร์',
    hanzi: '劫庫',
    narrative:
      'กองกำลังของเจ้าต้องการอาวุธเหล็กและธนูอย่างเร่งด่วน! คลังแสงชานเมืองมียามเฝ้าไม่แน่นหนาในคืนฝนตก นี่คือโอกาสทองในการติดเขี้ยวเล็บให้กองทัพ!',
    weight: 16,
    requirements: { minRebellionProgress: 15 },
    choices: [
      {
        id: 'stealth_armory_raid',
        label: 'บุกเงียบกวาดหอกดาบและเกราะเหล็กให้เกลี้ยง',
        hint: 'ทดสอบวรยุทธ์ · เสบียง +40 · ความก้าวหน้ากบฏ +15',
        resultText: 'ลูกทีมของเจ้าลอบตัดสายธนูยามและเปิดประตูคลังแสงในความมืด!',
        effect: {},
        statCheck: {
          stat: 'martial',
          difficulty: 54,
          successText:
            'ขบวนเกวียนขนอาวุธเคลื่อนออกจากคลังได้ทันก่อนเสียงระฆังดัง! กองกำลังของเจ้าพร้อมรบขึ้นอีกเป็นเท่าตัว!',
          successEffect: {
            supplies: 40,
            followers: 35,
            rebellionProgress: 15,
            dynastyStability: -8,
            notoriety: 16,
          },
          failText:
            'เกิดการปะทะกับทหารหลวง! กวาดอาวุธมาได้บางส่วนแต่ก็เสียเลือดเนื้อและค่าหัวเพิ่มสูงขึ้น',
          failEffect: {
            supplies: 15,
            rebellionProgress: 5,
            stats: { health: -14, mind: -6 },
            notoriety: 22,
          },
        },
      },
      {
        id: 'bribe_armory_captain',
        label: 'ติดสินบนนายกองคลังแสงให้เปิดประตูหลังให้',
        hint: 'ใช้ 15,000 อีแปะ · เสบียง +50 · กบฏ +18',
        costSilver: 15000,
        resultText:
          'ความเสื่อมทรามของราชสำนักกลายเป็นดาบย้อนแทงตัวมันเอง! อาวุธชั้นยอดถูกขนไปส่งค่ายเจ้าอย่างง่ายดาย!',
        effect: {
          supplies: 50,
          rebellionProgress: 18,
          dynastyStability: -6,
        },
      },
      {
        id: 'forge_in_mountains',
        label: 'ถอยกลับไปตีอาวุธอย่างเงียบๆ บนภูเขาแทน',
        hint: 'เสบียง +18 · ปลอดภัยไม่เพิ่มค่าหัว',
        resultText:
          'แม้ช้ากว่าแต่ก็มั่นคงไร้เสียงอื้อฉาว เตรียมพร้อมรอจังหวะที่สุกงอมที่สุด',
        effect: {
          supplies: 18,
          rebellionProgress: 6,
        },
      },
    ],
  },
  {
    id: 'uw_rebel_win_hearts',
    category: 'underworld',
    title: 'ธงธรรมประกาศก้องหน้าหมู่บ้าน',
    hanzi: '民心',
    narrative:
      'กองกำลังของเจ้าเดินทัพผ่านอำเภอที่อดอยาก ชาวบ้านต่างมองมาด้วยสายตาหวาดกลัวไม่แน่ใจว่าเจ้าคือผู้ปลดแอกหรือโจรป่าอีกกลุ่มหนึ่ง',
    weight: 16,
    requirements: { minRebellionProgress: 25 },
    choices: [
      {
        id: 'open_granary_share',
        label: 'แจกเสบียงแก่คนยากไร้และประกาศยกเว้นภาษีสามปี',
        hint: 'ธรรมะ +16 · ใจราษฎร +20 · กำลังพล +55 · กบฏ +16',
        resultText:
          'เสียงโห่ร้องสรรเสริญดังกึกก้องทั่วท้องทุ่ง! หนุ่มฉกรรจ์นับสิบวิ่งมาเข้าแถวสมัครร่วมธงรบของเจ้าด้วยหัวใจอันบริสุทธิ์!',
        effect: {
          supplies: -15,
          peopleSupport: 20,
          followers: 55,
          rebellionProgress: 16,
          stats: { karma: 16, reputation: 12 },
          dynastyStability: -7,
        },
      },
      {
        id: 'strict_military_discipline',
        label: 'ออกกฎเหล็กห้ามแตะต้องทรัพย์สินชาวบ้านแม้แต่เข็มเล่มเดียว',
        hint: 'เกียรติ +14 · ใจราษฎร +14 · กบฏ +12',
        resultText:
          'เมื่อชาวบ้านเห็นว่ากองทัพเจ้าไม่เหมือนโจรป่า จึงพากันนำน้ำเย็นและเสบียงมามอบให้ด้วยความเต็มใจ!',
        effect: {
          peopleSupport: 14,
          followers: 35,
          rebellionProgress: 12,
          stats: { karma: 12, reputation: 14 },
        },
      },
      {
        id: 'levy_forced_supplies',
        label: 'รีดไถเสบียงจากเศรษฐีท้องถิ่นมาเสริมทัพ',
        hint: 'เสบียง +40 · อธรรม -12 · ใจราษฎร -8',
        resultText:
          'ยุ้งฉางของกองทัพเต็มเปี่ยม แต่เสียงครหาว่าระบอบใหม่ก็โหดร้ายไม่ต่างจากเก่าเริ่มแพร่กระจาย',
        effect: {
          supplies: 40,
          peopleSupport: -8,
          stats: { karma: -12 },
          rebellionProgress: 8,
        },
      },
    ],
  },
  {
    id: 'uw_rebel_siege_capital',
    category: 'underworld',
    title: 'ประชิดกำแพงเมืองหลวง ชิงอาณัติฟ้า!',
    hanzi: '逐鹿',
    narrative:
      'กองทัพธงรบของเจ้าล้อมรอบประตูใหญ่เมืองหลวงจนมืดฟ้ามัวดิน! บนหอคอยมองเห็นธงราชวงศ์เก่าสั่นไหวท่ามกลางสายลม เสียงกลองศึกดังสะท้านฟ้าถึงเวลาตัดสินชะตาแผ่นดินแล้ว!',
    dangerWarning: 'มหาศึกชิงราชบัลลังก์! ก้าวพลาดอาจสิ้นชีพหรือพ่ายทั้งกองทัพ!',
    weight: 20,
    requirements: { minRebellionProgress: 65 },
    choices: [
      {
        id: 'assault_dragon_gate',
        label: 'นำทัพหน้าทะลวงประตูมังกรชิงบัลลังก์',
        hint: 'เริ่มมินิเกมประลองยุทธ์ · ความก้าวหน้ากบฏ +20',
        resultText: 'เจ้าชูกระบี่คำรามก้อง "อาณัติฟ้าเปลี่ยนมือแล้ววันนี้!"',
        effect: {
          rebellionProgress: 20,
          dynastyStability: -18,
          peopleSupport: 10,
          triggerMinigame: {
            kind: 'duel',
            opponentId: 'opp_frontier_champion',
            contextTitle: 'ศึกตัดสินหน้าประตูมังกรเมืองหลวง',
          },
        },
      },
      {
        id: 'persuade_gate_general',
        label: 'ส่งสาส์นชักชวนแม่ทัพเฝ้าประตูเปิดทางเพื่อเลี่ยงเลือดนอง',
        hint: 'ทดสอบบารมี · ยึดเมืองแบบไร้ผู้บาดเจ็บ!',
        resultText: 'เจ้าควบม้าเดี่ยวเข้าหน้ากำแพง ประกาศคำสัตย์ต่อหน้าทหารหลวง!',
        effect: {},
        statCheck: {
          stat: 'charisma',
          difficulty: 62,
          successText:
            'เสียงบานประตูใหญ่เปิดครืนลงช้าๆ! ทหารหลวงวางอาวุธคุกเข่าต้อนรับทัพของเจ้าในฐานะผู้กอบกู้แผ่นดิน!',
          successEffect: {
            rebellionProgress: 30,
            dynastyStability: -25,
            peopleSupport: 18,
            stats: { charisma: 8, reputation: 20, karma: 14 },
          },
          failText:
            'ลูกธนูคำตอบพุ่งลงมาปักตรงหน้าม้า เจ้าจึงต้องสั่งเตรียมบุกพังประตูด้วยกำลังแทน',
          failEffect: {
            rebellionProgress: 10,
            stats: { mind: -6 },
          },
        },
      },
      {
        id: 'blockade_wait_surrender',
        label: 'ปิดล้อมตัดเสบียงกดดันให้ราชสำนักยอมจำนนเอง',
        hint: 'ปัญญา +5 · กบฏ +14 · มั่นคงแต่ใช้เวลา',
        resultText:
          'ความกดดันและความอดอยากภายในกำแพงเริ่มทำให้ขุนนางในวังแตกคอกันเอง',
        effect: {
          rebellionProgress: 14,
          dynastyStability: -12,
          stats: { intellect: 5 },
        },
      },
    ],
  },
  {
    id: 'uw_blackmail_corrupt_official',
    category: 'underworld',
    title: 'ขุดพบหลักฐานลับขุนนางกังฉิน',
    hanzi: '把柄',
    narrative:
      'เจ้าบังเอิญได้สมุดรายชื่อและใบเสร็จสินบนของขุนนางท้องถิ่นผู้มั่งคั่งมาอยู่ในมือ สามารถใช้มันรีดเงินก้อนโตหรือส่งให้ราชสำนักก็ได้',
    weight: 14,
    requirements: { minAge: 20, underworldRoles: ['spy', 'assassin', 'bandit', 'beggar_guild', 'rebel_leader'] },
    choices: [
      {
        id: 'extort_silver',
        label: 'บีบให้จ่ายเงินปิดปากก้อนมหาศาล',
        hint: 'เงิน +20,000 อีแปะ · อธรรม -14 · ค่าหัว +12',
        resultText:
          'ขุนนางตัวสั่นเทารีบนำหีบเงินมามอบให้เจ้ากลางดึก บัดนี้เขาตกเป็นเบี้ยในกำมือของเจ้าอย่างสมบูรณ์',
        effect: {
          silver: 20000,
          stats: { karma: -14 },
          notoriety: 12,
        },
      },
      {
        id: 'leak_to_public',
        label: 'นำไปปิดประกาศประจานให้ราษฎรทั่วเมืองรู้',
        hint: 'ธรรมะ +10 · ใจราษฎร +16 · ความมั่นคงราชสำนัก -5',
        resultText:
          'ประชาชนโกรธแค้นลุกฮือประท้วงหน้าจวนขุนนางจนทางการต้องปลดเขาออก! ชื่อเสียงความยุติธรรมในเงามืดของเจ้าขจรขจาย!',
        effect: {
          stats: { karma: 10, reputation: 8 },
          peopleSupport: 16,
          dynastyStability: -5,
          rebellionProgress: 8,
        },
      },
      {
        id: 'destroy_stay_clean',
        label: 'เผาหลักฐานทิ้งเพื่อไม่ให้ดึงภัยเข้าตัว',
        hint: 'จิตใจ +4 · ปลอดภัย',
        resultText:
          'บางครั้งการถือความลับอันตรายไว้ก็เหมือนการกอดถ่านไฟร้อนๆ เจ้าปล่อยให้มันกลายเป็นเถ้าธุลีไปในสายลม',
        effect: {
          stats: { mind: 4 },
        },
      },
    ],
  },
  {
    id: 'uw_hidden_cave_gold',
    category: 'underworld',
    title: 'ขุมทรัพย์กบฏเก่าใต้ซากเจดีย์',
    hanzi: '寶藏',
    narrative:
      'แผนที่หนังแกะเก่าๆ นำทางเจ้ามาถึงซากเจดีย์ร้างกลางป่า ขุดลงไปเพียงสามศอก ปลายจอบก็กระทบเข้ากับหีบเหล็กสนิมเขรอะที่ปิดผนึกไว้แน่น!',
    weight: 12,
    oncePerLife: true,
    requirements: { minAge: 20, underworldRoles: ['bandit', 'spy', 'assassin', 'beggar_guild', 'rebel_leader'] },
    choices: [
      {
        id: 'claim_treasure_army',
        label: 'นำไปบำรุงกองกำลังและแจกจ่ายลูกสมุน',
        hint: 'เงิน +18,000 อีแปะ · กำลังพล +30 · เสบียง +25',
        resultText:
          'ขวัญกำลังใจของคนทั้งค่ายพุ่งสูงเสียดฟ้า! ทุกคนต่างเชื่อว่าสวรรค์กำลังเข้าข้างเจ้าอยู่!',
        effect: {
          silver: 18000,
          followers: 30,
          supplies: 25,
          rebellionProgress: 10,
        },
      },
      {
        id: 'keep_personal_wealth',
        label: 'เก็บเข้าคลังส่วนตัวไว้เป็นทุนรอนในอนาคต',
        hint: 'เงิน +28,000 อีแปะ · อธรรม -6',
        resultText:
          'แท่งทองคำโบราณส่องแสงระยับในหีบ เจ้าฝังเก็บไว้อย่างมิดชิดไม่มีผู้ใดล่วงรู้',
        effect: {
          silver: 28000,
          stats: { karma: -6, mind: 6 },
        },
      },
      {
        id: 'share_starving_villages',
        label: 'แอบนำเงินส่วนหนึ่งไปช่วยหมู่บ้านอดอยากรอบป่า',
        hint: 'เงิน +10,000 อีแปะ · ธรรมะ +18 · ใจราษฎร +18',
        resultText:
          'ชาวบ้านเรียกขานเรื่องเล่านี้ว่า "เทพบุตรแห่งป่าเขา" ความศรัทธาต่อเจ้าแผ่กว้างเกินกว่าที่ทางการจะกดไว้ได้!',
        effect: {
          silver: 10000,
          stats: { karma: 18, reputation: 12 },
          peopleSupport: 18,
        },
      },
    ],
  },
  {
    id: 'uw_informant_betrayal',
    category: 'underworld',
    title: 'หนอนบ่อนไส้ในค่ายใต้ดิน!',
    hanzi: '內鬼',
    narrative:
      'คืนนี้ข่าวแผนการเคลื่อนย้ายเสบียงรั่วไหลถึงหูมือปราบอย่างน่าประหลาด! สายตาของลูกสมุนทั้งหมดจับจ้องมาที่เจ้า รอคำสั่งว่าใครคือหนอนบ่อนไส้!',
    weight: 14,
    requirements: { underworldRoles: ['bandit', 'spy', 'assassin', 'rebel_leader'] },
    choices: [
      {
        id: 'deduce_traitor',
        label: 'วางแผนปล่อยข่าวปลอมเพื่อจับคนส่งสารตัวจริง',
        hint: 'ทดสอบปัญญา · กวาดล้างได้โดยไร้ผู้บริสุทธิ์เจ็บตัว',
        resultText: 'เจ้าเรียกคนสนิทสามคนมากระซิบเส้นทางปลอมที่ต่างกันคนละทาง',
        effect: {},
        statCheck: {
          stat: 'intellect',
          difficulty: 52,
          successText:
            'รุ่งเช้าทหารหลวงไปดักรอผิดจุด! ตัวหนอนบ่อนไส้ถูกจับได้คาหนังคาเขา ความเคารพยำเกรงต่อเจ้าในค่ายพุ่งถึงขีดสุด!',
          successEffect: {
            followers: 15,
            rebellionProgress: 8,
            stats: { intellect: 5, charisma: 6 },
          },
          failText:
            'หนอนบ่อนไส้ไหวตัวทันหนีหายเข้าเมืองพร้อมแผนที่บางส่วน',
          failEffect: {
            followers: -10,
            notoriety: 14,
            stats: { mind: -6 },
          },
        },
      },
      {
        id: 'relocate_camp_now',
        label: 'สั่งรื้อค่ายย้ายฐานทัพด่วนในคืนนี้',
        hint: 'เสบียง -10 · ปลอดภัยจากการล้อมจับ',
        resultText:
          'แม้จะเหน็ดเหนื่อยและสูญเสบียงบางส่วน แต่เมื่อทหารหลวงบุกขึ้นมาบนเขาจึงพบเพียงกองเถ้าเย็นชืดเท่านั้น!',
        effect: {
          supplies: -10,
          stats: { mind: 3 },
        },
      },
      {
        id: 'purge_harshly',
        label: 'สั่งลงโทษทุกคนที่ต้องสงสัยเพื่อเชือดไก่ให้ลิงดู',
        hint: 'อธรรม -16 · กำลังพล -15 · หวาดกลัวมากขึ้น',
        resultText:
          'ความโหดเหี้ยมทำให้ไม่มีใครกล้าทรยศอีก ทว่าลูกน้องก็มองเจ้าด้วยความหวาดหวั่นแทนที่จะภักดี',
        effect: {
          followers: -15,
          stats: { karma: -16, mind: -6 },
        },
      },
    ],
  },
  {
    id: 'uw_assassin_guild_test',
    category: 'underworld',
    title: 'บททดสอบเข้าหอเงาโลหิต',
    hanzi: '血閣',
    narrative:
      'ชายสวมหน้ากากทองเหลืองโยนมีดสั้นมาตรงหน้าเจ้า "อยากเป็นนักฆ่าไร้เงา ต้องตัดความลังเลให้ขาดและทดสอบฝีมือกับผู้คุ้มกฎของเราสักกระบวนท่า!"',
    weight: 14,
    requirements: { minAge: 18 },
    choices: [
      {
        id: 'accept_guild_duel',
        label: 'คว้ามีดสั้นรับคำท้าประลอง',
        hint: 'เริ่มมินิเกมประลองยุทธ์',
        resultText: 'เจ้าพลิกข้อมือจับมีดสั้นอย่างมั่นคง สายตานิ่งสงบดั่งเงาในน้ำ!',
        effect: {
          notoriety: 10,
          stats: { karma: -6 },
          triggerMinigame: {
            kind: 'duel',
            contextTitle: 'บททดสอบเข้าหอเงาโลหิต',
          },
        },
      },
      {
        id: 'steal_emblem_stealth',
        label: 'ฉกป้ายทองเหลืองจากเอวเขาขณะก้มคำนับ',
        hint: 'ทดสอบปัญญา · อธรรม -4 · ผ่านแบบเหนือชั้น',
        resultText: 'มือเจ้าไวราวภูตพราย สัมผัสเพียงเสี้ยววินาทีที่เดินสวนกัน',
        effect: {},
        statCheck: {
          stat: 'intellect',
          difficulty: 56,
          successText:
            'ชายหน้ากากอึ้งไปเมื่อเจ้าชูป้ายของเขาขึ้นยิ้มเยาะ "เจ้าผ่านแล้ว... โดยไม่ต้องหลั่งเลือดแม้แต่หยดเดียว!"',
          successEffect: {
            silver: 12000,
            notoriety: 10,
            stats: { intellect: 5, charisma: 4 },
          },
          failText:
            'เขาจับข้อมือเจ้าไว้แน่นแล้วเหวี่ยงล้มกระแทกพื้น "ยังไม่เร็วพอ กลับไปฝึกอีกปี!"',
          failEffect: {
            stats: { health: -10, mind: -6 },
          },
        },
      },
      {
        id: 'refuse_assassin_path',
        label: 'วางมีดลงและปฏิเสธไม่ขอเดินสายโลหิต',
        hint: 'ธรรมะ +6 · จิตใจ +4',
        resultText:
          'เจ้าก้าวออกจากเงามืดกลับสู่แสงตะวัน รู้ตัวดีว่าเส้นทางนี้ไม่ใช่ตัวตนของเจ้า',
        effect: {
          stats: { karma: 6, mind: 4 },
        },
      },
    ],
  },
  {
    id: 'uw_amnesty_imperial_offer',
    category: 'underworld',
    title: 'ราชโองการอภัยโทษและเกลี้ยกล่อม',
    hanzi: '招安',
    narrative:
      'ขันทีผู้ส่งสารชูป้ายทองเข้ามาเจรจาถึงชายป่า "ฝ่าบาททรงเห็นว่าท่านมีฝีมือ... หากยอมวางอาวุธและนำกำลังพลไปปราบโจรอื่น พระองค์จะล้างค่าหัวและมอบตำแหน่งขุนนางให้!"',
    weight: 14,
    requirements: { minNotoriety: 30, minAge: 22 },
    choices: [
      {
        id: 'accept_amnesty',
        label: 'ยอมรับราชโองการล้างประวัติและคืนสู่เส้นทางสว่าง',
        hint: 'ค่าหัว -45 · ธรรมะ +14 · ได้ตำแหน่งและเงิน',
        resultText:
          'ธงดำถูกลดลงและถูกแทนที่ด้วยป้ายอาญาสิทธิ์! แม้พี่น้องเก่าบางคนจะตราหน้าว่าเจ้าขี้ขลาด แต่ครอบครัวเจ้าก็ได้หลุดพ้นจากเงาประหารเสียที',
        effect: {
          notoriety: -45,
          bounty: -20000,
          silver: 12000,
          stats: { karma: 14, reputation: 12, mind: 8 },
          addVendetta: 'พี่น้องเก่าที่แค้นเรื่องรับอภัยโทษ',
        },
      },
      {
        id: 'tear_edict_rebel',
        label: 'ฉีกราชโองการทิ้งกลางอากาศประกาศไม่ยอมก้มหัว',
        hint: 'กำลังพล +45 · ใจราษฎร +16 · กบฏ +16 · ค่าหัวพุ่ง!',
        resultText:
          'เศษผ้าเหลืองปลิวว่อนไปในลม! ลูกน้องนับร้อยคำรามกึกก้อง "ท่านพี่คือวีรบุรุษตัวจริง!" ความแค้นระหว่างเจ้ากับราชสำนักไม่มีวันหวนกลับอีกแล้ว!',
        effect: {
          followers: 45,
          peopleSupport: 16,
          rebellionProgress: 16,
          notoriety: 22,
          bounty: 15000,
          dynastyStability: -8,
          stats: { charisma: 6, karma: -4 },
        },
      },
      {
        id: 'stall_for_time',
        label: 'แกล้งรับฟังอย่างนอบน้อมเพื่อถ่วงเวลาสะสมกำลัง',
        hint: 'เสบียง +25 · ความก้าวหน้ากบฏ +8 · ปัญญา +4',
        resultText:
          'คำหวานซื้อเวลาได้อีกหนึ่งฤดูเต็มๆ ขณะที่ค่ายลับของเจ้ากำลังเติบโตขึ้นอย่างเงียบเชียบ',
        effect: {
          supplies: 25,
          rebellionProgress: 8,
          stats: { intellect: 4 },
        },
      },
    ],
  },
  {
    id: 'uw_underworld_gambling_turf',
    category: 'underworld',
    title: 'ศึกแย่งชิงโรงบ่อนใหญ่ท้ายเมือง',
    hanzi: '爭地盤',
    narrative:
      'แก๊งอันธพาลถิ่นข้างเคียงส่งคนมาทุบโต๊ะโรงบ่อนที่เป็นแหล่งรายได้สำคัญของเจ้า ขู่จะยึดครองทั้งหมดหากไม่จ่ายส่วยครึ่งหนึ่ง!',
    weight: 14,
    requirements: { underworldRoles: ['bandit', 'beggar_guild', 'assassin', 'spy', 'rebel_leader'] },
    choices: [
      {
        id: 'settle_with_dice',
        label: 'ท้าหัวหน้าแก๊งตัดสินกรรมสิทธิ์บนโต๊ะทอยเต๋า!',
        hint: 'เริ่มมินิเกมทอยเต๋าโรงบ่อน',
        resultText: 'เจ้าทุบถุงเงินลงบนโต๊ะ "แพ้ชนะกันที่ลูกเต๋า ไม่ต้องให้เลือดเปื้อนพื้น!"',
        effect: {
          triggerMinigame: {
            kind: 'dice',
            betAmount: 3000,
            contextTitle: 'เดิมพันชิงโรงบ่อนท้ายเมือง',
          },
        },
      },
      {
        id: 'raid_their_turf',
        label: 'นำลูกสมุนบุกถล่มค่ายอีกฝ่ายแบบสายฟ้าแลบ',
        hint: 'เงิน +15,000 อีแปะ · กำลังพล +20 · ค่าหัว +16',
        resultText:
          'คืนนั้นทั้งตรอกท้ายเมืองสะเทือนด้วยเสียงดาบและเสียงโห่ร้อง รุ่งเช้าไม่มีแก๊งไหนกล้าท้าทายอำนาจเจ้าอีก!',
        effect: {
          silver: 15000,
          followers: 20,
          notoriety: 16,
          stats: { martial: 4, karma: -8 },
        },
      },
      {
        id: 'split_territory_peace',
        label: 'เจรจาแบ่งเขตทำมาหากินกันอย่างสันติ',
        hint: 'เงิน +6,000 อีแปะ · ปัญญา +4',
        resultText:
          'เมื่อไม่เสียเลือดเนื้อ ผลกำไรก็ไหลเข้ามาอย่างสม่ำเสมอทั้งสองฝ่าย',
        effect: {
          silver: 6000,
          stats: { intellect: 4, mind: 3 },
        },
      },
    ],
  },
  {
    id: 'uw_midnight_courier_trap',
    category: 'underworld',
    title: 'หีบไม้ปริศนาหน้าประตูยามตีสอง',
    hanzi: '黑貨',
    narrative:
      'คนส่งของลึกลับทิ้งหีบไม้ติดผนึกแดงไว้และรีบควบม้าหนีหายไป ในกระดาษเขียนเพียง "ฝากดูแลสามวัน แล้วจะมีคนมารับพร้อมค่าจ้างงาม... ห้ามเปิดดูเด็ดขาด!"',
    weight: 12,
    requirements: { minAge: 20, underworldRoles: ['bandit', 'spy', 'assassin', 'beggar_guild', 'rebel_leader'] },
    choices: [
      {
        id: 'keep_sealed_collect',
        label: 'เก็บไว้โดยไม่เปิดดูตามสัจจะแห่งโลกมืด',
        hint: 'เงิน +14,000 อีแปะ · เกียรติใต้ดินสูง',
        resultText:
          'สามวันต่อมาชายสวมงอบมารับหีบไปพร้อมวางถุงเงินหนักอึ้งไว้ด้วยความชื่นชม "คนรักษาคำพูดเช่นนี้หาได้ยากยิ่งนัก!"',
        effect: {
          silver: 14000,
          stats: { reputation: 6, mind: 4 },
          peopleSupport: 4,
        },
      },
      {
        id: 'peek_inside_check',
        label: 'แอบแง้มดูเผื่อเป็นกับดักหรือยาพิษ',
        hint: 'ทดสอบปัญญา · รู้ทันความลับข้างใน',
        resultText: 'เจ้าใช้เข็มเงินงัดผนึกอย่างระมัดระวังที่สุด',
        effect: {},
        statCheck: {
          stat: 'intellect',
          difficulty: 52,
          successText:
            'ข้างในเป็นเอกสารลับทางการเมือง! เจ้าปิดผนึกเนียนๆ กลับดังเดิมและถือไพ่ตายลับไว้ในใจโดยไม่มีใครรู้!',
          successEffect: {
            silver: 14000,
            rebellionProgress: 8,
            stats: { intellect: 5 },
          },
          failText:
            'ผนึกซ่อนกลไกเข็มพิษไว้! เจ้าหลบไม่ทันจนโดนเฉี่ยวฝ่ามือรู้สึกแสบร้อนทั่วแขน!',
          failEffect: {
            addCondition: 'gu_poison',
            stats: { health: -12, mind: -6 },
          },
        },
      },
      {
        id: 'dump_in_river',
        label: 'โยนทิ้งลงคลองเพื่อตัดปัญหาทั้งหมด',
        hint: 'จิตใจ +3 · ปลอดภัย',
        resultText:
          'หีบไม้จมดิ่งลงสู่สายน้ำเชี่ยว เงียบหายไปราวไม่เคยเกิดขึ้นมาก่อน',
        effect: {
          stats: { mind: 3 },
        },
      },
    ],
  },
];
