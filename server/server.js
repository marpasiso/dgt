import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  currentSession,
  login,
  logout,
  cookieHeader,
  clearCookieHeader,
} from "./auth.js";

import {
  loadConfig,
  validateRuntimeConfig,
} from "./config.js";

import {
  openDatabase,
  migrate,
  provisionAdmin,
} from "./db.js";

import {
  createLoginRateLimiter,
} from "./rate-limit.js";

import {
  companyContext,
  companyHasChildren,
  createAgente,
  createCatalogItem,
  createCompany,
  createEncarregado,
  deleteAgente,
  deleteCatalogItem,
  deleteCompany,
  deleteEncarregado,
  deleteProcesso,
  listAgentes,
  listCatalog,
  listEncarregados,
  listProcessos,
  readState,
  replaceState,
  updateAgente,
  updateCatalogItem,
  updateCompany,
  updateEncarregado,
  upsertProcesso,
} from "./repository.js";

import {
  validateAgenteInput,
  validateCatalogInput,
  validateCompanyInput,
  validateEncarregadoInput,
  validateImportedData,
  validateProcessoInput,
} from "./validation.js";

const __dirname = path.dirname(
  fileURLToPath(import.meta.url),
);

const rootDir = path.resolve(
  __dirname,
  "..",
);

const config = loadConfig();

export function createApp({
  db,
  cfg = config,
  loginLimiter,
} = {}) {
  const database =
    db || openDatabase(cfg.database);

  const limiter =
    loginLimiter ||
    createLoginRateLimiter({
      maxFailures:
        cfg.loginRateLimitMaxFailures,

      windowMs:
        cfg.loginRateLimitWindowMs,

      baseDelayMs:
        cfg.loginRateLimitBaseDelayMs,

      maxDelayMs:
        cfg.loginRateLimitMaxDelayMs,

      maxEntries:
        cfg.loginRateLimitMaxEntries,
    });

  return http.createServer(
    async (req, res) => {
      try {
        await handleRequest(
          database,
          cfg,
          limiter,
          req,
          res,
        );
      } catch (error) {
        if (error?.statusCode) {
          return sendJson(
            res,
            error.statusCode,
            {
              error: "request_error",
              message: error.message,
            },
          );
        }

        if (error instanceof SyntaxError) {
          return sendJson(
            res,
            400,
            {
              error: "invalid_json",
              message: "JSON inválido.",
            },
          );
        }

        console.error(error);

        return sendJson(
          res,
          500,
          {
            error: "internal_error",
            message:
              "Erro interno do servidor.",
          },
        );
      }
    },
  );
}

