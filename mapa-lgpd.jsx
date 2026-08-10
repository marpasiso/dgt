import { useState, useEffect, useRef, useMemo } from "react";
import {
  Building2, Users, FileText, Database, ShieldCheck, ChevronDown, ChevronRight,
  Plus, Trash2, Pencil, X, Printer, Search, AlertTriangle, CheckCircle2,
  ScrollText, ArrowLeft, Save, BookOpen, Landmark, Share2, Download, Upload,
  LayoutGrid, Folder, Info, Fingerprint, Menu
} from "lucide-react";

/* ------------------------------------------------------------------ */
/* Reference data — extracted from LGPD (Lei 13.709/2018)              */
/* ------------------------------------------------------------------ */

const BASES_GERAIS = [
  { code: "I", label: "Consentimento", text: "LGPD art. 7º, I - mediante o fornecimento de consentimento pelo titular;" },
  { code: "II", label: "Cumprimento de Obrigação Legal", text: "LGPD art. 7º, II - para o cumprimento de obrigação legal ou regulatória pelo controlador;" },
  { code: "III", label: "Pela Administração Pública", text: "LGPD art. 7º, III - pela administração pública, para o tratamento e uso compartilhado de dados necessários à execução de políticas públicas previstas em leis e regulamentos ou respaldadas em contratos, convênios ou instrumentos congêneres;" },
  { code: "IV", label: "Realização de Estudos", text: "LGPD art. 7º, IV - para a realização de estudos por órgão de pesquisa, garantida, sempre que possível, a anonimização dos dados pessoais;" },
  { code: "V", label: "Execução de Contrato", text: "LGPD art. 7º, V - quando necessário para a execução de contrato ou de procedimentos preliminares relacionados a contrato do qual seja parte o titular;" },
  { code: "VI", label: "Exercício Regular de Direitos", text: "LGPD art. 7º, VI - para o exercício regular de direitos em processo judicial, administrativo ou arbitral;" },
  { code: "VII", label: "Proteção da Vida", text: "LGPD art. 7º, VII - para a proteção da vida ou da incolumidade física do titular ou de terceiro;" },
  { code: "VIII", label: "Tutela da Saúde", text: "LGPD art. 7º, VIII - para a tutela da saúde, exclusivamente, em procedimento realizado por profissionais de saúde, serviços de saúde ou autoridade sanitária;" },
  { code: "IX", label: "Legítimo Interesse", text: "LGPD art. 7º, IX - quando necessário para atender aos interesses legítimos do controlador ou de terceiro;" },
  { code: "X", label: "Proteção do Crédito", text: "LGPD art. 7º, X - para a proteção do crédito, inclusive quanto ao disposto na legislação pertinente." },
];

const BASES_SENSIVEIS = [
  { code: "XI-I", label: "Consentimento (dado sensível)", text: "LGPD art. 11, I - quando o titular ou seu responsável legal consentir, de forma específica e destacada, para finalidades específicas;" },
  { code: "XI-IIa", label: "Obrigação Legal (dado sensível)", text: "LGPD art. 11, II, a) cumprimento de obrigação legal ou regulatória pelo controlador;" },
  { code: "XI-IIb", label: "Adm. Pública (dado sensível)", text: "LGPD art. 11, II, b) tratamento compartilhado de dados necessários à execução, pela administração pública, de políticas públicas previstas em leis ou regulamentos;" },
  { code: "XI-IIc", label: "Realização de Estudos (dado sensível)", text: "LGPD art. 11, II, c) realização de estudos por órgão de pesquisa, garantida, sempre que possível, a anonimização dos dados pessoais sensíveis;" },
  { code: "XI-IId", label: "Exercício Regular de Direitos (dado sensível)", text: "LGPD art. 11, II, d) exercício regular de direitos, inclusive em contrato e em processo judicial, administrativo e arbitral;" },
  { code: "XI-IIe", label: "Proteção da Vida (dado sensível)", text: "LGPD art. 11, II, e) proteção da vida ou da incolumidade física do titular ou de terceiro;" },
  { code: "XI-IIf", label: "Tutela da Saúde (dado sensível)", text: "LGPD art. 11, II, f) tutela da saúde, exclusivamente, em procedimento realizado por profissionais de saúde, serviços de saúde ou autoridade sanitária;" },
  { code: "XI-IIg", label: "Prevenção à Fraude e Segurança", text: "LGPD art. 11, II, g) garantia da prevenção à fraude e à segurança do titular, nos processos de identificação e autenticação de cadastro em sistemas eletrônicos;" },
];

const BASE_CRIANCA = { code: "14-1", label: "Consentimento dos pais/responsável", text: "LGPD art. 14, § 1º - consentimento específico e em destaque dado por pelo menos um dos pais ou pelo responsável legal." };

const ORIGENS = ["1 - Titular", "2 - Outras Fontes"];
const POS_TERMINO = ["Eliminação", "Anonimização", "Armazenamento contínuo", "Não se aplica"];
const POS_TERMINO_ALIASES = { "Armazenamento continua": "Armazenamento contínuo" };
const TIPOS_DADO = ["1 - Geral (art. 7º)", "2 - Sensível (art. 11)", "3 - Criança/Adolescente (art. 14)"];
const TIPOS_AGENTE = ["Controlador", "Operador"];
const TIPO_AGENTE_ALIASES = { Operator: "Operador" };
const STATUS_OPERACIONAIS = ["Ativo / liberado", "Em cadastro", "Inativo"];
const TIPOS_PESSOA = ["Jurídica", "Física"];
const MODELOS_CONTRATANTE = ["DPO Hub", "Consultoria", "Interno"];
const ENQUADRAMENTOS_LGPD = ["Direito Privado", "Direito Público", "Terceiro Setor"];
const GRUPOS_DADOS = ["Grupo 1: Dados Comuns (Gerais)", "Grupo 2: Dados Sensíveis", "Grupo 3: Crian?a/Adolescente"];
const TIPOS_BASE_CUSTOM = ["Pessoal geral", "Pessoal sensível"];

const COMPANY_EXTENSION_DEFAULTS = {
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

const CATALOGO_SEED = [
  "Nome", "CPF", "Matrícula do Trabalhador na Empresa", "(NIS) PIS/PASEP/INSS", "Nacionalidade",
  "País de nascimento", "Nome do Pai", "Data de Nascimento", "Local de nascimento",
  "Município de nascimento", "Estado civil", "Sexo", "Endereço", "Número", "Complemento",
  "Bairro", "Cidade", "CEP", "País", "Informações da CTPS", "Informações do Documento de Identificação",
  "Telefone Fixo", "Telefone Móvel", "E-mail principal", "E-mail secundário", "Grau de instrução",
  "Informações bancárias", "Nome de dependente (se houver)", "CPF de dependente (se houver)",
  "Data de Admissão", "Remuneração e periodicidade do pagamento", "Cargo/função", "Local do trabalho",
  "Jornada de trabalho", "Informações sobre FGTS", "Título de eleitor",
  "Certidão de alistamento Militar/Reservista", "Certidão de casamento", "Nome da mãe",
].map((d, i) => ({ id: "d" + (i + 1), descricao: d, tipo: TIPOS_DADO[0] }));

const CATALOGO_SENSIVEL_SEED = [
  "Raça", "Informação sobre deficiência", "Filiação sindical", "Exames admissionais",
  "Exames demissionais", "Atestado médico", "Carteira de vacinação", "Dado biométrico",
  "Orientação sexual", "Convicção religiosa", "Opinião política", "Dado genético",
].map((d, i) => ({ id: "ds" + (i + 1), descricao: d, tipo: TIPOS_DADO[1] }));

const CATALOGO_INICIAL = [...CATALOGO_SEED, ...CATALOGO_SENSIVEL_SEED];

/* ------------------------------------------------------------------ */
/* Seed company - fictitious example data for local first use           */
/* ------------------------------------------------------------------ */

function dadoIdByName(name) {
  const found = CATALOGO_INICIAL.find((d) => d.descricao === name);
  return found ? found.id : null;
}

function seedData() {
  const enc1 = { id: "enc1", nome: "Pessoa Exemplo Fictícia", telefone: "(00) 90000-0000", email: "dpo@example.invalid", cpf: "000.000.000-00" };
  const ag1 = { id: "ag1", nome: "Operador Exemplo Fictício LTDA", cnpj: "00.000.000/0000-00", contato: "(00) 90000-0001" };
  const ag2 = { id: "ag2", nome: "Órgão Público Exemplo Fictício", cnpj: "00.000.000/0000-00", contato: "contato.example.invalid" };
  const ag3 = { id: "ag3", nome: "Autoridade Exemplo Fictícia", cnpj: "00.000.000/0000-00", contato: "portal.example.invalid" };
  const ag4 = { id: "ag4", nome: "Instituição Financeira Exemplo Fictícia", cnpj: "00.000.000/0000-00", contato: "_" };
  const ag5 = { id: "ag5", nome: "Clínica Exemplo Fictícia", cnpj: "_", contato: "_" };
  const ag6 = { id: "ag6", nome: "Banco Exemplo Fictício", cnpj: "00.000.000/0000-00", contato: "_" };

  const company = {
    id: "c1",
    razaoSocial: "Empresa Exemplo Fictícia Ltda",
    cnpj: "00.000.000/0000-00",
    endereco: "Rua Exemplo Fictícia, 100, Centro, Cidade Exemplo (UF)",
    tipo: "Controlador",
    ...COMPANY_EXTENSION_DEFAULTS,
    nomeFantasia: "Empresa Fictícia",
    cep: "00000-000",
    bairro: "Bairro Exemplo",
    logradouro: "Rua Exemplo Fictícia",
    numero: "100",
    cidade: "Cidade Exemplo",
    uf: "UF",
    telefoneComercial: "(00) 3000-0000",
    celularWhats: "(00) 90000-0000",
    emailOperacional: "operacional@example.invalid",
    gestorResponsavel: "Gestor Exemplo Fictício",
    emailLogin: "master@example.invalid",
    foneCelularMaster: "(00) 90000-0002",
    encarregados: [enc1],
    agentes: [ag1, ag2, ag3, ag4, ag5, ag6],
    processos: [
      {
        id: "p1", codigo: 1, nome: "Admissão",
        dataCriacao: "2022-07-20", dataRevisao: "2022-07-20",
        tipoAgentePrincipal: "Controlador",
        encarregadosIds: ["enc1"],
        outrosAgentes: [{ agenteId: "ag1", tipo: "Operador" }],
        observacoesAgentes: "1 - Escritório de Contabilidade",
        fluxoDescricao: "O Fluxo está disponibilizado no Diagrama",
        dadosTratados: [
          "Nome", "CPF", "Data de Nascimento", "Estado civil", "Nacionalidade", "Sexo",
          "Local de nascimento", "Município de nascimento", "País", "Título de eleitor",
          "Certidão de alistamento Militar/Reservista", "Certidão de casamento", "Nome da mãe",
          "Nome do Pai", "Nome de dependente (se houver)", "CPF de dependente (se houver)",
          "Informações da CTPS", "Informações do Documento de Identificação",
          "(NIS) PIS/PASEP/INSS", "Informações sobre FGTS", "Grau de instrução",
          "Jornada de trabalho", "Cargo/função", "Local do trabalho",
          "Matrícula do Trabalhador na Empresa", "Remuneração e periodicidade do pagamento",
          "Data de Admissão", "E-mail principal", "E-mail secundário", "Telefone Móvel",
          "Telefone Fixo", "CEP", "Cidade", "Complemento", "Bairro", "Número", "Endereço",
        ].map(dadoIdByName).filter(Boolean),
        origemColeta: "1 - Titular", origemDescricao: "",
        armazenamento: "Cópias Digitais e informações no Sistema do Escritório de Contabilidade",
        finalidade: "Cadastro do Funcionário, informação ao E-social (Ministério da Economia); elaboração do contrato de trabalho",
        baseLegalCode: "II",
        periodoRetencao: "Ver Tabela no Anexo I",
        posTermino: "Eliminação",
        compartilhamentos: [
          { id: "sh1", agenteId: "ag3", sensivel: "Não", baseLegalCode: "II", baseLegalSensivelCode: "" },
        ],
      },
      {
        id: "p2", codigo: 2, nome: "Exame Admissional (ASO)",
        dataCriacao: "2022-07-22", dataRevisao: "2022-07-22",
        tipoAgentePrincipal: "Controlador",
        encarregadosIds: ["enc1"],
        outrosAgentes: [{ agenteId: "ag5", tipo: "Operador" }, { agenteId: "ag1", tipo: "Operador" }],
        observacoesAgentes: "As informações sobre a Clínica Médica que o(a) encarregado(a) deve realizar o exame são informadas no momento da contratação",
        fluxoDescricao: "O Fluxo está disponibilizado no Diagrama",
        dadosTratados: [
          "Bairro", "CEP", "Cidade", "CPF", "Data de Admissão", "Data de Nascimento", "Endereço",
          "Local de nascimento", "Local do trabalho", "Matrícula do Trabalhador na Empresa",
          "Nacionalidade", "Nome", "Sexo", "Telefone Fixo", "Telefone Móvel",
          "Exames admissionais", "Informação sobre deficiência", "Raça", "Carteira de vacinação",
        ].map(dadoIdByName).filter(Boolean),
        origemColeta: "2 - Outras Fontes", origemDescricao: "Clínica Médica",
        armazenamento: "Arquivo no escritório de contabilidade",
        finalidade: "Cumprimento da obrigação de realização dos exames para verificação da aptidão do(a) colaborador(a)",
        baseLegalCode: "II",
        periodoRetencao: "Ver Tabela no Anexo I",
        posTermino: "Eliminação",
        compartilhamentos: [
          { id: "sh2", agenteId: "ag2", sensivel: "Sim", baseLegalCode: "II", baseLegalSensivelCode: "XI-IIa" },
          { id: "sh3", agenteId: "ag3", sensivel: "Sim", baseLegalCode: "II", baseLegalSensivelCode: "XI-IIa" },
        ],
      },
      {
        id: "p3", codigo: 3, nome: "Processamento de Férias",
        dataCriacao: "2022-07-26", dataRevisao: "2022-07-26",
        tipoAgentePrincipal: "Controlador",
        encarregadosIds: ["enc1"],
        outrosAgentes: [{ agenteId: "ag1", tipo: "Operador" }],
        observacoesAgentes: "Escritório de Contabilidade",
        fluxoDescricao: "O Fluxo está disponibilizado no Diagrama",
        dadosTratados: [
          "(NIS) PIS/PASEP/INSS", "Cargo/função", "CPF", "Data de Admissão", "Data de Nascimento",
          "Informações da CTPS", "Informações sobre FGTS", "Jornada de trabalho", "Local do trabalho",
          "Matrícula do Trabalhador na Empresa", "Nome", "Remuneração e periodicidade do pagamento",
        ].map(dadoIdByName).filter(Boolean),
        origemColeta: "1 - Titular", origemDescricao: "",
        armazenamento: "Arquivo no escritório de contabilidade",
        finalidade: "Realizar o processamento das férias e o respectivo pagamento",
        baseLegalCode: "II",
        periodoRetencao: "Ver Tabela no Anexo I",
        posTermino: "Eliminação",
        compartilhamentos: [
          { id: "sh4", agenteId: "ag2", sensivel: "Sim", baseLegalCode: "II", baseLegalSensivelCode: "XI-IIa" },
          { id: "sh5", agenteId: "ag3", sensivel: "Sim", baseLegalCode: "II", baseLegalSensivelCode: "XI-IIa" },
          { id: "sh6", agenteId: "ag4", sensivel: "Não", baseLegalCode: "II", baseLegalSensivelCode: "" },
        ],
      },
    ],
  };

  return {
    companies: [company],
    catalogoDados: CATALOGO_INICIAL,
    basesLegaisCustom: [],
    tiposAgente: TIPOS_AGENTE,
  };
}

/* ------------------------------------------------------------------ */
/* Helpers                                                              */
/* ------------------------------------------------------------------ */

const uid = (p = "id") => p + "_" + Math.random().toString(36).slice(2, 10);
const todayISO = () => new Date().toISOString().slice(0, 10);
const STORAGE_KEY = "lgpd-data";
const API_BASE = "/api";

function normalizeTipoAgente(tipo) {
  return TIPO_AGENTE_ALIASES[tipo] || tipo || "Operador";
}

function uniqueTipoAgenteOptions(tiposAgente = []) {
  return [...new Set([...TIPOS_AGENTE, ...tiposAgente].map(normalizeTipoAgente).filter(Boolean))];
}

function validOutrosAgentes(items = [], agentes = []) {
  const agenteIds = new Set(agentes.map((agente) => agente.id));
  const seen = new Set();
  return items
    .map((item) => ({ ...item, tipo: normalizeTipoAgente(item.tipo) }))
    .filter((item) => {
      if (!item.agenteId || !agenteIds.has(item.agenteId) || seen.has(item.agenteId)) return false;
      seen.add(item.agenteId);
      return true;
    });
}

async function apiRequest(path, options = {}) {
  const method = options.method || "GET";
  const response = await fetch(`${API_BASE}${path}`, {
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...(method !== "GET" ? { "X-LGPD-CSRF": "1" } : {}),
      ...(options.headers || {}),
    },
    ...options,
  });
  const text = await response.text();
  const payload = text ? JSON.parse(text) : null;
  if (!response.ok) {
    const error = new Error(payload?.message || "Erro na API.");
    error.status = response.status;
    error.payload = payload;
    throw error;
  }
  return payload;
}

async function apiAvailable() {
  try {
    await apiRequest("/health", { method: "GET" });
    return true;
  } catch {
    return false;
  }
}

const storageAdapter = {
  async get(key) {
    if (window.storage?.get) return window.storage.get(key);
    const value = window.localStorage.getItem(key);
    return value ? { value } : null;
  },
  async set(key, value) {
    if (window.storage?.set) return window.storage.set(key, value);
    window.localStorage.setItem(key, value);
    return { value };
  },
};

