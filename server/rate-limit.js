const DEFAULTS = {
  maxFailures: 5,
  windowMs: 15 * 60 * 1000,
  baseDelayMs: 1_000,
  maxDelayMs: 60_000,
  cleanupIntervalMs: 5 * 60 * 1000,
  maxEntries: 2_000,
};

export function createLoginRateLimiter(options = {}) {
  const cfg = { ...DEFAULTS, ...options };
  const attempts = new Map();
  let lastCleanup = 0;

  function keysFor({ ip, email }) {
    const normalizedEmail = typeof email === "string" && email.trim() ? email.trim().toLowerCase() : "unknown";
    const normalizedIp = ip || "unknown";
    return [`pair:${normalizedIp}|${normalizedEmail}`, `ip:${normalizedIp}`, `email:${normalizedEmail}`];
  }

  function now() {
    return options.now ? options.now() : Date.now();
  }

  function check(input) {
    cleanupIfNeeded();
    const current = now();
    let retryAfterMs = 0;
    for (const key of keysFor(input)) {
      const entry = attempts.get(key);
      if (!entry || entry.expiresAt <= current) continue;
      if (entry.blockedUntil > current) retryAfterMs = Math.max(retryAfterMs, entry.blockedUntil - current);
    }
    return retryAfterMs > 0 ? { allowed: false, retryAfterMs } : { allowed: true, retryAfterMs: 0 };
  }

  function recordFailure(input) {
    cleanupIfNeeded();
    const current = now();
    let maxFailures = 0;
    let maxDelay = 0;
    for (const key of keysFor(input)) {
      const existing = attempts.get(key);
      const failures = existing && existing.expiresAt > current ? existing.failures + 1 : 1;
      const blockedFailures = Math.max(0, failures - cfg.maxFailures + 1);
      const delay = blockedFailures > 0 ? Math.min(cfg.maxDelayMs, cfg.baseDelayMs * (2 ** (blockedFailures - 1))) : 0;
      attempts.set(key, {
        failures,
        blockedUntil: current + delay,
        expiresAt: current + cfg.windowMs,
      });
      maxFailures = Math.max(maxFailures, failures);
      maxDelay = Math.max(maxDelay, delay);
    }
    trim();
    return { failures: maxFailures, retryAfterMs: maxDelay };
  }

  function recordSuccess(input) {
    for (const key of keysFor(input)) attempts.delete(key);
  }

  function cleanup() {
    const current = now();
    for (const [key, entry] of attempts.entries()) {
      if (entry.expiresAt <= current) attempts.delete(key);
    }
    trim();
    lastCleanup = current;
  }

  function cleanupIfNeeded() {
    const current = now();
    if (current - lastCleanup >= cfg.cleanupIntervalMs) cleanup();
  }

  function trim() {
    if (attempts.size <= cfg.maxEntries) return;
    const entries = [...attempts.entries()].sort((a, b) => a[1].expiresAt - b[1].expiresAt);
    for (const [key] of entries.slice(0, attempts.size - cfg.maxEntries)) attempts.delete(key);
  }

  return {
    check,
    recordFailure,
    recordSuccess,
    cleanup,
    size: () => attempts.size,
  };
}
