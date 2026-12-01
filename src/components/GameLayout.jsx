import { MAX_LUCK_METER, formatCompactMoney, formatMoney } from "../engine/gameEngine";

export const NAV_ITEMS = [
  {
    id: "hub",
    label: "Đại Sảnh",
    sub: "Tổng quan CLB",
    icon: "🏟️"
  },
  {
    id: "store",
    label: "Cửa Hàng Pack",
    sub: "8 Gói Chiêu Mộ",
    icon: "📦"
  },
  {
    id: "arena",
    label: "Sân Khấu Mở Thẻ",
    sub: "Walkout 3D",
    icon: "⚡"
  },
  {
    id: "collection",
    label: "Kho Thẻ CLB",
    sub: "Bộ sưu tập",
    icon: "🛡️"
  },
  {
    id: "market",
    label: "Chợ Chuyển Nhượng",
    sub: "Giao dịch AI",
    icon: "📈"
  },
  {
    id: "forge",
    label: "Lò Luyện & Mùa Giải",
    sub: "Rèn thẻ & Thưởng",
    icon: "🔥"
  },
  {
    id: "album",
    label: "Album Cầu Thủ",
    sub: "Sưu tập đủ bộ",
    icon: "📖"
  },
  {
    id: "ranking",
    label: "Bảng Xếp Hạng",
    sub: "Tài sản các CLB",
    icon: "🏅"
  }
];

export function SidebarNav({
  activePage,
  onSelectPage,
  hasPendingPack,
  remainingCount,
  collectionCount,
  listedCount,
  claimableCount,
  luckValue,
  currentUser,
  busy,
  onLogout,
  onResetGame
}) {
  const luckPercent = Math.round((luckValue / MAX_LUCK_METER) * 100);
  const luckReady = luckValue >= MAX_LUCK_METER;

  function getBadge(pageId) {
    if (pageId === "arena" && hasPendingPack) {
      return { text: `${remainingCount} lá`, tone: "hot" };
    }
    if (pageId === "collection" && collectionCount > 0) {
      return { text: String(collectionCount), tone: "neutral" };
    }
    if (pageId === "market" && listedCount > 0) {
      return { text: `${listedCount} bán`, tone: "cyan" };
    }
    if (pageId === "forge" && claimableCount > 0) {
      return { text: `! ${claimableCount}`, tone: "gold" };
    }
    return null;
  }

  return (
    <aside className="game-sidebar">
      <div className="sidebar-brand" onClick={() => onSelectPage("hub")}>
        <div className="sidebar-brand__crest">FC</div>
        <div>
          <div className="sidebar-brand__title">PACK DYNASTY</div>
          <div className="sidebar-brand__sub">ULTIMATE EDITION 26</div>
        </div>
      </div>

      <div className="sidebar-account-box">
        <div className="sidebar-account-box__top">
          <div className="sidebar-account-box__avatar">{currentUser.clubName.slice(0, 2).toUpperCase()}</div>
          <div className="sidebar-account-box__info">
            <div className="sidebar-account-box__club">{currentUser.clubName}</div>
            <div className="sidebar-account-box__user">
              @{currentUser.username} · <span className="sql-sync-dot">{busy ? "Đang lưu..." : "Đã lưu"}</span>
            </div>
          </div>
        </div>
        <div className="sidebar-account-box__actions">
          <button type="button" className="btn-secondary btn-xs" onClick={onLogout}>
            Đăng xuất
          </button>
        </div>
      </div>

      <nav className="sidebar-nav">
        <div className="sidebar-nav__section-label">CHẾ ĐỘ CHƠI</div>
        {NAV_ITEMS.map((item) => {
          const badge = getBadge(item.id);
          const isActive = activePage === item.id;
          return (
            <button
              key={item.id}
              type="button"
              className={`sidebar-nav__item ${isActive ? "active" : ""}`}
              onClick={() => onSelectPage(item.id)}
            >
              <span className="sidebar-nav__icon">{item.icon}</span>
              <span className="sidebar-nav__text">
                <span className="sidebar-nav__label">{item.label}</span>
                <span className="sidebar-nav__sub">{item.sub}</span>
              </span>
              {badge ? (
                <span className={`sidebar-badge sidebar-badge--${badge.tone}`}>{badge.text}</span>
              ) : null}
            </button>
          );
        })}
      </nav>

      <div className="sidebar-footer">
        <div className={`sidebar-luck-widget ${luckReady ? "is-ready" : ""}`}>
          <div className="sidebar-luck-widget__head">
            <span>🔥 Đồng Hồ May Mắn</span>
            <strong>
              {luckValue}/{MAX_LUCK_METER}
            </strong>
          </div>
          <div className="luck-meter-track">
            <div
              className={`luck-meter-fill ${luckReady ? "ready" : ""}`}
              style={{ width: `${luckPercent}%` }}
            />
          </div>
          <div className="sidebar-luck-widget__hint">
            {luckReady
              ? "PACK NÓNG SẴN SÀNG! Lá cuối chắc chắn ≥ Tinh Anh!"
              : `Còn ${MAX_LUCK_METER - luckValue} pack chưa nổ Icon/Mythic để kích hoạt.`}
          </div>
        </div>

        <button
          type="button"
          className="btn-danger sidebar-reset-btn"
          onClick={() => {
            if (window.confirm("Bạn có chắc muốn làm mới toàn bộ tài khoản và khởi tạo lại từ đầu?")) {
              onResetGame();
            }
          }}
        >
          Làm mới tài khoản
        </button>
      </div>
    </aside>
  );
}

