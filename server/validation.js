export const BASES_GERAIS = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"];
export const BASES_SENSIVEIS = ["XI-I", "XI-IIa", "XI-IIb", "XI-IIc", "XI-IId", "XI-IIe", "XI-IIf", "XI-IIg"];
export const ORIGENS = ["1 - Titular", "2 - Outras Fontes"];
export const POS_TERMINO = ["Eliminação", "Anonimização", "Armazenamento contínuo", "Não se aplica"];
const POS_TERMINO_ALIASES = { "Armazenamento continua": "Armazenamento contínuo" };
export const TIPOS_DADO = ["1 - Geral (art. 7º)", "2 - Sensível (art. 11)", "3 - Criança/Adolescente (art. 14)"];
export const TIPOS_AGENTE = ["Controlador", "Operador"];
export const STATUS_OPERACIONAIS = ["Ativo / liberado", "Em cadastro", "Inativo"];
export const TIPOS_PESSOA = ["Jurídica", "Física"];
export const MODELOS_CONTRATANTE = ["DPO Hub", "Consultoria", "Interno"];
export const ENQUADRAMENTOS_LGPD = ["Direito Privado", "Direito Público", "Terceiro Setor"];
export const TIPOS_BASE_CUSTOM = ["Pessoal geral", "Pessoal sensível"];

export const COMPANY_EXTENSION_DEFAULTS = {
  statusOperacional: "Ativo / liberado",
  tipoPessoa: "Jurídica",
  modelo: "DPO Hub",
  nomeFantasia: "",
  enquadramentoLgpd: "Direito Privado",
  cep: "",
  bairro: "",
  logradouro: "",
  numero: "",
  cidade: "",
  uf: "",
  telefoneComercial: "",
  celularWhats: "",
  emailOperacional: "",
  gestorResponsavel: "",
  emailLogin: "",
  foneCelularMaster: "",
};

const companyExtensionKeys = Object.keys(COMPANY_EXTENSION_DEFAULTS);

