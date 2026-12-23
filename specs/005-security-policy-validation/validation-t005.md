# Validação técnica T005 — Recuperação semântica

**Data:** 2026-12-18. Execução técnica autorizada; **humanReview: PENDING**. T005 e T006 continuam abertas até revisão humana e aceite integral. Versão 1.2.0; sem preparação de release, staging, commit, push ou tag.

## Resultado para revisão

[REVIEW.md: duas queries, seis textos originais integrais, adaptações PT-BR, IDs/scores, rótulos, hashes, fontes/revisões e recomendações determinísticas EN-US/PT-BR](../../knowledge/v1.3/REVIEW.md).

| Regra | Hit@3 | Precision@3 | Top-3 (R = relevante congelado) |
|---|---:|---:|---|
| SEC-011 | 100% | 66,67% | csp-014-001 (N), csp-034-001 (R), csp-014-002 (R) |
| SEC-012 | 100% | 33,33% | csp-020-001 (N), csp-031-001 (N), third-party-js-015-001 (R) |
| Média | 100% | 50% | Mínimos técnicos atingidos no primeiro ranking |

A relevância foi congelada ANTES da geração/ranking em relevance.json, SHA-256 `8c708b4b9923aab2c233445d00077a1fb43ab475ae8704fc21f060b18c347d80`. Os cinco IDs positivos aprovados como candidatos no research foram confirmados por leitura textual; todos os demais são negativos pelo protocolo. Nenhum rótulo/query alterado após ranking, nenhuma rodada de otimização. A primeira avaliação não pode ser sobrescrita pelo comando normal; reprodução usa `--check`.

SEC-012 tem dois hits não relevantes sobre hashes CSP. Permanecem negativos e visíveis para revisão. O corpus sustenta declaração/manutenção de SRI e remediação de frame-ancestors; não descreve toda a gramática de SRI, algoritmos/decoding/comprimentos ou correspondência do conteúdo. A fundamentação normativa do parser permanece nas referências já aprovadas do research, não nos resultados OWASP genéricos. Nenhum novo chunk/fonte adicionado; eventual expansão depende de aprovação. O painel informa a diferença entre CSP/SRI e os limites dos exemplos meta, sem prometer proteção ou correspondência de digest.

## Embeddings e preservação

- Os pesos locais não foram encontrados no repositório/cache/home/tmp/opt/var-tmp/mnt pesquisados. O responsável autorizou explicitamente o download dos quatro arquivos fixados em knowledge/model/provenance.json (23.685.047 bytes), sem instalar dependências.
- Arquivos baixados para `/tmp/wsk-130-minilm`, com tamanhos e SHA-256 conferidos antes do uso. Mesma revisão MiniLM `b93c588d2682bc2c3ced0fae8a50f3f48004185a`, Transformers.js 4.3.2 já instalado no spike histórico, q8/CPU, mean/normalize, truncation/512, 384 dimensões. Geração subsequente com modelos remotos desabilitados e `local_files_only: true`.
- Uma geração, somente dois vetores de query; zero vetores de chunks. Modelo/runtime não integram o build nem a recuperação. Nenhuma API externa de IA.
- Índice v1.3 SHA-256 `56cac1650e166f3dcb72f56921cbbf3bf241606cc859cfbca09e7d3725c705ce`. Overlay contém somente queries/modelo e pins v1/v1.1/v1.2; não contém chunks/fontes novos.
- **39 arquivos históricos preservados por SHA-256**, incluindo todos os índices/vetores/chunks/relevâncias/avaliações antigos, package.json, lockfile, wxt.config.ts e research.md do NO-GO HTTP. Oito queries, rankings, ordem e scores reproduzidos exatamente; 194 chunks/vetores reutilizados.
- **21 traduções históricas preservadas integralmente** por hash de entradas. Cinco adaptações novas, uma reutilizada, todas ligadas ao hash/revisão da origem. Texto original e fallback preservados.
- Rotas antigas continuam usando seus índices originais. O overlay novo valida ancestralidade incluindo o pin v1.2, mas não precisa ler seus bytes de queries para ranquear os chunks v1/v1.1. Isso isola falhas entre incrementos; integridade integral dos três índices históricos verificada pelo ledger, avaliação e testes.

## Validações