async function handleRequest(
  db,
  cfg,
  loginLimiter,
  req,
  res,
) {
  const url = new URL(
    req.url,
    `http://${
      req.headers.host ||
      "127.0.0.1"
    }`,
  );

  applyCors(
    req,
    res,
    cfg,
  );

  if (req.method === "OPTIONS") {
    return end(
      res,
      204,
    );
  }

  const isMutation =
    [
      "POST",
      "PUT",
      "PATCH",
      "DELETE",
    ].includes(req.method);

  if (
    isMutation &&
    url.pathname.startsWith("/api/") &&
    req.headers["x-lgpd-csrf"] !== "1"
  ) {
    return sendJson(
      res,
      403,
      {
        error: "csrf_required",
        message:
          "Cabeçalho de proteção ausente.",
      },
    );
  }

  if (
  isMutation &&
  url.pathname.startsWith("/api/") &&
  !isAllowedOrigin(
    req.headers.origin,
    cfg.allowedOrigin,
  )
) {
  return sendJson(
    res,
    403,
    {
      error: "origin_not_allowed",
      message: "Origem não autorizada.",
    },
    
  );
}

  if (
    url.pathname === "/api/health"
  ) {
    return sendJson(
      res,
      200,
      {
        ok: true,
      },
    );
  }

  if (
    url.pathname ===
      "/api/auth/login" &&
    req.method === "POST"
  ) {
    const body =
      await readJson(req);

    const email =
      isString(body.email)
        ? body.email
            .trim()
            .toLowerCase()
        : "";

    const rateKey = {
      ip: clientIp(
        req,
        cfg,
      ),
      email,
    };

    const limit =
      loginLimiter.check(
        rateKey,
      );

    if (!limit.allowed) {
      res.setHeader(
        "Retry-After",
        String(
          Math.ceil(
            limit.retryAfterMs /
              1000,
          ),
        ),
      );

      return sendJson(
        res,
        429,
        {
          error:
            "too_many_attempts",
          message:
            "Muitas tentativas. Aguarde antes de tentar novamente.",
        },
      );
    }

    if (
      !isString(body.email) ||
      !isString(body.password)
    ) {
      return sendJson(
        res,
        400,
        {
          error:
            "validation_error",

          errors: [
            "email e password são obrigatórios.",
          ],
        },
      );
    }

    const result =
      await login(
        db,
        email,
        body.password,
        cfg.sessionTtlHours,
      );

    if (!result) {
      const failure =
        loginLimiter.recordFailure(
          rateKey,
        );

      if (
        failure.retryAfterMs > 0
      ) {
        res.setHeader(
          "Retry-After",
          String(
            Math.ceil(
              failure.retryAfterMs /
                1000,
            ),
          ),
        );
      }

      return sendJson(
        res,
        401,
        {
          error:
            "invalid_credentials",

          message:
            "Credenciais inválidas.",
        },
      );
    }

    loginLimiter.recordSuccess(
      rateKey,
    );

    res.setHeader(
      "Set-Cookie",
      cookieHeader(
        result.token,
        result.maxAgeSeconds,
        {
          secure:
            isSecureRequest(req),
        },
      ),
    );

    return sendJson(
      res,
      200,
      {
        user: result.user,
      },
    );
  }

  if (
    url.pathname ===
      "/api/auth/logout" &&
    req.method === "POST"
  ) {
    await logout(
      db,
      req,
    );

    res.setHeader(
      "Set-Cookie",
      clearCookieHeader({
        secure:
          isSecureRequest(req),
      }),
    );

    return sendJson(
      res,
      200,
      {
        ok: true,
      },
    );
  }

  const session =
    await currentSession(
      db,
      req,
    );

  if (
    url.pathname ===
      "/api/auth/me" &&
    req.method === "GET"
  ) {
    if (!session) {
      return sendJson(
        res,
        401,
        {
          error: "unauthorized",
          message:
            "Sessão obrigatória.",
        },
      );
    }

    return sendJson(
      res,
      200,
      {
        user: session.user,
      },
    );
  }

  if (
    url.pathname.startsWith(
      "/api/",
    )
  ) {
    if (!session) {
      return sendJson(
        res,
        401,
        {
          error: "unauthorized",
          message:
            "Sessão obrigatória.",
        },
      );
    }

    return handleApi(
      db,
      session,
      req,
      res,
      url,
    );
  }

  return serveStatic(
    req,
    res,
    url,
  );
}

