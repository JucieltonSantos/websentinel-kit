# Tarefas — WebSentinelKit v1.3.0 — Security Policy Validation

**Entrada:** spec.md, plan.md, research.md, data-model.md, contracts/interfaces.md e quickstart.md.
**Estado:** T001–T006 concluídas (6/6). Revisão humana APPROVED em 2026-12-23, decisão APPROVED WITH DOCUMENTED LIMITATIONS. Preparação local da versão 1.3.0 autorizada e validada; publicação não autorizada. Sem staging/commit/push/tag, novas permissões ou dependências. NO-GO HTTP preservado.

## Preparação documental

Fluxo Spec Kit concluído nesta etapa: especificação, pesquisa, desenho, contratos e checklist. Infraestrutura já existe; nenhuma tarefa extra de setup. Baseline histórica 390 testes, oito regras/queries e 194 chunks; não confundir com nova execução.

## Fase 1 — Contratos comuns e coleta sanitizada

- [x] T001 — Contratos e coleta sanitizada: preparar schemas/allowlists em `src/contracts/scan.ts`, `src/contracts/results.ts`, `src/collectors/sanitize.ts`, `src/collectors/meta-csp.ts` e `src/collectors/resources.ts`, com TDD em `tests/contracts/scan-model.test.ts`, `tests/contracts/results.test.ts`, `tests/collectors/sanitization.test.ts` e `tests/collectors/injection.test.ts`.

**Dependência:** aprovação do desenho. **Campos canônicos citados:** data-model.md — FrameAncestorSummary.metaObserved, FrameAncestorSummary.declarationObserved, FrameAncestorSummary.status, SRIValidationSummary.applicableObserved, SRIValidationSummary.invalidObserved, SRIValidationSummary.status, NewFinding.severity, NewFinding.evidenceConfidence, NewFinding.riskConfidence e ActiveScan.evaluations.

**Aceitação:** RED → GREEN para schemas estritos, vínculos de identidade/referências e novos envelopes csp-frame-ancestors/sri-validation. Projeção minimizada antes do transporte; retornos completos dos parsers serão implementados em T002/T003. Não inventar observação negativa para preencher campo desconhecido. Manter formas/semântica legadas e limite de evidências; rejeitar campos extras, canários, combinações contraditórias e ausência de evidência em FAILED. Introduzir IDs SEC-011/012, dez avaliações e classificações novas, sem alterar as oito anteriores. Suíte integrada completa somente após T004.

**Cobertura:** FR-001, FR-006–009, FR-013/014; SC-001/003/006.

## Fase 2 — US1: CSP Ineffective Frame Ancestors (P1)

- [x] T002 [P] [US1] — Implementação da regra Frame Ancestors com TDD em `src/collectors/meta-csp.ts` e `src/security/csp.ts`, ampliando `tests/collectors/meta-csp.test.ts` e criando `tests/security/csp-frame-ancestors.test.ts`.

**Dependência:** T001. **Campos canônicos citados:** data-model.md — FrameAncestorSummary.metaObserved, FrameAncestorSummary.declarationObserved, FrameAncestorSummary.status, PolicyValidationLimits.metaElements e PolicyValidationLimits.policyLength.

**Teste independente:** coletor e avaliador com CSP meta sintética, sem scripts externos/retrieval. **Aceitação:** observar RED antes dos grupos de parsing/estados da matriz quickstart; implementar algoritmo exato do plano, primeira duplicada e separação por ponto e vírgula, sem inventar políticas por vírgula. Preservar saídas SEC-002/013, incluindo seu parsing legado. Positivo é declaração em canal não suportado, sem inferir headers/clickjacking. Sanitizar na origem, tratar limites/erros/positivo anterior a falha. Exigir estados/escopo e MEDIUM/HIGH/LOW definidos no modelo.

**Cobertura:** FR-002/003, FR-006–009, FR-013; SC-002/003/006.

## Fase 3 — US2: Invalid Subresource Integrity (P1)

- [x] T003 [P] [US2] — Implementação da regra Invalid SRI com TDD em `src/collectors/resources.ts` e `src/security/resources.ts`, ampliando `tests/collectors/resources.test.ts` e criando `tests/security/invalid-sri.test.ts`.

**Dependência:** T001; independente de T002. **Campos canônicos citados:** data-model.md — SRIValidationSummary.applicableObserved, SRIValidationSummary.invalidObserved, SRIValidationSummary.status, IntegrityClassification.state, PolicyValidationLimits.integrityLength e PolicyValidationLimits.integrityTokens.

