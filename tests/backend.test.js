import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import path from "node:path";
import os from "node:os";
import { createApp } from "../server/server.js";
import { openDatabase, migrate, provisionAdmin } from "../server/db.js";
import { replaceState } from "../server/repository.js";
import { hashPassword, uid } from "../server/crypto.js";

function testConfig(dir, suffix = "", overrides = {}) {
  return {
    port: 0,
    databasePath: path.join(dir, `test${suffix}.sqlite`),
    sessionSecret: "segredo-local-de-teste-com-mais-de-32-caracteres",
    adminEmail: `admin${suffix}@example.invalid`,
    adminPassword: "senha-local-teste",
    sessionTtlHours: 12,
    allowedOrigin: "http://127.0.0.1:5173",
    loginRateLimitMaxFailures: 5,
    loginRateLimitWindowMs: 15 * 60 * 1000,
    loginRateLimitBaseDelayMs: 1000,
    loginRateLimitMaxDelayMs: 60_000,
    loginRateLimitMaxEntries: 2_000,
    trustProxy: false,
    ...overrides,
  };
}

async function withServer(fn, overrides = {}) {
  const dir = mkdtempSync(path.join(os.tmpdir(), "lgpd-test-"));
  const cfg = testConfig(dir, "", overrides);
  const db = openDatabase(cfg.databasePath);
  migrate(db);
  provisionAdmin(db, cfg);
  const app = createApp({ db, cfg });
  await new Promise((resolve) => app.listen(0, "127.0.0.1", resolve));
  const base = `http://127.0.0.1:${app.address().port}`;
  try {
    await fn(base, cfg, db);
  } finally {
    await new Promise((resolve) => app.close(resolve));
  }
}

async function login(base) {
  const res = await fetch(`${base}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-LGPD-CSRF": "1" },
    body: JSON.stringify({ email: "admin@example.invalid", password: "senha-local-teste" }),
  });
  assert.equal(res.status, 200);
  return res.headers.get("set-cookie").split(";")[0];
}

test("migrations criam banco e usuário inicial", () => {
  const dir = mkdtempSync(path.join(os.tmpdir(), "lgpd-db-"));
  const cfg = testConfig(dir);
  const db = openDatabase(cfg.databasePath);
  migrate(db);
  const userId = provisionAdmin(db, cfg);
  assert.ok(userId);
  assert.equal(db.prepare("SELECT COUNT(*) AS count FROM users").get().count, 1);
});

test("login correto, incorreto, me e logout", async () => {
  await withServer(async (base) => {
    let res = await fetch(`${base}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-LGPD-CSRF": "1" },
      body: JSON.stringify({ email: "admin@example.invalid", password: "errada" }),
    });
    assert.equal(res.status, 401);

    const cookie = await login(base);
    res = await fetch(`${base}/api/auth/me`, { headers: { Cookie: cookie } });
    assert.equal(res.status, 200);

    res = await fetch(`${base}/api/auth/logout`, { method: "POST", headers: { Cookie: cookie, "X-LGPD-CSRF": "1" } });
    assert.equal(res.status, 200);
    res = await fetch(`${base}/api/auth/me`, { headers: { Cookie: cookie } });
    assert.equal(res.status, 401);
  });
});

test("login aplica limite, recuperação por sucesso e isolamento", async () => {
  await withServer(async (base) => {
    const badBody = JSON.stringify({ email: "alvo@example.invalid", password: "errada" });
    let res = await fetch(`${base}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-LGPD-CSRF": "1", "X-Forwarded-For": "10.0.0.1" },
      body: JSON.stringify({ email: "admin@example.invalid", password: "errada" }),
    });
    assert.equal(res.status, 401);
    res = await fetch(`${base}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-LGPD-CSRF": "1", "X-Forwarded-For": "10.0.0.1" },
      body: badBody,
    });
    assert.equal(res.status, 401);
    assert.ok(Number(res.headers.get("retry-after")) >= 1);
    res = await fetch(`${base}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-LGPD-CSRF": "1", "X-Forwarded-For": "10.0.0.1" },
      body: JSON.stringify({ email: "admin@example.invalid", password: "senha-local-teste" }),
    });
    assert.equal(res.status, 429);

    res = await fetch(`${base}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-LGPD-CSRF": "1", "X-Forwarded-For": "10.0.0.2" },
      body: JSON.stringify({ email: "admin@example.invalid", password: "senha-local-teste" }),
    });
    assert.equal(res.status, 200);

    await new Promise((resolve) => setTimeout(resolve, 130));
    res = await fetch(`${base}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-LGPD-CSRF": "1", "X-Forwarded-For": "10.0.0.1" },
      body: JSON.stringify({ email: "admin@example.invalid", password: "senha-local-teste" }),
    });
    assert.equal(res.status, 200);

    res = await fetch(`${base}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-LGPD-CSRF": "1", "X-Forwarded-For": "10.0.0.1" },
      body: badBody,
    });
    assert.equal(res.status, 401);
  }, {
    loginRateLimitMaxFailures: 2,
    loginRateLimitBaseDelayMs: 100,
    loginRateLimitWindowMs: 400,
    loginRateLimitMaxDelayMs: 500,
    trustProxy: true,
  });
});

