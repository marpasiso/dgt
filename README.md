# DGT Local

Aplicação local para DGT com frontend Vite/React e backend Node + SQLite.

## Configuração

1. Crie um arquivo `.env` a partir de `.env.example`.
2. Troque `ADMIN_PASSWORD` e `SESSION_SECRET`.
3. Rode as migrations:

```bash
npm run db:migrate
```

## Execução local

Frontend Vite:

```bash
npm run dev
```

Backend local:

```bash
npm run server
```

O backend escuta em `http://127.0.0.1:3001` por padrão e também serve o `dist` gerado por `npm run build`.

## Banco

O SQLite fica em `data/lgpd.sqlite` por padrão. As migrations estão em `migrations/` e são aplicadas de forma incremental pela tabela `schema_migrations`.

## Migração de dados locais

Após login, se existir `localStorage["lgpd-data"]`, o frontend envia o backup ao backend, valida e importa no tenant autenticado. O dado local só é removido após sucesso.

## API local

Auth:

- `POST /api/auth/login`
- `POST /api/auth/logout`
- `GET /api/auth/me`

Compatibilidade com o frontend atual:

- `GET /api/state`
- `PUT /api/state`
- `POST /api/import`
- `GET /api/export`

CRUD granular disponível para evolução controlada:

- `GET/POST /api/catálogo-dados`
- `PATCH/DELETE /api/catálogo-dados/:id`
- `GET/POST /api/companies`
- `PATCH/DELETE /api/companies/:id`
- `GET/POST /api/companies/:companyId/encarregados`
- `PATCH/DELETE /api/companies/:companyId/encarregados/:id`
- `GET/POST /api/companies/:companyId/agentes`
- `PATCH/DELETE /api/companies/:companyId/agentes/:id`
- `GET/POST /api/companies/:companyId/processos`
- `PUT/DELETE /api/companies/:companyId/processos/:processId`

O frontend preservado ainda usa `/api/state` como contrato principal para evitar conflito entre autosave por snapshot e mutações granulares.

## Variáveis

- `PORT`
- `DATABASE_PATH`
- `ADMIN_EMAIL`
- `ADMIN_PASSWORD`
- `SESSION_SECRET`
- `SESSION_TTL_HOURS`
- `ALLOWED_ORIGIN`
- `LOGIN_RATE_LIMIT_MAX_FAILURES`
- `LOGIN_RATE_LIMIT_WINDOW_MS`
- `LOGIN_RATE_LIMIT_BASE_DELAY_MS`
- `LOGIN_RATE_LIMIT_MAX_DELAY_MS`
- `LOGIN_RATE_LIMIT_MAX_ENTRIES`
- `TRUST_PROXY`

## Política de login

O backend limita falhas consecutivas por par `IP + e-mail informado`. Por padrão, a partir da 5ª falha aplica espera progressiva, começando em 1 segundo e dobrando até 60 segundos. O registro expira em 15 minutos, é removido após login bem-sucedido e a tabela em memória é limitada para evitar crescimento indefinido.

Por padrão, o IP vem da conexão local. `X-Forwarded-For` só é aceito quando `TRUST_PROXY=true`, para uso consciente atrás de proxy confiável.
