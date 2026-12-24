import React, { useState } from 'react';
import type {
  AccessoryStyle,
  AppearanceDNA,
  BeardStyle,
  BrowStyle,
  ExpressionMode,
  EyeStyle,
  FaceShape,
  ForeheadStyle,
  Gender,
  HairStyle,
  MarkStyle,
  MouthStyle,
  NoseStyle,
  QiRealm,
  ThemeMode,
  WardrobePreset,
} from '../../types/game';
import { ChinesePortrait } from './ChinesePortrait';

export interface AppearanceEditorProps {
  value: AppearanceDNA;
  onChange: (next: AppearanceDNA) => void;
  gender?: Gender;
  age?: number;
  wardrobe?: WardrobePreset;
  qiRealm?: QiRealm;
  disguisedAsMale?: boolean;
  theme?: ThemeMode;
  reducedMotion?: boolean;
  compact?: boolean;
  /** Optional external randomizer (e.g. engine's randomAppearance). Falls back to built-in randomizer. */
  onRandomize?: () => AppearanceDNA;
  /** Allow switching between auto wardrobe (changes with rank/sect) and custom robe colors */
  allowWardrobeOverride?: boolean;
  className?: string;
}

type EditorTab = 'face' | 'features' | 'hair' | 'marks' | 'attire';

const TABS: { id: EditorTab; label: string }[] = [
  { id: 'face', label: 'หน้า/หน้าผาก' },
  { id: 'features', label: 'ตา/คิ้ว/ปาก' },
  { id: 'hair', label: 'ทรงผม/หนวด' },
  { id: 'marks', label: 'ไฝ/รอยแผล' },
  { id: 'attire', label: 'ประดับ/ชุด' },
];

const FOREHEAD_OPTIONS: { id: ForeheadStyle; label: string }[] = [
  { id: 'soft_rounded', label: 'โค้งมนพอดี' },
  { id: 'parted_curtain', label: 'แสกกลางพริ้ว' },
  { id: 'side_sweep', label: 'ปัดข้างละมุน' },
  { id: 'full_wispy', label: 'หน้าม้าซีทรู' },
  { id: 'noble_high', label: 'หน้าผากสง่า' },
  { id: 'widow_peak', label: 'แหลมจอมยุทธ์' },
];

const ARCHETYPE_PRESETS: {
  id: string;
  label: string;
  patch: Partial<AppearanceDNA>;
}[] = [
  {
    id: 'jade_scholar',
    label: 'บัณฑิตหยก',
    patch: {
      faceShape: 'gentle_jade',
      foreheadStyle: 'parted_curtain',
      skinTone: '#f4e4cf',
      eyeStyle: 'calm',
      eyeColor: '#2f6b58',
      browStyle: 'sword',
      mouthStyle: 'neutral',
      hairStyle: 'half_up',
      hairColor: '#1c1816',
      beardStyle: 'none',
      markStyle: 'none',
      accessoryStyle: 'jade_pin',
    },
  },
  {
    id: 'wuxia_hero',
    label: 'จอมยุทธ์',
    patch: {
      faceShape: 'diamond',
      foreheadStyle: 'side_sweep',
      skinTone: '#edd4b7',
      eyeStyle: 'heroic',
      eyeColor: '#3a271c',
      browStyle: 'dragon_wing',
      mouthStyle: 'smirk',
      hairStyle: 'high_hero_tail',
      hairColor: '#1c1816',
      beardStyle: 'none',
      markStyle: 'none',
      accessoryStyle: 'silk_ribbon',
    },
  },
  {
    id: 'court_beauty',
    label: 'คุณหนูวังหลวง',
    patch: {
      faceShape: 'heart',
      foreheadStyle: 'parted_curtain',
      skinTone: '#f9efe2',
      eyeStyle: 'phoenix',
      eyeColor: '#4a3122',
      browStyle: 'willow',
      mouthStyle: 'cherry',
      hairStyle: 'flower_side_bun',
      hairColor: '#1c1816',
      beardStyle: 'none',
      markStyle: 'tear_mole',
      accessoryStyle: 'phoenix_hairpin',
    },
  },
  {
    id: 'sweet_maiden',
    label: 'สาวน้อยใสๆ',
    patch: {
      faceShape: 'oval',
      foreheadStyle: 'full_wispy',
      skinTone: '#f4e4cf',
      eyeStyle: 'starry',
      eyeColor: '#5c3c24',
      browStyle: 'crescent',
      mouthStyle: 'smile',
      hairStyle: 'bangs_sweet_bun',
      hairColor: '#2e241f',
      beardStyle: 'none',
      markStyle: 'none',
      accessoryStyle: 'flower_comb',
    },
  },
];

const FACE_OPTIONS: { id: FaceShape; label: string }[] = [
  { id: 'oval', label: 'หน้ารูปไข่' },
  { id: 'heart', label: 'รูปหัวใจ' },
  { id: 'diamond', label: 'หน้าเพชรคม' },
  { id: 'gentle_jade', label: 'หน้าหยกละมุน' },
  { id: 'sharp', label: 'หน้าเรียวคม' },
  { id: 'noble', label: 'หน้าทรงสูง' },
  { id: 'square', label: 'หน้าเหลี่ยม' },
  { id: 'round', label: 'หน้ากลมอิ่ม' },
];

