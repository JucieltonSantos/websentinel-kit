# Tarefas planejadas — WebSentinelKit v1.2.0

**Entrada**: spec.md, plan.md, research.md, data-model.md e contracts/interfaces.md desta feature.

**Estado**: revisão humana semântica aprovada explicitamente pelo responsável em 2026-12-14, **humanReview: APPROVED**. T001–T006 concluídas; gates finais e limitações registrados na validação da release. Preparação v1.2.0 autorizada nesta sessão. Exatamente seis tarefas principais; sem novas dependências/permissões, commit/push/tag ou publicação.

## Fase 1 — Preparação documental

Concluída por este planejamento, sem tarefa de implementação ou setup adicional: infraestrutura já existe. Baseline declarada: v1.1.0, seis regras, 255 Vitest + 7 Chrome, 194 chunks. Não confundir contagem informada com nova execução.

## Fase 2 — Contratos comuns bloqueantes

- [x] T001 Definir contratos e evidências sanitizadas em `src/contracts/scan.ts`, `src/contracts/results.ts` e `src/collectors/sanitize.ts`, com testes primeiro em `tests/contracts/scan-model.test.ts`, `tests/contracts/results.test.ts`, `tests/contracts/messages.test.ts` e `tests/collectors/sanitization.test.ts`, seguindo `contracts/interfaces.md` e os campos de `data-model.md` citados abaixo.

**Campos implementados conforme as definições canônicas em data-model.md**: `InlineContext.context`, `InlineContext.declarationObserved`, `InlineContext.effect`, `InlineContext.modifiers`, `InlineObservation.contexts`, `InlineObservation.status`, `CredentialSummary.credentialClasses`, `CredentialSummary.credentialStatus`, `NewFinding.severity`, `NewFinding.evidenceConfidence`, `NewFinding.riskConfidence` e `ActiveScan.evaluations`. Implementar schema/projeção desses campos; T002/T003 produzem os respectivos fatos na origem. Não criar campos para chave, valor, fragmento ou política.

**Aceitação**: RED → GREEN para as formas novas, campos extra rejeitados, categorias únicas/limites respeitados, oito IDs de avaliação, relações finding/evidência/documento estritas e classificações corretas (SEC-014 com risco LOW). Canários não passam pela projeção; campos/resultados semânticos das seis regras antigas preservados. Suite completa de integração só será exigida após T004.

**Cobertura**: FR-001, FR-007–009, FR-014; SC-001/004.

## Fase 3 — US1: SEC-013 (P1)

- [x] T002 [P] [US1] Implementar SEC-013 com TDD em `src/collectors/meta-csp.ts` e `src/security/csp.ts`, ampliando `tests/collectors/meta-csp.test.ts` e criando `tests/security/csp-inline.test.ts`; produzir os resumos conforme `data-model.md`: `InlineContext.context`, `InlineContext.declarationObserved`, `InlineContext.effect`, `InlineContext.modifiers`, `InlineObservation.contexts` e `InlineObservation.status`.

**Dependência**: T001. **Teste independente**: função coletora/evaluator com políticas sintéticas, sem necessidade de storage ou retrieval.

**Etapas TDD/aceitação**: escrever e observar falhar antes da implementação cada grupo de casos da matriz CSP de plan.md; implementar a cadeia independente de cada contexto, primeira duplicada, token completo, políticas/vírgulas e neutralização por gramática nonce/hash/strict-dynamic. Distinguir declaração sombreada e neutralizada de efeito; não fazer inferências sobre headers/interseção/XSS. Cobertura parcial com positivo utilizável é FAILED; sem positivo incerto é NOT_EVALUATED; PASSED somente com os dois contextos determinados e cobertura completa. Testar estilos isolados, fonte malformada, head/dinâmica, limites e canários antes do retorno injetado. Preservar a saída legada policies/status da SEC-002, sem refatorar incidentalmente seu comportamento.

**Cobertura**: FR-002–004, FR-007–009, FR-011, FR-014; SC-002/004.

## Fase 4 — US2: SEC-014 (P1)

- [x] T003 [P] [US2] Implementar SEC-014 com TDD em `src/collectors/storage.ts` e `src/security/storage.ts`, criando `tests/collectors/storage-credentials.test.ts` e ampliando `tests/collectors/session-storage.test.ts` e `tests/security/storage.test.ts`; produzir `CredentialSummary.credentialClasses` e `CredentialSummary.credentialStatus` conforme `data-model.md`.

**Dependência**: T001; não depende de T002. **Teste independente**: ambas as áreas sintéticas, sem CSP/retrieval.