export function TopHud({
  activePage,
  money,
  totalCollectionValue,
  playerPoolSummary,
  marketDay,
  message,
  soundEnabled,
  currentUser,
  onToggleSound,
  onQuickGoStore
}) {
  const currentNav = NAV_ITEMS.find((item) => item.id === activePage) || NAV_ITEMS[0];

  return (
    <header className="game-top-hud">
      <div className="hud-left">
        <div className="hud-page-indicator">
          <span className="hud-page-indicator__icon">{currentNav.icon}</span>
          <div>
            <div className="hud-page-indicator__title">{currentNav.label}</div>
            <div className="hud-page-indicator__ticker" title={message}>
              📡 {message}
            </div>
          </div>
        </div>
      </div>

      <div className="hud-right">
        <div className="hud-currency-pill hud-currency-pill--money" title="Số dư ngân sách hiện tại">
          <span className="hud-currency-pill__icon">💰</span>
          <div>
            <div className="hud-currency-pill__label">NGÂN SÁCH</div>
            <div className="hud-currency-pill__value">{formatMoney(money)}</div>
          </div>
          <button
            type="button"
            className="hud-currency-pill__plus"
            title="Mua Pack"
            onClick={onQuickGoStore}
          >
            +
          </button>
        </div>

        <div className="hud-currency-pill" title="Tổng định giá kho thẻ">
          <span className="hud-currency-pill__icon">💎</span>
          <div>
            <div className="hud-currency-pill__label">GIÁ TRỊ ĐỘI HÌNH</div>
            <div className="hud-currency-pill__value">{formatCompactMoney(totalCollectionValue)}</div>
          </div>
        </div>

        <div className="hud-currency-pill hud-currency-pill--compact" title="Số cầu thủ trong game & Ngày thị trường">
          <div>
            <div className="hud-currency-pill__label">NGÀY {marketDay}</div>
            <div className="hud-currency-pill__value">{playerPoolSummary}</div>
          </div>
        </div>

        <div className="hud-user-pill" title={`@${currentUser.username}`}>
          <span className="hud-user-pill__dot" />
          <span>{currentUser.clubName}</span>
        </div>

        <button
          type="button"
          className={`hud-sfx-btn ${soundEnabled ? "active" : ""}`}
          onClick={onToggleSound}
          title={soundEnabled ? "Đang bật âm thanh SFX" : "Đang tắt âm thanh SFX"}
        >
          {soundEnabled ? "🔊 SFX" : "🔇 Tắt âm"}
        </button>
      </div>
    </header>
  );
}

export function ToastStack({ toasts, onDismiss }) {
  if (!toasts.length) return null;

  return (
    <div className="game-toast-stack">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={`game-toast game-toast--${toast.tone || "info"}`}
          onClick={() => onDismiss(toast.id)}
        >
          <div className="game-toast__icon">{toast.icon || "⚡"}</div>
          <div className="game-toast__body">
            <div className="game-toast__title">{toast.title}</div>
            <div className="game-toast__text">{toast.text}</div>
          </div>
        </div>
      ))}
    </div>
  );
}

