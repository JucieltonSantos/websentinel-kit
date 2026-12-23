# Guia de validação futura — Security Policy Validation

**Implementação funcional autorizada em 2026-12-18; resultados em validation-t006.md. T005 executada e revisão humana APPROVED WITH DOCUMENTED LIMITATIONS em 2026-12-23; preparação da versão autorizada, sem publicação.** Para reproduzir a validação, reutilizar Node/pnpm, browser/harness e dependências existentes; não baixar navegador/modelo nem instalar dependência implicitamente. Registrar versão real do Chrome, ambiente e limites de automação.

## Sequência de verificação

TDD em T001–T004: observar RED antes do comportamento, depois GREEN. Ao integrar: pnpm typecheck, pnpm test, pnpm build e pnpm test:browser. Build somente para validação futura, sem bump/ZIP de release. Em T005, executar o futuro node scripts/evaluate-knowledge-v1.3.mjs --check, sem gerar embeddings na verificação. Preservar 382 Vitest + 8 Playwright e registrar novos totais sem contar reexecuções como novos testes.

| Área | Casos mínimos e resultados |
|---|---|
| SEC-011 positivo | Diretiva completa, maiúsculas ASCII, duplicadas/valor vazio, várias metas, fora de head/dinâmica → FAILED agregado. |
| SEC-011 negativo | frame-src, substring, token em valor, Report-Only, http-equiv com espaços extras, vírgula sem ponto e vírgula separador, segmento não ASCII → sem falso positivo. |
| SEC-011 estados | Sem meta completo → NOT_APPLICABLE; meta sem diretiva completo → PASSED; limite/erro sem positivo → NOT_EVALUATED; positivo antes de erro → FAILED com cobertura parcial. |
| SEC-012 positivo | Somente desconhecidos (exceto extensão conhecida fora do perfil), digest vazio, alfabeto impossível, tamanhos 31/33, 47/49, 63/65, padding malformado → FAILED se integralmente classificado. |
| SEC-012 negativo | sha256/384/512 de 32/48/64 bytes; Base64URL; padding omitido; opções ignoráveis; aliases documentados; válido+inválido/desconhecido nas duas ordens → USABLE; não inferir correspondência. |
| SRI agregação | Ausente/vazio → somente SEC-010; válido em um script e inválido em outro → SEC-012 FAILED; ausente e inválido em scripts distintos → ambos podem falhar; mesma origem/inline/link/data → fora do escopo. |
| SRI incerteza | ed25519 fora do perfil, compatibilidade não resolvida, tamanho 16384/16385, tokens 256/257, enumeração truncada ou DOM inacessível → cobertura/estados conservadores. |
| Limites compartilhados | Metas 500/501; content 65536/65537; recursos 500/501 e elementos 1000/1001; evidências 1000 sem deslocar legadas; positivos preservados e falso PASSED proibido. |
| Integração | Dez avaliações; regressão semântica das oito; contratos extras/IDs cruzados rejeitados; EN/PT e troca de idioma sem nova coleta. |
| Segurança | Consentir/recusar; reload mesma URL, redirect, navegação, troca de aba, documento antigo, worker/contexto perdido; retorno tardio descartado, sem retomada. |
| Privacidade | Canários sintéticos em content, nonce/hash, integrity/opções/URL/exceção; ausentes dos retornos reais executeScript, mensagens, evidências, logs emitidos pela extensão, UI e retrieval. |
| Semântica | Hashes históricos e oito top-3/ordem/scores iguais; duas queries e rótulos congelados; métricas e revisão humana; índice adulterado/ausente mantém fallback. |

## Chrome real e demonstração

Ampliar tests/browser/scanner.test.ts e security-races.test.ts; não criar harness paralelo. Fixtures DOM podem inserir atributos após o carregamento em scripts inertes para não gerar requests/console de SRI; não buscar scripts para validar a regra. Validar a serialização real dos coletores, os resultados e a sanitização. A concordância do perfil de parsing com a versão Chrome alvo deve ser revisada em T006; divergência bloqueia aceite do caso, sem relaxar a regra ou alegar enforcement observado.

Criar futuramente demo/ten-rules.html preservando eight-rules.html/six-rules.html e cenários limpos. Exigir confirmação manual de gesto/consentimento e Side Panel nativo quando automação não cobrir esses aspectos. Não usar testes DOM para afirmar execução/bloqueio real de SRI ou proteção contra clickjacking. Registrar resultados/limitações em validation-t006.md; timeout intermitente histórico continua registrado, sem ampliar timeout/afrouxar assertions por conveniência.


**Encerramento em 2026-12-23:** T001–T006 concluídas (6/6); humanReview: APPROVED; decisão APPROVED WITH DOCUMENTED LIMITATIONS. Gates e ZIP da versão 1.3.0 em [release-1.3.0.md](../../docs/validation/release-1.3.0.md). Estados PENDING e restrições de implementação nas seções anteriores são registros das respectivas etapas históricas, não o status atual. Sem publicação.
