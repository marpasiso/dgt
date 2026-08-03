CREATE TABLE IF NOT EXISTS tenants (
  id VARCHAR(64) NOT NULL,
  name VARCHAR(255) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

  PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


CREATE TABLE IF NOT EXISTS users (
  id VARCHAR(64) NOT NULL,
  tenant_id VARCHAR(64) NOT NULL,
  email VARCHAR(320) NOT NULL,
  password_hash VARCHAR(512) NOT NULL,
  password_salt VARCHAR(255) NOT NULL,
  role VARCHAR(50) NOT NULL DEFAULT 'owner',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

  PRIMARY KEY (id),
  UNIQUE KEY uq_users_email (email),
  KEY idx_users_tenant (tenant_id),

  CONSTRAINT fk_users_tenant
    FOREIGN KEY (tenant_id)
    REFERENCES tenants (id)
    ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


CREATE TABLE IF NOT EXISTS sessions (
  id VARCHAR(64) NOT NULL,
  user_id VARCHAR(64) NOT NULL,
  token_hash VARCHAR(512) NOT NULL,
  expires_at DATETIME NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  last_seen_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

  PRIMARY KEY (id),
  UNIQUE KEY uq_sessions_token_hash (token_hash),
  KEY idx_sessions_user (user_id),
  KEY idx_sessions_expires_at (expires_at),

  CONSTRAINT fk_sessions_user
    FOREIGN KEY (user_id)
    REFERENCES users (id)
    ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


CREATE TABLE IF NOT EXISTS catalog_data (
  id VARCHAR(64) NOT NULL,
  tenant_id VARCHAR(64) NOT NULL,
  descricao VARCHAR(500) NOT NULL,
  tipo VARCHAR(100) NOT NULL,

  PRIMARY KEY (tenant_id, id),

  CONSTRAINT fk_catalog_data_tenant
    FOREIGN KEY (tenant_id)
    REFERENCES tenants (id)
    ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


CREATE TABLE IF NOT EXISTS companies (
  id VARCHAR(64) NOT NULL,
  tenant_id VARCHAR(64) NOT NULL,
  razao_social VARCHAR(255) NOT NULL,
  cnpj VARCHAR(32) NOT NULL DEFAULT '',
  endereco VARCHAR(500) NOT NULL DEFAULT '',
  tipo VARCHAR(100) NOT NULL,

  PRIMARY KEY (tenant_id, id),
  KEY idx_companies_tenant (tenant_id),

  CONSTRAINT fk_companies_tenant
    FOREIGN KEY (tenant_id)
    REFERENCES tenants (id)
    ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


CREATE TABLE IF NOT EXISTS encarregados (
  id VARCHAR(64) NOT NULL,
  tenant_id VARCHAR(64) NOT NULL,
  company_id VARCHAR(64) NOT NULL,
  nome VARCHAR(255) NOT NULL DEFAULT '',
  telefone VARCHAR(50) NOT NULL DEFAULT '',
  email VARCHAR(320) NOT NULL DEFAULT '',
  cpf VARCHAR(32) NOT NULL DEFAULT '',

  PRIMARY KEY (tenant_id, id),
  KEY idx_encarregados_company (tenant_id, company_id),

  CONSTRAINT fk_encarregados_company
    FOREIGN KEY (tenant_id, company_id)
    REFERENCES companies (tenant_id, id)
    ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


CREATE TABLE IF NOT EXISTS agentes (
  id VARCHAR(64) NOT NULL,
  tenant_id VARCHAR(64) NOT NULL,
  company_id VARCHAR(64) NOT NULL,
  nome VARCHAR(255) NOT NULL DEFAULT '',
  cnpj VARCHAR(32) NOT NULL DEFAULT '',
  contato VARCHAR(500) NOT NULL DEFAULT '',

  PRIMARY KEY (tenant_id, id),
  KEY idx_agentes_company (tenant_id, company_id),

  CONSTRAINT fk_agentes_company
    FOREIGN KEY (tenant_id, company_id)
    REFERENCES companies (tenant_id, id)
    ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


CREATE TABLE IF NOT EXISTS processos (
  id VARCHAR(64) NOT NULL,
  tenant_id VARCHAR(64) NOT NULL,
  company_id VARCHAR(64) NOT NULL,
  codigo INT NOT NULL,
  nome VARCHAR(255) NOT NULL,
  data_criacao VARCHAR(30) NOT NULL DEFAULT '',
  data_revisao VARCHAR(30) NOT NULL DEFAULT '',
  tipo_agente_principal VARCHAR(100) NOT NULL,
  observacoes_agentes TEXT NOT NULL,
  fluxo_descricao TEXT NOT NULL,
  origem_coleta VARCHAR(255) NOT NULL,
  origem_descricao TEXT NOT NULL,
  armazenamento TEXT NOT NULL,
  finalidade TEXT NOT NULL,
  base_legal_code VARCHAR(100) NOT NULL DEFAULT '',
  periodo_retencao VARCHAR(255) NOT NULL DEFAULT '',
  pos_termino TEXT NOT NULL,

  PRIMARY KEY (tenant_id, id),
  UNIQUE KEY uq_processos_company_codigo (
    tenant_id,
    company_id,
    codigo
  ),
  KEY idx_processos_company (tenant_id, company_id),

  CONSTRAINT fk_processos_company
    FOREIGN KEY (tenant_id, company_id)
    REFERENCES companies (tenant_id, id)
    ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


CREATE TABLE IF NOT EXISTS processo_encarregados (
  tenant_id VARCHAR(64) NOT NULL,
  processo_id VARCHAR(64) NOT NULL,
  encarregado_id VARCHAR(64) NOT NULL,

  PRIMARY KEY (
    tenant_id,
    processo_id,
    encarregado_id
  ),
  KEY idx_processo_encarregados_encarregado (
    tenant_id,
    encarregado_id
  ),

  CONSTRAINT fk_processo_encarregados_processo
    FOREIGN KEY (tenant_id, processo_id)
    REFERENCES processos (tenant_id, id)
    ON DELETE CASCADE,

  CONSTRAINT fk_processo_encarregados_encarregado
    FOREIGN KEY (tenant_id, encarregado_id)
    REFERENCES encarregados (tenant_id, id)
    ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


CREATE TABLE IF NOT EXISTS processo_dados (
  tenant_id VARCHAR(64) NOT NULL,
  processo_id VARCHAR(64) NOT NULL,
  dado_id VARCHAR(64) NOT NULL,

  PRIMARY KEY (
    tenant_id,
    processo_id,
    dado_id
  ),
  KEY idx_processo_dados_dado (
    tenant_id,
    dado_id
  ),

  CONSTRAINT fk_processo_dados_processo
    FOREIGN KEY (tenant_id, processo_id)
    REFERENCES processos (tenant_id, id)
    ON DELETE CASCADE,

  CONSTRAINT fk_processo_dados_catalogo
    FOREIGN KEY (tenant_id, dado_id)
    REFERENCES catalog_data (tenant_id, id)
    ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


CREATE TABLE IF NOT EXISTS processo_outros_agentes (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  tenant_id VARCHAR(64) NOT NULL,
  processo_id VARCHAR(64) NOT NULL,
  agente_id VARCHAR(64) NOT NULL,
  tipo VARCHAR(100) NOT NULL,

  PRIMARY KEY (id),
  KEY idx_outros_agentes_processo (
    tenant_id,
    processo_id
  ),
  KEY idx_outros_agentes_agente (
    tenant_id,
    agente_id
  ),

  CONSTRAINT fk_outros_agentes_processo
    FOREIGN KEY (tenant_id, processo_id)
    REFERENCES processos (tenant_id, id)
    ON DELETE CASCADE,

  CONSTRAINT fk_outros_agentes_agente
    FOREIGN KEY (tenant_id, agente_id)
    REFERENCES agentes (tenant_id, id)
    ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


CREATE TABLE IF NOT EXISTS compartilhamentos (
  id VARCHAR(64) NOT NULL,
  tenant_id VARCHAR(64) NOT NULL,
  processo_id VARCHAR(64) NOT NULL,
  agente_id VARCHAR(64) NOT NULL,
  sensivel TINYINT(1) NOT NULL DEFAULT 0,
  base_legal_code VARCHAR(100) NOT NULL DEFAULT '',
  base_legal_sensivel_code VARCHAR(100) NOT NULL DEFAULT '',

  PRIMARY KEY (tenant_id, id),
  KEY idx_compartilhamentos_processo (
    tenant_id,
    processo_id
  ),
  KEY idx_compartilhamentos_agente (
    tenant_id,
    agente_id
  ),

  CONSTRAINT fk_compartilhamentos_processo
    FOREIGN KEY (tenant_id, processo_id)
    REFERENCES processos (tenant_id, id)
    ON DELETE CASCADE,

  CONSTRAINT fk_compartilhamentos_agente
    FOREIGN KEY (tenant_id, agente_id)
    REFERENCES agentes (tenant_id, id)
    ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;