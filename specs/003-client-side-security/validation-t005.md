# Validação T005 e critérios semânticos de T006

**Data**: 2026-12-14. **humanReview: PENDING**. Pacote/manifesto preservados em 1.1.0.

A implementação funcional anterior foi aprovada. Esta etapa executou exclusivamente a integração semântica SEC-013/014 e sua validação. T001–T004 e suas heurísticas não foram modificadas. O relatório funcional de 2026-12-12 permanece intacto em validation-t006.md.

## Resultado e pendência

T005 implementada com gates automáticos aprovados, sem conclusão integral até revisão humana. T006 tem todos os critérios técnicos aplicáveis aprovados; sua aceitação final depende da mesma revisão. Ambas as caixas continuam abertas em tasks.md.

[Revisão humana com os seis textos integrais e justificativas](../../knowledge/v1.2/REVIEW.md). Revisor/data/decisão ainda não informados; nenhuma aprovação presumida. Queries e rótulos não foram otimizados depois dos resultados. O terceiro resultado SEC-013 continua não relevante conforme o protocolo congelado.

| Regra | Hit@3 | Precision@3 |
|---|---|---|
| SEC-013 | 1 | 2/3 |
| SEC-014 | 1 | 1 |
| Média | 1 | 5/6 = 0,8333333333333333 |

## Artefatos e geração

- Duas queries exatas do plano/research, em inglês, sem entradas da página. Critérios/rótulos fixados em knowledge/v1.2/relevance.json antes de qualquer vetor/ranking; SHA-256 `67191ebae771ef60be33bf6723f2d28f1696c565fb1b15c9260c3e470153b643`. O freeze.json fixa esse hash e os hashes dos 29 arquivos históricos.
- Mesmo Xenova/all-MiniLM-L6-v2, revisão b93c588d2682bc2c3ced0fae8a50f3f48004185a, @huggingface/transformers 4.3.2 existente, q8/CPU, 384 dimensões, mean pooling, normalização, truncation e máximo de 512 tokens. Quatro arquivos locais do modelo, total de 23685047 bytes, verificados contra knowledge/model/provenance.json. Download não necessário; nenhuma dependência/modelo atualizado.
- Geração única offline de dois vetores de query e zero vetores de chunks; os 194 chunks/vetores permanecem nos índices antigos. Novo índice só contém queries/modelo e pins de ancestralidade; sem fontes ou chunks adicionais. SHA-256 do novo índice: `cd9ca68dba04a319293c07c4b5016a5ace82f8364a4f80a7830efc0b46109ae6`.
- Reutilização de validação incremental, cosseno, Top-3 e desempate por chunkId existentes. Gerador recusa sobrescrever um índice existente; o avaliador --check verifica reprodução sem gerar embeddings.
- Seis textos integrais em evaluation.json/REVIEW.md. Somente quatro traduções ausentes foram acrescentadas: csp-035-001, csp-022-001, csp-017-001 e html5-006-003. html5-006-001/002 reutilizam traduções antigas. IDs, revisão, hash original, atribuição OWASP, CC-BY-SA-4.0, alternância para original e fallback preservados. Hash canônico das 17 entradas históricas de tradução registrado no manifesto e testado; nenhuma delas alterada.

## Preservação histórica

O avaliador e testes conferem os 29 hashes de freeze.json e igualdade exata de ID, ordem e score dos três primeiros para cada uma das seis regras antigas. Não se calculam embeddings históricos. Índices herdados:

| Índice | SHA-256 preservado |
|---|---|
| knowledge/v1/index.json | 2214a995c819fa95e9d88f5f155c1687711414698b662903223dfabdd5ecee18 |
| knowledge/v1.1/index.json | 59d9e92301b9ee68c6e34d58211bdace4e1215c98d3ac5a8e83accf9bed9d06d |

Arquivos de corpus, vetores, rankings/evaluations, manifestos, relevância, licenças e revisão antigos permaneceram byte a byte iguais. Hashes de src/security/, src/collectors/, src/contracts/, entrypoints/, package.json, pnpm-lock.yaml e wxt.config.ts também foram comparados ao início desta etapa e permaneceram iguais. Recomendações determinísticas EN/PT anteriores não foram editadas.

## Validações executadas

| Verificação | Resultado |
|---|---|
| pnpm test | 382 Vitest aprovados, 33 arquivos, zero falhas/skips no estado final |
| pnpm test:browser; repetição completa via pnpm exec playwright test --trace retain-on-failure | 8 aprovados, zero falhas/skips na execução final |
| pnpm typecheck | Aprovado |
| pnpm build | Aprovado; pacote MV3 de validação, sem preparar release |
| node scripts/evaluate-knowledge-v1.2.mjs --check | Aprovado; mesmos seis resultados novos e seis rankings antigos |
| git diff --check | Aprovado |