async function handleApi(
  db,
  session,
  req,
  res,
  url,
) {
  const tenantId =
    session.user.tenantId;

  if (
    url.pathname ===
      "/api/state" &&
    req.method === "GET"
  ) {
    const state =
      await readState(
        db,
        tenantId,
      );

    return sendJson(
      res,
      200,
      state,
    );
  }

  if (
    url.pathname ===
      "/api/state" &&
    req.method === "PUT"
  ) {
    const body =
      await readJson(req);

    const result =
      validateImportedData(
        body,
      );

    if (!result.ok) {
      return sendJson(
        res,
        400,
        {
          error:
            "validation_error",
          errors:
            result.errors,
        },
      );
    }

    await replaceState(
      db,
      tenantId,
      result.data,
    );

    const state =
      await readState(
        db,
        tenantId,
      );

    return sendJson(
      res,
      200,
      state,
    );
  }

  if (
    url.pathname ===
      "/api/import" &&
    req.method === "POST"
  ) {
    const body =
      await readJson(
        req,
        2_000_000,
      );

    const result =
      validateImportedData(
        body,
      );

    if (!result.ok) {
      return sendJson(
        res,
        400,
        {
          error:
            "validation_error",
          errors:
            result.errors,
        },
      );
    }

    await replaceState(
      db,
      tenantId,
      result.data,
    );

    const state =
      await readState(
        db,
        tenantId,
      );

    return sendJson(
      res,
      200,
      state,
    );
  }

  if (
    url.pathname ===
      "/api/export" &&
    req.method === "GET"
  ) {
    const state =
      await readState(
        db,
        tenantId,
      );

    return sendJson(
      res,
      200,
      state,
    );
  }

  if (
    url.pathname ===
      "/api/catálogo-dados" &&
    req.method === "GET"
  ) {
    const catálogoDados =
      await listCatalog(
        db,
        tenantId,
      );

    return sendJson(
      res,
      200,
      {
        catálogoDados,
      },
    );
  }

  if (
    url.pathname ===
      "/api/catálogo-dados" &&
    req.method === "POST"
  ) {
    const result =
      validateCatalogInput(
        await readJson(req),
      );

    if (!result.ok) {
      return sendJson(
        res,
        400,
        {
          error:
            "validation_error",
          errors:
            result.errors,
        },
      );
    }

    const item =
      await createCatalogItem(
        db,
        tenantId,
        result.data,
      );

    return sendJson(
      res,
      201,
      {
        item,
      },
    );
  }

  const catalogMatch =
    url.pathname.match(
      /^\/api\/catálogo-dados\/([^/]+)$/,
    );

  if (
    catalogMatch &&
    req.method === "PATCH"
  ) {
    const result =
      validateCatalogInput({
        ...(await readJson(req)),
        id: catalogMatch[1],
      });

    if (!result.ok) {
      return sendJson(
        res,
        400,
        {
          error:
            "validation_error",
          errors:
            result.errors,
        },
      );
    }

    const item =
      await updateCatalogItem(
        db,
        tenantId,
        catalogMatch[1],
        result.data,
      );

    if (!item) {
      return sendJson(
        res,
        404,
        {
          error:
            "not_found",

          message:
            "Item do catálogo não encontrado.",
        },
      );
    }

    return sendJson(
      res,
      200,
      {
        item,
      },
    );
  }

  if (
    catalogMatch &&
    req.method === "DELETE"
  ) {
    try {
      const deleted =
        await deleteCatalogItem(
          db,
          tenantId,
          catalogMatch[1],
        );

      if (!deleted) {
        return sendJson(
          res,
          404,
          {
            error:
              "not_found",

            message:
              "Item do catálogo não encontrado.",
          },
        );
      }

      return end(
        res,
        204,
      );
    } catch {
      return sendJson(
        res,
        409,
        {
          error:
            "referenced_resource",

          message:
            "Item do catálogo está referênciado por processo.",
        },
      );
    }
  }

  if (
    url.pathname ===
      "/api/companies" &&
    req.method === "GET"
  ) {
    const state =
      await readState(
        db,
        tenantId,
      );

    return sendJson(
      res,
      200,
      {
        companies:
          state.companies,
      },
    );
  }

  if (
    url.pathname ===
      "/api/companies" &&
    req.method === "POST"
  ) {
    const result =
      validateCompanyInput(
        await readJson(req),
      );

    if (!result.ok) {
      return sendJson(
        res,
        400,
        {
          error:
            "validation_error",
          errors:
            result.errors,
        },
      );
    }

    const company =
      await createCompany(
        db,
        tenantId,
        result.data,
      );

    return sendJson(
      res,
      201,
      {
        company,
      },
    );
  }

  const companyMatch =
    url.pathname.match(
      /^\/api\/companies\/([^/]+)$/,
    );

  if (
    companyMatch &&
    req.method === "PATCH"
  ) {
    const result =
      validateCompanyInput({
        ...(await readJson(req)),
        id: companyMatch[1],
      });

    if (!result.ok) {
      return sendJson(
        res,
        400,
        {
          error:
            "validation_error",
          errors:
            result.errors,
        },
      );
    }

    const company =
      await updateCompany(
        db,
        tenantId,
        companyMatch[1],
        result.data,
      );

    if (!company) {
      return sendJson(
        res,
        404,
        {
          error:
            "not_found",

          message:
            "Cliente não encontrado.",
        },
      );
    }

    return sendJson(
      res,
      200,
      {
        company,
      },
    );
  }

  if (
    companyMatch &&
    req.method === "DELETE"
  ) {
    const hasChildren =
      await companyHasChildren(
        db,
        tenantId,
        companyMatch[1],
      );

    if (hasChildren) {
      return sendJson(
        res,
        409,
        {
          error:
            "referenced_resource",

          message:
            "Cliente possui encarregados, agentes ou processos vinculados.",
        },
      );
    }

    const deleted =
      await deleteCompany(
        db,
        tenantId,
        companyMatch[1],
      );

    if (!deleted) {
      return sendJson(
        res,
        404,
        {
          error:
            "not_found",

          message:
            "Cliente não encontrado.",
        },
      );
    }

    return end(
      res,
      204,
    );
  }

  const encarregadosMatch =
    url.pathname.match(
      /^\/api\/companies\/([^/]+)\/encarregados$/,
    );

  if (
    encarregadosMatch &&
    req.method === "GET"
  ) {
    const context =
      await companyContext(
        db,
        tenantId,
        encarregadosMatch[1],
      );

    if (!context) {
      return sendJson(
        res,
        404,
        {
          error:
            "not_found",

          message:
            "Cliente não encontrado.",
        },
      );
    }

    const encarregados =
      await listEncarregados(
        db,
        tenantId,
        encarregadosMatch[1],
      );

    return sendJson(
      res,
      200,
      {
        encarregados,
      },
    );
  }

  if (
    encarregadosMatch &&
    req.method === "POST"
  ) {
    const context =
      await companyContext(
        db,
        tenantId,
        encarregadosMatch[1],
      );

    if (!context) {
      return sendJson(
        res,
        404,
        {
          error:
            "not_found",

          message:
            "Cliente não encontrado.",
        },
      );
    }

    const result =
      validateEncarregadoInput(
        await readJson(req),
      );

    if (!result.ok) {
      return sendJson(
        res,
        400,
        {
          error:
            "validation_error",
          errors:
            result.errors,
        },
      );
    }

    const encarregado =
      await createEncarregado(
        db,
        tenantId,
        encarregadosMatch[1],
        result.data,
      );

    return sendJson(
      res,
      201,
      {
        encarregado,
      },
    );
  }

  const encarregadoMatch =
    url.pathname.match(
      /^\/api\/companies\/([^/]+)\/encarregados\/([^/]+)$/,
    );

  if (
    encarregadoMatch &&
    req.method === "PATCH"
  ) {
    const result =
      validateEncarregadoInput({
        ...(await readJson(req)),
        id: encarregadoMatch[2],
      });

    if (!result.ok) {
      return sendJson(
        res,
        400,
        {
          error:
            "validation_error",
          errors:
            result.errors,
        },
      );
    }

    const encarregado =
      await updateEncarregado(
        db,
        tenantId,
        encarregadoMatch[1],
        encarregadoMatch[2],
        result.data,
      );

    if (!encarregado) {
      return sendJson(
        res,
        404,
        {
          error:
            "not_found",

          message:
            "Encarregado não encontrado.",
        },
      );
    }

    return sendJson(
      res,
      200,
      {
        encarregado,
      },
    );
  }

  if (
    encarregadoMatch &&
    req.method === "DELETE"
  ) {
    try {
      const deleted =
        await deleteEncarregado(
          db,
          tenantId,
          encarregadoMatch[1],
          encarregadoMatch[2],
        );

      if (!deleted) {
        return sendJson(
          res,
          404,
          {
            error:
              "not_found",

            message:
              "Encarregado não encontrado.",
          },
        );
      }

      return end(
        res,
        204,
      );
    } catch {
      return sendJson(
        res,
        409,
        {
          error:
            "referenced_resource",

          message:
            "Encarregado está referênciado por processo.",
        },
      );
    }
  }

  const agentesMatch =
    url.pathname.match(
      /^\/api\/companies\/([^/]+)\/agentes$/,
    );

  if (
    agentesMatch &&
    req.method === "GET"
  ) {
    const context =
      await companyContext(
        db,
        tenantId,
        agentesMatch[1],
      );

    if (!context) {
      return sendJson(
        res,
        404,
        {
          error:
            "not_found",

          message:
            "Cliente não encontrado.",
        },
      );
    }

    const agentes =
      await listAgentes(
        db,
        tenantId,
        agentesMatch[1],
      );

    return sendJson(
      res,
      200,
      {
        agentes,
      },
    );
  }

  if (
    agentesMatch &&
    req.method === "POST"
  ) {
    const context =
      await companyContext(
        db,
        tenantId,
        agentesMatch[1],
      );

    if (!context) {
      return sendJson(
        res,
        404,
        {
          error:
            "not_found",

          message:
            "Cliente não encontrado.",
        },
      );
    }

    const result =
      validateAgenteInput(
        await readJson(req),
      );

    if (!result.ok) {
      return sendJson(
        res,
        400,
        {
          error:
            "validation_error",
          errors:
            result.errors,
        },
      );
    }

    const agente =
      await createAgente(
        db,
        tenantId,
        agentesMatch[1],
        result.data,
      );

    return sendJson(
      res,
      201,
      {
        agente,
      },
    );
  }

  const agenteMatch =
    url.pathname.match(
      /^\/api\/companies\/([^/]+)\/agentes\/([^/]+)$/,
    );

  if (
    agenteMatch &&
    req.method === "PATCH"
  ) {
    const result =
      validateAgenteInput({
        ...(await readJson(req)),
        id: agenteMatch[2],
      });

    if (!result.ok) {
      return sendJson(
        res,
        400,
        {
          error:
            "validation_error",
          errors:
            result.errors,
        },
      );
    }

    const agente =
      await updateAgente(
        db,
        tenantId,
        agenteMatch[1],
        agenteMatch[2],
        result.data,
      );

    if (!agente) {
      return sendJson(
        res,
        404,
        {
          error:
            "not_found",

          message:
            "Agente não encontrado.",
        },
      );
    }

    return sendJson(
      res,
      200,
      {
        agente,
      },
    );
  }

  if (
    agenteMatch &&
    req.method === "DELETE"
  ) {
    try {
      const deleted =
        await deleteAgente(
          db,
          tenantId,
          agenteMatch[1],
          agenteMatch[2],
        );

      if (!deleted) {
        return sendJson(
          res,
          404,
          {
            error:
              "not_found",

            message:
              "Agente não encontrado.",
          },
        );
      }

      return end(
        res,
        204,
      );
    } catch {
      return sendJson(
        res,
        409,
        {
          error:
            "referenced_resource",

          message:
            "Agente está referênciado por processo ou compartilhamento.",
        },
      );
    }
  }

  const processosMatch =
    url.pathname.match(
      /^\/api\/companies\/([^/]+)\/processos$/,
    );

  if (
    processosMatch &&
    req.method === "GET"
  ) {
    const context =
      await companyContext(
        db,
        tenantId,
        processosMatch[1],
      );

    if (!context) {
      return sendJson(
        res,
        404,
        {
          error:
            "not_found",

          message:
            "Cliente não encontrado.",
        },
      );
    }

    const processos =
      await listProcessos(
        db,
        tenantId,
        processosMatch[1],
      );

    return sendJson(
      res,
      200,
      {
        processos,
      },
    );
  }

  if (
    processosMatch &&
    req.method === "POST"
  ) {
    const context =
      await companyContext(
        db,
        tenantId,
        processosMatch[1],
      );

    if (!context) {
      return sendJson(
        res,
        404,
        {
          error:
            "not_found",

          message:
            "Cliente não encontrado.",
        },
      );
    }

    const result =
      validateProcessoInput(
        await readJson(req),
        context,
      );

    if (!result.ok) {
      return sendJson(
        res,
        400,
        {
          error:
            "validation_error",
          errors:
            result.errors,
        },
      );
    }

    const processo =
      await upsertProcesso(
        db,
        tenantId,
        processosMatch[1],
        result.data,
      );

    return sendJson(
      res,
      201,
      {
        processo,
      },
    );
  }

  const processoMatch =
    url.pathname.match(
      /^\/api\/companies\/([^/]+)\/processos\/([^/]+)$/,
    );

  if (
    processoMatch &&
    req.method === "PUT"
  ) {
    const context =
      await companyContext(
        db,
        tenantId,
        processoMatch[1],
      );

    if (!context) {
      return sendJson(
        res,
        404,
        {
          error:
            "not_found",

          message:
            "Cliente não encontrado.",
        },
      );
    }

    const result =
      validateProcessoInput(
        {
          ...(await readJson(req)),
          id: processoMatch[2],
        },
        context,
      );

    if (!result.ok) {
      return sendJson(
        res,
        400,
        {
          error:
            "validation_error",
          errors:
            result.errors,
        },
      );
    }

    const processo =
      await upsertProcesso(
        db,
        tenantId,
        processoMatch[1],
        result.data,
      );

    return sendJson(
      res,
      200,
      {
        processo,
      },
    );
  }

  if (
    processoMatch &&
    req.method === "DELETE"
  ) {
    const deleted =
      await deleteProcesso(
        db,
        tenantId,
        processoMatch[1],
        processoMatch[2],
      );

    if (!deleted) {
      return sendJson(
        res,
        404,
        {
          error:
            "not_found",

          message:
            "Processo não encontrado.",
        },
      );
    }

    return end(
      res,
      204,
    );
  }

  return sendJson(
    res,
    404,
    {
      error: "not_found",
      message:
        "Rota não encontrada.",
    },
  );
}