| Verificação | Resultado |
|---|---|
| Vitest completo, `pnpm test` | **474/474**, 39 arquivos; baseline funcional 452 + 22 novos |
| Playwright, `pnpm test:browser --trace on` | **9/9**, 31,4 s; oito testes executam Chrome real e um inspeciona build |
| Chrome instalado | **159.0.8154.58**; sem download de navegador |
| Typecheck, `pnpm typecheck` | Aprovado |
| Build, `pnpm build` | Aprovado; 2,54 MB, somente build local, sem ZIP/pacote de release |
| Avaliação, `node scripts/evaluate-knowledge-v1.3.mjs --check` | Aprovada, reproduz primeira avaliação e oito rankings históricos |
| Integridade | 39 arquivos, 21 traduções e oito rankings/scores preservados; modelo/índice/ancestralidade verificados |
| `git diff --check` | Aprovado |
| Permissões/dependências/versão | Quatro permissões originais, sem hosts; package/lock/config idênticos; versão 1.2.0 |

**Total: 483 testes aprovados (474 + 9).** TDD: 12 falhas do retriever novo antes dos exports/implementação; GREEN após código. Artefatos/integração: três falhas e sete passes antes da integração/traduções; depois 10/10. O typecheck preliminar acusou os novos IDs ainda sem rota; resolvido ao integrar o loader. Após o teste de allowlist ser tornado exato para os três assets esperados, os 10 testes de artefatos foram reexecutados e passaram. Nenhuma regra determinística foi modificada nesta etapa.

Logs locais desta etapa: `/tmp/wsk-130-t005-{retriever-red,integration-red,embeddings,first-ranking,evaluation-check,vitest-final,typecheck-final,build,browser-first-trace,artifacts-final}.log`.

## Regressão, privacidade e Chrome

- Dez avaliações, dez findings e 30 trechos na fixture positiva; fixture antiga mantém oito findings/24 trechos, com rankings exatos. Controles negativos das regras novas preservados.
- Recuperação offline depois do consentimento, unicamente por ID estático. Nenhuma evidência, CSP, integrity, digest, URL completa ou dado de página entra nas queries. Nenhuma coleta/recuperação antes da autorização; trocar idioma não coleta novamente.
- Índice v1.3 ausente, adulterado ou fetch rejeitado: UNAVAILABLE sem alterar scan/recomendação; oito rotas históricas disponíveis. Em Chrome, corrupção apenas do asset v1.3 preservou dez findings, oito recuperações históricas/24 trechos e fallback determinístico nas duas regras novas.
- Corrupção apenas do asset v1.2 em Chrome preservou seis findings da fixture de canários e os 12 trechos restantes, incluindo SEC-011/012; duas recomendações históricas com fallback. Resultado novo não depende das queries v1.2.
- Seis hits novos conferidos em Chrome quanto a original, tradução, toggle, fonte, revisão e score arredondado exibido. Fontes e scores integrais preservados em evaluation.json/REVIEW.md.
- Canários de CSP, nonce, integrity, opções, URL/path/query/fragmento, credenciais e conteúdo malicioso ausentes no retorno injetado, mensagens, worker logs, UI, retrieval e armazenamento inspecionáveis. Worker não fez fetch; painel leu apenas assets da própria extensão. APIs chrome.storage ficaram indisponíveis sem permissão storage; localStorage/sessionStorage, IndexedDB e CacheStorage inspecionados pelo harness.
- Testes existentes de consentimento, recusa, navegação/reload/redirect, identidade documental, isolamento de abas e respostas tardias passaram. Harness Chrome existente aciona a extensão; nenhuma nova investigação de headers, webRequest ou debugger/CDP.
- Build inspecionado: quatro permissões, sem host permissions, pesos ONNX, WASM, runtime de inferência, artefatos de desenvolvimento, código dinâmico ou import remoto executável. Não adicionar permissão storage para tornar APIs de teste disponíveis.

## Intermitência e limites

O timeout de canários **não reapareceu** nesta etapa: primeira execução completa com trace ligado desde o início, canário 8,7 s, limite original 20 s. Sem retries, ampliação de timeout ou relaxamento de asserções. As falhas/reexecuções anteriores permanecem registradas em validation-t006.md; não foram reclassificadas como resolvidas. Uma execução aprovada não estabelece ausência de intermitência.

Trace de canários copiado para `/tmp/wsk-130-t005-chrome-first/security-races-checks-synt-e7152-ge-and-retrieval-boundaries.zip`, SHA-256 `14be28bbb8928c3aaf7e265594318254524282b30793631bb46d06dcb87350d0`. Log e trace da integração também preservados nesse diretório. Não houve falha Chrome nesta etapa que exigisse reexecução investigativa.

Falta revisão humana identificada das queries/hits/traduções/recomendações e suficiência da recuperação SRI. T006 mantém também as pendências manuais já registradas de gesto nativo/Side Panel e aceite completo. Compatibilidade observada somente no Chrome informado; automação não substitui essas confirmações humanas. Nenhuma preparação de release autorizada.