**Teste independente:** scripts externos/atributos sintéticos e avaliador, sem buscar recurso, hash ou CSP. **Aceitação:** RED → GREEN para três algoritmos, decoding/comprimentos, equivalentes, opções, aliases e combinações conforme plano. Ler integrity uma vez e reutilizar classificação histórica de ausência. Testar válido+inválido/desconhecido nas duas ordens, mais forte malformado com fraco válido, inválido em outro script, extensão fora do perfil, Unicode, todos os limites/erros e canários antes do retorno. Não duplicar SEC-010 no mesmo script nem alterar SEC-009/010. Não calcular digest de script, inferir CORS, correspondência ou execução/bloqueio. Exigir estados/escopo e LOW/HIGH/LOW definidos no modelo.

**Cobertura:** FR-004–009, FR-013; SC-002/003/006.

## Fase 4 — Integração comum das histórias

- [x] T004 — Integração, recomendações e i18n em `entrypoints/background.ts`, `src/security/scanner.ts`, `src/security/recommendations.ts`, `src/i18n/dictionaries.ts` e `src/sidepanel/results.tsx`, com testes primeiro em `tests/integration/scanner.test.tsx`, `tests/sidepanel/i18n.test.tsx`, `tests/sidepanel/results.test.tsx` e `tests/identity/background.test.ts`.

**Dependências:** T001–T003; fase compartilhada US1/US2. **Campos canônicos citados:** data-model.md — NewFinding.severity, NewFinding.evidenceConfidence, NewFinding.riskConfidence e ActiveScan.evaluations.

**Aceitação:** dez avaliações únicas, até um finding por regra, referências/contexto válidos e resumos sem deslocar evidência antiga. Consumir coberturas novas sem degradar as oito antigas. Consentimento divulga validação local e minimização; recusa/navegação/perda de contexto rejeitam coleta/resultados tardios. Recomendações EN-US/PT-BR explicam entrega correta via header (SEC-011) e revisão/regeneração controlada de SRI no processo do site (SEC-012), sem o scanner calcular hashes. Textos distinguem evidência e risco, ausência/invalidez/indisponibilidade e limites de PASSED. Troca de idioma não coleta novamente; fallback funciona antes de T005. Comparar resultados/recomendações/classificações das oito antigas para fixtures equivalentes.

**Cobertura:** FR-001/003/006–010/013; SC-001–004/006.

## Fase 5 — Recuperação e revisão humana

- [x] T005 — Recuperação semântica e revisão humana: ampliar `src/knowledge/load.ts`, `src/knowledge/retrieve.ts` e `src/i18n/owasp-pt.json`; criar `knowledge/v1.3/{freeze,relevance,index,manifest,evaluation}.json`, `knowledge/v1.3/REVIEW.md`, `scripts/embed-knowledge-v1.3.mjs`, `scripts/evaluate-knowledge-v1.3.mjs` e `tests/knowledge/v1-3-artifacts.test.ts` a partir do incremento existente.

**Dependência:** T004 para integração completa; conferência textual pode começar após T001 sem ranking antecipado. **Histórias:** US1/US2; aprimoramento opcional à detecção.

**Aceitação sequencial:** fotografar hashes dos artefatos históricos inclusive v1.2; conferir corpus/IDs/revisões e congelar as duas queries exatas do plano, relevância/critérios de research.md antes de gerar vetores/rankings. Reutilizar os 194 chunks/vetores; gerar só dois vetores de query offline com modelo/pesos verificados existentes. Falta de pesos/runtime não autoriza download ou dependência. Overlay novo não altera bytes, embeddings, oito queries/rotas/top-3/ordem/scores históricos. Medir Hit@3 = 1 por regra e Precision@3 média ≥ 0,5, com valores individuais e limites por chunk/seção. Revisão humana identificada de sustentação, queries, hits/recomendações e traduções com ID/revisão/hash em REVIEW.md; manter PENDING até decisão real. Índice ausente/corrompido mantém findings e fallback. Zero chunks novos sem lacuna textual e aprovação; falha de métrica não autoriza trocar query/rótulo retrospectivamente. Nenhuma inferência runtime.

**Cobertura:** FR-010–014; SC-003–006.

## Fase 6 — Validação transversal em Chrome

- [x] T006 — Validação funcional, segurança e privacidade em Chrome: ampliar `tests/browser/scanner.test.ts`, `tests/browser/security-races.test.ts` e `tests/browser/package.test.ts`; criar `demo/ten-rules.html` e registrar resultados em `specs/005-security-policy-validation/validation-t006.md` conforme `quickstart.md`.