function validateImportedData(input) {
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

  if (!isPlainObject(input)) {
    return { ok: false, errors: ["O arquivo deve conter um objeto JSON na raiz."] };
  }
  if (!Array.isArray(input.catalogoDados)) errors.push("catalogoDados deve ser uma lista.");
  if (!Array.isArray(input.companies)) errors.push("companies deve ser uma lista.");
  if (errors.length) return { ok: false, errors };

  const tiposAgente = input.tiposAgente == null ? [...TIPOS_AGENTE] : stringArray(input.tiposAgente, "tiposAgente")
    .map((tipo) => normalizeTipoAgente(tipo.trim()))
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
        id: stringValue(base.id, `${path}.id`, false) || uid("bl"),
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
  const baseLegalCodes = new Set(BASES_GERAIS.map((b) => b.code));
  const baseSensivelCodes = new Set(BASES_SENSIVEIS.map((b) => b.code));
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
    const tipo = normalizeTipoAgente(stringValue(company.tipo, `${cPath}.tipo`));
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
      const codigo = p.codigo;
      if (typeof codigo !== "number" || !Number.isFinite(codigo)) errors.push(`${path}.codigo deve ser número.`);
      const tipoAgentePrincipal = normalizeTipoAgente(stringValue(p.tipoAgentePrincipal, `${path}.tipoAgentePrincipal`));
      if (tipoAgentePrincipal && !tipoAgenteSet.has(tipoAgentePrincipal)) errors.push(`${path}.tipoAgentePrincipal inválido: ${tipoAgentePrincipal}.`);
      const origemColeta = stringValue(p.origemColeta, `${path}.origemColeta`);
      if (origemColeta && !ORIGENS.includes(origemColeta)) errors.push(`${path}.origemColeta inválida: ${origemColeta}.`);
      const baseLegalCode = stringValue(p.baseLegalCode, `${path}.baseLegalCode`, false);
      if (baseLegalCode && !baseLegalCodes.has(baseLegalCode)) errors.push(`${path}.baseLegalCode inválido: ${baseLegalCode}.`);
      const posTerminoRaw = stringValue(p.posTermino, `${path}.posTermino`);
      const posTermino = POS_TERMINO_ALIASES[posTerminoRaw] || posTerminoRaw;
      if (posTermino && !POS_TERMINO.includes(posTermino)) errors.push(`${path}.posTermino inválido: ${posTermino}.`);

      const encarregadosIds = stringArray(p.encarregadosIds, `${path}.encarregadosIds`);
      encarregadosIds.forEach((encId) => {
        if (encId && !encarregadoIds.has(encId)) errors.push(`${path}.encarregadosIds referência encarregado inexistente: ${encId}.`);
      });

      const dadosTratados = stringArray(p.dadosTratados, `${path}.dadosTratados`);
      dadosTratados.forEach((dadoId) => {
        if (dadoId && !catalogIds.has(dadoId)) errors.push(`${path}.dadosTratados referência dado inexistente: ${dadoId}.`);
      });

      const outrosAgentes = Array.isArray(p.outrosAgentes) ? p.outrosAgentes.map((outro, oIndex) => {
        const oPath = `${path}.outrosAgentes[${oIndex}]`;
        if (!isPlainObject(outro)) {
          errors.push(`${oPath} deve ser um objeto.`);
          return null;
        }
        const agenteId = stringValue(outro.agenteId, `${oPath}.agenteId`, false);
        const outroTipo = normalizeTipoAgente(stringValue(outro.tipo, `${oPath}.tipo`));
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
        return {
          id: stringValue(comp.id, `${shPath}.id`, false) || uid("sh"),
          agenteId,
          sensivel,
          baseLegalCode: compBaseLegalCode,
          baseLegalSensivelCode,
        };
      }).filter(Boolean) : (errors.push(`${path}.compartilhamentos deve ser uma lista.`), []);

      return {
        id: validateUniqueId(p, path, processoIds),
        codigo,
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

const fmtDate = (iso) => {
  if (!iso) return "—";
  const [y, m, d] = iso.split("-");
  return d && m && y ? `${d}/${m}/${y}` : iso;
};

function customBaseLabel(base) {
  const detalhe = [base.artigo && `art. ${base.artigo}`, base.inciso && `inc. ${base.inciso}`, base.paragrafo && `§ ${base.paragrafo}`, base.alinea && `al. ${base.alinea}`]
    .filter(Boolean)
    .join(", ");
  return detalhe ? `${base.nome} (${detalhe})` : base.nome;
}

function baseLegalOptions(customBases = []) {
  const custom = customBases.filter((base) => base.tipoDado !== TIPOS_BASE_CUSTOM[1]).map((base) => ({
    code: base.id,
    label: customBaseLabel(base),
    text: base.texto,
  }));
  return [...BASES_GERAIS, ...custom];
}

function baseSensivelOptions(customBases = []) {
  const custom = customBases.filter((base) => base.tipoDado === TIPOS_BASE_CUSTOM[1]).map((base) => ({
    code: base.id,
    label: customBaseLabel(base),
    text: base.texto,
  }));
  return [...BASES_SENSIVEIS, ...custom];
}

function baseLegalText(code, customBases = []) {
  const b = BASES_GERAIS.find((x) => x.code === code);
  if (b) return b.text;
  const custom = customBases.find((x) => x.id === code);
  return custom ? custom.texto : "";
}
function baseSensivelText(code, customBases = []) {
  const b = BASES_SENSIVEIS.find((x) => x.code === code);
  if (b) return b.text;
  const custom = customBases.find((x) => x.id === code);
  return custom ? custom.texto : "";
}

function processoCompletude(p) {
  const checks = [
    p.nome, p.dataCriacao, p.encarregadosIds?.length, p.dadosTratados?.length,
    p.finalidade, p.baseLegalCode, p.armazenamento, p.periodoRetencao, p.posTermino, p.origemColeta,
  ];
  const filled = checks.filter(Boolean).length;
  return Math.round((filled / checks.length) * 100);
}

function processoTemSensivel(p, catalogo) {
  return (p.dadosTratados || []).some((id) => {
    const d = catalogo.find((c) => c.id === id);
    return d && d.tipo !== TIPOS_DADO[0];
  });
}

/* ------------------------------------------------------------------ */
/* Small UI atoms                                                       */
/* ------------------------------------------------------------------ */

function Field({ label, children, hint, required }) {
  return (
    <label className="field">
      <span className="field-label">
        {label}{required && <span className="req">*</span>}
      </span>
      {children}
      {hint && <span className="field-hint">{hint}</span>}
    </label>
  );
}

function TextInput({ icon: Icon, className = "", ...props }) {
  const input = <input {...props} className={"ti " + (className || "")} />;
  if (!Icon) return input;
  return (
    <span className="input-shell">
      <Icon size={16} className="input-icon" />
      {input}
    </span>
  );
}
function TextArea(props) {
  return <textarea {...props} className={"ta " + (props.className || "")} />;
}
function Select({ children, ...props }) {
  return (
    <div className="sel-wrap">
      <select {...props} className={"sel " + (props.className || "")}>{children}</select>
      <ChevronDown size={14} className="sel-caret" />
    </div>
  );
}

function Button({ children, variant = "primary", icon: Icon, ...props }) {
  return (
    <button className={"btn btn-" + variant} {...props}>
      {Icon && <Icon size={15} />}
      {children}
    </button>
  );
}

function Badge({ children, tone = "neutral" }) {
  return <span className={"badge badge-" + tone}>{children}</span>;
}

function Modal({ title, onClose, children, wide, icon: Icon = FileText }) {
  const backdropRef = useRef(null);
  const modalRef = useRef(null);
  const titleId = useMemo(() => uid("modal_title"), []);

  useEffect(() => {
    const previousActive = document.activeElement;
    const focusableSelector = [
      "a[href]",
      "button:not([disabled])",
      "textarea:not([disabled])",
      "input:not([disabled])",
      "select:not([disabled])",
      "[tabindex]:not([tabindex='-1'])",
    ].join(",");
    const getFocusableElements = () => {
      const modal = modalRef.current;
      if (!modal) return [];
      return Array.from(modal.querySelectorAll(focusableSelector))
        .filter((element) => element.offsetParent !== null || element === document.activeElement);
    };
    const focusInitialElement = () => {
      const modal = modalRef.current;
      if (!modal) return;
      const preferred = modal.querySelector("[autofocus]");
      const [firstFocusable] = getFocusableElements();
      (preferred || firstFocusable || modal).focus();
    };
    const backdrop = backdropRef.current;
    const siblings = backdrop?.parentElement
      ? Array.from(backdrop.parentElement.children).filter((element) => element !== backdrop)
      : [];
    const siblingStates = siblings.map((element) => ({
      element,
      ariaHidden: element.getAttribute("aria-hidden"),
      inert: element.inert,
    }));
    siblings.forEach((element) => {
      element.setAttribute("aria-hidden", "true");
      element.inert = true;
    });
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        onClose();
        return;
      }
      if (event.key !== "Tab") return;

      const modal = modalRef.current;
      if (!modal) return;
      const focusable = getFocusableElements();
      if (focusable.length === 0) {
        event.preventDefault();
        modal.focus();
        return;
      }

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (!modal.contains(document.activeElement)) {
        event.preventDefault();
        first.focus();
      } else if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    requestAnimationFrame(focusInitialElement);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      siblingStates.forEach(({ element, ariaHidden, inert }) => {
        if (ariaHidden === null) element.removeAttribute("aria-hidden");
        else element.setAttribute("aria-hidden", ariaHidden);
        element.inert = inert;
      });
      if (previousActive && typeof previousActive.focus === "function") {
        previousActive.focus();
      }
    };
  }, [onClose]);

  return (
    <div ref={backdropRef} className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div
        ref={modalRef}
        className={"modal " + (wide ? "modal-wide" : "")}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
      >
        <div className="modal-head">
          <div className="modal-title-wrap">
            <span className="modal-mark"><Icon size={18} /></span>
            <h3 id={titleId}>{title}</h3>
          </div>
          <button className="icon-btn modal-close" onClick={onClose} aria-label="Fechar"><X size={18} /></button>
        </div>
        <div className="modal-body">{children}</div>
      </div>
    </div>
  );
}

function ConfirmBar({ onConfirm, onCancel, label = "Remover" }) {
  return (
    <span className="confirm-bar">
      <button className="link-danger" onClick={onConfirm}>{label}</button>
      <button className="link-muted" onClick={onCancel}>cancelar</button>
    </span>
  );
}

