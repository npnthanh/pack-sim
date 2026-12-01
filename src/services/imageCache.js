// Ảnh có URL bất biến nên chỉ tải một lần. Ảnh sắp dùng được tải + giải mã trước;
// phần còn lại của kho cầu thủ được nạp ngầm khi trình duyệt rảnh.
const ready = new Map();
const KEEP_DECODED = 80;

// Giữ tham chiếu các ảnh gần nhất để bản đã giải mã còn trong RAM.
export function warmImages(urls) {
  for (const url of urls) {
    if (!url) continue;
    const known = ready.get(url);
    if (known) {
      ready.delete(url);
      ready.set(url, known);
      continue;
    }
    const img = new Image();
    img.fetchPriority = "high";
    img.src = url;
    img.decode().catch(() => ready.delete(url));
    ready.set(url, img);
  }
  while (ready.size > KEEP_DECODED) ready.delete(ready.keys().next().value);
}

const cardUrl = (card) => card.image?.card;
export const warmCards = (cards) => warmImages(cards.map(cardUrl));

let started = false;
export function preloadLibrary(players) {
  if (started || navigator.connection?.saveData) return;
  started = true;
  const queue = [...players.map((p) => p.image?.thumb), ...players.map((p) => p.image?.card)].filter(Boolean);
  const worker = async () => {
    while (queue.length) {
      const res = await fetch(queue.shift(), { priority: "low" }).catch(() => null);
      await res?.blob().catch(() => null);
    }
  };
  const start = () => Array.from({ length: 4 }, worker);
  if (window.requestIdleCallback) window.requestIdleCallback(start, { timeout: 3000 });
  else setTimeout(start, 800);
}
