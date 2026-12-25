import React from 'react';
import { Sparkles, X } from 'lucide-react';
import { SealBadge } from '../common';
import {
  APP_VERSION,
  CHANGELOG_RELEASES,
  type ChangelogItemKind,
  type ChangelogSize,
} from '../../data/changelog';

export interface ChangelogModalProps {
  open: boolean;
  reducedMotion: boolean;
  onClose: () => void;
}

const KIND_META: Record<ChangelogItemKind, { label: string; badgeClass: string }> = {
  new: { label: 'ใหม่', badgeClass: 'tm-badge-jade' },
  improve: { label: 'ปรับปรุง', badgeClass: 'tm-badge-gold' },
  fix: { label: 'แก้ไข', badgeClass: 'tm-badge-cinnabar' },
};

const SIZE_META: Record<ChangelogSize, { label: string; badgeClass: string }> = {
  small: { label: 'อัปเดตเล็ก', badgeClass: '' },
  medium: { label: 'อัปเดตกลาง', badgeClass: 'tm-badge-gold' },
  large: { label: 'อัปเดตใหญ่', badgeClass: 'tm-badge-cinnabar' },
};

export const ChangelogModal: React.FC<ChangelogModalProps> = ({
  open,
  reducedMotion,
  onClose,
}) => {
  if (!open) return null;

  return (
    <div
      className="tm-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="บันทึกการอัปเดต"
      onClick={onClose}
    >
      <div
        className={`tm-modal-panel tm-modal-panel-wide ${reducedMotion ? '' : 'anim-ink-reveal'}`}
        onClick={(e) => e.stopPropagation()}
        style={{
          maxHeight: '86dvh',
          display: 'flex',
          flexDirection: 'column',
          gap: '0.75rem',
        }}
      >
        <div className="tm-row-between">
          <div className="tm-row" style={{ gap: '0.5rem' }}>
            <SealBadge text="ข่าว" size={32} tone="gold" reducedMotion={reducedMotion} />
            <div>
              <h2 style={{ margin: 0, fontSize: '1.08rem' }}>บันทึกการอัปเดต</h2>
              <div className="tm-muted" style={{ fontSize: '0.78rem' }}>
                เวอร์ชันปัจจุบัน {APP_VERSION}
              </div>
            </div>
          </div>
          <button type="button" className="tm-icon-btn" onClick={onClose} aria-label="ปิดหน้าต่าง">
            <X size={18} />
          </button>
        </div>

        <div
          className="tm-stack"
          style={{
            gap: '0.7rem',
            overflowY: 'auto',
            flex: 1,
            paddingRight: '0.15rem',
          }}
        >
          {CHANGELOG_RELEASES.map((rel, idx) => (
            <section
              key={rel.version}
              className={`tm-card ${idx === 0 ? 'tm-card-gold' : ''}`}
              style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}
            >
              <div className="tm-row-between" style={{ flexWrap: 'wrap', gap: '0.35rem' }}>
                <div className="tm-row" style={{ gap: '0.4rem', flexWrap: 'wrap' }}>
                  <span
                    className={`tm-badge ${idx === 0 ? 'tm-badge-gold' : ''}`}
                    style={{ fontFamily: 'var(--font-display)', fontWeight: 700 }}
                  >
                    {idx === 0 && <Sparkles size={12} />}
                    {rel.version}
                  </span>
                  <span className={`tm-badge ${SIZE_META[rel.size].badgeClass}`}>
                    {SIZE_META[rel.size].label}
                  </span>
                  {idx === 0 && (
                    <span className="tm-badge tm-badge-jade">ล่าสุด</span>
                  )}
                </div>
                <span className="tm-muted" style={{ fontSize: '0.78rem' }}>
                  {rel.date}
                </span>
              </div>

              <h3 style={{ margin: 0, fontSize: '0.98rem', color: 'var(--text-primary)' }}>
                {rel.title}
              </h3>

              <ul
                style={{
                  listStyle: 'none',
                  margin: 0,
                  padding: 0,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.42rem',
                }}
              >
                {rel.highlights.map((item, i) => {
                  const meta = KIND_META[item.kind];
                  return (
                    <li
                      key={`${rel.version}-${i}`}
                      style={{
                        display: 'flex',
                        alignItems: 'flex-start',
                        gap: '0.48rem',
                        fontSize: '0.88rem',
                        lineHeight: 1.55,
                      }}
                    >
                      <span
                        className={`tm-badge ${meta.badgeClass}`}
                        style={{ flexShrink: 0, marginTop: 2, fontSize: '0.72rem' }}
                      >
                        {meta.label}
                      </span>
                      <span>{item.text}</span>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>

        <button type="button" className="tm-btn tm-btn-primary tm-btn-block" onClick={onClose}>
          รับทราบ
        </button>
      </div>
    </div>
  );
};
