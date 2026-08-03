import test from "node:test";
import assert from "node:assert/strict";
import { createLoginRateLimiter } from "../server/rate-limit.js";
import { validateRuntimeConfig } from "../server/config.js";

test("rate limiter aplica backoff progressivo e expira", () => {
  let current = 0;
  const limiter = createLoginRateLimiter({
    maxFailures: 2,
    windowMs: 1_000,
    baseDelayMs: 100,
    maxDelayMs: 1_000,
    cleanupIntervalMs: 1,
    now: () => current,
  });
  const key = { ip: "127.0.0.1", email: "user@example.invalid" };

  assert.equal(limiter.check(key).allowed, true);
  assert.equal(limiter.recordFailure(key).retryAfterMs, 0);
  assert.equal(limiter.recordFailure(key).retryAfterMs, 100);
  assert.equal(limiter.check(key).allowed, false);
  current += 101;
  assert.equal(limiter.check(key).allowed, true);
  assert.equal(limiter.recordFailure(key).retryAfterMs, 200);
  current += 1_000;
  limiter.cleanup();
  assert.equal(limiter.check(key).allowed, true);
  assert.equal(limiter.size(), 0);
});

test("rate limiter considera IP, usuario e par IP/usuario", () => {
  let current = 0;
  const limiter = createLoginRateLimiter({
    maxFailures: 1,
    windowMs: 10_000,
    baseDelayMs: 500,
    now: () => current,
  });
  const keyA = { ip: "127.0.0.1", email: "a@example.invalid" };
  const keyB = { ip: "127.0.0.1", email: "b@example.invalid" };
  const keyC = { ip: "127.0.0.2", email: "a@example.invalid" };
  const keyD = { ip: "127.0.0.2", email: "b@example.invalid" };

  limiter.recordFailure(keyA);
  assert.equal(limiter.check(keyA).allowed, false);
  assert.equal(limiter.check(keyB).allowed, false);
  assert.equal(limiter.check(keyC).allowed, false);
  assert.equal(limiter.check(keyD).allowed, true);
  limiter.recordSuccess(keyA);
  assert.equal(limiter.check(keyA).allowed, true);
  assert.equal(limiter.check(keyB).allowed, true);
  assert.equal(limiter.check(keyC).allowed, true);
});

test("rate limiter limita crescimento", () => {
  const limiter = createLoginRateLimiter({
    maxFailures: 1,
    maxEntries: 3,
    cleanupIntervalMs: 10_000,
  });
  for (let i = 0; i < 10; i += 1) limiter.recordFailure({ ip: `10.0.0.${i}`, email: "u@example.invalid" });
  assert.equal(limiter.size(), 3);
});

test("configuracao rejeita rate limit invalido", () => {
  const errors = validateRuntimeConfig({
    sessionSecret: "segredo-local-de-teste-com-mais-de-32-caracteres",
    adminPassword: "senha-local-teste",
    adminEmail: "admin@example.invalid",
    loginRateLimitMaxFailures: 0,
    loginRateLimitWindowMs: 1,
    loginRateLimitBaseDelayMs: 200,
    loginRateLimitMaxDelayMs: 100,
    loginRateLimitMaxEntries: 1,
  });
  assert.ok(errors.some((error) => error.startsWith("LOGIN_RATE_LIMIT_MAX_FAILURES deve ser")));
  assert.ok(errors.includes("LOGIN_RATE_LIMIT_MAX_DELAY_MS deve ser maior ou igual a LOGIN_RATE_LIMIT_BASE_DELAY_MS."));
});