const SKIN_SWATCHES: { hex: string; label: string }[] = [
  { hex: '#f9efe2', label: 'หยกขาวบริสุทธิ์' },
  { hex: '#f4e4cf', label: 'ขาวงาช้าง' },
  { hex: '#edd4b7', label: 'ขาวนวล' },
  { hex: '#e2be98', label: 'เหลืองอบอุ่น' },
  { hex: '#d3a67b', label: 'น้ำผึ้ง' },
  { hex: '#c08e63', label: 'กรำแดด' },
  { hex: '#a9764d', label: 'ทองแดงนักรบ' },
  { hex: '#e6dfd5', label: 'ซีดบัณฑิต' },
];

const EYE_OPTIONS: { id: EyeStyle; label: string }[] = [
  { id: 'calm', label: 'สงบนิ่ง' },
  { id: 'phoenix', label: 'ตาหงส์' },
  { id: 'starry', label: 'ตาประกายดาว' },
  { id: 'fox', label: 'ตาจิ้งจอก' },
  { id: 'heroic', label: 'ตาพยัคฆ์กล้า' },
  { id: 'sleepy', label: 'ตาเยิ้มละมุน' },
  { id: 'sharp', label: 'คมดุจเหยี่ยว' },
  { id: 'gentle', label: 'อ่อนโยน' },
  { id: 'narrow', label: 'เรียวรี' },
  { id: 'wide', label: 'กลมโต' },
];

const EYE_COLORS: { hex: string; label: string }[] = [
  { hex: '#3a271c', label: 'น้ำตาลหมึก' },
  { hex: '#8c5a22', label: 'อำพันทอง' },
  { hex: '#2f6b58', label: 'หยกมรกต' },
  { hex: '#2d4c73', label: 'ครามทะเล' },
  { hex: '#8c2429', label: 'แดงทับทิม' },
  { hex: '#583a6e', label: 'ม่วงอเมทิสต์' },
  { hex: '#585c63', label: 'เทาเมฆา' },
  { hex: '#1e1a18', label: 'ดำรัตติกาล' },
];

const BROW_OPTIONS: { id: BrowStyle; label: string }[] = [
  { id: 'sword', label: 'คิ้วกระบี่' },
  { id: 'dragon_wing', label: 'คิ้วหางมังกร' },
  { id: 'feathered', label: 'คิ้วขนเหยี่ยว' },
  { id: 'willow', label: 'คิ้วหลิว' },
  { id: 'crescent', label: 'คิ้วจันทร์เสี้ยว' },
  { id: 'arched', label: 'คิ้วโก่ง' },
  { id: 'thick', label: 'คิ้วดก' },
  { id: 'straight', label: 'คิ้วตรง' },
];

const NOSE_OPTIONS: { id: NoseStyle; label: string }[] = [
  { id: 'straight', label: 'โด่งตรง' },
  { id: 'delicate', label: 'เรียวบาง' },
  { id: 'aquiline', label: 'สันงุ้ม' },
  { id: 'button', label: 'กลมมน' },
];

const MOUTH_OPTIONS: { id: MouthStyle; label: string }[] = [
  { id: 'neutral', label: 'เรียบนิ่ง' },
  { id: 'cherry', label: 'ปากกระจับชาด' },
  { id: 'smile', label: 'แย้มยิ้ม' },
  { id: 'warm_grin', label: 'ยิ้มอบอุ่น' },
  { id: 'cool_parted', label: 'เผยอเย็นชา' },
  { id: 'smirk', label: 'ยิ้มมุมปาก' },
  { id: 'serene', label: 'อิ่มเอิบ' },
  { id: 'firm', label: 'เม้มแน่น' },
];

const HAIR_OPTIONS: { id: HairStyle; label: string }[] = [
  { id: 'half_up', label: 'รวบครึ่งศีรษะ' },
  { id: 'high_hero_tail', label: 'หางม้าสูงพู่ยาว' },
  { id: 'dragon_crown_hair', label: 'มวยมงกุฎมังกร' },
  { id: 'wavy_noble', label: 'ผมยาวลอนอ่อน' },
  { id: 'rogue_braid', label: 'เปียข้างจอมยุทธ์' },
  { id: 'twin_braids', label: 'เปียคู่ชนเผ่า' },
  { id: 'flower_side_bun', label: 'มวยข้างดอกหยก' },
  { id: 'loop_buns', label: 'ห่วงคู่ผูกโบว์' },
  { id: 'braided_crown', label: 'มงกุฎเปียรอบหัว' },
  { id: 'bangs_sweet_bun', label: 'หน้าม้ามวยหวาน' },
  { id: 'low_ribbon_bun', label: 'มวยต่ำเรียบหรู' },
  { id: 'topknot', label: 'มวยเกล้าชาย' },
  { id: 'scholar_bun', label: 'มวยบัณฑิต' },
  { id: 'wild_long', label: 'ผมยาวสยาย' },
  { id: 'braided', label: 'ถักเปีย' },
  { id: 'cloud_bun', label: 'มวยเมฆา' },
  { id: 'twin_buns', label: 'มวยคู่' },
  { id: 'court_updo', label: 'เกล้าสูงวังหลวง' },
  { id: 'ponytail', label: 'รวบหางม้า' },
  { id: 'shaved_monk', label: 'โกนศีรษะนักบวช' },
];

