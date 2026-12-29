# Tarefas — WebSentinelKit v1.3.1 — User Experience Improvements

**Data:** 2026-12-28. **Estado:** planejamento aprovado pelo responsável em 2026-12-28; Ciclo 2 autorizado. T001–T006 concluídas (6/6); validação técnica e aceite visual humano aprovados pelo responsável em 2026-12-28.
**Insumos:** [spec.md](spec.md), [plan.md](plan.md), [research.md](research.md), [data-model.md](data-model.md), [contrato](contracts/presentation.md), [guia](quickstart.md).

Seis tarefas conforme a organização solicitada. Cada tarefa funcional inclui teste falhando antes da implementação mínima e evidência red/green. Código, testes e seus nomes em inglês; documentação em português. Nenhuma dependência nova. Preparação de ambiente usa o existente, sem tarefa de instalação ou infraestrutura.

## Fase 1 — Preparação

Reconfirmar baseline documental e escopo aprovado antes de T001. Não criar dependências, permissões, branch ou persistência. Aprovação deste plano não significa aprovação de pacote/release.

## Fase 2 — Base compartilhada

- [x] T001 Contratos de apresentação e agregação dos resultados: escrever primeiro testes em `tests/sidepanel/presentation.test.ts`, depois criar `src/sidepanel/presentation.ts` com projeção pura, associação, ordenação e filtros sem mutação. Implementar os campos canônicos de `data-model.md`: `AnalysisSummary.totalRules`, `AnalysisSummary.findingCount`, `AnalysisSummary.statusCounts`, `AnalysisSummary.severityCounts`, `RulePresentation.ruleId`, `RulePresentation.evaluation`, `RulePresentation.findings` e `RulePresentation.severity`, respeitando suas definições e os contratos existentes. Cobrir dez avaliações, quatro estados, zeros, achados múltiplos aceitos pelo contrato, empates e ordem independente de idioma/entrada; severidade ausente sem achado. **Cobertura:** RF01–RF04; SC-001/SC-002/SC-005.

**Aceite independente:** testes dirigidos red/green de contagem, associação, ordem/filtros; nenhuma alteração em src/contracts, scanner ou dados de origem. T001 bloqueia T002–T004.

## Fase 3 — US1: Resumo (P1)

- [x] T002 [US1] Aba Resumo e indicadores: testes primeiro em `tests/sidepanel/overview.test.tsx`; criar `src/sidepanel/overview.tsx` e compor em `src/sidepanel/results.tsx`, consumindo T001 para total de verificações, achados, quatro estados, legenda/gráfico CSS por severidade e lista compacta ordenada. Reutilizar rótulos existentes e acrescentar em `src/i18n/dictionaries.ts` apenas chaves novas EN-US/PT-BR. Preparar callback de seleção por findingId/ruleId para integração em T004, com nome acessível e risco potencial. Zero achados mantém cobertura e estado neutro, sem score/aprovação global. **Cobertura:** RF02/RF05/RF06; SC-001/SC-002/SC-006.

**Aceite independente:** markup e métricas corretos para resultado misto/vazio, legenda textual equivalente e traduções equivalentes. Navegação do callback integra US1 em T004; não declarar a história inteira concluída antes disso.

## Fase 4 — US2: Detalhes (P1)

- [x] T003 [US2] Aba Detalhes e accordions: testes primeiro em `tests/sidepanel/rule-details.test.tsx`; criar `src/sidepanel/rule-details.tsx` e adaptar `src/sidepanel/results.tsx`/`tests/sidepanel/results.test.tsx` para dez details/summary controlados, inicialmente recolhidos, com ID/título/status/severidade aplicável e controles coletivos dos visíveis. Reaproveitar FindingCard/EvidenceSummary e RelatedKnowledge, mantendo justificativa, cobertura, duas confianças, recorte atual de evidência, recomendações, limites, referências e fallback. Manter corpos/cards montados quando recolhidos/ocultos para não provocar retrieval por interação; chaves estáveis. Acrescentar rótulos novos bilíngues em `src/i18n/dictionaries.ts`. **Cobertura:** RF01/RF03/RF04/RF06; SC-002/SC-003/SC-006.

**Aceite independente:** dez cabeçalhos e zero corpos abertos no estado inicial; expansão individual/coletiva com props controladas e conteúdo existente verificável no markup. Eventos reais, filtros e transições serão validados em T004.

## Fase 5 — US3: Navegação, filtros, estado e idioma (P1)

- [x] T004 [US3] Navegação, filtros, estado e internacionalização: escrever primeiro `tests/sidepanel/presentation-state.test.ts` e cenários de interação em `tests/browser/analysis-experience.test.ts`; criar `src/sidepanel/presentation-state.ts` e integrar `src/sidepanel/results.tsx`/`entrypoints/sidepanel/main.tsx` com alteração mínima e preservação de ViewState/protocolo/consentimento/listeners. Implementar os campos canônicos de `data-model.md`: `PresentationState.scanId`, `PresentationState.activeTab`, `PresentationState.severityFilter`, `PresentationState.statusFilter` e `PresentationState.expandedRuleIds`, conforme suas definições. Integrar abas sem desmontagem, filtros conjuntivos, limpar filtros, bulk dos visíveis, seleção exclusiva do achado/foco, reset só para novo scan aceito e preservação por idioma. Completar chaves em `src/i18n/dictionaries.ts` e testes em `tests/sidepanel/i18n.test.tsx`; manter src/i18n/knowledge.ts e originais. Instrumentar testes para zero coleta/avaliação/recuperação extra por interações após montagem estabilizada, inclusive carga pendente; validar replay, CONNECTION_LOST e descarte em mudança de documento/mesma URL. **Cobertura:** RF01–RF06; SC-002/SC-003/SC-006.

