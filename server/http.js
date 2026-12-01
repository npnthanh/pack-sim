export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export function readCookie(req, name) {
  for (const part of (req.headers.cookie || "").split(";")) {
    const [key, value] = part.trim().split("=");
    if (key === name) return value;
  }
  return "";
}

// Giới hạn số lần thử theo IP, chống dò mật khẩu.
export function rateLimit({ max, windowMs }) {
  const hits = new Map();
  return (req, res, next) => {
    const now = Date.now();
    if (hits.size > 5000) for (const [ip, h] of hits) if (h.until < now) hits.delete(ip);
    let hit = hits.get(req.ip);
    if (!hit || hit.until < now) hits.set(req.ip, (hit = { count: 0, until: now + windowMs }));
    hit.count += 1;
    if (hit.count > max) throw new HttpError(429, "Bạn thử quá nhiều lần, hãy chờ vài phút.");
    next();
  };
}
