# Diretrizes do projeto

Este arquivo complementa as diretrizes globais em `~/.codex/AGENTS.md`. Regras locais mais específicas prevalecem quando houver conflito.

## Contexto do projeto

- Produto/sistema:
- Stack principal:
- Arquitetura atual:
- Banco de dados:
- Ambientes:
- Restrições relevantes:

## Comandos oficiais

- Instalação:
- Desenvolvimento:
- Testes focados:
- Testes completos:
- Lint:
- Typecheck:
- Build:
- Validação de banco/migrations:

## Convenções locais

- Estrutura de módulos:
- Padrão de APIs:
- Padrão de erros:
- Padrão de testes:
- Convenções de UI:
- Regras de segurança e multi-tenancy:

## Governança de frontend e responsividade

- Abaixo de 768px, quando houver navegação lateral, a navegação deve usar menu hambúrguer com drawer, não barra horizontal improvisada. Sidebar fixa não deve ocupar largura útil em mobile.
- Em 768px ou mais, manter navegação apropriada ao layout existente.
- No mobile, o drawer deve fechar automaticamente após selecionar um item e seu estado aberto/fechado não deve persistir entre navegações.
- Toda alteração visual relevante deve ser validada em 360px, 390px, 768px e desktop.
- A primeira validação obrigatória deve cobrir todas as telas acessíveis pelo menu principal.
- A validação visual deve usar navegador real ou emulação responsiva do Chrome, revisada pelo `ux_responsive_reviewer`.
- A página não deve gerar overflow horizontal. Quando uma área exigir rolagem, ela deve ser interna e explícita.
- Revisar grids, cards, tabelas, listagens, formulários e modais nos breakpoints aplicáveis.
- Campos, botões e ações por ícone devem manter área touch adequada em telas touch; ações interativas devem ter alvo mínimo de 44x44px quando aplicável.
- Modais não podem esconder conteúdo atrás de header ou footer fixos; o corpo deve rolar sem encobrir campos ou ações.
- Usar %, fr, minmax(), min(), max() e clamp() para estrutura e larguras fluidas; usar rem preferencialmente para tipografia e espaçamentos.
- Usar px apenas quando fizer sentido para bordas, ícones, áreas touch, limites máximos/mínimos e detalhes controlados.
- Evitar larguras fixas em px para conteúdo principal em mobile; revisar medidas fixas que possam causar overflow, quebra de layout ou perda de adaptação.
- Preferir layouts fluidos combinados com max-width quando necessário; não substituir unidades mecanicamente, escolher conforme função e contexto.
- Preservar identidade visual, cores, APIs, payloads e regras de negócio existentes.
- Revisar pontuação, ortografia, gramática e consistência textual dos textos afetados.
- `frontend_engineer` implementa alterações de frontend.
- `ux_responsive_reviewer` valida responsividade e aprova ou reprova a alteração.
- `test_engineer` deve ser acionado apenas quando houver risco funcional, mudança de estado, integração, API ou regressão relevante.
- Não executar Git, deploy, release, merge, push ou alteração remota sem autorização explícita.

## Governança documental

- Specs: `docs/specs/`
- ADRs: `docs/adr/`
- Planos de execução: `docs/plans/`
- Use `SPEC-LITE-TEMPLATE.md` para mudanças médias.
- Use `SPEC-TEMPLATE.md` para mudanças críticas ou transversais.
- Nomeie arquivos como `SPEC-001-nome-curto.md`, `SPEC-LITE-002-nome-curto.md` e `ADR-001-nome-curto.md`.
- Atualize o status e as evidências da spec durante a execução.

## Restrições do repositório

- Não fazer deploy, release, commit, push, merge ou alteração remota sem autorização explícita.
- Não alterar arquivos fora do escopo sem justificativa verificável.
- Preservar compatibilidade e dados existentes, salvo decisão documentada.