**Dependências:** T001–T005 e revisão humana T005 para aceite completo; verificações funcionais podem começar após T004. **Aceitação:** pnpm typecheck/test/build/test:browser e avaliação v1.3 --check aprovados, baseline de 390 preservada e novos totais/Chrome registrados. Executar matriz normativa/de compatibilidade, limites, estados, regressão oito regras, consentimento/recusa, identidade e retornos tardios, ambos os idiomas e canários em fronteiras reais. Inspecionar permissões/hosts inalterados, ausência de dados da página em retrieval, tráfego externo/persistência da extensão e runtime de inferência. Não capturar logs brutos de página como evidência de privacidade da extensão. Preservar demos históricas. Registrar limites de automação e confirmação manual de gesto/Side Panel/consentimento; ausência dessa confirmação impede alegar gate manual cumprido. Divergência do perfil com Chrome bloqueia aceite do caso e exige revisão, sem afrouxar requisitos. Sem pacote de release, bump ou ações Git.

**Cobertura:** FR-001–014; SC-001–006.

## Dependências, paralelismo e estratégia

Aprovação → T001 → (T002 + T003) → T004 → T005 → T006. Exatamente seis tarefas; T002/T003 podem avançar em paralelo após T001 pois atuam em coletores/avaliadores/testes distintos. Dentro de US1, fixtures de normalização e duplicadas podem ser preparadas independentemente, serializando edição de csp.ts; dentro de US2, fixtures dos três algoritmos são independentes, serializando resources.ts. Isso não autoriza delegação automática na implementação.

Primeiro incremento verificável: T001+T002 e teste independente US1; segundo: T003 e teste US2; T004 integra ambas. Entrega v1.3.0 exige todas as seis tarefas, não apenas fallback ou planejamento. Nenhuma publicação/implantação implícita.

## Rastreabilidade

| Requisitos | Tarefas |
|---|---|
| FR-001 | T001, T004, T006 |
| FR-002/003 | T002, T004, T006 |
| FR-004/005 | T003, T006 |
| FR-006–009 | T001–T004, T006 |
| FR-010 | T004–T006 |
| FR-011/012 | T005, T006 |
| FR-013/014 | T001–T006 (restrições transversais) |
| SC-001 | T001, T004, T006 |
| SC-002 | T002–T004, T006 |
| SC-003 | T001–T006 |
| SC-004 | T004–T006 |
| SC-005 | T005, T006 |
| SC-006 | T001–T006 |

## Execução autorizada em 2026-12-18

T001–T004 implementadas com TDD e testes de fronteira; 452 Vitest aprovados. A validação Chrome funcional e seus resultados, falhas/reexecuções e limites estão em [validation-t006.md](validation-t006.md). Na etapa funcional anterior, T005 não foi executada; queries/vetores/corpus/rankings permaneceram intactos naquela etapa. As duas regras novas usam somente recomendação determinística. T006 continua desmarcada até T005, revisão humana e aceite completo, incluindo pendências manuais aplicáveis. Versão 1.2.0 e quatro permissões preservadas.

## Execução técnica de T005 em 2026-12-18

Autorizada exclusivamente a recuperação semântica, sem aceite humano implícito. Duas queries/rótulos congelados antes do primeiro ranking; somente dois vetores de queries gerados offline, 194 chunks/vetores reutilizados. Hit@3 = 1 por regra; Precision@3 SEC-011 = 2/3, SEC-012 = 1/3; média = 0,5. Os dois hits CSP da SEC-012 permanecem NÃO RELEVANTES. Oito rankings/scores, 39 arquivos e 21 traduções históricos preservados. Cinco adaptações PT novas; uma reutilizada. Download dos quatro arquivos MiniLM fixados autorizado separadamente pelo responsável; tamanhos/SHA-256 conferidos, sem instalação ou inclusão no build.

Integração local, isolamento de falhas e original/fallback implementados. [Revisão com seis textos integrais](../../knowledge/v1.3/REVIEW.md); [validação técnica](validation-t005.md). **humanReview: PENDING**. T005 e T006 seguem desmarcadas até revisão humana e aceite integral, incluindo pendências manuais de T006. Sem preparação de release.


## Encerramento — 2026-12-23

**6/6 tarefas concluídas.** T005: revisão humana APPROVED WITH DOCUMENTED LIMITATIONS pelo responsável, seis rótulos/recomendações/métricas aprovados e cinco testes manuais EN/PT/conteúdo original confirmados. T006: 474 Vitest + 9 Playwright, typecheck, build, avaliação semântica, integridade e diff aprovados. Chrome 159.0.8154.112; suíte 22,2 s, canários 5,2 s na primeira execução com trace, sem timeout/retry/relaxamento. Histórico de intermitência preservado; causa anterior continua indeterminada.

Capturas manuais positivas/negativas, limites de automação e baixa precisão SEC-012 aceitos como documentado na revisão; não afirmar que todos os cenários foram executados manualmente. Corpus, queries, vetores, rótulos e rankings intactos. Ledger original preservado: 38 arquivos idênticos e somente a mudança autorizada de versão em package.json. ZIP e relatório final em [release-1.3.0.md](../../docs/validation/release-1.3.0.md). Publicação, política hospedada e submissão à loja continuam etapas externas não executadas.
