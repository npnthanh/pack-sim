import { useMemo, useState } from "react";
import LazyGrid from "../components/LazyGrid";
import { Avatar } from "../components/PlayerCard";
import { players } from "../engine/gameEngine";

const FILTERS = [["all", "Tất cả"], ["owned", "Đã sưu tầm"], ["missing", "Còn thiếu"], ["icon", "Huyền thoại"]];

export default function AlbumPage({ album }) {
  const [filter, setFilter] = useState("all");
  const shown = useMemo(() => players.filter((p) => {
    if (filter === "owned") return album.has(p.id);
    if (filter === "missing") return !album.has(p.id);
    return filter === "all" || p.isIcon;
  }), [album, filter]);
  const percent = Math.floor((album.size / players.length) * 100);

  return (
    <div className="page-view">
      <div className="panel">
        <div className="section-header">
          <div>
            <div className="eyebrow">ALBUM CẦU THỦ</div>
            <h2>Đã sưu tầm {album.size} / {players.length} cầu thủ ({percent}%)</h2>
          </div>
          <div className="button-row">
            {FILTERS.map(([id, label]) => (
              <button key={id} type="button" className={`tab-button ${filter === id ? "active" : ""}`} onClick={() => setFilter(id)}>
                {label}
              </button>
            ))}
          </div>
        </div>
        <div className="mission-progress">
          <div className="mission-progress__fill" style={{ width: `${percent}%` }} />
        </div>
      </div>
      <div className="panel">
        <LazyGrid
          className="album-grid"
          items={shown}
          resetKey={filter}
          renderItem={(p) => (
            <div key={p.id} className={`album-slot ${album.has(p.id) ? "" : "album-slot--missing"}`}>
              <Avatar card={p} className="revealed-chip__avatar" />
              <div className="revealed-chip__body">
                <div className="revealed-chip__slot">{p.position} · {p.baseOverall}</div>
                <div className="revealed-chip__name">{p.name}</div>
                <div className="revealed-chip__meta">{p.isIcon ? "Huyền thoại" : p.club}</div>
              </div>
            </div>
          )}
        />
      </div>
    </div>
  );
}
