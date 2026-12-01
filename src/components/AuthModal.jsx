import { useState } from "react";

export default function AuthModal({
  isOpen,
  initialMode = "login",
  currentLocalGame,
  currentGameState,
  onSuccess,
  onAuthSuccess,
  onClose
}) {
  const [mode, setMode] = useState(initialMode);
  const [username, setUsername] = useState("");
  const [clubName, setClubName] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [syncLocalProgress, setSyncLocalProgress] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  if (!isOpen) return null;

  const activeLocalGame = currentLocalGame || currentGameState;
  const handleCallback = onSuccess || onAuthSuccess;

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    if (mode === "register") {
      if (password !== confirmPassword) {
        setError("Mật khẩu xác nhận không khớp.");
        return;
      }
    }

    setLoading(true);
    try {
      const endpoint = mode === "register" ? "/api/auth/register" : "/api/auth/login";
      const payload =
        mode === "register"
          ? {
              username,
              clubName,
              password,
              initialGame:
                syncLocalProgress && activeLocalGame?.collection?.length > 0 ? activeLocalGame : null
            }
          : { username, password };

      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      const data = await response.json();
      if (!response.ok || !data.ok) {
        throw new Error(data.error || "Đăng nhập thất bại.");
      }

      if (typeof handleCallback === "function") {
        handleCallback({
          token: data.token,
          user: data.user,
          game: data.game,
          gameState: data.game
        });
      }
    } catch (err) {
      setError(err.message || "Không thể kết nối máy chủ SQL.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="game-modal-backdrop" onClick={onClose}>
      <div className="game-modal auth-modal" onClick={(e) => e.stopPropagation()}>
        {onClose ? (
          <button type="button" className="game-modal__close" onClick={onClose}>
            ✕
          </button>
        ) : null}

        <div className="auth-modal__header">
          <div className="sidebar-brand__crest" style={{ margin: "0 auto 12px", width: 54, height: 54, fontSize: 22 }}>
            FC
          </div>
          <div className="eyebrow">CỔNG TÀI KHOẢN SQL · FC PACK DYNASTY</div>
          <h2 className="auth-modal__title">
            {mode === "login" ? "Đăng Nhập Câu Lạc Bộ" : "Đăng Ký Tài Khoản HLV Mới"}
          </h2>
          <p className="tiny-copy">
            Toàn bộ ngân sách, bộ sưu tập thẻ và tiến độ mùa giải của bạn được lưu trữ an toàn trong cơ sở dữ liệu{" "}
            <code>database/pack_dynasty.sql</code>.
          </p>
        </div>

        <div className="auth-tabs">
          <button
            type="button"
            className={`auth-tab ${mode === "login" ? "active" : ""}`}
            onClick={() => {
              setMode("login");
              setError("");
            }}
          >
            🔑 Đăng Nhập
          </button>
          <button
            type="button"
            className={`auth-tab ${mode === "register" ? "active" : ""}`}
            onClick={() => {
              setMode("register");
              setError("");
            }}
          >
            ✨ Đăng Ký Tài Khoản
          </button>
        </div>

        {error ? <div className="auth-error">⚠️ {error}</div> : null}

        <form className="auth-form" onSubmit={handleSubmit}>
          <label className="auth-field">
            <span>Tên đăng nhập (Username)</span>
            <input
              type="text"
              className="filter-input"
              placeholder="Ví dụ: hlv_minhquan"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
              autoFocus
            />
          </label>

          {mode === "register" ? (
            <label className="auth-field">
              <span>Tên Câu Lạc Bộ / HLV Hiển Thị</span>
              <input
                type="text"
                className="filter-input"
                placeholder="Ví dụ: FC Sài Gòn United"
                value={clubName}
                onChange={(e) => setClubName(e.target.value)}
              />
            </label>
          ) : null}

          <label className="auth-field">
            <span>Mật khẩu</span>
            <input
              type="password"
              className="filter-input"
              placeholder="Nhập mật khẩu (tối thiểu 4 ký tự)"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </label>

          {mode === "register" ? (
            <>
              <label className="auth-field">
                <span>Xác nhận mật khẩu</span>
                <input
                  type="password"
                  className="filter-input"
                  placeholder="Nhập lại mật khẩu"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                />
              </label>

              {activeLocalGame?.collection?.length > 0 ? (
                <label className="auth-checkbox-row">
                  <input
                    type="checkbox"
                    checked={syncLocalProgress}
                    onChange={(e) => setSyncLocalProgress(e.target.checked)}
                  />
                  <span>
                    Đồng bộ {activeLocalGame.collection.length} thẻ đang có trên trình duyệt vào tài khoản mới này
                  </span>
                </label>
              ) : null}
            </>
          ) : null}

          <button type="submit" className="btn-primary btn-lg btn-block" disabled={loading}>
            {loading
              ? "Đang kết nối CSDL SQL..."
              : mode === "login"
                ? "🚀 Đăng Nhập Vào Game"
                : "✨ Tạo Tài Khoản & Lưu Vào SQL"}
          </button>
        </form>
      </div>
    </div>
  );
}

