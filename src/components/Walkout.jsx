import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { formatMoney, rarityConfig } from "../engine/gameEngine";
import { warmCards, warmImages } from "../services/imageCache";
import { playWalkoutBeatSfx, playWalkoutChargeSfx, playWalkoutRevealSfx, playWalkoutRumbleSfx } from "../services/soundEffects";
import { PlayerCard } from "./PlayerCard";

// Lớp phủ phải kín hẳn rồi game mới được cập nhật thẻ ở phía sau.
export const WALKOUT_COVER_MS = 500;

// [nhịp, thời lượng ms]. Nhịp cuối "reveal" đứng lại chờ người chơi.
const TIMELINE = [["dark", 1300], ["nation", 1400], ["position", 1400], ["club", 1500], ["charge", 1900]];
const MYTHIC_SLOWDOWN = 1.15;

const SPARKS = Array.from({ length: 70 }, (_, i) => {
  const angle = i * 2.39996; // góc vàng: rải đều mọi hướng
  const distance = 24 + ((i * 37) % 46);
  return {
    "--x": `${(Math.cos(angle) * distance).toFixed(1)}vmax`,
    "--y": `${(Math.sin(angle) * distance).toFixed(1)}vmax`,
    "--turn": `${(i * 97) % 720}deg`,
    "--delay": `${(i % 9) * 0.03}s`,
    "--tone": i % 4
  };
});

export default function Walkout({ cards, soundEnabled, onDone }) {
  const [index, setIndex] = useState(0);
  const [stage, setStage] = useState("dark");
  const soundRef = useRef(soundEnabled);
  soundRef.current = soundEnabled;
  const timersRef = useRef([]);
  const card = cards[index];
  const mythic = card.rarity === "Mythic";
  const revealed = stage === "reveal";

  const stopTimers = () => timersRef.current.forEach((id) => window.clearTimeout(id));

  useEffect(() => {
    warmCards([card]);
    warmImages([card.flag, card.crest]);
    const pace = mythic ? MYTHIC_SLOWDOWN : 1;
    let at = 0;
    timersRef.current = TIMELINE.map(([name, duration]) => {
      const id = window.setTimeout(() => enter(name, duration * pace), at);
      at += duration * pace;
      return id;
    });
    timersRef.current.push(window.setTimeout(() => enter("reveal"), at));
    return stopTimers;
  }, [index]);

  function enter(name, duration) {
    setStage(name);
    if (name === "dark") playWalkoutRumbleSfx(duration / 1000, soundRef.current);
    else if (name === "charge") playWalkoutChargeSfx(duration / 1000, soundRef.current);
    else if (name === "reveal") playWalkoutRevealSfx(card.rarity, soundRef.current);
    else playWalkoutBeatSfx(["nation", "position", "club"].indexOf(name), soundRef.current);
  }

  // Bỏ qua chỉ nhảy tới lúc lộ thẻ; phải bấm thêm lần nữa mới đóng.
  function advance() {
    if (!revealed) {
      stopTimers();
      enter("reveal");
    } else if (index + 1 < cards.length) {
      setStage("dark");
      setIndex(index + 1);
    } else {
      onDone();
    }
  }

  // Quốc tịch và CLB chỉ hiện hình (cờ, logo); thiếu hình thì mới dùng chữ.
  const teasers = {
    nation: { image: card.flag, text: card.nation, kind: "flag" },
    position: { text: card.position },
    club: { image: card.crest, text: card.club === "Icon" ? "Huyền Thoại" : card.club, kind: "crest" }
  };
  const teaser = teasers[stage];

  return createPortal(
    <div className={`walkout walkout--${card.rarity.toLowerCase()} walkout--${stage}`} role="dialog" aria-modal="true">
      <div className="walkout__stage" key={card.uid}>
        <div className="walkout__spot walkout__spot--left" />
        <div className="walkout__spot walkout__spot--right" />
        <div className="walkout__rays" />
        <div className="walkout__floor" />

        {stage === "dark" ? <div className="walkout__pulse" /> : null}

        {teaser ? (
          <div className="walkout__teaser" key={stage}>
            {teaser.image ? (
              <img className={`walkout__badge walkout__badge--${teaser.kind}`} src={teaser.image} alt={teaser.text} />
            ) : (
              <div className={`walkout__value ${teaser.text.length > 14 ? "walkout__value--long" : ""}`}>{teaser.text}</div>
            )}
            <div className="walkout__streak" />
          </div>
        ) : null}

        {stage === "charge" || revealed ? (
          <div className="walkout__card">
            <div className="walkout__flip">
              <div className="walkout__back">
                <span>FC</span>
              </div>
              {revealed ? (
                <div className="walkout__front">
                  <PlayerCard card={card} size="large" />
                </div>
              ) : null}
            </div>
          </div>
        ) : null}

        {stage === "charge" ? (
          <>
            <div className="walkout__ring" />
            <div className="walkout__ring walkout__ring--late" />
          </>
        ) : null}

        {revealed ? (
          <>
            <div className="walkout__flash" />
            <div className="walkout__shock" />
            <div className="walkout__sparks">
              {SPARKS.slice(0, mythic ? 70 : 46).map((style, i) => (
                <i key={i} data-tone={style["--tone"]} style={style} />
              ))}
            </div>
            <div className="walkout__result">
              <div className="walkout__rarity">{rarityConfig[card.rarity].label}</div>
              <div className="walkout__price">
                Định giá <strong>{formatMoney(card.value)}</strong>
              </div>
            </div>
          </>
        ) : null}
      </div>

      <button
        type="button"
        key={revealed ? "take" : "skip"}
        className={revealed ? "btn-primary btn-lg walkout__take" : "walkout__skip"}
        onClick={advance}
      >
        {!revealed ? "Bỏ qua" : index + 1 < cards.length ? `Tiếp theo (${index + 1}/${cards.length})` : "Thu Nhận Cầu Thủ"}
      </button>
    </div>,
    document.body
  );
}
