import React, { useRef, useState } from 'react';
import { Download, History, RotateCcw, Trophy, Users } from 'lucide-react';
import { ChinesePortrait, SealBadge } from '../common';
import type { AncestorRecord, GameState, NpcPerson, ThemeMode } from '../../types/game';
import {
  MAX_DEATH_REWINDS,
  canRewindDeath,
  getDeathRewindTargetAge,
  getRemainingDeathRewinds,
} from '../../engine/yearEngine';
import { formatCurrency } from '../../utils/currency';
import { downloadEpitaphPng } from '../../utils/shareCard';
import { playSound } from '../../utils/audio';

export interface DeathSummaryModalProps {
  state: GameState;
  record: AncestorRecord;
  theme: ThemeMode;
  reducedMotion: boolean;
  onSelectHeir: (heirNpcId: string) => void;
  onStartNewLife: () => void;
  onRewindDeath?: () => void;
  isAdmin?: boolean;
  onSubmitLeaderboard?: (record: AncestorRecord) => Promise<void>;
  signedIn?: boolean;
}

export const DeathSummaryModal: React.FC<DeathSummaryModalProps> = ({
  state,
  record,
  theme,
  reducedMotion,
  onSelectHeir,
  onStartNewLife,
  onRewindDeath,
  isAdmin = false,
  onSubmitLeaderboard,
  signedIn = false,
}) => {
  const portraitRef = useRef<SVGSVGElement | null>(null);
  const [downloading, setDownloading] = useState(false);
  const [submittingBoard, setSubmittingBoard] = useState(false);
  const [submittedBoard, setSubmittedBoard] = useState(false);
  const [selectedHeirId, setSelectedHeirId] = useState<string | null>(null);
  const [showHeirPicker, setShowHeirPicker] = useState(false);
  const [confirmRewind, setConfirmRewind] = useState(false);

  const rewindAllowed = canRewindDeath(state, isAdmin);
  const remainingRewinds = getRemainingDeathRewinds(state, isAdmin);
  const rewindTargetAge = getDeathRewindTargetAge(state);
  const hasSnapshot = Boolean(
    (state.undoHistory && state.undoHistory.length > 0) || state.undoSnapshot,
  );

  const livingHeirs: NpcPerson[] = state.npcs.filter(
    (n) => n.alive && n.relation === 'child',
  );

  const handleDownloadPng = async () => {
    setDownloading(true);
    try {
      playSound('seal');
      await downloadEpitaphPng({
        record,
        theme,
        portraitSvgElement: portraitRef.current,
      });
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="tm-modal-backdrop" role="dialog" aria-modal="true" aria-label="ใบสรุปชีวิต">
      <div className={`tm-modal-panel tm-modal-panel-wide ${reducedMotion ? '' : 'anim-scroll-unfold'}`}>
        <div className="tm-epitaph-plaque">
          <div className="tm-muted" style={{ fontSize: '0.78rem', marginBottom: '0.35rem' }}>
            รุ่นที่ {record.generation} แห่งตระกูล{record.familyName} · {record.eraSummary}
          </div>

          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '0.5rem' }}>
            <ChinesePortrait
              ref={portraitRef}
              dna={record.appearance}
              age={record.ageAtDeath}
              gender={record.gender}
              expression="calm"
              qiRealm={record.qiRealm}
              size={128}
              theme={theme}
              showFrame
              reducedMotion={reducedMotion}
            />
          </div>

          <h2 style={{ margin: '0.2rem 0 0.15rem', fontSize: '1.35rem' }}>{record.fullName}</h2>
          <div className="tm-muted" style={{ fontSize: '0.84rem' }}>
            เกิดปีที่ {record.birthYear} — เสียชีวิตปีที่ {record.deathYear} (อายุ {record.ageAtDeath} ปี)
          </div>
          <div className="tm-muted" style={{ fontSize: '0.82rem', marginTop: '0.2rem' }}>
            สาเหตุการสิ้นอายุขัย: {record.causeOfDeath}
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.85rem',
              margin: '0.9rem 0 0.65rem',
              flexWrap: 'wrap',
            }}
          >
            <SealBadge
              text="ตำนาน"
              size={58}
              tone="cinnabar"
              animate={!reducedMotion}
              reducedMotion={reducedMotion}
            />
            <div style={{ textAlign: 'left' }}>
              <div className="tm-muted" style={{ fontSize: '0.74rem' }}>ฉายาจารึกชะตา</div>
              <div style={{ fontSize: '1.22rem', fontWeight: 800, color: 'var(--accent-cinnabar)' }}>
                {record.epitaphTitle}
              </div>
              <div style={{ fontWeight: 700, color: 'var(--accent-gold)', fontSize: '1rem' }}>
                {record.score.toLocaleString('en-US')} แต้มลิขิตฟ้า
              </div>
            </div>
          </div>

          <p className="tm-muted" style={{ margin: '0 0 0.75rem', fontSize: '0.86rem' }}>
            “{record.highestAchievement}”
          </p>

          <div
            className="tm-action-grid"
            style={{ textAlign: 'left', marginBottom: '0.85rem' }}
          >
            <div className="tm-card" style={{ padding: '0.5rem 0.65rem' }}>
              <div className="tm-muted" style={{ fontSize: '0.72rem' }}>ตำแหน่งสูงสุด</div>
              <strong style={{ fontSize: '0.86rem' }}>{record.officeTitle}</strong>
            </div>
            <div className="tm-card" style={{ padding: '0.5rem 0.65rem' }}>
              <div className="tm-muted" style={{ fontSize: '0.72rem' }}>ทรัพย์สมบัติสุดท้าย</div>
              <strong style={{ fontSize: '0.86rem' }}>
                {formatCurrency(record.finalWealth, { compact: true })}
              </strong>
            </div>
            <div className="tm-card" style={{ padding: '0.5rem 0.65rem' }}>
              <div className="tm-muted" style={{ fontSize: '0.72rem' }}>คุณธรรม / กรรม</div>
              <strong style={{ fontSize: '0.86rem' }}>{record.karmaLabel}</strong>
            </div>
            <div className="tm-card" style={{ padding: '0.5rem 0.65rem' }}>
              <div className="tm-muted" style={{ fontSize: '0.72rem' }}>ชาติกำเนิด</div>
              <strong style={{ fontSize: '0.86rem' }}>{record.originTitle}</strong>
            </div>
          </div>

          {confirmRewind ? (
            <div
              className="tm-card tm-stack"
              style={{
                gap: '0.55rem',
                padding: '0.85rem',
                borderColor: 'var(--accent-gold)',
                background: 'var(--bg-surface-elevated, var(--bg-surface))',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.4rem', fontWeight: 700, color: 'var(--accent-gold)' }}>
                <History size={17} />
                <span>ยืนยันการย้อนเวลากลับ</span>
              </div>
              <div className="tm-muted" style={{ fontSize: '0.83rem', lineHeight: 1.55 }}>
                {hasSnapshot
                  ? `ย้อนกลับไปต้นปีวัย ${rewindTargetAge} ปี ก่อนถึงวาระสิ้นอายุขัย`
                  : `ฟื้นคืนชะตากลับไปวัย ${rewindTargetAge} ปี พร้อมฟื้นฟูสุขภาพ`}
                <br />
                {isAdmin
                  ? 'สิทธิ์ผู้ดูแลระบบ: ย้อนเวลาได้ไม่จำกัดครั้ง'
                  : `จะใช้สิทธิ์ย้อนเวลา 1 ครั้ง (หลังใช้จะเหลือ ${Math.max(0, remainingRewinds - 1)}/${MAX_DEATH_REWINDS} ครั้ง)`}
              </div>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button
                  type="button"
                  className="tm-btn"
                  style={{ flex: 1 }}
                  onClick={() => setConfirmRewind(false)}
                >
                  ยกเลิก
                </button>
                <button
                  type="button"
                  className="tm-btn tm-btn-gold"
                  style={{ flex: 1 }}
                  onClick={() => {
                    setConfirmRewind(false);
                    onRewindDeath?.();
                  }}
                >
                  <History size={15} />
                  <span>ย้อนเวลาเลย</span>
                </button>
              </div>
            </div>
          ) : !showHeirPicker ? (
            <div className="tm-stack" style={{ gap: '0.5rem' }}>
              {onRewindDeath && (
                <button
                  type="button"
                  className="tm-btn tm-btn-block"
                  style={
                    rewindAllowed
                      ? {
                          background: 'linear-gradient(135deg, #1b5e50 0%, #2a7f6c 100%)',
                          borderColor: '#d9b55f',
                          color: '#f8f2e4',
                          fontWeight: 700,
                          boxShadow: '0 4px 14px rgba(27, 94, 80, 0.28)',
                        }
                      : undefined
                  }
                  disabled={!rewindAllowed}
                  onClick={() => {
                    playSound('guzheng');
                    setConfirmRewind(true);
                  }}
                >
                  <History size={16} />
                  <span>
                    {isAdmin
                      ? 'ย้อนเวลากลับ (ผู้ดูแล: ไม่จำกัด)'
                      : rewindAllowed
                        ? `ย้อนเวลากลับ (เหลือ ${remainingRewinds}/${MAX_DEATH_REWINDS} ครั้ง)`
                        : `ย้อนเวลากลับ (ใช้ครบ ${MAX_DEATH_REWINDS}/${MAX_DEATH_REWINDS} ครั้งแล้ว)`}
                  </span>
                </button>
              )}

              <button
                type="button"
                className="tm-btn tm-btn-gold tm-btn-block"
                disabled={downloading}
                onClick={handleDownloadPng}
              >
                <Download size={16} />
                <span>{downloading ? 'กำลังสร้างใบสรุปชีวิต...' : 'บันทึกใบสรุปชีวิต (PNG)'}</span>
              </button>

              {onSubmitLeaderboard && signedIn && (
                <button
                  type="button"
                  className="tm-btn tm-btn-block"
                  style={{ borderColor: 'var(--border-gold)' }}
                  disabled={submittingBoard || submittedBoard}
                  onClick={async () => {
                    setSubmittingBoard(true);
                    try {
                      await onSubmitLeaderboard(record);
                      setSubmittedBoard(true);
                    } finally {
                      setSubmittingBoard(false);
                    }
                  }}
                >
                  <Trophy size={16} />
                  <span>
                    {submittedBoard
                      ? 'จารึกขึ้นกระดานผู้นำแล้ว'
                      : submittingBoard
                        ? 'กำลังส่งคะแนน...'
                        : 'ส่งขึ้นกระดานผู้นำ'}
                  </span>
                </button>
              )}

              {livingHeirs.length > 0 && (
                <button
                  type="button"
                  className="tm-btn tm-btn-primary tm-btn-block"
                  onClick={() => {
                    setShowHeirPicker(true);
                    setSelectedHeirId(
                      livingHeirs.find((h) => h.isHeir)?.id ?? livingHeirs[0].id,
                    );
                    playSound('guzheng');
                  }}
                >
                  <Users size={16} />
                  <span>สืบชะตาเป็นทายาท ({livingHeirs.length} คน)</span>
                </button>
              )}

              <button
                type="button"
                className="tm-btn tm-btn-block"
                onClick={onStartNewLife}
              >
                <RotateCcw size={16} />
                <span>เริ่มชะตาตระกูลใหม่</span>
              </button>
            </div>
          ) : (
            <div className="tm-stack" style={{ gap: '0.55rem', textAlign: 'left' }}>
              <div className="tm-row-between">
                <strong>เลือกทายาทผู้สืบสานนามสกุล{state.familyName}</strong>
                <button
                  type="button"
                  className="tm-btn tm-btn-sm tm-btn-ghost"
                  onClick={() => setShowHeirPicker(false)}
                >
                  ย้อนกลับ
                </button>
              </div>

              {livingHeirs.map((heir) => {
                const isSelected = selectedHeirId === heir.id;
                const share = heir.heirShare ?? Math.floor(100 / livingHeirs.length);
                return (
                  <button
                    key={heir.id}
                    type="button"
                    className={`tm-origin-card ${isSelected ? 'selected' : ''}`}
                    style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}
                    onClick={() => setSelectedHeirId(heir.id)}
                  >
                    <ChinesePortrait
                      dna={heir.appearance}
                      age={heir.age}
                      gender={heir.gender}
                      size={58}
                      theme={theme}
                      showFrame
                      reducedMotion={reducedMotion}
                    />
                    <div style={{ flex: 1 }}>
                      <div className="tm-row-between">
                        <strong>{heir.name}</strong>
                        <span className="tm-badge tm-badge-gold">มรดก {share}%</span>
                      </div>
                      <div className="tm-muted" style={{ fontSize: '0.78rem' }}>
                        อายุ {heir.age} ปี · ปัญญา {heir.stats.intellect} · วรยุทธ์ {heir.stats.martial} · เสน่ห์ {heir.stats.charisma}
                      </div>
                    </div>
                  </button>
                );
              })}

              <button
                type="button"
                className="tm-btn tm-btn-primary tm-btn-block"
                disabled={!selectedHeirId}
                onClick={() => {
                  if (selectedHeirId) {
                    playSound('gong');
                    onSelectHeir(selectedHeirId);
                  }
                }}
              >
                <span>ก้าวขึ้นสืบชะตาในรุ่นที่ {state.generation + 1}</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