Total final: **390 testes aprovados** (382 + 8), contra 373 na etapa funcional. Os 17 novos Vitest cobrem índice de queries, ancestralidade/shape/vetores/modelo adulterados, IDs permitidos, desempate determinístico, preservação histórica, métricas congeladas, traduções, entrada só por regra e fallback de índice ausente/corrompido. TDD observado: 11 falhas RED no retriever novo antes do código; depois 2 falhas de integração/tradução antes da implementação; grupos e suíte final GREEN.

Chrome instalado: 158.0.8127.107, sem download. Usado o mesmo harness com execução ampliada necessária para iniciar o navegador neste ambiente. A primeira suíte teve um timeout no cenário de privacidade ampliado; cenário isolado com trace passou em 5,2 s e suíte completa subsequente passou (8 testes, 21,0 s), sem alterar timeout ou asserções. Não houve novo spike ou infraestrutura paralela.

## Chrome, privacidade e fallback

- Após consentimento explícito, captura de retornos reais de executeScript antes da projeção, mensagens, logs do worker, fetches e UI: ausência dos canários de credenciais, chaves, fragmentos, nonces e hashes nas fronteiras da extensão. Scanner continua com cinco chamadas e exatamente oito avaliações; troca EN/PT não muda mensagens nem inicia coleta adicional.
- Cenário offline mostra três referências reais por SEC-013/014, textos originais exatos, scores, fonte/revisão/licença e seis traduções. Cada trecho alterna PT → original EN → PT. As duas regras antigas que coexistem no cenário continuam recuperando normalmente.
- Corrupção isolada da resposta do índice novo mantém oito avaliações, quatro findings e suas severidades/confianças/remediações. Somente as duas novas recuperações ficam UNAVAILABLE; as seis referências das regras antigas permanecem visíveis. Indisponibilidade HTTP 404 também testada em Vitest. Original/hash/revisão alterados provocam fallback seguro de tradução.
- Queries são constantes por ID de regra; nem evidência, storage, chave, CSP ou contexto de página são parâmetros da recuperação. Fetches do painel restritos a arquivos da própria extensão; worker sem fetch e sem logs no cenário de privacidade.
- Pacote validado sem ONNX/WASM/pesos/runtime de inferência, artefatos de desenvolvimento, código dinâmico ou import remoto. Metadados estáticos de modelo/licença permanecem para rastreabilidade; não representam inferência.
- Manifesto: sidePanel, activeTab, scripting, webNavigation; sem host_permissions e optional_host_permissions. Nenhuma permissão/dependência nova. Versão 1.1.0, sem release, commit, push ou tag.

## Limites e revisão humana

Scores/rótulos não provam suporte qualitativo ou vulnerabilidade. csp-035-001 termina em fronteira de chunk; csp-022-001 explica propagação de confiança e não toda a semântica unsafe-inline; csp-017-001 foi mantido não relevante. Trechos HTML5 têm fronteiras entre frases e distinguem retenção de proteção contra scripts; sessionStorage não é apresentado como defesa contra XSS. A revisão deve considerar essas limitações e a fidelidade das traduções. Não existe bloqueio técnico pendente; falta exclusivamente aprovação humana semântica. Nenhuma orientação para alterar queries/chunks foi presumida.

## Arquivos desta etapa

Criados:

- knowledge/v1.2/relevance.json
- knowledge/v1.2/freeze.json
- knowledge/v1.2/index.json
- knowledge/v1.2/manifest.json
- knowledge/v1.2/evaluation.json
- knowledge/v1.2/REVIEW.md
- scripts/embed-knowledge-v1.2.mjs
- scripts/evaluate-knowledge-v1.2.mjs
- tests/knowledge/client-side.test.ts
- tests/knowledge/v1-2-artifacts.test.ts
- specs/003-client-side-security/validation-t005.md

Modificados:

- src/knowledge/retrieve.ts
- src/knowledge/load.ts
- src/sidepanel/results.tsx
- src/i18n/owasp-pt.json
- tests/browser/extension.test.ts
- tests/browser/package.test.ts
- tests/browser/security-races.test.ts
- tests/security/client-side-scan.test.tsx
- specs/003-client-side-security/tasks.md

src/i18n/knowledge.ts e componentes de apresentação/atribuição/tradução foram reutilizados sem alteração. Os demais arquivos modificados no workspace pertencem à etapa funcional anterior e foram preservados.

## Atualização posterior — preparação v1.2.0 em 2026-12-14

Revisão semântica aprovada explicitamente pelo responsável: **humanReview: APPROVED**. O estado pendente e a versão 1.1.0 acima são o registro daquela etapa, anterior à aprovação/preparação da release. Estado corrente, gates finais e artefato: [release-1.2.0.md](../../docs/validation/release-1.2.0.md). Queries/rótulos e artefatos históricos preservados; nenhum embedding novo nesta preparação.
