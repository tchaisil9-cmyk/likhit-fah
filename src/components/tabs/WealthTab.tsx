import React, { useEffect, useState } from 'react';
import {
  ArrowDownRight,
  ArrowLeft,
  ArrowUpRight,
  Backpack,
  Building2,
  ChevronRight,
  Crown,
  Eye,
  Gem,
  Gift,
  Home,
  Landmark,
  Lock,
  Minus,
  Package,
  ScrollText,
  Shield,
  Sparkles,
  Store,
  Truck,
  Wallet,
} from 'lucide-react';
import {
  BUSINESS_DEFS,
  BUSINESS_LIST,
  GOODS_DEFS,
  GOODS_LIST,
  PROPERTY_LIST,
  REGION_LIST,
  REGIONS,
} from '../../data';
import {
  buyLuxuryItem,
  buyProperty,
  checkAgeGate,
  depositToBank,
  getActivityLimit,
  getActivityRemaining,
  getAnnualLivingCost,
  getBestSellRegions,
  getCaravanEscortCost,
  getRegionGoodsTrend,
  getRegionMarketPrice,
  getTotalNetWorth,
  getTravelCost,
  giftHeirloomToNpc,
  LUXURY_ITEMS,
  openBusiness,
  pawnHeirloom,
  redeemHeirloom,
  RELATION_LABELS_TH,
  replaceBusinessManager,
  sellHeirloom,
  sellProperty,
  startCaravanHaggle,
  STAT_LABELS_TH,
  toggleDisplayHeirloom,
  upgradeBusiness,
  withdrawFromBank,
  type ActionResult,
} from '../../engine';
import type {
  GameState,
  GoodsId,
  Heirloom,
  RegionId,
  StatKey,
} from '../../types/game';
import { formatCurrency } from '../../utils/currency';

export type WealthSubView =
  | 'hub'
  | 'bag'
  | 'bank'
  | 'luxury'
  | 'business'
  | 'property'
  | 'caravan';

export interface WealthTabProps {
  state: GameState;
  onAction: (result: ActionResult) => void;
  initialSubView?: WealthSubView;
  onSubViewChange?: (v: WealthSubView) => void;
}

type BagFilter = 'all' | 'heirloom' | 'deed' | 'luxury' | 'cargo';

const RARITY_META: Record<Heirloom['rarity'], { label: string; badgeClass: string }> = {
  common: { label: 'สามัญ', badgeClass: 'tm-badge' },
  fine: { label: 'ชั้นดี', badgeClass: 'tm-badge tm-badge-jade' },
  rare: { label: 'หายาก', badgeClass: 'tm-badge tm-badge-indigo' },
  imperial: { label: 'สมบัติหลวง', badgeClass: 'tm-badge tm-badge-gold' },
};

const LUXURY_CAT_LABELS: Record<'mount' | 'treasure' | 'estate', string> = {
  mount: 'ม้าศึกและพาหนะ',
  treasure: 'ของสะสมล้ำค่า',
  estate: 'อสังหาฯ ชั้นสูง',
};

const WEALTH_ART_BASE = `${import.meta.env.BASE_URL}images/wealth/`;