async function readJson(
  req,
  limit = 1_000_000,
) {
  let body = "";

  for await (
    const chunk of req
  ) {
    body += chunk;

    if (
      body.length > limit
    ) {
      const error =
        new Error(
          "Payload muito grande.",
        );

      error.statusCode = 413;

      throw error;
    }
  }

  if (!body) {
    return {};
  }

  return JSON.parse(
    body,
  );
}

function sendJson(
  res,
  status,
  payload,
) {
  res.writeHead(
    status,
    {
      "Content-Type":
        "application/json; charset=utf-8",
    },
  );

  res.end(
    JSON.stringify(payload),
  );
}

function end(
  res,
  status,
) {
  res.writeHead(status);
  res.end();
}

function applyCors(
  req,
  res,
  cfg,
) {
  const originHeader =
    req.headers.origin;

  if (
    originHeader &&
    isAllowedOrigin(
      originHeader,
      cfg.allowedOrigin,
    )
  ) {
    /*
     * O navegador precisa receber uma origem específica
     * no Access-Control-Allow-Origin quando credentials=true.
     *
     * Portanto, validamos contra a lista configurada,
     * mas devolvemos apenas a origem da requisição.
     */
    const requestOrigin =
      String(originHeader)
        .split(",")[0]
        .trim();

    res.setHeader(
      "Access-Control-Allow-Origin",
      requestOrigin,
    );

    res.setHeader(
      "Access-Control-Allow-Credentials",
      "true",
    );

    res.setHeader(
      "Vary",
      "Origin",
    );
  }

  res.setHeader(
    "Access-Control-Allow-Headers",
    "Content-Type, X-LGPD-CSRF",
  );

  res.setHeader(
    "Access-Control-Allow-Methods",
    "GET,POST,PUT,PATCH,DELETE,OPTIONS",
  );
}