const HAIR_COLORS: { hex: string; label: string }[] = [
  { hex: '#1c1816', label: 'ดำขลับ' },
  { hex: '#202636', label: 'ครามรัตติกาล' },
  { hex: '#2e241f', label: 'น้ำตาลไหม้' },
  { hex: '#46372c', label: 'เกาลัดเข้ม' },
  { hex: '#8c6b42', label: 'ทองบรอนซ์' },
  { hex: '#5c5852', label: 'เทาดอกเลา' },
  { hex: '#b9bec4', label: 'เงินจันทรา' },
  { hex: '#d8d2c6', label: 'ขาวหิมะ' },
  { hex: '#542623', label: 'แดงเข้ม' },
];

const BEARD_OPTIONS: { id: BeardStyle; label: string }[] = [
  { id: 'none', label: 'ไร้หนวด' },
  { id: 'stubble', label: 'ตอเคราบาง' },
  { id: 'goatee', label: 'เคราแพะ' },
  { id: 'scholar_beard', label: 'หนวดบัณฑิต' },
  { id: 'general_beard', label: 'เคราแม่ทัพ' },
  { id: 'sage_beard', label: 'เคราปรมาจารย์' },
];

const MARK_OPTIONS: { id: MarkStyle; label: string }[] = [
  { id: 'none', label: 'ไม่มี' },
  { id: 'tear_mole', label: 'ไฝน้ำตาใต้ตา' },
  { id: 'beauty_mole', label: 'ไฝเสน่ห์' },
  { id: 'forehead_vermilion', label: 'แต้มชาดหน้าผาก' },
  { id: 'gold_leaf_mark', label: 'ลายกลีบเหมยทอง' },
  { id: 'demon_mark', label: 'ตราเทพมาร' },
  { id: 'cheek_scar', label: 'แผลเป็นแก้ม' },
  { id: 'brow_scar', label: 'แผลเป็นคิ้ว' },
  { id: 'eye_patch', label: 'ผ้าปิดตา' },
  { id: 'burn_mark', label: 'รอยไฟลวก' },
];

const ACCESSORY_OPTIONS: { id: AccessoryStyle; label: string }[] = [
  { id: 'none', label: 'ไม่สวม' },
  { id: 'jade_pin', label: 'ปิ่นหยกเมฆ' },
  { id: 'gold_pin', label: 'ปิ่นทองทับทิม' },
  { id: 'phoenix_hairpin', label: 'ปิ่นหงส์ระย้ามุก' },
  { id: 'jade_crown', label: 'มงกุฎหยกคุณชาย' },
  { id: 'gold_dragon_crown', label: 'มงกุฎมังกรทอง' },
  { id: 'flower_comb', label: 'หวีปิ่นดอกไม้' },
  { id: 'sheer_veil', label: 'ผ้าคลุมโปร่งบาง' },
  { id: 'pearl_earrings', label: 'ต่างหูมุกระย้า' },
  { id: 'silk_ribbon', label: 'ริบบิ้นไหม' },
  { id: 'cloth_headband', label: 'ผ้าคาดนักสู้' },
  { id: 'assassin_mask', label: 'ผ้าปิดหน้า' },
  { id: 'scholar_cap', label: 'หมวกบัณฑิต' },
  { id: 'iron_band', label: 'รัดเกล้าเหล็ก' },
  { id: 'straw_hat', label: 'หมวกฟาง' },
  { id: 'bamboo_hat', label: 'งอบไผ่จอมยุทธ์' },
];

const ROBE_COLORS: { hex: string; label: string }[] = [
  { hex: '#2e4e5c', label: 'ครามหม่น' },
  { hex: '#8f2521', label: 'แดงชาด' },
  { hex: '#3c5e4b', label: 'เขียวหยก' },
  { hex: '#593b52', label: 'ม่วงพลับพลึง' },
  { hex: '#c79a38', label: 'ทองอำพัน' },
  { hex: '#dfd8c8', label: 'ขาวเมฆา' },
  { hex: '#292626', label: 'ดำหมึก' },
  { hex: '#7c6244', label: 'น้ำตาลป่าน' },
];

const TRIM_COLORS: { hex: string; label: string }[] = [
  { hex: '#c9a14a', label: 'ขลิบทอง' },
  { hex: '#23201e', label: 'ขลิบหมึก' },
  { hex: '#a82820', label: 'ขลิบชาด' },
  { hex: '#4f8274', label: 'ขลิบหยก' },
  { hex: '#e6dfd1', label: 'ขลิบเงิน' },
  { hex: '#5c422c', label: 'ขลิบทองแดง' },
];