export function validateImportedData(input) {
  const errors = [];
  const isPlainObject = (value) => value && typeof value === "object" && !Array.isArray(value);
  const stringValue = (value, path, required = true) => {
    if (typeof value === "string") return value;
    if (!required && value == null) return "";
    errors.push(`${path} deve ser texto.`);
    return "";
  };
  const stringArray = (value, path) => {
    if (!Array.isArray(value)) {
      errors.push(`${path} deve ser uma lista.`);
      return [];
    }
    return value.map((item, index) => stringValue(item, `${path}[${index}]`));
  };
  const validateUniqueId = (item, path, seen) => {
    const id = stringValue(item?.id, `${path}.id`);
    if (id && seen.has(id)) errors.push(`${path}.id duplicado: ${id}.`);
    if (id) seen.add(id);
    return id;
  };

  if (!isPlainObject(input)) return { ok: false, errors: ["O arquivo deve conter um objeto JSON na raiz."] };
  if (!Array.isArray(input.catalogoDados)) errors.push("catalogoDados deve ser uma lista.");
  if (!Array.isArray(input.companies)) errors.push("companies deve ser uma lista.");
  if (errors.length) return { ok: false, errors };

  const tiposAgente = input.tiposAgente == null ? [...TIPOS_AGENTE] : stringArray(input.tiposAgente, "tiposAgente")
    .map((tipo) => tipo.trim())
    .filter(Boolean);
  TIPOS_AGENTE.forEach((tipo) => {
    if (!tiposAgente.includes(tipo)) tiposAgente.unshift(tipo);
  });
  const tipoAgenteSet = new Set(tiposAgente);

  const basesLegaisCustom = input.basesLegaisCustom == null ? [] : (Array.isArray(input.basesLegaisCustom)
    ? input.basesLegaisCustom.map((base, index) => {
      const path = `basesLegaisCustom[${index}]`;
      if (!isPlainObject(base)) {
        errors.push(`${path} deve ser um objeto.`);
        return null;
      }
      const tipoDado = stringValue(base.tipoDado, `${path}.tipoDado`);
      if (tipoDado && !TIPOS_BASE_CUSTOM.includes(tipoDado)) errors.push(`${path}.tipoDado inválido: ${tipoDado}.`);
      return {
        id: stringValue(base.id, `${path}.id`, false) || `bl_${index + 1}`,
        tipoDado,
        nome: stringValue(base.nome, `${path}.nome`),
        artigo: stringValue(base.artigo, `${path}.artigo`, false),
        inciso: stringValue(base.inciso, `${path}.inciso`, false),
        paragrafo: stringValue(base.paragrafo, `${path}.paragrafo`, false),
        alinea: stringValue(base.alinea, `${path}.alinea`, false),
        texto: stringValue(base.texto, `${path}.texto`, false),
      };
    }).filter(Boolean)
    : (errors.push("basesLegaisCustom deve ser uma lista."), []));
  const baseLegalCodes = new Set(BASES_GERAIS);
  const baseSensivelCodes = new Set(BASES_SENSIVEIS);
  basesLegaisCustom.forEach((base) => {
    if (base.tipoDado === TIPOS_BASE_CUSTOM[1]) baseSensivelCodes.add(base.id);
    else baseLegalCodes.add(base.id);
  });

  const catalogIds = new Set();
  const catalogoDados = input.catalogoDados.map((item, index) => {
    const path = `catalogoDados[${index}]`;
    if (!isPlainObject(item)) {
      errors.push(`${path} deve ser um objeto.`);
      return null;
    }
    const id = validateUniqueId(item, path, catalogIds);
    const descricao = stringValue(item.descricao, `${path}.descricao`);
    const tipo = stringValue(item.tipo, `${path}.tipo`);
    if (tipo && !TIPOS_DADO.includes(tipo)) errors.push(`${path}.tipo inválido: ${tipo}.`);
    return {
      id,
      descricao,
      tipo,
      grupo: stringValue(item.grupo, `${path}.grupo`, false),
      exemplos: stringValue(item.exemplos, `${path}.exemplos`, false),
    };
  }).filter(Boolean);

  const companyIds = new Set();
  const companies = input.companies.map((company, cIndex) => {
    const cPath = `companies[${cIndex}]`;
    if (!isPlainObject(company)) {
      errors.push(`${cPath} deve ser um objeto.`);
      return null;
    }
    const id = validateUniqueId(company, cPath, companyIds);
    const razaoSocial = stringValue(company.razaoSocial, `${cPath}.razaoSocial`);
    const cnpj = stringValue(company.cnpj, `${cPath}.cnpj`, false);
    const endereco = stringValue(company.endereco, `${cPath}.endereco`, false);
    const tipo = stringValue(company.tipo, `${cPath}.tipo`);
    if (tipo && !tipoAgenteSet.has(tipo)) errors.push(`${cPath}.tipo inválido: ${tipo}.`);
    const companyExtensions = {};
    companyExtensionKeys.forEach((key) => {
      companyExtensions[key] = company[key] == null
        ? COMPANY_EXTENSION_DEFAULTS[key]
        : stringValue(company[key], `${cPath}.${key}`, false);
    });
    if (companyExtensions.statusOperacional && !STATUS_OPERACIONAIS.includes(companyExtensions.statusOperacional)) errors.push(`${cPath}.statusOperacional inválido: ${companyExtensions.statusOperacional}.`);
    if (companyExtensions.tipoPessoa && !TIPOS_PESSOA.includes(companyExtensions.tipoPessoa)) errors.push(`${cPath}.tipoPessoa inválido: ${companyExtensions.tipoPessoa}.`);
    if (companyExtensions.modelo && !MODELOS_CONTRATANTE.includes(companyExtensions.modelo)) errors.push(`${cPath}.modelo inválido: ${companyExtensions.modelo}.`);
    if (companyExtensions.enquadramentoLgpd && !ENQUADRAMENTOS_LGPD.includes(companyExtensions.enquadramentoLgpd)) errors.push(`${cPath}.enquadramentoLgpd inválido: ${companyExtensions.enquadramentoLgpd}.`);
    if (!Array.isArray(company.encarregados)) errors.push(`${cPath}.encarregados deve ser uma lista.`);
    if (!Array.isArray(company.agentes)) errors.push(`${cPath}.agentes deve ser uma lista.`);
    if (!Array.isArray(company.processos)) errors.push(`${cPath}.processos deve ser uma lista.`);

    const encarregadoIds = new Set();
    const encarregados = Array.isArray(company.encarregados) ? company.encarregados.map((enc, eIndex) => {
      const path = `${cPath}.encarregados[${eIndex}]`;
      if (!isPlainObject(enc)) {
        errors.push(`${path} deve ser um objeto.`);
        return null;
      }
      return {
        id: validateUniqueId(enc, path, encarregadoIds),
        nome: stringValue(enc.nome, `${path}.nome`, false),
        telefone: stringValue(enc.telefone, `${path}.telefone`, false),
        email: stringValue(enc.email, `${path}.email`, false),
        cpf: stringValue(enc.cpf, `${path}.cpf`, false),
      };
    }).filter(Boolean) : [];

    const agenteIds = new Set();
    const agentes = Array.isArray(company.agentes) ? company.agentes.map((ag, aIndex) => {
      const path = `${cPath}.agentes[${aIndex}]`;
      if (!isPlainObject(ag)) {
        errors.push(`${path} deve ser um objeto.`);
        return null;
      }
      return {
        id: validateUniqueId(ag, path, agenteIds),
        nome: stringValue(ag.nome, `${path}.nome`, false),
        cnpj: stringValue(ag.cnpj, `${path}.cnpj`, false),
        contato: stringValue(ag.contato, `${path}.contato`, false),
      };
    }).filter(Boolean) : [];

    const processoIds = new Set();
    const processos = Array.isArray(company.processos) ? company.processos.map((p, pIndex) => {
      const path = `${cPath}.processos[${pIndex}]`;
      if (!isPlainObject(p)) {
        errors.push(`${path} deve ser um objeto.`);
        return null;
      }
      if (typeof p.codigo !== "number" || !Number.isFinite(p.codigo)) errors.push(`${path}.codigo deve ser número.`);
      const tipoAgentePrincipal = stringValue(p.tipoAgentePrincipal, `${path}.tipoAgentePrincipal`);
      if (tipoAgentePrincipal && !tipoAgenteSet.has(tipoAgentePrincipal)) errors.push(`${path}.tipoAgentePrincipal inválido: ${tipoAgentePrincipal}.`);
      const origemColeta = stringValue(p.origemColeta, `${path}.origemColeta`);
      if (origemColeta && !ORIGENS.includes(origemColeta)) errors.push(`${path}.origemColeta inválida: ${origemColeta}.`);
      const baseLegalCode = stringValue(p.baseLegalCode, `${path}.baseLegalCode`, false);
      if (baseLegalCode && !baseLegalCodes.has(baseLegalCode)) errors.push(`${path}.baseLegalCode inválido: ${baseLegalCode}.`);
      const posTerminoRaw = stringValue(p.posTermino, `${path}.posTermino`);
      const posTermino = POS_TERMINO_ALIASES[posTerminoRaw] || posTerminoRaw;
      if (posTermino && !POS_TERMINO.includes(posTermino)) errors.push(`${path}.posTermino inválido: ${posTermino}.`);
      const encarregadosIds = stringArray(p.encarregadosIds, `${path}.encarregadosIds`);
      encarregadosIds.forEach((encId) => encId && !encarregadoIds.has(encId) && errors.push(`${path}.encarregadosIds referência encarregado inexistente: ${encId}.`));
      const dadosTratados = stringArray(p.dadosTratados, `${path}.dadosTratados`);
      dadosTratados.forEach((dadoId) => dadoId && !catalogIds.has(dadoId) && errors.push(`${path}.dadosTratados referência dado inexistente: ${dadoId}.`));

      const outrosAgentes = Array.isArray(p.outrosAgentes) ? p.outrosAgentes.map((outro, oIndex) => {
        const oPath = `${path}.outrosAgentes[${oIndex}]`;
        if (!isPlainObject(outro)) {
          errors.push(`${oPath} deve ser um objeto.`);
          return null;
        }
        const agenteId = stringValue(outro.agenteId, `${oPath}.agenteId`, false);
        const outroTipo = stringValue(outro.tipo, `${oPath}.tipo`);
        if (agenteId && !agenteIds.has(agenteId)) errors.push(`${oPath}.agenteId referência agente inexistente: ${agenteId}.`);
        if (outroTipo && !tipoAgenteSet.has(outroTipo)) errors.push(`${oPath}.tipo inválido: ${outroTipo}.`);
        return { agenteId, tipo: outroTipo };
      }).filter(Boolean) : (errors.push(`${path}.outrosAgentes deve ser uma lista.`), []);

      const compartilhamentos = Array.isArray(p.compartilhamentos) ? p.compartilhamentos.map((comp, shIndex) => {
        const shPath = `${path}.compartilhamentos[${shIndex}]`;
        if (!isPlainObject(comp)) {
          errors.push(`${shPath} deve ser um objeto.`);
          return null;
        }
        const agenteId = stringValue(comp.agenteId, `${shPath}.agenteId`, false);
        let sensivel = comp.sensivel;
        if (typeof sensivel === "boolean") sensivel = sensivel ? "Sim" : "Não";
        sensivel = stringValue(sensivel, `${shPath}.sensivel`);
        const compBaseLegalCode = stringValue(comp.baseLegalCode, `${shPath}.baseLegalCode`, false);
        const baseLegalSensivelCode = stringValue(comp.baseLegalSensivelCode, `${shPath}.baseLegalSensivelCode`, false);
        if (agenteId && !agenteIds.has(agenteId)) errors.push(`${shPath}.agenteId referência agente inexistente: ${agenteId}.`);
        if (sensivel && !["Sim", "Não"].includes(sensivel)) errors.push(`${shPath}.sensivel deve ser "Sim" ou "Não".`);
        if (compBaseLegalCode && !baseLegalCodes.has(compBaseLegalCode)) errors.push(`${shPath}.baseLegalCode inválido: ${compBaseLegalCode}.`);
        if (baseLegalSensivelCode && !baseSensivelCodes.has(baseLegalSensivelCode)) errors.push(`${shPath}.baseLegalSensivelCode inválido: ${baseLegalSensivelCode}.`);
        return { id: stringValue(comp.id, `${shPath}.id`, false), agenteId, sensivel, baseLegalCode: compBaseLegalCode, baseLegalSensivelCode };
      }).filter(Boolean) : (errors.push(`${path}.compartilhamentos deve ser uma lista.`), []);

      return {
        id: validateUniqueId(p, path, processoIds),
        codigo: p.codigo,
        nome: stringValue(p.nome, `${path}.nome`),
        dataCriacao: stringValue(p.dataCriacao, `${path}.dataCriacao`, false),
        dataRevisao: stringValue(p.dataRevisao, `${path}.dataRevisao`, false),
        tipoAgentePrincipal,
        encarregadosIds,
        outrosAgentes,
        observacoesAgentes: stringValue(p.observacoesAgentes, `${path}.observacoesAgentes`, false),
        fluxoDescricao: stringValue(p.fluxoDescricao, `${path}.fluxoDescricao`, false),
        dadosTratados,
        origemColeta,
        origemDescricao: stringValue(p.origemDescricao, `${path}.origemDescricao`, false),
        armazenamento: stringValue(p.armazenamento, `${path}.armazenamento`, false),
        finalidade: stringValue(p.finalidade, `${path}.finalidade`, false),
        baseLegalCode,
        periodoRetencao: stringValue(p.periodoRetencao, `${path}.periodoRetencao`, false),
        posTermino,
        compartilhamentos,
      };
    }).filter(Boolean) : [];

    return { id, razaoSocial, cnpj, endereco, tipo, ...companyExtensions, encarregados, agentes, processos };
  }).filter(Boolean);

  return errors.length ? { ok: false, errors } : { ok: true, data: { companies, catalogoDados, basesLegaisCustom, tiposAgente } };
}

