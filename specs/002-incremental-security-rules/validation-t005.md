# Evidências da retomada de T005 — 2026-12-11

> Registro histórico da validação anterior ao aceite. O gate humano foi posteriormente aprovado pelo responsável nesta sessão; T005 está concluída. Ver [revisão aprovada](../../knowledge/v1.1/REVIEW.md). Hashes de relevância abaixo antecedem exclusivamente a atualização do status humano e foram atualizados nos manifestos; rótulos e métricas não mudaram.

## Estado encontrado e alterações da retomada

O working tree já continha a implementação das seis regras, integração de retrieval para SEC-002/SEC-015, traduções, scripts e artefatos `knowledge/v1.1`. T001–T004/T006 estavam marcadas como concluídas; T005 permanecia adiada no documento. Havia dois cenários Chrome semânticos quase duplicados, com verificações incompletas e asserções de `FAILED` dentro dos cards de finding, onde esse estado não é exibido.

A retomada consolidou somente um cenário adicional no harness existente, corrigiu a checagem dos dois índices empacotados, distinguiu identificadores executáveis de exemplos OWASP em strings usando o parser já instalado de WXT/Vite, acrescentou testes de integridade/fallback do overlay e completou a atribuição TLS/traduções. Nenhum arquivo anterior foi descartado. Nenhum embedding foi gerado, nenhum peso foi baixado e nenhum artefato semântico foi modificado na retomada.

Arquivos editados nesta retomada:

- `tests/browser/extension.test.ts`
- `tests/browser/package.test.ts`
- `tests/knowledge/load.test.ts`
- `tests/knowledge/v1-1-artifacts.test.ts`
- `knowledge/ATTRIBUTION.md`
- `specs/002-incremental-security-rules/tasks.md`
- `specs/002-incremental-security-rules/validation-t005.md` (este registro)

## Rankings e qualidade reproduzidos

Comando: `node scripts/evaluate-knowledge-v1.1.mjs --check` — exit 0, avaliação existente reproduzida sem escrita. Textos integrais, queries, referências e scores completos: [evaluation.json](../../knowledge/v1.1/evaluation.json). Rótulos preservados: [relevance.json](../../knowledge/v1.1/relevance.json).

| Regra | Posição | Chunk | Score | Relevante pelo rótulo congelado |
|---|---|---|---|---|
| SEC-002 | 1 | csp-006-001 | 0.6269881630652527 | sim |
| SEC-002 | 2 | xss-015-003 | 0.5653102012273328 | não |
| SEC-002 | 3 | xss-011-002 | 0.561717976897534 | não |
| SEC-015 | 1 | tls-use-tls-for-all-pages-001 | 0.5331381639020267 | sim |
| SEC-015 | 2 | csp-032-001 | 0.514632707738809 | não |
| SEC-015 | 3 | csp-007-001 | 0.4607014303437169 | sim |

SEC-002: Hit@3 = 1; Precision@3 = 1/3. SEC-015: Hit@3 = 1; Precision@3 = 2/3. Médias: Hit@3 = 1; Precision@3 = 0,5. Gates congelados: Hit@3 = 1 por regra e Precision@3 média >= 0,5; atendidos, sem alterar queries/rótulos para melhorar métricas. Três dos seis hits são classificados como não relevantes; exibição de um hit não certifica sua sustentação direta.

Rankings e scores de SEC-005/006/009/010 comparados com a avaliação histórica, com igualdade exata nos quatro casos. Corpus, índice, queries e vetores da v1 permanecem iguais ao HEAD. O overlay reutiliza os 193 chunks e quatro queries históricos e acrescenta 1 chunk TLS e 2 queries: universo das novas consultas = 194 chunks; as antigas continuam usando somente os 193 originais.

## Integridade, proveniência e traduções

| Artefato | SHA-256 verificado |
|---|---|
| Índice v1 | `2214a995c819fa95e9d88f5f155c1687711414698b662903223dfabdd5ecee18` |
| Índice overlay (25.723 bytes) | `59d9e92301b9ee68c6e34d58211bdace4e1215c98d3ac5a8e83accf9bed9d06d` |
| Corpus overlay | `4db7b44c8e6ba389cc0dbf3c4617ac147fdcd450cb3be7d00ca082d37461af39` |
| Relevância overlay | `229527406ee44c2ee07413d3d58b3cd03458ed88ab4adee34ed8050d2f4b6323` |