**Aceite independente:** jornadas US3 e link US1 completos, com contadores reais sem incremento, expansão preservada e reset correto. Testes de teclado das abas/foco começam aqui e ampliam em T005. Não alterar worker ou criar estado paralelo que aceite resultado descartado.

## Fase 6 — US4: Responsividade, acessibilidade e identidade (P2)

- [x] T005 [US4] Responsividade, acessibilidade e identidade visual: adicionar primeiro asserções pertinentes em `tests/browser/analysis-experience.test.ts`, depois ajustar `entrypoints/sidepanel/style.css`, `src/sidepanel/overview.tsx`, `src/sidepanel/rule-details.tsx` e `src/sidepanel/results.tsx` para abas sticky, uma rolagem principal, quebras de texto e composição compacta. Preservar ícones originais de binóculos/tema; validar EN/PT em 320px/420px e zoom 200%, todos os cards abertos, IDs/URLs/textos longos, zero overflow horizontal, foco não encoberto, contraste e todos os controles por teclado. Registrar revisão visual contra requisitos/tema atual; conferir imagem somente se disponibilizada, sem alegar comparação ausente. **Cobertura:** RF05/RF06; SC-004/SC-006.

**Aceite independente:** quatro combinações largura/idioma, zoom, medição de overflow/contraste, percurso por teclado e capturas; nenhum controle oculto indevidamente ou scroller interno novo.

## Fase 7 — Validação integrada e prontidão

- [x] T006 Validação integrada e preparação para release: executar [quickstart.md](quickstart.md), preservar cenários/assertivas dos 483 testes históricos e aprovar os novos; adaptar somente seletores/abertura necessários em `tests/browser/extension.test.ts` e `tests/browser/security-races.test.ts`. Executar gates de testes, typecheck, build local, avaliação semântica somente para conferência e diff; confrontar baseline e registrar evidências reais, primeira execução/falhas, limites e prontidão em `specs/006-analysis-user-experience/validation-t006.md`. Conferir dez regras, 194 chunks, dez queries, quatro permissões/zero hosts, bytes de corpus/embeddings/queries/scores/rankings/contratos/coletores/motor, ícones, package.json 1.3.0 e lockfile preservados. Revalidar consentimento/identidade/retornos tardios, fallback e acessibilidade; registrar pendência visual se a imagem continuar ausente. Não mudar versão, gerar ZIP, staging, commit, push, tag ou publicar; essas ações dependem de autorização posterior própria. **Cobertura:** RF01–RF06; SC-001–SC-006.

**Aceite:** relatório de prontidão baseado em execuções reais e revisão humana das limitações; nenhum teste herdado removido ou relaxado, nenhum ganho semântico presumido. Preparação documental de release não equivale a autorização de distribuição.

## Dependências e estratégia incremental

`T001 → T002 → T003 → T004 → T005 → T006` é a ordem recomendada. T002 e T003 dependem conceitualmente apenas de T001, mas compartilham results.tsx/dictionaries.ts e serão sequenciais; nenhum marcador [P]. US1 fica completa com T004; US2 com T003/T004; US3 com T004; US4 com T005. T006 valida o conjunto e restrições.

MVP demonstrável interno: T001–T004, permitindo resumo, detalhe e navegação; não liberar sem T005/T006. Não cortar requisitos para chamar uma entrega parcial de release.

Oportunidades paralelas sem conflito: dentro de US1, revisão de métricas versus revisão de textos; US2, inventário de conteúdo versus revisão de markup; US3, cenários de identidade versus revisão de traduções; US4, revisão de contraste versus percurso de teclado. São possibilidades de revisão futura, sem delegação ou execução paralela autorizada neste ciclo.

## Rastreabilidade de requisitos e sucesso

| Requisito | Tarefas |
|---|---|
| RF01 | T001, T003, T004, T006 |
| RF02 | T001, T002, T004, T006 |
| RF03 | T001, T003, T004, T006 |
| RF04 | T001, T003, T004, T006 |
| RF05 | T002, T004, T005, T006 |
| RF06 | T002, T003, T004, T005, T006 |
| SC-001 | T001, T002, T006 |
| SC-002 | T001, T002, T003, T004, T006 |
| SC-003 | T003, T004, T006 |
| SC-004 | T005, T006 |
| SC-005 | T001, T006 |
| SC-006 | T002, T003, T004, T005, T006 |

## Execução do Ciclo 2 — 2026-12-28

T001–T005 implementadas com testes prévios e validação Chrome. T006 permaneceu aberta até o aceite visual humano. Em 2026-12-28, o responsável declarou “tudo aprovado”, encerrando T006 e o Ciclo 2 com 6/6 tarefas concluídas. Evidências, capturas, testes e checklist manual em [validation-t006.md](validation-t006.md). Nenhuma preparação de pacote ou operação Git de escrita autorizada/executada.

A chave por scanId foi centralizada dentro de Results, protegendo também seus consumidores diretos sem alterar App/ViewState. main.tsx recebeu somente classe de apresentação compacta. Encontrado e corrigido overflow da largura mínima antiga em zoom de 200%; o rodapé foi corrigido de oito para dez regras, refletindo a baseline existente.

## Preparação da release — 2026-12-28

Após o encerramento de T001–T006 e o aceite visual humano, o responsável autorizou a preparação local da v1.3.1. A mudança de versão, documentação pública, gates finais e ZIP/checksum estão em [release-1.3.1.md](../../docs/validation/release-1.3.1.md). Essa autorização sucede as restrições de preparação dos ciclos anteriores; não autoriza staging, commit, push, tag ou publicação. O relatório de T006 e suas evidências de execução na versão 1.3.0 permanecem históricos e inalterados.
