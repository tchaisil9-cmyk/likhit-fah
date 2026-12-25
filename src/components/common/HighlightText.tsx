import React from 'react';

/**
 * Pure React inline highlighter (no dangerouslySetInnerHTML) that emphasizes
 * key focus words across narratives in warm bold gold (plus danger cinnabar
 * for warnings/penalties and jade for key successes).
 */
const HIGHLIGHT_PATTERN =
  /(「[^」]{1,40}」|\d[\d.,]*\s*(?:ตำลึงทอง|ตำลึงเงิน|อีแปะ|ปี|เดือน|ครั้ง|คน|แห่ง|ชิ้น|แต้ม|%|ระดับ|ขั้น)|รุ่นที่\s*\d+|อายุ\s*\d+\s*ปี|ตั้งท้องแล้ว!|ไม่ตั้งท้องในครั้งนี้|ตั้งครรภ์อยู่แล้ว|คลอดปีหน้า|ระวังไฟหึงหวง[^!)]*!?|ระวัง[^!)]*!?|ถูกคุมขัง|ถูกจับได้|ไม่สำเร็จ|ปฏิเสธ|ล้มเหลว|ล่วงลับ|ขาดทุน|บาดเจ็บ|ธาตุไฟเข้าแทรก|ติดคุก|พ้นโทษเป็นไทแล้ว!|หมั้นหมายแล้ว!|คู่หมั้น|คนรัก|ภรรยาเอก|ภรรยารอง|คู่แต่งงาน|เลื่อนขั้น|ทะลวงด่าน|ทะลวงขั้น|สำเร็จ|หนังสือสินสอดก่อนสมรส)/g;

const DANGER_TOKENS = [
  'ระวัง',
  'ถูกคุมขัง',
  'ถูกจับได้',
  'ไม่สำเร็จ',
  'ปฏิเสธ',
  'ล้มเหลว',
  'ล่วงลับ',
  'ขาดทุน',
  'บาดเจ็บ',
  'ธาตุไฟเข้าแทรก',
  'ติดคุก',
  'ไม่ตั้งท้อง',
];

const JADE_TOKENS = ['พ้นโทษเป็นไทแล้ว!', 'สำเร็จ', 'ตั้งท้องแล้ว!', 'คลอดปีหน้า'];

export const HighlightText: React.FC<{ text: string }> = ({ text }) => {
  if (!text) return null;
  const parts = text.split(HIGHLIGHT_PATTERN);
  return (
    <>
      {parts.map((part, idx) => {
        if (!part) return null;
        // Odd indices from String.prototype.split with a single capturing group are matches
        if (idx % 2 === 1) {
          const isDanger = DANGER_TOKENS.some((t) => part.includes(t));
          const isJade = !isDanger && JADE_TOKENS.some((t) => part.includes(t));
          const cls = isDanger
            ? 'tm-hl-danger'
            : isJade
              ? 'tm-hl-jade'
              : 'tm-hl-gold';
          return (
            <strong key={idx} className={cls}>
              {part}
            </strong>
          );
        }
        return <React.Fragment key={idx}>{part}</React.Fragment>;
      })}
    </>
  );
};
