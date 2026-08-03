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
  console.error("Configuração inválida:");

  for (const error of errors) {
    console.error(`- ${error}`);
  }

  process.exit(1);
}

const db = openDatabase(config.database);

try {
  await migrate(db);
  await provisionAdmin(db, config);

  console.log(
    `Banco MySQL migrado com sucesso: ${config.database.name}`,
  );
} catch (error) {
  console.error("Falha ao migrar o banco:");

  console.error(
    error instanceof Error ? error.message : error,
  );

  process.exitCode = 1;
} finally {
  await closeDatabase(db);
}
