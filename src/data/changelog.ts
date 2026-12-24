export type ChangelogItemKind = 'new' | 'improve' | 'fix';

export interface ChangelogItem {
  kind: ChangelogItemKind;
  text: string;
}

export interface ChangelogRelease {
  version: string;
  date: string;
  title: string;
  highlights: ChangelogItem[];
}

export const APP_VERSION = 'v1.2';

/**
 * Release notes shown in-game to players (newest first).
 * Pure Thai only, Western/Arabic digits (0-9) only.
 */
export const CHANGELOG_RELEASES: ChangelogRelease[] = [
  {
    version: 'v1.2',
    date: '24 ธ.ค. 2026',
    title: 'ไอคอนมังกรทองคำ ยกเครื่องหน้าคอม Full HD/2K/4K และภาษาอ่านง่ายทั้งเกม',
    highlights: [
      { kind: 'new', text: 'เพิ่มหน้าต่างบันทึกการอัปเดต (Changelog) กดดูได้จากป้ายเวอร์ชันและเมนูหลัก' },
      { kind: 'new', text: 'ไอคอนแอปใหม่ "ตรามังกรทองคำและมุกหยก" รองรับหน้าจอโฮม iPhone / Android (PNG 180/192/512)' },
      { kind: 'new', text: 'เพิ่มคีย์ลัด 1–5 สลับหน้าแท็บ และ Tab / Shift+Tab วนเปลี่ยนหน้าได้ต่อเนื่อง' },
      { kind: 'improve', text: 'จัดหน้าคอมใหม่: บันทึกชะตาชีวิตอยู่กลางจอ และเพิ่มแท็บกิจกรรมไว้ฝั่งขวา (5 แท็บ)' },
      { kind: 'improve', text: 'สเกลขนาด UI และหน้าต่างทั้งหมดอัตโนมัติสำหรับจอ Full HD, 2K และ 4K' },
      { kind: 'improve', text: 'ปรับคำศัพท์ทั้งเกมเป็นภาษาไทยที่เข้าใจง่ายทันที (สุขภาพ, ความสุข, เสน่ห์, ชื่อเสียง, คุณธรรม, 4 ฤดู ฯลฯ)' },
      { kind: 'fix', text: 'แก้คีย์ลัดให้กดติดได้ทั้งคีย์บอร์ดภาษาไทยและภาษาอังกฤษ (ถอด 1–4 เลือกตอบเหตุการณ์ออก)' },
      { kind: 'fix', text: 'แก้ปุ่ม "โตขึ้นอีกปี" ที่ซ้อน 2 อันและทับข้อความบนคอม' },
      { kind: 'fix', text: 'เปลี่ยนตัวเลขในช่องเซฟเป็นเลขสากล (1–5) ทั้งหมด ไม่มีเลขไทยหรือตัวอักษรจีนในไอคอน' },
    ],
  },
  {
    version: 'v1.1',
    date: '24 ธ.ค. 2026',
    title: 'ฟอนต์ใหม่ หน้าปกโฉมใหม่ และระบบบัญชีออนไลน์',
    highlights: [
      { kind: 'new', text: 'เปลี่ยนมาใช้ฟอนต์ Anuphan และ Prompt ทั้งเกม คมชัด อ่านง่ายขึ้น' },
      { kind: 'new', text: 'เพิ่มระบบบัญชี Google, ซิงก์เซฟคลาวด์ 5 ช่อง, ตราความสำเร็จ และประวัติตระกูล' },
      { kind: 'new', text: 'เพิ่มกระดานผู้นำแห่งแผ่นดิน (เรียงตามแต้ม ทรัพย์สมบัติ และรุ่นตระกูล)' },
      { kind: 'new', text: 'เพิ่มระบบตรวจสอบข้อผิดพลาดอัตโนมัติ (Sentry) เพื่อให้เกมเสถียรขึ้น' },
      { kind: 'improve', text: 'ปรับหน้าปกบนคอมเป็นแบบ Split-screen การ์ดกระจกฝ้าขอบทองเต็มตา' },
      { kind: 'fix', text: 'แก้แถบปุ่มด้านบนบนมือถือจอเล็กไม่ให้บังชื่อเกมเวลาเลื่อนหน้าจอ' },
    ],
  },
  {
    version: 'v1',
    date: 'ธ.ค. 2026',
    title: 'เปิดตำนานลิขิตฟ้า (ชะตาเหนือแผ่นดิน)',
    highlights: [
      { kind: 'new', text: 'จำลองชีวิตจีนโบราณตั้งแต่วัยทารก 0 ปี สืบตระกูลข้ามรุ่นได้ไม่จำกัด' },
      { kind: 'new', text: 'ระบบแต่งหน้าตา SVG พร้อมออร่าลมปราณ 6 ระดับ (0–5)' },
      { kind: 'new', text: 'มินิเกมครบชุด: สอบขุนนาง, ประลองยุทธ์, กองคาราวาน, 3 เกมเสี่ยงโชค และ 4 เกมอาชีพ' },
      { kind: 'new', text: 'รองรับ 2 ธีม (กระดาษซวน/หมึกยามค่ำ), เพลงบรรยากาศ และติดตั้งลงมือถือ (PWA)' },
    ],
  },
];
