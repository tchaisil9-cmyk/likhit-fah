import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Baby, Check, Dices } from 'lucide-react';
import { ChinesePortrait } from '../common';
import { FEMALE_GIVEN_NAMES, MALE_GIVEN_NAMES } from '../../data/names';
import type { NpcPerson, ThemeMode } from '../../types/game';
import { playSound } from '../../utils/audio';

export interface BabyNamingModalProps {
  baby: NpcPerson;
  familyName: string;
  theme: ThemeMode;
  reducedMotion: boolean;
  remainingCount?: number;
  onConfirmName: (babyId: string, fullName: string, renamed: boolean) => void;
}

function extractGivenName(fullName: string, familyName: string): string {
  if (familyName && fullName.startsWith(familyName) && fullName.length > familyName.length) {
    return fullName.slice(familyName.length);
  }
  return fullName;
}

function pickRandomGiven(gender: NpcPerson['gender'], exclude: string): string {
  const pool = gender === 'male' ? MALE_GIVEN_NAMES : FEMALE_GIVEN_NAMES;
  const filtered = pool.filter((n) => n !== exclude);
  const list = filtered.length > 0 ? filtered : pool;
  return list[Math.floor(Math.random() * list.length)];
}

export const BabyNamingModal: React.FC<BabyNamingModalProps> = ({
  baby,
  familyName,
  theme,
  reducedMotion,
  remainingCount = 1,
  onConfirmName,
}) => {
  const initialGiven = extractGivenName(baby.name, familyName);
  const [givenDraft, setGivenDraft] = useState(initialGiven);

  useEffect(() => {
    setGivenDraft(extractGivenName(baby.name, familyName));
  }, [baby.id, baby.name, familyName]);

  const trimmed = givenDraft.trim();
  const finalFullName = trimmed ? `${familyName}${trimmed}` : baby.name;

  const handleRandomize = () => {
    playSound('brush');
    setGivenDraft(pickRandomGiven(baby.gender, givenDraft));
  };

  const handleConfirm = (useCurrentRandom = false) => {
    playSound('guzheng');
    const chosenName = useCurrentRandom ? baby.name : finalFullName;
    onConfirmName(baby.id, chosenName, chosenName !== baby.name);
  };

  return createPortal(
    <div
      className="tm-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="ตั้งชื่อทายาทคนใหม่"
      style={{ zIndex: 138 }}
    >
      <div
        className={`tm-modal-panel ${reducedMotion ? '' : 'anim-ink-reveal'}`}
        onClick={(e) => e.stopPropagation()}
        style={{ maxWidth: 400, textAlign: 'center' }}
      >
        <div
          className="tm-row"
          style={{ justifyContent: 'center', gap: '0.4rem', marginBottom: '0.3rem' }}
        >
          <Baby size={20} color="var(--accent-gold)" />
          <h2 style={{ margin: 0, fontSize: '1.16rem' }}>ทายาทคนใหม่ถือกำเนิด!</h2>
        </div>

        <div className="tm-muted" style={{ fontSize: '0.8rem', marginBottom: '0.65rem' }}>
          {baby.gender === 'male' ? 'เพศชาย' : 'เพศหญิง'}
          {baby.motherName ? ` · มารดา: ${baby.motherName}` : ''}
          {remainingCount > 1 ? ` · เหลือตั้งชื่ออีก ${remainingCount} คน` : ''}
        </div>

        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '0.7rem' }}>
          <ChinesePortrait
            dna={baby.appearance}
            age={0}
            gender={baby.gender}
            expression="happy"
            size={104}
            theme={theme}
            showFrame
            reducedMotion={reducedMotion}
          />
        </div>

        <div className="tm-card" style={{ padding: '0.68rem 0.78rem', textAlign: 'left', marginBottom: '0.75rem' }}>
          <label
            htmlFor="baby-given-name"
            className="tm-muted"
            style={{ display: 'block', fontSize: '0.76rem', marginBottom: '0.35rem' }}
          >
            ตั้งชื่อให้บุตร (แซ่「{familyName}」นำหน้าอัตโนมัติ)
          </label>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            <span
              className="tm-badge tm-badge-gold"
              style={{ fontSize: '0.86rem', padding: '0.38rem 0.58rem', flexShrink: 0 }}
            >
              {familyName}
            </span>
            <input
              id="baby-given-name"
              type="text"
              className="tm-input"
              maxLength={20}
              value={givenDraft}
              onChange={(e) => setGivenDraft(e.target.value)}
              placeholder="พิมพ์ชื่อลูก..."
              style={{ flex: 1, minWidth: 0, padding: '0.44rem 0.6rem', fontSize: '0.92rem' }}
            />
            <button
              type="button"
              className="tm-btn tm-btn-sm"
              style={{ flexShrink: 0, padding: '0.44rem 0.58rem' }}
              onClick={handleRandomize}
              title="สุ่มชื่อใหม่"
              aria-label="สุ่มชื่อใหม่"
            >
              <Dices size={16} />
              <span>สุ่ม</span>
            </button>
          </div>
          <div className="tm-muted" style={{ fontSize: '0.78rem', marginTop: '0.45rem', textAlign: 'center' }}>
            ชื่อเต็ม: <strong style={{ color: 'var(--text-primary)' }}>{finalFullName}</strong>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button
            type="button"
            className="tm-btn"
            style={{ flex: 1 }}
            onClick={() => handleRandomize()}
          >
            <Dices size={15} />
            <span>สุ่มชื่อใหม่</span>
          </button>
          <button
            type="button"
            className="tm-btn tm-btn-gold"
            style={{ flex: 1.25 }}
            onClick={() => handleConfirm(false)}
          >
            <Check size={16} />
            <span>ยืนยันชื่อนี้</span>
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
};
