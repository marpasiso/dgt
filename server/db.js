import fs from "node:fs";
import path from "node:path";
import mysql from "mysql2/promise";
import { hashPassword, uid } from "./crypto.js";

export function openDatabase(config) {
  return mysql.createPool({
    host: config.host,
    port: config.port ?? 3306,
    user: config.user,
    password: config.password,
    database: config.name,
    waitForConnections: true,
    connectionLimit: config.connectionLimit ?? 10,
    queueLimit: 0,
    charset: "utf8mb4",
    timezone: "Z",
    multipleStatements: true,
  });
}

export async function migrate(
  pool,
  migrationsDir = path.join(process.cwd(), "migrations"),
) {
  await pool.execute(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      version VARCHAR(255) PRIMARY KEY,
      applied_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);

  const [rows] = await pool.execute(
    "SELECT version FROM schema_migrations",
  );

  const applied = new Set(rows.map((row) => row.version));

  const files = fs
    .readdirSync(migrationsDir)
    .filter((file) => file.endsWith(".sql"))
    .sort();

  for (const file of files) {
    if (applied.has(file)) continue;

    const connection = await pool.getConnection();

    try {
      await connection.beginTransaction();

      const sql = fs.readFileSync(
        path.join(migrationsDir, file),
        "utf8",
      );

      await connection.query(sql);

      await connection.execute(
        "INSERT INTO schema_migrations (version) VALUES (?)",
        [file],
      );

      await connection.commit();
      console.log(`Migration aplicada: ${file}`);
    } catch (error) {
      await connection.rollback();
      throw new Error(
        `Falha na migration ${file}: ${error.message}`,
      );
    } finally {
      connection.release();
    }
  }
}

export async function provisionAdmin(db, config) {
  const email = config.adminEmail.trim().toLowerCase();

  const [existing] = await db.execute(
    "SELECT id FROM users WHERE email = ? LIMIT 1",
    [email],
  );

  if (existing.length > 0) {
    console.log(`Administrador já existe: ${email}`);
    return;
  }

  const tenantId = uid("tenant");
  const userId = uid("user");

  const password = await hashPassword(config.adminPassword);

  const passwordHash =
    typeof password === "string"
      ? password
      : password.hash;

  const passwordSalt =
    typeof password === "object" && password.salt
      ? password.salt
      : "";

  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    await connection.execute(
      "INSERT INTO tenants (id, name) VALUES (?, ?)",
      [tenantId, "Tenant inicial"],
    );

    await connection.execute(
      `INSERT INTO users
        (id, tenant_id, email, password_hash, password_salt, role)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        userId,
        tenantId,
        email,
        passwordHash,
        passwordSalt,
        "owner",
      ],
    );

    await connection.commit();

    console.log(`Administrador criado: ${email}`);
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export async function closeDatabase(pool) {
  await pool.end();
}