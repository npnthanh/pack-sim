import { useEffect, useState } from "react";
import { formatCompactMoney, players } from "../engine/gameEngine";
import { get } from "../services/api";

export default function RankingPage({ userId }) {
  const [rows, setRows] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    get("/leaderboard")
      .then((data) => active && setRows(data.rows))
      .catch((err) => active && setError(err.message));
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="page-view">
      <div className="panel">
        <div className="eyebrow">TOP 50 CLB</div>
        <h2>Bảng Xếp Hạng Tài Sản</h2>
        {error ? <p className="tiny-copy">{error}</p> : null}
        <div className="ranking-scroll">
          <table className="ranking-table">
            <thead>
              <tr><th>#</th><th>Câu lạc bộ</th><th>Tổng tài sản</th><th>Số thẻ</th><th>Album</th><th>Pack đã mở</th></tr>
            </thead>
            <tbody>
              {(rows || []).map((row, index) => (
                <tr key={row.id} className={row.id === userId ? "is-me" : ""}>
                  <td>{["🥇", "🥈", "🥉"][index] || index + 1}</td>
                  <td>{row.clubName}</td>
                  <td className="text-emerald">{formatCompactMoney(row.netWorth)}</td>
                  <td>{row.cards}</td>
                  <td>{row.album}/{players.length}</td>
                  <td>{row.openedCount}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
