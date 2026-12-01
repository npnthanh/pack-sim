import { useState } from "react";
import LazyGrid from "../components/LazyGrid";
import { CardMetaStrip, PlayerCard } from "../components/PlayerCard";
import {
  formatMoney,
  getAiBuyChance,
  roundMarketMoney,
  settings,
  suggestAskPrice
} from "../engine/gameEngine";

function getDealBadge(card) {
  if (!card.value) return { label: "Giá chuẩn", tone: "neutral" };
  const diffPct = Math.round(((card.askPrice - card.value) / card.value) * 100);
  if (diffPct <= -3) {
    return { label: `🔥 Giá hời ${diffPct}%`, tone: "good" };
  }
  if (diffPct >= 5) {
    return { label: `Cao +${diffPct}%`, tone: "warn" };
  }
  return { label: `Giá chuẩn (${diffPct >= 0 ? "+" : ""}${diffPct}%)`, tone: "neutral" };
}

export default function MarketPage({
  game,
  listedCards,
  listedValue,
  quickSaleValue,
  onBuyAiOffer,
  onRunAiTick,
  onRefreshAiMarket,
  onToggleList,
  onUpdateAskPrice,
  onSellCard,
  onQuickSellListed,
  onInspectCard,
  onNavigate
}) {
  const [marketTab, setMarketTab] = useState("ai-shop");

  return (
    <div className="page-view market-page">
      {/* Top Market Control & Metrics Panel */}
      <div className="panel market-header-panel">
        <div className="section-header">
          <div>
            <div className="eyebrow">TRUNG TÂM GIAO DỊCH CẦU THỦ · NGÀY THỊ TRƯỜNG #{game.marketDay}</div>
            <h2>Sàn Chuyển Nhượng AI 24/7</h2>
          </div>

          <div className="market-actions">
            <button type="button" className="btn-secondary" onClick={onRunAiTick}>
              🤖 Chạy 1 Vòng Khách AI
            </button>
            <button type="button" className="btn-secondary" onClick={onRefreshAiMarket}>
              🔄 Làm Mới Chợ AI
            </button>
            <button
              type="button"
              className="btn-primary"
              disabled={!listedCards.length}
              onClick={onQuickSellListed}
            >
              ⚡ Xả Nhanh Quầy Hàng ({formatMoney(quickSaleValue)})
            </button>
          </div>
        </div>

        <div className="market-metrics">
          <div className="metric">
            <div className="metric-label">Thẻ Bạn Đang Treo Bán</div>
            <div className="metric-value">{listedCards.length} thẻ</div>
          </div>
          <div className="metric">
            <div className="metric-label">Tổng Giá Niêm Yết</div>
            <div className="metric-value text-emerald">{formatMoney(listedValue)}</div>
          </div>
          <div className="metric">
            <div className="metric-label">Chu Kỳ Tự Động</div>
            <div className="metric-value">14 giây / phiên</div>
          </div>
        </div>

        {/* Sub-tabs */}
        <div className="market-subtabs">
          <button
            type="button"
            className={`tab-button ${marketTab === "ai-shop" ? "active" : ""}`}
            onClick={() => setMarketTab("ai-shop")}
          >
            🛒 Sàn Săn Thẻ AI ({game.aiMarket.length} cầu thủ)
          </button>
          <button
            type="button"
            className={`tab-button ${marketTab === "my-listings" ? "active" : ""}`}
            onClick={() => setMarketTab("my-listings")}
          >
            🏷️ Quầy Hàng Của Bạn ({listedCards.length} đang bán)
          </button>
        </div>
      </div>

      {marketTab === "ai-shop" ? (
        <div className="panel market-section-panel">
          <div className="section-header">
            <div>
              <h3>Nguồn Cầu Thủ Từ Các Đại Lý AI</h3>
              <p className="tiny-copy">
                Mẹo: Những thẻ có nhãn <strong>🔥 Giá hời</strong> đang được rao thấp hơn định giá gốc. Nhớ tính phí sàn
                khi bán lại: mua rẻ chưa chắc đã lời!
              </p>
            </div>
          </div>

          <div className="card-grid card-grid--fullpage">
            {game.aiMarket.map((card) => {
              const deal = getDealBadge(card);
              const canAfford = game.money >= card.askPrice;

              return (
                <div key={card.uid} className="collection-item panel-card-slot">
                  <div className="market-deal-header">
                    <span className="market-seller-name">👤 {card.seller}</span>
                    <span className={`deal-badge deal-badge--${deal.tone}`}>{deal.label}</span>
                  </div>

                  <div className="card-shell">
                    <PlayerCard
                      card={card}
                      onClick={() => onInspectCard(card)}
                    />
                  </div>

                  <CardMetaStrip card={card} priceLabel="Giá AI" priceValue={card.askPrice} />

                  <button
                    type="button"
                    className="btn-primary btn-block"
                    disabled={!canAfford}
                    onClick={() => onBuyAiOffer(card.uid)}
                  >
                    {canAfford ? `Chiêu Mộ (${formatMoney(card.askPrice)})` : "Không Đủ Ngân Sách"}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="panel market-section-panel">
          <div className="section-header">
            <div>
              <h3>Quầy Niêm Yết Của Bạn ({listedCards.length} thẻ)</h3>
              <p className="tiny-copy">
                Phí sàn {Math.round(settings.marketFee * 100)}% mỗi thẻ bán được, giá rao tối đa{" "}
                {Math.round(settings.askMaxRatio * 100)}% định giá. Điều chỉnh giá bán để cân bằng giữa lợi nhuận và tốc độ chốt đơn của AI. Giá càng mềm, tỷ lệ AI mua mỗi
                14 giây càng cao!
              </p>
            </div>
            <button type="button" className="btn-secondary" onClick={() => onNavigate("collection")}>
              + Chọn thêm thẻ từ Kho CLB
            </button>
          </div>

          {listedCards.length ? (
            <LazyGrid
              items={listedCards}
              renderItem={(card) => {
                const chancePct = Math.round(getAiBuyChance(card) * 100);
                const currentAsk = card.askPrice || suggestAskPrice(card);

                return (
                  <div key={card.uid} className="collection-item panel-card-slot">
                    <div className="market-deal-header">
                      <span className="market-seller-name">Xác suất AI chốt / phiên</span>
                      <span className="deal-badge deal-badge--good">{chancePct}% cơ hội</span>
                    </div>

                    <div className="card-shell">
                      <PlayerCard
                        card={card}
                        onClick={() => onInspectCard(card)}
                      />
                    </div>

                    <CardMetaStrip card={card} priceLabel="Giá rao" priceValue={currentAsk} />

                    {/* Price Tuning Controls */}
                    <div className="price-tuner-box">
                      <button
                        type="button"
                        className="btn-secondary btn-xs"
                        onClick={() => onUpdateAskPrice(card.uid, roundMarketMoney(currentAsk * 0.94))}
                        title="Giảm 6% giá rao để tăng tỷ lệ AI mua"
                      >
                        -6% Giá
                      </button>
                      <button
                        type="button"
                        className="btn-secondary btn-xs"
                        onClick={() => onUpdateAskPrice(card.uid, suggestAskPrice(card))}
                      >
                        Chuẩn
                      </button>
                      <button
                        type="button"
                        className="btn-secondary btn-xs"
                        onClick={() => onUpdateAskPrice(card.uid, roundMarketMoney(currentAsk * 1.06))}
                        title="Tăng 6% giá rao để lời nhiều hơn"
                      >
                        +6% Giá
                      </button>
                    </div>

                    <div className="item-actions">
                      <button
                        type="button"
                        className="btn-secondary"
                        onClick={() => onToggleList(card.uid)}
                      >
                        Gỡ bán
                      </button>
                      <button
                        type="button"
                        className="btn-primary"
                        onClick={() => onSellCard(card.uid)}
                      >
                        Bán trao tay
                      </button>
                    </div>
                  </div>
                );
              }}
            />
          ) : (
            <div className="empty-state">
              <h3>Chưa Có Thẻ Nào Trên Quầy Niêm Yết</h3>
              <p className="tiny-copy" style={{ marginTop: 8, marginBottom: 16 }}>
                Hãy vào Kho Thẻ CLB và bấm <strong>“Đăng chợ AI”</strong> trên những thẻ bạn muốn bán giá cao.
              </p>
              <button type="button" className="btn-primary" onClick={() => onNavigate("collection")}>
                🛡️ Tới Kho Thẻ CLB
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

