import type { EventDefinition } from '../../types/game';

/**
 * สายเรื่องต่อเนื่องข้ามปีและข้ามรุ่น (16 Story Chains = 32 เหตุการณ์ต่อเนื่อง)
 * ใช้ storyFlags ที่ขึ้นต้นด้วย clan_ และ vendetta_ เพื่อให้สืบทอดถึงลูกหลานได้จริง
 */
export const CHAIN_EVENTS: EventDefinition[] = [
  // 1. บุญคุณหยกเมฆาข้ามรุ่น (clan_)
  {
    id: 'ch_chain_jade_debt_1',
    category: 'chain',
    chainId: 'chain_broken_jade_debt',
    chainStage: 1,
    title: 'หยกเมฆาที่เปื้อนน้ำตา',
    hanzi: '玉緣',
    narrative:
      'บัณฑิตหนุ่มยากจนยืนกอดจี้หยกเมฆาแตกร้าวอยู่หน้าร้านยา เขาขาดเงินเพียงเล็กน้อยเพื่อซื้อยารักษามารดาที่ใกล้สิ้นลม สายตาสิ้นหวังกวาดมองผู้คนที่เดินผ่านไปมาอย่างเร่งรีบ',
    weight: 12,
    oncePerDynasty: true,
    requirements: { minAge: 18, forbiddenFlags: ['clan_jade_debt_stage'] },
    choices: [
      {
        id: 'help_scholar_mother',
        label: 'จ่ายค่ายาให้ทั้งหมดและไม่รับจี้หยกเป็นของจำนำ',
        hint: 'ใช้ 5,000 อีแปะ · ธรรมะ +16 · ผูกบุญคุณข้ามรุ่น!',
        costSilver: 5000,
        resultText:
          'บัณฑิตคุกเข่าโขกศีรษะจนหน้าผากแดงก่ำ "หากตระกูลข้าลืมตาอ้าปากได้เมื่อใด ต่อให้ผ่านไปชั่วรุ่นลูกหลาน ข้าจะตอบแทนบุญคุณนี้ให้จงได้!"',
        effect: {
          stats: { karma: 16, reputation: 8 },
          setFlags: { clan_jade_debt_stage: 'helped' },
        },
      },
      {
        id: 'buy_jade_low_price',
        label: 'ฉวยโอกาสกดราคาซื้อหยกไว้ในราคาถูก',
        hint: 'ได้เงิน +6,000 อีแปะ · อธรรม -12 · ผูกหนี้แค้นข้ามรุ่น!',
        resultText:
          'เขายอมส่งหยกให้ทั้งน้ำตาแห่งความอัปยศ ก่อนเอ่ยเสียงเย็นยะเยือก "วันหน้าอย่าได้เสียใจกับสิ่งที่เจ้าทำในวันนี้!"',
        effect: {
          silver: 6000,
          stats: { karma: -12, reputation: -6 },
          setFlags: { vendetta_jade_debt_stage: 'wronged' },
          addVendetta: 'vendetta_jade_scholar',
        },
      },
    ],
  },
  {
    id: 'ch_chain_jade_debt_2',
    category: 'chain',
    chainId: 'chain_broken_jade_debt',
    chainStage: 2,
    title: 'เงาผู้ตอบแทนบุญคุณหยกเมฆา',
    hanzi: '報恩',
    narrative:
      'ขบวนเกี้ยวราชสำนักหยุดลงหน้าประตูจวน! ชายวัยกลางคนในชุดขุนนางชั้นสูงก้าวลงมาพร้อมจี้หยกเมฆาครึ่งชิ้นและยิ้มอ่อนโยน "ข้าตามหาตระกูลผู้เคยช่วยชีวิตมารดาเมื่อนานมาแล้วจนพบในที่สุด!"',
    weight: 20,
    oncePerDynasty: true,
    requirements: { minAge: 18, requiredFlags: { clan_jade_debt_stage: 'helped' } },
    choices: [
      {
        id: 'accept_jade_heirloom',
        label: 'ประสานมือรับไมตรีและของวิเศษตอบแทนบุญคุณ',
        hint: 'รับของวิเศษจี้หยกขุนนาง · เงิน +15,000 อีแปะ · บารมีตระกูล +8',
        resultText:
          'ขุนนางมอบจี้หยกประจำตำแหน่งและตั๋วเงินให้ด้วยความจริงใจ "บุญคุณเก่าของตระกูลท่าน สวรรค์และข้าไม่เคยลืม!"',
        effect: {
          silver: 15000,
          clanPrestige: 8,
          addHeirloomId: 'jade_pendant_official',
          stats: { reputation: 14, mind: 10 },
          setFlags: { clan_jade_debt_stage: 'resolved' },
        },
      },
      {
        id: 'ask_court_favor',
        label: 'ขอเพียงแรงหนุนในราชสำนักแทนเงินทอง',
        hint: 'ผลงาน +25 · ความโปรดปราน +14 · เกียรติ +16',
        resultText:
          'ขุนนางยิ้มชื่นชมในความมีศักดิ์ศรีของตระกูลเจ้า พร้อมรับปากเป็นเกราะกำบังให้ในท้องพระโรงสืบไป!',
        effect: {
          merit: 25,
          emperorFavor: 14,
          stats: { reputation: 16, karma: 8 },
          clanPrestige: 7,
          setFlags: { clan_jade_debt_stage: 'resolved' },
        },
      },
    ],
  },

  // 2. หนี้เลือดพรรคบัวโลหิต (vendetta_)
  {
    id: 'ch_chain_blood_lotus_1',
    category: 'chain',
    chainId: 'chain_blood_lotus_feud',
    chainStage: 1,
    title: 'กลีบบัวโลหิตหน้าประตูเรือน',
    hanzi: '血蓮',
    narrative:
      'ยามรุ่งสาง เจ้าพบกลีบบัวสีเลือดสดวางเรียงเป็นวงหน้าธรณีประตู พร้อมกระดาษสีดำเขียนว่า "ผู้ขวางทางพรรคบัวโลหิต ต้องคืนด้วยดวงวิญญาณ!"',
    weight: 13,
    oncePerLife: true,
    requirements: { minAge: 20, forbiddenFlags: ['vendetta_blood_lotus_stage'] },
    choices: [
      {
        id: 'hunt_messenger',
        label: 'ไล่ตามเงามือส่งสาส์นเพื่อประกาศศึกตรงๆ',
        hint: 'เริ่มมินิเกมประลองยุทธ์ · ผูกศึกต่อเนื่อง',
        resultText: 'เจ้าพุ่งตัวฝ่าหมอกเช้าออกไปสกัดนักบวชชุดแดงที่ยังไม่ทันลับสายตา!',
        effect: {
          jianghuFame: 8,
          setFlags: { vendetta_blood_lotus_stage: 'hunted' },
          addVendetta: 'vendetta_blood_lotus',
          triggerMinigame: {
            kind: 'duel',
            opponentId: 'opp_blood_priest',
            contextTitle: 'สกัดผู้ส่งสาส์นพรรคบัวโลหิต',
          },
        },
      },
      {
        id: 'investigate_secret_altar',
        label: 'สะกดรอยตามเงียบๆ เพื่อหาที่ตั้งแท่นบูชาลับ',
        hint: 'ทดสอบปัญญา · เตรียมพร้อมรับศึกใหญ่',
        resultText: 'เจ้าซ่อนลมปราณและลอบติดตามกลิ่นกำยานเลือดเข้าไปในป่าทึบ!',
        effect: {},
        statCheck: {
          stat: 'intellect',
          difficulty: 52,
          successText:
            'เจ้าพบทางลับเข้าสู่หอในของพรรคบัวโลหิตแล้ว! โอกาสถอนรากถอนโคนพรรคมารอยู่ในกำมือเจ้า!',
          successEffect: {
            stats: { intellect: 5, reputation: 6 },
            setFlags: { vendetta_blood_lotus_stage: 'hunted' },
            addVendetta: 'vendetta_blood_lotus',
          },
          failText:
            'เจ้าถูกกลิ่นกำยานพิษเล่นงานจนเวียนหัว ต้องถอยหนีออกมาพร้อมความแค้นที่ยังค้างคา',
          failEffect: {
            stats: { health: -10, mind: -6 },
            setFlags: { vendetta_blood_lotus_stage: 'hunted' },
            addVendetta: 'vendetta_blood_lotus',
          },
        },
      },
    ],
  },
  {
    id: 'ch_chain_blood_lotus_2',
    category: 'chain',
    chainId: 'chain_blood_lotus_feud',
    chainStage: 2,
    title: 'ราตรีตัดสินกับประมุขบัวโลหิต',
    hanzi: '滅魔',
    narrative:
      'คบเพลิงแดงสว่างวาบกลางหุบเขามรณะ ประมุขพรรคบัวโลหิตก้าวออกมาจากม่านหมอกพร้อมแรงกดดันอันน่าสะพรึงกลัว "หนี้เลือดระหว่างตระกูลเจ้ากับพรรคข้า... คืนนี้จบสิ้นกันที่นี่!"',
    dangerWarning: 'ศึกตัดสินระดับยอดฝีมือ! พ่ายแพ้อาจบาดเจ็บสาหัส!',
    weight: 18,
    oncePerDynasty: true,
    requirements: { minAge: 20, requiredFlags: { vendetta_blood_lotus_stage: 'hunted' } },
    choices: [
      {
        id: 'duel_blood_master',
        label: 'ชักกระบี่ดวลตัดสินกับประมุขบัวโลหิต!',
        hint: 'เริ่มมินิเกมประลองกับประมุขมาร',
        resultText: 'เจ้าคำรามก้องปลดปล่อยลมปราณทั้งหมดพุ่งเข้าใส่ศัตรูตลอดกาล!',
        effect: {
          jianghuFame: 18,
          removeVendetta: 'vendetta_blood_lotus',
          setFlags: { vendetta_blood_lotus_stage: 'resolved', clan_defeated_blood_lotus: true },
          triggerMinigame: {
            kind: 'duel',
            opponentId: 'opp_blood_master',
            contextTitle: 'มหาศึกตัดสินกับประมุขบัวโลหิต',
          },
        },
      },
      {
        id: 'seize_forbidden_secret',
        label: 'ฉกคัมภีร์ต้องห้ามท่ามกลางความโกลาหลแล้วหลบหนี',
        hint: 'รับวิชาต้องห้ามพรรคบัวโลหิต · เสี่ยงธาตุไฟเข้าแทรก',
        resultText:
          'เจ้าโยนผงควันระเบิดแท่นบูชาแล้วคว้าม้วนคัมภีร์สีเลือดออกมาได้สำเร็จ!',
        effect: {
          addManualId: 'blood_lotus_forbidden',
          addCondition: 'qi_deviation',
          stats: { karma: -10, martial: 6 },
          setFlags: { vendetta_blood_lotus_stage: 'resolved' },
        },
      },
    ],
  },

  // 3. สัญญากระบี่ใต้สายฝน (clan_)
  {
    id: 'ch_chain_swordsman_promise_1',
    category: 'chain',
    chainId: 'chain_swordsman_promise',
    chainStage: 1,
    title: 'เหรียญหยกจากจอมยุทธ์ในสายฝน',
    hanzi: '劍諾',
    narrative:
      'จอมยุทธ์พเนจรยื่นเหรียญหยกเย็นเฉียบให้ "สิบปีหรือชั่วรุ่นลูกหลานก็ได้ หากวันใดตระกูลเจ้ายังถือสัจจะ จงนำเหรียญนี้ไปหาข้าที่ศาลาเมฆเขียว!"',
    weight: 12,
    oncePerDynasty: true,
    requirements: { minAge: 16, forbiddenFlags: ['clan_sword_promise_stage'] },
    choices: [
      {
        id: 'keep_oath_clean',
        label: 'รับเหรียญหยกด้วยสองมือและสาบานรักษาสัจจะ',
        hint: 'ธรรมะ +10 · วรยุทธ์ +4 · เปิดสายเรื่องข้ามรุ่น',
        resultText:
          'รอยยิ้มบางๆ ปรากฏใต้ปีกหมวกไม้ไผ่ ก่อนร่างนั้นจะกลืนหายไปกับสายฝนที่โปรยปราย',
        effect: {
          stats: { karma: 10, martial: 4 },
          setFlags: { clan_sword_promise_stage: 'promised' },
        },
      },
      {
        id: 'pawn_token_instead',
        label: 'แอบขายเหรียญหยกแลกเงินสดใช้ก่อน',
        hint: 'เงิน +8,000 อีแปะ · อธรรม -8 · ปิดวาสนา',
        resultText:
          'เงินก้อนโตอยู่ในมือแล้ว แต่เมื่อหันมองสายฝนอีกครากลับรู้สึกเหมือนเพิ่งเสียสิ่งล้ำค่าไปตลอดกาล',
        effect: {
          silver: 8000,
          stats: { karma: -8 },
          setFlags: { clan_sword_promise_stage: 'broken' },
        },
      },
    ],
  },
  {
    id: 'ch_chain_swordsman_promise_2',
    category: 'chain',
    chainId: 'chain_swordsman_promise',
    chainStage: 2,
    title: 'พบพานอีกครั้ง ณ ศาลาเมฆเขียว',
    hanzi: '青雲',
    narrative:
      'เหนือสันเขาสีคราม ยอดฝีมือผมดอกเลานั่งลับกระบี่หยกอยู่หน้าศาลาร้าง เมื่อเห็นเหรียญหยกประจำตระกูลเจ้า แววตาคมกริบก็เปล่งประกายอบอุ่น "ในที่สุดทายาทแห่งสัจจะก็มาถึง!"',
    weight: 18,
    oncePerDynasty: true,
    requirements: { minAge: 18, requiredFlags: { clan_sword_promise_stage: 'promised' } },
    choices: [
      {
        id: 'receive_sword_manual',
        label: 'ขอรับการถ่ายทอดเคล็ดกระบี่ชิงหยุน',
        hint: 'รับเคล็ดวิชาชิงหยุน · วรยุทธ์ +8 · ลมปราณ +25',
        resultText:
          'เพลงกระบี่อันพริ้วไหวดุจเมฆลอยถูกถ่ายทอดให้เจ้าจนหมดสิ้นในเจ็ดราตรี!',
        effect: {
          addManualId: 'qingyun_three_forms',
          qiProgress: 25,
          stats: { martial: 8, mind: 6 },
          jianghuFame: 12,
          setFlags: { clan_sword_promise_stage: 'resolved' },
        },
      },
      {
        id: 'receive_jade_sword',
        label: 'รับกระบี่หยกชิงหยุนเป็นสมบัติสืบทอดตระกูล',
        hint: 'รับของวิเศษกระบี่หยก · บารมีตระกูล +8',
        resultText:
          'เสียงกระบี่ครางใสกังวานเมื่อเจ้าชักออกจากฝัก! มันกลายเป็นสมบัติวิเศษที่ปกปักษ์ตระกูลสืบไป!',
        effect: {
          addHeirloomId: 'qingyun_jade_sword',
          clanPrestige: 8,
          stats: { reputation: 12, martial: 5 },
          setFlags: { clan_sword_promise_stage: 'resolved' },
        },
      },
    ],
  },

  // 4. สมุดบัญชีเลือดแห่งราชสำนัก (clan_)
  {
    id: 'ch_chain_secret_ledger_1',
    category: 'chain',
    chainId: 'chain_imperial_secret_ledger',
    chainStage: 1,
    title: 'เศษกระดาษเปื้อนหมึกจากคลังหลวง',
    hanzi: '密帳',
    narrative:
      'เจ้าพบแผ่นบัญชีครึ่งหน้าหล่นจากรถม้าขุนนางใหญ่ ตัวเลขภาษีที่หายไปมีมูลค่ามหาศาลจนสามารถพลิกเก้าอี้ทั้งราชสำนักได้!',
    weight: 12,
    oncePerDynasty: true,
    requirements: { minAge: 20, forbiddenFlags: ['clan_ledger_stage'] },
    choices: [
      {
        id: 'trace_full_ledger',
        label: 'เก็บไว้สืบหาส่วนที่เหลือเพื่อผดุงธรรม',
        hint: 'ปัญญา +5 · ธรรมะ +8 · เปิดสายเรื่องราชสำนัก',
        resultText:
          'เจ้าซ่อนเศษกระดาษไว้ใต้พื้นห้อง รอคอยจังหวะที่สมุดเล่มเต็มจะปรากฏตัว',
        effect: {
          stats: { intellect: 5, karma: 8 },
          setFlags: { clan_ledger_stage: 'searching' },
        },
      },
      {
        id: 'sell_ledger_scrap',
        label: 'แอบขายคืนให้เจ้าของรถม้าแลกเงินปิดปาก',
        hint: 'เงิน +14,000 อีแปะ · อธรรม -10',
        resultText:
          'มือที่สั่นเทาของอีกฝ่ายรีบฉกกระดาษไปเผาทิ้งพร้อมโยนตั๋วเงินให้เจ้าทันที!',
        effect: {
          silver: 14000,
          stats: { karma: -10 },
          setFlags: { clan_ledger_stage: 'sold' },
        },
      },
    ],
  },
  {
    id: 'ch_chain_secret_ledger_2',
    category: 'chain',
    chainId: 'chain_imperial_secret_ledger',
    chainStage: 2,
    title: 'เปิดโปงมหากาพย์ทุจริตหน้าพระพักตร์',
    hanzi: '金旨',
    narrative:
      'ในที่สุดหลักฐานอีกครึ่งก็ตกมาอยู่ในมือตระกูลเจ้า! เมื่อประกบเข้าด้วยกัน รายชื่อผู้สมรู้ร่วมคิดก็ชัดแจ้งราวกลางวันแสกๆ!',
    weight: 18,
    oncePerDynasty: true,
    requirements: { minAge: 20, requiredFlags: { clan_ledger_stage: 'searching' } },
    choices: [
      {
        id: 'submit_to_emperor',
        label: 'ถวายฎีกาเปิดโปงเพื่อชำระความสกปรกในราชสำนัก',
        hint: 'รับราชโองการทองคำ · ผลงาน +30 · ความโปรดปราน +20',
        resultText:
          'โอรสสวรรค์ทรงกริ้วจนสั่งล้างบางกลุ่มทุจริตและพระราชทานราชโองการทองคำให้เป็นเกียรติแก่ตระกูลเจ้าสืบไป!',
        effect: {
          addHeirloomId: 'golden_edict_scroll',
          merit: 30,
          emperorFavor: 20,
          clanPrestige: 10,
          stats: { karma: 18, reputation: 20 },
          setFlags: { clan_ledger_stage: 'resolved' },
        },
      },
      {
        id: 'negotiate_massive_payout',
        label: 'บีบให้กลุ่มขุนนางจ่ายค่าชดเชยคืนคลังและให้เจ้าบางส่วน',
        hint: 'เงิน +26,000 อีแปะ · บารมี +6 · อธรรม -4',
        resultText:
          'พายุเงียบลงอย่างลึกลับ เงินก้อนมหึมาไหลเข้าคลังและกระเป๋าเจ้าพร้อมกับอำนาจต่อรองอันไร้ผู้กล้าแตะต้อง!',
        effect: {
          silver: 26000,
          stats: { charisma: 6, karma: -4 },
          setFlags: { clan_ledger_stage: 'resolved' },
        },
      },
    ],
  },

  // 5. ป้ายไผ่ทองพรรคกระยาจก (clan_)
  {
    id: 'ch_chain_beggar_token_1',
    category: 'chain',
    chainId: 'chain_beggar_golden_token',
    chainStage: 1,
    title: 'ขอทานตาบอดกับไม้ไผ่สีคราม',
    hanzi: '竹杖',
    narrative:
      'ขอทานชราถูกคนรับใช้จวนใหญ่ซ้อมจนสลบข้างถนน ทุกคนเดินหนีด้วยความรังเกียจเพราะกลัวจะไปขัดใจคนมีอำนาจ',
    weight: 12,
    oncePerDynasty: true,
    requirements: { minAge: 16, forbiddenFlags: ['clan_beggar_arc'] },
    choices: [
      {
        id: 'save_old_beggar',
        label: 'ประคองไปทำแผลและจ่ายค่ายาให้ทั้งหมด',
        hint: 'ใช้ 3,000 อีแปะ · ธรรมะ +14 · เปิดวาสนาพรรคกระยาจก',
        costSilver: 3000,
        resultText:
          'ขอทานชราลืมตาขึ้นมอบป้ายไม้ไผ่ผูกด้ายแดง "ถือสิ่งนี้ไว้... เมื่อใดตระกูลเจ้าตกต่ำ คนนับหมื่นใต้ฟ้าจะยื่นมือมาอุ้ม!"',
        effect: {
          stats: { karma: 14, reputation: 8 },
          peopleSupport: 8,
          setFlags: { clan_beggar_arc: 'ally' },
        },
      },
      {
        id: 'walk_away_cold',
        label: 'ไม่ยุ่งเกี่ยวเพื่อรักษาเสื้อผ้าและหน้าตาตนเอง',
        hint: 'อธรรม -5 · ปิดวาสนา',
        resultText:
          'เจ้าเร่งฝีเท้าเดินผ่านไปอย่างเย็นชา',
        effect: {
          stats: { karma: -5 },
          setFlags: { clan_beggar_arc: 'ignored' },
        },
      },
    ],
  },
  {
    id: 'ch_chain_beggar_token_2',
    category: 'chain',
    chainId: 'chain_beggar_golden_token',
    chainStage: 2,
    title: 'ชุมนุมขอทานใหญ่ตอบแทนน้ำใจ',
    hanzi: '鐵掌',
    narrative:
      'ค่ำคืนหนึ่งขอทานนับสิบมาคุกเข่าอย่างสงบหน้าประตูจวน หัวหน้าพรรคกระยาจกยิ้มกว้างถือไหสุรา "คำสาบานในวันนั้น พี่น้องพรรคกระยาจกไม่เคยลืม!"',
    weight: 18,
    oncePerDynasty: true,
    requirements: { minAge: 18, requiredFlags: { clan_beggar_arc: 'ally' } },
    choices: [
      {
        id: 'learn_beggars_palm',
        label: 'ขอเรียนรู้เพลงฝ่ามือเหล็กพรรคกระยาจก',
        hint: 'รับเคล็ดวิชาฝ่ามือเหล็ก · วรยุทธ์ +8 · ลมปราณ +22',
        resultText:
          'เสียงลมกระแทกฝ่ามือดังก้องลานบ้านตลอดคืน ทักษะอันดุดันไร้ปรานีถูกถ่ายทอดสู่เจ้าอย่างสมบูรณ์!',
        effect: {
          addManualId: 'beggars_iron_palm',
          qiProgress: 22,
          stats: { martial: 8, reputation: 8 },
          jianghuFame: 10,
          setFlags: { clan_beggar_arc: 'resolved' },
        },
      },
      {
        id: 'mobilize_beggar_network',
        label: 'ขอเครือข่ายข่าวสารและกำลังพลหนุนหลัง',
        hint: 'กำลังพล +50 · ใจราษฎร +18 · เงิน +8,000 อีแปะ',
        resultText:
          'ดวงตาและใบหูของขอทานทั่วแคว้นกลายเป็นเครือข่ายอันแข็งแกร่งที่สุดให้ตระกูลเจ้า!',
        effect: {
          followers: 50,
          peopleSupport: 18,
          silver: 8000,
          setFlags: { clan_beggar_arc: 'resolved' },
        },
      },
    ],
  },

  // 6. เสียงกระซิบจากคัมภีร์ต้องห้าม
  {
    id: 'ch_chain_forbidden_sutra_1',
    category: 'chain',
    chainId: 'chain_forbidden_sutra_echo',
    chainStage: 1,
    title: 'ห่วงคำสาปของอักษรเลือด',
    hanzi: '邪書',
    narrative:
      'เจ้าฝันร้ายติดต่อกันเจ็ดคืนเห็นเงาจอมมารยื่นคัมภีร์โบราณสีหม่นให้ "พลังอันยิ่งใหญ่ต้องแลกด้วยสิ่งใด เจ้ากล้าพอหรือไม่?"',
    weight: 11,
    oncePerLife: true,
    requirements: { minAge: 20, minQiRealm: 1, forbiddenFlags: ['forbidden_sutra_stage'] },
    choices: [
      {
        id: 'seek_sutra_secret',
        label: 'ออกตามหาคัมภีร์นั้นเพื่อเข้าใจแก่นแท้พลัง',
        hint: 'วรยุทธ์ +5 · อธรรม -6 · เริ่มบททดสอบจิตใจ',
        resultText:
          'เจ้าตื่นขึ้นพร้อมเหงื่อเย็นท่วมกายและตัดสินใจออกตามหาความจริงของนิมิตนี้',
        effect: {
          stats: { martial: 5, karma: -6 },
          setFlags: { forbidden_sutra_stage: 'awakened' },
        },
      },
      {
        id: 'pray_purify_mind',
        label: 'จุดธูปสวดมนต์ล้างนิมิตมารให้สิ้น',
        hint: 'ธรรมะ +10 · จิตใจ +8',
        resultText:
          'เสียงสวดแผ่วเบาสงบใจเจ้าได้ทันท่วงที นิมิตมืดค่อยๆ จางหายไปในควันธูป',
        effect: {
          stats: { karma: 10, mind: 8 },
          setFlags: { forbidden_sutra_stage: 'purified' },
        },
      },
    ],
  },
  {
    id: 'ch_chain_forbidden_sutra_2',
    category: 'chain',
    chainId: 'chain_forbidden_sutra_echo',
    chainStage: 2,
    title: 'ลานธรรมะและคมดาบมาร',
    hanzi: '伏魔',
    narrative:
      'ณ เจดีย์ร้างกลางยอดเขา เสียงสวดวัชรสูตรปะทะกับเสียงหัวเราะมารก้องกังวานในจิต! เจ้าต้องตัดสินใจครั้งสุดท้ายว่าจะเดินสายสว่างหรือเงามืด!',
    weight: 18,
    oncePerLife: true,
    requirements: { minAge: 20, requiredFlags: { forbidden_sutra_stage: 'awakened' } },
    choices: [
      {
        id: 'purify_vajra_sutra',
        label: 'ข่มมารในใจรับพลังแห่งคัมภีร์วัชรบัว',
        hint: 'รับเคล็ดวิชาวัชรบัว · ธรรมะ +18 · หายจากมารในใจ',
        resultText:
          'แสงสีทองนวลผุดขึ้นกลางจิตใจ ล้างเงามืดให้สลายหายไปและปลุกพลังอันศักดิ์สิทธิ์บริสุทธิ์!',
        effect: {
          addManualId: 'vajra_lotus_sutra',
          cureCondition: 'heart_demon',
          stats: { karma: 18, mind: 14, health: 8 },
          qiProgress: 26,
          setFlags: { forbidden_sutra_stage: 'resolved' },
        },
      },
      {
        id: 'embrace_nether_power',
        label: 'กลืนกินพลังมารทั้งหมดเพื่อก้าวข้ามขีดจำกัด!',
        hint: 'รับเคล็ดวิชามืด · วรยุทธ์ +10 · อธรรม -18',
        resultText:
          'ไอเย็นสีดำหมุนวนรอบกายเจ้า พลังอำนาจอันน่าสะพรึงกลัวก่อตัวขึ้นพร้อมเสียงครวญจากความมืด!',
        effect: {
          addManualId: 'nether_breath_manual',
          stats: { martial: 10, karma: -18 },
          qiProgress: 30,
          setFlags: { forbidden_sutra_stage: 'resolved' },
        },
      },
    ],
  },

  // 7. ไฟแค้นทายาทที่ถูกตัดมรดก (vendetta_)
  {
    id: 'ch_chain_bitter_will_1',
    category: 'chain',
    chainId: 'chain_disinherited_heir_war',
    chainStage: 1,
    title: 'เสียงสาบานจากพี่น้องที่ถูกลืม',
    hanzi: '分家',
    narrative:
      'หลังการอ่านพินัยกรรมในรุ่นก่อน ญาติผู้ถูกตัดส่วนแบ่งหอบเสื้อผ้าออกจากประตูบ้านในคืนฝนตก ทิ้งคำสาบานว่าจะกลับมาทวงทุกอย่างคืน!',
    weight: 14,
    oncePerDynasty: true,
    requirements: { minAge: 18, requiredFlags: { vendetta_heir_bitter_will: true } },
    choices: [
      {
        id: 'send_peace_silver',
        label: 'ส่งเงินแบ่งปันให้ลับๆ หวังดับไฟแค้นสายเลือด',
        hint: 'ใช้ 10,000 อีแปะ · ธรรมะ +14 · ลองไกล่เกลี่ย',
        costSilver: 10000,
        resultText:
          'เจ้าส่งหีบเงินไปพร้อมจดหมายอ่อนน้อม รอดูว่าอีกฝ่ายจะยอมวางความแค้นลงหรือไม่',
        effect: {
          stats: { karma: 14, filial: 10 },
          clearFlags: ['vendetta_heir_bitter_will'],
          setFlags: { clan_healed_will_rift: true },
        },
      },
      {
        id: 'prepare_for_feud',
        label: 'เชิดหน้าเตรียมกองกำลังป้องกันตระกูลไม่หวั่นคำขู่',
        hint: 'วรยุทธ์ +4 · บารมี +4 · เตรียมศึกตัดสิน',
        resultText:
          'ผู้มีสิทธิ์ครองมรดกย่อมไม่ยอมก้มหัวให้คำข่มขู่ เจ้าเริ่มเตรียมพร้อมรับการกลับมาของคู่ปรับสายเลือด!',
        effect: {
          stats: { martial: 4, charisma: 4 },
          setFlags: { vendetta_heir_battle_ready: true },
        },
      },
    ],
  },
  {
    id: 'ch_chain_bitter_will_2',
    category: 'chain',
    chainId: 'chain_disinherited_heir_war',
    chainStage: 2,
    title: 'ศึกสายเลือดหน้าหอบรรพชน',
    hanzi: '骨肉戰',
    narrative:
      'ญาติผู้แตกคอในอดีตกลับมาพร้อมพรรคพวกและฝีมือดุดันระดับแม่ทัพชายแดน! "วันนี้มาตัดสินกันให้ชัด ว่าใครคู่ควรกับแซ่ของตระกูลนี้!"',
    weight: 18,
    oncePerDynasty: true,
    requirements: { minAge: 20, requiredFlags: { vendetta_heir_battle_ready: true } },
    choices: [
      {
        id: 'duel_bitter_heir',
        label: 'รับคำท้าประลองต่อหน้าป้ายบรรพชน!',
        hint: 'เริ่มมินิเกมประลองยุทธ์',
        resultText: 'เจ้าชักกระบี่ขึ้นกลางลานหอบรรพชน ท่ามกลางสายตาตระกูลทั้งหมด!',
        effect: {
          clanPrestige: 8,
          clearFlags: ['vendetta_heir_battle_ready', 'vendetta_heir_bitter_will'],
          triggerMinigame: {
            kind: 'duel',
            opponentId: 'opp_frontier_champion',
            contextTitle: 'ตัดสินสายเลือดหน้าหอบรรพชน',
          },
        },
      },
      {
        id: 'offer_co_leadership',
        label: 'ยื่นข้อเสนอแบ่งอำนาจบริหารกิจการร่วมกัน',
        hint: 'ธรรมะ +10 · บารมีตระกูล +6 · ยุติความแค้น',
        resultText:
          'คำชักชวนอย่างจริงใจทำให้ดาบในมืออีกฝ่ายลดต่ำลง น้ำตาของความโล่งใจไหลรินต่อหน้าบรรพบุรุษ!',
        effect: {
          stats: { karma: 10, filial: 10, mind: 8 },
          clanPrestige: 6,
          clearFlags: ['vendetta_heir_battle_ready', 'vendetta_heir_bitter_will'],
        },
      },
    ],
  },

  // 8. ตำนานขุนนางสตรีใต้หน้ากากชาย
  {
    id: 'ch_chain_disguise_legend_1',
    category: 'chain',
    chainId: 'chain_disguised_general_legend',
    chainStage: 1,
    title: 'สตรีในชุดขุนนางผู้สร้างผลงานเลื่องลือ',
    hanzi: '木蘭',
    narrative:
      'ผลงานอันโดดเด่นของเจ้าในราชสำนักสั่นสะเทือนทั่วเมืองหลวง กระทั่งโอรสสวรรค์ทรงเริ่มสงสัยในท่าทีละเอียดอ่อนอันแตกต่างจากขุนนางทั่วไป!',
    weight: 18,
    oncePerLife: true,
    requirements: { gender: 'female', isDisguised: true, hasOffice: true, forbiddenFlags: ['disguise_legend_stage'] },
    choices: [
      {
        id: 'keep_perfect_act',
        label: 'ยืนหยัดแสดงผลงานให้ไร้ที่ติจนไม่มีใครกล้าสงสัย',
        hint: 'ผลงาน +18 · ปัญญา +4 · เปิดฉากใหญ่',
        resultText:
          'ชื่อเสียงความสามารถของเจ้าสูงเสียดฟ้า เตรียมพร้อมรับบททดสอบครั้งประวัติศาสตร์!',
        effect: {
          merit: 18,
          stats: { intellect: 4 },
          setFlags: { disguise_legend_stage: 'risen' },
        },
      },
      {
        id: 'lower_profile_safe',
        label: 'ผ่อนบทบาทลดความเสี่ยงความลับแตก',
        hint: 'ความเสี่ยงปลอมตัว -18 · ปลอดภัย',
        resultText:
          'เจ้าเก็บคมพู่กันและทำงานเงียบๆ ลดสายตาที่จับจ้องลงไปได้มาก',
        effect: {
          disguiseRisk: -18,
          stats: { mind: 4 },
        },
      },
    ],
  },
  {
    id: 'ch_chain_disguise_legend_2',
    category: 'chain',
    chainId: 'chain_disguised_general_legend',
    chainStage: 2,
    title: 'ถอดกวานเผยโฉมต่อหน้าโอรสสวรรค์!',
    hanzi: '鳳冠',
    narrative:
      'ในที่สุดความจริงก็ถูกนำขึ้นทูลหน้าพระพักตร์! ขุนนางอนุรักษ์นิยมต่างตะโกนให้ลงโทษประหาร ทว่าโอรสสวรรค์กลับทอดพระเนตรผลงานของเจ้าแล้วเงียบไปนาน...',
    weight: 22,
    oncePerLife: true,
    requirements: { gender: 'female', requiredFlags: { disguise_legend_stage: 'risen' } },
    choices: [
      {
        id: 'stand_proud_female',
        label: 'คุกเข่าหลังตรงเอ่ยว่า "สตรีหรือบุรุษก็รักแผ่นดินนี้เท่ากัน!"',
        hint: 'รับปิ่นหงส์ทอง · เกียรติ +24 · บารมีตระกูล +10!',
        resultText:
          'ทั่วท้องพระโรงเงียบกริบก่อนโอรสสวรรค์ทรงพระสรวลก้อง "แผ่นดินนี้ควรให้ค่าที่ปัญญา หาใช่แค่เครื่องแต่งกายไม่!" ทรงพระราชทานปิ่นหงส์ทองยกย่องชั่วกาลนาน!',
        effect: {
          addHeirloomId: 'phoenix_hairpin',
          emperorFavor: 24,
          clanPrestige: 10,
          stats: { reputation: 24, charisma: 10, mind: 14 },
          exposeDisguise: true,
          setFlags: { disguise_legend_stage: 'legend', clan_female_hero_legend: true },
        },
      },
      {
        id: 'retire_as_legend',
        label: 'กราบทูลขอวางตำแหน่งกลับไปเป็นตำนานอย่างสง่างาม',
        hint: 'เลิกปลอมตัว · ปลอดภัย · จิตใจ +16',
        resultText:
          'เรื่องราวของเจ้าถูกนักเล่านิทานขับขานไปทั่วร้านน้ำชาทั่วแคว้นอย่างงดงามตราบนานเท่านาน!',
        effect: {
          exposeDisguise: true,
          stats: { mind: 16, reputation: 18 },
          setFlags: { disguise_legend_stage: 'legend' },
        },
      },
    ],
  },

  // 9. เส้นทางลับสายไหมหมื่นลี้ (clan_)
  {
    id: 'ch_chain_ghost_route_1',
    category: 'chain',
    chainId: 'chain_caravan_ghost_route',
    chainStage: 1,
    title: 'แผนที่ทางน้ำสายเก่าเจียงหนาน',
    hanzi: '絲路',
    narrative:
      'กัปตันเรือชราที่ใกล้เกษียณเสนอขายแผนที่เส้นทางน้ำลัดผ่านหมอกซึ่งหลบเลี่ยงทั้งพายุและด่านภาษีโหดได้หมดสิ้น!',
    weight: 13,
    oncePerDynasty: true,
    requirements: { minAge: 20, minSilver: 6000, forbiddenFlags: ['clan_silk_route_stage'] },
    choices: [
      {
        id: 'invest_map',
        label: 'ซื้อแผนที่และเริ่มเปิดทางสายไหมลับของตระกูล',
        hint: 'ใช้ 6,000 อีแปะ · เปิดวาสนาคฤหาสน์เจียงหนาน!',
        costSilver: 6000,
        resultText:
          'เส้นทางการค้าเก่าค่อยๆ ถูกฟื้นฟูขึ้นทีละด่าน ผลกำไรเริ่มเติบโตอย่างเงียบเชียบ!',
        effect: {
          stats: { intellect: 5 },
          setFlags: { clan_silk_route_stage: 'mapped' },
        },
      },
      {
        id: 'skip_map',
        label: 'เกรงเป็นแผนที่ปลอม จึงไม่เสี่ยงลงทุน',
        hint: 'ประหยัดเงิน',
        resultText:
          'กัปตันชราพยักหน้ายิ้มบางๆ ก่อนเก็บแผนที่กลับเข้าอกเสื้อไป',
        effect: {
          stats: { mind: 1 },
        },
      },
    ],
  },
  {
    id: 'ch_chain_ghost_route_2',
    category: 'chain',
    chainId: 'chain_caravan_ghost_route',
    chainStage: 2,
    title: 'ผลิดอกออกผลแห่งอาณาจักรการค้า',
    hanzi: '富甲',
    narrative:
      'เส้นทางลับสายไหมที่บุกเบิกไว้เริ่มสร้างกำไรมหาศาล! นายท่าเมืองเจียงหนานนำโฉนดที่ดินผืนทองริมคลองมามอบให้ตระกูลเจ้าเพื่อผูกมิตรระยะยาว!',
    weight: 18,
    oncePerDynasty: true,
    requirements: { minAge: 20, requiredFlags: { clan_silk_route_stage: 'mapped' } },
    choices: [
      {
        id: 'claim_estate_deed',
        label: 'รับโฉนดที่ดินเจียงหนานเป็นสมบัติตระกูล',
        hint: 'รับของวิเศษโฉนดเจียงหนาน · เงิน +22,000 อีแปะ!',
        resultText:
          'มรดกการค้าของตระกูลมั่นคงดุจขุนเขาไปอีกหลายชั่วอายุคน!',
        effect: {
          addHeirloomId: 'jiangnan_estate_deed',
          silver: 22000,
          clanPrestige: 8,
          stats: { reputation: 12, mind: 10 },
          setFlags: { clan_silk_route_stage: 'resolved' },
        },
      },
    ],
  },

  // 10. เข็มเงินแห่งหมอเทวดา (clan_)
  {
    id: 'ch_chain_physician_1',
    category: 'chain',
    chainId: 'chain_physician_lineage',
    chainStage: 1,
    title: 'หมอยาจรจัดริมสะพานหิน',
    hanzi: '仁醫',
    narrative:
      'หมอชราผู้ยากไร้กำลังหมดลมกลางทางเพราะไม่มีเงินซื้อสมุนไพรรักษาตัวเอง แม้ทั้งชีวิตเขาจะเคยช่วยชีวิตชาวบ้านมามากมายก็ตาม',
    weight: 12,
    oncePerDynasty: true,
    requirements: { minAge: 18, forbiddenFlags: ['clan_physician_stage'] },
    choices: [
      {
        id: 'save_old_physician',
        label: 'พาไปรักษาและออกเงินซื้อสมุนไพรให้จนหายดี',
        hint: 'ใช้ 4,500 อีแปะ · ธรรมะ +16 · ผูกวาสนาวิชาแพทย์',
        costSilver: 4500,
        resultText:
          'หมอชราฟื้นขึ้นมาจับมือเจ้าแน่น "ตระกูลท่านมีหัวใจของหมอเทวดา ข้าจะฝากวิชาและสมบัติทั้งหมดไว้ให้!"',
        effect: {
          stats: { karma: 16, health: 4 },
          setFlags: { clan_physician_stage: 'saved' },
        },
      },
      {
        id: 'leave_small_coin',
        label: 'วางอีแปะไว้เล็กน้อยแล้วเดินจากไป',
        hint: 'ธรรมะ +4',
        resultText: 'เจ้าช่วยเท่าที่พอช่วยได้โดยไม่หยุดเดินทาง',
        effect: { stats: { karma: 4 } },
      },
    ],
  },
  {
    id: 'ch_chain_physician_2',
    category: 'chain',
    chainId: 'chain_physician_lineage',
    chainStage: 2,
    title: 'มรดกชุดเข็มเงินล้างพิษ',
    hanzi: '銀針',
    narrative:
      'ศิษย์ของหมอชราเดินทางมาถึงหน้าจวน พร้อมกล่องไม้แกะสลักบรรจุเข็มเงินและตำราล้างชีพจรตามคำสั่งเสียของอาจารย์!',
    weight: 18,
    oncePerDynasty: true,
    requirements: { minAge: 18, requiredFlags: { clan_physician_stage: 'saved' } },
    choices: [
      {
        id: 'accept_medical_legacy',
        label: 'รับชุดเข็มเงินและตำราชีพจรไว้สืบสานต่อ',
        hint: 'รับเข็มเงิน + ตำราชีพจร · รักษาพิษกู่ได้ทันที!',
        resultText:
          'ความเจ็บป่วยและพิษร้ายทั้งหลายมิอาจคุกคามตระกูลเจ้าได้ง่ายดายอีกต่อไป!',
        effect: {
          addHeirloomId: 'silver_acupuncture_kit',
          addManualId: 'deep_ocean_breathing',
          cureCondition: 'gu_poison',
          stats: { health: 12, intellect: 5 },
          clanPrestige: 6,
          setFlags: { clan_physician_stage: 'resolved' },
        },
      },
    ],
  },

  // 11. สาบานร่วมชะตาในคุกหลวง (clan_)
  {
    id: 'ch_chain_prison_bond_1',
    category: 'chain',
    chainId: 'chain_prison_sworn_brother',
    chainStage: 1,
    title: 'เงาสหายในหอขังมืด',
    hanzi: '獄友',
    narrative:
      'ชายหนุ่มแววตาเฉียบคมที่ถูกขังอยู่ข้างๆ ถูกจับมาอย่างไม่เป็นธรรม เขาขอแบ่งน้ำดื่มเพียงครึ่งขันเพื่อประทังชีวิตในคืนหนาวเหน็บ',
    weight: 12,
    oncePerDynasty: true,
    requirements: { minAge: 18, forbiddenFlags: ['clan_prison_bond_stage'] },
    choices: [
      {
        id: 'help_unjust_prisoner',
        label: 'ช่วยแบ่งปันอาหารและวิ่งเต้นให้เขาพ้นผิด',
        hint: 'ใช้ 5,000 อีแปะ · ธรรมะ +12 · ผูกสหายสายเงา',
        costSilver: 5000,
        resultText:
          'เมื่อประตูคุกเปิดออก เขาหันมาโค้งให้เจ้า "ชีวิตนี้เป็นของตระกูลท่านแล้ว!"',
        effect: {
          stats: { karma: 12, reputation: 6 },
          setFlags: { clan_prison_bond_stage: 'freed' },
        },
      },
      {
        id: 'ignore_prisoner',
        label: 'ไม่ยุ่งเกี่ยวเพื่อไม่ดึงคดีใส่ตัวเอง',
        hint: 'ปลอดภัย',
        resultText: 'เจ้าหลีกเลี่ยงความยุ่งยากในแดนมืดได้อย่างปลอดภัย',
        effect: {},
      },
    ],
  },
  {
    id: 'ch_chain_prison_bond_2',
    category: 'chain',
    chainId: 'chain_prison_sworn_brother',
    chainStage: 2,
    title: 'มีดสั้นเหล็กเย็นกลางคืนเงียบ',
    hanzi: '報義',
    narrative:
      'เงาร่างหนึ่งร่อนลงบนระเบียงเรือนเจ้าและคุกเข่าลงอย่างนอบน้อม สหายเก่าจากคุกหลวงนำมีดสั้นเหล็กเย็นและกำลังพลมามอบให้ตามคำสัญญา!',
    weight: 18,
    oncePerDynasty: true,
    requirements: { minAge: 18, requiredFlags: { clan_prison_bond_stage: 'freed' } },
    choices: [
      {
        id: 'accept_dagger_and_men',
        label: 'รับมีดสั้นเหล็กเย็นและเครือข่ายสายลับมาไว้คุ้มกัน',
        hint: 'รับของวิเศษมีดสั้นเหล็กเย็น · กำลังพล +35',
        resultText:
          'ไม่ว่าศัตรูหน้าไหนในเงามืดก็ไม่อาจเข้าใกล้ตระกูลเจ้าได้โดยง่ายอีกแล้ว!',
        effect: {
          addHeirloomId: 'cold_iron_dagger',
          followers: 35,
          stats: { martial: 5, mind: 6 },
          setFlags: { clan_prison_bond_stage: 'resolved' },
        },
      },
    ],
  },

  // 12. เงาพิชัยสงครามในห้องสมุด (clan_)
  {
    id: 'ch_chain_sun_tzu_1',
    category: 'chain',
    chainId: 'chain_scholar_sun_tzu',
    chainStage: 1,
    title: 'ม้วนผ้าไหมที่ขาดไปครึ่งหนึ่ง',
    hanzi: '兵法',
    narrative:
      'ในร้านหนังสือเก่าแก่ เจ้าสะดุดตาเข้ากับม้วนผ้าไหมจารึกพิชัยสงครามที่ขาดหายไปครึ่งเล่ม พ่อค้าบอกว่าอีกครึ่งหนึ่งตกอยู่กับแม่ทัพเฒ่าแดนเหนือ!',
    weight: 11,
    oncePerDynasty: true,
    requirements: { minAge: 18, minSilver: 4000, forbiddenFlags: ['clan_sun_tzu_stage'] },
    choices: [
      {
        id: 'buy_first_half',
        label: 'ซื้อครึ่งแรกเก็บไว้และออกตามหาส่วนที่เหลือ',
        hint: 'ใช้ 4,000 อีแปะ · ปัญญา +6 · เปิดสายเรื่องพิชัยสงคราม',
        costSilver: 4000,
        resultText:
          'ตัวอักษรทุกตัวคมกริบดุจยุทธวิธีบนสมรภูมิจริง! เจ้าเก็บรักษาไว้อย่างดีรอวันได้ครบเล่ม',
        effect: {
          stats: { intellect: 6 },
          setFlags: { clan_sun_tzu_stage: 'half' },
        },
      },
      {
        id: 'leave_scroll',
        label: 'วางกลับที่เดิมเพราะไม่มีเวลาสะสมตำราเก่า',
        hint: 'ประหยัดเงิน',
        resultText: 'เจ้าเดินออกจากร้านหนังสือพร้อมรอยยิ้มบางๆ',
        effect: {},
      },
    ],
  },
  {
    id: 'ch_chain_sun_tzu_2',
    category: 'chain',
    chainId: 'chain_scholar_sun_tzu',
    chainStage: 2,
    title: 'พิชัยสงครามซุนวูครบฉบับ!',
    hanzi: '全卷',
    narrative:
      'หลังผ่านกาลเวลาและโชคชะตา ในที่สุดเจ้าก็ได้ม้วนผ้าไหมอีกครึ่งหนึ่งจากคฤหาสน์แม่ทัพเฒ่า เมื่อประกบกันมันเปล่งรัศมีแห่งปัญญาอันยิ่งใหญ่!',
    weight: 18,
    oncePerDynasty: true,
    requirements: { minAge: 18, requiredFlags: { clan_sun_tzu_stage: 'half' } },
    choices: [
      {
        id: 'complete_sun_tzu',
        label: 'ผนึกตำราเป็นสมบัติปัญญาประจำตระกูล',
        hint: 'รับของวิเศษพิชัยสงคราม · ปัญญา +8 · บารมีตระกูล +9',
        resultText:
          'ตำรานี้ช่วยหล่อหลอมทายาทรุ่นต่อๆ ไปให้ก้าวขึ้นเป็นเสาหลักทั้งฝ่ายบุ๋นและฝ่ายบู๊!',
        effect: {
          addHeirloomId: 'sun_tzu_silk_scroll',
          clanPrestige: 9,
          merit: 20,
          stats: { intellect: 8, reputation: 12 },
          setFlags: { clan_sun_tzu_stage: 'resolved' },
        },
      },
    ],
  },

  // 13. ตราประทับมังกรใต้ซากพระราชวัง (clan_)
  {
    id: 'ch_chain_dragon_seal_1',
    category: 'chain',
    chainId: 'chain_rebel_dragon_seal',
    chainStage: 1,
    title: 'ข่าวลือตราประทับมังกรสาบสูญ',
    hanzi: '龍璽',
    narrative:
      'นักเล่านิทานตาบอดขับขานเพลงโบราณว่าตราประทับมังกรของราชวงศ์แรกยังคงซ่อนอยู่ใต้เงาสุสานหลวง รอผู้มีอาณัติฟ้ามาค้นพบ!',
    weight: 10,
    oncePerDynasty: true,
    requirements: { minAge: 20, forbiddenFlags: ['clan_dragon_seal_stage'] },
    choices: [
      {
        id: 'memorize_clue',
        label: 'จดจำคำใบ้ในบทเพลงไว้เงียบๆ เพื่อสืบต่อ',
        hint: 'ปัญญา +4 · เปิดสายเรื่องตราประทับมังกร!',
        resultText:
          'เจ้าขีดเขียนเบาะแสลงบนผ้าเช็ดหน้าอย่างลับๆ หัวใจเต้นระรัวด้วยความหวังอันยิ่งใหญ่!',
        effect: {
          stats: { intellect: 4, mind: 4 },
          setFlags: { clan_dragon_seal_stage: 'clue' },
        },
      },
      {
        id: 'laugh_off_myth',
        label: 'หัวเราะว่าเป็นเพียงนิทานหลอกเด็ก',
        hint: 'ปลอดภัยไร้ภัยการเมือง',
        resultText:
          'เจ้าจิบชาต่อไปอย่างสงบ ไม่นำตัวไปเสี่ยงกับข้อหากบฏจากตำนานเก่า',
        effect: { stats: { mind: 2 } },
      },
    ],
  },
  {
    id: 'ch_chain_dragon_seal_2',
    category: 'chain',
    chainId: 'chain_rebel_dragon_seal',
    chainStage: 2,
    title: 'ค้นพบตราหยกมังกรแห่งอาณัติฟ้า!',
    hanzi: '傳國璽',
    narrative:
      'หลังขุดทะลุผนังหินลับใต้ซากศาลเจ้าโบราณ แสงทองอ่อนๆ สะท้อนขึ้นจากหยกขาวแกะสลักรูปมังกรห้าเล็บ! แผ่นดินกำลังสั่นสะเทือนรับการปรากฏตัวของมัน!',
    weight: 18,
    oncePerDynasty: true,
    requirements: { minAge: 22, requiredFlags: { clan_dragon_seal_stage: 'clue' } },
    choices: [
      {
        id: 'claim_dragon_seal',
        label: 'เชิญตราประทับมังกรขึ้นเก็บรักษาในห้องลับตระกูล',
        hint: 'รับของวิเศษตราประทับมังกร · ความก้าวหน้ากบฏ +25!',
        resultText:
          'ราษฎรและเหล่าวีรบุรุษใต้ดินต่างเริ่มกระซิบว่าอาณัติฟ้ากำลังเปลี่ยนมือมาสู่ตระกูลเจ้าแล้ว!',
        effect: {
          addHeirloomId: 'dragon_seal_relic',
          rebellionProgress: 25,
          peopleSupport: 18,
          clanPrestige: 12,
          stats: { charisma: 8, reputation: 16 },
          setFlags: { clan_dragon_seal_stage: 'resolved' },
        },
      },
    ],
  },

  // 14. คืนหิมะแดงแห่งวังหลัง (vendetta_)
  {
    id: 'ch_chain_palace_vengeance_1',
    category: 'chain',
    chainId: 'chain_inner_palace_vengeance',
    chainStage: 1,
    title: 'เงาสตรีในชุดขาวข้างบ่อบัววังหลวง',
    hanzi: '雪冤',
    narrative:
      'หญิงชราที่เคยรับใช้ในวังหลังกระซิบเล่าคดีฆาตกรรมปิดปากเมื่อหลายปีก่อนและยื่นเข็มปิ่นเปื้อนรอยไหม้ให้เจ้าเป็นหลักฐาน!',
    weight: 12,
    oncePerDynasty: true,
    requirements: { minAge: 18, forbiddenFlags: ['vendetta_palace_stage'] },
    choices: [
      {
        id: 'swear_find_truth',
        label: 'รับปิ่นไม้และสาบานจะเปิดโปงผู้บงการให้ได้',
        hint: 'ธรรมะ +10 · เปิดสายเรื่องวังหลัง',
        resultText:
          'เงามืดของวังหลังไม่ได้น่ากลัวเท่าความอยุติธรรมที่ถูกฝังกลบไว้ เจ้าซ่อนหลักฐานไว้อย่างมิดชิด',
        effect: {
          stats: { karma: 10, intellect: 3 },
          setFlags: { vendetta_palace_stage: 'investigating' },
        },
      },
      {
        id: 'burn_evidence_safe',
        label: 'เผาหลักฐานทิ้งเพื่อไม่ให้ดึงเคราะห์ร้ายเข้าบ้าน',
        hint: 'ปลอดภัย · จิตใจ +2',
        resultText: 'ไฟสีส้มกลืนร่องรอยอดีตไปจนหมดสิ้น',
        effect: { stats: { mind: 2 } },
      },
    ],
  },
  {
    id: 'ch_chain_palace_vengeance_2',
    category: 'chain',
    chainId: 'chain_inner_palace_vengeance',
    chainStage: 2,
    title: 'ชำระคดีเก่ากลางหิมะแรก',
    hanzi: '洗冤',
    narrative:
      'หลักฐานเชื่อมโยงตรงไปยังตระกูลขันทีและขุนนางเก่าแก่! ในคืนหิมะโปรยปราย เจ้าถือไพ่ตายตัดสินชะตาคนชั่วในกำมือแล้ว!',
    weight: 18,
    oncePerDynasty: true,
    requirements: { minAge: 20, requiredFlags: { vendetta_palace_stage: 'investigating' } },
    choices: [
      {
        id: 'expose_palace_murder',
        label: 'นำหลักฐานขึ้นชำระคดีให้ดวงวิญญาณผู้บริสุทธิ์ได้สงบ',
        hint: 'ธรรมะ +20 · เกียรติ +18 · ผลงาน +22',
        resultText:
          'ผู้บงการถูกสั่งลงโทษอย่างสาสม! ชื่อเสียงความซื่อตรงของตระกูลเจ้าถูกจารึกไว้ในบันทึกประวัติศาสตร์!',
        effect: {
          stats: { karma: 20, reputation: 18, mind: 10 },
          merit: 22,
          emperorFavor: 14,
          addHeirloomId: 'imperial_chronicle_volume',
          setFlags: { vendetta_palace_stage: 'resolved' },
        },
      },
    ],
  },

  // 15. พันธสัญญาไผ่ผีไร้เงา (vendetta_)
  {
    id: 'ch_chain_ghost_bamboo_1',
    category: 'chain',
    chainId: 'chain_ghost_bamboo_contract',
    chainStage: 1,
    title: 'เสียงขลุ่ยไผ่ในคืนเดือนมืด',
    hanzi: '鬼竹',
    narrative:
      'เสียงขลุ่ยเย็นยะเยือกดังลอดป่าไผ่หลังเรือน ใบไผ่สีดำปลิวมาปักอยู่กลางโต๊ะทำงานพร้อมอักษร "สำนักไผ่ผีจับตามองเจ้าอยู่..."',
    weight: 12,
    oncePerLife: true,
    requirements: { minAge: 18, forbiddenFlags: ['vendetta_bamboo_stage'] },
    choices: [
      {
        id: 'accept_shadow_challenge',
        label: 'จุดตะเกียงรอรับมือเงามืดอย่างสงบ',
        hint: 'วรยุทธ์ +4 · จิตใจ +4 · เปิดสายเรื่องไผ่ผี',
        resultText:
          'เจ้าไม่หวาดกลัวแม้แต่น้อย เฝ้ารอการปรากฏตัวของมือสังหารในคืนต่อไป!',
        effect: {
          stats: { martial: 4, mind: 4 },
          setFlags: { vendetta_bamboo_stage: 'marked' },
          addVendetta: 'vendetta_ghost_bamboo',
        },
      },
      {
        id: 'leave_peace_tribute',
        label: 'วางเงินไถ่ถอนไว้ใต้ต้นไผ่เพื่อหลีกเลี่ยงสงครามเงา',
        hint: 'ใช้ 6,000 อีแปะ · ปลอดภัย',
        costSilver: 6000,
        resultText:
          'รุ่งเช้าถุงเงินหายไปพร้อมใบไผ่ดำ ไม่มีเสียงขลุ่ยเย็นเยือกดังขึ้นอีก',
        effect: { stats: { mind: 3 } },
      },
    ],
  },
  {
    id: 'ch_chain_ghost_bamboo_2',
    category: 'chain',
    chainId: 'chain_ghost_bamboo_contract',
    chainStage: 2,
    title: 'ดวลเงากลางดงไผ่ผี!',
    hanzi: '竹影',
    narrative:
      'มือสังหารอันดับหนึ่งแห่งสำนักไผ่ผีพุ่งลงมาจากยอดไผ่ไร้สุ้มเสียง! ประกายมีดสั้นสีเงินสะท้อนแสงจันทร์ราวหยดน้ำค้างสังหาร!',
    weight: 18,
    oncePerLife: true,
    requirements: { minAge: 20, requiredFlags: { vendetta_bamboo_stage: 'marked' } },
    choices: [
      {
        id: 'duel_bamboo_assassin',
        label: 'ชักกระบี่รับมือและชิงเคล็ดวิชาก้าวเงาไผ่!',
        hint: 'เริ่มมินิเกมประลอง · รับวิชาก้าวเงาไผ่',
        resultText: 'เจ้าหลบคมมีดอย่างฉิวเฉียดแล้วเปิดฉากดวลตัดสินท่ามกลางเสียงใบไผ่ไหว!',
        effect: {
          addManualId: 'bamboo_shadow_step',
          removeVendetta: 'vendetta_ghost_bamboo',
          setFlags: { vendetta_bamboo_stage: 'resolved' },
          triggerMinigame: {
            kind: 'duel',
            opponentId: 'opp_bamboo_assassin',
            contextTitle: 'ดวลชีวิตกับนักฆ่าไผ่ผี',
          },
        },
      },
      {
        id: 'buy_ghost_mask',
        label: 'ยื่นข้อตกลงซื้อหน้ากากเงินและตัดหนี้แค้น',
        hint: 'ใช้ 14,000 อีแปะ · รับของวิเศษหน้ากากเงิน',
        costSilver: 14000,
        resultText:
          'เงามืดพยักหน้าอย่างประหลาดใจ โยนหน้ากากเงินประจำองค์กรทิ้งไว้แล้วหายวับไปตลอดกาล!',
        effect: {
          addHeirloomId: 'ghost_mask_silver',
          removeVendetta: 'vendetta_ghost_bamboo',
          setFlags: { vendetta_bamboo_stage: 'resolved' },
        },
      },
    ],
  },

  // 16. มรดกกระบี่ผ่าฟ้าสองชั่วคน (clan_ ข้ามรุ่น generation 2+)
  {
    id: 'ch_chain_heaven_blade_1',
    category: 'chain',
    chainId: 'chain_ancestral_heaven_blade',
    chainStage: 1,
    title: 'รอยแตกบนศิลายอดเขาและคำอธิษฐานรุ่นก่อน',
    hanzi: '斷天',
    narrative:
      'เจ้าค้นพบแผนที่ศิลาจารึกที่ระบุถึงกระบี่โบราณซึ่งถูกผนึกไว้บนยอดเขาสูง มันไม่อาจถูกดึงออกได้ภายในชั่วอายุคนเดียว ต้องอาศัยบารมีและแรงศรัทธาสะสมข้ามรุ่น!',
    weight: 12,
    oncePerDynasty: true,
    requirements: { minAge: 20, forbiddenFlags: ['clan_heaven_blade_stage'] },
    choices: [
      {
        id: 'carve_family_seal',
        label: 'จารึกแซ่ของตระกูลและส่งต่อแผนที่ไว้ให้ทายาท',
        hint: 'บารมีตระกูล +5 · ธรรมะ +8 · ส่งต่อสู่รุ่นลูก!',
        resultText:
          'เจ้าฝากคำสั่งเสียให้ลูกหลานขึ้นไปสานต่อปณิธานบนยอดเขาเมื่อวันเวลาสุกงอม!',
        effect: {
          clanPrestige: 5,
          stats: { karma: 8, mind: 6 },
          setFlags: { clan_heaven_blade_stage: 'sealed_for_heir' },
        },
      },
      {
        id: 'ignore_ancient_legend',
        label: 'ปล่อยให้ตำนานหลับใหลต่อไปบนยอดเขา',
        hint: 'จิตใจ +2',
        resultText: 'กระบี่ในตำนานยังคงซ่อนอยู่ในสายหมอกต่อไป',
        effect: { stats: { mind: 2 } },
      },
    ],
  },
  {
    id: 'ch_chain_heaven_blade_2',
    category: 'chain',
    chainId: 'chain_ancestral_heaven_blade',
    chainStage: 2,
    title: 'ปลดผนึกกระบี่ผ่าฟ้าเพื่อเกียรติบรรพชน!',
    hanzi: '傳劍',
    narrative:
      'ในที่สุดทายาทรุ่นต่อมาก็ก้าวขึ้นถึงยอดเขาตามแผนที่บรรพบุรุษ! รัศมีสีเงินจางๆ พุ่งขึ้นสู่ฟ้าเมื่อเจ้าวางมือลงบนด้ามกระบี่ผ่าฟ้า!',
    weight: 22,
    oncePerDynasty: true,
    requirements: { minGeneration: 2, minAge: 16, requiredFlags: { clan_heaven_blade_stage: 'sealed_for_heir' } },
    choices: [
      {
        id: 'claim_heaven_blade',
        label: 'ชักกระบี่ผ่าฟ้าขึ้นเหนือศีรษะประกาศเกียรติยศตระกูล!',
        hint: 'รับของวิเศษกระบี่ผ่าฟ้า · วรยุทธ์ +10 · บารมีตระกูล +15!',
        resultText:
          'เสียงกระบี่ก้องกังวานทั่วทั้งขุนเขา! สายเลือดสองชั่วคนได้บรรลุตำนานอันยิ่งใหญ่แห่งยุทธภพอย่างแท้จริง!',
        effect: {
          addHeirloomId: 'heaven_split_blade',
          clanPrestige: 15,
          jianghuFame: 20,
          stats: { martial: 10, reputation: 20, mind: 14 },
          setFlags: { clan_heaven_blade_stage: 'resolved' },
        },
      },
    ],
  },
];