function isAllowedOrigin(
  originHeader,
  allowedOrigin,
) {
  /*
   * Chamadas internas, curl e navegação direta
   * podem chegar sem Origin.
   */
  if (!originHeader) {
    return true;
  }

  if (!allowedOrigin) {
    return false;
  }

  /*
   * Uma única variável de ambiente pode conter
   * várias origens separadas por vírgula.
   */
  const allowedOrigins =
    String(allowedOrigin)
      .split(",")
      .map(
        (origin) =>
          origin.trim(),
      )
      .filter(Boolean);

  /*
   * OpenLiteSpeed pode encaminhar Origin duplicado.
   * Por isso também normalizamos o header recebido.
   */
  const requestOrigins =
    String(originHeader)
      .split(",")
      .map(
        (origin) =>
          origin.trim(),
      )
      .filter(Boolean);

  return (
    requestOrigins.length > 0 &&
    requestOrigins.every(
      (origin) =>
        allowedOrigins.includes(
          origin,
        ),
    )
  );
}

function isSecureRequest(req) {
  const forwardedProto =
    req.headers["x-forwarded-proto"];
  const origin =
    req.headers.origin || "";

  return Boolean(
    req.socket.encrypted ||
      String(forwardedProto)
        .split(",")
        .map((value) => value.trim())
        .includes("https") ||
      String(origin).startsWith("https://"),
  );
}