Os testes conferem hashes de corpus/relevância/índice/texto/embeddingText, tamanho do índice, identidade dos chunks entre corpus e índice e vínculo com a relevância histórica. O carregador valida vetores de 384 dimensões normalizados, fontes, revisão, licença, referências, hashes dos chunks e vínculo com o índice base. MiniLM, revisão `b93c588d2682bc2c3ced0fae8a50f3f48004185a`, q8/CPU/mean/normalize, mantém a configuração aprovada e a proveniência do modelo.

Todos os seis hits referenciam OWASP Cheat Sheet Series contributors, revisão `f9bd7a92563e79f8e2e5c5da727ca0929fe4cd89`, licença CC-BY-SA-4.0. Os IDs identificam fontes CSP, XSS e TLS. A fonte TLS já declarada pelo overlay foi consultada na revisão exata: hash do arquivo bruto `9ee01542698c08958d7dbb295be4c1e44db447d8406113d69220c43fea811e62` e presença integral do parágrafo confirmados. Essa consulta ocorreu na validação de desenvolvimento, separada da execução da extensão.

As seis traduções pt-BR correspondem a ID/fonte/revisão/hash do original nos testes i18n; texto alterado é rejeitado. Chrome também confirmou texto exato em EN/PT-BR, links versionados, revisão, licença e aviso de tradução não oficial. Atribuição empacotada agora inclui a fonte TLS e os seis hits novos.

## Execução dos gates finais

| Comando | Resultado |
|---|---|
| `pnpm test` | 255/255 testes, 27 arquivos; exit 0 |
| `pnpm test:browser` | 7/7 testes, sem skips; Chrome instalado; exit 0 |
| `pnpm typecheck` | exit 0 |
| `pnpm build` | exit 0; pacote MV3 local de aproximadamente 2,45 MB |
| `git diff --check` | exit 0 |
| `node scripts/evaluate-knowledge-v1.1.mjs --check` | exit 0; métricas e quatro rankings históricos reproduzidos |

O sandbox bloqueou inicialmente sockets/Chrome; a execução final autorizada fora do sandbox passou. O teste do pacote falhou inicialmente por tratar texto OWASP com `eval()` como execução; a análise sintática corrigida passou e contém controles positivos para `eval`, `Function` e expressão dentro de template. Logs desta sessão: `/tmp/wsk-t005-{vitest,browser-final,typecheck,build,evaluation}.log`.

O cenário novo usa somente HTTPS sintético interceptado localmente. Antes de autorizar, há zero execuções de coletores, zero retrieval e zero findings. Após autorizar, há cinco retornos reais de coleta sanitizada, seis avaliações e exatamente os findings SEC-002/SEC-015. A evidência inclui apenas resumo CSP e esquema/categoria de formaction; nonce, nomes/valores de formulário, query, fragmento, caminhos e URLs completas dos canários estão ausentes dos retornos de coleta, mensagens e HTML do painel. Os quatro resultados anteriores são PASSED/PASSED/PASSED/NOT_APPLICABLE nessa fixture, preservados também pelos cenários históricos.

A análise e as seis referências carregam com o contexto offline. As únicas duas chamadas fetch do painel retornam índices `chrome-extension://` cujos hashes correspondem à v1 e ao overlay; worker não faz fetch; nenhuma requisição HTTP(S) é observada após carregar a fixture. Trocar idioma não inicia nova coleta nem fetch nem altera mensagens. O pacote não contém pesos ONNX, WASM ou runtime de embeddings.

Manifesto compilado: `sidePanel`, `activeTab`, `scripting`, `webNavigation`; sem `host_permissions` nem `optional_host_permissions`. Versão preservada: **1.0.1**. Sem commit, push, tags ou preparação de release.

## Gate humano e limites

O [plano](plan.md), em “Referências OWASP e recuperação semântica”, item 4, exige “obter revisão humana de sustentação”; o [quickstart](quickstart.md), em “Cenários esperados”, repete esse gate. Os três artefatos do overlay registram `humanReview: PENDING`. Testes não substituem esse aceite; ele não foi inventado nem promovido para aprovado. O registro `criteriaFrozenBeforeRanking` e o hash da relevância foram preservados; esta retomada não comprova retrospectivamente a cronologia do trabalho anterior.

**Estado final da retomada**: T001, T002, T003, T004 e T006 concluídas; implementação e validação automatizada de T005 realizadas, checkbox mantido aberto exclusivamente até a revisão humana de sustentação das referências acima. Nenhum bloqueio técnico restante. Precisão limitada aos rótulos/queries congelados e privacidade comprovada nas fronteiras/canários observados, sem alegação de auditoria universal. Preparação de release aguarda autorização separada.