const PREVIEW_MOODS: { id: ExpressionMode; label: string }[] = [
  { id: 'calm', label: 'สงบ' },
  { id: 'happy', label: 'ยินดี' },
  { id: 'angry', label: 'โกรธ' },
  { id: 'sad', label: 'โศก' },
  { id: 'injured', label: 'บาดเจ็บ' },
  { id: 'shocked', label: 'ตกใจ' },
];

function pickOne<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function defaultRandomAppearance(gender: Gender): AppearanceDNA {
  const hairPool =
    gender === 'female'
      ? (['cloud_bun', 'twin_buns', 'court_updo', 'braided', 'wild_long'] as HairStyle[])
      : (['topknot', 'scholar_bun', 'wild_long', 'ponytail', 'braided'] as HairStyle[]);
  const beardPool =
    gender === 'female'
      ? (['none'] as BeardStyle[])
      : (['none', 'none', 'stubble', 'goatee', 'scholar_beard', 'general_beard'] as BeardStyle[]);
  const markPool: MarkStyle[] = [
    'none',
    'none',
    'none',
    'beauty_mole',
    gender === 'female' ? 'forehead_vermilion' : 'brow_scar',
    'cheek_scar',
  ];

  return {
    faceShape: pickOne(FACE_OPTIONS).id,
    skinTone: pickOne(SKIN_SWATCHES).hex,
    eyeStyle: pickOne(EYE_OPTIONS).id,
    browStyle: pickOne(BROW_OPTIONS).id,
    noseStyle: pickOne(NOSE_OPTIONS).id,
    mouthStyle: pickOne(MOUTH_OPTIONS).id,
    hairStyle: pickOne(hairPool),
    hairColor: pickOne(HAIR_COLORS.slice(0, 3)).hex,
    beardStyle: pickOne(beardPool),
    markStyle: pickOne(markPool),
    accessoryStyle: pickOne(ACCESSORY_OPTIONS).id,
    robeColor: pickOne(ROBE_COLORS).hex,
    robeTrimColor: pickOne(TRIM_COLORS).hex,
    overrideRobe: 'auto',
  };
}

