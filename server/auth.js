import {
  hashToken,
  newToken,
  verifyPassword,
} from "./crypto.js";

const COOKIE_NAME = "lgpd_session";
const DUMMY_SALT = "local-login-dummy-salt";
const DUMMY_HASH =
  "6814600f6d833a60ac70b13dba8e0f3e2c787821564449962dc22fe55df6ecb0e872cda65795526866790557bd971ca5d9c6161ce8ab841d0d6131d85b074d57";

export function cookieHeader(
  token,
  maxAgeSeconds,
  options = {},
) {
  const secure =
    shouldUseSecureCookie(
      options,
    );

  return [
    `${COOKIE_NAME}=${token}`,
    "HttpOnly",
    ...(secure ? ["Secure"] : []),
    "SameSite=Lax",
    "Path=/",
    `Max-Age=${maxAgeSeconds}`,
  ].join("; ");
}

export function clearCookieHeader(
  options = {},
) {
  const secure =
    shouldUseSecureCookie(
      options,
    );

  return [
    `${COOKIE_NAME}=`,
    "HttpOnly",
    ...(secure ? ["Secure"] : []),
    "SameSite=Lax",
    "Path=/",
    "Max-Age=0",
  ].join("; ");
}

export function parseCookies(
  header = "",
) {
  return Object.fromEntries(
    header
      .split(";")
      .map((part) => {
        const [
          key,
          ...value
        ] = part
          .trim()
          .split("=");

        return [
          key,
          value.join("="),
        ];
      })
      .filter(([key]) => key),
  );
}

export async function login(
  db,
  email,
  password,
  ttlHours,
) {
  const [rows] =
    await db.execute(
      `
        SELECT
          id,
          tenant_id,
          email,
          password_hash,
          password_salt,
          role
        FROM users
        WHERE email = ?
        LIMIT 1
      `,
      [email],
    );

  const user =
    rows[0] ?? null;

  const passwordOk =
    user
      ? await verifyPassword(
          password,
          user.password_hash,
          user.password_salt,
        )
      : await verifyPassword(
          password,
          DUMMY_HASH,
          DUMMY_SALT,
        );

  if (
    !user ||
    !passwordOk
  ) {
    return null;
  }

  const token =
    newToken();

  const tokenHash =
    hashToken(token);

  const sessionId =
    newToken();

  const numericTtl =
    Number(ttlHours);

  const safeTtlHours =
    Number.isFinite(
      numericTtl,
    )
      ? Math.max(
          1,
          numericTtl,
        )
      : 12;

  const maxAgeSeconds =
    safeTtlHours *
    60 *
    60;

  const expiresAt =
    new Date(
      Date.now() +
        maxAgeSeconds *
          1000,
    );

  await db.execute(
    `
      INSERT INTO sessions (
        id,
        user_id,
        token_hash,
        expires_at
      )
      VALUES (?, ?, ?, ?)
    `,
    [
      sessionId,
      user.id,
      tokenHash,
      formatMySqlDateTime(
        expiresAt,
      ),
    ],
  );

  return {
    token,
    maxAgeSeconds,
    user: publicUser(user),
  };
}

export async function currentSession(
  db,
  req,
) {
  const token =
    parseCookies(
      req.headers.cookie || "",
    )[COOKIE_NAME];

  if (!token) {
    return null;
  }

  const tokenHash =
    hashToken(token);

  const [rows] =
    await db.execute(
      `
        SELECT
          sessions.id AS session_id,
          sessions.expires_at,
          users.id,
          users.tenant_id,
          users.email,
          users.role
        FROM sessions
        INNER JOIN users
          ON users.id =
            sessions.user_id
        WHERE sessions.token_hash = ?
        LIMIT 1
      `,
      [tokenHash],
    );

  const row =
    rows[0] ?? null;

  if (!row) {
    return null;
  }

  const expiresAt =
    normalizeDate(
      row.expires_at,
    );

  if (
    !expiresAt ||
    expiresAt.getTime() <=
      Date.now()
  ) {
    await db.execute(
      `
        DELETE FROM sessions
        WHERE id = ?
      `,
      [row.session_id],
    );

    return null;
  }

  await db.execute(
    `
      UPDATE sessions
      SET last_seen_at =
        CURRENT_TIMESTAMP
      WHERE id = ?
    `,
    [row.session_id],
  );

  return {
    sessionId:
      row.session_id,

    user:
      publicUser(row),
  };
}

export async function logout(
  db,
  req,
) {
  const token =
    parseCookies(
      req.headers.cookie || "",
    )[COOKIE_NAME];

  if (!token) {
    return;
  }

  await db.execute(
    `
      DELETE FROM sessions
      WHERE token_hash = ?
    `,
    [
      hashToken(token),
    ],
  );
}

function publicUser(
  user,
) {
  return {
    id: user.id,
    tenantId:
      user.tenant_id,
    email: user.email,
    role: user.role,
  };
}

function shouldUseSecureCookie(
  options,
) {
  if (
    typeof options.secure ===
    "boolean"
  ) {
    return options.secure;
  }

  return true;
}

function formatMySqlDateTime(
  date,
) {
  return date
    .toISOString()
    .slice(0, 19)
    .replace("T", " ");
}

function normalizeDate(
  value,
) {
  if (
    value instanceof Date
  ) {
    return value;
  }

  if (
    typeof value !==
    "string"
  ) {
    return null;
  }

  const normalized =
    value.includes("T")
      ? value
      : value.replace(
          " ",
          "T",
        );

  const parsed =
    new Date(
      normalized.endsWith(
        "Z",
      )
        ? normalized
        : `${normalized}Z`,
    );

  return Number.isNaN(
    parsed.getTime(),
  )
    ? null
    : parsed;
}