test("login ignora X-Forwarded-For quando TRUST_PROXY esta desativado", async () => {
  await withServer(async (base) => {
    let res = await fetch(`${base}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-LGPD-CSRF": "1", "X-Forwarded-For": "10.10.10.1" },
      body: JSON.stringify({ email: "alvo@example.invalid", password: "errada" }),
    });
    assert.equal(res.status, 401);
    res = await fetch(`${base}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-LGPD-CSRF": "1", "X-Forwarded-For": "10.10.10.2" },
      body: JSON.stringify({ email: "admin@example.invalid", password: "senha-local-teste" }),
    });
    assert.equal(res.status, 429);
  }, {
    loginRateLimitMaxFailures: 1,
    loginRateLimitBaseDelayMs: 500,
    loginRateLimitWindowMs: 5_000,
    loginRateLimitMaxDelayMs: 500,
    trustProxy: false,
  });
});

test("login não revela se usuário existe ao registrar falhas", async () => {
  await withServer(async (base) => {
    const headers = { "Content-Type": "application/json", "X-LGPD-CSRF": "1", "X-Forwarded-For": "10.0.0.3" };
    let res = await fetch(`${base}/api/auth/login`, {
      method: "POST",
      headers,
      body: JSON.stringify({ email: "naoexiste@example.invalid", password: "qualquer" }),
    });
    const unknown = await res.json();
    assert.equal(res.status, 401);
    res = await fetch(`${base}/api/auth/login`, {
      method: "POST",
      headers,
      body: JSON.stringify({ email: "admin@example.invalid", password: "errada" }),
    });
    const known = await res.json();
    assert.equal(res.status, 401);
    assert.equal(unknown.error, known.error);
    assert.equal(unknown.message, known.message);
  });
});

test("rotas protegidas exigem autenticação", async () => {
  await withServer(async (base) => {
    const res = await fetch(`${base}/api/state`);
    assert.equal(res.status, 401);
  });
});

test("sessao expirada e removida e perde acesso", async () => {
  await withServer(async (base, cfg, db) => {
    const cookie = await login(base);
    db.prepare("UPDATE sessions SET expires_at = ?").run(new Date(Date.now() - 1_000).toISOString());
    const res = await fetch(`${base}/api/auth/me`, { headers: { Cookie: cookie } });
    assert.equal(res.status, 401);
    assert.equal(db.prepare("SELECT COUNT(*) AS count FROM sessions").get().count, 0);
  });
});

test("mutação exige CSRF e origem permitida", async () => {
  await withServer(async (base) => {
    const cookie = await login(base);
    let res = await fetch(`${base}/api/companies`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: cookie },
      body: JSON.stringify({ id: "c_csrf", razaoSocial: "Empresa", cnpj: "", endereco: "", tipo: "Controlador" }),
    });
    assert.equal(res.status, 403);

    res = await fetch(`${base}/api/companies`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: cookie, "X-LGPD-CSRF": "1", Origin: "http://localhost:9999" },
      body: JSON.stringify({ id: "c_origin", razaoSocial: "Empresa", cnpj: "", endereco: "", tipo: "Controlador" }),
    });
    assert.equal(res.status, 403);
  });
});

test("CRUD de companies persiste e respeita sessão", async () => {
  await withServer(async (base) => {
    const cookie = await login(base);
    let res = await fetch(`${base}/api/companies`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: cookie, "X-LGPD-CSRF": "1" },
      body: JSON.stringify({ id: "c_test", razaoSocial: "Empresa Teste", cnpj: "", endereco: "", tipo: "Controlador" }),
    });
    assert.equal(res.status, 201);
    assert.equal((await res.json()).company.id, "c_test");

    res = await fetch(`${base}/api/companies/c_test`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Cookie: cookie, "X-LGPD-CSRF": "1" },
      body: JSON.stringify({ razaoSocial: "Empresa Editada", cnpj: "", endereco: "", tipo: "Operador" }),
    });
    assert.equal(res.status, 200);
    assert.equal((await res.json()).company.tipo, "Operador");

    res = await fetch(`${base}/api/companies/c_test`, { method: "DELETE", headers: { Cookie: cookie, "X-LGPD-CSRF": "1" } });
    assert.equal(res.status, 204);
  });
});

