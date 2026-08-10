import {
  loadConfig,
  validateRuntimeConfig,
} from "./config.js";

import {
  openDatabase,
  migrate,
  provisionAdmin,
  closeDatabase,
} from "./db.js";

const config = loadConfig();
const errors = validateRuntimeConfig(config);

if (errors.length > 0) {
  console.error("Configuracao invalida:");

  for (const error of errors) {
    console.error(`- ${error}`);
  }

  process.exit(1);
}

const adminEmail = config.adminEmail.trim().toLowerCase();
const confirmation = readConfirmation();

if (confirmation !== adminEmail) {
  console.error("Reset cancelado.");
  console.error(
    `Para confirmar, execute: npm run db:reset -- --confirm-reset=${adminEmail}`,
  );
  process.exit(1);
}

const db = openDatabase(config.database);

try {
  await migrate(db);
  await provisionAdmin(db, config);

  const admin = await findAdminUser(db, adminEmail);

  if (!admin) {
    throw new Error(
      `Administrador nao encontrado apos provisionamento: ${adminEmail}`,
    );
  }

  const summary = await resetOperationalData(db, admin);

  console.log("Reset seguro concluido.");
  console.log(`Administrador preservado: ${admin.email}`);
  console.log(`Tenant preservado: ${admin.tenant_id}`);
  console.log(
    "Tabelas preservadas: schema_migrations, users(admin), catalog_data e tenants necessarios.",
  );
  console.log("Linhas removidas:");

  for (const [table, count] of Object.entries(summary)) {
    console.log(`- ${table}: ${count}`);
  }
} catch (error) {
  console.error("Falha ao resetar o banco:");
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
} finally {
  await closeDatabase(db);
}

function readConfirmation() {
  const prefix = "--confirm-reset=";
  const argument = process.argv.find((item) =>
    item.startsWith(prefix),
  );

  if (!argument) {
    return "";
  }

  return argument.slice(prefix.length).trim().toLowerCase();
}

async function findAdminUser(db, email) {
  const [rows] = await db.execute(
    `
      SELECT
        id,
        tenant_id,
        email
      FROM users
      WHERE email = ?
      LIMIT 1
    `,
    [email],
  );

  return rows[0] || null;
}

async function resetOperationalData(db, admin) {
  const tables = [
    "sessions",
    "compartilhamentos",
    "processo_outros_agentes",
    "processo_dados",
    "processo_encarregados",
    "processos",
    "agentes",
    "encarregados",
    "companies",
    "custom_legal_bases",
    "agent_types",
  ];

  const connection = await db.getConnection();
  const summary = {};

  try {
    await connection.beginTransaction();

    for (const table of tables) {
      const [result] = await connection.execute(
        `DELETE FROM ${table}`,
      );

      summary[table] = result.affectedRows ?? 0;
    }

    const [usersResult] = await connection.execute(
      "DELETE FROM users WHERE id <> ?",
      [admin.id],
    );

    summary.users = usersResult.affectedRows ?? 0;

    const [tenantsResult] = await connection.execute(
      `
        DELETE FROM tenants
        WHERE id <> ?
          AND NOT EXISTS (
            SELECT 1
            FROM catalog_data
            WHERE catalog_data.tenant_id = tenants.id
          )
      `,
      [admin.tenant_id],
    );

    summary.tenants = tenantsResult.affectedRows ?? 0;

    await connection.commit();

    return summary;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}
