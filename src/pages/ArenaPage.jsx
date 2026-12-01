import { Avatar, CardBack, CardMetaStrip, PlayerCard } from "../components/PlayerCard";
import { PACK_SIZE, formatMoney, packs, rarityConfig } from "../engine/gameEngine";

export default function ArenaPage({
  game,
  photoMap,
  selectedPack,
  revealingCard,
  walkoutCard,
  walkoutStage,
  canRevealNext,
  playerPoolReady,
  onRevealNext,
  onRevealAll,
  onSkipWalkout,
  onSelectFeatured,
  onOpenPack,
  onNavigate,
  onInspectCard
}) {
  const opening = game.opening;
  const openingPack = opening ? packs.find((p) => p.id === opening.packId) || selectedPack : selectedPack;
  const openingCards = opening?.cards || [];
  const revealedCount = opening?.revealedCount || 0;
  const revealedCards = openingCards.slice(0, revealedCount);
  const remainingCards = openingCards.slice(revealedCount);
  const isPackFinished = Boolean(opening && revealedCount >= openingCards.length);

  const featuredCard = opening?.featuredUid
    ? openingCards.find((card) => card.uid === opening.featuredUid) || revealedCards[revealedCards.length - 1] || null
    : revealedCards[revealedCards.length - 1] || null;

  const packTotalValue = revealedCards.reduce((sum, card) => sum + card.value, 0);
  const packCost = opening?.packPrice || openingPack.price;
  const netProfit = packTotalValue - packCost;

  return (
    <div className="page-view arena-page">
      {/* Walkout Cinematic Overlay */}
      {walkoutCard ? (
        <div className={`walkout-overlay walkout-overlay--${walkoutCard.rarity.toLowerCase()}`} onClick={onSkipWalkout}>
          <div className="walkout-beams" />
          <div className="walkout-content" onClick={(e) => e.stopPropagation()}>
            <div className="walkout-header-tag">
              ✨ TÍN HIỆU WALKOUT · {rarityConfig[walkoutCard.rarity].label.toUpperCase()} ✨
            </div>

            {walkoutStage === 1 ? (
              <div className="walkout-teaser-step">
                <div className="walkout-teaser-label">QUỐC TỊCH</div>
                <div className="walkout-teaser-value">{walkoutCard.nation}</div>
              </div>
            ) : null}

            {walkoutStage === 2 ? (
              <div className="walkout-teaser-step">
                <div className="walkout-teaser-label">VỊ TRÍ & CÂU LẠC BỘ</div>
                <div className="walkout-teaser-value">{walkoutCard.position}</div>
                <div className="walkout-teaser-sub">{walkoutCard.club}</div>
              </div>
            ) : null}

            {walkoutStage >= 3 ? (
              <div className="walkout-reveal-step">
                <div className="card-shell card-shell--walkout">
                  <PlayerCard card={walkoutCard} photo={photoMap[walkoutCard.name]} size="large" />
                </div>
                <div className="walkout-value-banner">
                  Định giá thị trường: <strong>{formatMoney(walkoutCard.value)}</strong>
                </div>
              </div>
            ) : null}

            <button type="button" className="btn-primary btn-lg walkout-skip-btn" onClick={onSkipWalkout}>
              {walkoutStage >= 3 ? "Thu Nhận Cầu Thủ" : "Bỏ qua hiệu ứng →"}
            </button>
          </div>
        </div>
      ) : null}

      {opening ? (
        <>
          <div className="arena-main-grid">
            {/* Left Stack Deck */}
            <div className="panel arena-deck-panel">
              <div className="stack-panel__topline">
                <div>
                  <div className="eyebrow">BÀN BÓC THẺ SƯU TẦM PRIZM SLAB</div>
                  <div className="stack-panel__title">{opening.packName}</div>
                  <div className="stack-panel__sub">
                    {remainingCards.length
                      ? `Còn ${remainingCards.length} / ${PACK_SIZE} thẻ trong túi chưa bóc`
                      : "Đã bóc hoàn tất 10/10 thẻ Prizm!"}
                  </div>
                </div>
                <div className="stack-panel__counter">
                  {revealedCount}/{PACK_SIZE}
                </div>
              </div>

              <div className="stack-zone">
                <div className={`stack-base-glow ${featuredCard ? `glow-${featuredCard.rarity.toLowerCase()}` : ""}`} />
                {remainingCards.length ? (
                  <>
                    {remainingCards.slice(0, 6).map((card, index) => (
                      <CardBack
                        key={card.uid}
                        pack={openingPack}
                        top={index === 0 && !revealingCard}
                        onClick={index === 0 && canRevealNext ? onRevealNext : undefined}
                        style={{
                          transform: `translate(${Math.min(index, 5) * 9}px, ${Math.min(index, 5) * 9}px) rotate(${
                            Math.min(index, 5) * 1.6
                          }deg)`,
                          zIndex: 20 - Math.min(index, 5)
                        }}
                      />
                    ))}
                    {revealingCard ? (
                      <CardBack key={revealingCard.uid} pack={openingPack} top flipping style={{ zIndex: 30 }} />
                    ) : null}
                  </>
                ) : (
                  <div className="arena-finished-emblem">
                    <div className="arena-finished-emblem__icon">🏆</div>
                    <div className="arena-finished-emblem__title">ĐÃ BÓC HẾT 10 THẺ</div>
                    <div className="tiny-copy">
                      Tổng định giá thu về: <strong>{formatMoney(packTotalValue)}</strong>
                    </div>
                  </div>
                )}
              </div>

              <div className="arena-deck-controls">
                {!isPackFinished ? (
                  <div className="button-row">
                    <button
                      type="button"
                      className="btn-primary btn-lg"
                      style={{ flex: 1.4 }}
                      disabled={!canRevealNext}
                      onClick={onRevealNext}
                    >
                      {revealingCard ? "Đang bóc seal..." : `✂️ Bóc Thẻ Tiếp Theo (${revealedCount + 1}/${PACK_SIZE})`}
                    </button>
                    <button
                      type="button"
                      className="btn-secondary btn-lg"
                      style={{ flex: 1 }}
                      disabled={!canRevealNext}
                      onClick={onRevealAll}
                    >
                      ⚡ Xé Nhanh Tất Cả ({remainingCards.length})
                    </button>
                  </div>
                ) : (
                  <div className="button-row">
                    <button
                      type="button"
                      className="btn-primary btn-lg"
                      style={{ flex: 1.4 }}
                      disabled={game.money < openingPack.price || !playerPoolReady}
                      onClick={() => onOpenPack(openingPack.id)}
                    >
                      🔄 Mở Tiếp {openingPack.name} ({formatMoney(openingPack.price)})
                    </button>
                    <button
                      type="button"
                      className="btn-secondary btn-lg"
                      onClick={() => onNavigate("store")}
                    >
                      📦 Đổi Gói Khác
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Right Spotlight Reveal Stage */}
            <div className="panel arena-reveal-panel">
              {featuredCard ? (
                <div className="arena-spotlight-wrap">
                  <div className="arena-spotlight-header">
                    <div>
                      <span className="eyebrow">CẦU THỦ ĐANG TÂM ĐIỂM</span>
                      <h3>
                        {featuredCard.name} · {featuredCard.rating} OVR
                      </h3>
                    </div>
                    <button
                      type="button"
                      className="btn-secondary btn-sm"
                      onClick={() => onInspectCard(featuredCard)}
                    >
                      🔍 Phóng to thẻ
                    </button>
                  </div>

                  <div className="card-shell arena-featured-card-shell">
                    <PlayerCard
                      card={featuredCard}
                      photo={photoMap[featuredCard.name]}
                      onClick={() => onInspectCard(featuredCard)}
                    />
                  </div>

                  <CardMetaStrip card={featuredCard} />

                  {/* Pack Summary Box when finished or in progress */}
                  <div className="arena-pack-summary">
                    <div className="arena-pack-summary__col">
                      <span>Đã mở ({revealedCount}/10)</span>
                      <strong>{formatMoney(packTotalValue)}</strong>
                    </div>
                    <div className="arena-pack-summary__col">
                      <span>Giá mua Pack</span>
                      <strong>{formatMoney(packCost)}</strong>
                    </div>
                    <div className="arena-pack-summary__col">
                      <span>Hiệu quả đầu tư</span>
                      <strong className={netProfit >= 0 ? "text-emerald" : "text-danger"}>
                        {netProfit >= 0 ? `+${formatMoney(netProfit)}` : formatMoney(netProfit)}
                      </strong>
                    </div>
                  </div>
                </div>
              ) : (
                <div className={`empty-open ${openingPack.themeClass}`}>
                  <div>
                    <div className="pack-icon">10 THẺ</div>
                    <div className="title">{opening.packName}</div>
                    <div className="subtitle" style={{ marginTop: 10 }}>
                      Bấm trực tiếp vào chồng thẻ bên trái hoặc nút <strong>“Lật Lá Tiếp Theo”</strong> để bắt đầu nghi
                      thức mở thẻ!
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Bottom Strip of All Revealed Cards in Current Pack */}
          {revealedCards.length > 0 ? (
            <div className="panel arena-tray-panel">
              <div className="section-header" style={{ marginBottom: 12 }}>
                <div>
                  <div className="eyebrow">DANH SÁCH THẺ ĐÃ LẬT TRONG PACK NÀY</div>
                  <h3>Khay Thẻ ({revealedCards.length}/{PACK_SIZE})</h3>
                </div>
                <button type="button" className="btn-secondary" onClick={() => onNavigate("collection")}>
                  Quản lý trong Kho Thẻ →
                </button>
              </div>

              <div className="arena-revealed-grid">
                {revealedCards.map((card, idx) => (
                  <button
                    key={card.uid}
                    type="button"
                    className={`revealed-chip ${featuredCard?.uid === card.uid ? "active" : ""} revealed-chip--${card.rarity.toLowerCase()}`}
                    onClick={() => onSelectFeatured(card.uid)}
                  >
                    <Avatar card={card} photo={photoMap[card.name]} className="revealed-chip__avatar" />
                    <div className="revealed-chip__body">
                      <div className="revealed-chip__slot">Lá #{idx + 1} · {rarityConfig[card.rarity].label}</div>
                      <div className="revealed-chip__name">{card.name}</div>
                      <div className="revealed-chip__meta">
                        {card.rating} OVR · {formatMoney(card.value)}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          ) : null}
        </>
      ) : (
        <div className="panel arena-empty-stage">
          <div className={`empty-open ${selectedPack.themeClass}`} style={{ margin: "0 auto" }}>
            <div>
              <div className="pack-icon">⚡</div>
              <div className="title">Sân Khấu Đang Chờ Pack Mới</div>
              <div className="subtitle" style={{ marginTop: 10, marginBottom: 20 }}>
                Gói đang chọn: <strong>{selectedPack.name}</strong> ({formatMoney(selectedPack.price)})
              </div>
              <div className="button-row" style={{ justifyContent: "center" }}>
                <button
                  type="button"
                  className="btn-primary btn-lg"
                  disabled={game.money < selectedPack.price || !playerPoolReady}
                  onClick={() => onOpenPack(selectedPack.id)}
                >
                  ⚡ Mua & Mở {selectedPack.name} Ngay
                </button>
                <button type="button" className="btn-secondary btn-lg" onClick={() => onNavigate("store")}>
                  📦 Tới Cửa Hàng Chọn Gói
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

