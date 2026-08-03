import { uid } from "./crypto.js";

async function selectOne(db, sql, params = []) {
  const [rows] = await db.execute(sql, params);
  return rows[0] ?? null;
}

async function selectAll(db, sql, params = []) {
  const [rows] = await db.execute(sql, params);
  return rows;
}

async function execute(db, sql, params = []) {
  const [result] = await db.execute(sql, params);
  return result;
}

export async function readState(db, tenantId) {
  const catalogoDados = await selectAll(
    db,
    "SELECT id, descricao, tipo, grupo, exemplos FROM catalog_data WHERE tenant_id = ? ORDER BY id",
    [tenantId],
  );

  const basesLegaisCustom = await selectAll(
    db,
    `
      SELECT
        id,
        tipo_dado AS tipoDado,
        nome,
        artigo,
        inciso,
        paragrafo,
        alinea,
        texto
      FROM custom_legal_bases
      WHERE tenant_id = ?
      ORDER BY nome
    `,
    [tenantId],
  );

  const tiposAgenteRows = await selectAll(
    db,
    `
      SELECT nome
      FROM agent_types
      WHERE tenant_id = ?
      ORDER BY nome
    `,
    [tenantId],
  );

  const companies = await selectAll(
    db,
    `
      SELECT
        id,
        razao_social AS razaoSocial,
        cnpj,
        endereco,
        tipo,
        status_operacional AS statusOperacional,
        tipo_pessoa AS tipoPessoa,
        modelo,
        nome_fantasia AS nomeFantasia,
        enquadramento_lgpd AS enquadramentoLgpd,
        cep,
        bairro,
        logradouro,
        numero,
        cidade,
        uf,
        telefone_comercial AS telefoneComercial,
        celular_whats AS celularWhats,
        email_operacional AS emailOperacional,
        gestor_responsavel AS gestorResponsavel,
        email_login AS emailLogin,
        fone_celular_master AS foneCelularMaster
      FROM companies
      WHERE tenant_id = ?
      ORDER BY razao_social
    `,
    [tenantId],
  );

  for (const company of companies) {
    company.encarregados = await selectAll(
      db,
      `
        SELECT id, nome, telefone, email, cpf
        FROM encarregados
        WHERE tenant_id = ?
          AND company_id = ?
        ORDER BY id
      `,
      [tenantId, company.id],
    );

    company.agentes = await selectAll(
      db,
      `
        SELECT id, nome, cnpj, contato
        FROM agentes
        WHERE tenant_id = ?
          AND company_id = ?
        ORDER BY id
      `,
      [tenantId, company.id],
    );

    company.processos = await selectAll(
      db,
      `
        SELECT
          id,
          codigo,
          nome,
          data_criacao AS dataCriacao,
          data_revisao AS dataRevisao,
          tipo_agente_principal AS tipoAgentePrincipal,
          observacoes_agentes AS observacoesAgentes,
          fluxo_descricao AS fluxoDescricao,
          origem_coleta AS origemColeta,
          origem_descricao AS origemDescricao,
          armazenamento,
          finalidade,
          base_legal_code AS baseLegalCode,
          periodo_retencao AS periodoRetencao,
          pos_termino AS posTermino
        FROM processos
        WHERE tenant_id = ?
          AND company_id = ?
        ORDER BY codigo
      `,
      [tenantId, company.id],
    );

    for (const processo of company.processos) {
      const encarregados = await selectAll(
        db,
        `
          SELECT encarregado_id AS id
          FROM processo_encarregados
          WHERE tenant_id = ?
            AND processo_id = ?
          ORDER BY encarregado_id
        `,
        [tenantId, processo.id],
      );

      processo.encarregadosIds = encarregados.map(
        (row) => row.id,
      );

      const dados = await selectAll(
        db,
        `
          SELECT dado_id AS id
          FROM processo_dados
          WHERE tenant_id = ?
            AND processo_id = ?
          ORDER BY dado_id
        `,
        [tenantId, processo.id],
      );

      processo.dadosTratados = dados.map(
        (row) => row.id,
      );

      processo.outrosAgentes = await selectAll(
        db,
        `
          SELECT
            agente_id AS agenteId,
            tipo
          FROM processo_outros_agentes
          WHERE tenant_id = ?
            AND processo_id = ?
          ORDER BY id
        `,
        [tenantId, processo.id],
      );

      processo.compartilhamentos = await selectAll(
        db,
        `
          SELECT
            id,
            agente_id AS agenteId,
            sensivel,
            base_legal_code AS baseLegalCode,
            base_legal_sensivel_code AS baseLegalSensivelCode
          FROM compartilhamentos
          WHERE tenant_id = ?
            AND processo_id = ?
          ORDER BY id
        `,
        [tenantId, processo.id],
      );

      processo.compartilhamentos =
        processo.compartilhamentos.map((item) => ({
          ...item,
          sensivel: item.sensivel ? "Sim" : "NÃ£o",
        }));
    }
  }

  return {
    companies,
    catalogoDados,
    basesLegaisCustom,
    tiposAgente: tiposAgenteRows.map((row) => row.nome),
  };
}