**Etapas TDD/aceitação**: para cada classe e área, testes positivos/negativos/borda primeiro falham e depois passam. Aplicar exatamente nomes, normalização, limiares e exclusões de plan.md; comparar nome e valor, nunca nome isolado. Reusar detector JWT por entrada, mantendo SEC-005/006 e permitindo candidato não JWT junto a JWT. Testar vazio, placeholders, públicos, JSON, todos os limites de tamanho/1000 entradas, mutação, falha antes/depois de positivo e indisponibilidade por área. Manter cobertura nova independente do status JWT e positivo não JWT anterior à falha. Retornar só categorias únicas; nenhum canário de chave/valor/fragmento/exceção deixa a origem. Confirmar confiança na evidência HIGH e no risco LOW como significado distinto, sem validação externa.

**Cobertura**: FR-005–009, FR-011, FR-014; SC-003/004.

## Fase 5 — Integração comum das histórias

- [x] T004 Integrar scanner, recomendações e interface en-US/pt-BR em `entrypoints/background.ts`, `src/security/scanner.ts`, `src/security/recommendations.ts`, `src/i18n/dictionaries.ts` e `src/sidepanel/results.tsx`, com testes primeiro em `tests/security/scanner.test.ts`, `tests/integration/scanner.test.tsx`, `tests/sidepanel/i18n.test.tsx` e `tests/sidepanel/results.test.tsx`.

**Dependências**: T001–T003. **Histórias**: US1 e US2; fase comum com etiqueta de tarefa compartilhada omitida deliberadamente.

**Aceitação**: oito avaliações únicas e até um finding novo por regra, fatos estritos/coberturas próprios, limite global de evidências sem deslocar as antigas, nenhum finding sem evidência. Consentimento divulga os novos fatos locais; recusa e troca de documento impedem coleta/aceitação indevida. UI apresenta evidência/risco, declaração/efeito e limites em ambos os idiomas, sem valores/chaves e sem alegar XSS ou credencial válida. Troca de idioma não coleta novamente. Fallback determinístico permanece mesmo antes de T005. Comparar os seis resultados semânticos antigos com fixtures equivalentes e preservar recomendações anteriores; nenhum novo acesso/permissão/requisição externa.

**Cobertura**: FR-001, FR-004, FR-007–011, FR-014; SC-001/004/005/007.

## Fase 6 — Recuperação incremental e revisão

- [x] T005 Planejar e executar, somente após aprovação de implementação, a recuperação incremental em `src/knowledge/retrieve.ts`, `src/knowledge/load.ts`, `src/i18n/knowledge.ts` e `src/i18n/owasp-pt.json`, criando `knowledge/v1.2/relevance.json`, `knowledge/v1.2/index.json`, `knowledge/v1.2/manifest.json`, `knowledge/v1.2/evaluation.json`, `knowledge/v1.2/REVIEW.md`, `scripts/embed-knowledge-v1.2.mjs`, `scripts/evaluate-knowledge-v1.2.mjs` e `tests/knowledge/v1-2-artifacts.test.ts` a partir da infraestrutura existente.

**Dependências**: T004 para integração completa; rótulos/checagem offline podem ser preparados após T001, sem observar ranking antecipadamente. **Histórias**: US1/US2, aprimoramento opcional ao funcionamento determinístico.

**Aceitação sequencial**: conferir os 194 textos/IDs e congelar exatamente as duas queries/rótulos/critérios de research.md com hash ANTES de gerar vetores/rankings. Verificar pesos/runtime locais por proveniência; falta é bloqueio registrado, sem baixar ou instalar. Acrescentar apenas dois vetores de query usando modelo/configuração atuais; reutilizar todos os vetores existentes. Overlay novo não modifica bytes, vetores, queries, rankings, scores ou rotas das seis regras anteriores. Medir Hit@3 = 1 por regra e Precision@3 média ≥ 0,5; registrar precisão individual e verificar igualdade exata dos seis top-3/ordem/scores. Obter aprovação humana identificada da sustentação dos trechos/recomendações/traduções; estado permanece PENDING até a revisão real. Índice ausente/adulterado mantém fallback e findings. Zero inferência runtime; zero chunks novos salvo lacuna textual comprovada e aprovada. Falha de score não autoriza alterar rótulos após rankings nem adicionar chunks por conveniência.

**Cobertura**: FR-007, FR-010–014; SC-004/005/006/007.

**Resultado T005 em 2026-12-14**: duas queries do plano congeladas antes do ranking; dois vetores novos gerados offline com pesos/revisão/configuração existentes e integridade verificada; zero vetores de chunks gerados, 194 reutilizados. Hit@3 = 1 por regra; Precision@3 SEC-013 = 2/3, SEC-014 = 1; média = 5/6. Seis rankings/scores e 29 arquivos históricos preservados. Quatro traduções PT-BR novas, duas reutilizadas. Integração offline e fallback de índice indisponível/corrompido validados. **humanReview: APPROVED**, revisão humana explícita do responsável em 2026-12-14, incluindo queries, top-3, métricas e recomendações EN-US/PT-BR. Três chunks SEC-014 são da mesma seção OWASP; fronteiras preservadas. Revisão registrada em [knowledge/v1.2/REVIEW.md](../../knowledge/v1.2/REVIEW.md). O download autorizado não foi necessário.