const WealthArt: React.FC<{
  src: string | null;
  alt: string;
  fallbackIcon: React.ReactNode;
}> = ({ src, alt, fallbackIcon }) => {
  const [broken, setBroken] = useState(false);

  if (!src || broken) {
    return (
      <div className="tm-wealth-art-fallback" aria-label={alt}>
        {fallbackIcon}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      className="tm-wealth-art"
      loading="lazy"
      onError={() => setBroken(true)}
    />
  );
};

function formatHeirloomBonuses(bonuses: Heirloom['bonuses']): string {
  const parts = (Object.entries(bonuses) as [StatKey, number | undefined][])
    .filter(([, val]) => typeof val === 'number' && val !== 0)
    .map(([key, val]) => `${STAT_LABELS_TH[key]} ${val! > 0 ? `+${val}` : val}`);
  return parts.join(' · ');
}

export const WealthTab: React.FC<WealthTabProps> = ({
  state,
  onAction,
  initialSubView = 'hub',
  onSubViewChange,
}) => {
  const [subView, setSubView] = useState<WealthSubView>(initialSubView);
  const [bagFilter, setBagFilter] = useState<BagFilter>('all');
  const [giftPickerId, setGiftPickerId] = useState<string | null>(null);
  const [bankAmount, setBankAmount] = useState<number>(5000);
  const [tradeRegion, setTradeRegion] = useState<RegionId>(state.character.regionId);
  const [tradeGoods, setTradeGoods] = useState<GoodsId>('silk');
  const [tradeQty, setTradeQty] = useState<number>(2);
  const [useEscort, setUseEscort] = useState<boolean>(true);

  useEffect(() => {
    setSubView(initialSubView);
  }, [initialSubView]);

  const navigate = (next: WealthSubView) => {
    setSubView(next);
    setGiftPickerId(null);
    onSubViewChange?.(next);
  };

  const netWorth = getTotalNetWorth(state);
  const bankSavings = state.bankSavings ?? 0;
  const projectedInterest = Math.round(bankSavings * 0.04);
  const annualLivingCost = getAnnualLivingCost(state);
  const ownedLuxuries = state.ownedLuxuries ?? [];
  const livingNpcs = state.npcs.filter((n) => n.alive);
  const totalCargoUnits = state.cargo.reduce((sum, c) => sum + c.quantity, 0);
  const ownedCargo = state.cargo.find((c) => c.goodsId === tradeGoods);
  const ownedCargoQty = ownedCargo?.quantity ?? 0;
  const pawnedCount = state.heirlooms.filter((h) => h.pawned).length;
  const displayedCount = state.heirlooms.filter((h) => h.displayed && !h.pawned).length;
  const totalBagCount =
    state.heirlooms.length + state.properties.length + ownedLuxuries.length + totalCargoUnits;

  const gBusiness = checkAgeGate(state.character.age, 'commerce_business');
  const remCaravan = getActivityRemaining(state, 'caravan');
  const limCaravan = getActivityLimit('caravan');
  const remUpgrade = getActivityRemaining(state, 'upgrade_business');
  const limUpgrade = getActivityLimit('upgrade_business');
  const remOpenBiz = getActivityRemaining(state, 'open_business');
  const limOpenBiz = getActivityLimit('open_business');
  const remBank = getActivityRemaining(state, 'bank_tx');
  const limBank = getActivityLimit('bank_tx');
  const remLuxury = getActivityRemaining(state, 'luxury_buy');
  const limLuxury = getActivityLimit('luxury_buy');

  const renderBackHeader = (title: string, subtitle?: string) => (
    <div className="tm-stack" style={{ gap: '0.32rem' }}>
      <button
        type="button"
        className="tm-btn tm-btn-sm"
        style={{ alignSelf: 'flex-start' }}
        onClick={() => navigate('hub')}
      >
        <ArrowLeft size={14} />
        <span>กลับหน้าทรัพย์สิน</span>
      </button>
      <div>
        <h2 className="tm-oml-heading" style={{ marginBottom: subtitle ? '0.12rem' : 0 }}>
          {title}
        </h2>
        {subtitle && (
          <div className="tm-muted" style={{ fontSize: '0.78rem' }}>
            {subtitle}
          </div>
        )}
      </div>
    </div>
  );

  // ---------- SUB-VIEW: กระเป๋าและของวิเศษ ----------
  if (subView === 'bag') {
    const showHeirlooms = bagFilter === 'all' || bagFilter === 'heirloom';
    const showDeeds = bagFilter === 'all' || bagFilter === 'deed';
    const showLuxuries = bagFilter === 'all' || bagFilter === 'luxury';
    const showCargo = bagFilter === 'all' || bagFilter === 'cargo';
    const ownedLuxuryDefs = LUXURY_ITEMS.filter((item) => ownedLuxuries.includes(item.id));

    return (
      <div className="tm-stack" style={{ gap: '0.68rem' }}>
        {renderBackHeader(
          'กระเป๋าและของวิเศษ',
          `ของวิเศษ ${state.heirlooms.length} · โฉนด ${state.properties.length} · ของหรู ${ownedLuxuryDefs.length} · สินค้า ${totalCargoUnits} หน่วย`,
        )}

        <div className="tm-bag-filters">
          {(
            [
              { id: 'all', label: `ทั้งหมด (${totalBagCount})` },
              { id: 'heirloom', label: `ของวิเศษ (${state.heirlooms.length})` },
              { id: 'deed', label: `โฉนด (${state.properties.length})` },
              { id: 'luxury', label: `ของหรู (${ownedLuxuryDefs.length})` },
              { id: 'cargo', label: `เกวียน (${totalCargoUnits})` },
            ] as { id: BagFilter; label: string }[]
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              className={`tm-btn tm-btn-sm ${bagFilter === f.id ? 'tm-btn-primary' : ''}`}
              style={{ flexShrink: 0 }}
              onClick={() => setBagFilter(f.id)}
            >
              {f.label}
            </button>
          ))}
        </div>

        {/* Heirlooms */}
        {showHeirlooms && (
          <div className="tm-card tm-stack" style={{ gap: '0.5rem' }}>
            <div className="tm-section-header" style={{ marginBottom: 0 }}>
              <h3 className="tm-section-title">
                <Gem size={16} />
                <span>ของวิเศษประจำตระกูล ({state.heirlooms.length})</span>
              </h3>
              {displayedCount > 0 && (
                <span className="tm-badge tm-badge-gold">ตั้งโชว์ {displayedCount} ชิ้น</span>
              )}
            </div>
            {state.heirlooms.length === 0 ? (
              <div className="tm-muted" style={{ fontSize: '0.82rem' }}>
                ยังไม่มีของวิเศษตกทอดในกระเป๋า
              </div>
            ) : (
              <div className="tm-stack" style={{ gap: '0.5rem' }}>
                {state.heirlooms.map((h) => {
                  const rarity = RARITY_META[h.rarity];
                  const bonusText = formatHeirloomBonuses(h.bonuses);
                  const pawnCash = Math.round(h.value * 0.5);
                  const redeemCost = h.pawnDebt ?? Math.round(h.value * 0.65);
                  const sellPrice = Math.round(h.value * 0.85);
                  const pickerOpen = giftPickerId === h.id;

                  return (
                    <div
                      key={h.id}
                      className={`tm-bag-item ${h.pawned ? 'is-pawned' : h.displayed ? 'is-displayed' : ''}`}
                      style={{ flexDirection: 'column', alignItems: 'stretch' }}
                    >
                      <div className="tm-row-between" style={{ alignItems: 'flex-start', gap: '0.45rem' }}>
                        <div style={{ minWidth: 0 }}>
                          <div className="tm-row tm-wrap" style={{ gap: '0.32rem', alignItems: 'center' }}>
                            <strong style={{ fontSize: '0.88rem' }}>{h.name}</strong>
                            <span className={rarity.badgeClass}>{rarity.label}</span>
                            {h.displayed && !h.pawned && (
                              <span className="tm-badge tm-badge-gold">กำลังตั้งโชว์</span>
                            )}
                            {h.pawned && (
                              <span className="tm-badge tm-badge-cinnabar">ติดจำนำ</span>
                            )}
                          </div>
                          <div className="tm-muted" style={{ fontSize: '0.74rem', marginTop: '0.16rem' }}>
                            {h.description}
                          </div>
                          {bonusText && (
                            <div style={{ fontSize: '0.73rem', color: 'var(--accent-jade)', marginTop: '0.16rem', fontWeight: 600 }}>
                              คุณสมบัติ: {bonusText}
                            </div>
                          )}
                          {h.pawned && (
                            <div style={{ fontSize: '0.73rem', color: 'var(--danger-text)', marginTop: '0.14rem' }}>
                              ต้องไถ่คืนด้วยเงิน {formatCurrency(redeemCost, { compact: true })}
                            </div>
                          )}
                        </div>
                        <span className="tm-badge tm-badge-gold" style={{ flexShrink: 0 }}>
                          {formatCurrency(h.value, { compact: true })}
                        </span>
                      </div>

                      <div className="tm-bag-actions">
                        {h.pawned ? (
                          <button
                            type="button"
                            className="tm-btn tm-btn-sm tm-btn-jade"
                            disabled={state.silver < redeemCost}
                            onClick={() => onAction(redeemHeirloom(state, h.id))}
                          >
                            ไถ่คืน ({formatCurrency(redeemCost, { compact: true })})
                          </button>
                        ) : (
                          <>
                            <button
                              type="button"
                              className={`tm-btn tm-btn-sm ${h.displayed ? 'tm-btn-gold' : ''}`}
                              onClick={() => onAction(toggleDisplayHeirloom(state, h.id))}
                            >
                              <Eye size={13} />
                              <span>{h.displayed ? 'เก็บลงหีบ' : 'ตั้งโชว์ (+บารมี)'}</span>
                            </button>
                            <button
                              type="button"
                              className="tm-btn tm-btn-sm"
                              onClick={() => onAction(pawnHeirloom(state, h.id))}
                            >
                              จำนำ ({formatCurrency(pawnCash, { compact: true })})
                            </button>
                            <button
                              type="button"
                              className="tm-btn tm-btn-sm tm-btn-danger"
                              onClick={() => onAction(sellHeirloom(state, h.id))}
                            >
                              ขาย ({formatCurrency(sellPrice, { compact: true })})
                            </button>
                            <button
                              type="button"
                              className="tm-btn tm-btn-sm tm-btn-primary"
                              disabled={livingNpcs.length === 0}
                              onClick={() => setGiftPickerId(pickerOpen ? null : h.id)}
                            >
                              <Gift size={13} />
                              <span>มอบให้คนใกล้ชิด</span>
                            </button>
                          </>
                        )}
                      </div>

                      {pickerOpen && !h.pawned && (
                        <div
                          className="tm-card tm-stack"
                          style={{
                            marginTop: '0.45rem',
                            padding: '0.5rem 0.6rem',
                            background: 'var(--bg-surface-muted)',
                            gap: '0.35rem',
                          }}
                        >
                          <div className="tm-row-between">
                            <strong style={{ fontSize: '0.78rem' }}>เลือกผู้รับของวิเศษ (จะออกจากกระเป๋าถาวร)</strong>
                            <button
                              type="button"
                              className="tm-btn tm-btn-sm"
                              onClick={() => setGiftPickerId(null)}
                            >
                              ปิด
                            </button>
                          </div>
                          {livingNpcs.length === 0 ? (
                            <div className="tm-muted" style={{ fontSize: '0.75rem' }}>
                              ไม่มีคนใกล้ชิดที่ยังมีชีวิต
                            </div>
                          ) : (
                            <div className="tm-row tm-wrap" style={{ gap: '0.32rem' }}>
                              {livingNpcs.map((npc) => (
                                <button
                                  key={npc.id}
                                  type="button"
                                  className="tm-btn tm-btn-sm tm-btn-jade"
                                  onClick={() => {
                                    setGiftPickerId(null);
                                    onAction(giftHeirloomToNpc(state, h.id, npc.id));
                                  }}
                                >
                                  {npc.name} ({RELATION_LABELS_TH[npc.relation]})
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Land Deeds */}
        {showDeeds && (
          <div className="tm-card tm-stack" style={{ gap: '0.45rem' }}>
            <div className="tm-section-header" style={{ marginBottom: 0 }}>
              <h3 className="tm-section-title">
                <ScrollText size={16} />
                <span>โฉนดที่ดินและอสังหาฯ ({state.properties.length})</span>
              </h3>
            </div>
            {state.properties.length === 0 ? (
              <div className="tm-muted" style={{ fontSize: '0.82rem' }}>
                ยังไม่มีโฉนดที่ดินในกระเป๋า ซื้อได้จากหมวดอสังหาริมทรัพย์
              </div>
            ) : (
              <div className="tm-stack" style={{ gap: '0.4rem' }}>
                {state.properties.map((p) => (
                  <div key={p.id} className="tm-bag-item">
                    <div style={{ minWidth: 0 }}>
                      <strong style={{ fontSize: '0.86rem' }}>โฉนด{p.name}</strong>
                      <div className="tm-muted" style={{ fontSize: '0.74rem' }}>
                        {REGIONS[p.regionId].shortTitle} · ผลตอบแทน {formatCurrency(p.yearlyYield, { compact: true })}/ปี
                      </div>
                    </div>
                    <button
                      type="button"
                      className="tm-btn tm-btn-sm tm-btn-danger"
                      style={{ flexShrink: 0 }}
                      onClick={() => onAction(sellProperty(state, p.id))}
                    >
                      ขาย ({formatCurrency(Math.round(p.value * 0.85), { compact: true })})
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Owned Luxuries */}
        {showLuxuries && (
          <div className="tm-card tm-stack" style={{ gap: '0.45rem' }}>
            <div className="tm-section-header" style={{ marginBottom: 0 }}>
              <h3 className="tm-section-title">
                <Crown size={16} />
                <span>ม้าศึก เกี้ยว และของหรูที่ครอบครอง ({ownedLuxuryDefs.length})</span>
              </h3>
            </div>
            {ownedLuxuryDefs.length === 0 ? (
              <div className="tm-muted" style={{ fontSize: '0.82rem' }}>
                ยังไม่มีของสะสมคหบดี แวะชมได้ที่ร้านม้าศึกและของหรู
              </div>
            ) : (
              <div className="tm-stack" style={{ gap: '0.4rem' }}>
                {ownedLuxuryDefs.map((item) => (
                  <div key={item.id} className="tm-bag-item is-displayed">
                    <div style={{ minWidth: 0 }}>
                      <strong style={{ fontSize: '0.86rem' }}>
                        {item.name} <span className="tm-hanzi tm-muted">({item.hanzi})</span>
                      </strong>
                      <div className="tm-muted" style={{ fontSize: '0.74rem' }}>
                        {LUXURY_CAT_LABELS[item.category]} · รูปโฉม +{item.charismaBonus}, เกียรติยศ +{item.reputationBonus}
                      </div>
                    </div>
                    <span className="tm-badge tm-badge-jade" style={{ flexShrink: 0 }}>ครอบครองแล้ว</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Caravan Cargo */}
        {showCargo && (
          <div className="tm-card tm-stack" style={{ gap: '0.45rem' }}>
            <div className="tm-section-header" style={{ marginBottom: 0 }}>
              <h3 className="tm-section-title">
                <Package size={16} />
                <span>สินค้าในเกวียนคาราวาน ({totalCargoUnits} หน่วย)</span>
              </h3>
              {gBusiness.unlocked && (
                <button
                  type="button"
                  className="tm-btn tm-btn-sm tm-btn-primary"
                  onClick={() => navigate('caravan')}
                >
                  ไปขายตลาด 6 เมือง
                </button>
              )}
            </div>
            {state.cargo.length === 0 ? (
              <div className="tm-muted" style={{ fontSize: '0.82rem' }}>
                ยังไม่มีสินค้าบรรทุกในเกวียน
              </div>
            ) : (
              <div className="tm-stack" style={{ gap: '0.4rem' }}>
                {state.cargo.map((c) => {
                  const def = GOODS_DEFS[c.goodsId];
                  const localPrice = getRegionMarketPrice(state, state.character.regionId, c.goodsId);
                  const diff = localPrice - c.unitCostPaid;
                  return (
                    <div key={c.goodsId} className="tm-bag-item">
                      <div style={{ minWidth: 0 }}>
                        <strong style={{ fontSize: '0.86rem' }}>
                          {def.name} × {c.quantity}
                        </strong>
                        <div className="tm-muted" style={{ fontSize: '0.74rem' }}>
                          ต้นทุน {formatCurrency(c.unitCostPaid, { compact: true })}/หน่วย · ราคาท้องถิ่น {formatCurrency(localPrice, { compact: true })}
                        </div>
                      </div>
                      <span
                        className={`tm-badge ${diff > 0 ? 'tm-badge-jade' : diff < 0 ? 'tm-badge-cinnabar' : ''}`}
                        style={{ flexShrink: 0 }}
                      >
                        {diff > 0 ? `กำไร +${formatCurrency(diff, { compact: true })}` : diff < 0 ? `ขาดทุน ${formatCurrency(diff, { compact: true })}` : 'เท่าทุน'}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    );
  }

  // ---------- SUB-VIEW: หอเงินตรา ----------
  if (subView === 'bank') {
    const quickAmounts = [
      { label: '1 เงิน', value: 1000 },
      { label: '5 เงิน', value: 5000 },
      { label: '1 ทอง', value: 10000 },
      { label: '5 ทอง', value: 50000 },
      { label: '10 ทอง', value: 100000 },
    ];

    return (
      <div className="tm-stack" style={{ gap: '0.68rem' }}>
        {renderBackHeader('หอเงินตรา', 'ฝากเงินปลอดภัยจากการปล้นและรับดอกเบี้ยทบต้น 4% ต่อปี')}

        <div className="tm-card tm-card-gold tm-stack" style={{ gap: '0.45rem' }}>
          <div className="tm-row-between">
            <span className="tm-muted" style={{ fontSize: '0.82rem' }}>ยอดเงินฝากปัจจุบัน</span>
            <span className={`tm-quota-pill ${remBank === 0 ? 'is-done' : ''}`}>
              {remBank === 0 ? 'ครบปีนี้แล้ว' : `เหลือ ${remBank}/${limBank}`}
            </span>
          </div>
          <div style={{ fontSize: '1.35rem', fontWeight: 800, color: 'var(--accent-jade)' }}>
            {formatCurrency(bankSavings)}
          </div>
          <div className="tm-row-between" style={{ fontSize: '0.8rem' }}>
            <span className="tm-muted">ดอกเบี้ยโดยประมาณปีหน้า (4%)</span>
            <strong style={{ color: 'var(--accent-jade)' }}>+{formatCurrency(projectedInterest)}</strong>
          </div>
          <div className="tm-row-between" style={{ fontSize: '0.8rem' }}>
            <span className="tm-muted">เงินสดติดตัว</span>
            <strong>{formatCurrency(state.silver)}</strong>
          </div>
        </div>

        <div className="tm-card tm-stack" style={{ gap: '0.55rem' }}>
          <strong style={{ fontSize: '0.88rem' }}>เลือกจำนวนฝากหรือถอน</strong>
          <div className="tm-row tm-wrap" style={{ gap: '0.35rem' }}>
            {quickAmounts.map((q) => (
              <button
                key={q.value}
                type="button"
                className={`tm-btn tm-btn-sm ${bankAmount === q.value ? 'tm-btn-primary' : ''}`}
                onClick={() => setBankAmount(q.value)}
              >
                {q.label}
              </button>
            ))}
          </div>
          <select
            className="tm-select"
            value={bankAmount}
            onChange={(e) => setBankAmount(Number(e.target.value))}
            aria-label="เลือกจำนวนเงินฝากถอน"
          >
            <option value={1000}>1 ตำลึงเงิน</option>
            <option value={5000}>5 ตำลึงเงิน</option>
            <option value={10000}>1 ตำลึงทอง</option>
            <option value={50000}>5 ตำลึงทอง</option>
            <option value={100000}>10 ตำลึงทอง</option>
          </select>
          <div className="tm-row" style={{ gap: '0.45rem' }}>
            <button
              type="button"
              className="tm-btn tm-btn-jade tm-btn-sm"
              style={{ flex: 1 }}
              disabled={remBank <= 0 || state.silver < bankAmount}
              onClick={() => onAction(depositToBank(state, bankAmount))}
            >
              ฝาก {formatCurrency(bankAmount, { compact: true })}
            </button>
            <button
              type="button"
              className="tm-btn tm-btn-gold tm-btn-sm"
              style={{ flex: 1 }}
              disabled={remBank <= 0 || bankSavings < bankAmount}
              onClick={() => onAction(withdrawFromBank(state, bankAmount))}
            >
              ถอน {formatCurrency(bankAmount, { compact: true })}
            </button>
          </div>
          <div className="tm-row" style={{ gap: '0.45rem' }}>
            <button
              type="button"
              className="tm-btn tm-btn-sm"
              style={{ flex: 1 }}
              disabled={remBank <= 0 || state.silver < 1000}
              onClick={() => onAction(depositToBank(state, state.silver))}
            >
              ฝากทั้งหมดที่มี
            </button>
            <button
              type="button"
              className="tm-btn tm-btn-sm"
              style={{ flex: 1 }}
              disabled={remBank <= 0 || bankSavings <= 0}
              onClick={() => onAction(withdrawFromBank(state, bankSavings))}
            >
              ถอนทั้งหมด
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ---------- SUB-VIEW: ร้านม้าศึกและของหรู ----------
  if (subView === 'luxury') {
    return (
      <div className="tm-stack" style={{ gap: '0.68rem' }}>
        {renderBackHeader(
          'ร้านม้าศึกและของหรู',
          `ซื้อแล้วเก็บเข้ากระเป๋าโดยอัตโนมัติ · ครอบครองแล้ว ${ownedLuxuries.length}/${LUXURY_ITEMS.length} ชิ้น`,
        )}

        <div className="tm-row-between tm-card" style={{ padding: '0.52rem 0.72rem' }}>
          <span style={{ fontSize: '0.82rem' }}>
            เงินสดติดตัว: <strong>{formatCurrency(state.silver)}</strong>
          </span>
          <span className={`tm-quota-pill ${remLuxury === 0 ? 'is-done' : ''}`}>
            {remLuxury === 0 ? 'ครบปีนี้แล้ว' : `เหลือ ${remLuxury}/${limLuxury}`}
          </span>
        </div>

        <div className="tm-stack" style={{ gap: '0.55rem' }}>
          {LUXURY_ITEMS.map((item) => {
            const owned = ownedLuxuries.includes(item.id);
            return (
              <div
                key={item.id}
                className={`tm-bag-item ${owned ? 'is-displayed' : ''}`}
                style={{ flexDirection: 'column', alignItems: 'stretch' }}
              >
                <div className="tm-row-between" style={{ alignItems: 'flex-start', gap: '0.5rem' }}>
                  <div style={{ minWidth: 0 }}>
                    <div className="tm-row tm-wrap" style={{ gap: '0.32rem', alignItems: 'center' }}>
                      <strong style={{ fontSize: '0.88rem' }}>
                        {item.name} <span className="tm-hanzi tm-muted">({item.hanzi})</span>
                      </strong>
                      <span className="tm-badge">{LUXURY_CAT_LABELS[item.category]}</span>
                    </div>
                    <div className="tm-muted" style={{ fontSize: '0.74rem', marginTop: '0.18rem' }}>
                      {item.desc}
                    </div>
                    <div style={{ fontSize: '0.74rem', color: 'var(--accent-jade)', marginTop: '0.18rem', fontWeight: 600 }}>
                      รูปโฉม +{item.charismaBonus} · เกียรติยศ +{item.reputationBonus}
                    </div>
                  </div>
                  {owned ? (
                    <span className="tm-badge tm-badge-jade" style={{ flexShrink: 0 }}>ครอบครองแล้ว</span>
                  ) : (
                    <button
                      type="button"
                      className="tm-btn tm-btn-sm tm-btn-gold"
                      style={{ flexShrink: 0 }}
                      disabled={remLuxury <= 0 || state.silver < item.price}
                      onClick={() => onAction(buyLuxuryItem(state, item.id))}
                    >
                      ซื้อ ({formatCurrency(item.price, { compact: true })})
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // ---------- SUB-VIEW: กิจการการค้า ----------
  if (subView === 'business') {
    return (
      <div className="tm-stack" style={{ gap: '0.72rem' }}>
        {renderBackHeader(
          'กิจการการค้า',
          `เป็นเจ้าของ ${state.businesses.length} แห่ง · เปิดใหม่เหลือ ${remOpenBiz}/${limOpenBiz} · ขยายเหลือ ${remUpgrade}/${limUpgrade}`,
        )}

        {state.businesses.length > 0 && (
          <div className="tm-stack" style={{ gap: '0.55rem' }}>
            <h3 className="tm-section-title">
              <Store size={16} />
              <span>กิจการในความดูแล ({state.businesses.length})</span>
            </h3>
            {state.businesses.map((biz) => {
              const def = BUSINESS_DEFS[biz.type];
              const upgradeCost = Math.round(def.baseCost * (0.65 * biz.level));
              const levelPct = Math.round((biz.level / def.maxLevel) * 100);
              const honestyColor =
                biz.managerHonesty < 50
                  ? 'var(--danger-text)'
                  : biz.managerHonesty < 75
                    ? '#b5862a'
                    : 'var(--accent-jade)';
              const artSrc = `${WEALTH_ART_BASE}biz_${biz.type}.webp`;

              return (
                <div key={biz.id} className="tm-wealth-card">
                  <WealthArt
                    src={artSrc}
                    alt={biz.name}
                    fallbackIcon={<Building2 size={42} />}
                  />
                  <div className="tm-wealth-card-body">
                    <div className="tm-row-between">
                      <div>
                        <strong style={{ fontSize: '0.92rem' }}>{biz.name}</strong>
                        <div className="tm-muted" style={{ fontSize: '0.73rem' }}>
                          {def.name} · {REGIONS[biz.regionId].shortTitle}
                        </div>
                      </div>
                      <span className="tm-badge tm-badge-gold">
                        ระดับ {biz.level}/{def.maxLevel}
                      </span>
                    </div>

                    <div>
                      <div className="tm-row-between" style={{ fontSize: '0.73rem', marginBottom: '0.18rem' }}>
                        <span className="tm-muted">ความก้าวหน้ากิจการ</span>
                        <span>{levelPct}%</span>
                      </div>
                      <div className="tm-stat-track">
                        <div
                          className="tm-stat-fill"
                          style={{ width: `${levelPct}%`, background: 'var(--accent-gold)' }}
                        />
                      </div>
                    </div>

                    <div>
                      <div className="tm-row-between" style={{ fontSize: '0.73rem', marginBottom: '0.18rem' }}>
                        <span className="tm-muted">ผู้ดูแล: {biz.managerName}</span>
                        <strong style={{ color: honestyColor }}>
                          ความซื่อสัตย์ {biz.managerHonesty}%
                        </strong>
                      </div>
                      <div className="tm-stat-track">
                        <div
                          className="tm-stat-fill"
                          style={{ width: `${biz.managerHonesty}%`, background: honestyColor }}
                        />
                      </div>
                    </div>

                    <div className="tm-row-between" style={{ fontSize: '0.76rem' }}>
                      <span className="tm-muted">กำไรฐานโดยประมาณ</span>
                      <strong style={{ color: 'var(--accent-jade)' }}>
                        +{formatCurrency(Math.round(biz.yearlyProfitBase * (1 + (biz.level - 1) * 0.45)), { compact: true })}/ปี
                      </strong>
                    </div>

                    <div className="tm-row tm-wrap" style={{ gap: '0.38rem', marginTop: '0.18rem' }}>
                      <button
                        type="button"
                        className="tm-btn tm-btn-sm tm-btn-primary"
                        style={{ flex: 1 }}
                        disabled={biz.level >= def.maxLevel || remUpgrade <= 0 || state.silver < upgradeCost}
                        onClick={() => onAction(upgradeBusiness(state, biz.id))}
                      >
                        {biz.level >= def.maxLevel
                          ? 'ระดับสูงสุดแล้ว'
                          : `ขยาย (${formatCurrency(upgradeCost, { compact: true })})`}
                      </button>
                      <button
                        type="button"
                        className="tm-btn tm-btn-sm"
                        style={{ flex: 1 }}
                        disabled={state.silver < 3000}
                        onClick={() => onAction(replaceBusinessManager(state, biz.id))}
                      >
                        เปลี่ยนผู้ดูแล ({formatCurrency(3000, { compact: true })})
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <div className="tm-stack" style={{ gap: '0.55rem' }}>
          <div className="tm-row-between">
            <h3 className="tm-section-title">
              <Building2 size={16} />
              <span>เปิดกิจการใหม่ (5 ประเภท)</span>
            </h3>
            <span className={`tm-quota-pill ${remOpenBiz === 0 ? 'is-done' : ''}`}>
              {remOpenBiz === 0 ? 'ครบปีนี้แล้ว' : `เหลือ ${remOpenBiz}/${limOpenBiz}`}
            </span>
          </div>

          {BUSINESS_LIST.map((b) => {
            const roiPct = Math.round((b.baseProfit / b.baseCost) * 100);
            const artSrc = `${WEALTH_ART_BASE}biz_${b.type}.webp`;

            return (
              <div key={b.type} className="tm-wealth-card">
                <WealthArt
                  src={artSrc}
                  alt={b.name}
                  fallbackIcon={<Store size={42} />}
                />
                <div className="tm-wealth-card-body">
                  <div className="tm-row-between" style={{ alignItems: 'flex-start', gap: '0.4rem' }}>
                    <div>
                      <strong style={{ fontSize: '0.92rem' }}>
                        {b.name} <span className="tm-hanzi tm-muted">({b.hanzi})</span>
                      </strong>
                      <div className="tm-muted" style={{ fontSize: '0.75rem', marginTop: '0.12rem' }}>
                        {b.description}
                      </div>
                    </div>
                    <span className="tm-badge tm-badge-jade" style={{ flexShrink: 0 }}>
                      กำไร ~{roiPct}%/ปี
                    </span>
                  </div>
                  <div className="tm-row-between" style={{ fontSize: '0.78rem' }}>
                    <span>ทุน: <strong>{formatCurrency(b.baseCost, { compact: true })}</strong></span>
                    <span style={{ color: 'var(--accent-jade)' }}>
                      กำไรฐาน: <strong>{formatCurrency(b.baseProfit, { compact: true })}/ปี</strong>
                    </span>
                  </div>
                  <button
                    type="button"
                    className="tm-btn tm-btn-primary tm-btn-sm"
                    disabled={remOpenBiz <= 0 || state.silver < b.baseCost}
                    onClick={() => onAction(openBusiness(state, b.type))}
                  >
                    เปิดกิจการ{b.name}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // ---------- SUB-VIEW: อสังหาริมทรัพย์ ----------
  if (subView === 'property') {
    return (
      <div className="tm-stack" style={{ gap: '0.72rem' }}>
        {renderBackHeader(
          'อสังหาริมทรัพย์',
          `ซื้อแล้วได้โฉนดเข้ากระเป๋าโดยอัตโนมัติ · ครอบครอง ${state.properties.length} แห่ง`,
        )}

        {state.properties.length > 0 && (
          <div className="tm-card tm-stack" style={{ gap: '0.45rem' }}>
            <h3 className="tm-section-title">
              <Home size={16} />
              <span>อสังหาฯ ที่ครอบครอง ({state.properties.length})</span>
            </h3>
            {state.properties.map((p) => (
              <div key={p.id} className="tm-bag-item">
                <div style={{ minWidth: 0 }}>
                  <strong style={{ fontSize: '0.86rem' }}>{p.name}</strong>
                  <div className="tm-muted" style={{ fontSize: '0.74rem' }}>
                    {REGIONS[p.regionId].shortTitle} · ผลตอบแทน {formatCurrency(p.yearlyYield, { compact: true })}/ปี
                  </div>
                </div>
                <button
                  type="button"
                  className="tm-btn tm-btn-sm tm-btn-danger"
                  style={{ flexShrink: 0 }}
                  onClick={() => onAction(sellProperty(state, p.id))}
                >
                  ขาย ({formatCurrency(Math.round(p.value * 0.85), { compact: true })})
                </button>
              </div>
            ))}
          </div>
        )}

        <div className="tm-stack" style={{ gap: '0.55rem' }}>
          <h3 className="tm-section-title">
            <ScrollText size={16} />
            <span>ซื้อโฉนดอสังหาริมทรัพย์ (5 แบบ)</span>
          </h3>
          {PROPERTY_LIST.map((p) => {
            const artSrc = `${WEALTH_ART_BASE}prop_${p.type}.webp`;

            return (
              <div key={p.type} className="tm-wealth-card">
                <WealthArt
                  src={artSrc}
                  alt={p.name}
                  fallbackIcon={<Home size={42} />}
                />
                <div className="tm-wealth-card-body">
                  <div className="tm-row-between" style={{ alignItems: 'flex-start', gap: '0.4rem' }}>
                    <div>
                      <strong style={{ fontSize: '0.92rem' }}>
                        {p.name} <span className="tm-hanzi tm-muted">({p.hanzi})</span>
                      </strong>
                      <div className="tm-muted" style={{ fontSize: '0.75rem', marginTop: '0.12rem' }}>
                        {p.description}
                      </div>
                    </div>
                    <span className="tm-badge tm-badge-gold" style={{ flexShrink: 0 }}>
                      +{p.prestigeBonus} บารมี
                    </span>
                  </div>
                  <div className="tm-row-between" style={{ fontSize: '0.78rem' }}>
                    <span>ราคา: <strong>{formatCurrency(p.baseValue, { compact: true })}</strong></span>
                    <span style={{ color: 'var(--accent-jade)' }}>
                      ผลตอบแทน: <strong>{formatCurrency(p.yearlyYield, { compact: true })}/ปี</strong>
                    </span>
                  </div>
                  <button
                    type="button"
                    className="tm-btn tm-btn-gold tm-btn-sm"
                    disabled={state.silver < p.baseValue}
                    onClick={() => onAction(buyProperty(state, p.type))}
                  >
                    ซื้อโฉนด{p.name} (ได้โฉนดเข้ากระเป๋า)
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // ---------- SUB-VIEW: กองคาราวานค้าข้ามเมือง ----------
  if (subView === 'caravan') {
    const currentRegion = state.character.regionId;
    const localPrice = getRegionMarketPrice(state, currentRegion, tradeGoods);
    const targetPrice = getRegionMarketPrice(state, tradeRegion, tradeGoods);
    const bestSellList = getBestSellRegions(state, tradeGoods);
    const bestSellRegionId = bestSellList[0]?.regionId ?? tradeRegion;
    const travelFee =
      tradeRegion === currentRegion ? 0 : Math.round(getTravelCost(state, tradeRegion) * 0.6);
    const escortFee = useEscort ? getCaravanEscortCost(tradeRegion) : 0;
    const totalDispatchFee = travelFee + escortFee;
    const matchingRumor = state.marketRumors.find(
      (r) => r.regionId === tradeRegion && r.goodsId === tradeGoods,
    );
    const sellQty = Math.min(tradeQty, ownedCargoQty || 0);
    const estBuySpread = (bestSellList[0]?.price ?? targetPrice) - targetPrice;
    const estSellProfit = ownedCargo
      ? (targetPrice - ownedCargo.unitCostPaid) * Math.max(1, sellQty) - totalDispatchFee
      : null;

    return (
      <div className="tm-stack" style={{ gap: '0.68rem' }}>
        {renderBackHeader(
          'กองคาราวานค้าข้ามเมือง',
          `กระดานราคา 6 เมือง · ในเกวียนมี ${totalCargoUnits} หน่วย`,
        )}

        <div className="tm-card tm-stack" style={{ gap: '0.5rem' }}>
          <div className="tm-row-between">
            <strong style={{ fontSize: '0.88rem' }}>เลือกสินค้าและจำนวน</strong>
            <span className={`tm-quota-pill ${remCaravan === 0 ? 'is-done' : ''}`}>
              {remCaravan === 0 ? 'ครบปีนี้แล้ว' : `เหลือ ${remCaravan}/${limCaravan}`}
            </span>
          </div>
          <div className="tm-row" style={{ gap: '0.45rem' }}>
            <select
              className="tm-select"
              style={{ flex: 2 }}
              value={tradeGoods}
              onChange={(e) => setTradeGoods(e.target.value as GoodsId)}
              aria-label="เลือกสินค้า"
            >
              {GOODS_LIST.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name} ({g.hanzi})
                </option>
              ))}
            </select>
            <select
              className="tm-select"
              style={{ flex: 1 }}
              value={tradeQty}
              onChange={(e) => setTradeQty(Number(e.target.value))}
              aria-label="เลือกจำนวน"
            >
              <option value={1}>1 หน่วย</option>
              <option value={2}>2 หน่วย</option>
              <option value={4}>4 หน่วย</option>
              <option value={5}>5 หน่วย</option>
            </select>
          </div>
          <div className="tm-muted" style={{ fontSize: '0.75rem' }}>
            ในเกวียนมี {GOODS_DEFS[tradeGoods].name}: <strong>{ownedCargoQty} หน่วย</strong>
            {ownedCargo ? ` (ต้นทุน ${formatCurrency(ownedCargo.unitCostPaid, { compact: true })}/หน่วย)` : ''}
          </div>
        </div>

        {/* 6-City Market Board */}
        <div className="tm-card tm-stack" style={{ gap: '0.42rem' }}>
          <div className="tm-row-between">
            <strong style={{ fontSize: '0.88rem' }}>กระดานราคา 6 เมือง (แตะเพื่อเลือกปลายทาง)</strong>
            <span className="tm-badge tm-badge-indigo">
              เทียบกับ{REGIONS[currentRegion].shortTitle}
            </span>
          </div>

          <div className="tm-stack" style={{ gap: '0.35rem' }}>
            {REGION_LIST.map((r) => {
              const price = getRegionMarketPrice(state, r.id, tradeGoods);
              const trend = getRegionGoodsTrend(state, r.id, tradeGoods);
              const diff = price - localPrice;
              const isCurrent = r.id === currentRegion;
              const isSelected = r.id === tradeRegion;
              const isBestSell = r.id === bestSellRegionId;

              return (
                <button
                  key={r.id}
                  type="button"
                  className={`tm-market-row ${isSelected ? 'is-current' : ''}`}
                  style={{
                    width: '100%',
                    textAlign: 'left',
                    cursor: 'pointer',
                    outline: isSelected ? '1.5px solid var(--accent-gold)' : 'none',
                  }}
                  onClick={() => setTradeRegion(r.id)}
                >
                  <div style={{ minWidth: 0 }}>
                    <div className="tm-row tm-wrap" style={{ gap: '0.28rem', alignItems: 'center' }}>
                      <strong>{r.shortTitle}</strong>
                      <span className="tm-hanzi tm-muted" style={{ fontSize: '0.74rem' }}>
                        {r.hanzi}
                      </span>
                      {isCurrent && <span className="tm-badge">เมืองปัจจุบัน</span>}
                      {isBestSell && <span className="tm-badge tm-badge-gold">ขายได้แพงสุด</span>}
                    </div>
                    <div className="tm-muted" style={{ fontSize: '0.71rem' }}>
                      {isCurrent
                        ? 'ราคามาตรฐานเมืองของเจ้า'
                        : diff > 0
                          ? `แพงกว่าเมืองเจ้า +${formatCurrency(diff, { compact: true })}`
                          : diff < 0
                            ? `ถูกกว่าเมืองเจ้า ${formatCurrency(diff, { compact: true })}`
                            : 'เท่ากับเมืองเจ้า'}
                    </div>
                  </div>
                  <div style={{ textAlign: 'right', fontWeight: 700, whiteSpace: 'nowrap' }}>
                    {formatCurrency(price, { compact: true })}
                  </div>
                  <span
                    className={`tm-badge ${
                      trend === 'cheap'
                        ? 'tm-badge-jade'
                        : trend === 'expensive'
                          ? 'tm-badge-cinnabar'
                          : ''
                    }`}
                    style={{ whiteSpace: 'nowrap' }}
                  >
                    {trend === 'cheap' ? (
                      <>
                        <ArrowDownRight size={12} /> ถูก
                      </>
                    ) : trend === 'expensive' ? (
                      <>
                        <ArrowUpRight size={12} /> แพง
                      </>
                    ) : (
                      <>
                        <Minus size={12} /> ปกติ
                      </>
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Profit Preview & Escort */}
        <div className="tm-card tm-card-gold tm-stack" style={{ gap: '0.45rem' }}>
          <div className="tm-row-between">
            <strong style={{ fontSize: '0.86rem' }}>
              ปลายทาง: ตลาด{REGIONS[tradeRegion].shortTitle}
            </strong>
            <span className="tm-badge tm-badge-indigo">
              {formatCurrency(targetPrice, { compact: true })}/หน่วย
            </span>
          </div>

          {matchingRumor && (
            <div style={{ fontSize: '0.76rem', color: 'var(--accent-gold)', fontWeight: 600 }}>
              ข่าวลือการค้า: {matchingRumor.headline}
            </div>
          )}

          <div className="tm-row-between" style={{ fontSize: '0.78rem' }}>
            <span className="tm-muted">ส่วนต่างหากซื้อที่นี่แล้วไปขาย{REGIONS[bestSellRegionId].shortTitle}</span>
            <strong style={{ color: estBuySpread > 0 ? 'var(--accent-jade)' : 'var(--text-muted)' }}>
              {estBuySpread > 0 ? `+${formatCurrency(estBuySpread * tradeQty, { compact: true })}` : 'ไม่แนะนำ'}
            </strong>
          </div>

          {estSellProfit !== null && ownedCargoQty > 0 && (
            <div className="tm-row-between" style={{ fontSize: '0.78rem' }}>
              <span className="tm-muted">คาดการณ์กำไรขาย {sellQty} หน่วย (หักค่าเดินทาง/คุ้มกัน)</span>
              <strong style={{ color: estSellProfit >= 0 ? 'var(--accent-jade)' : 'var(--danger-text)' }}>
                {estSellProfit >= 0 ? '+' : ''}
                {formatCurrency(estSellProfit, { compact: true })}
              </strong>
            </div>
          )}

          <button
            type="button"
            className="tm-row-between"
            style={{
              padding: '0.48rem 0.6rem',
              borderRadius: 'var(--radius-sm)',
              border: useEscort ? '1.5px solid var(--accent-jade)' : '1px solid var(--border-subtle)',
              background: useEscort ? 'rgba(29, 108, 86, 0.1)' : 'var(--bg-surface)',
              cursor: 'pointer',
              width: '100%',
            }}
            onClick={() => setUseEscort((v) => !v)}
          >
            <span className="tm-row" style={{ gap: '0.35rem', fontSize: '0.8rem', fontWeight: 600 }}>
              <Shield size={15} color={useEscort ? 'var(--accent-jade)' : 'var(--text-muted)'} />
              <span>จ้างผู้คุ้มกันกันโจร</span>
            </span>
            <span className={`tm-badge ${useEscort ? 'tm-badge-jade' : ''}`}>
              {useEscort ? `เปิดใช้ (+${formatCurrency(escortFee, { compact: true })})` : `ไม่ใช้ (ประหยัด ${formatCurrency(getCaravanEscortCost(tradeRegion), { compact: true })})`}
            </span>
          </button>

          <div className="tm-muted" style={{ fontSize: '0.74rem' }}>
            ค่าขบวนและคุ้มกันรวม: <strong>{formatCurrency(totalDispatchFee)}</strong>
          </div>

          <div className="tm-row" style={{ gap: '0.45rem' }}>
            <button
              type="button"
              className="tm-btn tm-btn-primary tm-btn-sm"
              style={{ flex: 1 }}
              disabled={remCaravan <= 0 || state.silver < totalDispatchFee}
              onClick={() =>
                onAction(
                  startCaravanHaggle(
                    state,
                    tradeRegion,
                    tradeGoods,
                    'buy',
                    tradeQty,
                    undefined,
                    { escort: useEscort },
                  ),
                )
              }
            >
              เจรจาซื้อ {tradeQty} หน่วย
            </button>
            <button
              type="button"
              className="tm-btn tm-btn-gold tm-btn-sm"
              style={{ flex: 1 }}
              disabled={remCaravan <= 0 || ownedCargoQty < 1 || state.silver < totalDispatchFee}
              onClick={() =>
                onAction(
                  startCaravanHaggle(
                    state,
                    tradeRegion,
                    tradeGoods,
                    'sell',
                    Math.min(tradeQty, ownedCargoQty),
                    undefined,
                    { escort: useEscort },
                  ),
                )
              }
            >
              เจรจาขาย ({sellQty} หน่วย)
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ---------- HUB VIEW (6 clean categorized rows, ZERO gambling hall) ----------
  return (
    <div className="tm-stack" style={{ gap: '0.7rem' }}>
      <h2 className="tm-oml-heading" style={{ marginBottom: 0 }}>ทรัพย์สินส่วนตัว</h2>

      <div className="tm-card tm-card-gold tm-stack" style={{ gap: '0.35rem', padding: '0.7rem 0.85rem' }}>
        <div className="tm-row-between">
          <span className="tm-row" style={{ gap: '0.35rem', fontSize: '0.82rem' }}>
            <Wallet size={16} color="var(--accent-gold)" />
            <span className="tm-muted">เงินสดติดตัว</span>
          </span>
          <strong style={{ fontSize: '1.05rem' }}>{formatCurrency(state.silver)}</strong>
        </div>
        <div className="tm-row-between" style={{ fontSize: '0.78rem' }}>
          <span className="tm-muted">มรดกสุทธิทั้งหมด</span>
          <strong>{formatCurrency(netWorth, { compact: true })}</strong>
        </div>
        <div className="tm-row-between" style={{ fontSize: '0.78rem' }}>
          <span className="tm-muted">ค่าครองชีพโดยประมาณ</span>
          <span style={{ color: 'var(--danger-text)', fontWeight: 600 }}>
            {formatCurrency(annualLivingCost, { compact: true })}/ปี
          </span>
        </div>
      </div>

      <div className="tm-oml-list">
        {/* 1. กระเป๋าและของวิเศษ */}
        <button type="button" className="tm-oml-row" onClick={() => navigate('bag')}>
          <span className="tm-oml-icon tone-indigo"><Backpack size={20} /></span>
          <div className="tm-oml-body">
            <div className="tm-oml-title">
              <span>กระเป๋าและของวิเศษ</span>
              {pawnedCount > 0 && (
                <span className="tm-badge tm-badge-cinnabar">ติดจำนำ {pawnedCount}</span>
              )}
              {displayedCount > 0 && (
                <span className="tm-badge tm-badge-gold">ตั้งโชว์ {displayedCount}</span>
              )}
            </div>
            <div className="tm-oml-sub">
              ของวิเศษ {state.heirlooms.length} · โฉนด {state.properties.length} · ของหรู {ownedLuxuries.length} · สินค้า {totalCargoUnits} หน่วย
            </div>
          </div>
          <ChevronRight size={18} className="tm-oml-chevron" />
        </button>

        {/* 2. หอเงินตรา */}
        <button
          type="button"
          className={`tm-oml-row ${!gBusiness.unlocked ? 'is-locked' : ''}`}
          disabled={!gBusiness.unlocked}
          onClick={() => navigate('bank')}
        >
          <span className={`tm-oml-icon ${gBusiness.unlocked ? 'tone-jade' : 'tone-muted'}`}>
            <Landmark size={20} />
          </span>
          <div className="tm-oml-body">
            <div className="tm-oml-title">
              {!gBusiness.unlocked && <Lock size={14} />}
              <span>หอเงินตรา (ดอกเบี้ย 4%/ปี)</span>
              {gBusiness.unlocked && (
                <span className={`tm-quota-pill ${remBank === 0 ? 'is-done' : ''}`}>
                  {remBank === 0 ? 'ครบปีนี้แล้ว' : `เหลือ ${remBank}/${limBank}`}
                </span>
              )}
            </div>
            <div className="tm-oml-sub">
              {gBusiness.unlocked
                ? `ยอดเงินฝาก ${formatCurrency(bankSavings)}`
                : gBusiness.reason}
            </div>
          </div>
          {gBusiness.unlocked && <ChevronRight size={18} className="tm-oml-chevron" />}
        </button>

        {/* 3. ร้านม้าศึกและของหรู */}
        <button
          type="button"
          className={`tm-oml-row ${!gBusiness.unlocked ? 'is-locked' : ''}`}
          disabled={!gBusiness.unlocked}
          onClick={() => navigate('luxury')}
        >
          <span className={`tm-oml-icon ${gBusiness.unlocked ? 'tone-gold' : 'tone-muted'}`}>
            <Crown size={20} />
          </span>
          <div className="tm-oml-body">
            <div className="tm-oml-title">
              {!gBusiness.unlocked && <Lock size={14} />}
              <span>ร้านม้าศึกและของหรู</span>
              {gBusiness.unlocked && (
                <span className={`tm-quota-pill ${remLuxury === 0 ? 'is-done' : ''}`}>
                  {remLuxury === 0 ? 'ครบปีนี้แล้ว' : `เหลือ ${remLuxury}/${limLuxury}`}
                </span>
              )}
            </div>
            <div className="tm-oml-sub">
              {gBusiness.unlocked
                ? `ครอบครอง ${ownedLuxuries.length}/${LUXURY_ITEMS.length} ชิ้น · ซื้อแล้วเก็บเข้ากระเป๋า`
                : gBusiness.reason}
            </div>
          </div>
          {gBusiness.unlocked && <ChevronRight size={18} className="tm-oml-chevron" />}
        </button>

        {/* 4. กิจการการค้า */}
        <button
          type="button"
          className={`tm-oml-row ${!gBusiness.unlocked ? 'is-locked' : ''}`}
          disabled={!gBusiness.unlocked}
          onClick={() => navigate('business')}
        >
          <span className={`tm-oml-icon ${gBusiness.unlocked ? 'tone-cinnabar' : 'tone-muted'}`}>
            <Store size={20} />
          </span>
          <div className="tm-oml-body">
            <div className="tm-oml-title">
              {!gBusiness.unlocked && <Lock size={14} />}
              <span>กิจการการค้า</span>
              {gBusiness.unlocked && state.businesses.length > 0 && (
                <span className="tm-badge tm-badge-gold">{state.businesses.length} แห่ง</span>
              )}
            </div>
            <div className="tm-oml-sub">
              {gBusiness.unlocked
                ? 'เปิด ขยาย และดูแลผู้จัดการร้านค้า 5 ประเภท'
                : gBusiness.reason}
            </div>
          </div>
          {gBusiness.unlocked && <ChevronRight size={18} className="tm-oml-chevron" />}
        </button>

        {/* 5. อสังหาริมทรัพย์ */}
        <button
          type="button"
          className={`tm-oml-row ${!gBusiness.unlocked ? 'is-locked' : ''}`}
          disabled={!gBusiness.unlocked}
          onClick={() => navigate('property')}
        >
          <span className={`tm-oml-icon ${gBusiness.unlocked ? 'tone-gold' : 'tone-muted'}`}>
            <Home size={20} />
          </span>
          <div className="tm-oml-body">
            <div className="tm-oml-title">
              {!gBusiness.unlocked && <Lock size={14} />}
              <span>อสังหาริมทรัพย์</span>
              {gBusiness.unlocked && state.properties.length > 0 && (
                <span className="tm-badge tm-badge-gold">{state.properties.length} แห่ง</span>
              )}
            </div>
            <div className="tm-oml-sub">
              {gBusiness.unlocked
                ? 'ซื้อขายที่ดินและคฤหาสน์ 5 แบบ · ได้โฉนดเข้ากระเป๋า'
                : gBusiness.reason}
            </div>
          </div>
          {gBusiness.unlocked && <ChevronRight size={18} className="tm-oml-chevron" />}
        </button>

        {/* 6. กองคาราวานค้าข้ามเมือง */}
        <button
          type="button"
          className={`tm-oml-row ${!gBusiness.unlocked ? 'is-locked' : ''}`}
          disabled={!gBusiness.unlocked}
          onClick={() => navigate('caravan')}
        >
          <span className={`tm-oml-icon ${gBusiness.unlocked ? 'tone-jade' : 'tone-muted'}`}>
            <Truck size={20} />
          </span>
          <div className="tm-oml-body">
            <div className="tm-oml-title">
              {!gBusiness.unlocked && <Lock size={14} />}
              <span>กองคาราวานค้าข้ามเมือง</span>
              {gBusiness.unlocked && (
                <span className={`tm-quota-pill ${remCaravan === 0 ? 'is-done' : ''}`}>
                  {remCaravan === 0 ? 'ครบปีนี้แล้ว' : `เหลือ ${remCaravan}/${limCaravan}`}
                </span>
              )}
            </div>
            <div className="tm-oml-sub">
              {gBusiness.unlocked
                ? `กระดานราคา 6 เมือง · สินค้าในเกวียน ${totalCargoUnits} หน่วย`
                : gBusiness.reason}
            </div>
          </div>
          {gBusiness.unlocked && <ChevronRight size={18} className="tm-oml-chevron" />}
        </button>
      </div>

      {/* Tiny inline hint keeping icons semantic */}
      <div className="tm-muted" style={{ fontSize: '0.73rem', display: 'flex', alignItems: 'center', gap: '0.32rem' }}>
        <Sparkles size={13} />
        <span>หมายเหตุ: โรงบ่อนใต้ดินย้ายไปอยู่ในแท็บ "กิจกรรม" หมวด "เสี่ยง" แล้ว</span>
      </div>
    </div>
  );
};
