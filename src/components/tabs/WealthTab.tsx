import React, { useState } from 'react';
import {
  Building2,
  Coins,
  Crown,
  Dice5,
  Gem,
  Home,
  Landmark,
  Lock,
  Store,
  Truck,
  Wallet,
} from 'lucide-react';
import {
  BUSINESS_DEFS,
  BUSINESS_LIST,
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
  getRegionMarketPrice,
  getTotalNetWorth,
  LUXURY_ITEMS,
  openBusiness,
  replaceBusinessManager,
  sellProperty,
  startCaravanHaggle,
  startDiceHall,
  upgradeBusiness,
  withdrawFromBank,
  type ActionResult,
} from '../../engine';
import type { GameState, GoodsId, RegionId } from '../../types/game';
import { formatCurrency } from '../../utils/currency';

export interface WealthTabProps {
  state: GameState;
  onAction: (result: ActionResult) => void;
}

export const WealthTab: React.FC<WealthTabProps> = ({ state, onAction }) => {
  const netWorth = getTotalNetWorth(state);
  const [tradeRegion, setTradeRegion] = useState<RegionId>(state.character.regionId);
  const [tradeGoods, setTradeGoods] = useState<GoodsId>('silk');
  const [diceBet, setDiceBet] = useState<number>(2000);
  const [bankOpen, setBankOpen] = useState(false);
  const [bankAmount, setBankAmount] = useState<number>(5000);

  const ownedCargoQty =
    state.cargo.find((c) => c.goodsId === tradeGoods)?.quantity ?? 0;

  const gBusiness = checkAgeGate(state.character.age, 'commerce_business');
  const gDice = checkAgeGate(state.character.age, 'dice_hall');
  const remCaravan = getActivityRemaining(state, 'caravan');
  const limCaravan = getActivityLimit('caravan');
  const remDice = getActivityRemaining(state, 'dice_hall');
  const limDice = getActivityLimit('dice_hall');
  const remUpgrade = getActivityRemaining(state, 'upgrade_business');
  const remOpenBiz = getActivityRemaining(state, 'open_business');
  const remBank = getActivityRemaining(state, 'bank_tx');
  const limBank = getActivityLimit('bank_tx');
  const remLuxury = getActivityRemaining(state, 'luxury_buy');
  const limLuxury = getActivityLimit('luxury_buy');
  const bankSavings = state.bankSavings ?? 0;
  const annualLivingCost = getAnnualLivingCost(state);
  const ownedLuxuries = state.ownedLuxuries ?? [];

  if (!gBusiness.unlocked) {
    return (
      <div className="tm-stack" style={{ gap: '0.2rem' }}>
        <h2 className="tm-oml-heading">ทรัพย์สินส่วนตัว</h2>
        <div className="tm-oml-list">
          <div className="tm-oml-row">
            <span className="tm-oml-icon tone-gold"><Coins size={20} /></span>
            <div className="tm-oml-body">
              <div className="tm-oml-title">เงินประจำตัว</div>
              <div className="tm-oml-sub">{formatCurrency(state.silver)} (มรดกสุทธิ {formatCurrency(netWorth, { compact: true })})</div>
            </div>
          </div>
          <div className="tm-oml-row is-locked">
            <span className="tm-oml-icon tone-muted"><Store size={20} /></span>
            <div className="tm-oml-body">
              <div className="tm-oml-title"><Lock size={14} /> <span>กิจการและร้านค้า</span></div>
              <div className="tm-oml-sub">{gBusiness.reason}</div>
            </div>
          </div>
          <div className="tm-oml-row is-locked">
            <span className="tm-oml-icon tone-muted"><Home size={20} /></span>
            <div className="tm-oml-body">
              <div className="tm-oml-title"><Lock size={14} /> <span>ซื้อขายอสังหาริมทรัพย์</span></div>
              <div className="tm-oml-sub">{gBusiness.reason}</div>
            </div>
          </div>
          <div className="tm-oml-row is-locked">
            <span className="tm-oml-icon tone-muted"><Truck size={20} /></span>
            <div className="tm-oml-body">
              <div className="tm-oml-title"><Lock size={14} /> <span>กองคาราวานค้าข้ามเมือง</span></div>
              <div className="tm-oml-sub">{gBusiness.reason}</div>
            </div>
          </div>
          <div className="tm-oml-row is-locked">
            <span className="tm-oml-icon tone-muted"><Dice5 size={20} /></span>
            <div className="tm-oml-body">
              <div className="tm-oml-title"><Lock size={14} /> <span>โรงบ่อนทอยเต๋า</span></div>
              <div className="tm-oml-sub">{gDice.reason}</div>
            </div>
          </div>
          <div className="tm-oml-row">
            <span className="tm-oml-icon tone-indigo"><Gem size={20} /></span>
            <div className="tm-oml-body">
              <div className="tm-oml-title">ของวิเศษประจำตระกูล</div>
              <div className="tm-oml-sub">มี {state.heirlooms.length} ชิ้น</div>
            </div>
          </div>
        </div>
        {state.heirlooms.length > 0 && (
          <div className="tm-card tm-stack" style={{ gap: '0.4rem', marginTop: '0.45rem' }}>
            {state.heirlooms.map((h) => (
              <div key={h.id} className="tm-row-between">
                <strong>{h.name}</strong>
                <span className="tm-badge tm-badge-gold">{formatCurrency(h.value, { compact: true })}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="tm-stack" style={{ gap: '0.75rem' }}>
      {/* One More Life-style Personal Wealth Summary Rows */}
      <h2 className="tm-oml-heading" style={{ marginBottom: 0 }}>ทรัพย์สินส่วนตัว</h2>
      <div className="tm-oml-list">
        <div className="tm-oml-row">
          <span className="tm-oml-icon tone-gold"><Wallet size={20} /></span>
          <div className="tm-oml-body">
            <div className="tm-oml-title">เงินสดติดตัว</div>
            <div className="tm-oml-sub">
              {formatCurrency(state.silver)} · มรดกสุทธิ {formatCurrency(netWorth, { compact: true })}
            </div>
          </div>
        </div>

        <div className="tm-oml-row">
          <span className="tm-oml-icon tone-cinnabar"><Coins size={20} /></span>
          <div className="tm-oml-body">
            <div className="tm-oml-title">ค่าครองชีพประจำปี</div>
            <div className="tm-oml-sub">
              ราว {formatCurrency(annualLivingCost, { compact: true })}/ปี (ค่าดูแลจวน กิจการ และเรือนใน)
            </div>
          </div>
        </div>

        <button
          type="button"
          className="tm-oml-row"
          onClick={() => setBankOpen((v) => !v)}
        >
          <span className="tm-oml-icon tone-jade"><Landmark size={20} /></span>
          <div className="tm-oml-body">
            <div className="tm-oml-title">
              <span>หอเงินตรา (ดอกเบี้ย 4%/ปี)</span>
              <span className={`tm-quota-pill ${remBank === 0 ? 'is-done' : ''}`}>
                {remBank === 0 ? 'ครบปีนี้แล้ว' : `เหลือ ${remBank}/${limBank}`}
              </span>
            </div>
            <div className="tm-oml-sub">
              ยอดเงินฝาก: {formatCurrency(bankSavings)}
            </div>
          </div>
        </button>
      </div>

      {/* Inline Bank Deposit / Withdraw Drawer */}
      {bankOpen && (
        <div className="tm-card tm-card-gold anim-scroll-unfold tm-stack" style={{ gap: '0.5rem' }}>
          <div className="tm-row-between">
            <strong>จัดการเงินฝากหอเงินตรา</strong>
            <span className="tm-badge tm-badge-jade">รับดอกเบี้ย 4%/ปี</span>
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
              ฝากเงิน
            </button>
            <button
              type="button"
              className="tm-btn tm-btn-gold tm-btn-sm"
              style={{ flex: 1 }}
              disabled={remBank <= 0 || bankSavings < bankAmount}
              onClick={() => onAction(withdrawFromBank(state, bankAmount))}
            >
              ถอนเงิน
            </button>
          </div>
        </div>
      )}

      {/* Luxury Collectibles (Mounts / Sedans / Mansions / Relics) */}
      <div className="tm-card">
        <div className="tm-section-header">
          <h3 className="tm-section-title">
            <Crown size={16} />
            <span>ม้าศึก เกี้ยว และของสะสมคหบดี ({ownedLuxuries.length}/{LUXURY_ITEMS.length})</span>
          </h3>
          <span className={`tm-quota-pill ${remLuxury === 0 ? 'is-done' : ''}`}>
            {remLuxury === 0 ? 'ครบปีนี้แล้ว' : `เหลือ ${remLuxury}/${limLuxury}`}
          </span>
        </div>
        <div className="tm-stack" style={{ gap: '0.42rem' }}>
          {LUXURY_ITEMS.map((item) => {
            const owned = ownedLuxuries.includes(item.id);
            return (
              <div
                key={item.id}
                className="tm-row-between"
                style={{
                  padding: '0.48rem 0.62rem',
                  borderRadius: 'var(--radius-sm)',
                  border: owned ? '1.5px solid var(--border-gold)' : '1px solid var(--border-subtle)',
                  background: owned ? 'var(--accent-gold-soft)' : 'var(--bg-surface)',
                  gap: '0.5rem',
                }}
              >
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontWeight: 700, fontSize: '0.84rem' }}>
                    {item.name} <span className="tm-hanzi tm-muted">({item.hanzi})</span>
                  </div>
                  <div className="tm-muted" style={{ fontSize: '0.73rem' }}>
                    {item.desc} · รูปโฉม +{item.charismaBonus}, เกียรติยศ +{item.reputationBonus}
                  </div>
                </div>
                {owned ? (
                  <span className="tm-badge tm-badge-jade">ครอบครองแล้ว</span>
                ) : (
                  <button
                    type="button"
                    className="tm-btn tm-btn-sm tm-btn-gold"
                    disabled={remLuxury <= 0 || state.silver < item.price}
                    onClick={() => onAction(buyLuxuryItem(state, item.id))}
                  >
                    ซื้อ ({formatCurrency(item.price, { compact: true })})
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Regional Caravan Trade & Haggle Minigame */}
      <div className="tm-card">
        <div className="tm-section-header">
          <h3 className="tm-section-title">
            <Truck size={16} />
            <span>กองคาราวานค้าข้ามเมือง (ต่อรองราคา)</span>
          </h3>
          <span className="tm-badge tm-badge-indigo">คลังสินค้า {state.cargo.length} ชนิด</span>
        </div>

        <div className="tm-row" style={{ gap: '0.45rem', marginBottom: '0.5rem' }}>
          <select
            className="tm-select"
            value={tradeRegion}
            onChange={(e) => setTradeRegion(e.target.value as RegionId)}
            aria-label="เลือกเมืองค้าขาย"
          >
            {REGION_LIST.map((r) => (
              <option key={r.id} value={r.id}>
                ตลาด{r.shortTitle}
              </option>
            ))}
          </select>
          <select
            className="tm-select"
            value={tradeGoods}
            onChange={(e) => setTradeGoods(e.target.value as GoodsId)}
            aria-label="เลือกสินค้า"
          >
            {GOODS_LIST.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
              </option>
            ))}
          </select>
        </div>

        <div className="tm-row-between" style={{ marginBottom: '0.45rem', fontSize: '0.84rem' }}>
          <span>
            ราคากลาง ณ {REGIONS[tradeRegion].shortTitle}:{' '}
            <strong>{formatCurrency(getRegionMarketPrice(state, tradeRegion, tradeGoods), { compact: true })}</strong>/หน่วย
          </span>
          <span className="tm-muted">มีในเกวียน {ownedCargoQty} หน่วย</span>
        </div>

        <div className="tm-row" style={{ gap: '0.45rem' }}>
          <button
            type="button"
            className="tm-btn tm-btn-primary tm-btn-sm"
            style={{ flex: 1 }}
            disabled={remCaravan <= 0}
            onClick={() => onAction(startCaravanHaggle(state, tradeRegion, tradeGoods, 'buy', 2))}
          >
            เจรจาซื้อ 2 หน่วย ({remCaravan > 0 ? `เหลือ ${remCaravan}/${limCaravan}` : 'ครบปีนี้แล้ว'})
          </button>
          <button
            type="button"
            className="tm-btn tm-btn-gold tm-btn-sm"
            style={{ flex: 1 }}
            disabled={remCaravan <= 0 || ownedCargoQty < 1}
            onClick={() => onAction(startCaravanHaggle(state, tradeRegion, tradeGoods, 'sell', Math.min(2, ownedCargoQty)))}
          >
            เจรจาขายสินค้า ({remCaravan > 0 ? `เหลือ ${remCaravan}/${limCaravan}` : 'ครบปีนี้แล้ว'})
          </button>
        </div>
      </div>

      {/* Sic Bo Gambling Hall */}
      <div className="tm-card">
        <div className="tm-section-header">
          <h3 className="tm-section-title">
            <Dice5 size={16} />
            <span>โรงบ่อนทอยเต๋า</span>
          </h3>
          <span className="tm-badge tm-badge-cinnabar">ระวังเจ้ามือโกง</span>
        </div>
        <div className="tm-row" style={{ gap: '0.5rem' }}>
          <select
            className="tm-select"
            value={diceBet}
            onChange={(e) => setDiceBet(Number(e.target.value))}
            aria-label="เลือกเดิมพัน"
          >
            <option value={1000}>ตาละ 1 ตำลึงเงิน</option>
            <option value={2000}>ตาละ 2 ตำลึงเงิน</option>
            <option value={5000}>ตาละ 5 ตำลึงเงิน</option>
            <option value={10000}>ตาละ 1 ตำลึงทอง</option>
          </select>
          <button
            type="button"
            className="tm-btn tm-btn-primary tm-btn-sm"
            disabled={remDice <= 0 || state.silver < diceBet}
            onClick={() => onAction(startDiceHall(state, diceBet))}
          >
            เข้าโต๊ะเต๋า ({remDice > 0 ? `เหลือ ${remDice}/${limDice}` : 'ครบปีนี้แล้ว'})
          </button>
        </div>
      </div>

      {/* Businesses */}
      <div className="tm-card">
        <div className="tm-section-header">
          <h3 className="tm-section-title">
            <Store size={16} />
            <span>กิจการการค้า ({state.businesses.length})</span>
          </h3>
        </div>

        {state.businesses.length > 0 && (
          <div className="tm-stack" style={{ gap: '0.45rem', marginBottom: '0.6rem' }}>
            {state.businesses.map((biz) => {
              const def = BUSINESS_DEFS[biz.type];
              const upgradeCost = Math.round(def.baseCost * (0.65 * biz.level));
              return (
                <div key={biz.id} className="tm-card" style={{ padding: '0.55rem 0.68rem', background: 'var(--bg-surface-muted)' }}>
                  <div className="tm-row-between">
                    <strong>{biz.name}</strong>
                    <span className="tm-badge tm-badge-gold">ระดับ {biz.level}/{def.maxLevel}</span>
                  </div>
                  <div className="tm-muted" style={{ fontSize: '0.76rem', margin: '0.18rem 0 0.35rem' }}>
                    ผู้ดูแล: {biz.managerName} · ความซื่อสัตย์{' '}
                    <strong style={{ color: biz.managerHonesty < 60 ? 'var(--danger-text)' : 'var(--accent-jade)' }}>
                      {biz.managerHonesty}%
                    </strong>
                  </div>
                  <div className="tm-row tm-wrap" style={{ gap: '0.35rem' }}>
                    <button
                      type="button"
                      className="tm-btn tm-btn-sm tm-btn-primary"
                      disabled={biz.level >= def.maxLevel || remUpgrade <= 0 || state.silver < upgradeCost}
                      onClick={() => onAction(upgradeBusiness(state, biz.id))}
                    >
                      ขยาย ({formatCurrency(upgradeCost, { compact: true })})
                    </button>
                    <button
                      type="button"
                      className="tm-btn tm-btn-sm"
                      disabled={state.silver < 3000}
                      onClick={() => onAction(replaceBusinessManager(state, biz.id))}
                    >
                      เปลี่ยนผู้จัดการ ({formatCurrency(3000, { compact: true })})
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <div className="tm-muted" style={{ fontSize: '0.78rem', marginBottom: '0.35rem' }}>
          เปิดกิจการใหม่ (5 ประเภท):
        </div>
        <div className="tm-action-grid">
          {BUSINESS_LIST.map((b) => (
            <button
              key={b.type}
              type="button"
              className="tm-action-card"
              disabled={remOpenBiz <= 0 || state.silver < b.baseCost}
              onClick={() => onAction(openBusiness(state, b.type))}
            >
              <span className="tm-action-card-title">
                <Building2 size={13} />
                {b.name}
              </span>
              <span className="tm-action-card-meta">
                ทุน {formatCurrency(b.baseCost, { compact: true })} · กำไรฐาน {formatCurrency(b.baseProfit, { compact: true })}/ปี
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Properties */}
      <div className="tm-card">
        <div className="tm-section-header">
          <h3 className="tm-section-title">
            <Home size={16} />
            <span>อสังหาริมทรัพย์ ({state.properties.length})</span>
          </h3>
        </div>

        {state.properties.length > 0 && (
          <div className="tm-stack" style={{ gap: '0.38rem', marginBottom: '0.55rem' }}>
            {state.properties.map((p) => (
              <div key={p.id} className="tm-row-between">
                <div>
                  <strong style={{ fontSize: '0.84rem' }}>{p.name}</strong>
                  <div className="tm-muted" style={{ fontSize: '0.74rem' }}>
                    ผลตอบแทน {formatCurrency(p.yearlyYield, { compact: true })}/ปี
                  </div>
                </div>
                <button
                  type="button"
                  className="tm-btn tm-btn-sm tm-btn-danger"
                  onClick={() => onAction(sellProperty(state, p.id))}
                >
                  ขาย ({formatCurrency(Math.round(p.value * 0.85), { compact: true })})
                </button>
              </div>
            ))}
          </div>
        )}

        <div className="tm-action-grid">
          {PROPERTY_LIST.map((p) => (
            <button
              key={p.type}
              type="button"
              className="tm-action-card"
              disabled={state.silver < p.baseValue}
              onClick={() => onAction(buyProperty(state, p.type))}
            >
              <span className="tm-action-card-title">{p.name}</span>
              <span className="tm-action-card-meta">
                {formatCurrency(p.baseValue, { compact: true })} · +{p.prestigeBonus} บารมี
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Heirlooms Showcase */}
      <div className="tm-card">
        <div className="tm-section-header">
          <h3 className="tm-section-title">
            <Gem size={16} />
            <span>ของวิเศษประจำตระกูล ({state.heirlooms.length})</span>
          </h3>
        </div>
        {state.heirlooms.length === 0 ? (
          <div className="tm-muted" style={{ fontSize: '0.82rem' }}>
            ยังไม่มีมรดกล้ำค่าตกทอดในตระกูล
          </div>
        ) : (
          <div className="tm-stack" style={{ gap: '0.4rem' }}>
            {state.heirlooms.map((h) => (
              <div
                key={h.id}
                className="tm-row-between"
                style={{
                  padding: '0.45rem 0.6rem',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--accent-gold-soft)',
                  border: '1px solid var(--border-gold)',
                }}
              >
                <div>
                  <strong style={{ fontSize: '0.85rem' }}>{h.name}</strong>
                  <div className="tm-muted" style={{ fontSize: '0.73rem' }}>{h.description}</div>
                </div>
                <span className="tm-badge tm-badge-gold">
                  {formatCurrency(h.value, { compact: true })}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
