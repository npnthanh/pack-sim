import { memo, useRef, useState } from "react";
import {
  PACK_SIZE,
  computeCardAttributes,
  formatMoney,
  getAiBuyChance,
  getCardPullRateInfo,
  rarityConfig,
  roundMarketMoney,
  settings
} from "../engine/gameEngine";

function getPositionFullLabel(pos) {
  if (pos === "GK") return "GOALKEEPER";
  if (["CB", "LB", "RB", "LWB", "RWB"].includes(pos)) return "DEFENDER";
  if (["CDM", "CM", "CAM", "LM", "RM"].includes(pos)) return "MIDFIELDER";
  return "FORWARD";
}

function buildHandwrittenSignature(name = "") {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "Prizm Auto";
  if (parts.length === 1) return parts[0];
  const firstInitial = parts[0][0];
  const last = parts[parts.length - 1];
  return `${firstInitial}. ${last}`;
}

function getLimitedSerialDisplay(card) {
  const rawNum = Number(String(card.serial || "").replace(/\D/g, "")) || 99;
  if (card.rarity === "Mythic") {
    return `${(rawNum % 10) + 1}/10`;
  }
  if (card.rarity === "Icon") {
    return `${String((rawNum % 25) + 1).padStart(2, "0")}/25`;
  }
  if (card.rarity === "Elite") {
    return `${String((rawNum % 99) + 1).padStart(2, "0")}/99`;
  }
  if (card.rarity === "Rare") {
    return `${String((rawNum % 299) + 1).padStart(3, "0")}/299`;
  }
  return card.serial || "#999";
}

// Ảnh mờ siêu nhỏ nằm sẵn trong catalog nên khung thẻ không bao giờ trống, kể cả lần tải đầu tiên.
export function Avatar({ card, className = "avatar" }) {
  const isThumb = className !== "avatar avatar--prizm";
  const src = card.image?.[isThumb ? "thumb" : "card"];
  const [failedSrc, setFailedSrc] = useState(null);
  const showPhoto = src && failedSrc !== src;
  const { cutout, placeholder } = card.image || {};

  return (
    <div
      className={`${className} ${showPhoto ? "has-photo" : ""} ${cutout ? "is-cutout-render" : "is-action-photo"}`}
      // Ảnh tách nền ở ảnh nhỏ cần nền màu phía sau; trên thẻ thì nền là ánh sáng của khung.
      style={{ background: !showPhoto || (cutout && isThumb) ? card.aura : undefined }}
    >
      {showPhoto ? (
        <img
          key={src}
          src={src}
          alt={card.name}
          decoding="sync"
          style={{
            objectPosition: cutout ? "center bottom" : card.photoPosition,
            background: placeholder ? `url("${placeholder}") center ${cutout ? "bottom" : "12%"} / ${cutout ? "contain" : "cover"} no-repeat` : undefined
          }}
          onError={() => setFailedSrc(src)}
        />
      ) : (
        <span className="avatar-fallback">{card.face}</span>
      )}
    </div>
  );
}

function getStatTierClass(val) {
  if (val >= 90) return "stat-val--90";
  if (val >= 82) return "stat-val--80";
  if (val >= 74) return "stat-val--70";
  return "stat-val--base";
}

