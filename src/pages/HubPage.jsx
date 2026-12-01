import { PlayerCard } from "../components/PlayerCard";
import {
  MAX_LUCK_METER,
  formatCompactMoney,
  formatMoney,
  packs,
  rarityConfig,
  rarityRank,
  settings
} from "../engine/gameEngine";

export default function HubPage({
  game,
  selectedPack,
  missionSnapshot,
  claimableMissions,
  hasPendingPack,
  remainingCount,
  onNavigate,
  onClaimDaily,
  onClaimRelief,
  onInspectCard
}) {
  const topThreeCards = [...game.collection]
    .sort((a, b) => b.value - a.value || rarityRank[b.rarity] - rarityRank[a.rarity] || b.rating - a.rating)
    .slice(0, 3);

  const netWorth = game.money + missionSnapshot.collectionValue;
  const isBroke = !hasPendingPack && game.money + missionSnapshot.collectionValue * settings.sellRatio < packs[0].price;
  const luckReady = (game.luckMeter || 0) >= MAX_LUCK_METER;

  return (
    <div className="page-view hub-page">
      {/* Main Console Banner */}
      <div className="hub-hero-grid">
        <div className="panel hub-banner">
          <div className="hub-banner__glow" />
          <div className="hub-banner__content">
            <div className="eyebrow">CHÀO MỪNG TRỞ LẠI ĐẠI SẢNH · MÙA GIẢI 2026</div>
            <h1>Xây Dựng Đế Chế Cầu Thủ & Săn Thẻ Thần Thoại</h1>
            <p>
              Trải nghiệm mở pack 3D chuẩn điện ảnh với hiệu ứng Walkout, quản lý ngân sách thông minh trên Sàn
              Chuyển Nhượng AI và nâng cấp thẻ dư thừa trong Lò Luyện.
            </p>

            <div className="hub-cta-row">
              {hasPendingPack ? (
                <button
                  type="button"
                  className="btn-primary btn-lg"
                  onClick={() => onNavigate("arena")}
                >
                  ⚡ Tiếp tục lật Pack ({remainingCount} lá còn lại)
                </button>
              ) : (
                <button
                  type="button"
                  className="btn-primary btn-lg"
                  onClick={() => onNavigate("store")}
                >
                  📦 Tới Cửa Hàng Mở Pack
                </button>
              )}

              <button
                type="button"
                className="btn-secondary btn-lg"
                onClick={() => onNavigate("market")}
              >
                📈 Sàn Chuyển Nhượng AI ({game.aiMarket.length} offer)
              </button>

              {isBroke ? (
                <button type="button" className="btn-gold btn-lg" onClick={onClaimRelief}>
                  🤝 Nhận tài trợ khẩn cấp (+{formatCompactMoney(settings.reliefAmount)})
                </button>
              ) : null}

              {game.daily.available ? (
                <button type="button" className="btn-gold btn-lg" onClick={onClaimDaily}>
                  🎁 Điểm danh ngày {game.daily.streak + 1} (+{formatCompactMoney(game.daily.reward)})
                </button>
              ) : null}

              {claimableMissions.length > 0 ? (
                <button
                  type="button"
                  className="btn-gold btn-lg"
                  onClick={() => onNavigate("forge")}
                >
                  🏆 Nhận {claimableMissions.length} Thưởng Mùa Giải
                </button>
              ) : null}
            </div>
          </div>

          <div className="hub-kpis">
            <div className="hub-kpi-box">
              <div className="hub-kpi-box__label">Tổng Tài Sản Ròng</div>
              <div className="hub-kpi-box__value text-emerald">{formatCompactMoney(netWorth)}</div>
              <div className="hub-kpi-box__sub">Tiền mặt + Kho thẻ</div>
            </div>
            <div className="hub-kpi-box">
              <div className="hub-kpi-box__label">Đã Mở Pack</div>
              <div className="hub-kpi-box__value">{game.openedCount}</div>
              <div className="hub-kpi-box__sub">Gói đang chọn: {selectedPack.name}</div>
            </div>
            <div className="hub-kpi-box">
              <div className="hub-kpi-box__label">Giao Dịch Thành Công</div>
              <div className="hub-kpi-box__value">{game.soldCount}</div>
              <div className="hub-kpi-box__sub">Ngày thị trường #{game.marketDay}</div>
            </div>
            <div className="hub-kpi-box">
              <div className="hub-kpi-box__label">Lò Nâng Cấp</div>
              <div className="hub-kpi-box__value">{game.craftedCount || 0}</div>
              <div className="hub-kpi-box__sub">Lần rèn thẻ thành công</div>
            </div>
          </div>
        </div>

        {/* Right Quick Mode Tiles */}
        <div className="hub-side-stack">
          <div
            className={`panel hub-status-card ${luckReady ? "hub-status-card--hot" : ""}`}
            onClick={() => onNavigate("store")}
          >
            <div className="hub-status-card__top">
              <span className="eyebrow">{luckReady ? "🔥 PACK NÓNG ĐÃ SẴN SÀNG" : "ĐỒNG HỒ MAY MẮN"}</span>
              <span className="badge">{game.luckMeter || 0}/{MAX_LUCK_METER}</span>
            </div>
            <h3>{luckReady ? "Lá Cuối Chắc Chắn ≥ Tinh Anh!" : "Tích Lũy Vận May Mở Siêu Sao"}</h3>
            <p className="tiny-copy">
              {luckReady
                ? "Mở bất kỳ gói nào ngay bây giờ để kích hoạt bảo hiểm lá thứ 10 từ Tinh Anh, Biểu Tượng hoặc Thần Thoại."
                : "Mỗi pack chưa nổ Icon/Mythic sẽ tích 1 điểm vào Đồng Hồ May Mắn."}
            </p>
          </div>

          <div className="panel hub-rarity-breakdown">
            <div className="hub-rarity-breakdown__head">
              <h3>Cơ Cấu Kho Thẻ CLB</h3>
              <span className="badge">{game.collection.length} thẻ</span>
            </div>
            <div className="rarity-Breakdown-grid">
              {["Mythic", "Icon", "Elite", "Rare", "Common"].map((rarity) => (
                <div key={rarity} className={`rarity-pill-stat rarity-pill-stat--${rarity.toLowerCase()}`}>
                  <span className="rarity-pill-stat__name">{rarityConfig[rarity].label}</span>
                  <strong className="rarity-pill-stat__count">{missionSnapshot.rarityCounts[rarity] || 0}</strong>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Top 3 Club Showcase Podium */}
      <div className="panel hub-podium-panel">
        <div className="section-header">
          <div>
            <div className="eyebrow">PHÒNG TRUYỀN THỐNG CLB</div>
            <h2>Bục Vinh Danh Top 3 Siêu Sao Đắt Giá Nhất</h2>
          </div>
          <button type="button" className="btn-secondary" onClick={() => onNavigate("collection")}>
            Xem toàn bộ Kho Thẻ ({game.collection.length}) →
          </button>
        </div>

        {topThreeCards.length ? (
          <div className="hub-podium-grid">
            {topThreeCards.map((card, index) => (
              <div key={card.uid} className={`podium-slot podium-slot--rank-${index + 1}`}>
                <div className="podium-rank-badge">#{index + 1} SIÊU SAO CLB</div>
                <div className="card-shell">
                  <PlayerCard
                    card={card}
                    onClick={() => onInspectCard(card)}
                  />
                </div>
                <div className="podium-card-price">{formatMoney(card.value)}</div>
              </div>
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <h3>Phòng Truyền Thống Đang Trống</h3>
            <p className="tiny-copy" style={{ marginTop: 8, marginBottom: 16 }}>
              Bạn chưa sở hữu cầu thủ nào trong CLB. Hãy mở gói thẻ đầu tiên để tìm kiếm ngôi sao dẫn dắt đội bóng!
            </p>
            <button type="button" className="btn-primary" onClick={() => onNavigate("store")}>
              Mở Pack Khởi Động Ngay
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