test("delete de company com filhos retorna conflito", async () => {
  await withServer(async (base) => {
    const cookie = await login(base);
    const headers = { "Content-Type": "application/json", Cookie: cookie, "X-LGPD-CSRF": "1" };
    let res = await fetch(`${base}/api/companies`, {
      method: "POST",
      headers,
      body: JSON.stringify({ id: "c_com_filho", razaoSocial: "Empresa com Filho", cnpj: "", endereco: "", tipo: "Controlador" }),
    });
    assert.equal(res.status, 201);
    res = await fetch(`${base}/api/companies/c_com_filho/agentes`, {
      method: "POST",
      headers,
      body: JSON.stringify({ id: "ag_filho", nome: "Agente", cnpj: "", contato: "" }),
    });
    assert.equal(res.status, 201);
    res = await fetch(`${base}/api/companies/c_com_filho`, { method: "DELETE", headers });
    assert.equal(res.status, 409);
  });
});

test("isolamento impede alteração entre tenants", async () => {
  await withServer(async (base, cfg, db) => {
    const cookieA = await login(base);
    let res = await fetch(`${base}/api/companies`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: cookieA, "X-LGPD-CSRF": "1" },
      body: JSON.stringify({ id: "c_isolada", razaoSocial: "Empresa Tenant A", cnpj: "", endereco: "", tipo: "Controlador" }),
    });
    assert.equal(res.status, 201);

    const tenantB = uid("tenant");
    db.prepare("INSERT INTO tenants (id, name) VALUES (?, ?)").run(tenantB, "Tenant B");
    const { hash, salt } = hashPassword("senha-local-teste");
    db.prepare("INSERT INTO users (id, tenant_id, email, password_hash, password_salt, role) VALUES (?, ?, ?, ?, ?, ?)").run(
      uid("user"), tenantB, "userb@example.invalid", hash, salt, "owner",
    );
    res = await fetch(`${base}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-LGPD-CSRF": "1" },
      body: JSON.stringify({ email: "userb@example.invalid", password: "senha-local-teste" }),
    });
    const cookieB = res.headers.get("set-cookie").split(";")[0];
    res = await fetch(`${base}/api/companies/c_isolada`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Cookie: cookieB, "X-LGPD-CSRF": "1" },
      body: JSON.stringify({ razaoSocial: "Tentativa", cnpj: "", endereco: "", tipo: "Operador" }),
    });
    assert.equal(res.status, 404);
  });
});

test("state import/export preserva referências válidas", async () => {
  await withServer(async (base) => {
    const cookie = await login(base);
    const state = {
      catalogoDados: [{ id: "d1", descricao: "Nome", tipo: "1 - Geral (art. 7º)" }],
      companies: [{
        id: "c1", razaoSocial: "Empresa", cnpj: "", endereco: "", tipo: "Controlador",
        encarregados: [{ id: "enc1", nome: "", telefone: "", email: "", cpf: "" }],
        agentes: [{ id: "ag1", nome: "", cnpj: "", contato: "" }],
        processos: [{
          id: "p1", codigo: 1, nome: "Processo", dataCriacao: "", dataRevisao: "",
          tipoAgentePrincipal: "Controlador", encarregadosIds: ["enc1"], outrosAgentes: [{ agenteId: "ag1", tipo: "Operador" }],
          observacoesAgentes: "", fluxoDescricao: "", dadosTratados: ["d1"], origemColeta: "1 - Titular", origemDescricao: "",
          armazenamento: "", finalidade: "", baseLegalCode: "", periodoRetencao: "", posTermino: "Eliminação",
          compartilhamentos: [{ id: "sh1", agenteId: "ag1", sensivel: "Não", baseLegalCode: "", baseLegalSensivelCode: "" }],
        }],
      }],
    };
    let res = await fetch(`${base}/api/import`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: cookie, "X-LGPD-CSRF": "1" },
      body: JSON.stringify(state),
    });
    assert.equal(res.status, 200);
    res = await fetch(`${base}/api/export`, { headers: { Cookie: cookie } });
    const exported = await res.json();
    assert.equal(exported.companies[0].processos[0].dadosTratados[0], "d1");
  });
});

test("CRUD granular de catálogo, encarregados, agentes e processos", async () => {
  await withServer(async (base) => {
    const cookie = await login(base);
    const headers = { "Content-Type": "application/json", Cookie: cookie, "X-LGPD-CSRF": "1" };

    let res = await fetch(`${base}/api/catalogo-dados`, {
      method: "POST",
      headers,
      body: JSON.stringify({ id: "d_crud", descricao: "Nome", tipo: "1 - Geral (art. 7º)" }),
    });
    assert.equal(res.status, 201);

    res = await fetch(`${base}/api/companies`, {
      method: "POST",
      headers,
      body: JSON.stringify({ id: "c_crud", razaoSocial: "Empresa CRUD", cnpj: "", endereco: "", tipo: "Controlador" }),
    });
    assert.equal(res.status, 201);

    res = await fetch(`${base}/api/companies/c_crud/encarregados`, {
      method: "POST",
      headers,
      body: JSON.stringify({ id: "enc_crud", nome: "DPO", telefone: "", email: "", cpf: "" }),
    });
    assert.equal(res.status, 201);

    res = await fetch(`${base}/api/companies/c_crud/agentes`, {
      method: "POST",
      headers,
      body: JSON.stringify({ id: "ag_crud", nome: "Agente", cnpj: "", contato: "" }),
    });
    assert.equal(res.status, 201);

    const processo = {
      id: "p_crud", codigo: 1, nome: "Processo CRUD", dataCriacao: "", dataRevisao: "",
      tipoAgentePrincipal: "Controlador", encarregadosIds: ["enc_crud"], outrosAgentes: [{ agenteId: "ag_crud", tipo: "Operador" }],
      observacoesAgentes: "", fluxoDescricao: "", dadosTratados: ["d_crud"], origemColeta: "1 - Titular", origemDescricao: "",
      armazenamento: "", finalidade: "", baseLegalCode: "", periodoRetencao: "", posTermino: "Eliminação",
      compartilhamentos: [{ id: "sh_crud", agenteId: "ag_crud", sensivel: "Não", baseLegalCode: "", baseLegalSensivelCode: "" }],
    };
    res = await fetch(`${base}/api/companies/c_crud/processos`, {
      method: "POST",
      headers,
      body: JSON.stringify(processo),
    });
    assert.equal(res.status, 201);

    res = await fetch(`${base}/api/catalogo-dados/d_crud`, { method: "DELETE", headers });
    assert.equal(res.status, 409);
    res = await fetch(`${base}/api/companies/c_crud/agentes/ag_crud`, { method: "DELETE", headers });
    assert.equal(res.status, 409);

    res = await fetch(`${base}/api/companies/c_crud/processos/p_crud`, { method: "DELETE", headers });
    assert.equal(res.status, 204);
    res = await fetch(`${base}/api/catalogo-dados/d_crud`, { method: "DELETE", headers });
    assert.equal(res.status, 204);
    res = await fetch(`${base}/api/companies/c_crud/encarregados/enc_crud`, { method: "DELETE", headers });
    assert.equal(res.status, 204);
    res = await fetch(`${base}/api/companies/c_crud/agentes/ag_crud`, { method: "DELETE", headers });
    assert.equal(res.status, 204);
  });
});

test("processo não pode vincular agente ou encarregado de outra empresa", async () => {
  await withServer(async (base) => {
    const cookie = await login(base);
    const headers = { "Content-Type": "application/json", Cookie: cookie, "X-LGPD-CSRF": "1" };
    await fetch(`${base}/api/catalogo-dados`, { method: "POST", headers, body: JSON.stringify({ id: "d_cross", descricao: "Nome", tipo: "1 - Geral (art. 7º)" }) });
    await fetch(`${base}/api/companies`, { method: "POST", headers, body: JSON.stringify({ id: "c_a", razaoSocial: "Empresa A", cnpj: "", endereco: "", tipo: "Controlador" }) });
    await fetch(`${base}/api/companies`, { method: "POST", headers, body: JSON.stringify({ id: "c_b", razaoSocial: "Empresa B", cnpj: "", endereco: "", tipo: "Controlador" }) });
    await fetch(`${base}/api/companies/c_a/encarregados`, { method: "POST", headers, body: JSON.stringify({ id: "enc_a", nome: "DPO A", telefone: "", email: "", cpf: "" }) });
    await fetch(`${base}/api/companies/c_b/agentes`, { method: "POST", headers, body: JSON.stringify({ id: "ag_b", nome: "Agente B", cnpj: "", contato: "" }) });

    const res = await fetch(`${base}/api/companies/c_a/processos`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        id: "p_cross", codigo: 1, nome: "Processo", dataCriacao: "", dataRevisao: "",
        tipoAgentePrincipal: "Controlador", encarregadosIds: ["enc_a"], outrosAgentes: [{ agenteId: "ag_b", tipo: "Operador" }],
        observacoesAgentes: "", fluxoDescricao: "", dadosTratados: ["d_cross"], origemColeta: "1 - Titular", origemDescricao: "",
        armazenamento: "", finalidade: "", baseLegalCode: "", periodoRetencao: "", posTermino: "Eliminação",
        compartilhamentos: [],
      }),
    });
    assert.equal(res.status, 400);
  });
});
