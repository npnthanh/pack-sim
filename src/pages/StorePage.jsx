import { MAX_LUCK_METER, formatMoney, packs, rarityConfig } from "../engine/gameEngine";

export default function StorePage({
  game,
  selectedPack,
  hasPendingPack,
  remainingCount,
  playerPoolReady,
  playerPoolSummary,
  onSelectPack,
  onOpenPack,
  onNavigateArena
}) {
  const luckValue = game.luckMeter || 0;
  const luckReady = luckValue >= MAX_LUCK_METER;

  return (
    <div className="page-view store-page">
      {/* Top Selected Pack Spotlight */}
      <div className={`panel store-spotlight ${selectedPack.themeClass}`}>
        <div className="store-spotlight__left">
          <div className={`pack-foil-3d ${selectedPack.themeClass}`}>
            <div className="pack-foil-3d__shine" />
            <div className="pack-foil-3d__top">FUT PACK 26</div>
            <div className="pack-foil-3d__ovr">
              {selectedPack.minOverall}-{selectedPack.maxOverall}
              <span>OVR</span>
            </div>
            <div className="pack-foil-3d__name">{selectedPack.name}</div>
            <div className="pack-foil-3d__footer">{selectedPack.cardsPerPack} CẦU THỦ</div>
          </div>
        </div>

        <div className="store-spotlight__center">
          <div className="eyebrow">GÓI ĐANG CHỌN TRÊN QUẦY · KHO DỮ LIỆU {playerPoolSummary.toUpperCase()}</div>
          <h2>{selectedPack.name}</h2>
          <p className="store-spotlight__desc">{selectedPack.flair}</p>

          <div className="store-odds-bars">
            {["Common", "Rare", "Elite", "Icon", "Mythic"].map((rarity) => {
              const pct = selectedPack.rarityWeights[rarity];
              return (
                <div key={rarity} className="store-odd-item">
                  <div className="store-odd-item__head">
                    <span className={`rarity-dot rarity-dot--${rarity.toLowerCase()}`} />
                    <span>{rarityConfig[rarity].label}</span>
                    <strong>{pct}%</strong>
                  </div>
                  <div className="store-odd-bar">
                    <div
                      className={`store-odd-bar__fill store-odd-bar__fill--${rarity.toLowerCase()}`}
                      style={{ width: `${Math.min(100, Math.max(4, pct))}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="store-spotlight__right">
          <div className="store-buy-card">
            <div className="store-buy-card__label">GIÁ MỞ GÓI</div>
            <div className="store-buy-card__price">{formatMoney(selectedPack.price)}</div>
            <div className="store-buy-card__meta">
              Hệ số giá trị: <strong>x{selectedPack.valueMultiplier}</strong> · Cam kết {selectedPack.cardsPerPack} thẻ
            </div>

            {luckReady ? (
              <div className="store-hot-alert">
                🔥 PACK NÓNG SẴN SÀNG! Mở gói này chắc chắn lá cuối từ Tinh Anh trở lên!
              </div>
            ) : null}

            {hasPendingPack ? (
              <button type="button" className="btn-gold btn-block btn-lg" onClick={onNavigateArena}>
                ⚡ Đang mở dở ({remainingCount} lá) — Vào Sân Khấu
              </button>
            ) : (
              <button
                type="button"
                className="btn-primary btn-block btn-lg"
                disabled={game.money < selectedPack.price || !playerPoolReady}
                onClick={() => onOpenPack(selectedPack.id)}
              >
                {!playerPoolReady
                  ? "Đang đồng bộ cầu thủ..."
                  : game.money < selectedPack.price
                    ? "Không đủ ngân sách"
                    : `⚡ Mua & Mở Ngay (${formatMoney(selectedPack.price)})`}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* All 8 Packs Showcase Shelf */}
      <div className="panel store-shelf-panel">
        <div className="section-header">
          <div>
            <div className="eyebrow">DANH MỤC 8 CẤP ĐỘ PACK</div>
            <h2>Chọn Gói Chiêu Mộ Phù Hợp Ngân Sách</h2>
          </div>
          <div className="tiny-copy" style={{ maxWidth: 420, textAlign: "right" }}>
            Mẹo: Các lá số 9 và số 10 trong mỗi gói luôn có trọng số nổ thẻ Tinh Anh, Biểu Tượng và Thần Thoại cao gấp nhiều lần.
          </div>
        </div>

        <div className="store-pack-grid">
          {packs.map((pack, idx) => {
            const isSelected = pack.id === selectedPack.id;
            const canAfford = game.money >= pack.price;

            return (
              <div
                key={pack.id}
                className={`pack-card-v2 ${pack.themeClass} ${isSelected ? "selected" : ""}`}
                onClick={() => onSelectPack(pack.id)}
              >
                <div className="pack-card-v2__glow" />
                <div className="pack-card-v2__inner">
                  <div className="pack-card-v2__top">
                    <span className="badge">BẬC {idx + 1}</span>
                    <span className="badge">{pack.minOverall} - {pack.maxOverall} OVR</span>
                  </div>

                  <div className="pack-card-v2__title-block">
                    <h3>{pack.name}</h3>
                    <div className="pack-card-v2__price">{formatMoney(pack.price)}</div>
                    <p className="pack-card-v2__flair">{pack.flair}</p>
                  </div>

                  <div className="pack-card-v2__rates">
                    <div className="pack-rate-chip">
                      <span>Elite</span>
                      <strong>{pack.rarityWeights.Elite}%</strong>
                    </div>
                    <div className="pack-rate-chip">
                      <span>Icon</span>
                      <strong>{pack.rarityWeights.Icon}%</strong>
                    </div>
                    <div className="pack-rate-chip pack-rate-chip--mythic">
                      <span>Mythic</span>
                      <strong>{pack.rarityWeights.Mythic}%</strong>
                    </div>
                  </div>

                  <div className="pack-card-v2__actions" onClick={(e) => e.stopPropagation()}>
                    <button
                      type="button"
                      className="btn-secondary"
                      onClick={() => onSelectPack(pack.id)}
                    >
                      {isSelected ? "Đang chọn" : "Chi tiết"}
                    </button>
                    <button
                      type="button"
                      className="btn-primary"
                      disabled={!canAfford || hasPendingPack || !playerPoolReady}
                      onClick={() => onOpenPack(pack.id)}
                    >
                      {hasPendingPack ? "Đang mở dở" : canAfford ? "Mở Pack" : "Thiếu tiền"}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

