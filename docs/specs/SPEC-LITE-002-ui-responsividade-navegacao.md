# SPEC-LITE-002 - UI, responsividade e navegação

- **Status:** Ready
- **Risco:** Médio
- **Data:** 2026-08-10

## Problema e objetivo

O frontend do DGT concentra navegação, telas, formulários, modais, listagens e estilos em um fluxo visual único. Mudanças pequenas podem causar regressão em mobile, tablet ou desktop. Esta spec formaliza o padrão mínimo de responsividade, navegação e revisão visual para futuras alterações de frontend.

## Escopo

- Definir critérios obrigatórios de responsividade para frontend.
- Definir comportamento esperado para desktop, tablet e mobile.
- Definir padrão de menu hambúrguer/drawer quando houver navegação lateral.
- Definir regras para sidebar, overflow, grids, cards, tabelas, listagens, formulários, modais, botões e áreas touch.
- Definir critérios de acessibilidade básica, navegação, scroll e revisão textual.
- Definir responsabilidades dos agentes em tarefas de frontend/responsividade.

## Fora de escopo

- Alterar frontend nesta tarefa.
- Alterar backend, banco, APIs, payloads ou regras de negócio.
- Criar skill local.
- Deploy e Git sem autorização explícita.

## Regras e comportamentos esperados

1. Breakpoints mínimos de validação: 360px, 390px, 768px e desktop.
2. Abaixo de 768px, navegação lateral deve virar menu hambúrguer com drawer.
3. Em 768px ou mais, a navegação deve permanecer apropriada ao layout existente.
4. No mobile, o drawer deve fechar automaticamente após selecionar um item.
5. O estado aberto/fechado do drawer não deve persistir entre navegações.
6. A primeira validação obrigatória deve cobrir todas as telas acessíveis pelo menu principal.
7. A validação visual deve usar navegador real ou emulação responsiva do Chrome, revisada pelo `ux_responsive_reviewer`.
8. Desktop deve preservar layout, cores, hierarquia visual e comportamento existentes.
9. Tablet deve manter campos, botões, listagens e modais utilizáveis sem sobreposição.
10. Sidebar fixa não deve ocupar largura útil em telas pequenas.
11. Não pode haver overflow horizontal da página. Rolagem horizontal só é aceitável em área interna explicitamente controlada.
12. Grids e cards devem quebrar para colunas adequadas ao viewport, sem cortar texto ou ações.
13. Tabelas e listagens devem permanecer legíveis em mobile, usando quebra, empilhamento ou rolagem interna.
14. Formulários devem manter labels visíveis, campos utilizáveis, espaçamento consistente e sem overflow.
15. Modais devem ser centralizados/responsivos; header/footer fixos não podem encobrir conteúdo.
16. Botões, ações por ícone e controles interativos devem ter área touch adequada em telas touch.
17. Ações interativas devem ter alvo mínimo de 44x44px quando aplicável.
18. Ações por ícone devem ter nome acessível quando o texto visível não existir.
19. Navegação interna deve manter posição de scroll previsível e não abrir telas fora do contexto principal.
20. Textos afetados devem passar por revisão de pontuação, ortografia, gramática e consistência.
21. Identidade visual, cores, APIs, payloads e regras de negócio devem ser preservados.

## Padrão de unidades responsivas

1. Usar %, fr, minmax(), min(), max() e clamp() para estrutura e larguras fluidas.
2. Usar rem preferencialmente para tipografia e espaçamentos.
3. Usar px apenas quando fizer sentido para bordas, ícones, áreas touch, limites máximos/mínimos e detalhes controlados.
4. Evitar larguras fixas em px para conteúdo principal em mobile.
5. Revisar medidas fixas existentes que possam causar overflow, quebra de layout ou perda de adaptação.
6. Preferir layouts fluidos combinados com max-width quando necessário.
7. Não substituir medidas apenas por regra mecânica; escolher a unidade conforme função e contexto.

## Arquivos/componentes afetados

- `AGENTS.md`
- `docs/specs/SPEC-LITE-002-ui-responsividade-navegacao.md`
- Futuras alterações podem afetar `mapa-lgpd.jsx` e componentes de UI relacionados.

## Critérios de aceite

- [ ] AC-01 - Alterações futuras de frontend validam 360px, 390px, 768px e desktop.
- [ ] AC-02 - Abaixo de 768px, navegação lateral usa menu hambúrguer com drawer.
- [ ] AC-03 - Páginas não apresentam overflow horizontal.
- [ ] AC-04 - Grids, cards, tabelas/listagens, formulários e modais permanecem utilizáveis.
- [ ] AC-05 - Modais não escondem conteúdo atrás de header/footer.
- [ ] AC-06 - Áreas touch e ações por ícone têm alvo mínimo de 44x44px quando aplicável e nome acessível.
- [ ] AC-07 - Drawer fecha após seleção no mobile e não persiste aberto entre navegações.
- [ ] AC-08 - Todas as telas acessíveis pelo menu principal foram validadas na primeira rodada.
- [ ] AC-09 - Textos afetados foram revisados.
- [ ] AC-10 - Cores, identidade visual, APIs e regras de negócio foram preservadas.
- [ ] AC-11 - Medidas responsivas usam unidades conforme função e contexto, sem larguras fixas problemáticas em mobile.

## Testes e validações

- [ ] Revisão visual/responsiva em 360px.
- [ ] Revisão visual/responsiva em 390px.
- [ ] Revisão visual/responsiva em 768px.
- [ ] Revisão visual/responsiva em desktop.
- [ ] Revisão de todas as telas acessíveis pelo menu principal.
- [ ] Escopo mínimo da primeira revisão: Painel geral, seleção de cliente pela lista da sidebar, Catálogo de dados, Bases legais (LGPD), Tipos de agente, abas do cliente Visão geral, Cadastro e Processos, além do modal Novo cliente.
- [ ] Validação por navegador real ou emulação responsiva do Chrome.
- [ ] `npm run build` quando houver alteração de frontend.
- [ ] Testes automatizados apenas quando houver risco funcional, estado, API ou regressão relevante.

## Dependências e execução

- Agente coordenador: `orchestrator`.
- Agente executor de frontend: `frontend_engineer`.
- Agente revisor obrigatório para responsividade: `ux_responsive_reviewer`.
- Agente de testes: `test_engineer`, somente quando houver risco funcional.
- DAG padrão: `orchestrator` define escopo -> `frontend_engineer` implementa -> `ux_responsive_reviewer` aprova/reprova -> `test_engineer` valida apenas se houver risco funcional.
- Pode paralelizar com: revisão read-only de UX após patch do frontend.

## Riscos e limitações

- O frontend atual concentra UI e estilos em `mapa-lgpd.jsx`, elevando risco de regressão visual.
- Validação visual automatizada pode depender de navegador/headless disponível no ambiente.
- O frontend atual ainda pode não implementar o drawer formal; esta spec define o padrão obrigatório para a próxima alteração de navegação mobile.
- Pontos anteriormente marcados como UNKNOWN foram resolvidos pelas decisões consolidadas em 2026-08-10.

## Conclusão

- **Estado:** Ready
- **Evidências:** Spec criada para governar futuras alterações; nenhuma alteração de frontend/backend/banco executada nesta tarefa.
