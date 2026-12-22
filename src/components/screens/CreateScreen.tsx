import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Compass,
  Dice5,
  MapPin,
  Sparkles,
  User,
} from 'lucide-react';
import { AppearanceEditor, SealBadge } from '../common';
import {
  ANCIENT_SURNAMES,
  FEMALE_GIVEN_NAMES,
  MALE_GIVEN_NAMES,
  ORIGINS,
  REGIONS,
  TRAIT_MAP,
} from '../../data';
import { randomAppearance } from '../../engine';
import type {
  AppearanceDNA,
  Gender,
  OriginId,
  ThemeMode,
} from '../../types/game';
import { formatCurrency } from '../../utils/currency';
import { pick, pickMany } from '../../utils/rng';
import { playSound } from '../../utils/audio';

export interface CreateCharacterPayload {
  originId: OriginId | 'random';
  gender: Gender;
  surname: string;
  givenName: string;
  appearance: AppearanceDNA;
}

export interface CreateScreenProps {
  theme: ThemeMode;
  reducedMotion: boolean;
  onBack: () => void;
  onStart: (payload: CreateCharacterPayload) => void;
}

export const CreateScreen: React.FC<CreateScreenProps> = ({
  theme,
  reducedMotion,
  onBack,
  onStart,
}) => {
  const [gender, setGender] = useState<Gender>('male');
  const [selectedOrigin, setSelectedOrigin] = useState<OriginId | 'random'>('scholar');
  const [surname, setSurname] = useState<string>(() => pick(ANCIENT_SURNAMES).th);
  const [givenName, setGivenName] = useState<string>(() => pick(MALE_GIVEN_NAMES));
  const [appearance, setAppearance] = useState<AppearanceDNA>(() =>
    randomAppearance('male', 'scholar'),
  );
  const [previewTraitIds, setPreviewTraitIds] = useState<string[]>([]);

  const activeOrigin = useMemo(
    () => (selectedOrigin === 'random' ? null : ORIGINS.find((o) => o.id === selectedOrigin) ?? ORIGINS[0]),
    [selectedOrigin],
  );

  const startingRegion = activeOrigin ? REGIONS[activeOrigin.startingRegion] : null;

  const handleGenderChange = (nextGender: Gender) => {
    setGender(nextGender);
    setGivenName(pick(nextGender === 'male' ? MALE_GIVEN_NAMES : FEMALE_GIVEN_NAMES));
    setAppearance(randomAppearance(nextGender, activeOrigin?.id));
    playSound('brush');
  };

  const handleRandomName = () => {
    setSurname(pick(ANCIENT_SURNAMES).th);
    setGivenName(pick(gender === 'male' ? MALE_GIVEN_NAMES : FEMALE_GIVEN_NAMES));
    playSound('brush');
  };

  const handleRandomAppearance = (): AppearanceDNA => {
    const next = randomAppearance(gender, activeOrigin?.id);
    setAppearance(next);
    playSound('brush');
    return next;
  };

  const handleDestinyRandom = () => {
    const nextGender: Gender = Math.random() < 0.5 ? 'male' : 'female';
    const nextOrigin = pick(ORIGINS);
    setGender(nextGender);
    setSelectedOrigin(nextOrigin.id);
    setSurname(pick(ANCIENT_SURNAMES).th);
    setGivenName(pick(nextGender === 'male' ? MALE_GIVEN_NAMES : FEMALE_GIVEN_NAMES));
    setAppearance(randomAppearance(nextGender, nextOrigin.id));
    setPreviewTraitIds(pickMany(Object.keys(TRAIT_MAP), 2));
    playSound('guzheng');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    playSound('gong');
    onStart({
      originId: selectedOrigin,
      gender,
      surname: surname.trim() || pick(ANCIENT_SURNAMES).th,
      givenName:
        givenName.trim() || pick(gender === 'male' ? MALE_GIVEN_NAMES : FEMALE_GIVEN_NAMES),
      appearance,
    });
  };

  return (
    <div className="tm-create-screen anim-ink-reveal">
      <div
        className="tm-row-between"
        style={{ marginBottom: '0.85rem', flexWrap: 'wrap', gap: '0.5rem' }}
      >
        <button type="button" className="tm-btn tm-btn-sm" onClick={onBack}>
          <ArrowLeft size={16} />
          <span>กลับหน้าหลัก</span>
        </button>
        <button type="button" className="tm-btn tm-btn-gold tm-btn-sm" onClick={handleDestinyRandom}>
          <Dice5 size={16} />
          <span>ชะตาฟ้ากำหนด</span>
        </button>
        <div className="tm-row" style={{ width: '100%', minWidth: 0 }}>
          <SealBadge text="命" size={30} tone="cinnabar" reducedMotion={reducedMotion} />
          <div style={{ minWidth: 0 }}>
            <div style={{ fontWeight: 700, fontSize: '1.05rem' }}>สลักชะตากำเนิด</div>
            <div className="tm-muted" style={{ fontSize: '0.76rem' }}>
              กำหนดนาม ชาติกำเนิด และรูปลักษณ์ก่อนลงสู่โลกมนุษย์
            </div>
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="tm-create-grid">
        {/* Left: Live Portrait & Appearance Editor */}
        <section className="tm-card-elevated">
          <div className="tm-section-header">
            <h2 className="tm-section-title">
              <User size={16} />
              <span>รูปลักษณ์และอาภรณ์</span>
            </h2>
            <span className="tm-badge tm-badge-gold">สด</span>
          </div>
          <AppearanceEditor
            value={appearance}
            onChange={setAppearance}
            gender={gender}
            age={18}
            wardrobe={
              activeOrigin?.id === 'official'
                ? 'official_low'
                : activeOrigin?.id === 'merchant'
                  ? 'merchant'
                  : activeOrigin?.id === 'scholar'
                    ? 'scholar'
                    : activeOrigin?.id === 'martial_clan'
                      ? 'sect_righteous'
                      : activeOrigin?.id === 'orphan'
                        ? 'beggar'
                        : 'peasant'
            }
            theme={theme}
            reducedMotion={reducedMotion}
            onRandomize={handleRandomAppearance}
            allowWardrobeOverride
          />
        </section>

        {/* Right: Identity, Gender, Origin & Traits */}
        <section className="tm-stack" style={{ gap: '0.9rem' }}>
          <div className="tm-card-elevated">
            <div className="tm-section-header">
              <h2 className="tm-section-title">
                <Sparkles size={16} />
                <span>นามและเพศสภาพ</span>
              </h2>
              <button
                type="button"
                className="tm-btn tm-btn-sm tm-btn-ghost"
                onClick={handleRandomName}
              >
                <Dice5 size={14} />
                <span>สุ่มชื่อ</span>
              </button>
            </div>

            <div className="tm-row" style={{ gap: '0.5rem', marginBottom: '0.75rem' }}>
              <button
                type="button"
                className={`tm-btn ${gender === 'male' ? 'tm-btn-primary' : ''}`}
                style={{ flex: 1 }}
                onClick={() => handleGenderChange('male')}
              >
                <span>บุรุษ (ชาย)</span>
              </button>
              <button
                type="button"
                className={`tm-btn ${gender === 'female' ? 'tm-btn-primary' : ''}`}
                style={{ flex: 1 }}
                onClick={() => handleGenderChange('female')}
              >
                <span>สตรี (หญิง)</span>
              </button>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1.35fr)',
                gap: '0.55rem',
                width: '100%',
              }}
            >
              <label className="tm-stack" style={{ gap: '0.2rem', minWidth: 0 }}>
                <span className="tm-muted">แซ่ (สกุล)</span>
                <input
                  className="tm-input"
                  value={surname}
                  maxLength={14}
                  onChange={(e) => setSurname(e.target.value)}
                  placeholder="เช่น หลี่, หวัง, เฉิน"
                />
              </label>
              <label className="tm-stack" style={{ gap: '0.2rem', minWidth: 0 }}>
                <span className="tm-muted">ชื่อตัว</span>
                <input
                  className="tm-input"
                  value={givenName}
                  maxLength={18}
                  onChange={(e) => setGivenName(e.target.value)}
                  placeholder="เช่น ชิงเฟิง, เยว่ซิน"
                />
              </label>
            </div>

            {gender === 'female' && (
              <p className="tm-muted" style={{ margin: '0.55rem 0 0', fontSize: '0.8rem' }}>
                หมายเหตุ: สตรีสามารถเลือกไต่เต้าในวังหลัง เป็นจอมยุทธ์หญิง/แม่ค้า หรือ
                <strong> ปลอมตัวเป็นชาย</strong> เพื่อแอบสอบเคอจวี่รับราชการได้
              </p>
            )}
          </div>

          <div className="tm-card-elevated">
            <div className="tm-section-header">
              <h2 className="tm-section-title">
                <Compass size={16} />
                <span>เลือกชาติกำเนิด (6 สาย)</span>
              </h2>
              <button
                type="button"
                className={`tm-btn tm-btn-sm ${selectedOrigin === 'random' ? 'tm-btn-primary' : ''}`}
                onClick={() => {
                  setSelectedOrigin('random');
                  playSound('brush');
                }}
              >
                <Dice5 size={14} />
                <span>สุ่มให้ฟ้าลิขิต</span>
              </button>
            </div>

            <div className="tm-origin-grid">
              {ORIGINS.map((origin) => {
                const isSelected = selectedOrigin === origin.id;
                const region = REGIONS[origin.startingRegion];
                return (
                  <button
                    key={origin.id}
                    type="button"
                    className={`tm-origin-card ${isSelected ? 'selected' : ''}`}
                    onClick={() => {
                      setSelectedOrigin(origin.id);
                      playSound('brush');
                    }}
                  >
                    <div className="tm-row-between">
                      <strong style={{ fontSize: '0.93rem' }}>{origin.name}</strong>
                      <span className="tm-hanzi tm-muted" style={{ fontSize: '0.8rem' }}>
                        {origin.hanzi}
                      </span>
                    </div>
                    <div
                      className="tm-muted"
                      style={{ fontSize: '0.78rem', marginTop: '0.18rem' }}
                    >
                      {origin.subtitle}
                    </div>
                    <div
                      className="tm-row tm-wrap"
                      style={{ gap: '0.32rem', marginTop: '0.45rem' }}
                    >
                      <span className="tm-badge">
                        <MapPin size={11} />
                        {region.shortTitle}
                      </span>
                      <span className="tm-badge tm-badge-gold">
                        {formatCurrency(origin.startingSilver, { compact: true })}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            {activeOrigin && startingRegion && (
              <div
                className="tm-card"
                style={{
                  marginTop: '0.75rem',
                  background: 'var(--bg-surface-muted)',
                  borderColor: 'var(--border-gold)',
                }}
              >
                <div className="tm-row-between" style={{ marginBottom: '0.28rem' }}>
                  <strong>{activeOrigin.name}</strong>
                  <span className="tm-badge tm-badge-indigo">
                    ภูมิลำเนา: {startingRegion.name}
                  </span>
                </div>
                <p style={{ margin: '0 0 0.45rem', fontSize: '0.86rem' }}>
                  {activeOrigin.description}
                </p>
                <div className="tm-muted" style={{ fontSize: '0.8rem' }}>
                  จุดเด่น: {activeOrigin.specialNote}
                </div>
                <div className="tm-muted" style={{ fontSize: '0.78rem', marginTop: '0.25rem' }}>
                  ถิ่นฐานเริ่มต้น: {startingRegion.description}
                </div>
              </div>
            )}

            {selectedOrigin === 'random' && (
              <div
                className="tm-card"
                style={{ marginTop: '0.75rem', background: 'var(--bg-surface-muted)' }}
              >
                <strong>ชะตาฟ้ากำหนด</strong>
                <p className="tm-muted" style={{ margin: '0.25rem 0 0' }}>
                  สวรรค์จะสุ่มชาติกำเนิดและภูมิลำเนาให้เมื่อเจ้าลืมตาดูโลกครั้งแรก
                </p>
              </div>
            )}

            <div className="tm-divider" />
            <div className="tm-row-between tm-wrap">
              <div>
                <div style={{ fontWeight: 700, fontSize: '0.86rem' }}>พรสวรรค์ประจำกาย</div>
                <div className="tm-muted" style={{ fontSize: '0.78rem' }}>
                  ระบบจะสุ่มพรสวรรค์ 2 อย่าง (ดี 2 หรือ ดี 1 เสีย 1) เมื่อถือกำเนิด
                </div>
              </div>
              {previewTraitIds.length > 0 && (
                <div className="tm-row tm-wrap" style={{ gap: '0.3rem' }}>
                  {previewTraitIds.map((tid) => {
                    const trait = TRAIT_MAP[tid];
                    if (!trait) return null;
                    return (
                      <span
                        key={tid}
                        className={`tm-badge ${
                          trait.polarity === 'positive'
                            ? 'tm-badge-jade'
                            : trait.polarity === 'negative'
                              ? 'tm-badge-cinnabar'
                              : 'tm-badge-gold'
                        }`}
                      >
                        {trait.name}
                      </span>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          <div className="tm-create-mobile-cta">
            <button
              type="submit"
              className="tm-btn tm-btn-primary tm-btn-lg tm-btn-block"
            >
              <Sparkles size={18} />
              <span>ถือกำเนิดสู่แผ่นดินจีน</span>
            </button>
          </div>
        </section>
      </form>
    </div>
  );
};