export const AppearanceEditor: React.FC<AppearanceEditorProps> = ({
  value,
  onChange,
  gender = 'male',
  age = 22,
  wardrobe = 'scholar',
  qiRealm = 0,
  disguisedAsMale = false,
  theme = 'xuan',
  reducedMotion = false,
  compact = false,
  onRandomize,
  allowWardrobeOverride = true,
  className = '',
}) => {
  const [tab, setTab] = useState<EditorTab>('face');
  const [previewExpression, setPreviewExpression] = useState<ExpressionMode>('calm');

  const update = <K extends keyof AppearanceDNA>(key: K, nextVal: AppearanceDNA[K]) => {
    onChange({ ...value, [key]: nextVal });
  };

  const handleRandomize = () => {
    const next = onRandomize ? onRandomize() : defaultRandomAppearance(gender);
    onChange({ ...next, overrideRobe: value.overrideRobe ?? next.overrideRobe ?? 'auto' });
  };

  const robeMode = value.overrideRobe ?? 'auto';

  const chipStyle = (active: boolean): React.CSSProperties => ({
    padding: compact ? '6px 9px' : '7px 11px',
    borderRadius: 8,
    fontSize: compact ? '0.76rem' : '0.82rem',
    fontWeight: active ? 700 : 500,
    border: active
      ? '1.5px solid var(--accent-cinnabar, #b22b22)'
      : '1px solid var(--border-subtle, rgba(130, 104, 72, 0.34))',
    background: active
      ? 'var(--accent-cinnabar-soft, rgba(178, 43, 34, 0.12))'
      : 'var(--bg-surface-elevated, rgba(255, 250, 239, 0.72))',
    color: active ? 'var(--accent-cinnabar, #b22b22)' : 'var(--text-primary, #2b221a)',
    cursor: 'pointer',
    transition: reducedMotion ? 'none' : 'all 160ms ease',
    whiteSpace: 'nowrap',
  });

  const sectionLabelStyle: React.CSSProperties = {
    fontSize: '0.78rem',
    fontWeight: 700,
    color: 'var(--text-muted, #6f5d47)',
    marginBottom: 6,
  };

  const swatchRowStyle: React.CSSProperties = {
    display: 'flex',
    flexWrap: 'wrap',
    gap: 8,
  };

  return (
    <div
      className={`tm-appearance-editor ${compact ? 'is-compact' : ''} ${className}`.trim()}
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: compact ? 10 : 12,
        width: '100%',
        minWidth: 0,
        maxWidth: '100%',
      }}
    >
      {/* Live Portrait Preview Header */}
      <div className="tm-appearance-preview-head">
        <ChinesePortrait
          dna={value}
          age={age}
          gender={gender}
          expression={previewExpression}
          wardrobe={wardrobe}
          qiRealm={qiRealm}
          disguisedAsMale={disguisedAsMale}
          robeMode={robeMode}
          size={compact ? 96 : 112}
          theme={theme}
          reducedMotion={reducedMotion}
          title="ภาพตัวอย่างตัวละคร"
        />

        <div className="tm-appearance-preview-info">
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 6, width: '100%' }}>
            <span style={{ fontWeight: 700, fontSize: compact ? '0.88rem' : '0.96rem', color: 'var(--text-primary, #2b221a)' }}>
              โฉมหน้าตัวละคร
            </span>
            <button
              type="button"
              onClick={handleRandomize}
              style={{
                padding: '5px 12px',
                borderRadius: 999,
                fontSize: '0.78rem',
                fontWeight: 700,
                border: '1px solid var(--accent-cinnabar, #b22b22)',
                background: 'var(--accent-cinnabar, #b22b22)',
                color: '#faf3e4',
                cursor: 'pointer',
              }}
            >
              สุ่มโฉม
            </button>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, justifyContent: 'inherit' }}>
            {PREVIEW_MOODS.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setPreviewExpression(m.id)}
                style={{
                  padding: '3px 8px',
                  borderRadius: 999,
                  fontSize: '0.72rem',
                  fontWeight: previewExpression === m.id ? 700 : 500,
                  border:
                    previewExpression === m.id
                      ? '1px solid var(--accent-gold, #9a6e1d)'
                      : '1px solid var(--border-subtle, rgba(130,104,72,0.3))',
                  background:
                    previewExpression === m.id
                      ? 'var(--accent-gold-soft, rgba(181, 134, 42, 0.18))'
                      : 'transparent',
                  color: 'var(--text-secondary, #5a4634)',
                  cursor: 'pointer',
                }}
              >
                {m.label}
              </button>
            ))}
          </div>

          <div style={{ fontSize: '0.73rem', color: 'var(--text-muted, #6f5d47)', lineHeight: 1.38, overflowWrap: 'anywhere' }}>
            {robeMode === 'auto'
              ? 'ชุดและหมวกจะเปลี่ยนอัตโนมัติตามยศขุนนาง สำนัก และชะตาชีวิต'
              : 'ใช้สีชุดและขลิบที่กำหนดเองทุกช่วงชีวิต'}
          </div>
        </div>
      </div>

      {/* One-Tap Archetype Presets */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
        <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted, #6f5d47)' }}>
          ชุดแต่งด่วน (กดเริ่มแล้วค่อยปรับต่อได้)
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 6 }}>
          {ARCHETYPE_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => onChange({ ...value, ...preset.patch })}
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 3,
                padding: '5px 4px',
                borderRadius: 10,
                border: '1px solid var(--border-subtle, rgba(130, 104, 72, 0.3))',
                background: 'var(--bg-surface, rgba(255, 250, 239, 0.72))',
                cursor: 'pointer',
                minWidth: 0,
              }}
            >
              <ChinesePortrait
                dna={{ ...value, ...preset.patch }}
                age={Math.max(18, age)}
                gender={gender}
                expression={previewExpression}
                wardrobe={wardrobe}
                qiRealm={0}
                disguisedAsMale={disguisedAsMale}
                robeMode={robeMode}
                size={46}
                theme={theme}
                showFrame={false}
                showQiAura={false}
                transparentBg
                reducedMotion
              />
              <span
                style={{
                  fontSize: '0.72rem',
                  fontWeight: 700,
                  color: 'var(--text-primary, #2b221a)',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  maxWidth: '100%',
                }}
              >
                {preset.label}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Category Tabs */}
      <div
        role="tablist"
        aria-label="หมวดปรับแต่งรูปลักษณ์"
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: 6,
          width: '100%',
          minWidth: 0,
        }}
      >
        {TABS.map((t) => {
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(t.id)}
              style={{
                padding: compact ? '5px 9px' : '6px 10px',
                borderRadius: 999,
                fontSize: compact ? '0.74rem' : '0.78rem',
                fontWeight: active ? 700 : 500,
                border: active
                  ? '1.5px solid var(--accent-cinnabar, #b22b22)'
                  : '1px solid var(--border-subtle, rgba(130, 104, 72, 0.3))',
                background: active ? 'var(--accent-cinnabar, #b22b22)' : 'transparent',
                color: active ? '#faf3e4' : 'var(--text-secondary, #5a4634)',
                cursor: 'pointer',
                whiteSpace: 'nowrap',
              }}
            >
              {t.label}
            </button>
          );
        })}
      </div>

      {/* Tab Panels */}
      <div
        role="tabpanel"
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: 12,
          padding: compact ? 10 : 12,
          borderRadius: 10,
          border: '1px solid var(--border-subtle, rgba(130, 104, 72, 0.28))',
          background: 'var(--bg-surface, rgba(255, 250, 239, 0.6))',
        }}
      >
        {tab === 'face' && (
          <>
            <div>
              <div style={sectionLabelStyle}>หน้าผาก / หน้าม้า (เลือกแนวไรผมได้)</div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 6 }}>
                {FOREHEAD_OPTIONS.map((o) => {
                  const active = (value.foreheadStyle ?? 'soft_rounded') === o.id;
                  return (
                    <button
                      key={o.id}
                      type="button"
                      onClick={() => update('foreheadStyle', o.id)}
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        gap: 2,
                        padding: '4px 3px 5px',
                        borderRadius: 10,
                        border: active
                          ? '2px solid var(--accent-cinnabar, #b22b22)'
                          : '1px solid var(--border-subtle, rgba(130, 104, 72, 0.3))',
                        background: active
                          ? 'var(--accent-cinnabar-soft, rgba(178, 43, 34, 0.12))'
                          : 'var(--bg-surface-elevated, #fff9ec)',
                        cursor: 'pointer',
                        minWidth: 0,
                      }}
                    >
                      <ChinesePortrait
                        dna={{ ...value, foreheadStyle: o.id, accessoryStyle: 'none', overrideRobe: 'custom' }}
                        age={Math.max(18, age)}
                        gender={gender}
                        expression="calm"
                        wardrobe={undefined}
                        qiRealm={0}
                        disguisedAsMale={disguisedAsMale}
                        robeMode="custom"
                        size={48}
                        theme={theme}
                        showFrame={false}
                        showQiAura={false}
                        transparentBg
                        reducedMotion
                      />
                      <span style={{ fontSize: '0.72rem', fontWeight: active ? 700 : 500, color: 'var(--text-primary, #2b221a)', textAlign: 'center', lineHeight: 1.2 }}>
                        {o.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div style={sectionLabelStyle}>โครงหน้า</div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 6 }}>
                {FACE_OPTIONS.map((o) => {
                  const active = value.faceShape === o.id;
                  return (
                    <button
                      key={o.id}
                      type="button"
                      onClick={() => update('faceShape', o.id)}
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        gap: 2,
                        padding: '4px 3px 5px',
                        borderRadius: 10,
                        border: active
                          ? '2px solid var(--accent-cinnabar, #b22b22)'
                          : '1px solid var(--border-subtle, rgba(130, 104, 72, 0.3))',
                        background: active
                          ? 'var(--accent-cinnabar-soft, rgba(178, 43, 34, 0.12))'
                          : 'var(--bg-surface-elevated, #fff9ec)',
                        cursor: 'pointer',
                        minWidth: 0,
                      }}
                    >
                      <ChinesePortrait
                        dna={{ ...value, faceShape: o.id, hairStyle: 'topknot', foreheadStyle: 'noble_high', accessoryStyle: 'none', overrideRobe: 'custom' }}
                        age={Math.max(18, age)}
                        gender={gender}
                        expression="calm"
                        wardrobe={undefined}
                        qiRealm={0}
                        disguisedAsMale={disguisedAsMale}
                        robeMode="custom"
                        size={46}
                        theme={theme}
                        showFrame={false}
                        showQiAura={false}
                        transparentBg
                        reducedMotion
                      />
                      <span style={{ fontSize: '0.72rem', fontWeight: active ? 700 : 500, color: 'var(--text-primary, #2b221a)', textAlign: 'center', lineHeight: 1.2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '100%' }}>
                        {o.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div style={sectionLabelStyle}>โทนผิว</div>
              <div style={swatchRowStyle}>
                {SKIN_SWATCHES.map((s) => {
                  const active = value.skinTone.toLowerCase() === s.hex.toLowerCase();
                  return (
                    <button
                      key={s.hex}
                      type="button"
                      title={s.label}
                      aria-label={`โทนผิว ${s.label}`}
                      onClick={() => update('skinTone', s.hex)}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6,
                        padding: '5px 9px',
                        borderRadius: 999,
                        border: active
                          ? '2px solid var(--accent-cinnabar, #b22b22)'
                          : '1px solid var(--border-subtle, rgba(130, 104, 72, 0.34))',
                        background: 'var(--bg-surface-elevated, rgba(255,250,239,0.75))',
                        color: 'var(--text-primary, #2b221a)',
                        fontSize: '0.76rem',
                        cursor: 'pointer',
                      }}
                    >
                      <span
                        style={{
                          width: 16,
                          height: 16,
                          borderRadius: '50%',
                          background: s.hex,
                          border: '1px solid rgba(40,28,18,0.28)',
                          flexShrink: 0,
                        }}
                      />
                      <span>{s.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </>
        )}

        {tab === 'features' && (
          <>
            <div>
              <div style={sectionLabelStyle}>ดวงตา ({EYE_OPTIONS.length} แบบ)</div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 6 }}>
                {EYE_OPTIONS.map((o) => {
                  const active = value.eyeStyle === o.id;
                  return (
                    <button
                      key={o.id}
                      type="button"
                      onClick={() => update('eyeStyle', o.id)}
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        gap: 3,
                        padding: '5px 4px 6px',
                        borderRadius: 9,
                        border: active
                          ? '2px solid var(--accent-cinnabar, #b22b22)'
                          : '1px solid var(--border-subtle, rgba(130, 104, 72, 0.3))',
                        background: active
                          ? 'var(--accent-cinnabar-soft, rgba(178, 43, 34, 0.12))'
                          : 'var(--bg-surface-elevated, #fff9ec)',
                        cursor: 'pointer',
                        minWidth: 0,
                      }}
                    >
                      <div style={{ width: 48, height: 26, overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: 5, background: 'var(--bg-surface-muted)' }}>
                        <div style={{ transform: 'scale(1.65) translateY(2px)' }}>
                          <ChinesePortrait
                            dna={{ ...value, eyeStyle: o.id, accessoryStyle: 'none', overrideRobe: 'custom' }}
                            age={Math.max(18, age)}
                            gender={gender}
                            expression="calm"
                            wardrobe={undefined}
                            qiRealm={0}
                            disguisedAsMale={disguisedAsMale}
                            robeMode="custom"
                            size={44}
                            theme={theme}
                            showFrame={false}
                            showQiAura={false}
                            transparentBg
                            reducedMotion
                          />
                        </div>
                      </div>
                      <span style={{ fontSize: '0.72rem', fontWeight: active ? 700 : 500, color: 'var(--text-primary, #2b221a)', textAlign: 'center', lineHeight: 1.2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '100%' }}>
                        {o.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div style={sectionLabelStyle}>สีตา</div>
              <div style={swatchRowStyle}>
                {EYE_COLORS.map((c) => {
                  const active = (value.eyeColor ?? '#3a271c').toLowerCase() === c.hex.toLowerCase();
                  return (
                    <button
                      key={c.hex}
                      type="button"
                      title={c.label}
                      aria-label={c.label}
                      onClick={() => update('eyeColor', c.hex)}
                      style={{
                        width: 28,
                        height: 28,
                        borderRadius: '50%',
                        background: c.hex,
                        border: active
                          ? '2.5px solid var(--accent-cinnabar, #b22b22)'
                          : '1.5px solid rgba(40,28,18,0.28)',
                        boxShadow: active ? '0 0 0 2px #faf3e4 inset' : 'none',
                        cursor: 'pointer',
                      }}
                    />
                  );
                })}
              </div>
            </div>

            <div>
              <div style={sectionLabelStyle}>คิ้ว</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {BROW_OPTIONS.map((o) => (
                  <button
                    key={o.id}
                    type="button"
                    style={chipStyle(value.browStyle === o.id)}
                    onClick={() => update('browStyle', o.id)}
                  >
                    {o.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div style={sectionLabelStyle}>จมูก</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {NOSE_OPTIONS.map((o) => (
                  <button
                    key={o.id}
                    type="button"
                    style={chipStyle(value.noseStyle === o.id)}
                    onClick={() => update('noseStyle', o.id)}
                  >
                    {o.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div style={sectionLabelStyle}>ริมฝีปาก</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {MOUTH_OPTIONS.map((o) => (
                  <button
                    key={o.id}
                    type="button"
                    style={chipStyle(value.mouthStyle === o.id)}
                    onClick={() => update('mouthStyle', o.id)}
                  >
                    {o.label}
                  </button>
                ))}
              </div>
            </div>
          </>
        )}

        {tab === 'hair' && (
          <>
            <div>
              <div style={sectionLabelStyle}>ทรงผม ({HAIR_OPTIONS.length} แบบ)</div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 6 }}>
                {HAIR_OPTIONS.map((o) => {
                  const active = value.hairStyle === o.id;
                  return (
                    <button
                      key={o.id}
                      type="button"
                      onClick={() => update('hairStyle', o.id)}
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        gap: 2,
                        padding: '4px 3px 5px',
                        borderRadius: 10,
                        border: active
                          ? '2px solid var(--accent-cinnabar, #b22b22)'
                          : '1px solid var(--border-subtle, rgba(130, 104, 72, 0.3))',
                        background: active
                          ? 'var(--accent-cinnabar-soft, rgba(178, 43, 34, 0.12))'
                          : 'var(--bg-surface-elevated, #fff9ec)',
                        cursor: 'pointer',
                        minWidth: 0,
                      }}
                    >
                      <ChinesePortrait
                        dna={{ ...value, hairStyle: o.id, accessoryStyle: 'none', overrideRobe: 'custom' }}
                        age={Math.max(18, age)}
                        gender={gender}
                        expression="calm"
                        wardrobe={undefined}
                        qiRealm={0}
                        disguisedAsMale={disguisedAsMale}
                        robeMode="custom"
                        size={46}
                        theme={theme}
                        showFrame={false}
                        showQiAura={false}
                        transparentBg
                        reducedMotion
                      />
                      <span style={{ fontSize: '0.72rem', fontWeight: active ? 700 : 500, color: 'var(--text-primary, #2b221a)', textAlign: 'center', lineHeight: 1.2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '100%' }}>
                        {o.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div style={sectionLabelStyle}>สีผม (จะค่อยๆ หงอกขาวตามวัย)</div>
              <div style={swatchRowStyle}>
                {HAIR_COLORS.map((c) => {
                  const active = value.hairColor.toLowerCase() === c.hex.toLowerCase();
                  return (
                    <button
                      key={c.hex}
                      type="button"
                      onClick={() => update('hairColor', c.hex)}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6,
                        padding: '5px 9px',
                        borderRadius: 999,
                        border: active
                          ? '2px solid var(--accent-cinnabar, #b22b22)'
                          : '1px solid var(--border-subtle, rgba(130, 104, 72, 0.34))',
                        background: 'var(--bg-surface-elevated, rgba(255,250,239,0.75))',
                        color: 'var(--text-primary, #2b221a)',
                        fontSize: '0.76rem',
                        cursor: 'pointer',
                      }}
                    >
                      <span
                        style={{
                          width: 14,
                          height: 14,
                          borderRadius: '50%',
                          background: c.hex,
                          border: '1px solid rgba(40,28,18,0.35)',
                        }}
                      />
                      <span>{c.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div style={sectionLabelStyle}>หนวดเครา</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {BEARD_OPTIONS.map((o) => (
                  <button
                    key={o.id}
                    type="button"
                    style={chipStyle(value.beardStyle === o.id)}
                    onClick={() => update('beardStyle', o.id)}
                  >
                    {o.label}
                  </button>
                ))}
              </div>
            </div>
          </>
        )}

        {tab === 'marks' && (
          <div>
            <div style={sectionLabelStyle}>ไฝ ปาน และร่องรอยบนใบหน้า</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {MARK_OPTIONS.map((o) => (
                <button
                  key={o.id}
                  type="button"
                  style={chipStyle(value.markStyle === o.id)}
                  onClick={() => update('markStyle', o.id)}
                >
                  {o.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {tab === 'attire' && (
          <>
            {allowWardrobeOverride && (
              <div>
                <div style={sectionLabelStyle}>รูปแบบเครื่องแต่งกาย</div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  <button
                    type="button"
                    style={chipStyle(robeMode === 'auto')}
                    onClick={() => update('overrideRobe', 'auto')}
                  >
                    เปลี่ยนตามยศอัตโนมัติ
                  </button>
                  <button
                    type="button"
                    style={chipStyle(robeMode === 'custom')}
                    onClick={() => update('overrideRobe', 'custom')}
                  >
                    กำหนดสีชุดเอง
                  </button>
                </div>
              </div>
            )}

            <div>
              <div style={sectionLabelStyle}>เครื่องประดับศีรษะ / หมวก</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {ACCESSORY_OPTIONS.map((o) => (
                  <button
                    key={o.id}
                    type="button"
                    style={chipStyle(value.accessoryStyle === o.id)}
                    onClick={() => update('accessoryStyle', o.id)}
                  >
                    {o.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div style={sectionLabelStyle}>
                สีชุดหลัก {robeMode === 'auto' ? '(มีผลเมื่อเลือกกำหนดสีชุดเอง)' : ''}
              </div>
              <div style={swatchRowStyle}>
                {ROBE_COLORS.map((c) => {
                  const active = value.robeColor.toLowerCase() === c.hex.toLowerCase();
                  return (
                    <button
                      key={c.hex}
                      type="button"
                      onClick={() =>
                        onChange({
                          ...value,
                          robeColor: c.hex,
                          overrideRobe: allowWardrobeOverride ? 'custom' : value.overrideRobe,
                        })
                      }
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6,
                        padding: '5px 9px',
                        borderRadius: 999,
                        border: active
                          ? '2px solid var(--accent-cinnabar, #b22b22)'
                          : '1px solid var(--border-subtle, rgba(130, 104, 72, 0.34))',
                        background: 'var(--bg-surface-elevated, rgba(255,250,239,0.75))',
                        color: 'var(--text-primary, #2b221a)',
                        fontSize: '0.76rem',
                        cursor: 'pointer',
                      }}
                    >
                      <span
                        style={{
                          width: 14,
                          height: 14,
                          borderRadius: '50%',
                          background: c.hex,
                          border: '1px solid rgba(40,28,18,0.32)',
                        }}
                      />
                      <span>{c.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div style={sectionLabelStyle}>สีขลิบปกเสื้อ</div>
              <div style={swatchRowStyle}>
                {TRIM_COLORS.map((c) => {
                  const active = value.robeTrimColor.toLowerCase() === c.hex.toLowerCase();
                  return (
                    <button
                      key={c.hex}
                      type="button"
                      onClick={() =>
                        onChange({
                          ...value,
                          robeTrimColor: c.hex,
                          overrideRobe: allowWardrobeOverride ? 'custom' : value.overrideRobe,
                        })
                      }
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6,
                        padding: '5px 9px',
                        borderRadius: 999,
                        border: active
                          ? '2px solid var(--accent-cinnabar, #b22b22)'
                          : '1px solid var(--border-subtle, rgba(130, 104, 72, 0.34))',
                        background: 'var(--bg-surface-elevated, rgba(255,250,239,0.75))',
                        color: 'var(--text-primary, #2b221a)',
                        fontSize: '0.76rem',
                        cursor: 'pointer',
                      }}
                    >
                      <span
                        style={{
                          width: 14,
                          height: 14,
                          borderRadius: '50%',
                          background: c.hex,
                          border: '1px solid rgba(40,28,18,0.32)',
                        }}
                      />
                      <span>{c.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
