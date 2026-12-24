import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { ArrowRight, Compass } from 'lucide-react';
import { REGIONS } from '../../data/regions';
import type { RegionId } from '../../types/game';

export interface TravelTransitionOverlayProps {
  fromRegion: RegionId;
  toRegion: RegionId;
  reducedMotion: boolean;
  onDone: () => void;
}

export const TravelTransitionOverlay: React.FC<TravelTransitionOverlayProps> = ({
  fromRegion,
  toRegion,
  reducedMotion,
  onDone,
}) => {
  const fromDef = REGIONS[fromRegion];
  const toDef = REGIONS[toRegion];

  useEffect(() => {
    const durationMs = reducedMotion ? 260 : 820;
    const timer = window.setTimeout(onDone, durationMs);
    return () => window.clearTimeout(timer);
  }, [onDone, reducedMotion]);

  if (typeof document === 'undefined') return null;

  return createPortal(
    <div
      className={`tm-travel-overlay ${reducedMotion ? 'is-reduced' : 'anim-travel-fade'}`}
      role="status"
      aria-live="polite"
      onClick={onDone}
    >
      <div className={`tm-travel-card ${reducedMotion ? '' : 'anim-travel-slide'}`}>
        <div className="tm-travel-icon">
          <Compass size={26} />
        </div>
        <div className="tm-travel-hanzi">{toDef?.shortTitle ?? toDef?.name ?? 'เดินทาง'}</div>
        <div className="tm-travel-route">
          <span>{fromDef?.shortTitle ?? 'เมืองเดิม'}</span>
          <ArrowRight size={16} />
          <strong>{toDef?.name ?? 'จุดหมายใหม่'}</strong>
        </div>
        <div className="tm-muted" style={{ fontSize: '0.78rem' }}>
          ขบวนเดินทางกำลังเคลื่อนสู่แดนใหม่...
        </div>
      </div>
    </div>,
    document.body,
  );
};