export const PlayerCard = memo(function PlayerCard({ card, onClick, interactive = true, size = "normal" }) {
  const cardRef = useRef(null);
  const attributes = computeCardAttributes(card);
  const rarityInfo = rarityConfig[card.rarity] || rarityConfig.Common;
  const pullInfo = getCardPullRateInfo(card);
  const signatureText = buildHandwrittenSignature(card.name);
  const limitedSerial = getLimitedSerialDisplay(card);
  const posFull = getPositionFullLabel(card.position);

  function handleMouseMove(event) {
    if (!interactive || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width;
    const y = (event.clientY - rect.top) / rect.height;
    const rotateY = (x - 0.5) * 15;
    const rotateX = (0.5 - y) * 15;

    cardRef.current.style.setProperty("--rx", `${rotateX.toFixed(2)}deg`);
    cardRef.current.style.setProperty("--ry", `${rotateY.toFixed(2)}deg`);
    cardRef.current.style.setProperty("--gx", `${(x * 100).toFixed(1)}%`);
    cardRef.current.style.setProperty("--gy", `${(y * 100).toFixed(1)}%`);
  }

  function handleMouseLeave() {
    if (!interactive || !cardRef.current) return;
    cardRef.current.style.setProperty("--rx", "0deg");
    cardRef.current.style.setProperty("--ry", "0deg");
    cardRef.current.style.setProperty("--gx", "50%");
    cardRef.current.style.setProperty("--gy", "50%");
  }

  return (
    <div
      ref={cardRef}
      className={`prizm-slab ${rarityInfo.className} ${
        size === "large" ? "prizm-slab--large" : ""
      } ${onClick ? "player-card--clickable" : ""}`}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      onClick={onClick}
    >
      {/* Top Acrylic Slab Case Window (giống hộp nhựa bọc thẻ ngoài đời) */}
      <div className="prizm-slab__top-well">
        <div className="prizm-slab__grade-left">
          <span className="prizm-slab__brand-tag">PRIZM 26</span>
          <span className="prizm-slab__rarity-pill">{rarityInfo.label}</span>
        </div>
        <div className="prizm-slab__grade-right">
          <span className="prizm-slab__serial">{limitedSerial}</span>
          <span className="prizm-slab__gem">GEM MT {card.rating}</span>
        </div>
      </div>

      {/* Inner Physical Panini Prizm Card */}
      <div className="prizm-card">
        {/* Metallic Prizm Refractor & Laser Hologram Layers */}
        <div className="prizm-card__refractor" />
        <div className="prizm-card__dots prizm-card__dots--left" />
        <div className="prizm-card__dots prizm-card__dots--right" />
        <div className="player-card__holo" />
        <div className="player-card__shine" />

        {/* Top Club & Prizm Crest Bar */}
        <div className="prizm-card__header">
          <div className="prizm-card__club-title" title={card.club}>
            {card.club === "Icon" ? "FOOTBALL LEGEND" : card.club}
          </div>
          <div className="prizm-card__crest-diamond">
            <span>PRIZM</span>
          </div>
        </div>

        {/* Center Beveled Octagonal Action Photo Frame */}
        <div className="prizm-card__photo-frame">
          <div className="prizm-card__starfield" />
          <Avatar card={card} className="avatar avatar--prizm" />
          <div className="prizm-card__photo-vignette" />

          {/* Left & Right Shoulder Medallions (like Premier League & Man Utd crests in photo) */}
          <div className="prizm-medallion prizm-medallion--left" title={card.nation}>
            <span>{card.nationCode}</span>
          </div>
          <div className="prizm-medallion prizm-medallion--right" title={`${card.rating} OVR · ${card.position}`}>
            <strong>{card.rating}</strong>
            <small>{card.position}</small>
          </div>

          {card.listed ? <div className="card-listed-ribbon">ĐANG RAO BÁN</div> : null}
        </div>

        {/* Authentic Silver Holographic Sticker with Handwritten Blue-Ink Signature */}
        <div className="prizm-card__auto-frame">
          <div className="prizm-card__auto-sticker">
            <div className="prizm-card__auto-watermark">PRIZM AUTHENTIC · GUARANTEED</div>
            <div className="prizm-card__signature">{signatureText}</div>
            <svg className="prizm-card__signature-swish" viewBox="0 0 180 24" fill="none">
              <path
                d="M14 18 C 52 6, 118 4, 166 14 C 132 19, 78 21, 38 16"
                stroke="#0b32c9"
                strokeWidth="1.9"
                strokeLinecap="round"
                opacity="0.78"
              />
            </svg>
          </div>
        </div>

        {/* Bottom Embossed Position & Player Nameplate */}
        <div className="prizm-card__nameplate">
          <div className="prizm-card__pos-full">{posFull}</div>
          <div className="prizm-card__player-name" title={card.name}>
            {card.name}
          </div>
        </div>

        {/* Compact 6-Stat Collector Strip at Bottom */}
        <div className="prizm-card__stats-strip">
          {attributes.map((attr) => (
            <div key={attr.label} className="prizm-stat-mini">
              <span>{attr.label}</span>
              <strong className={getStatTierClass(attr.value)}>{attr.value}</strong>
            </div>
          ))}
        </div>
      </div>

      {/* Glossy Acrylic Plastic Slab Reflection Overlay */}
      <div className="prizm-slab__glass-glare" />
      <div className="prizm-slab__pull-footnote" title={pullInfo.label}>
        <span>{card.nation}</span>
        <span>{pullInfo.label.replace(/ \(.*\)/, "")}</span>
      </div>
    </div>
  );
}, (a, b) => a.card === b.card && a.size === b.size && a.interactive === b.interactive && Boolean(a.onClick) === Boolean(b.onClick));

export function CardMetaStrip({ card, priceLabel, priceValue }) {
  return (
    <div className="card-meta-strip">
      <div className={`card-meta-chip card-meta-chip--${card.rarity.toLowerCase()}`}>
        {rarityConfig[card.rarity].label}
      </div>
      <div className="card-meta-chip card-meta-chip--value">Định giá: {formatMoney(card.value)}</div>
      {priceLabel && Number.isFinite(priceValue) && priceValue > 0 ? (
        <div className="card-meta-chip card-meta-chip--accent">
          {priceLabel}: {formatMoney(priceValue)}
        </div>
      ) : null}
    </div>
  );
}

export function CardBack({ pack, style, top, sliding, flipping, onClick }) {
  return (
    <div
      className={`stack-card stack-card--foil-pack ${pack.themeClass} ${top ? "stack-card--top" : ""} ${
        sliding ? "stack-card--slide" : ""
      } ${flipping ? "stack-card--flip" : ""}`}
      style={style}
      onClick={onClick}
    >
      {/* Top Crimped Foil Seal (Mép túi bóng kính dập nhiệt để xé/bóc) */}
      <div className="foil-pack__crimp-top">
        <span className="foil-pack__tear-notch">✂ MÉP XÉ BÓC THẺ</span>
      </div>

      <div className="stack-card__gloss" />
      <div className="stack-card__pattern" />

      {top ? <div className="foil-pack__peel-corner" title="Bấm để bóc thẻ" /> : null}

      <div className="stack-card__content">
        <div className="stack-card__top-row">
          <span className="stack-card__chip">PRIZM COLLECTOR</span>
          <span className="stack-card__chip">
            {pack.minOverall}-{pack.maxOverall} OVR
          </span>
        </div>
        <div className="stack-card__center-crest">
          <div className="stack-card__crest-ring">PRIZM</div>
          <div className="stack-card__brand">{pack.name}</div>
          <div className="stack-card__sub-guaranteed">AUTOGRAPH & PRIZM REFRACTOR</div>
        </div>
        <div className="stack-card__bottom-row">
          <div className="stack-card__count">{PACK_SIZE} THẺ / PACK</div>
          {top ? <div className="stack-card__tap-hint">✨ Bấm để bóc thẻ</div> : null}
        </div>
      </div>

      <div className="foil-pack__crimp-bottom" />
    </div>
  );
}

export function CardDetailModal({ card, onClose, onToggleList, onSellNow }) {
  if (!card) return null;

  const quickSellPrice = roundMarketMoney(card.value * settings.sellRatio);
  const aiChance = Math.round(getAiBuyChance(card) * 100);
  const pullInfo = getCardPullRateInfo(card);

  return (
    <div className="game-modal-backdrop" onClick={onClose}>
      <div className="game-modal" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="game-modal__close" onClick={onClose}>
          ✕
        </button>
        <div className="game-modal__grid">
          <div className="game-modal__card-col">
            <div className="card-shell card-shell--large">
              <PlayerCard card={card} size="large" />
            </div>
          </div>

          <div className="game-modal__info-col">
            <div className="eyebrow">CHỨNG NHẬN THẺ SƯU TẦM PRIZM SLAB</div>
            <h2 className="game-modal__title">{card.name}</h2>
            <p className="game-modal__sub">
              {card.position} · {card.club} · Đội tuyển {card.nation}
            </p>

            <div className="game-modal__stats-boxes">
              <div className="mini-box">
                <div className="mini-label">Phiên bản Prizm</div>
                <div className="mini-value">
                  {rarityConfig[card.rarity].label} ({getLimitedSerialDisplay(card)})
                </div>
              </div>
              <div className="mini-box">
                <div className="mini-label">Tỉ lệ bóc trúng</div>
                <div className="mini-value text-gold">{pullInfo.label}</div>
              </div>
              <div className="mini-box">
                <div className="mini-label">Định giá thị trường</div>
                <div className="mini-value text-emerald">{formatMoney(card.value)}</div>
              </div>
              <div className="mini-box">
                <div className="mini-label">Khả năng AI mua / phiên</div>
                <div className="mini-value text-cyan">{aiChance}%</div>
              </div>
            </div>

            {onToggleList && onSellNow ? (
              <div className="game-modal__actions">
                <button type="button" className="btn-secondary" onClick={() => onToggleList(card.uid)}>
                  {card.listed ? "Gỡ khỏi Chợ AI" : "Đăng bán lên Chợ AI"}
                </button>
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => {
                    onSellNow(card.uid);
                    onClose();
                  }}
                >
                  Bán trao tay ({formatMoney(quickSellPrice)})
                </button>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
