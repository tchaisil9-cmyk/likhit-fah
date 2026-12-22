import type { EventDefinition } from '../../types/game';

/**
 * เหตุการณ์วัยหนุ่มสาว (อายุ 12–19 ปี)
 * ช่วงก้าวสู่ผู้ใหญ่ ความรัก สำนักศึกษา อาจารย์พเนจร และภูมิภาควิถี
 */
export const YOUTH_EVENTS: EventDefinition[] = [
  {
    id: 'yt_coming_of_age',
    category: 'youth',
    title: 'พิธีสวมกวานและปักปิ่น',
    hanzi: '冠禮',
    narrative:
      'เวลาผ่านไปไวดุจม้าขาวข้ามช่องแคบ เจ้าก้าวเข้าสู่วัยบรรลุนิติภาวะ กลิ่นธูปมงคลลอยอบอวลในห้องบรรพชน ญาติผู้ใหญ่ต่างจับตามองว่าเจ้าจะเลือกเส้นทางใดให้ชื่อเสียงของตน',
    speakerRelation: 'father',
    speakerTitle: 'บิดา',
    weight: 22,
    oncePerLife: true,
    requirements: { minAge: 15, maxAge: 18 },
    choices: [
      {
        id: 'oath_court',
        label: 'ตั้งปณิธานรับราชการค้ำจุนแผ่นดิน',
        hint: 'ปัญญา +5 · เกียรติ +6 · กตัญญู +4',
        resultText:
          'บิดาพยักหน้าด้วยความปีติ กดหมวกกวานลงบนศีรษะเจ้าอย่างมั่นคง "จงยึดมั่นในความเที่ยงธรรม แต่อย่าหลงเชื่อคำหวานในวังหลวง!"',
        effect: {
          stats: { intellect: 5, reputation: 6, filial: 4 },
          clanPrestige: 2,
          setFlags: { youth_ambition: 'court' },
        },
      },
      {
        id: 'oath_jianghu',
        label: 'ตั้งปณิธานท่องยุทธภพด้วยคมกระบี่',
        hint: 'วรยุทธ์ +7 · จิตใจ +5 · ลมปราณ +10',
        resultText:
          'เลือดในกายเจ้าพลุ่งพล่านราวเปลวไฟ "ลูกขอกางปีกนอกกำแพงเรือน เรียนรู้ธรรมและอธรรมด้วยตาตัวเอง!" เสียงฮือฮาดังขึ้นทั่วห้องบรรพชน',
        effect: {
          stats: { martial: 7, mind: 5 },
          qiProgress: 10,
          jianghuFame: 4,
          setFlags: { youth_ambition: 'jianghu' },
        },
      },
      {
        id: 'oath_trade',
        label: 'ตั้งปณิธานสร้างอาณาจักรการค้า',
        hint: 'เงิน +3,000 อีแปะ · บารมี +5 · ปัญญา +4',
        resultText:
          'เจ้าคำนับป้ายบรรพชนอย่างหนักแน่น "เงินทองคือโลหิตของแผ่นดิน หากตระกูลมั่งคั่ง ย่อมไม่มีใครกล้าดูแคลน!" ญาติฝ่ายค้าขายต่างยิ้มรับอย่างพอใจ',
        effect: {
          silver: 3000,
          stats: { charisma: 5, intellect: 4 },
          setFlags: { youth_ambition: 'commerce' },
        },
      },
      {
        id: 'oath_shadow',
        label: 'ยิ้มเงียบๆ โดยไม่เผยความตั้งใจแท้จริง',
        hint: 'อธรรม -4 · ปัญญา +4 · จิตใจ +4',
        resultText:
          'คำสาบานของเจ้าราบรื่นไพเราะจนผู้คนต่างชมเชย ทว่าไม่มีผู้ใดล่วงรู้เลยว่าใต้แขนเสื้อนั้นเจ้ากำลังคิดสิ่งใดอยู่',
        effect: {
          stats: { karma: -4, intellect: 4, mind: 4 },
          setFlags: { youth_ambition: 'hidden' },
        },
      },
    ],
  },
  {
    id: 'yt_first_love_willow',
    category: 'youth',
    title: 'พบพานใต้ต้นหลิวริมคลอง',
    hanzi: '初戀',
    narrative:
      'กลีบดอกท้อปลิวว่อนบนผิวน้ำ ยามเย็นเจ้าบังเอิญพบคนหนุ่มสาวผู้หนึ่งยืนอ่านบทกวีอยู่ใต้ต้นหลิว เมื่ออีกฝ่ายหันมาสบตา เวลาทั้งเมืองราวกับหยุดนิ่งลงชั่วขณะ',
    weight: 14,
    oncePerLife: true,
    requirements: { minAge: 14, maxAge: 19 },
    choices: [
      {
        id: 'quote_poem',
        label: 'ต่อกลอนตอบรับด้วยความอ่อนช้อย',
        hint: 'ทดสอบปัญญา · มีสิทธิ์ผูกสัมพันธ์ลึกซึ้ง',
        resultText: 'เจ้าเอ่ยถ้อยคำสั้นๆ ที่ทั้งงดงามและแฝงนัย',
        effect: {},
        statCheck: {
          stat: 'intellect',
          difficulty: 36,
          successText:
            'ดวงตาอีกฝ่ายเบิกกว้างก่อนยิ้มเขิน "ไม่นึกว่าในเมืองนี้จะมีผู้รู้ใจเช่นเจ้า!" ทั้งสองแลกผ้าเช็ดหน้าเป็นสัญญารักแรก',
          successEffect: {
            stats: { mind: 10, charisma: 4, reputation: 2 },
            spawnNpc: {
              relation: 'friend',
              roleTitle: 'คนรักวัยเยาว์',
              affinity: 58,
              memoryFlag: 'first_love_poem',
            },
            setFlags: { has_youth_sweetheart: true },
          },
          failText:
            'เจ้าเผลอต่อกลอนผิดวรรคจนหน้าแดงก่ำ แต่อีกฝ่ายก็หัวเราะเบาๆ อย่างเอ็นดู บอกว่าไว้พบกันใหม่คราวหน้า',
          failEffect: {
            stats: { mind: 3, charisma: 1 },
          },
        },
      },
      {
        id: 'gift_hairpin',
        label: 'ซื้อปิ่นหยกเล็กๆ มอบให้เป็นที่ระลึก',
        hint: 'ใช้ 1,800 อีแปะ · บารมี +5 · เกิดความผูกพันมั่นคง',
        costSilver: 1800,
        resultText:
          'อีกฝ่ายรับปิ่นไปด้วยมือสั่นน้อยๆ และสัญญาว่าจะเก็บรักษาไว้เคียงกายเสมอ ความรักบริสุทธิ์เบ่งบานกลางฤดูใบไม้ผลิ',
        effect: {
          stats: { charisma: 5, mind: 10 },
          spawnNpc: {
            relation: 'friend',
            roleTitle: 'คู่หมายใจวัยหนุ่มสาว',
            affinity: 68,
            memoryFlag: 'gifted_jade_hairpin',
          },
          setFlags: { has_youth_sweetheart: true },
        },
      },
      {
        id: 'suppress_feelings',
        label: 'ข่มใจเดินผ่านไป เพราะหน้าที่สำคัญกว่า',
        hint: 'ปัญญา +4 · จิตใจ -2 · วรยุทธ์ +3',
        resultText:
          'เจ้าก้มหน้าเร่งฝีเท้าจากมา ไม่ยอมหันกลับไปมอง แม้ในอกจะปวดหนึบแต่ก็ช่วยลับคมความเด็ดเดี่ยวในตัวเจ้าขึ้นอีกระดับ',
        effect: {
          stats: { intellect: 4, mind: -2, martial: 3 },
        },
      },
    ],
  },
  {
    id: 'yt_academy_debate',
    category: 'youth',
    title: 'ศึกลิ้นชักวาจาในสำนักศึกษา',
    hanzi: '書院',
    narrative:
      'ศิษย์เอกตระกูลใหญ่ลุกขึ้นยืนกลางห้องเรียน ชี้หน้าหัวเราะเยาะเรียงความของเจ้า "ถ้อยคำสามัญราวชาวบ้านเช่นนี้ คิดจะเทียบชั้นสอบเคอจวี่กับข้าได้หรือ!" เหล่าศิษย์ทั้งห้องเงียบกริบ',
    weight: 14,
    requirements: { minAge: 13, maxAge: 19 },
    choices: [
      {
        id: 'refute_sharp',
        label: 'โต้กลับด้วยหลักปรัชญาและประวัติศาสตร์',
        hint: 'ทดสอบปัญญา · ชนะได้ชื่อเสียงพุ่ง',
        resultText: 'เจ้าลุกขึ้นยืนอย่างสงบ คารวะท่านอาจารย์ก่อนเปิดฉากโต้วาที',
        effect: {},
        statCheck: {
          stat: 'intellect',
          difficulty: 40,
          successText:
            'ทุกประโยคของเจ้าคมกริบดุจใบมีด จี้นจุดบอดของอีกฝ่ายจนหน้าแดงพูดไม่ออก ท่านอาจารย์ตบโต๊ะชมเชย "ยอดเยี่ยม! ต่อไปเจ้าจะเป็นเสาหลักของสำนัก!"',
          successEffect: {
            stats: { intellect: 7, reputation: 10, charisma: 4 },
            setFlags: { academy_star: true },
            spawnNpc: {
              relation: 'rival',
              gender: 'male',
              roleTitle: 'ศิษย์คู่แข่งสำนักศึกษา',
              affinity: -35,
              memoryFlag: 'humiliated_in_debate',
            },
          },
          failText:
            'เจ้าเผลอตื่นเต้นจนสะดุดคำพูด ศัตรูได้ทีหัวเราะเยาะลั่นห้อง ทิ้งให้เจ้ากำหมัดแน่นสาบานจะอ่านตำราจนทะลุปรุโปร่ง',
          failEffect: {
            stats: { mind: -6, reputation: -4, intellect: 2 },
          },
        },
      },
      {
        id: 'humble_response',
        label: 'ยิ้มรับอย่างถ่อมตนแล้วชวนแลกเปลี่ยนจริงใจ',
        hint: 'ธรรมะ +6 · เกียรติ +5 · บารมี +4',
        resultText:
          'ความสงบนิ่งของเจ้าทำให้อีกฝ่ายเก้อเขินจนต้องนั่งลง เหล่าศิษย์ต่างพากันชื่นชมความมีน้ำใจของเจ้ามากกว่าคำพูดโอ้อวดของคนผู้นั้น',
        effect: {
          stats: { karma: 6, reputation: 5, charisma: 4, mind: 3 },
        },
      },
      {
        id: 'challenge_outside',
        label: 'นัดอีกฝ่ายไปเจอกันหลังโรงเรียนด้วยหมัด',
        hint: 'วรยุทธ์ +6 · อธรรม -4 · เกียรติ -2',
        resultText:
          'หลังเลิกเรียนเจ้าฝากรอยฟกช้ำไว้บนโหนกแก้มศิษย์เอกผู้นั้น แม้ถูกอาจารย์สั่งลงโทษยืนตากแดด แต่ทั้งสำนักก็ไม่มีใครกล้าดูถูกเจ้าอีก!',
        effect: {
          stats: { martial: 6, karma: -4, reputation: -2, mind: 4 },
          addVendetta: 'ศิษย์เอกตระกูลขุนนาง',
        },
      },
    ],
  },
  {
    id: 'yt_hidden_master_alley',
    category: 'youth',
    title: 'ยอดฝีมือขี้เมาในโรงเตี๊ยมร้าง',
    hanzi: '醉俠',
    narrative:
      'ขณะที่เจ้าหลบฝนใต้ชายคาโรงเตี๊ยมเก่า ชายชราขี้เมาเสื้อขาดวิ่นนอนกอดไหสุราอยู่ข้างกองไฟ กลับปัดเศษถ้วยกระเบื้องที่ลอยมาใส่เจ้าแตกเป็นเสี่ยงๆ เพียงกระดิกนิ้วเดียว!',
    weight: 12,
    oncePerLife: true,
    requirements: { minAge: 13, maxAge: 19 },
    choices: [
      {
        id: 'buy_good_wine',
        label: 'รีบวิ่งไปซื้อสุราดีที่สุดมาถวายคารวะ',
        hint: 'ใช้ 2,000 อีแปะ · วรยุทธ์ +8 · ลมปราณ +22',
        costSilver: 2000,
        resultText:
          'ชายชราสูดกลิ่นสุราแล้วหัวเราะก้อง ยกไหซดจนหมดก่อนถ่ายทอดเคล็ดลมหายใจและเพลงเตะพื้นฐานให้เจ้าหนึ่งคืนเต็มๆ รุ่งเช้าจึงหายตัวไปพร้อมรอยยิ้ม',
        effect: {
          stats: { martial: 8, health: 4, mind: 5 },
          qiProgress: 22,
          jianghuFame: 5,
          setFlags: { drunken_master_student: true },
        },
      },
      {
        id: 'test_stance',
        label: 'แสดงท่วงท่าวรยุทธ์ที่มีขอคำชี้แนะ',
        hint: 'ทดสอบวรยุทธ์ · อาจได้รับการถ่ายทอด',
        resultText: 'เจ้าคุกเข่าหนึ่งข้างก่อนลุกขึ้นรำกระบี่ท่าพื้นบ้านอย่างตั้งใจ',
        effect: {},
        statCheck: {
          stat: 'martial',
          difficulty: 38,
          successText:
            'ชายชราเบิกตาใสแจ๋วอย่างไม่เหลือคราบขี้เมา ชี้จุดอ่อนสามข้อและฟาดฝ่ามือเบาๆ กระตุ้นเส้นชีพจรให้เจ้าทันที!',
          successEffect: {
            stats: { martial: 10, health: 5 },
            qiProgress: 25,
            jianghuFame: 6,
          },
          failText:
            'ชายชราหาวหวอดแล้วพลิกตัวหลับต่อ "กระดูกยังอ่อนไปหน่อย กลับไปกินข้าวอีกสักปีเถอะหนูน้อย" แต่เจ้าก็ได้แง่คิดเรื่องการทรงตัวกลับมา',
          failEffect: {
            stats: { martial: 3, mind: -2 },
          },
        },
      },
      {
        id: 'leave_silently',
        label: 'ถอยออกจากศาลาอย่างระมัดระวัง',
        hint: 'ปัญญา +3 · ปลอดภัยจากเรื่องยุทธภพ',
        resultText:
          'คนประเภทนี้มักพาความวุ่นวายในยุทธภพตามมาด้วย เจ้าเลือกที่จะเดินฝ่าฝนกลับบ้านอย่างเงียบเชียบ',
        effect: {
          stats: { intellect: 3, mind: 2 },
        },
      },
    ],
  },
  {
    id: 'yt_disguise_dream_female',
    category: 'youth',
    title: 'ความฝันใต้เงาเครื่องประดับ',
    hanzi: '紅妝',
    narrative:
      'เจ้าหยิบตำราพิชัยสงครามของพี่ชายมาอ่านจนดึกดื่น ในกระจกทองเหลืองสะท้อนใบหน้าอ่อนเยาว์ของสตรีที่ถูกตีกรอบให้อยู่แต่ในเรือนหลัง เสียงร่ำลือว่าขุนนางเปิดสอบเคอจวี่ปีหน้าดังแว่วมาถึงหน้าต่าง',
    weight: 16,
    oncePerLife: true,
    requirements: { minAge: 14, maxAge: 19, gender: 'female' },
    choices: [
      {
        id: 'bind_hair_dream',
        label: 'ทดลองรวบผมมุ่นเป็นบุรุษและเตรียมสอบ',
        hint: 'ปัญญา +6 · จิตใจ +6 · เก็บความลับปลอมตัว',
        resultText:
          'เมื่อผ้าพันอกรัดแน่นและกวานไม้คลุมผม เงาในกระจกกลายเป็นบัณฑิตหนุ่มรูปงามคมคาย เจ้าหัวใจเต้นระรัว สาบานจะเดินเข้าไปในท้องพระโรงให้ได้!',
        effect: {
          stats: { intellect: 6, mind: 6, charisma: 3 },
          setFlags: { female_disguise_ambition: true },
        },
      },
      {
        id: 'palace_preparation',
        label: 'ฝึกกิริยามารยาทและดนตรีหวังเข้าวังหลวง',
        hint: 'บารมี +7 · เกียรติ +4 · ปัญญา +3',
        resultText:
          '"อำนาจไม่ได้มีเพียงปลายพู่กันของขุนนาง หากในวังหลังคำพูดเดียวก็สั่นสะเทือนราชสำนักได้!" เจ้าดีดกู่เจิงจนเสียงใสก้องไปทั่วลาน',
        effect: {
          stats: { charisma: 7, reputation: 4, intellect: 3 },
          setFlags: { female_palace_ambition: true },
        },
      },
      {
        id: 'sword_over_silk',
        label: 'วางเข็มปักผ้าแล้วคว้ากระบี่ออกไปฝึก',
        hint: 'วรยุทธ์ +8 · ลมปราณ +12 · จิตใจ +5',
        resultText:
          'สตรีแห่งยุทธภพไม่จำเป็นต้องง้อกรงทองหรือสายตาใคร! ลมหายใจและคมกระบี่ของเจ้าเฉียบคมขึ้นทุกค่ำคืน',
        effect: {
          stats: { martial: 8, mind: 5 },
          qiProgress: 12,
          setFlags: { female_jianghu_ambition: true },
        },
      },
    ],
  },
  {
    id: 'yt_first_caravan_job',
    category: 'youth',
    title: 'นายกองคาราวานรับคนคุ้มกัน',
    hanzi: '商隊',
    narrative:
      'กองคาราวานใหญ่ขนเครื่องเคลือบและผ้าไหมกำลังเตรียมออกเดินทางข้ามภูเขา นายกองประกาศเสียงดังหน้าประตูเมือง "ต้องการคนฉลาดคุมบัญชีหรือคนมือหนักช่วยเฝ้าเกวียน ค่าจ้างงาม!"',
    weight: 13,
    requirements: { minAge: 14, maxAge: 19 },
    choices: [
      {
        id: 'guard_caravan',
        label: 'สมัครเป็นคนคุ้มกันสินค้า',
        hint: 'เงิน +2,200 อีแปะ · วรยุทธ์ +5 · พลานามัย +3',
        resultText:
          'ตลอดทางเจ้าต้องนอนกลางดินกินกลางทรายและไล่หมาป่าในคืนเดือนมืด แต่ประสบการณ์จริงหล่อหลอมให้เจ้าแกร่งเกินวัยพร้อมค่าจ้างเป็นกอบเป็นกำ',
        effect: {
          silver: 2200,
          stats: { martial: 5, health: 3, mind: 3 },
        },
      },
      {
        id: 'bookkeeper',
        label: 'สมัครเป็นผู้ช่วยจดบัญชีระหว่างทาง',
        hint: 'เงิน +2,600 อีแปะ · ปัญญา +6 · บารมี +3',
        resultText:
          'เจ้าจับจุดรั่วไหลเรื่องค่าด่านและภาษีได้ถึงสองครั้ง ทำให้นายกองคาราวานยิ้มปลื้มและกล่าวว่าเจ้ามีอนาคตไกลในวงการค้า',
        effect: {
          silver: 2600,
          stats: { intellect: 6, charisma: 3 },
        },
      },
      {
        id: 'haggle_practice',
        label: 'ทดลองเจรจาซื้อของฝากไปขายต่อเมืองหน้า',
        hint: 'เริ่มมินิเกมต่อรองราคาการค้า',
        resultText: 'นายกองชวนเจ้าลองต่อรองซื้อใบชาล็อตแรกด้วยตนเอง!',
        effect: {
          stats: { intellect: 2, charisma: 2 },
          triggerMinigame: {
            kind: 'haggle',
            goodsId: 'tea',
            contextTitle: 'การค้าครั้งแรกของชีวิต',
          },
        },
      },
    ],
  },
  {
    id: 'yt_bandit_ambush_youth',
    category: 'youth',
    title: 'ดักปล้นกลางป่าไผ่',
    hanzi: '山賊',
    narrative:
      'ระหว่างเดินทางข้ามเนินเขา เสียงผิวปากแหลมดังก้องจากพุ่มไผ่ ชายฉกรรจ์หน้ากากดำสี่คนกระโดดลงมาขวางทาง "วางถุงเงินและของมีค่าลง แล้วข้าจะไว้ชีวิตพวกเจ้า!"',
    weight: 12,
    requirements: { minAge: 14, maxAge: 19 },
    choices: [
      {
        id: 'fight_leader',
        label: 'ชักอาวุธท้าประลองหัวหน้าโจร',
        hint: 'เริ่มมินิเกมประลองยุทธ์',
        resultText: 'เจ้าก้าวออกมาข้างหน้า ยกอาวุธชี้ไปยังหัวหน้าโจรอย่างไม่หวั่นเกรง!',
        effect: {
          jianghuFame: 4,
          triggerMinigame: {
            kind: 'duel',
            contextTitle: 'ดวลเดือดกลางป่าไผ่',
          },
        },
      },
      {
        id: 'bluff_sect',
        label: 'แอบอ้างชื่อสำนักใหญ่ให้พวกมันหวาดกลัว',
        hint: 'ทดสอบบารมี · เสี่ยงถ้าไม่เนียน',
        resultText: 'เจ้าเชิดหน้าขึ้นแล้วเอ่ยอ้างชื่อศิษย์สายในด้วยน้ำเสียงเย็นเยียบ',
        effect: {},
        statCheck: {
          stat: 'charisma',
          difficulty: 44,
          successText:
            'โจรทั้งสี่สบตากันเลิ่กลั่ก เมื่อเห็นท่าทีสงบเยือกเย็นของเจ้าจึงรีบประสานมือขออภัยแล้วเผ่นหนีเข้าป่าไป!',
          successEffect: {
            stats: { charisma: 6, intellect: 4, reputation: 4 },
          },
          failText:
            'หัวหน้าโจรหัวเราะลั่น "ท่าทางเหมือนลูกเจี๊ยบยังกล้าแอบอ้างอีก!" มันฟาดสันดาบใส่ไหล่เจ้าและกวาดเงินไปครึ่งหนึ่ง',
          failEffect: {
            stats: { health: -12, mind: -6 },
            silverPercent: -0.25,
            addCondition: 'chronic_wound',
          },
        },
      },
      {
        id: 'pay_toll',
        label: 'ยอมจ่ายเงินค่าผ่านทางเพื่อรักษาชีวิต',
        hint: 'เสียเงิน 20% · ปลอดภัยไร้แผล',
        resultText:
          'เจ้าโยนถุงเงินลงพื้นอย่างสุขุม โจรหัวเราะพอใจแล้วเปิดทางให้ รอดพ้นภัยร้ายมาได้พร้อมบทเรียนว่าเงินทองหาใหม่ได้แต่ชีวิตมีเพียงครั้งเดียว',
        effect: {
          silverPercent: -0.2,
          stats: { mind: -2, intellect: 2 },
        },
      },
    ],
  },
  {
    id: 'yt_first_gambling_hall',
    category: 'youth',
    title: 'แสงโคมแดงในบ่อนลับ',
    hanzi: '賭坊',
    narrative:
      'เพื่อนรุ่นเดียวกันกระซิบชวนเจ้าเดินเข้าตรอกแคบด้านหลังตลาด ที่นั่นเสียงเขย่าลูกเต๋าในถ้วยไม้ดังคลอกับเสียงโห่ร้องและกลิ่นสุราฉุนกึก "ลองสักตาไหมเล่า เผื่อพลิกชีวิตในคืนเดียว!"',
    weight: 11,
    requirements: { minAge: 15, maxAge: 19, minSilver: 1000 },
    choices: [
      {
        id: 'play_dice',
        label: 'ก้าวเข้าไปท้าทายโต๊ะเต๋า',
        hint: 'เริ่มมินิเกมทอยเต๋าโรงบ่อน',
        resultText: 'เจ้าวางเงินลงบนโต๊ะและจับตามองมือเจ้ามืออย่างไม่กะพริบ',
        effect: {
          stats: { karma: -2 },
          triggerMinigame: {
            kind: 'dice',
            betAmount: 1000,
            contextTitle: 'ค่ำคืนแรกในโรงบ่อนโคมแดง',
          },
        },
      },
      {
        id: 'pull_friend_out',
        label: 'เตือนสติเพื่อนและดึงตัวกลับบ้าน',
        hint: 'ธรรมะ +6 · เกียรติ +3 · ปัญญา +3',
        resultText:
          'เพื่อนบ่นอุบอิบในตอนแรก แต่เมื่อรู้ข่าวว่าคืนนั้นมีคนหมดตัวจนถูกตัดนิ้วกลางบ่อน เขาก็ก้มหัวขอบคุณเจ้าอย่างสุดซึ้ง',
        effect: {
          stats: { karma: 6, reputation: 3, intellect: 3 },
        },
      },
      {
        id: 'watch_underworld',
        label: 'นั่งดื่มชาสังเกตคนใหญ่คนโตที่เข้าออก',
        hint: 'ปัญญา +4 · เปิดสายสัมพันธ์นอกคอก',
        resultText:
          'เจ้าสังเกตเห็นทั้งพ่อค้าใหญ่ ขุนนางระดับล่าง และคนจากพรรคใต้ดินมานั่งกระซิบกระซาบกันที่นี่ โลกเบื้องหลังของเมืองนี้ซับซ้อนกว่าที่คิดมากนัก',
        effect: {
          stats: { intellect: 4, karma: -2 },
          setFlags: { saw_underworld_gambling: true },
        },
      },
    ],
  },
  {
    id: 'yt_poetry_banquet',
    category: 'youth',
    title: 'งานเลี้ยงชมดอกเบญจมาศ',
    hanzi: '賞菊',
    narrative:
      'คฤหาสน์เจ้ากรมจัดงานประชันกวีกลางสวนเบญจมาศสีทอง เหล่าบุตรขุนนางและบัณฑิตหนุ่มสาวต่างแต่งกายหรูหรา มองเจ้าด้วยสายตาทั้งอยากรู้และดูแคลน',
    weight: 12,
    requirements: { minAge: 15, maxAge: 19 },
    choices: [
      {
        id: 'shine_in_poetry',
        label: 'ก้าวออกไปร่ายบทกวีสดกลางงาน',
        hint: 'ทดสอบปัญญา · ชนะได้เกียรติและเส้นสาย',
        resultText: 'เจ้าจิบสุราช้าๆ ก่อนเอ่ยกวีสี่วรรคท่ามกลางความเงียบงัน',
        effect: {},
        statCheck: {
          stat: 'intellect',
          difficulty: 45,
          successText:
            'เสียงปรบมือดังสนั่นทั่วสวน! เจ้ากรมถึงกับลุกขึ้นรินสุราให้เจ้าด้วยตนเอง ชื่อของเจ้าเริ่มเลื่องลือในหมู่บัณฑิตเมืองหลวง',
          successEffect: {
            stats: { reputation: 12, charisma: 6, intellect: 5 },
            clanPrestige: 3,
            spawnNpc: {
              relation: 'patron',
              gender: 'male',
              roleTitle: 'ขุนนางผู้เอ็นดูงานกวี',
              affinity: 40,
              memoryFlag: 'impressed_at_chrysanthemum_banquet',
            },
          },
          failText:
            'บทกวีของเจ้าฟังดูธรรมดาเกินไป เสียงหัวเราะแผ่วๆ ดังจากมุมโต๊ะ ทิ้งให้เจ้าจดจำความรู้สึกอัปยศไว้เป็นแรงผลักดัน',
          failEffect: {
            stats: { mind: -5, reputation: -3, intellect: 2 },
          },
        },
      },
      {
        id: 'network_nobles',
        label: 'เดินคารวะสนทนากับแขกผู้มีอิทธิพล',
        hint: 'ทดสอบบารมี · สร้างสายสัมพันธ์',
        resultText: 'เจ้าถือจอกสุราเดินทักทายอย่างมีมารยาทไร้ที่ติ',
        effect: {},
        statCheck: {
          stat: 'charisma',
          difficulty: 42,
          successText:
            'เสน่ห์และวาทศิลป์ของเจ้าทำให้เหล่าคุณชายคุณหนูประทับใจยิ่งนัก ได้สหายในวงสังคมชั้นสูงมาอีกคน',
          successEffect: {
            stats: { charisma: 6, reputation: 8 },
            clanPrestige: 2,
          },
          failText:
            'เจ้าพูดจาติดขัดและไม่ทันมุกตลกของพวกขุนนาง ทำให้ต้องหลบมานั่งเงียบๆ ท้ายสวนตลอดคืน',
          failEffect: {
            stats: { mind: -4, reputation: -2 },
          },
        },
      },
      {
        id: 'enjoy_wine_alone',
        label: 'หลีกไปชมจันทร์และดื่มสุราเงียบๆ',
        hint: 'จิตใจ +8 · ปัญญา +2',
        resultText:
          'ความวุ่นวายจอมปลอมในงานเลี้ยงไม่น่าสนใจเท่ารสสุราดอกเบญจมาศใต้แสงจันทร์สีเงิน ค่ำคืนนั้นเจ้าสงบใจได้มากขึ้น',
        effect: {
          stats: { mind: 8, intellect: 2 },
        },
      },
    ],
  },
  {
    id: 'yt_mock_county_exam',
    category: 'youth',
    title: 'ซ้อมสอบเคอจวี่ระดับอำเภอ',
    hanzi: '模擬',
    narrative:
      'อาจารย์ประกาศเปิดสนามสอบจำลองเพื่อคัดตัวแทนอำเภอเข้าชิงชัยระดับเมือง บรรยากาศตึงเครียดจนได้ยินเสียงพู่กันขีดเขียนบนกระดาษซวนชัดเจน',
    weight: 14,
    requirements: { minAge: 14, maxAge: 19 },
    choices: [
      {
        id: 'take_exam_now',
        label: 'ลงสนามทดสอบปัญญาจริงทันที',
        hint: 'เริ่มมินิเกมสอบเคอจวี่',
        resultText: 'เจ้าจัดกระดาษและฝนหมึกอย่างมั่นคง พร้อมรับบททดสอบแรกของชีวิต!',
        effect: {
          stats: { intellect: 2 },
          triggerMinigame: {
            kind: 'exam',
            examTier: 'county',
            contextTitle: 'การสอบซ้อมเคอจวี่ระดับอำเภอ',
          },
        },
      },
      {
        id: 'cram_night',
        label: 'อดหลับอดนอนอ่านตำราเพิ่มก่อนสอบปีหน้า',
        hint: 'ปัญญา +8 · พลานามัย -5 · จิตใจ -2',
        resultText:
          'แสงตะเกียงไม่ดับจนฟ้าสางหลายคืนติดกัน แม้ขอบตาคล้ำแต่เนื้อหาคัมภีร์ขงจื๊อและประวัติศาสตร์ก็ฝังลึกอยู่ในความจำแล้ว',
        effect: {
          stats: { intellect: 8, health: -5, mind: -2 },
        },
      },
      {
        id: 'withdraw_honestly',
        label: 'ขอสละสิทธิ์เพื่อทุ่มเทให้สายอื่น',
        hint: 'จิตใจ +4 · วรยุทธ์ +3',
        resultText:
          'เจ้าวางพู่กันลงแล้วเดินออกจากหอสอบ รู้ชัดแล้วว่าเก้าอี้ขุนนางอาจไม่ใช่ชะตาที่เจ้าต้องการที่สุด',
        effect: {
          stats: { mind: 4, martial: 3 },
        },
      },
    ],
  },
  {
    id: 'yt_border_skirmish_rumor',
    category: 'youth',
    title: 'ควันไฟชายแดนเหนือ',
    hanzi: '邊烽',
    narrative:
      'กองม้าเร็วควบผ่านเมืองพร้อมธงแดงฉุกเฉิน เป่าแตรประกาศระดมอาสาสมัครไปซ่อมกำแพงและคุ้มกันเสบียงชายแดน ชาวเมืองต่างตื่นตระหนกแต่เลือดหนุ่มสาวก็เริ่มเดือดพล่าน',
    weight: 14,
    requirements: { minAge: 16, maxAge: 19, eraMoods: ['border_war', 'chaos', 'declining'] },
    choices: [
      {
        id: 'volunteer_scout',
        label: 'อาสาเป็นพลสอดแนมล่วงหน้า',
        hint: 'ทดสอบวรยุทธ์ · ได้เกียรติยศและผลงาน',
        resultText: 'เจ้าผูกผ้าคาดหัวแล้วควบม้าลัดเลาะไปตามสันเขาหิมะ',
        effect: {},
        statCheck: {
          stat: 'martial',
          difficulty: 45,
          successText:
            'เจ้าตรวจพบกองกำลังซุ่มโจมตีของข้าศึกและแจ้งเตือนค่ายหลักทันเวลา! แม่ทัพถึงกับตบไหล่ชมเชยและมอบเงินรางวัลอย่างงาม',
          successEffect: {
            stats: { martial: 7, reputation: 12, charisma: 4 },
            merit: 18,
            silver: 3000,
          },
          failText:
            'เจ้าถูกธนูลูกหลงเฉี่ยวต้นแขนจนบาดเจ็บ ต้องคลานหนีกลับมาที่ค่ายพร้อมบาดแผลที่จะคอยเตือนใจไปอีกนาน',
          failEffect: {
            stats: { health: -14, mind: -6, martial: 3 },
            addCondition: 'chronic_wound',
          },
        },
      },
      {
        id: 'donate_grain',
        label: 'รวบรวมเงินและเสบียงส่งช่วยกองทัพ',
        hint: 'ใช้ 1,800 อีแปะ · ธรรมะ +8 · เกียรติ +10',
        costSilver: 1800,
        resultText:
          'ความเสียสละของเจ้าถูกจดไว้ในสมุดเกียรติยศของเมือง ชาวบ้านต่างกล่าวขานถึงน้ำใจของตระกูลเจ้า',
        effect: {
          stats: { karma: 8, reputation: 10, filial: 4 },
          clanPrestige: 2,
          peopleSupport: 5,
        },
      },
      {
        id: 'flee_south',
        label: 'เกลี้ยกล่อมครอบครัวให้อพยพลงใต้ชั่วคราว',
        hint: 'จิตใจ +3 · ปลอดภัยจากไฟสงคราม',
        resultText:
          'เจ้ามองเปลวควันไกลๆ ด้วยความหนาวใจ พยายามรักษาชีวิตของคนในบ้านให้พ้นคมดาบข้าศึกก่อนสิ่งอื่นใด',
        effect: {
          stats: { mind: 3, intellect: 3, karma: -1 },
        },
      },
    ],
  },
  {
    id: 'yt_famine_granary',
    category: 'youth',
    title: 'ฝูงชนอดอยากหน้ายุ้งฉาง',
    hanzi: '饑民',
    narrative:
      'ปีนี้ฝนแล้งหนัก ข้าวในนามีเพียงแกลบ ชาวบ้านผอมโซนับร้อยยืนเบียดเสียดหน้ายุ้งฉางหลวงที่ปิดตาย ดวงตาที่สิ้นหวังเริ่มเปลี่ยนเป็นประกายเกรี้ยวกราด',
    weight: 14,
    requirements: { minAge: 14, maxAge: 19, eraMoods: ['famine', 'chaos'] },
    choices: [
      {
        id: 'organize_porridge',
        label: 'ตั้งโรงทานแจกข้าวต้มแม้มีน้อยนิด',
        hint: 'ใช้ 1,500 อีแปะ · ธรรมะ +12 · ใจราษฎร +8',
        costSilver: 1500,
        resultText:
          'ข้าวต้มชามใสๆ ช่วยต่อลมหายใจให้คนแก่และเด็กนับสิบ แววตาขอบคุณเหล่านั้นเป็นพลังใจบริสุทธิ์ยิ่งกว่าทองคำ',
        effect: {
          stats: { karma: 12, reputation: 10, mind: 5 },
          peopleSupport: 8,
          setFlags: { famine_benefactor: true },
        },
      },
      {
        id: 'raid_corrupt_store',
        label: 'นำฝูงชนพังประตูยุ้งฉางที่ขุนนางกักตุน',
        hint: 'อธรรม -6 · ใจราษฎร +12 · ค่าหัว/ชื่อเสียงใต้ดินเพิ่ม',
        resultText:
          'ประตูลั่นครืนแล้วพังลง! ข้าวสารจำนวนมหาศาลหลั่งไหลสู่มือคนอดอยาก ชาวบ้านโห่ร้องเรียกเจ้าว่าวีรบุรุษ ทว่าหมายจับจากศาลเริ่มถูกเขียนขึ้นแล้ว!',
        effect: {
          stats: { martial: 5, karma: -6, reputation: 6 },
          peopleSupport: 12,
          notoriety: 15,
          bounty: 2500,
          setFlags: { broke_granary_youth: true },
        },
      },
      {
        id: 'hoard_and_survive',
        label: 'รีบกลับไปล็อกประตูเรือนรักษาเสบียงครอบครัว',
        hint: 'พลานามัย +3 · ธรรมะ -4',
        resultText:
          'เสียงทุบประตูและเสียงร้องไห้ดังตลอดคืน เจ้ากำด้ามมีดเฝ้ายุ้งข้าวเล็กๆ ของบ้านตนด้วยความระทึกขวัญ',
        effect: {
          stats: { health: 3, karma: -4, mind: -4 },
        },
      },
    ],
  },
  {
    id: 'yt_yunnan_herbal_guide',
    category: 'youth',
    title: 'หมอยาชนเผ่ากลางหมอกยูนนาน',
    hanzi: '苗醫',
    narrative:
      'ป่าเขายูนนานปกคลุมด้วยหมอกสีม่วงจางๆ ชายชราชนเผ่าที่ห้อยพวงกระดูกสัตว์และตะกร้าสมุนไพรหยุดมองเจ้า "หน้าตาเจ้ามีกลิ่นอายเคราะห์ร้าย... อยากลองดูว่าพืชพิษและยาถอนต่างกันเพียงเส้นด้ายหรือไม่?"',
    weight: 16,
    requirements: { minAge: 13, maxAge: 19, regions: ['yunnan_exile'] },
    choices: [
      {
        id: 'learn_herbs',
        label: 'ติดตามเก็บสมุนไพรและเรียนรู้วิธีแก้พิษ',
        hint: 'ปัญญา +6 · พลานามัย +5 · ถอนพิษได้',
        resultText:
          'เจ้าต้องลุยลำธารเย็นและปีนผาชัน แต่ความรู้เรื่องสมุนไพรแก้พิษกู่และไข้ป่าที่ได้กลับมานั้นล้ำค่าประเมินไม่ได้',
        effect: {
          stats: { intellect: 6, health: 5 },
          cureCondition: 'gu_poison',
          setFlags: { knows_yunnan_herbs: true },
        },
      },
      {
        id: 'buy_antidote',
        label: 'ขอซื้อผงยาต้านพิษเก็บไว้ยามคับขัน',
        hint: 'ใช้ 1,600 อีแปะ · พลานามัย +6 · รักษาโรค',
        costSilver: 1600,
        resultText:
          'หมอยาชรายื่นขวดกระเบื้องเล็กๆ ให้พร้อมกำชับ "อย่าให้ใครรู้ว่ามีมันอยู่ในอกเสื้อ คนชั่วในเมืองหลวงและวังหลังต่างก็อยากได้"',
        effect: {
          stats: { health: 6, mind: 3 },
          cureCondition: 'plague',
        },
      },
      {
        id: 'refuse_suspicious',
        label: 'ปฏิเสธเพราะกลัววิชาคุณไสย',
        hint: 'จิตใจ +2 · หลีกเลี่ยงพิษ',
        resultText:
          'หมอยาชราหัวเราะหึๆ แล้วเดินหายเข้าไปในดงหมอกหนาทึบโดยไม่พูดอะไรอีก',
        effect: {
          stats: { mind: 2 },
        },
      },
    ],
  },
  {
    id: 'yt_jianghu_valley_gate',
    category: 'youth',
    title: 'ประตูป่าหมอกสู่หุบเขายุทธภพ',
    hanzi: '谷門',
    narrative:
      'ศิลาสลักเก่าแก่ตั้งตระหง่านกลางช่องเขาสูง เสียงกระบี่ปะทะกันดังแว่วมาจากลานหินด้านบน ศิษย์เฝ้าประตูจ้องเจ้าเขม็ง "คนนอกไม่มีเทียบเชิญ จงวางกระบี่และถอยไป!"',
    weight: 16,
    requirements: { minAge: 14, maxAge: 19, regions: ['jianghu_valley'] },
    choices: [
      {
        id: 'show_respect_ask_entry',
        label: 'ประสานมือคำนับขอทดสอบฝีมือเป็นศิษย์',
        hint: 'วรยุทธ์ +5 · ชื่อเสียงยุทธภพ +6',
        resultText:
          'ศิษย์เฝ้าประตูมองท่าทางอันหนักแน่นของเจ้าก่อนพยักหน้าอนุญาตให้ขึ้นลานทดสอบ แม้หนทางจะยากลำบากแต่มันคือก้าวแรกสู่โลกยุทธภพ!',
        effect: {
          stats: { martial: 5, reputation: 3 },
          jianghuFame: 6,
        },
      },
      {
        id: 'spar_gatekeeper',
        label: 'ท้าประลองเปิดทางด้วยกำลัง',
        hint: 'เริ่มมินิเกมประลองยุทธ์',
        resultText: 'ศิษย์เฝ้าประตูแสยะยิ้มชักกระบี่ไม้ "หากทนได้สามกระบวนท่า ข้าจะให้เข้า!"',
        effect: {
          jianghuFame: 5,
          triggerMinigame: {
            kind: 'duel',
            contextTitle: 'ด่านทดสอบหน้าหุบเขายุทธภพ',
          },
        },
      },
      {
        id: 'climb_back_trail',
        label: 'แอบปีนหน้าผาด้านข้างชมการฝึกวิชา',
        hint: 'ปัญญา +4 · ลมปราณ +12 · วรยุทธ์ +3',
        resultText:
          'เจ้าเกาะรากไม้ไต่ขึ้นมาดูการเดินลมปราณและเพลงกระบี่จากมุมสูงอย่างเงียบกริบ เก็บเกี่ยวเคล็ดลับดีๆ ลงมาได้หลายกระบวนท่า',
        effect: {
          stats: { intellect: 4, martial: 3 },
          qiProgress: 12,
        },
      },
    ],
  },
  {
    id: 'yt_coastal_pirate_ship',
    category: 'youth',
    title: 'ใบเรือดำนอกอ่าวฝูเจี้ยน',
    hanzi: '海盜',
    narrative:
      'คลื่นลมชายฝั่งคำรามกึกก้อง เรือสำเภาใบดำติดธงกะโหลกจอดซุ่มหลังแนวโขดหิน ลูกเรือเถื่อนกำลังขนหีบสมบัติขึ้นฝั่งท่ามกลางความมืด',
    weight: 16,
    requirements: { minAge: 14, maxAge: 19, regions: ['fujian_coast'] },
    choices: [
      {
        id: 'report_navy',
        label: 'รีบแจ้งกองเรือตรวจการณ์ให้มาล้อมจับ',
        hint: 'ธรรมะ +8 · เกียรติ +10 · เงิน +2,500 อีแปะ',
        resultText:
          'กองทัพเรือบุกจู่โจมทันควัน ยึดทรัพย์คืนได้มหาศาล เจ้าได้รับรางวัลตอบแทนและชื่อเสียงในฐานะเยาวชนผู้กล้าหาญ',
        effect: {
          silver: 2500,
          stats: { karma: 8, reputation: 10 },
          merit: 10,
        },
      },
      {
        id: 'salvage_dropped_box',
        label: 'รอพวกมันจากไปแล้วเก็บหีบตกหล่น',
        hint: 'เงิน +3,200 อีแปะ · อธรรม -4',
        resultText:
          'เมื่อหาดกลับมาเงียบสงบ เจ้าพบหีบเครื่องเทศและเหรียญเงินต่างแดนที่พวกมันทำหล่นไว้ นำไปขายต่อได้ราคาดีทีเดียว',
        effect: {
          silver: 3200,
          stats: { karma: -4, mind: 3 },
        },
      },
      {
        id: 'contact_smugglers',
        label: 'เสนอตัวเป็นสายข่าวให้เรือดำ',
        hint: 'เงิน +3,800 อีแปะ · อธรรม -10 · ค่าหัว +12',
        resultText:
          'กัปตันโจรสลัดตาเดียวหัวเราะก้อง โยนถุงเหรียญเงินหนักอึ้งให้เจ้า "เด็กหัวไวอย่างนี้ ชายฝั่งต้องการยิ่งนัก!"',
        effect: {
          silver: 3800,
          stats: { karma: -10, charisma: 3 },
          notoriety: 12,
          setFlags: { coastal_smuggler_contact: true },
        },
      },
    ],
  },
  {
    id: 'yt_sick_parent_sacrifice',
    category: 'youth',
    title: 'เงามรณะคุกคามเรือนพ่อแม่',
    hanzi: '侍疾',
    narrative:
      'บิดาหรือมารดาล้มป่วยหนัก ไอเป็นเลือดทุกคืน หมอประจำอำเภอส่ายหน้าว่าต้องใช้โสมภูเขาเก่าแก่ซึ่งมีราคาแพงลิบลิ่วเกินกำลังครอบครัวในตอนนี้',
    speakerRelation: 'mother',
    speakerTitle: 'มารดา',
    weight: 12,
    requirements: { minAge: 14, maxAge: 19 },
    choices: [
      {
        id: 'buy_ginseng',
        label: 'ทุ่มเงินทั้งหมดซื้อโสมภูเขาชั้นดี',
        hint: 'ใช้ 3,000 อีแปะ · กตัญญู +15 · ธรรมะ +10',
        costSilver: 3000,
        resultText:
          'น้ำซุปโสมอุ่นๆ ค่อยๆ ดึงลมหายใจให้กลับมาคงที่อีกครา พ่อแม่กุมมือเจ้าทั้งน้ำตา คำว่ากตัญญูของเจ้าเลื่องลือไปทั่วทั้งตำบล!',
        effect: {
          stats: { filial: 15, karma: 10, reputation: 8 },
          npcAffinityDelta: { relation: 'mother', amount: 18 },
          addNpcMemory: { relation: 'mother', flag: 'bought_life_saving_ginseng' },
        },
      },
      {
        id: 'venture_mountain',
        label: 'ขึ้นเขาสูงฝ่าหมอกหาสมุนไพรด้วยตัวเอง',
        hint: 'ทดสอบพลานามัย · ประหยัดเงินและได้บุญหนัก',
        resultText: 'เจ้าแบกตะกร้าไม้ไผ่ปีนหน้าผาสูงที่เต็มไปด้วยหินลื่น',
        effect: {},
        statCheck: {
          stat: 'health',
          difficulty: 42,
          successText:
            'สวรรค์เมตตาคนกตัญญู! เจ้าพบโสมป่าอายุหลายสิบปีใต้รากสนยักษ์ นำกลับไปต้มยาได้ทันท่วงที อาการป่วยในเรือนทุเลาลงอย่างน่าอัศจรรย์',
          successEffect: {
            stats: { filial: 14, karma: 12, martial: 5, health: 3 },
            npcAffinityDelta: { relation: 'father', amount: 16 },
            addNpcMemory: { relation: 'father', flag: 'climbed_cliff_for_herb' },
          },
          failText:
            'เจ้าลื่นไถลลงเนินเขาก่อนจะหาโสมเจอ ได้แผลฟกช้ำและไข้หนาวกลับมา ทว่าความพยายามอันแน่วแน่ก็ทำให้ทั้งบ้านซาบซึ้งใจยิ่งนัก',
          failEffect: {
            stats: { health: -10, filial: 10, mind: -4 },
            addCondition: 'frost_fever',
          },
        },
      },
      {
        id: 'pray_and_tend',
        label: 'คอยดูแลเช็ดตัวและสวดมนต์ข้างเตียงไม่ห่าง',
        hint: 'กตัญญู +8 · จิตใจ -3 · ธรรมะ +6',
        resultText:
          'แม้ไม่มีเงินซื้อโสมชั้นยอด แต่ความรักและความอดทนของเจ้าก็ช่วยประคองจิตใจผู้ป่วยให้ผ่านพ้นคืนวิกฤตมาได้',
        effect: {
          stats: { filial: 8, karma: 6, mind: -3 },
        },
      },
    ],
  },
  {
    id: 'yt_mentor_farewell',
    category: 'youth',
    title: 'คำสั่งเสียของอาจารย์ผู้เฒ่า',
    hanzi: '師訓',
    narrative:
      'อาจารย์ผู้สั่งสอนเจ้ามาตั้งแต่เล็กเตรียมออกเดินทางกลับบ้านเกิดอันไกลโพ้น ท่านเรียกเจ้าเข้าไปดื่มชาถ้วยสุดท้ายในห้องไม้ไผ่ ทิ้งคำเตือนก่อนแยกจาก',
    weight: 12,
    oncePerLife: true,
    requirements: { minAge: 16, maxAge: 19 },
    choices: [
      {
        id: 'choose_righteous_path',
        label: 'รับคำสอนว่า "บุญคุณต้องทดแทน คนอ่อนแอต้องปกป้อง"',
        hint: 'ธรรมะ +10 · เกียรติ +6 · จิตใจ +5',
        resultText:
          'อาจารย์ลูบเครายิ้มพอใจ มอบพู่กันเก่าหรือด้ามมีดสลักอักษรเป็นเครื่องเตือนใจ "จำไว้เถิด ชื่อเสียงดีงามอยู่ยืนยาวกว่าอำนาจชั่วคราว"',
        effect: {
          stats: { karma: 10, reputation: 6, mind: 5 },
          setFlags: { mentor_path: 'righteous' },
        },
      },
      {
        id: 'choose_pragmatic_path',
        label: 'น้อมรับคติ "น้ำใสเกินไปย่อมไร้ปลา คนซื่อเกินไปย่อมไร้พวก"',
        hint: 'ปัญญา +7 · บารมี +5 · อธรรม -3',
        resultText:
          'อาจารย์พยักหน้าขรึมๆ "ในโลกความเป็นจริง ทั้งราชสำนักและยุทธภพต่างเต็มไปด้วยหมาป่า อย่าเป็นแกะให้ใครเชือดง่ายๆ"',
        effect: {
          stats: { intellect: 7, charisma: 5, karma: -3 },
          setFlags: { mentor_path: 'pragmatic' },
        },
      },
      {
        id: 'choose_vow_vengeance',
        label: 'เอ่ยอย่างเย็นชาว่า "แค้นต้องชำระ ไม่ว่านานเพียงใด"',
        hint: 'วรยุทธ์ +6 · อธรรม -8 · จิตใจ +4',
        resultText:
          'อาจารย์เงียบงันมองเจ้าด้วยสายตาทั้งเวทนาและหวั่นเกรง ก่อนเอ่ยเบาๆ "ขอให้คมดาบของเจ้าอย่าเผลอหันกลับมาฟันหัวใจตนเอง"',
        effect: {
          stats: { martial: 6, karma: -8, mind: 4 },
          setFlags: { mentor_path: 'vengeful' },
        },
      },
    ],
  },
  {
    id: 'yt_old_rival_rematch',
    category: 'youth',
    title: 'เงาอดีตกลับมาทวงคำตอบ',
    hanzi: '宿怨',
    narrative:
      'เจ้าอ้วนที่เคยเป็นอันธพาลประจำตรอก หรือศัตรูวัยเยาว์ที่ถูกเจ้าตอกกลับ บัดนี้เติบใหญ่เป็นหนุ่มฉกรรจ์ถือกระบองยืนขวางทางหน้าสะพาน สายตาเต็มไปด้วยไฟริษยา',
    weight: 10,
    requirements: { minAge: 16, maxAge: 19 },
    choices: [
      {
        id: 'settle_with_fist',
        label: 'ท้าประลองให้รู้แพ้รู้ชนะเด็ดขาด',
        hint: 'เริ่มมินิเกมประลองยุทธ์',
        resultText: 'เจ้าถอดเสื้อคลุมนอกออก ประกาศว่าจะจบเรื่องวัยเด็กให้สิ้นซากในวันนี้!',
        effect: {
          jianghuFame: 5,
          triggerMinigame: {
            kind: 'duel',
            contextTitle: 'สะสางแค้นวัยเยาว์กลางสะพาน',
          },
        },
      },
      {
        id: 'settle_with_wine',
        label: 'ชวนไปดื่มสุราแล้วหัวเราะลืมความหลัง',
        hint: 'ใช้ 800 อีแปะ · บารมี +7 · ธรรมะ +6',
        costSilver: 800,
        resultText:
          'อีกฝ่ายอึ้งไปเมื่อเห็นเจ้าใจกว้างไม่ถือสา สุดท้ายทั้งสองชนจอกกันจนเมาและเปลี่ยนศัตรูให้กลายเป็นมิตรเก่าที่พึ่งพาได้',
        effect: {
          stats: { charisma: 7, karma: 6, reputation: 4 },
          spawnNpc: {
            relation: 'friend',
            gender: 'male',
            roleTitle: 'สหายที่เคยเป็นอริ',
            affinity: 48,
            memoryFlag: 'forgave_youth_rival',
          },
        },
      },
      {
        id: 'intimidate_away',
        label: 'จ้องตาเย็นเฉียบไม่พูดสักคำแล้วเดินผ่าน',
        hint: 'ทดสอบบารมี · ดูว่าอีกฝ่ายจะกล้าลงมือไหม',
        resultText: 'ไอเย็นยะเยือกแผ่รอบตัวเจ้าขณะที่ก้าวเท้าเข้าใกล้อีกฝ่าย',
        effect: {},
        statCheck: {
          stat: 'charisma',
          difficulty: 40,
          successText:
            'แรงกดดันจากแววตาของเจ้าทำให้มืออีกฝ่ายสั่นระริก ไม่กล้าแม้แต่จะขยับตัวจนเจ้าเดินหายไปลับตา',
          successEffect: {
            stats: { charisma: 6, mind: 6, reputation: 4 },
          },
          failText:
            'อีกฝ่ายฉวยโอกาสฟาดกระบองเข้าที่หลังเจ้าจนล้มลง ก่อนหัวเราะเยาะแล้วเดินจากไปอย่างสะใจ',
          failEffect: {
            stats: { health: -10, mind: -6 },
          },
        },
      },
    ],
  },
  {
    id: 'yt_imperial_messenger_capital',
    category: 'youth',
    title: 'ขบวนราชทูตผ่านถนนหลวง',
    hanzi: '御道',
    narrative:
      'เสียงกลองมโหฬารและป้ายคำสั่งสีทอง "หลีกทาง!" ดังสนั่นทั่วท้องถนน ขบวนราชทูตจากวังหลวงเคลื่อนผ่านท่ามกลางฝูงชนที่คุกเข่าก้มหน้า ม้าอาชาศึกสีขาวผ่องดูสง่างามเหนือใคร',
    weight: 14,
    requirements: { minAge: 13, maxAge: 19, regions: ['capital'] },
    choices: [
      {
        id: 'observe_etiquette',
        label: 'คุกเข่าเรียบร้อยพร้อมแอบจำระเบียบขบวน',
        hint: 'ปัญญา +5 · กตัญญู +3 · เกียรติ +3',
        resultText:
          'เจ้าจดจำตำแหน่งธงและตรายศของขุนนางแต่ละขั้นได้อย่างแม่นยำ วันข้างหน้าหากได้เหยียบท้องพระโรง ความรู้เหล่านี้จะช่วยเจ้าไม่ให้พลาดพลั้ง',
        effect: {
          stats: { intellect: 5, filial: 3, reputation: 3 },
          setFlags: { learned_capital_protocol: true },
        },
      },
      {
        id: 'dream_throne',
        label: 'เงยหน้าแอบมองเกี้ยวทองคำด้วยใจเดือดพล่าน',
        hint: 'บารมี +6 · อธรรม -4 · ไฟทะเยอทะยานลุกโชน',
        resultText:
          '"บุรุษและสตรีเกิดมาเป็นคนเท่ากัน... เหตุใดคนผู้นั้นจึงได้นั่งบนเกี้ยวสูงเสียดฟ้า?" ความคิดต้องห้ามวาบขึ้นกลางอกก่อนเจ้ารีบก้มหน้าลงดังเดิม',
        effect: {
          stats: { charisma: 6, karma: -4, mind: 4 },
          setFlags: { forbidden_ambition_spark: true },
        },
      },
      {
        id: 'dodge_crowd',
        label: 'เบี่ยงตัวหลบเข้าโรงน้ำชาเลี่ยงความวุ่นวาย',
        hint: 'จิตใจ +4 · สงบสุข',
        resultText:
          'เจ้าจิบชาหลงจิ่งร้อนๆ มองผ่านม่านไม้ไผ่ ปล่อยให้เสียงเกือกม้าและความโอ่อ่าเหล่านั้นผ่านพ้นไปเหมือนเมฆลอย',
        effect: {
          stats: { mind: 4, health: 2 },
        },
      },
    ],
  },
  {
    id: 'yt_fortune_teller_bridge',
    category: 'youth',
    title: 'ซินแสดูโหงวเฮ้งกลางสะพาน',
    hanzi: '算命',
    narrative:
      'ผ้าป้ายเก่าๆ เขียนว่า "แม่นดั่งตาเห็น แลกกับอีแปะเพียงกำมือ" ชายชราหนวดเครายาวถึงอกเงยหน้าขึ้นทันทีที่เจ้าเดินเฉียดผ่าน พึมพำเสียงเย็น "ชะตามีเมฆดำพาดผ่าน แต่ซ่อนประกายหยกขาวไว้ข้างใต้"',
    weight: 11,
    requirements: { minAge: 14, maxAge: 19 },
    choices: [
      {
        id: 'pay_reading',
        label: 'จ่ายค่าดูดวงฟังคำทำนายเต็มรูปแบบ',
        hint: 'ใช้ 600 อีแปะ · จิตใจ +6 · ปัญญา +4',
        costSilver: 600,
        resultText:
          'ซินแสขีดเส้นบนแผ่นกระดาษและมอบคำแนะนำสามประโยค "ระวังคนใกล้ชิดยามรุ่งเรือง อย่ากลัวความมืดยามตกต่ำ และหมั่นรักษาสุขภาพให้พ้นปีชง"',
        effect: {
          stats: { mind: 6, intellect: 4, karma: 2 },
          setFlags: { fortune_warning_heard: true },
        },
      },
      {
        id: 'challenge_fortune',
        label: 'ท้าพิสูจน์ว่าคนธรรมดาพลิกฟ้าได้หรือไม่',
        hint: 'วรยุทธ์ +3 · จิตใจ +5 · ปัญญา +3',
        resultText:
          'ซินแสชะงักก่อนหัวเราะชอบใจ "ดีมาก! ในตำราของข้า คนที่ไม่เชื่อดวงมักเป็นคนเขียนประวัติศาสตร์หน้าใหม่เสมอ!"',
        effect: {
          stats: { martial: 3, mind: 5, intellect: 3 },
        },
      },
      {
        id: 'save_money',
        label: 'ยิ้มสุภาพแล้วเดินผ่านไปโดยไม่เสียเงิน',
        hint: 'จิตใจ +2 · ประหยัดเงิน',
        resultText:
          'เจ้าคิดว่าเงินทองควรเก็บไว้ใช้กับเรื่องที่จับต้องได้มากกว่าคำทำนายลมๆ แล้งๆ',
        effect: {
          stats: { mind: 2 },
        },
      },
    ],
  },
];