function serveStatic(
  req,
  res,
  url,
) {
  const distDir =
    path.join(
      rootDir,
      "dist",
    );

  const target =
    url.pathname === "/"
      ? "index.html"
      : url.pathname.slice(1);

  const filePath =
    path.normalize(
      path.join(
        distDir,
        target,
      ),
    );

  if (
    !filePath.startsWith(
      distDir,
    )
  ) {
    return end(
      res,
      403,
    );
  }

  if (
    !fs.existsSync(
      filePath,
    ) ||
    fs
      .statSync(filePath)
      .isDirectory()
  ) {
    const indexPath =
      path.join(
        distDir,
        "index.html",
      );

    if (
      !fs.existsSync(
        indexPath,
      )
    ) {
      return sendJson(
        res,
        404,
        {
          error:
            "not_found",

          message:
            "Frontend ainda não foi gerado. Rode npm run build.",
        },
      );
    }

    return fs
      .createReadStream(
        indexPath,
      )
      .pipe(res);
  }

  res.setHeader(
    "Content-Type",
    contentType(
      filePath,
    ),
  );

  return fs
    .createReadStream(
      filePath,
    )
    .pipe(res);
}

function contentType(
  filePath,
) {
  if (
    filePath.endsWith(
      ".html",
    )
  ) {
    return "text/html; charset=utf-8";
  }

  if (
    filePath.endsWith(
      ".js",
    )
  ) {
    return "text/javascript; charset=utf-8";
  }

  if (
    filePath.endsWith(
      ".css",
    )
  ) {
    return "text/css; charset=utf-8";
  }

  if (
    filePath.endsWith(
      ".json",
    )
  ) {
    return "application/json; charset=utf-8";
  }

  if (
    filePath.endsWith(
      ".svg",
    )
  ) {
    return "image/svg+xml";
  }

  if (
    filePath.endsWith(
      ".png",
    )
  ) {
    return "image/png";
  }

  if (
    filePath.endsWith(
      ".jpg",
    ) ||
    filePath.endsWith(
      ".jpeg",
    )
  ) {
    return "image/jpeg";
  }

  if (
    filePath.endsWith(
      ".ico",
    )
  ) {
    return "image/x-icon";
  }

  return "application/octet-stream";
}

