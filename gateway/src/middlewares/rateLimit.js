const buckets = new Map();

export function rateLimit({ windowMs = 60_000, max = 60 } = {}) {
  return function rateLimitMiddleware(req, res, next) {
    const key = req.user?.id || req.ip;
    const now = Date.now();

    const bucket = buckets.get(key);

    if (!bucket || now > bucket.resetAt) {
      buckets.set(key, { count: 1, resetAt: now + windowMs });
      return next();
    }

    bucket.count += 1;

    if (bucket.count > max) {
      const retryAfter = Math.ceil((bucket.resetAt - now) / 1000);

      res.set("Retry-After", String(retryAfter));

      return res.status(429).json({
        error: "rate_limited",
        message: `Trop de requêtes. Réessayez dans ${retryAfter} seconde(s).`,
      });
    }

    return next();
  };
}
