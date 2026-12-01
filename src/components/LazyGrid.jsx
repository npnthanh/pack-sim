import { useEffect, useRef, useState } from "react";

const STEP = 40;

// Chỉ dựng thẻ khi cuộn tới gần: kho vài nghìn thẻ vẫn mượt.
export default function LazyGrid({ items, renderItem, className = "card-grid card-grid--fullpage", resetKey }) {
  const [limit, setLimit] = useState(STEP);
  const sentinel = useRef(null);
  const hasMore = limit < items.length;

  useEffect(() => setLimit(STEP), [resetKey]);
  useEffect(() => {
    if (!hasMore) return undefined;
    const observer = new IntersectionObserver(
      ([entry]) => entry.isIntersecting && setLimit((n) => n + STEP),
      { rootMargin: "1200px" }
    );
    observer.observe(sentinel.current);
    return () => observer.disconnect();
  }, [hasMore, limit]);

  return (
    <>
      <div className={className}>{items.slice(0, limit).map(renderItem)}</div>
      {hasMore ? <div ref={sentinel} style={{ height: 1 }} /> : null}
    </>
  );
}
