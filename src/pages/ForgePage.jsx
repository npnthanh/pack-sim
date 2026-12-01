import { useState } from "react";
import { Avatar, PlayerCard } from "../components/PlayerCard";
import {
  craftRecipes,
  formatMoney,
  getCraftCandidates,
  rarityConfig
} from "../engine/gameEngine";

export default function ForgePage({
  game,
  photoMap,
  craftCounts,
  craftRecipeState,
  missions,
  claimableMissions,
  hasPendingPack,
  lastCraftedCard,
  onCraftUpgrade,
  onClaimMission,
  onClaimAllMissions,
  onInspectCard
}) {
  const [selectedRecipeId, setSelectedRecipeId] = useState(craftRecipes[0].id);
  const activeRecipe = craftRecipeState.find((r) => r.id === selectedRecipeId) || craftRecipeState[0];
  const candidateCards = getCraftCandidates(game.collection, activeRecipe.from, activeRecipe.need);

  return (
    <div className="page-view forge-page">
      <div className="forge-main-grid">
        {/* Left: Card Upgrade Forge Altar */}
        <div className="panel forge-altar-panel">
          <div className="feature-head">
            <div>
              <div className="eyebrow">LÒ RÈN HỢP NHẤT CẦU THỦ</div>
              <h2>Lò Nâng Cấp Thẻ</h2>
              <p className="panel-copy">
                Hợp nhất các thẻ không đăng bán ở bậc thấp (tự động chọn những lá định giá thấp nhất) để tạo ra cầu thủ
                bậc cao hơn với chỉ số vượt trội.
              </p>
            </div>
            <div className="mission-badge">Đã rèn {game.craftedCount || 0} thẻ</div>
          </div>

          {/* Stock counts */}
          <div className="forge-stock">
            {["Common", "Rare", "Elite", "Icon"].map((rarity) => (
              <div key={rarity} className="forge-stock__item">
                <div className="forge-stock__label">{rarityConfig[rarity].label} khả dụng</div>
                <div className="forge-stock__value">{craftCounts[rarity]}</div>
              </div>
            ))}
          </div>

          {/* Recipe Selector List */}
          <div className="recipe-list">
            {craftRecipeState.map((recipe) => {
              const isSelected = recipe.id === activeRecipe.id;
              return (
                <div
                  key={recipe.id}
                  className={`recipe-card ${isSelected ? "recipe-card--selected" : ""}`}
                  onClick={() => setSelectedRecipeId(recipe.id)}
                >
                  <div className="recipe-row">
                    <div className="recipe-flow">
                      <span className={`rarity-badge rarity-badge--${recipe.from.toLowerCase()}`}>
                        {rarityConfig[recipe.from].label}
                      </span>
                      <span className="recipe-arrow">x{recipe.need} ➔</span>
                      <span className={`rarity-badge rarity-badge--${recipe.to.toLowerCase()}`}>
                        1 {rarityConfig[recipe.to].label}
                      </span>
                    </div>
                    <span className="price-chip">Phí rèn: {formatMoney(recipe.fee)}</span>
                  </div>

                  <div className="tiny-copy">{recipe.text}</div>

                  <div className="recipe-footer" onClick={(e) => e.stopPropagation()}>
                    <span className="mission-status">
                      Nguyên liệu sẵn có: <strong>{recipe.available}</strong> / {recipe.need} thẻ
                    </span>
                    <button
                      type="button"
                      className="btn-primary"
                      disabled={!recipe.canCraft || hasPendingPack}
                      onClick={() => {
                        setSelectedRecipeId(recipe.id);
                        onCraftUpgrade(recipe.id);
                      }}
                    >
                      🔥 Kích Hoạt Lò Rèn
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Candidate Preview & Newly Crafted Result */}
          <div className="forge-preview-box">
            <div className="eyebrow">
              NGUYÊN LIỆU DỰ KIẾN CHO CÔNG THỨC: {rarityConfig[activeRecipe.from].label.toUpperCase()} ➔{" "}
              {rarityConfig[activeRecipe.to].label.toUpperCase()}
            </div>
            {candidateCards.length ? (
              <div className="forge-candidates-strip">
                {candidateCards.map((c) => (
                  <div key={c.uid} className="forge-candidate-chip" onClick={() => onInspectCard(c)}>
                    <Avatar card={c} photo={photoMap[c.name]} className="revealed-chip__avatar" />
                    <div>
                      <div className="revealed-chip__name">{c.name}</div>
                      <div className="revealed-chip__meta">
                        {c.rating} OVR · {formatMoney(c.value)}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="tiny-copy" style={{ marginTop: 6 }}>
                Chưa có thẻ {rarityConfig[activeRecipe.from].label} nào (không đăng bán) trong Kho CLB.
              </div>
            )}
          </div>

          {lastCraftedCard ? (
            <div className="forge-result-showcase">
              <div className="eyebrow">✨ THÀNH PHẨM VỪA RA LÒ ✨</div>
              <div className="card-shell" style={{ marginTop: 10 }}>
                <PlayerCard
                  card={lastCraftedCard}
                  photo={photoMap[lastCraftedCard.name]}
                  onClick={() => onInspectCard(lastCraftedCard)}
                />
              </div>
            </div>
          ) : null}
        </div>

        {/* Right: Season Contracts & Missions */}
        <div className="panel forge-missions-panel">
          <div className="feature-head">
            <div>
              <div className="eyebrow">MÙA GIẢI & THÀNH TỰU</div>
              <h2>Hợp Đồng Thưởng</h2>
              <p className="panel-copy">
                Hoàn thành các cột mốc phát triển CLB để nhận nguồn vốn đầu tư khổng lồ ngay lập tức.
              </p>
            </div>
            {claimableMissions.length > 0 ? (
              <button type="button" className="btn-gold" onClick={onClaimAllMissions}>
                🏆 Nhận Tất Cả ({claimableMissions.length})
              </button>
            ) : (
              <div className="mission-badge">0 chờ nhận</div>
            )}
          </div>

          <div className="mission-list">
            {missions.map((mission) => (
              <div
                key={mission.id}
                className={`mission-card ${mission.claimed ? "mission-card--claimed" : ""} ${
                  mission.claimable ? "mission-card--claimable" : ""
                }`}
              >
                <div className="mission-top">
                  <div>
                    <div className="mission-title">{mission.title}</div>
                    <div className="tiny-copy">{mission.desc}</div>
                  </div>
                  <div className="mission-reward">+{formatMoney(mission.reward)}</div>
                </div>

                <div className="mission-progress">
                  <div className="mission-progress__fill" style={{ width: `${mission.progressPercent}%` }} />
                </div>

                <div className="mission-footer">
                  <span className="mission-status">
                    Tiến độ: <strong>{mission.progressText}</strong> ({mission.progressPercent}%)
                  </span>
                  <button
                    type="button"
                    className={mission.claimable ? "btn-primary" : "btn-secondary"}
                    disabled={!mission.claimable || mission.claimed}
                    onClick={() => onClaimMission(mission.id)}
                  >
                    {mission.claimed ? "✓ Đã nhận" : mission.claimable ? "Nhận thưởng" : "Đang thực hiện"}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