## Fase 7 — Validação transversal

- [x] T006 Validar funcionalidade, segurança, privacidade e regressão Chrome conforme `specs/003-client-side-security/quickstart.md`, ampliando os cenários existentes em `tests/browser/scanner.test.ts` e `tests/browser/security-races.test.ts` e registrando evidências reais em `specs/003-client-side-security/validation-t006.md`.

**Dependências**: T001–T004 para a validação funcional antecipada, autorizada em 2026-12-12; T005 e sua revisão humana continuam obrigatórias para concluir a aceitação semântica de T006. **Aceitação**: executar pnpm typecheck, pnpm test, pnpm build e pnpm test:browser; preservar os 255 Vitest/7 Chrome informados e aprovar os novos cenários da matriz, ambos os idiomas, consentimento/recusa, navegação/reload/documentos tardios e fronteiras com canários. Confirmar ausência de dados/fragmentos proibidos em retornos/mensagens/evidências/logs/UI/retrieval; duas confianças corretas, nenhum tráfego externo da extensão, nenhuma permissão/dependência nova. Confirmar bytes/vetores/rankings históricos e semântica das seis regras antigas. Versão preservada no incremento funcional e elevada a 1.2.0 somente na preparação de release posteriormente autorizada, sem commit/push/tag; registrar resultados, contagens, Chrome e limitações reais. Não aceitar tarefas por apenas terem sido planejadas.

**Cobertura**: FR-001–014; SC-001–007.

**Resultado efetivo final em 2026-12-14**: 382 Vitest/33 arquivos e 8 Playwright/Chrome aprovados na reexecução final; typecheck, build, avaliação semântica e integridade aprovados. Revisão humana T005 APPROVED. Oito avaliações, regressão das seis anteriores, consentimento/isolamento, canários e fallback aprovados. Timeout inicial e recorrência na primeira execução de release, investigação/reexecuções e causa indeterminada documentados em [release-1.2.0.md](../../docs/validation/release-1.2.0.md). Ver também [evidências funcionais](validation-t006.md) e [etapa semântica](validation-t005.md).

**Ajuste autorizado das heurísticas**: a instrução de implementação determina não excluir credenciais apenas por baixa entropia. Foram removidos os filtros de senha exclusivamente numérica/caractere repetido e o requisito de quatro caracteres distintos em API/client secrets. Máscaras explícitas de placeholder permanecem excluídas; requisitos de forma ASCII/letra/dígito para API/client continuam. Ver testes e relatório.

## Dependências, paralelismo e estratégia

Sequência: aprovação → T001 → (T002 e T003) → T004 → T005 → T006. Após T001, T002/T003 podem ocorrer em paralelo por atuarem em arquivos diferentes; esta possibilidade não autoriza delegação automática ou agentes nesta etapa. Dentro de US1, casos de bloco/atributo podem ser escritos separadamente; dentro de US2, fixtures de áreas/classes podem ser preparadas separadamente, serializando edições do mesmo arquivo. T004 é ponto de integração obrigatório das duas histórias.

Primeiro incremento verificável: T001+T002 com teste independente de US1; depois T003 com teste independente de US2. Entrega v1.2.0 exige ambas as histórias e T004–T006, sem publicação/release automático. Testes são escritos antes de cada comportamento; nenhuma tarefa extra de setup, spike ou refatoração.

## Rastreabilidade

| Requisito | Tarefas |
|---|---|
| FR-001 | T001, T004, T006 |
| FR-002 | T002, T006 |
| FR-003 | T002, T006 |
| FR-004 | T002, T004, T006 |
| FR-005 | T003, T006 |
| FR-006 | T003, T006 |
| FR-007 | T001, T002, T003, T004, T005, T006 |
| FR-008 | T001, T002, T003, T004, T006 |
| FR-009 | T001, T002, T003, T004, T006 |
| FR-010 | T004, T005, T006 |
| FR-011 | T002, T003, T004, T005, T006 |
| FR-012 | T005, T006 |
| FR-013 | T005, T006 |
| FR-014 | T001, T002, T003, T004, T005, T006 |
| SC-001 | T001, T004, T006 |
| SC-002 | T002, T006 |
| SC-003 | T003, T006 |
| SC-004 | T001, T002, T003, T004, T005, T006 |
| SC-005 | T004, T005, T006 |
| SC-006 | T005, T006 |
| SC-007 | T004, T005, T006 |
