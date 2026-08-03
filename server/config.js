import path from "node:path";
import fs from "node:fs";

export function loadConfig(env = process.env) {
  const fileEnv = readDotEnv(path.join(process.cwd(), ".env"));
  const merged = { ...fileEnv, ...env };

  const port = Number(merged.PORT || 3001);
  const databasePort = Number(merged.DB_PORT || 3306);

  return {
    port: Number.isFinite(port) ? port : 3001,

    database: {
      host: merged.DB_HOST || "localhost",
      port: Number.isFinite(databasePort) ? databasePort : 3306,
      name: merged.DB_NAME || "",
      user: merged.DB_USER || "",
      password: merged.DB_PASSWORD || "",
      connectionLimit: Number(merged.DB_CONNECTION_LIMIT || 10),
    },

    sessionSecret: merged.SESSION_SECRET || "",
    adminEmail: merged.ADMIN_EMAIL || "admin@example.invalid",
    adminPassword: merged.ADMIN_PASSWORD || "",
    sessionTtlHours: Number(merged.SESSION_TTL_HOURS || 12),

    allowedOrigin:
      merged.ALLOWED_ORIGIN || "http://127.0.0.1:5173",

    loginRateLimitMaxFailures: Number(
      merged.LOGIN_RATE_LIMIT_MAX_FAILURES || 5,
    ),
    loginRateLimitWindowMs: Number(
      merged.LOGIN_RATE_LIMIT_WINDOW_MS || 15 * 60 * 1000,
    ),
    loginRateLimitBaseDelayMs: Number(
      merged.LOGIN_RATE_LIMIT_BASE_DELAY_MS || 1000,
    ),
    loginRateLimitMaxDelayMs: Number(
      merged.LOGIN_RATE_LIMIT_MAX_DELAY_MS || 60_000,
    ),
    loginRateLimitMaxEntries: Number(
      merged.LOGIN_RATE_LIMIT_MAX_ENTRIES || 2_000,
    ),

    trustProxy: merged.TRUST_PROXY === "true",
  };
}

export function validateRuntimeConfig(config) {
  const errors = [];

  if (!config.database.host) {
    errors.push("DB_HOST é obrigatório.");
  }

  if (
    !Number.isFinite(config.database.port) ||
    config.database.port <= 0
  ) {
    errors.push("DB_PORT deve ser um número positivo.");
  }

  if (!config.database.name) {
    errors.push("DB_NAME é obrigatório.");
  }

  if (!config.database.user) {
    errors.push("DB_USER é obrigatório.");
  }

  if (
    !Number.isFinite(config.database.connectionLimit) ||
    config.database.connectionLimit <= 0
  ) {
    errors.push("DB_CONNECTION_LIMIT deve ser um número positivo.");
  }

  if (!config.sessionSecret || config.sessionSecret.length < 24) {
    errors.push(
      "SESSION_SECRET deve ter pelo menos 24 caracteres.",
    );
  }

  if (!config.adminPassword || config.adminPassword.length < 8) {
    errors.push(
      "ADMIN_PASSWORD deve ter pelo menos 8 caracteres para criar o usuário local inicial.",
    );
  }

  if (!config.adminEmail.includes("@")) {
    errors.push("ADMIN_EMAIL deve ser um e-mail válido.");
  }

  const positive = [
    [
      "SESSION_TTL_HOURS",
      config.sessionTtlHours,
    ],
    [
      "LOGIN_RATE_LIMIT_MAX_FAILURES",
      config.loginRateLimitMaxFailures,
    ],
    [
      "LOGIN_RATE_LIMIT_WINDOW_MS",
      config.loginRateLimitWindowMs,
    ],
    [
      "LOGIN_RATE_LIMIT_BASE_DELAY_MS",
      config.loginRateLimitBaseDelayMs,
    ],
    [
      "LOGIN_RATE_LIMIT_MAX_DELAY_MS",
      config.loginRateLimitMaxDelayMs,
    ],
    [
      "LOGIN_RATE_LIMIT_MAX_ENTRIES",
      config.loginRateLimitMaxEntries,
    ],
  ];

  for (const [name, value] of positive) {
    if (!Number.isFinite(value) || value <= 0) {
      errors.push(`${name} deve ser um número positivo.`);
    }
  }

  if (
    config.loginRateLimitMaxDelayMs <
    config.loginRateLimitBaseDelayMs
  ) {
    errors.push(
      "LOGIN_RATE_LIMIT_MAX_DELAY_MS deve ser maior ou igual a LOGIN_RATE_LIMIT_BASE_DELAY_MS.",
    );
  }

  return errors;
}

function readDotEnv(filePath) {
  if (!fs.existsSync(filePath)) {
    return {};
  }

  const values = {};
  const lines = fs
    .readFileSync(filePath, "utf8")
    .split(/\r?\n/);

  for (const line of lines) {
    const trimmed = line.trim();

    if (!trimmed || trimmed.startsWith("#")) {
      continue;
    }

    const index = trimmed.indexOf("=");

    if (index === -1) {
      continue;
    }

    const key = trimmed.slice(0, index).trim();
    const value = trimmed
      .slice(index + 1)
      .trim()
      .replace(/^["']|["']$/g, "");

    values[key] = value;
  }

  return values;
}