## Arquivos desta etapa

Criados (11):

- knowledge/v1.3/relevance.json
- knowledge/v1.3/freeze.json
- knowledge/v1.3/index.json
- knowledge/v1.3/manifest.json
- knowledge/v1.3/evaluation.json
- knowledge/v1.3/REVIEW.md
- scripts/embed-knowledge-v1.3.mjs
- scripts/evaluate-knowledge-v1.3.mjs
- tests/knowledge/policy-validation.test.ts
- tests/knowledge/v1-3-artifacts.test.ts
- specs/005-security-policy-validation/validation-t005.md

Modificados (15; alguns já continham mudanças funcionais aprovadas antes desta etapa):

- src/knowledge/retrieve.ts
- src/knowledge/load.ts
- src/i18n/owasp-pt.json
- src/i18n/dictionaries.ts
- src/sidepanel/results.tsx
- tests/browser/extension.test.ts
- tests/browser/security-races.test.ts
- tests/browser/package.test.ts
- README.md
- demo/README.md
- specs/005-security-policy-validation/spec.md
- specs/005-security-policy-validation/plan.md
- specs/005-security-policy-validation/tasks.md
- specs/005-security-policy-validation/contracts/interfaces.md
- specs/005-security-policy-validation/validation-t006.md

Alterações funcionais T001–T004 preexistentes foram preservadas. `.specify/extensions.yml` inexistente; nenhum hook pós-implementação configurado. Checklist de requisitos mantido, sem alterações. Não houve ação Git além de consultas/diff.


## Aprovação humana e encerramento autorizado — 2026-12-23

**humanReview: APPROVED**, decisão **APPROVED WITH DOCUMENTED LIMITATIONS**, por manifestação explícita do responsável nesta conversa. Seis classificações de relevância e recomendações EN-US/PT-BR aprovadas; Hit@3 de 100% por query e Precision@3 média de 50% aceitos. Baixa precisão SEC-012 (1/3), dois hits CSP não relevantes e distinção entre normas do parser e recuperação preservados. Cinco testes manuais de internacionalização/conteúdo original confirmados pelo responsável, sem inventar resultados individuais não fornecidos.

Capturas de 2026-12-22 mostram o Side Panel nativo, dez findings na fixture positiva, SEC-011/012 FAILED, ambas PASSED no controle negativo e recomendações/classificações novas. A primeira série com oito findings foi seguida, após a orientação de recarga, por novas capturas com dez. CONNECTION_LOST exibiu aviso de resultado anterior; não constitui análise ativa nem prova de resolução de toda intermitência. Consentimento, isolamento e demais fronteiras permanecem sustentados pelos testes existentes, com limites de instrumentação preservados.

O responsável autorizou encerrar T005/T006 com essas limitações e preparar a versão **1.3.0**. Os parágrafos anteriores registram estados históricos, inclusive PENDING; não são o status atual. Resultado dos gates finais, pacote e inventário em [release-1.3.0.md](../../docs/validation/release-1.3.0.md). Sem nova otimização, alteração de corpus/vetores/rótulos/scores/rankings, dependência, permissão ou publicação.

O ledger pré-ranking permanece imutável. Na preparação, 38/39 arquivos continuam idênticos; a exceção autorizada é somente package.json 1.2.0 → 1.3.0, conferida contra seu hash congelado revertendo exclusivamente o campo de versão em memória. Nenhuma dependência muda. O registro original de 39 arquivos idênticos continua válido para a etapa anterior ao bump.


## Gates finais e tarefas encerradas — 2026-12-23

T005/T006 encerradas com autorização explícita e limitações documentadas, **6/6 tarefas concluídas**. **474/474 Vitest**, 39 arquivos; **9/9 Playwright/Chrome** na primeira execução com trace, 22,2 s, cenário de canários 5,2 s. Chrome **159.0.8154.112**; Node 24.14.0/pnpm 11.1.2. Typecheck, build MV3 **1.3.0**, avaliação semântica --check, integridade e git diff --check aprovados. Nenhum timeout nesta execução; os incidentes e limites anteriores permanecem sem diagnóstico conclusivo, sem alteração de timeout/retries/assertivas.

ZIP local com CRC e comparação byte a byte aprovados; quatro ZIPs anteriores e seus checksums preservados. Inventário, tamanho/SHA-256 e comando git add proposto em [release-1.3.0.md](../../docs/validation/release-1.3.0.md). Nenhum staging, commit, push, tag, publicação ou submissão à loja realizado.