export async function replaceState(
  db,
  tenantId,
  state,
) {
  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    const tables = [
      "compartilhamentos",
      "processo_outros_agentes",
      "processo_dados",
      "processo_encarregados",
      "processos",
      "agentes",
      "encarregados",
      "companies",
      "catalog_data",
      "custom_legal_bases",
      "agent_types",
    ];

    for (const table of tables) {
      await connection.execute(
        `DELETE FROM ${table} WHERE tenant_id = ?`,
        [tenantId],
      );
    }

    for (const tipo of state.tiposAgente || []) {
      await connection.execute(
        `
          INSERT INTO agent_types (
            tenant_id,
            nome
          )
          VALUES (?, ?)
        `,
        [
          tenantId,
          tipo,
        ],
      );
    }

    for (const base of state.basesLegaisCustom || []) {
      await connection.execute(
        `
          INSERT INTO custom_legal_bases (
            tenant_id,
            id,
            tipo_dado,
            nome,
            artigo,
            inciso,
            paragrafo,
            alinea,
            texto
          )
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `,
        [
          tenantId,
          base.id,
          base.tipoDado,
          base.nome,
          base.artigo || "",
          base.inciso || "",
          base.paragrafo || "",
          base.alinea || "",
          base.texto || "",
        ],
      );
    }

    for (const dado of state.catalogoDados) {
      await connection.execute(
        `
          INSERT INTO catalog_data (
            tenant_id,
            id,
            descricao,
            tipo,
            grupo,
            exemplos
          )
          VALUES (?, ?, ?, ?, ?, ?)
        `,
        [
          tenantId,
          dado.id,
          dado.descricao,
          dado.tipo,
          dado.grupo || "",
          dado.exemplos || "",
        ],
      );
    }

    for (const company of state.companies) {
      await connection.execute(
        `
          INSERT INTO companies (
            tenant_id,
            id,
            razao_social,
            cnpj,
            endereco,
            tipo,
            status_operacional,
            tipo_pessoa,
            modelo,
            nome_fantasia,
            enquadramento_lgpd,
            cep,
            bairro,
            logradouro,
            numero,
            cidade,
            uf,
            telefone_comercial,
            celular_whats,
            email_operacional,
            gestor_responsavel,
            email_login,
            fone_celular_master
          )
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `,
        [
          tenantId,
          company.id,
          company.razaoSocial,
          company.cnpj || "",
          company.endereco || "",
          company.tipo,
          company.statusOperacional || "",
          company.tipoPessoa || "",
          company.modelo || "",
          company.nomeFantasia || "",
          company.enquadramentoLgpd || "",
          company.cep || "",
          company.bairro || "",
          company.logradouro || "",
          company.numero || "",
          company.cidade || "",
          company.uf || "",
          company.telefoneComercial || "",
          company.celularWhats || "",
          company.emailOperacional || "",
          company.gestorResponsavel || "",
          company.emailLogin || "",
          company.foneCelularMaster || "",
        ],
      );

      for (const enc of company.encarregados || []) {
        await connection.execute(
          `
            INSERT INTO encarregados (
              tenant_id,
              company_id,
              id,
              nome,
              telefone,
              email,
              cpf
            )
            VALUES (?, ?, ?, ?, ?, ?, ?)
          `,
          [
            tenantId,
            company.id,
            enc.id,
            enc.nome || "",
            enc.telefone || "",
            enc.email || "",
            enc.cpf || "",
          ],
        );
      }

      for (const agente of company.agentes || []) {
        await connection.execute(
          `
            INSERT INTO agentes (
              tenant_id,
              company_id,
              id,
              nome,
              cnpj,
              contato
            )
            VALUES (?, ?, ?, ?, ?, ?)
          `,
          [
            tenantId,
            company.id,
            agente.id,
            agente.nome || "",
            agente.cnpj || "",
            agente.contato || "",
          ],
        );
      }

      for (const processo of company.processos || []) {
        const processoId = processo.id || uid("p");

        await insertProcessoBase(
          connection,
          tenantId,
          company.id,
          processoId,
          processo,
        );

        await insertProcessoRelations(
          connection,
          tenantId,
          processoId,
          processo,
        );
      }
    }

    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export async function createCompany(
  db,
  tenantId,
  company,
) {
  const id = company.id || uid("c");

  await execute(
    db,
    `
      INSERT INTO companies (
        tenant_id,
        id,
        razao_social,
        cnpj,
        endereco,
        tipo,
        status_operacional,
        tipo_pessoa,
        modelo,
        nome_fantasia,
        enquadramento_lgpd,
        cep,
        bairro,
        logradouro,
        numero,
        cidade,
        uf,
        telefone_comercial,
        celular_whats,
        email_operacional,
        gestor_responsavel,
        email_login,
        fone_celular_master
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `,
    [
      tenantId,
      id,
      company.razaoSocial,
      company.cnpj || "",
      company.endereco || "",
      company.tipo,
      company.statusOperacional || "",
      company.tipoPessoa || "",
      company.modelo || "",
      company.nomeFantasia || "",
      company.enquadramentoLgpd || "",
      company.cep || "",
      company.bairro || "",
      company.logradouro || "",
      company.numero || "",
      company.cidade || "",
      company.uf || "",
      company.telefoneComercial || "",
      company.celularWhats || "",
      company.emailOperacional || "",
      company.gestorResponsavel || "",
      company.emailLogin || "",
      company.foneCelularMaster || "",
    ],
  );

  return getCompany(db, tenantId, id);
}

export async function getCompany(
  db,
  tenantId,
  id,
) {
  return selectOne(
    db,
    `
      SELECT
        id,
        razao_social AS razaoSocial,
        cnpj,
        endereco,
        tipo,
        status_operacional AS statusOperacional,
        tipo_pessoa AS tipoPessoa,
        modelo,
        nome_fantasia AS nomeFantasia,
        enquadramento_lgpd AS enquadramentoLgpd,
        cep,
        bairro,
        logradouro,
        numero,
        cidade,
        uf,
        telefone_comercial AS telefoneComercial,
        celular_whats AS celularWhats,
        email_operacional AS emailOperacional,
        gestor_responsavel AS gestorResponsavel,
        email_login AS emailLogin,
        fone_celular_master AS foneCelularMaster
      FROM companies
      WHERE tenant_id = ?
        AND id = ?
    `,
    [tenantId, id],
  );
}

export async function updateCompany(
  db,
  tenantId,
  id,
  company,
) {
  const result = await execute(
    db,
    `
      UPDATE companies
      SET
        razao_social = ?,
        cnpj = ?,
        endereco = ?,
        tipo = ?,
        status_operacional = ?,
        tipo_pessoa = ?,
        modelo = ?,
        nome_fantasia = ?,
        enquadramento_lgpd = ?,
        cep = ?,
        bairro = ?,
        logradouro = ?,
        numero = ?,
        cidade = ?,
        uf = ?,
        telefone_comercial = ?,
        celular_whats = ?,
        email_operacional = ?,
        gestor_responsavel = ?,
        email_login = ?,
        fone_celular_master = ?
      WHERE tenant_id = ?
        AND id = ?
    `,
    [
      company.razaoSocial,
      company.cnpj || "",
      company.endereco || "",
      company.tipo,
      company.statusOperacional || "",
      company.tipoPessoa || "",
      company.modelo || "",
      company.nomeFantasia || "",
      company.enquadramentoLgpd || "",
      company.cep || "",
      company.bairro || "",
      company.logradouro || "",
      company.numero || "",
      company.cidade || "",
      company.uf || "",
      company.telefoneComercial || "",
      company.celularWhats || "",
      company.emailOperacional || "",
      company.gestorResponsavel || "",
      company.emailLogin || "",
      company.foneCelularMaster || "",
      tenantId,
      id,
    ],
  );

  if (result.affectedRows === 0) {
    return null;
  }

  return getCompany(db, tenantId, id);
}

export async function deleteCompany(
  db,
  tenantId,
  id,
) {
  const result = await execute(
    db,
    `
      DELETE FROM companies
      WHERE tenant_id = ?
        AND id = ?
    `,
    [tenantId, id],
  );

  return result.affectedRows > 0;
}

export async function companyHasChildren(
  db,
  tenantId,
  id,
) {
  for (const table of [
    "encarregados",
    "agentes",
    "processos",
  ]) {
    const found = await selectOne(
      db,
      `
        SELECT 1 AS found
        FROM ${table}
        WHERE tenant_id = ?
          AND company_id = ?
        LIMIT 1
      `,
      [tenantId, id],
    );

    if (found) {
      return true;
    }
  }

  return false;
}

export async function listCatalog(
  db,
  tenantId,
) {
  return selectAll(
    db,
    `
      SELECT id, descricao, tipo, grupo, exemplos
      FROM catalog_data
      WHERE tenant_id = ?
      ORDER BY descricao
    `,
    [tenantId],
  );
}

export async function createCatalogItem(
  db,
  tenantId,
  item,
) {
  const id = item.id || uid("d");

  await execute(
    db,
    `
      INSERT INTO catalog_data (
        tenant_id,
        id,
        descricao,
        tipo,
        grupo,
        exemplos
      )
      VALUES (?, ?, ?, ?, ?, ?)
    `,
    [
      tenantId,
      id,
      item.descricao,
      item.tipo,
      item.grupo || "",
      item.exemplos || "",
    ],
  );

  return selectOne(
    db,
    `
      SELECT id, descricao, tipo, grupo, exemplos
      FROM catalog_data
      WHERE tenant_id = ?
        AND id = ?
    `,
    [tenantId, id],
  );
}

export async function updateCatalogItem(
  db,
  tenantId,
  id,
  item,
) {
  const result = await execute(
    db,
    `
      UPDATE catalog_data
      SET
        descricao = ?,
        tipo = ?,
        grupo = ?,
        exemplos = ?
      WHERE tenant_id = ?
        AND id = ?
    `,
    [
      item.descricao,
      item.tipo,
      item.grupo || "",
      item.exemplos || "",
      tenantId,
      id,
    ],
  );

  if (result.affectedRows === 0) {
    return null;
  }

  return selectOne(
    db,
    `
      SELECT id, descricao, tipo, grupo, exemplos
      FROM catalog_data
      WHERE tenant_id = ?
        AND id = ?
    `,
    [tenantId, id],
  );
}

export async function deleteCatalogItem(
  db,
  tenantId,
  id,
) {
  const result = await execute(
    db,
    `
      DELETE FROM catalog_data
      WHERE tenant_id = ?
        AND id = ?
    `,
    [tenantId, id],
  );

  return result.affectedRows > 0;
}

export async function listEncarregados(
  db,
  tenantId,
  companyId,
) {
  return selectAll(
    db,
    `
      SELECT id, nome, telefone, email, cpf
      FROM encarregados
      WHERE tenant_id = ?
        AND company_id = ?
      ORDER BY nome
    `,
    [tenantId, companyId],
  );
}

export async function createEncarregado(
  db,
  tenantId,
  companyId,
  item,
) {
  const id = item.id || uid("enc");

  await execute(
    db,
    `
      INSERT INTO encarregados (
        tenant_id,
        company_id,
        id,
        nome,
        telefone,
        email,
        cpf
      )
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `,
    [
      tenantId,
      companyId,
      id,
      item.nome || "",
      item.telefone || "",
      item.email || "",
      item.cpf || "",
    ],
  );

  return selectOne(
    db,
    `
      SELECT id, nome, telefone, email, cpf
      FROM encarregados
      WHERE tenant_id = ?
        AND company_id = ?
        AND id = ?
    `,
    [tenantId, companyId, id],
  );
}

export async function updateEncarregado(
  db,
  tenantId,
  companyId,
  id,
  item,
) {
  const result = await execute(
    db,
    `
      UPDATE encarregados
      SET
        nome = ?,
        telefone = ?,
        email = ?,
        cpf = ?
      WHERE tenant_id = ?
        AND company_id = ?
        AND id = ?
    `,
    [
      item.nome || "",
      item.telefone || "",
      item.email || "",
      item.cpf || "",
      tenantId,
      companyId,
      id,
    ],
  );

  if (result.affectedRows === 0) {
    return null;
  }

  return selectOne(
    db,
    `
      SELECT id, nome, telefone, email, cpf
      FROM encarregados
      WHERE tenant_id = ?
        AND company_id = ?
        AND id = ?
    `,
    [tenantId, companyId, id],
  );
}

export async function deleteEncarregado(
  db,
  tenantId,
  companyId,
  id,
) {
  const result = await execute(
    db,
    `
      DELETE FROM encarregados
      WHERE tenant_id = ?
        AND company_id = ?
        AND id = ?
    `,
    [tenantId, companyId, id],
  );

  return result.affectedRows > 0;
}

export async function listAgentes(
  db,
  tenantId,
  companyId,
) {
  return selectAll(
    db,
    `
      SELECT id, nome, cnpj, contato
      FROM agentes
      WHERE tenant_id = ?
        AND company_id = ?
      ORDER BY nome
    `,
    [tenantId, companyId],
  );
}

export async function createAgente(
  db,
  tenantId,
  companyId,
  item,
) {
  const id = item.id || uid("ag");

  await execute(
    db,
    `
      INSERT INTO agentes (
        tenant_id,
        company_id,
        id,
        nome,
        cnpj,
        contato
      )
      VALUES (?, ?, ?, ?, ?, ?)
    `,
    [
      tenantId,
      companyId,
      id,
      item.nome || "",
      item.cnpj || "",
      item.contato || "",
    ],
  );

  return selectOne(
    db,
    `
      SELECT id, nome, cnpj, contato
      FROM agentes
      WHERE tenant_id = ?
        AND company_id = ?
        AND id = ?
    `,
    [tenantId, companyId, id],
  );
}

export async function updateAgente(
  db,
  tenantId,
  companyId,
  id,
  item,
) {
  const result = await execute(
    db,
    `
      UPDATE agentes
      SET
        nome = ?,
        cnpj = ?,
        contato = ?
      WHERE tenant_id = ?
        AND company_id = ?
        AND id = ?
    `,
    [
      item.nome || "",
      item.cnpj || "",
      item.contato || "",
      tenantId,
      companyId,
      id,
    ],
  );

  if (result.affectedRows === 0) {
    return null;
  }

  return selectOne(
    db,
    `
      SELECT id, nome, cnpj, contato
      FROM agentes
      WHERE tenant_id = ?
        AND company_id = ?
        AND id = ?
    `,
    [tenantId, companyId, id],
  );
}

export async function deleteAgente(
  db,
  tenantId,
  companyId,
  id,
) {
  const result = await execute(
    db,
    `
      DELETE FROM agentes
      WHERE tenant_id = ?
        AND company_id = ?
        AND id = ?
    `,
    [tenantId, companyId, id],
  );

  return result.affectedRows > 0;
}

export async function companyContext(
  db,
  tenantId,
  companyId,
) {
  const state = await readState(db, tenantId);
  const company = state.companies.find((item) => item.id === companyId);

  if (!company) {
    return null;
  }

  return {
    catalogoDados: state.catalogoDados,
    basesLegaisCustom: state.basesLegaisCustom,
    tiposAgente: state.tiposAgente,
    company: {
      ...company,
      processos: [],
    },
  };
}

export async function listProcessos(
  db,
  tenantId,
  companyId,
) {
  const state = await readState(db, tenantId);

  return (
    state.companies.find(
      (company) => company.id === companyId,
    )?.processos || []
  );
}

export async function upsertProcesso(
  db,
  tenantId,
  companyId,
  processo,
) {
  const connection = await db.getConnection();
  const processoId = processo.id || uid("p");

  try {
    await connection.beginTransaction();

    const exists = await selectOne(
      connection,
      `
        SELECT id
        FROM processos
        WHERE tenant_id = ?
          AND company_id = ?
          AND id = ?
      `,
      [
        tenantId,
        companyId,
        processoId,
      ],
    );

    if (exists) {
      await connection.execute(
        `
          UPDATE processos
          SET
            codigo = ?,
            nome = ?,
            data_criacao = ?,
            data_revisao = ?,
            tipo_agente_principal = ?,
            observacoes_agentes = ?,
            fluxo_descricao = ?,
            origem_coleta = ?,
            origem_descricao = ?,
            armazenamento = ?,
            finalidade = ?,
            base_legal_code = ?,
            periodo_retencao = ?,
            pos_termino = ?
          WHERE tenant_id = ?
            AND company_id = ?
            AND id = ?
        `,
        [
          processo.codigo,
          processo.nome,
          processo.dataCriacao || "",
          processo.dataRevisao || "",
          processo.tipoAgentePrincipal,
          processo.observacoesAgentes || "",
          processo.fluxoDescricao || "",
          processo.origemColeta,
          processo.origemDescricao || "",
          processo.armazenamento || "",
          processo.finalidade || "",
          processo.baseLegalCode || "",
          processo.periodoRetencao || "",
          processo.posTermino || "",
          tenantId,
          companyId,
          processoId,
        ],
      );

      const relationTables = [
        "compartilhamentos",
        "processo_outros_agentes",
        "processo_dados",
        "processo_encarregados",
      ];

      for (const table of relationTables) {
        await connection.execute(
          `
            DELETE FROM ${table}
            WHERE tenant_id = ?
              AND processo_id = ?
          `,
          [
            tenantId,
            processoId,
          ],
        );
      }
    } else {
      await insertProcessoBase(
        connection,
        tenantId,
        companyId,
        processoId,
        processo,
      );
    }

    await insertProcessoRelations(
      connection,
      tenantId,
      processoId,
      processo,
    );

    await connection.commit();

    const processos = await listProcessos(
      db,
      tenantId,
      companyId,
    );

    return (
      processos.find(
        (item) => item.id === processoId,
      ) ?? null
    );
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export async function deleteProcesso(
  db,
  tenantId,
  companyId,
  id,
) {
  const result = await execute(
    db,
    `
      DELETE FROM processos
      WHERE tenant_id = ?
        AND company_id = ?
        AND id = ?
    `,
    [
      tenantId,
      companyId,
      id,
    ],
  );

  return result.affectedRows > 0;
}

async function insertProcessoBase(
  connection,
  tenantId,
  companyId,
  processoId,
  processo,
) {
  await connection.execute(
    `
      INSERT INTO processos (
        tenant_id,
        company_id,
        id,
        codigo,
        nome,
        data_criacao,
        data_revisao,
        tipo_agente_principal,
        observacoes_agentes,
        fluxo_descricao,
        origem_coleta,
        origem_descricao,
        armazenamento,
        finalidade,
        base_legal_code,
        periodo_retencao,
        pos_termino
      )
      VALUES (
        ?, ?, ?, ?, ?, ?, ?, ?, ?,
        ?, ?, ?, ?, ?, ?, ?, ?
      )
    `,
    [
      tenantId,
      companyId,
      processoId,
      processo.codigo,
      processo.nome,
      processo.dataCriacao || "",
      processo.dataRevisao || "",
      processo.tipoAgentePrincipal,
      processo.observacoesAgentes || "",
      processo.fluxoDescricao || "",
      processo.origemColeta,
      processo.origemDescricao || "",
      processo.armazenamento || "",
      processo.finalidade || "",
      processo.baseLegalCode || "",
      processo.periodoRetencao || "",
      processo.posTermino || "",
    ],
  );
}

async function insertProcessoRelations(
  connection,
  tenantId,
  processoId,
  processo,
) {
  for (
    const encarregadoId
    of processo.encarregadosIds || []
  ) {
    await connection.execute(
      `
        INSERT INTO processo_encarregados (
          tenant_id,
          processo_id,
          encarregado_id
        )
        VALUES (?, ?, ?)
      `,
      [
        tenantId,
        processoId,
        encarregadoId,
      ],
    );
  }

  for (
    const dadoId
    of processo.dadosTratados || []
  ) {
    await connection.execute(
      `
        INSERT INTO processo_dados (
          tenant_id,
          processo_id,
          dado_id
        )
        VALUES (?, ?, ?)
      `,
      [
        tenantId,
        processoId,
        dadoId,
      ],
    );
  }

  for (
    const outro
    of processo.outrosAgentes || []
  ) {
    await connection.execute(
      `
        INSERT INTO processo_outros_agentes (
          tenant_id,
          processo_id,
          agente_id,
          tipo
        )
        VALUES (?, ?, ?, ?)
      `,
      [
        tenantId,
        processoId,
        outro.agenteId,
        outro.tipo,
      ],
    );
  }

  for (
    const compartilhamento
    of processo.compartilhamentos || []
  ) {
    await connection.execute(
      `
        INSERT INTO compartilhamentos (
          tenant_id,
          processo_id,
          id,
          agente_id,
          sensivel,
          base_legal_code,
          base_legal_sensivel_code
        )
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `,
      [
        tenantId,
        processoId,
        compartilhamento.id || uid("sh"),
        compartilhamento.agenteId,
        compartilhamento.sensivel ? 1 : 0,
        compartilhamento.baseLegalCode || "",
        compartilhamento.baseLegalSensivelCode || "",
      ],
    );
  }
}
