# SPEC-LITE-001 - Formulários Data Mapping

- **Status:** Concluído
- **Risco:** Médio
- **Data:** 2026-08-03

## Problema e objetivo

Os formulários atuais ainda refletem apenas parte do arquivo Data Mapping Excel. As imagens de referência recebidas depois do Excel exigem campos adicionais e uma estrutura visual mais próxima dos novos cadastros, preservando a ideia original do mapeamento LGPD.

## Escopo

- Acrescentar campos opcionais ao cadastro do contratante/cliente, incluindo `senhaAcesso` como campo visual não persistido.
- Acrescentar metadados opcionais ao catálogo de dados.
- Permitir bases legais customizadas no estado da aplicação.
- Permitir tipos de agente customizados no estado da aplicação.
- Manter compatibilidade com backups válidos da versão atual.
- Persistir os novos campos no backend atual com alterações aditivas.

## Fora de escopo

- Deploy e Git sem autorização explicita.
- Redesign de cores ou identidade visual.
- Nova autenticação ou credenciais em texto puro.
- Nova arquitetura, microsserviços ou biblioteca.

## Regras e comportamentos esperados

1. `senhaAcesso` deve aparecer como campo de senha no cadastro do contratante, mas não deve ser exibida preenchida, exportada ou gravada em texto puro.
2. Backups antigos sem os novos campos continuam válidos.
3. Novos campos são opcionais e não bloqueiam os fluxos existentes.
4. Bases legais e tipos de agente padrão continuam disponíveis.
5. Campos novos persistem após recarregar quando a API está ativa.

## Arquivos/componentes afetados

- `mapa-lgpd.jsx`
- `server/validation.js`
- `server/repository.js`
- `migrations/002_data_mapping_extensions.sql`

## Critérios de aceite

- [x] AC-01 - Formulário de cliente exibe os campos novos e inclui `senhaAcesso` como campo de senha não persistido.
- [x] AC-02 - Catálogo aceita grupo e exemplos.
- [x] AC-03 - Bases legais customizadas podem ser cadastradas e usadas.
- [x] AC-04 - Tipos de agente customizados podem ser cadastrados e usados.
- [x] AC-05 - Import/export preserva backups antigos e novos.
- [x] AC-06 - Build conclui.

## Testes e validações

- [x] `npm run build`.
- [ ] `npm test` quando o ambiente de banco estiver disponível.

## Dependências e execução

- Agente executor: Codex.
- Agentes consultados: `frontend_engineer`.
- Dependências: nenhuma nova.
- Pode paralelizar com: revisão visual posterior pelo usuário.

## Riscos e limitações

- A suite de testes local pode depender de configuração de banco ativa.
- Campos novos em CRUDs granulares exigem persistência aditiva para não serem descartados.

## Conclusão

- **Estado:** Aprovado com limitações
- **Evidências:** `npm run build` passou. `npm test` falhou por configuração/suite de banco existente: testes usam `db.prepare` e credenciais MySQL vazias geram `ER_ACCESS_DENIED_ERROR`.