export function validateCompanyInput(input) {
  const result = validateImportedData({ catalogoDados: [], companies: [{ ...input, encarregados: [], agentes: [], processos: [] }] });
  if (!result.ok) return { ok: false, errors: result.errors.map((e) => e.replace("companies[0].", "")) };
  return { ok: true, data: result.data.companies[0] };
}

export function validateCatalogInput(input) {
  const result = validateImportedData({ catalogoDados: [input], companies: [] });
  if (!result.ok) return { ok: false, errors: result.errors.map((e) => e.replace("catalogoDados[0].", "")) };
  return { ok: true, data: result.data.catalogoDados[0] };
}

export function validateEncarregadoInput(input) {
  const result = validateImportedData({
    catalogoDados: [],
    companies: [{
      id: "c_tmp", razaoSocial: "Empresa", cnpj: "", endereco: "", tipo: "Controlador",
      encarregados: [input], agentes: [], processos: [],
    }],
  });
  if (!result.ok) return { ok: false, errors: result.errors.map((e) => e.replace("companies[0].encarregados[0].", "")) };
  return { ok: true, data: result.data.companies[0].encarregados[0] };
}

export function validateAgenteInput(input) {
  const result = validateImportedData({
    catalogoDados: [],
    companies: [{
      id: "c_tmp", razaoSocial: "Empresa", cnpj: "", endereco: "", tipo: "Controlador",
      encarregados: [], agentes: [input], processos: [],
    }],
  });
  if (!result.ok) return { ok: false, errors: result.errors.map((e) => e.replace("companies[0].agentes[0].", "")) };
  return { ok: true, data: result.data.companies[0].agentes[0] };
}

export function validateProcessoInput(input, companyContext) {
  const result = validateImportedData({
    catalogoDados: companyContext.catalogoDados,
    basesLegaisCustom: companyContext.basesLegaisCustom || [],
    tiposAgente: companyContext.tiposAgente || TIPOS_AGENTE,
    companies: [{
      ...companyContext.company,
      processos: [input],
    }],
  });
  if (!result.ok) return { ok: false, errors: result.errors.map((e) => e.replace("companies[0].processos[0].", "")) };
  return { ok: true, data: result.data.companies[0].processos[0] };
}