function isString(value) {
  return (
    typeof value === "string"
  );
}

function clientIp(
  req,
  cfg,
) {
  const forwarded =
    req.headers[
      "x-forwarded-for"
    ];

  if (
    cfg.trustProxy &&
    typeof forwarded ===
      "string" &&
    forwarded.trim()
  ) {
    return forwarded
      .split(",")[0]
      .trim();
  }

  return (
    req.socket
      .remoteAddress ||
    "unknown"
  );
}

async function startServer() {
  const configErrors =
    validateRuntimeConfig(
      config,
    );

  if (
    configErrors.length > 0
  ) {
    console.error(
      "Configuração inválida:",
    );

    for (
      const error
      of configErrors
    ) {
      console.error(
        `- ${error}`,
      );
    }

    process.exit(1);
  }

  const database =
    openDatabase(
      config.database,
    );

  try {
    await migrate(
      database,
    );

    if (
      config.adminPassword
    ) {
      await provisionAdmin(
        database,
        config,
      );
    }

    const server =
      createApp({
        db: database,
        cfg: config,
      });

    server.listen(
      config.port,
      "127.0.0.1",
      () => {
        console.log(
          `Backend LGPD ouvindo em http://127.0.0.1:${config.port}`,
        );
      },
    );

    const shutdown =
      async (signal) => {
        console.log(
          `${signal} recebido. Encerrando...`,
        );

        server.close(
          async () => {
            await database.end();
            process.exit(0);
          },
        );
      };

    process.on(
      "SIGINT",
      () =>
        shutdown(
          "SIGINT",
        ),
    );

    process.on(
      "SIGTERM",
      () =>
        shutdown(
          "SIGTERM",
        ),
    );
  } catch (error) {
    console.error(
      "Falha ao iniciar o backend:",
      error,
    );

    await database.end();

    process.exit(1);
  }
}

if (
  process.argv[1] &&
  fileURLToPath(
    import.meta.url,
  ) ===
    path.resolve(
      process.argv[1],
    )
) {
  await startServer();
}