function LoginView({ onLogin, apiMode, message = "" }) {
  const [email, setEmail] = useState("admin@example.invalid");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(message);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    setError(message);
  }, [message]);

  const submit = async (event) => {
    event.preventDefault();
    setPending(true);
    setError("");
    try {
      await apiRequest("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      setError("");
      onLogin();
    } catch (err) {
      if (err.status === 401) setError("Credenciais inválidas.");
      else if (err.status === 403) setError(err.payload?.message || "Acesso bloqueado pela configuração de origem.");
      else if (err.status === 429) setError(err.payload?.message || "Muitas tentativas. Aguarde antes de tentar novamente.");
      else setError("Backend local indisponível ou mal configurado.");
    } finally {
      setPending(false);
    }
  };

  return (
    <div className="login-screen">
      <Style />
      <form className="login-card" onSubmit={submit}>
        <div className="brand login-brand">
          <div className="brand-mark"><Fingerprint size={20} /></div>
          <div>
            <div className="brand-name">DGT</div>
            <div className="brand-sub">Registro de Atividades de Tratamento · LGPD</div>
          </div>
        </div>
        <Field label="E-mail de acesso" required>
          <TextInput
            type="email"
            value={email}
            onChange={(e) => { setEmail(e.target.value); setError(""); }}
            autoFocus
          />
        </Field>
        <Field label="Senha de acesso" required>
          <TextInput
            type="password"
            value={password}
            onChange={(e) => { setPassword(e.target.value); setError(""); }}
          />
        </Field>
        {!apiMode && (
          <p className="login-config-warning">
            Backend local não respondeu. Confira o .env, rode npm run db:migrate e inicie npm run server.
          </p>
        )}
        {error && <p className="login-error">{error}</p>}
        <Button icon={ShieldCheck} disabled={pending || !email || !password}>{pending ? "Entrando..." : "Entrar"}</Button>
      </form>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Sidebar                                                              */
/* ------------------------------------------------------------------ */

function Sidebar({ companies, activeId, onSelect, onAddCompany, onOpenCatalogo, onOpenReferencias, onOpenTiposAgente, onLogout, view, className = "" }) {
  return (
    <aside className={"sidebar " + className}>
      <div className="brand">
        <div className="brand-mark"><Fingerprint size={20} /></div>
        <div>
          <div className="brand-name">DGT</div>
          <div className="brand-sub">Registro de Atividades de Tratamento · LGPD</div>
        </div>
      </div>

      <div className="sidebar-section-label">Clientes</div>
      <nav className="company-tabs">
        {companies.map((c) => (
          <button
            key={c.id}
            className={"company-tab " + (activeId === c.id && view !== "dashboard" ? "active" : "")}
            onClick={() => onSelect(c.id)}
            title={c.razaoSocial}
          >
            <span className="tab-index">{c.razaoSocial.slice(0, 1).toUpperCase()}</span>
            <span className="tab-name">{c.razaoSocial}</span>
            <span className={"tab-dot " + (c.processos.length ? "ok" : "empty")} />
          </button>
        ))}
        <button className="company-tab add" onClick={onAddCompany}>
          <span className="tab-index"><Plus size={14} /></span>
          <span className="tab-name">Novo cliente</span>
        </button>
      </nav>

      <div className="sidebar-section-label">Geral</div>
      <nav className="side-links">
        <button className={"side-link " + (view === "dashboard" ? "active" : "")} onClick={() => onSelect(null)}>
          <LayoutGrid size={15} /> Painel geral
        </button>
        <button className={"side-link " + (view === "catalogo" ? "active" : "")} onClick={onOpenCatalogo}>
          <Database size={15} /> Catálogo de dados
        </button>
        <button className={"side-link " + (view === "referencias" ? "active" : "")} onClick={onOpenReferencias}>
          <BookOpen size={15} /> Bases legais (LGPD)
        </button>
        <button className={"side-link " + (view === "tiposAgente" ? "active" : "")} onClick={onOpenTiposAgente}>
          <Users size={15} /> Tipos de agente
        </button>
      </nav>

      <div className="sidebar-foot">
        <div><ShieldCheck size={13} /> Dados salvos automaticamente</div>
        <button className="logout-btn" onClick={onLogout}>Sair</button>
      </div>
    </aside>
  );
}

/* ------------------------------------------------------------------ */
/* Dashboard                                                            */
/* ------------------------------------------------------------------ */

function Dashboard({ data, onSelectCompany, onAddCompany }) {
  const totalProcessos = data.companies.reduce((s, c) => s + c.processos.length, 0);
  const totalSensível = data.companies.reduce(
    (s, c) => s + c.processos.filter((p) => processoTemSensivel(p, data.catalogoDados)).length, 0
  );
  const totalCompart = data.companies.reduce(
    (s, c) => s + c.processos.reduce((s2, p) => s2 + (p.compartilhamentos?.length || 0), 0), 0
  );

  return (
    <div className="view">
      <div className="view-head">
        <div>
          <h1 className="serif">Painel geral</h1>
          <p className="muted">Visão consolidada de todos os clientes cadastrados no sistema.</p>
        </div>
        <Button icon={Plus} onClick={onAddCompany}>Novo cliente</Button>
      </div>

      <div className="stat-grid">
        <div className="stat-card">
          <Building2 size={18} className="stat-icon" />
          <div className="stat-num">{data.companies.length}</div>
          <div className="stat-label">Clientes</div>
        </div>
        <div className="stat-card">
          <FileText size={18} className="stat-icon" />
          <div className="stat-num">{totalProcessos}</div>
          <div className="stat-label">Processos mapeados</div>
        </div>
        <div className="stat-card accent">
          <AlertTriangle size={18} className="stat-icon" />
          <div className="stat-num">{totalSensível}</div>
          <div className="stat-label">Processos com dado sensível</div>
        </div>
        <div className="stat-card">
          <Share2 size={18} className="stat-icon" />
          <div className="stat-num">{totalCompart}</div>
          <div className="stat-label">Compartilhamentos com terceiros</div>
        </div>
      </div>

      <h2 className="section-title serif">Clientes</h2>
      {data.companies.length === 0 && (
        <div className="empty-state">
          <Folder size={28} />
          <p>Nenhum cliente cadastrado ainda.</p>
          <Button icon={Plus} onClick={onAddCompany}>Cadastrar primeiro cliente</Button>
        </div>
      )}
      <div className="company-grid">
        {data.companies.map((c) => (
          <button key={c.id} className="company-card" onClick={() => onSelectCompany(c.id)}>
            <div className="company-card-top">
              <span className="company-card-mark">{c.razaoSocial.slice(0, 2).toUpperCase()}</span>
              <Badge tone={c.tipo === "Controlador" ? "teal" : "gold"}>{c.tipo}</Badge>
            </div>
            <div className="company-card-name serif">{c.razaoSocial}</div>
            <div className="company-card-cnpj mono">{c.cnpj || "CNPJ não informado"}</div>
            <div className="company-card-stats">
              <span><FileText size={12} /> {c.processos.length} processo{c.processos.length !== 1 ? "s" : ""}</span>
              <span><Users size={12} /> {c.encarregados.length} encarregado{c.encarregados.length !== 1 ? "s" : ""}</span>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Cadastro (company profile: info + encarregados + agentes)           */
/* ------------------------------------------------------------------ */

function CadastroView({ company, onUpdate, tiposAgente }) {
  const [confirmDel, setConfirmDel] = useState(null);

  const patch = (fields) => onUpdate({ ...company, ...fields });

  const addEncarregado = () => patch({ encarregados: [...company.encarregados, { id: uid("enc"), nome: "", telefone: "", email: "", cpf: "" }] });
  const updEncarregado = (id, fields) => patch({ encarregados: company.encarregados.map((e) => e.id === id ? { ...e, ...fields } : e) });
  const delEncarregado = (id) => patch({ encarregados: company.encarregados.filter((e) => e.id !== id) });

  const addAgente = () => patch({ agentes: [...company.agentes, { id: uid("ag"), nome: "", cnpj: "", contato: "" }] });
  const updAgente = (id, fields) => patch({ agentes: company.agentes.map((a) => a.id === id ? { ...a, ...fields } : a) });
  const delAgente = (id) => patch({ agentes: company.agentes.filter((a) => a.id !== id) });

  return (
    <div className="view">
      <div className="view-head">
        <div>
          <h1 className="serif">Cadastro</h1>
          <p className="muted">Dados do controlador, encarregados (DPO) e agentes de tratamento vinculados a este cliente.</p>
        </div>
      </div>

      <div className="panel">
        <h3 className="panel-title">Identificação</h3>
        <div className="grid-2">
          <Field label="Razão social" required>
            <TextInput value={company.razaoSocial} onChange={(e) => patch({ razaoSocial: e.target.value })} placeholder="Ex.: Empresa Exemplo Fictícia Ltda" />
          </Field>
          <Field label="CNPJ / CPF">
            <TextInput className="mono" value={company.cnpj} onChange={(e) => patch({ cnpj: e.target.value })} placeholder="00.000.000/0000-00" />
          </Field>
        </div>
        <div className="grid-2">
          <Field label="Endereço">
            <TextInput value={company.endereco} onChange={(e) => patch({ endereco: e.target.value })} placeholder="Endereço completo" />
          </Field>
          <Field label="Papel principal">
            <Select value={company.tipo} onChange={(e) => patch({ tipo: e.target.value })}>
              {tiposAgente.map((t) => <option key={t} value={t}>{t}</option>)}
            </Select>
          </Field>
        </div>
        <div className="grid-3">
          <Field label="Status operacional">
            <Select value={company.statusOperacional || COMPANY_EXTENSION_DEFAULTS.statusOperacional} onChange={(e) => patch({ statusOperacional: e.target.value })}>
              {STATUS_OPERACIONAIS.map((s) => <option key={s} value={s}>{s}</option>)}
            </Select>
          </Field>
          <Field label="Tipo pessoa">
            <Select value={company.tipoPessoa || COMPANY_EXTENSION_DEFAULTS.tipoPessoa} onChange={(e) => patch({ tipoPessoa: e.target.value })}>
              {TIPOS_PESSOA.map((t) => <option key={t} value={t}>{t}</option>)}
            </Select>
          </Field>
          <Field label="Modelo">
            <Select value={company.modelo || COMPANY_EXTENSION_DEFAULTS.modelo} onChange={(e) => patch({ modelo: e.target.value })}>
              {MODELOS_CONTRATANTE.map((m) => <option key={m} value={m}>{m}</option>)}
            </Select>
          </Field>
        </div>
        <div className="grid-2">
          <Field label="Marca / Nome fantasia">
            <TextInput value={company.nomeFantasia || ""} onChange={(e) => patch({ nomeFantasia: e.target.value })} />
          </Field>
          <Field label="Enquadramento LGPD">
            <Select value={company.enquadramentoLgpd || COMPANY_EXTENSION_DEFAULTS.enquadramentoLgpd} onChange={(e) => patch({ enquadramentoLgpd: e.target.value })}>
              {ENQUADRAMENTOS_LGPD.map((e) => <option key={e} value={e}>{e}</option>)}
            </Select>
          </Field>
        </div>
        <div className="grid-4">
          <Field label="CEP"><TextInput value={company.cep || ""} onChange={(e) => patch({ cep: e.target.value })} placeholder="00000-000" /></Field>
          <Field label="Bairro"><TextInput value={company.bairro || ""} onChange={(e) => patch({ bairro: e.target.value })} /></Field>
          <Field label="Cidade"><TextInput value={company.cidade || ""} onChange={(e) => patch({ cidade: e.target.value })} /></Field>
          <Field label="UF"><TextInput value={company.uf || ""} onChange={(e) => patch({ uf: e.target.value.toUpperCase().slice(0, 2) })} placeholder="UF" /></Field>
        </div>
        <div className="grid-3">
          <Field label="Logradouro"><TextInput value={company.logradouro || ""} onChange={(e) => patch({ logradouro: e.target.value })} /></Field>
          <Field label="Número"><TextInput value={company.numero || ""} onChange={(e) => patch({ numero: e.target.value })} /></Field>
          <Field label="E-mail operacional"><TextInput type="email" value={company.emailOperacional || ""} onChange={(e) => patch({ emailOperacional: e.target.value })} /></Field>
        </div>
        <div className="grid-3">
          <Field label="Tel comercial"><TextInput value={company.telefoneComercial || ""} onChange={(e) => patch({ telefoneComercial: e.target.value })} /></Field>
          <Field label="Celular/Whats"><TextInput value={company.celularWhats || ""} onChange={(e) => patch({ celularWhats: e.target.value })} /></Field>
          <Field label="Fone celular master"><TextInput value={company.foneCelularMaster || ""} onChange={(e) => patch({ foneCelularMaster: e.target.value })} /></Field>
        </div>
        <div className="grid-2">
          <Field label="Gestor responsável"><TextInput value={company.gestorResponsavel || ""} onChange={(e) => patch({ gestorResponsavel: e.target.value })} /></Field>
          <Field label="E-mail de login"><TextInput type="email" value={company.emailLogin || ""} onChange={(e) => patch({ emailLogin: e.target.value })} /></Field>
        </div>
      </div>

      <div className="panel">
        <div className="panel-head-row">
          <h3 className="panel-title">Encarregado(s) de Dados (DPO)</h3>
          <Button variant="ghost" icon={Plus} onClick={addEncarregado}>Adicionar</Button>
        </div>
        {company.encarregados.length === 0 && <p className="muted small">Nenhum encarregado cadastrado.</p>}
        <div className="table-like">
          {company.encarregados.map((e) => (
            <div className="row-card" key={e.id}>
              <div className="grid-4">
                <Field label="Nome"><TextInput value={e.nome} onChange={(ev) => updEncarregado(e.id, { nome: ev.target.value })} /></Field>
                <Field label="Telefone"><TextInput value={e.telefone} onChange={(ev) => updEncarregado(e.id, { telefone: ev.target.value })} /></Field>
                <Field label="E-mail"><TextInput value={e.email} onChange={(ev) => updEncarregado(e.id, { email: ev.target.value })} /></Field>
                <Field label="CPF/CNPJ"><TextInput className="mono" value={e.cpf} onChange={(ev) => updEncarregado(e.id, { cpf: ev.target.value })} /></Field>
              </div>
              <div className="row-card-actions">
                {confirmDel === e.id
                  ? <ConfirmBar onConfirm={() => { delEncarregado(e.id); setConfirmDel(null); }} onCancel={() => setConfirmDel(null)} />
                  : <button className="icon-btn danger" onClick={() => setConfirmDel(e.id)}><Trash2 size={14} /></button>}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="panel">
        <div className="panel-head-row">
          <h3 className="panel-title">Agentes de Tratamento &amp; Terceiros</h3>
          <Button variant="ghost" icon={Plus} onClick={addAgente}>Adicionar</Button>
        </div>
        <p className="muted small">Operadores, órgãos públicos e demais entidades que podem ser vinculadas aos processos e aos compartilhamentos deste cliente.</p>
        {company.agentes.length === 0 && <p className="muted small">Nenhum agente cadastrado.</p>}
        <div className="table-like">
          {company.agentes.map((a) => (
            <div className="row-card" key={a.id}>
              <div className="grid-3">
                <Field label="Nome / Razão social"><TextInput value={a.nome} onChange={(ev) => updAgente(a.id, { nome: ev.target.value })} /></Field>
                <Field label="CNPJ/CPF"><TextInput className="mono" value={a.cnpj} onChange={(ev) => updAgente(a.id, { cnpj: ev.target.value })} /></Field>
                <Field label="Contato"><TextInput value={a.contato} onChange={(ev) => updAgente(a.id, { contato: ev.target.value })} /></Field>
              </div>
              <div className="row-card-actions">
                {confirmDel === a.id
                  ? <ConfirmBar onConfirm={() => { delAgente(a.id); setConfirmDel(null); }} onCancel={() => setConfirmDel(null)} />
                  : <button className="icon-btn danger" onClick={() => setConfirmDel(a.id)}><Trash2 size={14} /></button>}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Processos — list                                                     */
/* ------------------------------------------------------------------ */

function ProcessosListView({ company, catalogo, onOpen, onNew, onDelete }) {
  const [q, setQ] = useState("");
  const [confirmDel, setConfirmDel] = useState(null);

  const filtered = company.processos.filter((p) => p.nome.toLowerCase().includes(q.toLowerCase()));

  return (
    <div className="view">
      <div className="view-head">
        <div>
          <h1 className="serif">Processos de tratamento</h1>
          <p className="muted">Registro de Atividades de Tratamento (RAT) de {company.razaoSocial}.</p>
        </div>
        <Button icon={Plus} onClick={onNew}>Novo processo</Button>
      </div>

      <div className="search-bar">
        <Search size={15} />
        <input placeholder="Buscar processo..." value={q} onChange={(e) => setQ(e.target.value)} />
      </div>

      {filtered.length === 0 && (
        <div className="empty-state">
          <ScrollText size={28} />
          <p>{company.processos.length === 0 ? "Nenhum processo cadastrado ainda." : "Nenhum processo encontrado."}</p>
          {company.processos.length === 0 && <Button icon={Plus} onClick={onNew}>Cadastrar primeiro processo</Button>}
        </div>
      )}

      <div className="proc-list">
        {filtered.map((p) => {
          const comp = processoCompletude(p);
          const sensivel = processoTemSensivel(p, catalogo);
          return (
            <div className="proc-row" key={p.id} onClick={() => onOpen(p.id)}>
              <div className="proc-row-code mono">#{p.codigo}</div>
              <div className="proc-row-main">
                <div className="proc-row-name serif">{p.nome}</div>
                <div className="proc-row-meta">
                  Revisado em {fmtDate(p.dataRevisao)} · {p.dadosTratados?.length || 0} dado(s) · {p.compartilhamentos?.length || 0} compartilhamento(s)
                </div>
              </div>
              <div className="proc-row-badges">
                {sensivel && <Badge tone="danger">Dado sensível</Badge>}
                <Badge tone={comp === 100 ? "teal" : "gold"}>{comp}% completo</Badge>
              </div>
              <div className="proc-row-actions" onClick={(e) => e.stopPropagation()}>
                <button className="icon-btn" aria-label={`Editar processo ${p.nome}`} onClick={() => onOpen(p.id)}><Pencil size={14} /></button>
                {confirmDel === p.id
                  ? <ConfirmBar onConfirm={() => { onDelete(p.id); setConfirmDel(null); }} onCancel={() => setConfirmDel(null)} />
                  : <button className="icon-btn danger" aria-label={`Excluir processo ${p.nome}`} onClick={() => setConfirmDel(p.id)}><Trash2 size={14} /></button>}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Processo — form (create / edit)                                     */
/* ------------------------------------------------------------------ */

function Accordion({ title, subtitle, defaultOpen, children, warn }) {
  const [open, setOpen] = useState(!!defaultOpen);
  return (
    <div className={"accordion " + (open ? "open" : "")}>
      <button className="accordion-head" onClick={() => setOpen(!open)}>
        {open ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
        <span className="accordion-title">{title}</span>
        {subtitle && <span className="accordion-sub">{subtitle}</span>}
        {warn && <AlertTriangle size={14} className="accordion-warn" />}
      </button>
      {open && <div className="accordion-body">{children}</div>}
    </div>
  );
}

function DadoPicker({ catalogo, selectedIds, onChange, onAddNovo }) {
  const [q, setQ] = useState("");
  const [novo, setNovo] = useState("");
  const [novoTipo, setNovoTipo] = useState(TIPOS_DADO[0]);
  const filtered = catalogo.filter((d) => d.descricao.toLowerCase().includes(q.toLowerCase()));

  const toggle = (id) => {
    if (selectedIds.includes(id)) onChange(selectedIds.filter((x) => x !== id));
    else onChange([...selectedIds, id]);
  };

  return (
    <div className="dado-picker">
      <div className="search-bar small">
        <Search size={13} />
        <input placeholder="Buscar no catálogo..." value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      <div className="dado-chip-list">
        {filtered.map((d) => (
          <button
            key={d.id}
            type="button"
            className={"dado-chip " + (selectedIds.includes(d.id) ? "selected" : "") + (d.tipo !== TIPOS_DADO[0] ? " sensivel" : "")}
            onClick={() => toggle(d.id)}
          >
            {d.descricao}
          </button>
        ))}
        {filtered.length === 0 && <span className="muted small">Nenhum item encontrado.</span>}
      </div>
      <div className="dado-add-row">
        <TextInput placeholder="Adicionar novo dado ao catálogo..." value={novo} onChange={(e) => setNovo(e.target.value)} />
        <Select value={novoTipo} onChange={(e) => setNovoTipo(e.target.value)}>
          {TIPOS_DADO.map((t) => <option key={t} value={t}>{t}</option>)}
        </Select>
        <Button
          variant="ghost" icon={Plus}
          onClick={() => { if (!novo.trim()) return; const id = onAddNovo(novo.trim(), novoTipo); onChange([...selectedIds, id]); setNovo(""); }}
        >Adicionar</Button>
      </div>
    </div>
  );
}

function AgentePickerList({ items, agentes, tiposAgente, onAdd, onRemove, onUpdate, title }) {
  const [draft, setDraft] = useState(null);
  const [editingIndex, setEditingIndex] = useState(null);
  const [confirmDel, setConfirmDel] = useState(null);
  const optionsTipo = uniqueTipoAgenteOptions([...tiposAgente, ...items.map((item) => item.tipo), draft?.tipo].filter(Boolean));
  const normalizedItems = items.map((item) => ({ ...item, tipo: normalizeTipoAgente(item.tipo) }));
  const selectedIds = normalizedItems.map((item) => item.agenteId).filter(Boolean);

  const startNew = () => {
    setDraft({ agenteId: "", tipo: "Operador" });
    setEditingIndex(null);
    setConfirmDel(null);
  };
  const startEdit = (idx, item) => {
    setDraft({ agenteId: item.agenteId || "", tipo: normalizeTipoAgente(item.tipo) });
    setEditingIndex(idx);
    setConfirmDel(null);
  };
  const cancelDraft = () => {
    setDraft(null);
    setEditingIndex(null);
  };
  const patchDraft = (fields) => setDraft((current) => ({ ...current, ...fields }));
  const duplicate = draft?.agenteId && selectedIds.some((id, idx) => id === draft.agenteId && idx !== editingIndex);
  const canSave = draft?.agenteId && !duplicate;
  const availableAgentes = agentes.filter((agente) => !selectedIds.includes(agente.id) || agente.id === draft?.agenteId);
  const saveDraft = () => {
    if (!canSave) return;
    const saved = { agenteId: draft.agenteId, tipo: normalizeTipoAgente(draft.tipo) };
    if (editingIndex === null) onAdd(saved);
    else onUpdate(editingIndex, saved);
    cancelDraft();
  };

  return (
    <div className="agent-picker">
      {agentes.length === 0 && <p className="muted small">Cadastre agentes na aba "Cadastro" deste cliente antes de vincular ao processo.</p>}
      <div className="mini-list">
        {normalizedItems.map((it, idx) => {
          const ag = agentes.find((a) => a.id === it.agenteId);
          return (
            <div className="mini-read-row" key={`${it.agenteId || "agente"}-${idx}`}>
              <div>
                <strong>{ag?.nome || "Agente não encontrado"}</strong>
                <span>{it.tipo}</span>
              </div>
              <div className="record-actions">
                {confirmDel === idx
                  ? <ConfirmBar onConfirm={() => { onRemove(idx); setConfirmDel(null); }} onCancel={() => setConfirmDel(null)} />
                  : (
                    <>
                      <button className="icon-btn" onClick={() => startEdit(idx, it)} aria-label="Editar vínculo"><Pencil size={14} /></button>
                      <button className="icon-btn danger" onClick={() => setConfirmDel(idx)} aria-label="Excluir vínculo"><Trash2 size={14} /></button>
                    </>
                  )}
              </div>
            </div>
          );
        })}
        {normalizedItems.length === 0 && !draft && <p className="muted small">Nenhum agente vinculado.</p>}
        {draft && (
          <div className="agent-link-form">
            <div className="mini-row">
              <Field label="Agente cadastrado">
                <Select value={draft.agenteId} onChange={(e) => patchDraft({ agenteId: e.target.value })}>
                  <option value="">Selecione um agente...</option>
                  {availableAgentes.map((a) => <option key={a.id} value={a.id}>{a.nome || "(sem nome)"}</option>)}
                </Select>
              </Field>
              <Field label="Tipo do agente">
                <Select value={draft.tipo} onChange={(e) => patchDraft({ tipo: e.target.value })}>
                  {optionsTipo.map((tipo) => <option key={tipo} value={tipo}>{tipo}</option>)}
                </Select>
              </Field>
              <div className="mini-row-actions">
                <Button variant="secondary" onClick={cancelDraft}>Cancelar</Button>
                <Button icon={Save} disabled={!canSave} onClick={saveDraft}>Salvar vínculo</Button>
              </div>
            </div>
            {duplicate && <p className="field-hint danger-text">Este agente já está vinculado ao processo.</p>}
            {agentes.length > 0 && availableAgentes.length === 0 && <p className="field-hint">Todos os agentes cadastrados já estão vinculados.</p>}
          </div>
        )}
      </div>
      <div className="agent-picker-footer">
        <Button variant="ghost" icon={Plus} disabled={Boolean(draft) || agentes.length === 0 || selectedIds.length >= agentes.length} onClick={startNew}>{title || "Adicionar"}</Button>
      </div>
    </div>
  );
}

function ProcessoForm({ company, processo, onSave, onCancel, catalogo, onAddCatalogo, tiposAgente, basesLegaisCustom }) {
  const isNew = !processo;
  const [draft, setDraft] = useState(() => processo ? { ...processo } : {
    id: uid("p"),
    codigo: (company.processos.reduce((m, p) => Math.max(m, p.codigo || 0), 0) + 1),
    nome: "", dataCriacao: todayISO(), dataRevisao: todayISO(),
    tipoAgentePrincipal: "Controlador",
    encarregadosIds: [], outrosAgentes: [], observacoesAgentes: "",
    fluxoDescricao: "", dadosTratados: [], origemColeta: ORIGENS[0], origemDescricao: "",
    armazenamento: "", finalidade: "", baseLegalCode: "", periodoRetencao: "",
    posTermino: POS_TERMINO[0], compartilhamentos: [],
  });

  const patch = (f) => setDraft((d) => ({ ...d, ...f }));
  const tipoAgenteOptions = uniqueTipoAgenteOptions([...tiposAgente, draft.tipoAgentePrincipal].filter(Boolean));

  const temSensivel = processoTemSensivel(draft, catalogo);
  const outrosAgentesValidos = validOutrosAgentes(draft.outrosAgentes, company.agentes);
  const draftProntoParaSalvar = () => ({
    ...draft,
    tipoAgentePrincipal: normalizeTipoAgente(draft.tipoAgentePrincipal),
    outrosAgentes: outrosAgentesValidos,
  });

  const toggleEncarregado = (id) => {
    patch({ encarregadosIds: draft.encarregadosIds.includes(id) ? draft.encarregadosIds.filter((x) => x !== id) : [...draft.encarregadosIds, id] });
  };

  const addOutroAgente = (item) => patch({ outrosAgentes: [...outrosAgentesValidos, item] });
  const removeOutroAgente = (idx) => patch({ outrosAgentes: outrosAgentesValidos.filter((_, i) => i !== idx) });
  const updateOutroAgente = (idx, item) => patch({ outrosAgentes: outrosAgentesValidos.map((o, i) => i === idx ? item : o) });

  const addCompart = () => patch({ compartilhamentos: [...draft.compartilhamentos, { id: uid("sh"), agenteId: "", sensivel: "Não", baseLegalCode: "", baseLegalSensivelCode: "" }] });
  const removeCompart = (idx) => patch({ compartilhamentos: draft.compartilhamentos.filter((_, i) => i !== idx) });
  const changeCompart = (idx, key, val) => patch({ compartilhamentos: draft.compartilhamentos.map((c, i) => i === idx ? { ...c, [key]: val } : c) });

  const canSave = draft.nome.trim().length > 0;

  return (
    <div className="view">
      <div className="view-head">
        <div>
          <button className="back-link" onClick={onCancel}><ArrowLeft size={14} /> Voltar aos processos</button>
          <h1 className="serif">{isNew ? "Novo processo" : draft.nome || "Processo"}</h1>
          <p className="muted">Código #{draft.codigo} · {company.razaoSocial}</p>
        </div>
        <div className="head-actions">
          {temSensivel && <Badge tone="danger">Dado sensível</Badge>}
          <Button variant="secondary" onClick={onCancel}>Cancelar</Button>
          <Button icon={Save} disabled={!canSave} onClick={() => onSave(draftProntoParaSalvar())}>Salvar processo</Button>
        </div>
      </div>

      <Accordion title="1. Identificação do processo" defaultOpen>
        <div className="grid-2">
          <Field label="Nome do processo" required>
            <TextInput value={draft.nome} onChange={(e) => patch({ nome: e.target.value })} placeholder="Ex.: Admissão, Folha de pagamento, Processamento de Férias..." />
          </Field>
          <Field label="Papel do agente principal">
            <Select value={normalizeTipoAgente(draft.tipoAgentePrincipal)} onChange={(e) => patch({ tipoAgentePrincipal: e.target.value })}>
              {tipoAgenteOptions.map((t) => <option key={t} value={t}>{t}</option>)}
            </Select>
          </Field>
        </div>
        <div className="grid-2">
          <Field label="Data de criação"><TextInput type="date" value={draft.dataCriacao} onChange={(e) => patch({ dataCriacao: e.target.value })} /></Field>
          <Field label="Data de revisão"><TextInput type="date" value={draft.dataRevisao} onChange={(e) => patch({ dataRevisao: e.target.value })} /></Field>
        </div>
        <Field label="Descrição do fluxo de dados" hint="Ou referencie um diagrama de fluxo externo.">
          <TextArea rows={2} value={draft.fluxoDescricao} onChange={(e) => patch({ fluxoDescricao: e.target.value })} />
        </Field>
      </Accordion>

      <Accordion title="2. Encarregado(s) responsáveis" subtitle={`${draft.encarregadosIds.length} selecionado(s)`}>
        {company.encarregados.length === 0 && <p className="muted small">Cadastre encarregados na aba "Cadastro" deste cliente.</p>}
        <div className="chip-toggle-list">
          {company.encarregados.map((e) => (
            <button key={e.id} type="button" className={"chip-toggle " + (draft.encarregadosIds.includes(e.id) ? "selected" : "")} onClick={() => toggleEncarregado(e.id)}>
              {e.nome || "(sem nome)"}
            </button>
          ))}
        </div>
      </Accordion>

      <Accordion title="3. Outros agentes de tratamento" subtitle={`${outrosAgentesValidos.length} vinculado(s)`}>
        <AgentePickerList
          items={outrosAgentesValidos} agentes={company.agentes}
          onAdd={addOutroAgente} onRemove={removeOutroAgente} onUpdate={updateOutroAgente}
          tiposAgente={tipoAgenteOptions}
          title="Adicionar agente"
        />
        <Field label="Descrição da participação dos agentes no processo">
          <TextArea rows={2} value={draft.observacoesAgentes} onChange={(e) => patch({ observacoesAgentes: e.target.value })} />
        </Field>
      </Accordion>

      <Accordion title="4. Dados pessoais tratados" subtitle={`${draft.dadosTratados.length} item(ns)`} warn={temSensivel} defaultOpen>
        <DadoPicker
          catalogo={catalogo} selectedIds={draft.dadosTratados}
          onChange={(ids) => patch({ dadosTratados: ids })}
          onAddNovo={onAddCatalogo}
        />
      </Accordion>

      <Accordion title="5. Origem, finalidade e base legal" defaultOpen>
        <div className="grid-2">
          <Field label="Origem da coleta">
            <Select value={draft.origemColeta} onChange={(e) => patch({ origemColeta: e.target.value })}>
              {ORIGENS.map((o) => <option key={o} value={o}>{o}</option>)}
            </Select>
          </Field>
          {draft.origemColeta === ORIGENS[1] && (
            <Field label="Descreva a origem"><TextInput value={draft.origemDescricao} onChange={(e) => patch({ origemDescricao: e.target.value })} /></Field>
          )}
        </div>
        <Field label="Finalidade do tratamento" required>
          <TextArea rows={2} value={draft.finalidade} onChange={(e) => patch({ finalidade: e.target.value })} placeholder="Descreva para que os dados são utilizados neste processo" />
        </Field>
        <Field label="Base legal (hipótese de tratamento — art. 7º)" required>
          <Select value={draft.baseLegalCode} onChange={(e) => patch({ baseLegalCode: e.target.value })}>
            <option value="">Selecione...</option>
            {baseLegalOptions(basesLegaisCustom).map((b) => <option key={b.code} value={b.code}>{b.label}</option>)}
          </Select>
        </Field>
        {draft.baseLegalCode && <p className="legal-cite">{baseLegalText(draft.baseLegalCode, basesLegaisCustom)}</p>}
      </Accordion>

      <Accordion title="6. Armazenamento e retenção" defaultOpen>
        <div className="grid-2">
          <Field label="Forma de armazenamento">
            <TextInput value={draft.armazenamento} onChange={(e) => patch({ armazenamento: e.target.value })} placeholder="Ex.: Sistema X, arquivo físico, nuvem..." />
          </Field>
          <Field label="Período de retenção">
            <TextInput value={draft.periodoRetencao} onChange={(e) => patch({ periodoRetencao: e.target.value })} placeholder="Ex.: enquanto durar o contrato, 5 anos..." />
          </Field>
        </div>
        <Field label="Procedimento após o período de retenção">
          <Select value={draft.posTermino} onChange={(e) => patch({ posTermino: e.target.value })}>
            {POS_TERMINO.map((o) => <option key={o} value={o}>{o}</option>)}
          </Select>
        </Field>
      </Accordion>

      <Accordion title="7. Compartilhamentos com terceiros" subtitle={`${draft.compartilhamentos.length} destinatário(s)`}>
        {draft.compartilhamentos.map((c, idx) => (
          <div className="compart-card" key={c.id}>
            <div className="grid-2">
              <Field label="Destinatário">
                <Select value={c.agenteId} onChange={(e) => changeCompart(idx, "agenteId", e.target.value)}>
                  <option value="">Selecione um agente...</option>
                  {company.agentes.map((a) => <option key={a.id} value={a.id}>{a.nome || "(sem nome)"}</option>)}
                </Select>
              </Field>
              <Field label="Envolve dado pessoal sensível?">
                <Select value={c.sensivel} onChange={(e) => changeCompart(idx, "sensivel", e.target.value)}>
                  <option value="Não">Não</option>
                  <option value="Sim">Sim</option>
                </Select>
              </Field>
            </div>
            <Field label="Base legal do compartilhamento">
              <Select value={c.baseLegalCode} onChange={(e) => changeCompart(idx, "baseLegalCode", e.target.value)}>
                <option value="">Selecione...</option>
                {baseLegalOptions(basesLegaisCustom).map((b) => <option key={b.code} value={b.code}>{b.label}</option>)}
              </Select>
            </Field>
            {c.sensivel === "Sim" && (
              <Field label="Base legal específica para dado sensível">
                <Select value={c.baseLegalSensivelCode} onChange={(e) => changeCompart(idx, "baseLegalSensivelCode", e.target.value)}>
                  <option value="">Selecione...</option>
                  {baseSensivelOptions(basesLegaisCustom).map((b) => <option key={b.code} value={b.code}>{b.label}</option>)}
                </Select>
              </Field>
            )}
            <button className="icon-btn danger corner" onClick={() => removeCompart(idx)}><Trash2 size={14} /></button>
          </div>
        ))}
        <Button variant="ghost" icon={Plus} onClick={addCompart}>Adicionar compartilhamento</Button>
      </Accordion>

      <div className="form-footer">
        <Button variant="secondary" onClick={onCancel}>Cancelar</Button>
        <Button icon={Save} disabled={!canSave} onClick={() => onSave(draftProntoParaSalvar())}>Salvar processo</Button>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Relatório (printable report)                                        */
/* ------------------------------------------------------------------ */

function RelatorioView({ company, processo, catalogo, basesLegaisCustom, onBack }) {
  const dados = (processo.dadosTratados || []).map((id) => catalogo.find((c) => c.id === id)).filter(Boolean);
  const gerais = dados.filter((d) => d.tipo === TIPOS_DADO[0]);
  const sensiveis = dados.filter((d) => d.tipo !== TIPOS_DADO[0]);
  const encarregados = company.encarregados.filter((e) => processo.encarregadosIds.includes(e.id));
  const agentes = processo.outrosAgentes.map((o) => ({ ...o, agente: company.agentes.find((a) => a.id === o.agenteId) })).filter((o) => o.agente);
  const compart = (processo.compartilhamentos || []).map((c) => ({ ...c, agente: company.agentes.find((a) => a.id === c.agenteId) })).filter((c) => c.agente);

  return (
    <div className="view">
      <div className="view-head no-print">
        <div>
          <button className="back-link" onClick={onBack}><ArrowLeft size={14} /> Voltar</button>
          <h1 className="serif">Relatório do processo</h1>
        </div>
        <Button icon={Printer} onClick={() => window.print()}>Imprimir / PDF</Button>
      </div>

      <div className="report-sheet">
        <div className="report-stamp"><ShieldCheck size={13} /> Conforme LGPD</div>
        <div className="report-head">
          <div className="report-head-name serif">{company.razaoSocial}</div>
          <div className="report-head-row"><Badge tone="teal">{processo.tipoAgentePrincipal}</Badge><span className="mono">{company.cnpj}</span></div>
          <div className="muted small">{company.endereco}</div>
        </div>

        <div className="report-title-row">
          <div>
            <div className="report-eyebrow">Processo #{processo.codigo}</div>
            <h2 className="serif">{processo.nome}</h2>
          </div>
          <div className="report-dates">
            <div><span className="muted small">Criação</span><br />{fmtDate(processo.dataCriacao)}</div>
            <div><span className="muted small">Revisão</span><br />{fmtDate(processo.dataRevisao)}</div>
          </div>
        </div>

        <div className="report-grid">
          <div className="report-block">
            <h4>Encarregado(s)</h4>
            {encarregados.length ? encarregados.map((e) => (
              <div key={e.id} className="report-line"><strong>{e.nome}</strong><br />{e.email} · {e.telefone}</div>
            )) : <p className="muted small">Nenhum encarregado vinculado.</p>}
          </div>
          <div className="report-block">
            <h4>Outros agentes de tratamento</h4>
            {agentes.length ? agentes.map((a, i) => (
              <div key={i} className="report-line"><strong>{a.agente.nome}</strong> — {normalizeTipoAgente(a.tipo)}<br /><span className="mono small">{a.agente.cnpj}</span></div>
            )) : <p className="muted small">Nenhum outro agente vinculado.</p>}
            {processo.observacoesAgentes && <p className="muted small">{processo.observacoesAgentes}</p>}
          </div>
        </div>

        <div className="report-block">
          <h4>Dados pessoais tratados</h4>
          <div className="report-tag-list">
            {gerais.map((d) => <span key={d.id} className="report-tag">{d.descricao}</span>)}
            {sensiveis.map((d) => <span key={d.id} className="report-tag sensitive">{d.descricao}</span>)}
          </div>
        </div>

        <div className="report-grid">
          <div className="report-block">
            <h4>Origem</h4>
            <p>{processo.origemColeta}{processo.origemDescricao ? " — " + processo.origemDescricao : ""}</p>
          </div>
          <div className="report-block">
            <h4>Finalidade</h4>
            <p>{processo.finalidade || "—"}</p>
          </div>
        </div>

        <div className="report-block">
          <h4>Base legal</h4>
          <p className="legal-cite">{baseLegalText(processo.baseLegalCode, basesLegaisCustom) || "Não definida"}</p>
        </div>

        <div className="report-grid">
          <div className="report-block">
            <h4>Armazenamento</h4>
            <p>{processo.armazenamento || "—"}</p>
          </div>
          <div className="report-block">
            <h4>Retenção e destino final</h4>
            <p>{processo.periodoRetencao || "—"} · {processo.posTermino}</p>
          </div>
        </div>

        <div className="report-block">
          <h4>Compartilhamento com terceiros</h4>
          {compart.length ? (
            <table className="report-table">
              <thead><tr><th>Destinatário</th><th>CNPJ/CPF</th><th>Dado sensível?</th><th>Base legal</th></tr></thead>
              <tbody>
                {compart.map((c, i) => (
                  <tr key={i}>
                    <td>{c.agente.nome}</td>
                    <td className="mono">{c.agente.cnpj}</td>
                    <td>{c.sensivel}</td>
                    <td className="small">{baseLegalText(c.baseLegalCode, basesLegaisCustom)}{c.sensivel === "Sim" && c.baseLegalSensivelCode ? " · " + baseSensivelText(c.baseLegalSensivelCode, basesLegaisCustom) : ""}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : <p className="muted small">Nenhum compartilhamento registrado.</p>}
        </div>

        <div className="report-block">
          <h4>Fluxo de dados</h4>
          <p>{processo.fluxoDescricao || "—"}</p>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Catálogo de Dados — global modal                                     */
/* ------------------------------------------------------------------ */

function CatalogoListView({ catalogo, onNew, onEdit, onDelete }) {
  const [q, setQ] = useState("");
  const [confirmDel, setConfirmDel] = useState(null);

  const filtered = catalogo.filter((d) => {
    const query = q.toLowerCase();
    return [d.descricao, d.tipo, d.grupo, d.exemplos].some((value) => (value || "").toLowerCase().includes(query));
  });

  return (
    <div className="view">
      <div className="view-head">
        <div>
          <h1 className="serif">Catálogo de dados</h1>
          <p className="muted">Categorias usadas nos processos de tratamento.</p>
        </div>
        <Button icon={Plus} onClick={onNew}>Nova categoria</Button>
      </div>
      <div className="search-bar"><Search size={15} /><input placeholder="Buscar no catálogo..." value={q} onChange={(e) => setQ(e.target.value)} /></div>
      <div className="catalog-list">
        {filtered.map((d) => (
          <div className="catalog-record" key={d.id}>
            <div className="catalog-record-main">
              <strong>{d.descricao}</strong>
              <div className="catalog-record-meta">
                <span>{d.tipo}</span>
                <span>{d.grupo || "Sem grupo"}</span>
              </div>
              {d.exemplos && <p>Exemplos: {d.exemplos}</p>}
            </div>
            <div className="catalog-record-actions">
              {confirmDel === d.id
                ? <ConfirmBar onConfirm={() => { onDelete(d.id); setConfirmDel(null); }} onCancel={() => setConfirmDel(null)} />
                : (
                  <>
                    <button className="icon-btn" onClick={() => onEdit(d)} aria-label="Editar categoria"><Pencil size={14} /></button>
                    <button className="icon-btn danger" onClick={() => setConfirmDel(d.id)} aria-label="Excluir categoria"><Trash2 size={14} /></button>
                  </>
                )}
            </div>
          </div>
        ))}
        {filtered.length === 0 && (
          <div className="empty-state">
            <Database size={24} />
            <span>{catalogo.length === 0 ? "Nenhuma categoria cadastrada." : "Nenhuma categoria encontrada."}</span>
          </div>
        )}
      </div>
    </div>
  );
}

function CatalogoModal({ initial, onSave, onClose }) {
  const [novo, setNovo] = useState("");
  const [novoTipo, setNovoTipo] = useState(TIPOS_DADO[0]);
  const [novoGrupo, setNovoGrupo] = useState(GRUPOS_DADOS[0]);
  const [novoExemplos, setNovoExemplos] = useState("");

  useEffect(() => {
    setNovo(initial?.descricao || "");
    setNovoTipo(initial?.tipo || TIPOS_DADO[0]);
    setNovoGrupo(initial?.grupo || GRUPOS_DADOS[0]);
    setNovoExemplos(initial?.exemplos || "");
  }, [initial]);

  const add = () => {
    if (!novo.trim()) return;
    onSave({
      ...(initial || {}),
      descricao: novo.trim(),
      tipo: novoTipo,
      grupo: novoGrupo,
      exemplos: novoExemplos.trim(),
    });
    setNovo("");
    setNovoTipo(TIPOS_DADO[0]);
    setNovoGrupo(GRUPOS_DADOS[0]);
    setNovoExemplos("");
  };

  return (
    <Modal title={initial ? "Editar categoria de dados" : "Nova categoria de dados"} onClose={onClose} wide icon={Database}>
      <div className="form-section">
        <Field label="Grupo organizador">
          <Select value={novoGrupo} onChange={(e) => setNovoGrupo(e.target.value)}>
            {GRUPOS_DADOS.map((grupo) => <option key={grupo} value={grupo}>{grupo}</option>)}
          </Select>
        </Field>
        <Field label="Nome da categoria">
          <TextInput placeholder="Ex.: Identificação Civil" value={novo} onChange={(e) => setNovo(e.target.value)} autoFocus />
        </Field>
        <Field label="Dados de exemplo (separados por vírgula)">
          <TextArea rows={3} placeholder="Ex.: Nome, CPF, RG, Endereço..." value={novoExemplos} onChange={(e) => setNovoExemplos(e.target.value)} />
        </Field>
        <div className="choice-card-grid">
          <button type="button" className={"choice-card " + (novoTipo === TIPOS_DADO[1] ? "selected" : "")} onClick={() => setNovoTipo(novoTipo === TIPOS_DADO[1] ? TIPOS_DADO[0] : TIPOS_DADO[1])}>
            <ShieldCheck size={20} />
            <span>Sensível (art. 11)</span>
          </button>
          <button type="button" className={"choice-card " + (novoTipo === TIPOS_DADO[2] ? "selected" : "")} onClick={() => setNovoTipo(novoTipo === TIPOS_DADO[2] ? TIPOS_DADO[0] : TIPOS_DADO[2])}>
            <Users size={20} />
            <span>Criança (art. 14)</span>
          </button>
        </div>
        <div className="form-footer">
          <Button variant="secondary" onClick={onClose}>Cancelar</Button>
          <Button icon={Save} disabled={!novo.trim()} onClick={add}>Salvar categoria</Button>
        </div>
      </div>
    </Modal>
  );
}

function ReferenciasListView({ basesLegaisCustom, onNew, onEdit, onDelete }) {
  const [q, setQ] = useState("");
  const [confirmDel, setConfirmDel] = useState(null);
  const query = q.toLowerCase();
  const customFiltered = basesLegaisCustom.filter((base) => [base.nome, base.tipoDado, base.texto].some((value) => (value || "").toLowerCase().includes(query)));
  const geralFiltered = BASES_GERAIS.filter((base) => [base.label, base.text].some((value) => value.toLowerCase().includes(query)));
  const sensiveisFiltered = BASES_SENSIVEIS.filter((base) => [base.label, base.text].some((value) => value.toLowerCase().includes(query)));
  const criancaVisible = [BASE_CRIANCA.label, BASE_CRIANCA.text].some((value) => value.toLowerCase().includes(query));

  return (
    <div className="view">
      <div className="view-head">
        <div>
          <h1 className="serif">Bases legais (LGPD)</h1>
          <p className="muted">Referências legais e bases personalizadas usadas nos processos.</p>
        </div>
        <Button icon={Plus} onClick={onNew}>Nova base legal</Button>
      </div>
      <div className="search-bar"><Search size={15} /><input placeholder="Buscar base legal..." value={q} onChange={(e) => setQ(e.target.value)} /></div>

      <h2 className="section-title serif">Bases legais cadastradas</h2>
      <div className="ref-list">
        {customFiltered.map((base) => (
          <div className="ref-item ref-item-actions" key={base.id}>
            <div><strong>{customBaseLabel(base)}</strong><p>{base.texto || "Sem texto informado."}</p></div>
            <span className="record-actions">
              {confirmDel === base.id
                ? <ConfirmBar onConfirm={() => { onDelete(base.id); setConfirmDel(null); }} onCancel={() => setConfirmDel(null)} />
                : (
                  <>
                    <button className="icon-btn" onClick={() => onEdit(base)} aria-label="Editar base legal"><Pencil size={14} /></button>
                    <button className="icon-btn danger" onClick={() => setConfirmDel(base.id)} aria-label="Excluir base legal"><Trash2 size={14} /></button>
                  </>
                )}
            </span>
          </div>
        ))}
        {customFiltered.length === 0 && (
          <div className="empty-state">
            <BookOpen size={24} />
            <span>{basesLegaisCustom.length === 0 ? "Nenhuma base legal personalizada cadastrada." : "Nenhuma base legal personalizada encontrada."}</span>
          </div>
        )}
      </div>

      <h2 className="section-title serif">Dados pessoais em geral — art. 7º</h2>
      <div className="ref-list">
        {geralFiltered.map((b) => <div className="ref-item" key={b.code}><strong>{b.label}</strong><p>{b.text}</p></div>)}
        {geralFiltered.length === 0 && <p className="muted small">Nenhuma referência encontrada nesta seção.</p>}
      </div>
      <h2 className="section-title serif">Dados pessoais sensíveis — art. 11</h2>
      <div className="ref-list">
        {sensiveisFiltered.map((b) => <div className="ref-item" key={b.code}><strong>{b.label}</strong><p>{b.text}</p></div>)}
        {sensiveisFiltered.length === 0 && <p className="muted small">Nenhuma referência encontrada nesta seção.</p>}
      </div>
      <h2 className="section-title serif">Crianças e adolescentes — art. 14</h2>
      <div className="ref-list">
        {criancaVisible ? <div className="ref-item"><strong>{BASE_CRIANCA.label}</strong><p>{BASE_CRIANCA.text}</p></div> : <p className="muted small">Nenhuma referência encontrada nesta seção.</p>}
      </div>
    </div>
  );
}

function ReferenciasModal({ initial, onSave, onClose }) {
  const [draft, setDraft] = useState({
    tipoDado: TIPOS_BASE_CUSTOM[0],
    nome: "",
    artigo: "",
    inciso: "",
    paragrafo: "",
    alinea: "",
    texto: "",
  });
  const patch = (fields) => setDraft((current) => ({ ...current, ...fields }));
  useEffect(() => {
    setDraft({
      tipoDado: initial?.tipoDado || TIPOS_BASE_CUSTOM[0],
      nome: initial?.nome || "",
      artigo: initial?.artigo || "",
      inciso: initial?.inciso || "",
      paragrafo: initial?.paragrafo || "",
      alinea: initial?.alinea || "",
      texto: initial?.texto || "",
    });
  }, [initial]);
  const add = () => {
    if (!draft.nome.trim()) return;
    onSave({ ...(initial || {}), ...draft, nome: draft.nome.trim() });
    setDraft({ tipoDado: TIPOS_BASE_CUSTOM[0], nome: "", artigo: "", inciso: "", paragrafo: "", alinea: "", texto: "" });
  };
  return (
    <Modal title={initial ? "Editar base legal" : "Nova base legal"} onClose={onClose} wide>
      <div className="legal-form-grid">
        <div>
          <Field label="Tipo de dado">
            <div className="segment-row">
              {TIPOS_BASE_CUSTOM.map((tipo) => (
                <button key={tipo} type="button" className={"segment-btn " + (draft.tipoDado === tipo ? "active" : "")} onClick={() => patch({ tipoDado: tipo })}>{tipo}</button>
              ))}
            </div>
          </Field>
          <Field label="Nome / resumo da base">
            <TextInput placeholder="Ex.: Consentimento, Obrigação Legal..." value={draft.nome} onChange={(e) => patch({ nome: e.target.value })} autoFocus />
          </Field>
          <div className="grid-2">
            <Field label="Artigo"><TextInput value={draft.artigo} onChange={(e) => patch({ artigo: e.target.value })} placeholder="7" /></Field>
            <Field label="Inciso"><TextInput value={draft.inciso} onChange={(e) => patch({ inciso: e.target.value })} placeholder="II" /></Field>
          </div>
          <div className="grid-2">
            <Field label="Parágrafo"><TextInput value={draft.paragrafo} onChange={(e) => patch({ paragrafo: e.target.value })} placeholder="1" /></Field>
            <Field label="Alínea"><TextInput value={draft.alinea} onChange={(e) => patch({ alinea: e.target.value })} placeholder="a" /></Field>
          </div>
        </div>
        <Field label="Texto integral da lei">
          <TextArea className="ta-large" rows={8} placeholder="Cole aqui o texto do artigo/inciso exatamente como está na LGPD..." value={draft.texto} onChange={(e) => patch({ texto: e.target.value })} />
        </Field>
      </div>
      <div className="form-footer">
        <Button variant="secondary" onClick={onClose}>Cancelar</Button>
        <Button icon={Save} disabled={!draft.nome.trim()} onClick={add}>Salvar base legal</Button>
      </div>
    </Modal>
  );
}

function CompanyModal({ initial, onSave, onClose, tiposAgente }) {
  const [form, setForm] = useState(() => ({
    razaoSocial: "",
    cnpj: "",
    endereco: "",
    tipo: "Controlador",
    ...COMPANY_EXTENSION_DEFAULTS,
    ...(initial || {}),
  }));
  const [senhaAcesso, setSenhaAcesso] = useState("");
  const patch = (fields) => setForm((current) => ({ ...current, ...fields }));

  return (
    <Modal title={initial ? "Editar contratante" : "Novo contratante"} onClose={onClose} icon={Building2} wide>
      <div className="contractor-grid">
        <section className="form-section">
          <h4 className="form-section-title">Identificação jurídica</h4>
          <Field label="Status operacional">
            <Select value={form.statusOperacional} onChange={(e) => patch({ statusOperacional: e.target.value })}>
              {STATUS_OPERACIONAIS.map((s) => <option key={s} value={s}>{s}</option>)}
            </Select>
          </Field>
          <div className="grid-2">
            <Field label="Tipo pessoa">
              <Select value={form.tipoPessoa} onChange={(e) => patch({ tipoPessoa: e.target.value })}>
                {TIPOS_PESSOA.map((t) => <option key={t} value={t}>{t}</option>)}
              </Select>
            </Field>
            <Field label="Modelo">
              <Select value={form.modelo} onChange={(e) => patch({ modelo: e.target.value })}>
                {MODELOS_CONTRATANTE.map((m) => <option key={m} value={m}>{m}</option>)}
              </Select>
            </Field>
          </div>
          <Field label="Documento (CPF/CNPJ)">
            <TextInput className="mono" value={form.cnpj} onChange={(e) => patch({ cnpj: e.target.value })} />
          </Field>
          <Field label="Razão social / Nome" required>
            <TextInput value={form.razaoSocial} onChange={(e) => patch({ razaoSocial: e.target.value })} autoFocus />
          </Field>
          <Field label="Marca / Nome fantasia">
            <TextInput value={form.nomeFantasia} onChange={(e) => patch({ nomeFantasia: e.target.value })} />
          </Field>
          <Field label="Enquadramento LGPD">
            <Select value={form.enquadramentoLgpd} onChange={(e) => patch({ enquadramentoLgpd: e.target.value })}>
              {ENQUADRAMENTOS_LGPD.map((e) => <option key={e} value={e}>{e}</option>)}
            </Select>
          </Field>
          <Field label="Papel principal">
            <Select value={form.tipo} onChange={(e) => patch({ tipo: e.target.value })}>
              {tiposAgente.map((t) => <option key={t} value={t}>{t}</option>)}
            </Select>
          </Field>
        </section>
        <section className="form-section">
          <h4 className="form-section-title">Endereço e localização</h4>
          <div className="grid-2">
            <Field label="CEP"><TextInput value={form.cep} onChange={(e) => patch({ cep: e.target.value })} /></Field>
            <Field label="Bairro"><TextInput value={form.bairro} onChange={(e) => patch({ bairro: e.target.value })} /></Field>
          </div>
          <div className="grid-2">
            <Field label="Logradouro"><TextInput value={form.logradouro} onChange={(e) => patch({ logradouro: e.target.value })} /></Field>
            <Field label="Nº"><TextInput value={form.numero} onChange={(e) => patch({ numero: e.target.value })} /></Field>
          </div>
          <div className="grid-2">
            <Field label="Cidade"><TextInput value={form.cidade} onChange={(e) => patch({ cidade: e.target.value })} /></Field>
            <Field label="UF"><TextInput value={form.uf} onChange={(e) => patch({ uf: e.target.value.toUpperCase().slice(0, 2) })} /></Field>
          </div>
          <Field label="Endereço consolidado">
            <TextInput value={form.endereco} onChange={(e) => patch({ endereco: e.target.value })} />
          </Field>
          <h4 className="form-section-title">Contatos operacionais</h4>
          <div className="grid-2">
            <Field label="Tel comercial"><TextInput value={form.telefoneComercial} onChange={(e) => patch({ telefoneComercial: e.target.value })} /></Field>
            <Field label="Celular/Whats"><TextInput value={form.celularWhats} onChange={(e) => patch({ celularWhats: e.target.value })} /></Field>
          </div>
          <Field label="E-mail operacional">
            <TextInput type="email" value={form.emailOperacional} onChange={(e) => patch({ emailOperacional: e.target.value })} />
          </Field>
        </section>
        <aside className="form-side-panel">
          <h4>Credenciais master</h4>
          <p className="muted small">Dados administrativos do contratante para controle operacional.</p>
          <Field label="Gestor responsável"><TextInput value={form.gestorResponsavel} onChange={(e) => patch({ gestorResponsavel: e.target.value })} /></Field>
          <Field label="E-mail de login"><TextInput type="email" value={form.emailLogin} onChange={(e) => patch({ emailLogin: e.target.value })} /></Field>
          <Field label="Senha de acesso"><TextInput type="password" value={senhaAcesso} onChange={(e) => setSenhaAcesso(e.target.value)} autoComplete="new-password" /></Field>
          <Field label="Fone celular master"><TextInput value={form.foneCelularMaster} onChange={(e) => patch({ foneCelularMaster: e.target.value })} /></Field>
        </aside>
      </div>
      <div className="form-footer">
        <Button variant="secondary" onClick={onClose}>Descartar</Button>
        <Button
          icon={Save}
          disabled={!form.razaoSocial.trim()}
          onClick={() => onSave({ ...form, razaoSocial: form.razaoSocial.trim() })}
        >Salvar contratante</Button>
      </div>
    </Modal>
  );
}

function TipoAgenteListView({ tiposAgente, onNew, onEdit, onDelete }) {
  const [q, setQ] = useState("");
  const [confirmDel, setConfirmDel] = useState(null);
  const filtered = tiposAgente.filter((tipo) => tipo.toLowerCase().includes(q.toLowerCase()));

  return (
    <div className="view">
      <div className="view-head">
        <div>
          <h1 className="serif">Tipos de agente</h1>
          <p className="muted">Classificações usadas em clientes, processos e compartilhamentos.</p>
        </div>
        <Button icon={Plus} onClick={onNew}>Novo tipo</Button>
      </div>
      <div className="search-bar"><Search size={15} /><input placeholder="Buscar tipo de agente..." value={q} onChange={(e) => setQ(e.target.value)} /></div>
      <div className="record-list">
        {filtered.map((tipo) => {
          const fixed = TIPOS_AGENTE.includes(tipo);
          return (
            <div className="simple-record" key={tipo}>
              <div>
                <strong>{tipo}</strong>
                <p>{fixed ? "Tipo padrão do sistema." : "Tipo personalizado."}</p>
              </div>
              <div className="record-actions">
                {!fixed && (
                  <>
                    {confirmDel === tipo
                      ? <ConfirmBar onConfirm={() => { onDelete(tipo); setConfirmDel(null); }} onCancel={() => setConfirmDel(null)} />
                      : (
                        <>
                          <button className="icon-btn" onClick={() => onEdit(tipo)} aria-label="Editar tipo de agente"><Pencil size={14} /></button>
                          <button className="icon-btn danger" onClick={() => setConfirmDel(tipo)} aria-label="Excluir tipo de agente"><Trash2 size={14} /></button>
                        </>
                      )}
                  </>
                )}
              </div>
            </div>
          );
        })}
        {filtered.length === 0 && (
          <div className="empty-state">
            <Users size={24} />
            <span>Nenhum tipo de agente encontrado.</span>
          </div>
        )}
      </div>
    </div>
  );
}

function TipoAgenteModal({ initial, tiposAgente, onSave, onClose }) {
  const [nome, setNome] = useState(initial || "");
  useEffect(() => {
    setNome(initial || "");
  }, [initial]);
  const add = () => {
    const value = nome.trim();
    if (!value || (!initial && tiposAgente.includes(value)) || (initial && value !== initial && tiposAgente.includes(value))) return;
    onSave(value, initial);
    setNome("");
  };

  return (
    <Modal title={initial ? "Editar tipo de agente" : "Novo tipo de agente"} onClose={onClose} icon={Users}>
      <Field label="Nome do tipo de agente">
        <TextInput placeholder="Ex.: Controlador, Operador..." value={nome} onChange={(e) => setNome(e.target.value)} autoFocus />
      </Field>
      <div className="form-footer">
        <Button variant="secondary" onClick={onClose}>Cancelar</Button>
        <Button disabled={!nome.trim() || (!initial && tiposAgente.includes(nome.trim())) || (initial && nome.trim() !== initial && tiposAgente.includes(nome.trim()))} onClick={add}>Salvar tipo de agente</Button>
      </div>
    </Modal>
  );
}

/* ------------------------------------------------------------------ */
/* App shell                                                            */
/* ------------------------------------------------------------------ */

export default function App() {
  const [authenticated, setAuthenticated] = useState(null);
  const [apiMode, setApiMode] = useState(false);
  const [data, setData] = useState(null);
  const [loaded, setLoaded] = useState(false);
  const [companyId, setCompanyId] = useState(null);
  const [tab, setTab] = useState("dashboard"); // dashboard | catalogo | referencias | tiposAgente | overview | cadastro | processos | processo | relatorio
  const [processId, setProcessId] = useState(null);
  const [showCatalogoModal, setShowCatalogoModal] = useState(false);
  const [editingCatalogo, setEditingCatalogo] = useState(null);
  const [showReferenciasModal, setShowReferenciasModal] = useState(false);
  const [editingReferencia, setEditingReferencia] = useState(null);
  const [showTipoAgenteModal, setShowTipoAgenteModal] = useState(false);
  const [editingTipoAgente, setEditingTipoAgente] = useState(null);
  const [showCompanyModal, setShowCompanyModal] = useState(false);
  const [editingCompany, setEditingCompany] = useState(null);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [importErrors, setImportErrors] = useState([]);
  const [toast, setToast] = useState("");
  const [authMessage, setAuthMessage] = useState("");
  const fileInputRef = useRef(null);
  const firstSave = useRef(true);

  useEffect(() => {
    (async () => {
      const hasApi = await apiAvailable();
      setApiMode(hasApi);
      if (hasApi) {
        try {
          await apiRequest("/auth/me");
          setAuthenticated(true);
        } catch {
          setAuthenticated(false);
        }
        setLoaded(true);
        return;
      }
      setAuthenticated(false);
      setLoaded(true);
    })();
  }, []);

  useEffect(() => {
    if (!authenticated) return;
    (async () => {
      try {
        if (apiMode) {
          const local = window.localStorage.getItem(STORAGE_KEY);
          if (local) {
            const parsed = JSON.parse(local);
            const result = validateImportedData(parsed);
            if (result.ok) {
              await apiRequest("/import", { method: "POST", body: JSON.stringify(result.data) });
              window.localStorage.removeItem(STORAGE_KEY);
              setToast("Dados locais migrados para o banco.");
            }
          }
          setData(await apiRequest("/state"));
        } else {
          const res = await storageAdapter.get(STORAGE_KEY);
          if (res && res.value) {
            const parsed = JSON.parse(res.value);
            const result = validateImportedData(parsed);
            setData(result.ok ? result.data : seedData());
          } else setData(seedData());
        }
      } catch (err) {
        if (apiMode) {
          firstSave.current = true;
          setData(null);
          setAuthenticated(false);
          setAuthMessage(err?.status === 401
            ? "Sua sessão expirou. Entre novamente para carregar os dados do backend."
            : "Não foi possível carregar os dados do backend. Entre novamente ou verifique a conexão com a API.");
          return;
        }
        setData(seedData());
      } finally {
        setLoaded(true);
      }
    })();
  }, [authenticated, apiMode]);

  useEffect(() => {
    if (!authenticated || !loaded || !data) return;
    if (firstSave.current) { firstSave.current = false; return; }
    const t = setTimeout(() => {
      if (apiMode) apiRequest("/state", { method: "PUT", body: JSON.stringify(data) }).catch(() => setToast("Não foi possível salvar no backend."));
      else storageAdapter.set(STORAGE_KEY, JSON.stringify(data)).catch(() => {});
    }, 400);
    return () => clearTimeout(t);
  }, [authenticated, apiMode, data, loaded]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 2200);
    return () => clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    setMobileNavOpen(false);
  }, [tab, companyId]);

  useEffect(() => {
    if (!mobileNavOpen) return undefined;
    const previousOverflow = document.body.style.overflow;
    const handleKeyDown = (event) => {
      if (event.key === "Escape") setMobileNavOpen(false);
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [mobileNavOpen]);

  if (authenticated === null || !loaded) {
    return <div className="loading-screen"><Style />Carregando...</div>;
  }

  if (!authenticated) {
    return <LoginView apiMode={apiMode} message={authMessage} onLogin={() => { firstSave.current = true; setAuthMessage(""); setData(null); setLoaded(false); setAuthenticated(true); }} />;
  }

  if (!data) {
    return <div className="loading-screen"><Style />Carregando...</div>;
  }

  const company = data.companies.find((c) => c.id === companyId) || null;
  const tiposAgente = uniqueTipoAgenteOptions(data.tiposAgente?.length ? data.tiposAgente : TIPOS_AGENTE);
  const basesLegaisCustom = data.basesLegaisCustom || [];
  const resetScrollTop = () => {
    requestAnimationFrame(() => {
      window.scrollTo({ top: 0, left: 0, behavior: "auto" });
      document.querySelector(".main-area")?.scrollTo({ top: 0, left: 0, behavior: "auto" });
    });
  };
  const goTab = (nextTab) => {
    setTab(nextTab);
    resetScrollTop();
  };

  const updateCompany = (updated) => setData((d) => ({ ...d, companies: d.companies.map((c) => c.id === updated.id ? updated : c) }));
  const addCompany = (fields) => {
    const nc = { id: uid("c"), ...COMPANY_EXTENSION_DEFAULTS, ...fields, encarregados: [], agentes: [], processos: [] };
    setData((d) => ({ ...d, companies: [...d.companies, nc] }));
    setCompanyId(nc.id); goTab("cadastro"); setShowCompanyModal(false);
    setToast("Cliente cadastrado.");
  };

  const addCatalogoItem = (descricao, tipo) => {
    const id = uid("d");
    setData((d) => ({ ...d, catalogoDados: [...d.catalogoDados, { id, descricao, tipo }] }));
    return id;
  };
  const saveCatalogoItem = (item) => {
    const exists = Boolean(item.id);
    const saved = exists ? item : { ...item, id: uid("d") };
    setData((d) => ({
      ...d,
      catalogoDados: exists ? d.catalogoDados.map((current) => current.id === saved.id ? saved : current) : [...d.catalogoDados, saved],
    }));
    setShowCatalogoModal(false);
    setEditingCatalogo(null);
    setToast(exists ? "Categoria atualizada." : "Categoria cadastrada.");
  };
  const deleteCatalogoItem = (id) => {
    setData((d) => ({ ...d, catalogoDados: d.catalogoDados.filter((item) => item.id !== id) }));
    setToast("Categoria removida.");
  };
  const saveReferencia = (base) => {
    const exists = Boolean(base.id);
    const saved = exists ? base : { ...base, id: uid("bl") };
    setData((d) => ({
      ...d,
      basesLegaisCustom: exists
        ? (d.basesLegaisCustom || []).map((current) => current.id === saved.id ? saved : current)
        : [...(d.basesLegaisCustom || []), saved],
    }));
    setShowReferenciasModal(false);
    setEditingReferencia(null);
    setToast(exists ? "Base legal atualizada." : "Base legal cadastrada.");
  };
  const deleteReferencia = (id) => {
    setData((d) => ({ ...d, basesLegaisCustom: (d.basesLegaisCustom || []).filter((base) => base.id !== id) }));
    setToast("Base legal removida.");
  };
  const saveTipoAgente = (nome, previous) => {
    setData((d) => {
      const currentTipos = d.tiposAgente?.length ? d.tiposAgente : TIPOS_AGENTE;
      const nextTipos = previous
        ? currentTipos.map((tipo) => tipo === previous ? nome : tipo)
        : [...currentTipos, nome];
      const companies = previous ? d.companies.map((companyItem) => ({
        ...companyItem,
        tipo: companyItem.tipo === previous ? nome : companyItem.tipo,
        processos: companyItem.processos.map((processo) => ({
          ...processo,
          tipoAgentePrincipal: processo.tipoAgentePrincipal === previous ? nome : processo.tipoAgentePrincipal,
          outrosAgentes: (processo.outrosAgentes || []).map((agente) => ({ ...agente, tipo: agente.tipo === previous ? nome : agente.tipo })),
        })),
      })) : d.companies;
      return { ...d, tiposAgente: nextTipos, companies };
    });
    setShowTipoAgenteModal(false);
    setEditingTipoAgente(null);
    setToast(previous ? "Tipo de agente atualizado." : "Tipo de agente cadastrado.");
  };
  const deleteTipoAgente = (nome) => {
    if (TIPOS_AGENTE.includes(nome)) return;
    setData((d) => ({ ...d, tiposAgente: (d.tiposAgente?.length ? d.tiposAgente : TIPOS_AGENTE).filter((tipo) => tipo !== nome) }));
    setToast("Tipo de agente removido.");
  };

  const goCompany = (id) => {
    setCompanyId(id);
    goTab(id ? "overview" : "dashboard");
    setProcessId(null);
  };
  const openCompanyModal = () => {
    setEditingCompany(null);
    setShowCompanyModal(true);
  };
  const closeMobileNavigation = () => setMobileNavOpen(false);
  const selectFromNavigation = (id) => {
    goCompany(id);
    closeMobileNavigation();
  };
  const addCompanyFromNavigation = () => {
    openCompanyModal();
    closeMobileNavigation();
  };
  const openCatalogoFromNavigation = () => {
    setCompanyId(null);
    goTab("catalogo");
    setProcessId(null);
    closeMobileNavigation();
  };
  const openReferenciasFromNavigation = () => {
    setCompanyId(null);
    goTab("referencias");
    setProcessId(null);
    closeMobileNavigation();
  };
  const openTiposAgenteFromNavigation = () => {
    setCompanyId(null);
    goTab("tiposAgente");
    setProcessId(null);
    closeMobileNavigation();
  };

  const openProcess = (id) => { setProcessId(id); goTab("processo"); };
  const newProcess = () => { setProcessId(null); goTab("processo"); };
  const saveProcess = (draft) => {
    const exists = company.processos.some((p) => p.id === draft.id);
    const processos = exists ? company.processos.map((p) => p.id === draft.id ? draft : p) : [...company.processos, { ...draft, dataRevisao: todayISO() }];
    updateCompany({ ...company, processos });
    goTab("processos"); setProcessId(null);
    setToast("Processo salvo.");
  };
  const deleteProcess = (id) => {
    updateCompany({ ...company, processos: company.processos.filter((p) => p.id !== id) });
    setToast("Processo removido.");
  };
  const logout = async () => {
    firstSave.current = true;
    setAuthenticated(false);
    setData(null);
    setLoaded(true);
    if (apiMode) await apiRequest("/auth/logout", { method: "POST" }).catch(() => {});
  };
  const logoutFromNavigation = () => {
    closeMobileNavigation();
    logout();
  };

  const exportJSON = () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = "mapa-lgpd-backup.json"; a.click();
    URL.revokeObjectURL(url);
  };
  const importJSON = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result);
        const result = validateImportedData(parsed);
        if (result.ok) {
          if (apiMode) {
            apiRequest("/import", { method: "POST", body: JSON.stringify(result.data) })
              .then((saved) => {
                setData(saved);
                setCompanyId(null);
                goTab("dashboard");
                setImportErrors([]);
                setToast("Backup importado.");
              })
              .catch((err) => {
                setImportErrors(err.payload?.errors || ["Não foi possível importar no backend."]);
                setToast("Arquivo inválido. O estado atual foi mantido.");
              });
            return;
          }
          setData(result.data);
          setCompanyId(null);
          goTab("dashboard");
          setImportErrors([]);
          setToast("Backup importado.");
        } else {
          setImportErrors(result.errors);
          setToast("Arquivo inválido. O estado atual foi mantido.");
        }
      } catch {
        setImportErrors(["Não foi possível ler o arquivo como JSON válido."]);
        setToast("Arquivo inválido. O estado atual foi mantido.");
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  const activeProcess = company && processId ? company.processos.find((p) => p.id === processId) : null;

  return (
    <div className="app-shell">
      <Style />
      <header className="mobile-shell-bar no-print">
        <button
          type="button"
          className="mobile-menu-btn"
          onClick={() => setMobileNavOpen(true)}
          aria-label="Abrir menu de navegação"
          aria-expanded={mobileNavOpen}
        >
          <Menu size={20} />
        </button>
        <div className="mobile-brand">
          <div className="mobile-brand-name">DGT</div>
          <div className="mobile-brand-sub">Registro de Atividades de Tratamento</div>
        </div>
      </header>
      <Sidebar
        className="desktop-sidebar"
        companies={data.companies}
        activeId={companyId}
        onSelect={selectFromNavigation}
        onAddCompany={addCompanyFromNavigation}
        onOpenCatalogo={openCatalogoFromNavigation}
        onOpenReferencias={openReferenciasFromNavigation}
        onOpenTiposAgente={openTiposAgenteFromNavigation}
        onLogout={logoutFromNavigation}
        view={company ? tab : tab}
      />
      {mobileNavOpen && (
        <div
          className="mobile-nav-backdrop no-print"
          onMouseDown={(e) => { if (e.target === e.currentTarget) closeMobileNavigation(); }}
        >
          <div className="mobile-nav-panel" role="dialog" aria-modal="true" aria-label="Menu de navegação">
            <button type="button" className="icon-btn mobile-nav-close" onClick={closeMobileNavigation} aria-label="Fechar menu">
              <X size={18} />
            </button>
            <Sidebar
              className="drawer-sidebar"
              companies={data.companies}
              activeId={companyId}
              onSelect={selectFromNavigation}
              onAddCompany={addCompanyFromNavigation}
              onOpenCatalogo={openCatalogoFromNavigation}
              onOpenReferencias={openReferenciasFromNavigation}
              onOpenTiposAgente={openTiposAgenteFromNavigation}
              onLogout={logoutFromNavigation}
              view={company ? tab : tab}
            />
          </div>
        </div>
      )}

      <main className="main-area">
        {!company && tab === "dashboard" && (
          <Dashboard data={data} onSelectCompany={goCompany} onAddCompany={openCompanyModal} />
        )}
        {!company && tab === "catalogo" && (
          <CatalogoListView
            catalogo={data.catalogoDados}
            onNew={() => { setEditingCatalogo(null); setShowCatalogoModal(true); }}
            onEdit={(item) => { setEditingCatalogo(item); setShowCatalogoModal(true); }}
            onDelete={deleteCatalogoItem}
          />
        )}
        {!company && tab === "referencias" && (
          <ReferenciasListView
            basesLegaisCustom={basesLegaisCustom}
            onNew={() => { setEditingReferencia(null); setShowReferenciasModal(true); }}
            onEdit={(base) => { setEditingReferencia(base); setShowReferenciasModal(true); }}
            onDelete={deleteReferencia}
          />
        )}
        {!company && tab === "tiposAgente" && (
          <TipoAgenteListView
            tiposAgente={tiposAgente}
            onNew={() => { setEditingTipoAgente(null); setShowTipoAgenteModal(true); }}
            onEdit={(tipo) => { setEditingTipoAgente(tipo); setShowTipoAgenteModal(true); }}
            onDelete={deleteTipoAgente}
          />
        )}

        {company && (
          <>
            <div className="tab-strip no-print">
              <button className={tab === "overview" ? "active" : ""} onClick={() => goTab("overview")}>Visão geral</button>
              <button className={tab === "cadastro" ? "active" : ""} onClick={() => goTab("cadastro")}>Cadastro</button>
              <button className={(tab === "processos" || tab === "processo") ? "active" : ""} onClick={() => goTab("processos")}>Processos</button>
              <div className="tab-strip-spacer" />
              <button className="tab-tool" onClick={exportJSON}><Download size={13} /> Exportar</button>
              <button className="tab-tool" onClick={() => fileInputRef.current?.click()}><Upload size={13} /> Importar</button>
              <input ref={fileInputRef} type="file" accept="application/json" hidden onChange={importJSON} />
            </div>

            {tab === "overview" && (
              <div className="view">
                <div className="view-head">
                  <div>
                    <h1 className="serif">{company.razaoSocial}</h1>
                    <p className="muted mono">{company.cnpj}</p>
                  </div>
                  <Badge tone={company.tipo === "Controlador" ? "teal" : "gold"}>{company.tipo}</Badge>
                </div>
                <div className="stat-grid">
                  <div className="stat-card"><FileText size={18} className="stat-icon" /><div className="stat-num">{company.processos.length}</div><div className="stat-label">Processos</div></div>
                  <div className="stat-card"><Users size={18} className="stat-icon" /><div className="stat-num">{company.encarregados.length}</div><div className="stat-label">Encarregados</div></div>
                  <div className="stat-card"><Landmark size={18} className="stat-icon" /><div className="stat-num">{company.agentes.length}</div><div className="stat-label">Agentes / terceiros</div></div>
                  <div className="stat-card accent"><AlertTriangle size={18} className="stat-icon" /><div className="stat-num">{company.processos.filter((p) => processoTemSensivel(p, data.catalogoDados)).length}</div><div className="stat-label">Com dado sensível</div></div>
                </div>
                <h2 className="section-title serif">Processos recentes</h2>
                <div className="proc-list">
                  {[...company.processos].sort((a, b) => (b.dataRevisao || "").localeCompare(a.dataRevisao || "")).slice(0, 6).map((p) => (
                    <div className="proc-row" key={p.id} onClick={() => openProcess(p.id)}>
                      <div className="proc-row-code mono">#{p.codigo}</div>
                      <div className="proc-row-main">
                        <div className="proc-row-name serif">{p.nome}</div>
                        <div className="proc-row-meta">Revisado em {fmtDate(p.dataRevisao)}</div>
                      </div>
                      <ChevronRight size={16} />
                    </div>
                  ))}
                  {company.processos.length === 0 && <p className="muted small">Nenhum processo cadastrado ainda.</p>}
                </div>
              </div>
            )}

            {tab === "cadastro" && <CadastroView company={company} onUpdate={updateCompany} tiposAgente={tiposAgente} />}

            {tab === "processos" && (
              <ProcessosListView
                company={company} catalogo={data.catalogoDados}
                onOpen={openProcess} onNew={newProcess} onDelete={deleteProcess}
              />
            )}

            {tab === "processo" && !activeProcess && processId === null && (
              <ProcessoForm
                company={company} processo={null}
                onSave={saveProcess} onCancel={() => goTab("processos")}
                catalogo={data.catalogoDados} onAddCatalogo={addCatalogoItem}
                tiposAgente={tiposAgente} basesLegaisCustom={basesLegaisCustom}
              />
            )}
            {tab === "processo" && activeProcess && (
              <ProcessoForm
                company={company} processo={activeProcess}
                onSave={saveProcess} onCancel={() => goTab("processos")}
                catalogo={data.catalogoDados} onAddCatalogo={addCatalogoItem}
                tiposAgente={tiposAgente} basesLegaisCustom={basesLegaisCustom}
              />
            )}
          </>
        )}
      </main>

      {showCatalogoModal && (
        <CatalogoModal
          initial={editingCatalogo}
          onSave={saveCatalogoItem}
          onClose={() => { setShowCatalogoModal(false); setEditingCatalogo(null); }}
        />
      )}
      {showReferenciasModal && (
        <ReferenciasModal
          initial={editingReferencia}
          onSave={saveReferencia}
          onClose={() => { setShowReferenciasModal(false); setEditingReferencia(null); }}
        />
      )}
      {showTipoAgenteModal && (
        <TipoAgenteModal
          initial={editingTipoAgente}
          tiposAgente={tiposAgente}
          onSave={saveTipoAgente}
          onClose={() => { setShowTipoAgenteModal(false); setEditingTipoAgente(null); }}
        />
      )}
      {showCompanyModal && (
        <CompanyModal
          initial={editingCompany}
          onSave={addCompany}
          onClose={() => setShowCompanyModal(false)}
          tiposAgente={tiposAgente}
        />
      )}
      {importErrors.length > 0 && (
        <Modal title="Importação inválida" onClose={() => setImportErrors([])} wide>
          <p className="muted small">O backup não foi importado. Corrija os erros abaixo e tente novamente.</p>
          <ul className="import-error-list">
            {importErrors.map((err, index) => <li key={index}>{err}</li>)}
          </ul>
        </Modal>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Styles                                                               */
/* ------------------------------------------------------------------ */

function Style() {
  return (
    <style>{`
      :root {
        --ink: #12203B;
        --ink-2: #1C2E52;
        --paper: #F6F4EC;
        --paper-2: #FCFBF7;
        --line: #DCD5C2;
        --accent: #2F6F62;
        --accent-soft: #E4ECE7;
        --gold: #B8863E;
        --gold-soft: #F2E7D2;
        --danger: #A23B37;
        --danger-soft: #F3E1DE;
        --text: #1E2430;
        --muted: #746D5D;
        --serif: Georgia, 'Iowan Old Style', 'Palatino Linotype', 'Book Antiqua', serif;
        --sans: -apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif;
        --mono: ui-monospace, 'SF Mono', 'Cascadia Code', Consolas, monospace;
      }
      * { box-sizing: border-box; }
      html, body, #root { width:100%; min-height:100%; }
      body { margin:0; overflow-x:hidden; }
      .app-shell {
        display: flex; min-height: 100vh; width:100%; overflow-x:hidden; background: var(--paper);
        font-family: var(--sans); color: var(--text);
        background-image: radial-gradient(circle, #00000008 1px, transparent 1px);
        background-size: 22px 22px;
      }
      .loading-screen { display:flex; align-items:center; justify-content:center; height:100vh; font-family: var(--sans); color: var(--muted); }
      .serif { font-family: var(--serif); }
      .mono { font-family: var(--mono); }
      .muted { color: var(--muted); }
      .small { font-size: 12.5px; }

      /* Login */
      .login-screen {
        min-height: 100vh; display:flex; align-items:center; justify-content:center; padding:24px;
        background: var(--paper); font-family: var(--sans); color: var(--text);
        background-image: radial-gradient(circle, #00000008 1px, transparent 1px);
        background-size: 22px 22px;
      }
      .login-card {
        width: 380px; max-width:100%; background: var(--paper-2); border:1px solid var(--line);
        border-radius: 14px; padding: 22px; box-shadow: 0 18px 45px #12203B22;
      }
      .login-brand {
        background: var(--ink); color: #EDE9DC; border-radius: 10px; border-bottom: none;
        margin: 0 0 18px; padding: 14px;
      }
      .login-error { margin: -4px 0 12px; color: var(--danger); font-size: 12.5px; }
      .login-config-warning {
        margin: -4px 0 12px; color: var(--danger); background: var(--danger-soft);
        border: 1px solid #d8b9b6; border-radius: 8px; padding: 10px 12px;
        font-size: 12.5px; line-height: 1.4;
      }

      /* Sidebar */
      .sidebar {
        width: 252px; flex-shrink: 0; background: var(--ink); color: #EDE9DC;
        display: flex; flex-direction: column; padding: 20px 14px;
        position: sticky; top: 0; height: 100vh; overflow-y: auto;
      }
      .brand { display:flex; gap:10px; align-items:flex-start; padding: 4px 6px 18px; border-bottom: 1px solid #ffffff1a; margin-bottom: 14px; }
      .brand-mark { width:34px; height:34px; border-radius: 8px; background: var(--accent); display:flex; align-items:center; justify-content:center; flex-shrink:0; color:#EDE9DC; }
      .brand-name { font-family: var(--serif); font-size: 15.5px; line-height:1.2; }
      .brand-sub { font-size: 10.5px; color: #B9B4A4; margin-top: 2px; line-height:1.3; }
      .sidebar-section-label { font-size: 10px; letter-spacing: .08em; text-transform: uppercase; color: #8D8874; margin: 14px 8px 6px; }
      .company-tabs { display:flex; flex-direction:column; gap:3px; }
      .company-tab {
        display:flex; align-items:center; gap:9px; padding: 8px 9px; border-radius: 8px; border:none;
        background: transparent; color: #DCD8C9; cursor:pointer; text-align:left; font-size:13px; font-family: var(--sans);
      }
      .company-tab:hover { background: #ffffff10; }
      .company-tab.active { background: var(--accent); color: #fff; }
      .company-tab .tab-index { width:20px; height:20px; border-radius:5px; background:#ffffff1a; display:flex; align-items:center; justify-content:center; font-size:10.5px; flex-shrink:0; font-family: var(--serif); }
      .company-tab.active .tab-index { background: #ffffff2a; }
      .tab-name { flex:1; min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
      .tab-dot { width:6px; height:6px; border-radius:50%; flex-shrink:0; }
      .tab-dot.ok { background: var(--gold); }
      .tab-dot.empty { background: #ffffff30; }
      .company-tab.add { color:#B9B4A4; }
      .side-links { display:flex; flex-direction:column; gap:2px; }
      .side-link { display:flex; align-items:center; gap:9px; padding:8px 9px; border-radius:8px; border:none; background:transparent; color:#DCD8C9; cursor:pointer; text-align:left; font-size:13px; font-family: var(--sans); }
      .side-link:hover { background:#ffffff10; }
      .side-link.active { background:#ffffff14; color:#fff; }
      .sidebar-foot { margin-top:auto; display:flex; align-items:center; justify-content:space-between; gap:8px; font-size:10.5px; color:#8D8874; padding: 12px 8px 2px; }
      .sidebar-foot div { display:flex; align-items:center; gap:6px; }
      .logout-btn { background:#ad1234; border:1px solid #ffffff18; color:#DCD8C9; border-radius:7px; padding:5px 8px; cursor:pointer; font-size:11px; font-family: var(--sans); }
      .logout-btn:hover { background:#999999; color:#000; }

      /* Mobile navigation */
      .mobile-shell-bar, .mobile-nav-backdrop { display:none; }

      /* Main area */
      .main-area { flex:1; min-width:0; padding: 26px 40px 60px; }
      .tab-strip { display:flex; align-items:center; gap:4px; min-width:0; border-bottom:1px solid var(--line); margin-bottom: 24px; }
      .tab-strip button { background:none; border:none; padding:10px 14px; font-size:13.5px; color:var(--muted); cursor:pointer; border-bottom:2px solid transparent; font-family: var(--sans); }
      .tab-strip button.active { color: var(--ink); border-bottom-color: var(--accent); font-weight:600; }
      .tab-strip-spacer { flex:1; }
      .tab-tool { display:flex; align-items:center; gap:5px; color: var(--muted); font-size:12px; }
      .tab-tool:hover { color: var(--ink); }

      .view { max-width: 980px; width:100%; min-width:0; }
      .view-head { display:flex; align-items:flex-start; justify-content:space-between; gap: 16px; margin-bottom: 22px; }
      .view-head h1 { margin:0 0 3px; font-size: 25px; }
      .view-head p { margin:0; }
      .head-actions { display:flex; align-items:center; gap:8px; flex-wrap: wrap; justify-content: flex-end; }
      .back-link { display:flex; align-items:center; gap:5px; background:none; border:none; color: var(--accent); font-size:12.5px; padding:0 0 8px; cursor:pointer; font-family: var(--sans); }

      .section-title { font-size:17px; margin: 30px 0 12px; }

      /* Stat grid */
      .stat-grid { display:grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap:12px; margin-bottom: 6px; }
      .stat-card { background: var(--paper-2); border:1px solid var(--line); border-radius: 10px; padding: 16px; position:relative; }
      .stat-card.accent { border-color: #d8b9b6; background: var(--danger-soft); }
      .stat-icon { color: var(--accent); margin-bottom: 8px; }
      .stat-card.accent .stat-icon { color: var(--danger); }
      .stat-num { font-family: var(--serif); font-size: 28px; line-height:1; }
      .stat-label { font-size: 12px; color: var(--muted); margin-top:4px; }

      /* Company grid (dashboard) */
      .company-grid { display:grid; grid-template-columns: repeat(auto-fill, minmax(230px, 1fr)); gap:12px; }
      .company-card { text-align:left; background: var(--paper-2); border:1px solid var(--line); border-radius:10px; padding:16px; cursor:pointer; font-family: var(--sans); }
      .company-card:hover { border-color: var(--accent); }
      .company-card-top { display:flex; align-items:center; justify-content:space-between; margin-bottom:10px; }
      .company-card-mark { width:30px; height:30px; border-radius:7px; background: var(--ink); color:#EDE9DC; display:flex; align-items:center; justify-content:center; font-family: var(--serif); font-size:12px; }
      .company-card-name { font-size:16px; margin-bottom:2px; }
      .company-card-cnpj { font-size:11.5px; color: var(--muted); margin-bottom:10px; }
      .company-card-stats { display:flex; gap:12px; font-size:11.5px; color: var(--muted); }
      .company-card-stats span { display:flex; align-items:center; gap:4px; }

      .empty-state { display:flex; flex-direction:column; align-items:center; gap:10px; padding: 40px 20px; color: var(--muted); border:1px dashed var(--line); border-radius:12px; text-align:center; }

      /* Panels & fields */
      .panel { background: var(--paper-2); border:1px solid var(--line); border-radius: 12px; padding: 20px; margin-bottom: 16px; }
      .panel-title { font-size:14px; margin:0 0 14px; text-transform:uppercase; letter-spacing:.05em; color: var(--muted); font-family: var(--sans); font-weight:700; }
      .panel-head-row { display:flex; justify-content:space-between; align-items:center; margin-bottom:6px; }
      .panel-head-row .panel-title { margin-bottom:0; }

      .form-section { border-bottom:1px solid var(--line); margin-bottom:18px; padding-bottom:18px; }
      .form-section-title { font-size:11.5px; margin:0 0 14px; text-transform:uppercase; letter-spacing:.08em; color: var(--muted); font-family: var(--sans); font-weight:800; }
      .contractor-grid { display:grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) minmax(240px, .75fr); gap:28px; align-items:start; }
      .contractor-grid .form-section { border-bottom:none; margin-bottom:0; padding-bottom:0; }
      .form-side-panel { border:1px solid var(--line); background: var(--paper-2); border-radius:18px; padding:22px; }
      .form-side-panel h4 { margin:0 0 10px; font-size:14px; color: var(--ink); }
      .legal-form-grid { display:grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap:24px; align-items:start; border-bottom:1px solid var(--line); margin-bottom:18px; padding-bottom:18px; }
      .ta-large { min-height:226px; }
      .choice-card-grid { display:grid; grid-template-columns:1fr 1fr; gap:16px; margin:4px 0 8px; }
      .choice-card { min-height:84px; border:1px solid var(--line); border-radius:16px; background:#fff; color:var(--muted); display:flex; flex-direction:column; align-items:center; justify-content:center; gap:10px; font-size:11.5px; font-weight:800; text-transform:uppercase; letter-spacing:.05em; cursor:pointer; font-family:var(--sans); }
      .choice-card.selected { border-color:var(--accent); color:var(--accent); background:var(--accent-soft); }
      .segment-row { display:grid; grid-template-columns:1fr 1fr; gap:8px; }
      .segment-btn { height:42px; border:1px solid var(--line); border-radius:12px; background:#fff; color:var(--muted); font-size:12px; font-weight:800; text-transform:uppercase; cursor:pointer; font-family:var(--sans); }
      .segment-btn.active { border-color:var(--accent); color:var(--accent); background:var(--accent-soft); }
      .agent-type-chip { display:inline-flex; align-items:center; gap:6px; border:1px solid var(--line); border-radius:99px; padding:6px 8px 6px 12px; background:#fff; font-size:12.5px; }
      .ref-item-actions { display:flex; justify-content:space-between; gap:12px; align-items:flex-start; }
      .ref-item-actions > div { min-width:0; }
      .ref-item-edit { display:flex; flex-direction:column; gap:12px; }
      .record-actions, .inline-edit-actions, .catalog-record-actions { display:flex; align-items:center; justify-content:flex-end; gap:8px; flex-shrink:0; }
      .inline-edit-actions { padding-top:4px; }

      .field { display:flex; flex-direction:column; gap:8px; margin-bottom:16px; min-width:0; }
      .field-label { font-size:11.5px; color: var(--muted); font-weight:800; text-transform:uppercase; letter-spacing:.035em; }
      .req { color: var(--danger); margin-left:3px; }
      .field-hint { font-size:11px; color: var(--muted); }
      .ti, .ta, .sel {
        border:1px solid var(--line); border-radius:12px; padding:0 14px; font-size:13.5px;
        font-family: var(--sans); background:#fff; color: var(--text); width:100%;
        min-width:0; transition: border-color .15s ease, box-shadow .15s ease, background .15s ease;
      }
      .ti, .sel { height:42px; }
      .ta { min-height:92px; padding:12px 14px; resize: vertical; line-height:1.45; }
      .ti:focus, .ta:focus, .sel:focus { outline:none; border-color: var(--accent); box-shadow: 0 0 0 3px var(--accent-soft); background:#fff; }
      .ti:disabled, .ta:disabled, .sel:disabled { opacity:.68; cursor:not-allowed; background: var(--paper); }
      .ti[aria-invalid="true"], .ta[aria-invalid="true"], .sel[aria-invalid="true"] { border-color: var(--danger); box-shadow: 0 0 0 3px var(--danger-soft); }
      .input-shell { position:relative; display:block; width:100%; }
      .input-shell .ti { padding-left:38px; }
      .input-icon { position:absolute; left:14px; top:50%; transform:translateY(-50%); color:var(--muted); pointer-events:none; z-index:1; }
      .sel-wrap { position:relative; }
      .sel { appearance:none; padding-right: 36px; cursor:pointer; }
      .sel-caret { position:absolute; right:14px; top:50%; transform:translateY(-50%); pointer-events:none; color:var(--muted); }

      .grid-2 { display:grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap:16px; align-items:start; }
      .grid-3 { display:grid; grid-template-columns: minmax(0, 2fr) minmax(0, 1fr) minmax(0, 1fr); gap:14px; align-items:start; }
      .grid-4 { display:grid; grid-template-columns: minmax(0, 1.4fr) minmax(0, 1fr) minmax(0, 1.3fr) minmax(0, 1fr); gap:14px; align-items:start; }
      @media (max-width: 980px) { .contractor-grid { grid-template-columns:1fr; gap:18px; } }
      @media (max-width: 760px) { .grid-2, .grid-3, .grid-4, .legal-form-grid, .choice-card-grid { grid-template-columns: 1fr; gap:0; } }

      .table-like { display:flex; flex-direction:column; gap:8px; }
      .row-card { border:1px solid var(--line); border-radius:9px; padding:12px; position:relative; min-width:0; background:#fff; }
      .row-card-actions { position:absolute; top:8px; right:8px; }

      /* Buttons */
      .btn { min-height:40px; display:inline-flex; align-items:center; justify-content:center; gap:7px; font-size:13px; font-family: var(--sans); border-radius:11px; padding:9px 16px; cursor:pointer; border:1px solid transparent; white-space: nowrap; font-weight:700; }
      .btn-primary { background: var(--ink); color:#F6F4EC; }
      .btn-primary:hover { background: var(--ink-2); }
      .btn-primary:disabled { opacity:.4; cursor:not-allowed; }
      .btn-secondary { background:#fff; border-color: var(--line); color: var(--text); }
      .btn-secondary:hover { border-color: var(--muted); }
      .btn-ghost { background:transparent; color: var(--accent); border-color: var(--accent-soft); }
      .btn-ghost:hover { background: var(--accent-soft); }
      .icon-btn { background:none; border:none; color: var(--muted); cursor:pointer; padding:5px; border-radius:6px; display:flex; }
      .icon-btn:hover { background:#00000010; }
      .icon-btn.danger { color: var(--danger); }
      .icon-btn.corner { position:absolute; top:10px; right:10px; }
      .link-danger { background:none; border:none; color: var(--danger); font-size:12px; cursor:pointer; padding:0; font-family: var(--sans); font-weight:600; }
      .link-muted { background:none; border:none; color: var(--muted); font-size:12px; cursor:pointer; padding:0; margin-left:8px; font-family: var(--sans); }
      .confirm-bar { display:flex; align-items:center; white-space:nowrap; }

      .badge { font-size:11px; padding:3px 9px; border-radius:99px; font-weight:600; display:inline-flex; align-items:center; }
      .badge-neutral { background:#00000010; color: var(--muted); }
      .badge-teal { background: var(--accent-soft); color: var(--accent); }
      .badge-gold { background: var(--gold-soft); color: var(--gold); }
      .badge-danger { background: var(--danger-soft); color: var(--danger); }

      /* Search */
      .search-bar { display:flex; align-items:center; gap:8px; border:1px solid var(--line); background:#fff; border-radius:8px; padding:8px 12px; margin-bottom:16px; color: var(--muted); }
      .search-bar input { border:none; outline:none; font-size:13.5px; flex:1; min-width:0; font-family: var(--sans); background:transparent; }
      .search-bar.small { padding:6px 10px; margin-bottom:10px; }

      /* Process list */
      .proc-list { display:flex; flex-direction:column; gap:8px; }
      .proc-row { display:flex; align-items:center; gap:14px; min-width:0; background:#fff; border:1px solid var(--line); border-radius:10px; padding:12px 14px; cursor:pointer; }
      .proc-row:hover { border-color: var(--accent); }
      .proc-row-code { color: var(--muted); font-size:12px; width:34px; }
      .proc-row-main { flex:1; min-width:0; }
      .proc-row-name { font-size:15px; overflow-wrap:anywhere; }
      .proc-row-meta { font-size:11.5px; color: var(--muted); margin-top:2px; overflow-wrap:anywhere; }
      .proc-row-badges { display:flex; gap:6px; flex-shrink:0; flex-wrap:wrap; justify-content:flex-end; }
      .proc-row-actions { display:flex; align-items:center; gap:2px; flex-shrink:0; }

      /* Accordion */
      .accordion { border:1px solid var(--line); border-radius:11px; background: var(--paper-2); margin-bottom:12px; overflow:hidden; }
      .accordion-head { width:100%; display:flex; align-items:center; gap:8px; padding:13px 16px; background:none; border:none; cursor:pointer; text-align:left; font-family: var(--sans); color: var(--text); }
      .accordion-title { font-size:14px; font-weight:600; }
      .accordion-sub { font-size:11.5px; color: var(--muted); margin-left:auto; padding-right:8px; }
      .accordion-warn { color: var(--danger); }
      .accordion-body { padding: 4px 18px 18px; border-top:1px solid var(--line); padding-top:14px; }

      .legal-cite { font-size:12px; color: var(--muted); background: var(--paper); border-left:3px solid var(--gold); padding:8px 10px; border-radius:4px; margin-top:-4px; }

      .chip-toggle-list, .dado-chip-list { display:flex; flex-wrap:wrap; gap:7px; margin-bottom:10px; }
      .chip-toggle, .dado-chip { border:1px solid var(--line); background:#fff; border-radius:99px; padding:6px 12px; font-size:12.5px; cursor:pointer; font-family: var(--sans); color: var(--text); }
      .chip-toggle.selected, .dado-chip.selected { background: var(--ink); color:#F6F4EC; border-color: var(--ink); }
      .dado-chip.sensivel { border-color: #d8b9b6; }
      .dado-chip.sensivel.selected { background: var(--danger); border-color: var(--danger); }
      .dado-add-row, .catalog-add-row { display:flex; gap:8px; margin-top:6px; }
      .dado-add-row .ti, .catalog-add-row .ti { flex:1; }
      .dado-add-row .sel-wrap, .catalog-add-row .sel-wrap { width:190px; flex-shrink:0; }

      .mini-list { display:flex; flex-direction:column; gap:8px; margin-bottom:10px; }
      .mini-row { display:grid; grid-template-columns: minmax(0, 1.4fr) minmax(0, 1fr) auto; gap:10px; align-items:end; }
      .mini-row .field { margin-bottom:0; }
      .mini-read-row { display:flex; justify-content:space-between; gap:12px; align-items:center; border:1px solid var(--line); background:var(--paper-2); border-radius:8px; padding:10px 12px; }
      .mini-read-row > div:first-child { min-width:0; }
      .mini-read-row strong { display:block; font-size:13px; line-height:1.35; overflow-wrap:anywhere; }
      .mini-read-row span { display:inline-flex; margin-top:4px; font-size:11.5px; color:var(--muted); border:1px solid var(--line); border-radius:99px; padding:3px 8px; background:#fff; }
      .agent-link-form { position:relative; z-index:2; border:1px solid var(--line); border-radius:9px; background:#fff; padding:12px; margin-bottom:12px; }
      .mini-row-actions { display:flex; justify-content:flex-end; gap:8px; }
      .agent-picker { margin-bottom:18px; }
      .agent-picker-footer { position:relative; z-index:1; margin-top:12px; }
      .danger-text { color:var(--danger); }

      .compart-card { border:1px solid var(--line); border-radius:10px; padding:14px; margin-bottom:10px; position:relative; background:#fff; }

      .form-footer { display:flex; justify-content:flex-end; gap:12px; margin-top: 22px; padding-top:18px; border-top:1px solid var(--line); }
      .form-footer .btn { min-width:128px; }

      /* Report */
      .report-sheet { background:#fff; border:1px solid var(--line); border-radius: 14px; padding: 32px 36px; position:relative; box-shadow: 0 1px 0 var(--line); }
      .report-stamp { position:absolute; top:24px; right:32px; display:flex; align-items:center; gap:5px; font-size:11px; color: var(--accent); border:1px solid var(--accent); border-radius:99px; padding:4px 10px; font-weight:600; }
      .report-head { border-bottom:2px solid var(--ink); padding-bottom:14px; margin-bottom:18px; }
      .report-head-name { font-size:19px; }
      .report-head-row { display:flex; align-items:center; gap:10px; margin: 4px 0; }
      .report-title-row { display:flex; justify-content:space-between; align-items:flex-end; margin-bottom:20px; }
      .report-eyebrow { font-size:11px; text-transform:uppercase; letter-spacing:.08em; color: var(--muted); }
      .report-title-row h2 { margin:2px 0 0; font-size:22px; }
      .report-dates { display:flex; gap:20px; font-size:13px; text-align:right; }
      .report-grid { display:grid; grid-template-columns:1fr 1fr; gap:22px; margin-bottom:18px; }
      .report-block { margin-bottom:18px; }
      .report-block h4 { font-size:11.5px; text-transform:uppercase; letter-spacing:.06em; color: var(--muted); margin:0 0 8px; }
      .report-block p { margin:0; font-size:13.5px; line-height:1.5; }
      .report-line { font-size:13px; margin-bottom:8px; line-height:1.4; }
      .report-tag-list { display:flex; flex-wrap:wrap; gap:6px; }
      .report-tag { font-size:11.5px; background: var(--accent-soft); color: var(--accent); padding:4px 10px; border-radius:99px; }
      .report-tag.sensitive { background: var(--danger-soft); color: var(--danger); }
      .report-table { width:100%; border-collapse:collapse; table-layout:fixed; font-size:12.5px; }
      .report-table th { text-align:left; font-size:11px; text-transform:uppercase; color:var(--muted); border-bottom:1px solid var(--line); padding:6px 8px; }
      .report-table td { padding:8px; border-bottom:1px solid var(--line); vertical-align:top; overflow-wrap:anywhere; }

      /* Catalog modal table */
      .catalog-list, .record-list { display:flex; flex-direction:column; gap:8px; }
      .catalog-table { display:flex; flex-direction:column; gap:8px; max-height: 380px; overflow-y:auto; padding-right:2px; }
      .catalog-row { display:grid; grid-template-columns: 2fr 1fr 1fr auto; gap:8px; align-items:center; }
      .catalog-record { display:flex; justify-content:space-between; gap:14px; align-items:flex-start; border:1px solid var(--line); background:var(--paper-2); border-radius:8px; padding:12px 14px; }
      .catalog-record-main { min-width:0; flex:1; }
      .catalog-record-main strong { display:block; font-size:13.5px; line-height:1.35; overflow-wrap:anywhere; }
      .catalog-record-main p { margin:7px 0 0; color:var(--muted); font-size:12px; line-height:1.45; overflow-wrap:anywhere; }
      .catalog-record-meta { display:flex; flex-wrap:wrap; gap:6px; margin-top:7px; }
      .catalog-record-meta span { font-size:11.5px; color:var(--muted); border:1px solid var(--line); border-radius:99px; padding:3px 8px; background:#fff; }
      .catalog-record-edit { display:block; background:#fff; }
      .catalog-edit-grid { display:grid; grid-template-columns: 1.4fr 1fr 1fr; gap:12px; align-items:start; }
      .catalog-edit-grid .field:last-child { grid-column:1 / -1; }
      .simple-record { display:flex; justify-content:space-between; gap:14px; align-items:center; border:1px solid var(--line); background:var(--paper-2); border-radius:8px; padding:12px 14px; }
      .simple-record > div:first-child { min-width:0; }
      .simple-record strong { display:block; font-size:13.5px; line-height:1.35; overflow-wrap:anywhere; }
      .simple-record p { margin:4px 0 0; color:var(--muted); font-size:12px; line-height:1.45; }

      .ref-h { font-size:12.5px; text-transform:uppercase; letter-spacing:.05em; color: var(--accent); margin: 18px 0 10px; }
      .ref-h:first-child { margin-top:0; }
      .ref-list { display:flex; flex-direction:column; gap:10px; margin-bottom: 8px; }
      .ref-item { border:1px solid var(--line); border-radius:8px; padding:10px 12px; background: var(--paper-2); }
      .ref-item strong { font-size:13px; }
      .ref-item p { font-size:12px; color: var(--muted); margin:4px 0 0; line-height:1.5; }
      .import-error-list { margin: 14px 0 0; padding-left: 20px; color: var(--danger); font-size: 12.5px; line-height: 1.5; }
      .import-error-list li { margin-bottom: 6px; }

      /* Modal */
      .modal-backdrop { position:fixed; inset:0; background:#12203Bcc; display:flex; align-items:center; justify-content:center; z-index:100; padding: 24px; }
      .modal { background:#fff; border-radius:22px; width: 560px; max-width:100%; max-height: calc(100vh - 48px); display:flex; flex-direction:column; overflow:hidden; box-shadow: 0 24px 70px #12203B42; }
      .modal-wide { width: min(1120px, calc(100vw - 48px)); }
      .modal-head { flex:0 0 auto; display:flex; justify-content:space-between; align-items:center; gap:16px; padding: 24px 28px; border-bottom:1px solid var(--line); background: var(--paper-2); }
      .modal-title-wrap { display:flex; align-items:center; gap:14px; min-width:0; }
      .modal-mark { width:40px; height:40px; border-radius:11px; background: var(--accent); color:#fff; display:flex; align-items:center; justify-content:center; flex-shrink:0; box-shadow: 0 8px 18px #12203B22; }
      .modal-head h3 { margin:0; font-family: var(--sans); font-size:19px; font-weight:800; line-height:1.2; overflow-wrap:anywhere; }
      .modal-close { flex-shrink:0; }
      .modal-body { padding: 26px 28px; overflow-y:auto; flex:1 1 auto; min-height:0; scroll-padding-bottom: 88px; }
      .modal-body > .form-footer:last-child { position:sticky; bottom:0; margin: 24px -28px 0; padding:18px 28px; background:#fff; }
      @media (max-width: 900px) {
        .app-shell { flex-direction:column; }
        .sidebar { width:100%; height:auto; position:static; overflow:visible; padding:12px 14px; }
        .brand { padding:0 4px 10px; margin-bottom:8px; }
        .sidebar-section-label { margin:8px 6px 5px; }
        .company-tabs, .side-links { flex-direction:row; flex-wrap:wrap; }
        .company-tab, .side-link { flex:1 1 180px; min-width:0; min-height:44px; padding:10px 9px; }
        .logout-btn { min-height:44px; padding:8px 12px; }
        .sidebar-foot { margin-top:8px; flex-wrap:wrap; padding-top:8px; }
        .main-area { padding:24px 28px 52px; }
        .stat-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
        .modal-wide { width: calc(100vw - 48px); }
      }
      @media (max-width: 768px) {
        .main-area { padding:22px 18px 44px; }
        .tab-strip { flex-wrap:wrap; gap:0 4px; }
        .tab-strip button { flex:1 1 auto; min-width:0; padding:10px 9px; }
        .tab-strip-spacer { display:none; }
        .tab-tool { flex:1 1 130px; justify-content:center; }
        .view-head { flex-direction:column; align-items:stretch; gap:12px; }
        .head-actions { width:100%; justify-content:flex-start; }
        .head-actions .btn { flex:1 1 auto; }
        .company-grid { grid-template-columns: minmax(0, 1fr); }
        .panel { padding:16px; }
        .form-footer { flex-wrap:wrap; }
        .form-footer .btn, .modal-close { min-width:44px; min-height:44px; align-items:center; justify-content:center; }
        .modal-body { padding-bottom:28px; scroll-padding-bottom:152px; }
        .modal-body > .form-footer:last-child { position:static; bottom:auto; }
        .proc-row-actions .icon-btn { min-width:44px; min-height:44px; align-items:center; justify-content:center; }
        .report-sheet { padding:24px 20px; }
        .report-stamp { position:static; width:max-content; max-width:100%; margin-bottom:14px; }
        .report-title-row { flex-direction:column; align-items:flex-start; gap:10px; }
        .report-dates { flex-wrap:wrap; gap:8px 16px; text-align:left; }
        .report-grid { grid-template-columns:1fr; gap:12px; }
      }
      @media (max-width: 767px) {
        .app-shell { flex-direction:column; }
        .desktop-sidebar { display:none; }
        .mobile-shell-bar {
          display:flex; align-items:center; gap:12px; position:sticky; top:0; z-index:80;
          min-height:58px; width:100%; padding:7px 14px; background:var(--ink); color:#EDE9DC;
          border-bottom:1px solid #ffffff1a; box-shadow:0 8px 24px #12203B24;
        }
        .mobile-menu-btn {
          width:44px; height:44px; flex:0 0 44px; display:flex; align-items:center; justify-content:center;
          border:1px solid #ffffff1a; border-radius:10px; background:#ffffff10; color:#EDE9DC; cursor:pointer;
        }
        .mobile-menu-btn:hover { background:#ffffff18; }
        .mobile-brand { min-width:0; }
        .mobile-brand-name { font-family:var(--serif); font-size:15.5px; line-height:1.2; }
        .mobile-brand-sub {
          color:#B9B4A4; font-size:10.5px; line-height:1.3; margin-top:2px;
          overflow:hidden; text-overflow:ellipsis; white-space:nowrap;
        }
        .mobile-nav-backdrop {
          position:fixed; inset:0; z-index:120; display:flex; align-items:stretch;
          background:#12203B99; padding:0; overflow:hidden;
        }
        .mobile-nav-panel {
          position:relative; width:min(20rem, calc(100vw - 3rem)); max-width:calc(100vw - 3rem);
          height:100%; min-width:0; background:var(--ink); box-shadow:18px 0 48px #00000030;
        }
        .mobile-nav-panel .sidebar.drawer-sidebar {
          display:flex; width:100%; max-width:100%; height:100%; position:static;
          overflow-y:auto; overflow-x:hidden; padding:20px 14px;
        }
        .mobile-nav-close {
          position:absolute; top:12px; right:12px; z-index:2; width:44px; height:44px;
          align-items:center; justify-content:center; background:#ffffff10; color:#EDE9DC; border:1px solid #ffffff1a;
        }
        .mobile-nav-panel .brand { padding-right:48px; }
        .mobile-nav-panel .brand-sub, .mobile-nav-panel .sidebar-section-label { display:block; }
        .mobile-nav-panel .company-tabs, .mobile-nav-panel .side-links {
          flex-direction:column; flex-wrap:nowrap; overflow-x:visible; gap:3px; padding-bottom:0; margin-bottom:0;
        }
        .mobile-nav-panel .company-tab, .mobile-nav-panel .side-link {
          width:100%; max-width:none; min-height:44px; flex:0 0 auto; padding:10px 9px;
        }
        .mobile-nav-panel .sidebar-foot { margin-top:auto; padding:12px 8px 2px; }
        .mobile-nav-panel .logout-btn { min-height:44px; padding:8px 12px; }
        .main-area, .view, .panel, .report-sheet { max-width:100%; overflow-x:hidden; }
        .btn, .tab-strip button, .segment-btn, .chip-toggle, .dado-chip, .icon-btn {
          min-height:44px;
        }
        .icon-btn { min-width:44px; align-items:center; justify-content:center; }
        .ti, .sel { min-height:44px; height:44px; }
        .chip-toggle, .dado-chip { display:inline-flex; align-items:center; }
      }
      @media (max-width: 640px) {
        .modal-backdrop { padding: 12px; align-items:flex-start; }
        .modal { width:100%; max-height: calc(100vh - 24px); border-radius:18px; }
        .modal-head { padding:18px 18px; }
        .modal-mark { width:36px; height:36px; border-radius:10px; }
        .modal-head h3 { font-size:17px; }
        .modal-body { padding:20px 18px 28px; scroll-padding-bottom: 152px; }
        .modal-body > .form-footer:last-child { position:static; bottom:auto; margin: 20px -18px 0; padding:14px 18px; flex-direction:column-reverse; }
        .sidebar { padding:10px 12px; }
        .brand { align-items:center; padding-bottom:8px; margin-bottom:6px; }
        .brand-mark { width:30px; height:30px; border-radius:7px; }
        .brand-sub, .sidebar-section-label { display:none; }
        .company-tabs, .side-links { flex-wrap:nowrap; overflow-x:auto; gap:4px; padding-bottom:4px; scrollbar-width:thin; }
        .company-tabs { margin-bottom:6px; }
        .company-tab, .side-link { flex:0 0 auto; max-width:172px; min-height:36px; }
        .sidebar-foot { margin-top:4px; padding:4px 2px 0; }
        .sidebar-foot div { font-size:10px; }
        .main-area { padding:18px 14px 36px; }
        .tab-strip button { flex:1 1 42%; }
        .stat-grid { grid-template-columns:1fr; }
        .company-card-stats { flex-wrap:wrap; }
        .panel { padding:14px; border-radius:10px; }
        .panel-head-row { flex-direction:column; align-items:flex-start; gap:8px; }
        .accordion-head { flex-wrap:wrap; align-items:flex-start; }
        .accordion-sub { width:100%; margin-left:0; padding-right:0; }
        .row-card-actions { position:static; display:flex; justify-content:flex-end; margin-top:8px; }
        .proc-row { flex-wrap:wrap; align-items:flex-start; gap:8px 10px; padding:12px; }
        .proc-row-code { width:auto; flex:0 0 auto; }
        .proc-row-main { flex:1 1 calc(100% - 52px); }
        .proc-row-badges { width:100%; justify-content:flex-start; }
        .proc-row-actions { margin-left:auto; gap:4px; }
        .proc-row-actions .icon-btn { min-width:44px; min-height:44px; align-items:center; justify-content:center; }
        .form-footer { flex-direction:column-reverse; align-items:stretch; }
        .form-footer .btn { width:100%; min-width:0; }
        .btn { white-space:normal; text-align:center; }
        .confirm-bar { flex-wrap:wrap; justify-content:flex-end; gap:6px; white-space:normal; }
        .report-sheet { padding:18px 14px; border-radius:12px; }
        .report-head-row, .report-dates { flex-direction:column; align-items:flex-start; gap:6px; }
        .report-table, .report-table thead, .report-table tbody, .report-table tr, .report-table td { display:block; width:100%; }
        .report-table thead { display:none; }
        .report-table tr { border:1px solid var(--line); border-radius:9px; padding:8px 10px; margin-bottom:8px; }
        .report-table td { border-bottom:none; padding:5px 0; }
        .report-table td::before { display:block; color:var(--muted); font-size:10.5px; font-weight:800; text-transform:uppercase; margin-bottom:2px; }
        .report-table td:nth-child(1)::before { content:"Destinatário"; }
        .report-table td:nth-child(2)::before { content:"CNPJ/CPF"; }
        .report-table td:nth-child(3)::before { content:"Dado sensível?"; }
        .report-table td:nth-child(4)::before { content:"Base legal"; }
        .dado-add-row, .catalog-add-row, .mini-row, .catalog-row, .catalog-edit-grid { grid-template-columns:1fr; display:grid; }
        .dado-add-row .sel-wrap, .catalog-add-row .sel-wrap { width:100%; }
        .catalog-record, .ref-item-actions, .simple-record, .mini-read-row { flex-direction:column; align-items:stretch; }
        .catalog-record-actions, .record-actions, .inline-edit-actions, .mini-row-actions { width:100%; justify-content:flex-end; }
        .catalog-record-actions .btn, .inline-edit-actions .btn { width:auto; min-width:110px; }
      }
      @media (max-width: 420px) {
        .login-screen { padding:12px; }
        .login-card { padding:18px; }
        .sidebar { padding:8px 10px; }
        .company-tab, .side-link { max-width:160px; min-height:34px; }
        .sidebar-foot { align-items:center; gap:6px; }
        .sidebar-foot div { display:none; }
        .main-area { padding:14px 10px 30px; }
        .tab-strip button { flex-basis:100%; }
        .view-head h1 { font-size:22px; }
        .modal-backdrop { padding:8px; }
        .modal { max-height: calc(100vh - 16px); border-radius:14px; }
        .modal-head { padding:14px; gap:10px; }
        .modal-title-wrap { gap:10px; }
        .modal-body { padding:16px 14px 24px; scroll-padding-bottom: 144px; }
        .modal-body > .form-footer:last-child { margin:18px -14px 0; padding:12px 14px; }
        .report-sheet { padding:14px 10px; }
        .toast { width:calc(100vw - 24px); text-align:center; }
      }

      .toast { position:fixed; bottom: 24px; left:50%; transform:translateX(-50%); background: var(--ink); color:#F6F4EC; padding:10px 18px; border-radius:99px; font-size:13px; z-index:200; box-shadow: 0 6px 20px #00000030; }

      @media print {
        .sidebar, .tab-strip, .no-print, .view-head { display:none !important; }
        .main-area { padding: 0; }
        .app-shell { background: #fff; }
        .report-sheet { border:none; box-shadow:none; padding:0; }
      }
    `}</style>
  );
}
