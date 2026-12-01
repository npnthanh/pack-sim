import { useState } from "react";
import { post } from "../services/api";

export default function AuthScreen({ onSuccess }) {
  const [mode, setMode] = useState("login");
  const [form, setForm] = useState({ username: "", clubName: "", password: "", confirm: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const isRegister = mode === "register";

  const field = (name) => ({
    className: "filter-input",
    value: form[name],
    onChange: (e) => setForm({ ...form, [name]: e.target.value })
  });

  async function handleSubmit(event) {
    event.preventDefault();
    if (isRegister && form.password !== form.confirm) {
      setError("Mật khẩu xác nhận không khớp.");
      return;
    }
    setError("");
    setLoading(true);
    try {
      const { username, clubName, password } = form;
      onSuccess(await post(`/auth/${mode}`, isRegister ? { username, clubName, password } : { username, password }));
    } catch (err) {
      setError(err.message);
      setLoading(false);
    }
  }

  const tab = (id, label) => (
    <button
      type="button"
      className={`auth-tab ${mode === id ? "active" : ""}`}
      onClick={() => {
        setMode(id);
        setError("");
      }}
    >
      {label}
    </button>
  );

  return (
    <div className="game-modal-backdrop">
      <div className="game-modal auth-modal">
        <div className="auth-modal__header">
          <div className="sidebar-brand__crest" style={{ margin: "0 auto 12px", width: 54, height: 54, fontSize: 22 }}>FC</div>
          <div className="eyebrow">FC PACK DYNASTY</div>
          <h2 className="auth-modal__title">{isRegister ? "Đăng Ký Tài Khoản HLV Mới" : "Đăng Nhập Câu Lạc Bộ"}</h2>
          <p className="tiny-copy">Ngân sách, bộ sưu tập và tiến độ được lưu theo tài khoản, đăng nhập ở đâu cũng chơi tiếp được.</p>
        </div>

        <div className="auth-tabs">
          {tab("login", "🔑 Đăng Nhập")}
          {tab("register", "✨ Đăng Ký")}
        </div>

        {error ? <div className="auth-error" role="alert">⚠️ {error}</div> : null}

        <form className="auth-form" onSubmit={handleSubmit}>
          <label className="auth-field">
            <span>Tên đăng nhập</span>
            <input {...field("username")} placeholder="Ví dụ: hlv_minhquan" autoComplete="username" required autoFocus />
          </label>
          {isRegister ? (
            <label className="auth-field">
              <span>Tên câu lạc bộ</span>
              <input {...field("clubName")} placeholder="Ví dụ: FC Sài Gòn United" maxLength={60} />
            </label>
          ) : null}
          <label className="auth-field">
            <span>Mật khẩu</span>
            <input
              {...field("password")}
              type="password"
              placeholder={isRegister ? "Tối thiểu 8 ký tự" : "Nhập mật khẩu"}
              autoComplete={isRegister ? "new-password" : "current-password"}
              minLength={isRegister ? 8 : undefined}
              required
            />
          </label>
          {isRegister ? (
            <label className="auth-field">
              <span>Xác nhận mật khẩu</span>
              <input {...field("confirm")} type="password" autoComplete="new-password" required />
            </label>
          ) : null}
          <button type="submit" className="btn-primary btn-lg btn-block" disabled={loading}>
            {loading ? "Đang xử lý..." : isRegister ? "✨ Tạo Tài Khoản" : "🚀 Vào Game"}
          </button>
        </form>
      </div>
    </div>
  );
}
