import { useMemo, useState } from "react";
import LazyGrid from "../components/LazyGrid";
import { CardMetaStrip, PlayerCard } from "../components/PlayerCard";
import {
  collectionFilterOptions,
  collectionSortOptions,
  formatMoney,
  getPositionCategory,
  positionFilterOptions,
  rarityRank,
  roundMarketMoney,
  settings
} from "../engine/gameEngine";

export default function CollectionPage({
  game,
  listedCards,
  onToggleList,
  onSellCard,
  onQuickSellListed,
  onQuickSellDuplicates,
  onInspectCard,
  onNavigate
}) {
  const [searchQuery, setSearchQuery] = useState("");
  const [rarityFilter, setRarityFilter] = useState("all");
  const [posFilter, setPosFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [sortBy, setSortBy] = useState("newest");

  const filteredCards = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const next = game.collection.filter((card) => {
      if (rarityFilter !== "all" && card.rarity !== rarityFilter) return false;
      if (posFilter !== "all" && getPositionCategory(card.position) !== posFilter) return false;
      if (statusFilter === "listed" && !card.listed) return false;
      if (statusFilter === "unlisted" && card.listed) return false;
      if (q) {
        const hay = `${card.name} ${card.club} ${card.nation} ${card.position}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    switch (sortBy) {
      case "rarity-desc":
        next.sort((a, b) => rarityRank[b.rarity] - rarityRank[a.rarity] || b.rating - a.rating || b.value - a.value);
        break;
      case "rarity-asc":
        next.sort((a, b) => rarityRank[a.rarity] - rarityRank[b.rarity] || a.rating - b.rating || a.value - b.value);
        break;
      case "value-desc":
        next.sort((a, b) => b.value - a.value || b.rating - a.rating);
        break;
      case "value-asc":
        next.sort((a, b) => a.value - b.value || a.rating - b.rating);
        break;
      case "rating-desc":
        next.sort((a, b) => b.rating - a.rating || b.value - a.value);
        break;
      case "rating-asc":
        next.sort((a, b) => a.rating - b.rating || a.value - b.value);
        break;
      default:
        break;
    }

    return next;
  }, [game.collection, posFilter, rarityFilter, searchQuery, sortBy, statusFilter]);

  const filteredValue = useMemo(() => filteredCards.reduce((sum, card) => sum + card.value, 0), [filteredCards]);

  return (
    <div className="page-view collection-page">
      <div className="panel collection-header-panel">
        <div className="section-header">
          <div>
            <div className="eyebrow">QUẢN LÝ ĐỘI HÌNH & TÀI SẢN CLB</div>
            <h2>Kho Thẻ Cầu Thủ ({game.collection.length} thẻ)</h2>
          </div>

          <div className="button-row">
            <button
              type="button"
              className="btn-secondary"
              disabled={!game.collection.length}
              onClick={onQuickSellDuplicates}
              title="Bán các bản sao Thường/Hiếm bị trùng tên, tự động giữ lại bản có giá trị cao nhất"
            >
              🧹 Bán Nhanh Thẻ Trùng Lặp
            </button>
            <button
              type="button"
              className="btn-secondary"
              disabled={!listedCards.length}
              onClick={onQuickSellListed}
            >
              ⚡ Thanh Lý {listedCards.length} Thẻ Đang Đăng Bán
            </button>
          </div>
        </div>

        {/* Filter & Search Bar */}
        <div className="collection-filter-bar">
          <label className="filter-group filter-group--search">
            <span>Tìm kiếm cầu thủ / CLB / Quốc gia</span>
            <input
              type="text"
              className="filter-input"
              placeholder="VD: Ronaldo, Real Madrid, Anh..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </label>

          <label className="filter-group">
            <span>Độ hiếm</span>
            <select
              className="filter-select"
              value={rarityFilter}
              onChange={(e) => setRarityFilter(e.target.value)}
            >
              {collectionFilterOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </label>

          <label className="filter-group">
            <span>Tuyến vị trí</span>
            <select className="filter-select" value={posFilter} onChange={(e) => setPosFilter(e.target.value)}>
              {positionFilterOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </label>

          <label className="filter-group">
            <span>Trạng thái</span>
            <select
              className="filter-select"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="all">Tất cả ({game.collection.length})</option>
              <option value="listed">Đang đăng bán ({listedCards.length})</option>
              <option value="unlisted">Trong kho ({game.collection.length - listedCards.length})</option>
            </select>
          </label>

          <label className="filter-group">
            <span>Sắp xếp theo</span>
            <select className="filter-select" value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
              {collectionSortOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="collection-summary-strip">
          <span>
            Hiển thị <strong>{filteredCards.length}</strong> / {game.collection.length} cầu thủ
          </span>
          <span>
            Định giá danh sách đang xem: <strong className="text-emerald">{formatMoney(filteredValue)}</strong>
          </span>
        </div>
      </div>

      {/* Card Grid */}
      {game.collection.length ? (
        filteredCards.length ? (
          <LazyGrid
            items={filteredCards}
            resetKey={`${searchQuery}|${rarityFilter}|${posFilter}|${statusFilter}|${sortBy}`}
            renderItem={(card) => {
              const quickSale = roundMarketMoney(card.value * settings.sellRatio);
              return (
                <div key={card.uid} className="collection-item panel-card-slot">
                  <div className="card-shell">
                    <PlayerCard
                      card={card}
                      onClick={() => onInspectCard(card)}
                    />
                  </div>
                  <CardMetaStrip
                    card={card}
                    priceLabel={card.listed ? "Giá rao" : undefined}
                    priceValue={card.listed ? card.askPrice : undefined}
                  />
                  <div className="item-actions">
                    <button
                      type="button"
                      className="btn-secondary"
                      onClick={() => onToggleList(card.uid)}
                    >
                      {card.listed ? "Gỡ bán" : "Đăng chợ AI"}
                    </button>
                    <button
                      type="button"
                      className="btn-primary"
                      onClick={() => onSellCard(card.uid)}
                      title={`Bán trao tay thu ngay ${formatMoney(quickSale)}`}
                    >
                      Bán ({formatMoney(quickSale)})
                    </button>
                  </div>
                </div>
              );
            }}
          />
        ) : (
          <div className="panel empty-state">
            <h3>Không tìm thấy cầu thủ phù hợp</h3>
            <p className="tiny-copy" style={{ marginTop: 8, marginBottom: 16 }}>
              Thử xóa từ khóa tìm kiếm hoặc đổi bộ lọc Độ hiếm / Vị trí.
            </p>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => {
                setSearchQuery("");
                setRarityFilter("all");
                setPosFilter("all");
                setStatusFilter("all");
              }}
            >
              Đặt lại bộ lọc
            </button>
          </div>
        )
      ) : (
        <div className="panel empty-state">
          <h3>Kho Thẻ Của Bạn Đang Trống</h3>
          <p className="tiny-copy" style={{ marginTop: 8, marginBottom: 16 }}>
            Hãy ghé Cửa Hàng Pack hoặc Sàn Chuyển Nhượng AI để chiêu mộ những cầu thủ đầu tiên về CLB!
          </p>
          <button type="button" className="btn-primary btn-lg" onClick={() => onNavigate("store")}>
            📦 Tới Cửa Hàng Mở Pack
          </button>
        </div>
      )}
    </div>
  );
}

