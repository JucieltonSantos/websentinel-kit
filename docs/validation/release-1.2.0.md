# Preparação de release — WebSentinelKit v1.2.0 — Client-Side Security

**Data:** 2026-12-14. Preparação autorizada pelo responsável; **T001–T006 concluídas (6/6)**. **humanReview: APPROVED**, por decisão explícita do responsável nesta sessão, em [REVIEW.md](../../knowledge/v1.2/REVIEW.md) e manifest/evaluation v1.2. Sem staging, commit, push, tag, publicação, atualização hospedada da política ou submissão à Chrome Web Store.

## Validações finais executadas

| Gate | Resultado |
|---|---|
| `pnpm test` | **382/382**, 33 arquivos, zero falhas/skips, exit 0 |
| `pnpm test:browser` | Primeira execução: 7 aprovados, 1 timeout de 20 s; ver investigação abaixo |
| `pnpm exec playwright test tests/browser/security-races.test.ts -g 'checks synthetic canaries' --trace retain-on-failure` | Reexecução isolada aprovada: 1/1, cenário 3,8 s, total 4,2 s |
| `pnpm exec playwright test --trace on` | **8/8**, zero falhas/skips, **16,7 s**, exit 0 |
| `pnpm typecheck` | Aprovado, exit 0 |
| `pnpm build` | Aprovado, exit 0; MV3 versão **1.2.0** |
| `node scripts/evaluate-knowledge-v1.2.mjs --check` | Aprovado, exit 0; avaliação reproduzida e seis rankings históricos idênticos |
| Integridade de artefatos/ZIP | CRC, comparação byte a byte, inventário e SHA-256 aprovados |
| `git diff --check` | Aprovado, exit 0 |

Estado final: **390 testes aprovados** = 382 Vitest + 8 Playwright (sete cenários nativos Chrome e uma inspeção de pacote). A reexecução isolada não é contada como teste adicional. Chrome instalado **158.0.8127.107**, sem download; execução ampliada necessária para iniciar o navegador neste ambiente. Harness existente, timeout e asserções preservados, sem infraestrutura paralela. Logs locais `/tmp/wsk-release-120-{vitest,typecheck,build,evaluation-check,browser,browser-isolated,browser-trace}.log`; traces em `test-results/` são temporários/ignorados, não incluídos no ZIP ou staging manual.

## Estado das tarefas e escopo

T001 contratos; T002 SEC-013; T003 SEC-014; T004 scanner/recomendações/interface; T005 recuperação e revisão humana; T006 validação funcional/semântica: **concluídas** em [tasks.md](../../specs/003-client-side-security/tasks.md). Aprovação humana abrange queries, top-3, métricas e recomendações EN-US/PT-BR. Nenhuma nova funcionalidade, heurística, arquitetura, dependência ou permissão nesta preparação. A única alteração de pacote é 1.1.0 → 1.2.0; lockfile/dependências preservados.

| ID | Título canônico |
|---|---|
| SEC-002 | Unsafe CSP evaluation declaration |
| SEC-005 | Potential JWT in localStorage |
| SEC-006 | Potential JWT in sessionStorage |
| SEC-009 | HTTP resource reference in an HTTPS page |
| SEC-010 | External script without declared SRI |
| SEC-013 | Potential unsafe inline CSP declaration |
| SEC-014 | Potential sensitive credentials in Web Storage |
| SEC-015 | Insecure form submission destination |

Scans completos produzem **exatamente oito avaliações únicas**. Os seis resultados/recomendações anteriores e seus top-3/ordem/scores foram preservados. Estados PASSED, FAILED, NOT_APPLICABLE e NOT_EVALUATED mantêm aplicabilidade e suficiência próprias; cobertura parcial das duas regras não degrada silenciosamente a cobertura histórica. Demonstração `demo/eight-rules.html` aprovada no cenário Chrome existente: oito FAILED, oito findings, 24 hits e contexto SEC-006. Fixture `six-rules.html` histórica preservada.

SEC-013 é MEDIUM/HIGH/MEDIUM (severidade/evidência/risco). Elementos script e atributos de eventos são interpretados separadamente, com precedência script-src-elem/script-src-attr → script-src → default-src, primeira diretiva duplicada, múltiplas políticas e neutralização contextual por nonce/hash/strict-dynamic. Observação permissiva em uma meta não implica autorização pela interseção de todas as políticas. Estilos isolados ficam fora do escopo; não há análise de headers nem alegação de XSS explorável.

SEC-014 é MEDIUM/HIGH/LOW para evidência direta que satisfaz a heurística. Igualdade de nomes normalizados e lista controlada: password/passwd/userpassword/accountpassword; apisecret/apikey; clientsecret. Senhas candidatas: 8–4096 caracteres; API/client secrets: 20–256, caracteres ASCII `[A-Za-z0-9_+/.=~-]`, com letra e dígito. Limites heurísticos, não critérios universais. Vazios/espaços, placeholders/máscaras/templates, UUIDs, URLs HTTP(S), emails e prefixos públicos reconhecidos são excluídos. Não usa entropia/comprimento isolados nem exclui apenas por baixa entropia. Deduplica JWT por entrada, preserva outras credenciais e SEC-005/006; não expande JSON aninhado nem valida externamente. Limites e entradas não suportadas mantêm cobertura parcial explícita.

## Recuperação e integridade histórica

- **194 chunks OWASP reutilizados** (193 base + um TLS v1.1), **oito queries canônicas** (4 + 2 + 2). Zero fontes/chunks adicionados e zero embeddings gerados nesta preparação; somente os dois vetores já produzidos em T005 são usados.
- Hit@3 = **100% por regra nova**; Precision@3 SEC-013 = 2/3, SEC-014 = 1; média = **5/6 = 83,33%**. Queries não reotimizadas, rótulos congelados, terceiro hit SEC-013 mantido não relevante.
- Os três hits SEC-014 são da **mesma seção OWASP Local Storage**, mesma fonte/revisão; não são três fontes independentes. Fronteiras de chunks limitam sustentação contextual. A amostra de duas queries não comprova generalização; scores não são confiança do finding.
- Os **29 arquivos históricos** de `freeze.json` estão idênticos por SHA-256; seis rankings/scores históricos e 17 traduções herdadas preservados. Avaliador verifica reprodução, integridade e aprovação sem gerar embeddings. `relevance.json` mantém o PENDING anterior ao ranking como registro imutável; aprovação corrente em `manifest.json`, `evaluation.json` e `REVIEW.md`.
- Índice v1.2 SHA-256 preservado: `cd9ca68dba04a319293c07c4b5016a5ace82f8364a4f80a7830efc0b46109ae6`. Relevância congelada: `67191ebae771ef60be33bf6723f2d28f1696c565fb1b15c9260c3e470153b643`.
- ZIPs/checksums **1.0.0, 1.0.1 e 1.1.0** e relatório histórico `release-1.1.0.md` comparados com snapshot anterior à preparação: sete arquivos intactos. Nenhum artefato anterior substituído.

## Privacidade, consentimento e permissões

Coletores sanitizam no contexto de origem **antes de qualquer transporte**. Canários sintéticos de credenciais, nomes de chaves, prefixos/fragmentos, nonces e hashes ausentes dos retornos reais executeScript, mensagens, logs, evidências, UI e recuperação. Worker sem fetch externo/logs no cenário; painel consulta somente assets locais, inclusive offline. Inspeção estática do pacote também confirmou ausência de **20 canários** e formatos selecionados de segredos/chaves privadas; isso não é prova universal de ausência de dados sensíveis.

Credenciais brutas, nomes sensíveis de chaves, valores, prefixos, fragmentos, hashes derivados de credenciais, CSP bruta, nonces e hashes CSP não são transportados nem retidos. Nenhuma validação externa de credenciais. Evidências/resultados minimizados apenas em memória, sem persistência. Consentimento explícito de uso único, recusa, revalidação da identidade original, isolamento documental, interrupção por navegação/contexto e fallback de índice ausente/corrompido preservados. EN-US/PT-BR alteram apresentação sem nova coleta. Apenas os textos de divulgação foram ampliados; fluxo inalterado.

Manifesto solicita somente **sidePanel, activeTab, scripting, webNavigation**. Sem host_permissions, optional_host_permissions ou optional_permissions; nenhuma permissão obrigatória de host. APIs de storage da extensão permanecem indisponíveis no cenário, sem adicionar a permissão storage.

## Empacotamento

- ZIP: `.output/websentinel-kit-1.2.0-chrome.zip`.
- Tamanho: **1,039,695 bytes** (0.992 MiB).
- SHA-256: `50cdaa7418a873bc90d2de80673bfc53f0e1b37a59d342523ae49926f17ff019`.
- Checksum: `.output/websentinel-kit-1.2.0-chrome.zip.sha256`.
- **19 arquivos**, **2,541,012 bytes** descompactados; CRC íntegro, nomes únicos e caminhos relativos seguros; cada entrada coincide byte a byte com o build validado.
- Manifesto interno versão **1.2.0**, mesma versão de `package.json`. Somente runtime compilado, índices/corpus, ícones, atribuições e licenças necessários.
- Sem node_modules, código/testes/demo/scripts de desenvolvimento, arquivos temporários, mapas, certificados/chaves, pesos ONNX/WASM ou runtime de inferência. A inspeção AST do JavaScript preserva o gate contra eval/Function executáveis e importação remota. Metadados estáticos de modelo/licença continuam para proveniência; não são pesos/runtime.

Inventário do ZIP:

- `LICENSE`
- `THIRD_PARTY_NOTICES.md`
- `assets/corpus-gNMoqHXE.json`
- `assets/index-C-VQ9KSl.json`
- `assets/index-CqTPmhjc.json`
- `assets/index-DEmV-nKO.json`
- `assets/sidepanel-CbhUOyCv.css`
- `background.js`
- `chunks/sidepanel-DBKj0bhM.js`
- `icons/websentinelkit-128.png`
- `icons/websentinelkit-16.png`
- `icons/websentinelkit-32.png`
- `icons/websentinelkit-48.png`
- `knowledge/ATTRIBUTION.md`
- `knowledge/MODEL-LICENSE.txt`
- `knowledge/MODEL-PROVENANCE.json`
- `knowledge/OWASP-LICENSE.md`
- `manifest.json`
- `sidepanel.html`

## Timeout e limitações de validação

Na etapa T005 houve timeout inicial de 20 s no cenário de privacidade; reexecução isolada passou em 5,2 s e suíte completa subsequente em 21,0 s, sem relaxar gates. Na primeira execução desta preparação (`pnpm test:browser`) o mesmo cenário voltou a atingir **20 s**: sete testes passaram, um falhou, total 52,9 s. O error-context registrou apenas timeout, sem asserção específica. A recorrência autorizou investigação pelo trace do mesmo harness.

Reexecução isolada com trace-on-failure: **passou em 3,8 s**. Suíte completa com `--trace on`: **8/8 em 16,7 s**, cenário em **3,7 s**. O trace de sucesso foi inspecionado: operações observadas sem erros, nenhuma espera reproduziu o timeout (maior chamada registrada no test.trace ~241 ms). Sem mudança de timeout, asserções, coletor ou runtime; **causa do timeout permanece indeterminada**. A intermitência é limitação residual explícita, não ocultada pelo estado final aprovado.

Não houve nova confirmação manual de gesto/widget nativo; CDP e instrumentação Chrome têm limites. Análise é declarativa/heurística, limitada ao documento principal e cobertura disponível, sem headers, iframes, cookies, monitoramento contínuo, validação de credenciais, efetividade integral CSP ou prova de exploração. Nenhum bloqueio funcional reproduzível permanece; o timeout intermitente está registrado. Publicação, política hospedada, revisão do Dashboard e aprovação da loja permanecem etapas externas pendentes de autorização, sem alegação de aprovação da Chrome Web Store.

## Arquivos criados e modificados

Inclui o incremento anterior preservado, não atribui todo o trabalho a esta preparação. `.output` é ignorado; ZIP/checksum ficam fora do staging manual.

### Criados

- [demo/eight-rules.html](../../demo/eight-rules.html)
- [docs/validation/release-1.2.0.md](../../docs/validation/release-1.2.0.md)
- [knowledge/v1.2/REVIEW.md](../../knowledge/v1.2/REVIEW.md)
- [knowledge/v1.2/evaluation.json](../../knowledge/v1.2/evaluation.json)
- [knowledge/v1.2/freeze.json](../../knowledge/v1.2/freeze.json)
- [knowledge/v1.2/index.json](../../knowledge/v1.2/index.json)
- [knowledge/v1.2/manifest.json](../../knowledge/v1.2/manifest.json)
- [knowledge/v1.2/relevance.json](../../knowledge/v1.2/relevance.json)
- [scripts/embed-knowledge-v1.2.mjs](../../scripts/embed-knowledge-v1.2.mjs)
- [scripts/evaluate-knowledge-v1.2.mjs](../../scripts/evaluate-knowledge-v1.2.mjs)
- [specs/003-client-side-security/checklists/requirements.md](../../specs/003-client-side-security/checklists/requirements.md)
- [specs/003-client-side-security/contracts/interfaces.md](../../specs/003-client-side-security/contracts/interfaces.md)
- [specs/003-client-side-security/data-model.md](../../specs/003-client-side-security/data-model.md)
- [specs/003-client-side-security/plan.md](../../specs/003-client-side-security/plan.md)
- [specs/003-client-side-security/quickstart.md](../../specs/003-client-side-security/quickstart.md)
- [specs/003-client-side-security/research.md](../../specs/003-client-side-security/research.md)
- [specs/003-client-side-security/spec.md](../../specs/003-client-side-security/spec.md)
- [specs/003-client-side-security/tasks.md](../../specs/003-client-side-security/tasks.md)
- [specs/003-client-side-security/validation-t005.md](../../specs/003-client-side-security/validation-t005.md)
- [specs/003-client-side-security/validation-t006.md](../../specs/003-client-side-security/validation-t006.md)
- [tests/collectors/storage-credentials.test.ts](../../tests/collectors/storage-credentials.test.ts)
- [tests/contracts/client-side.test.ts](../../tests/contracts/client-side.test.ts)
- [tests/knowledge/client-side.test.ts](../../tests/knowledge/client-side.test.ts)
- [tests/knowledge/v1-2-artifacts.test.ts](../../tests/knowledge/v1-2-artifacts.test.ts)
- [tests/security/client-side-scan.test.tsx](../../tests/security/client-side-scan.test.tsx)
- [tests/security/csp-inline.test.ts](../../tests/security/csp-inline.test.ts)

### Modificados

- [PRIVACY.md](../../PRIVACY.md)
- [README.md](../../README.md)
- [RELEASE_NOTES.md](../../RELEASE_NOTES.md)
- [demo/README.md](../../demo/README.md)
- [demo/clean.html](../../demo/clean.html)
- [demo/integrity.html](../../demo/integrity.html)
- [docs/validation/chrome-web-store-review.md](../../docs/validation/chrome-web-store-review.md)
- [entrypoints/background.ts](../../entrypoints/background.ts)
- [package.json](../../package.json)
- [src/collectors/meta-csp.ts](../../src/collectors/meta-csp.ts)
- [src/collectors/sanitize.ts](../../src/collectors/sanitize.ts)
- [src/collectors/storage.ts](../../src/collectors/storage.ts)
- [src/contracts/results.ts](../../src/contracts/results.ts)
- [src/contracts/scan.ts](../../src/contracts/scan.ts)
- [src/i18n/dictionaries.ts](../../src/i18n/dictionaries.ts)
- [src/i18n/owasp-pt.json](../../src/i18n/owasp-pt.json)
- [src/knowledge/load.ts](../../src/knowledge/load.ts)
- [src/knowledge/retrieve.ts](../../src/knowledge/retrieve.ts)
- [src/security/csp.ts](../../src/security/csp.ts)
- [src/security/recommendations.ts](../../src/security/recommendations.ts)
- [src/security/scanner.ts](../../src/security/scanner.ts)
- [src/security/storage.ts](../../src/security/storage.ts)
- [src/sidepanel/results.tsx](../../src/sidepanel/results.tsx)
- [tests/browser/extension.test.ts](../../tests/browser/extension.test.ts)
- [tests/browser/package.test.ts](../../tests/browser/package.test.ts)
- [tests/browser/scanner.test.ts](../../tests/browser/scanner.test.ts)
- [tests/browser/security-races.test.ts](../../tests/browser/security-races.test.ts)
- [tests/collectors/injection.test.ts](../../tests/collectors/injection.test.ts)
- [tests/collectors/meta-csp.test.ts](../../tests/collectors/meta-csp.test.ts)
- [tests/collectors/session-storage.test.ts](../../tests/collectors/session-storage.test.ts)
- [tests/contracts/messages.test.ts](../../tests/contracts/messages.test.ts)
- [tests/contracts/results.test.ts](../../tests/contracts/results.test.ts)
- [tests/contracts/review.test.ts](../../tests/contracts/review.test.ts)
- [tests/fixtures/scan.ts](../../tests/fixtures/scan.ts)
- [tests/identity/background.test.ts](../../tests/identity/background.test.ts)
- [tests/integration/scanner.test.tsx](../../tests/integration/scanner.test.tsx)
- [tests/security/scanner.test.ts](../../tests/security/scanner.test.ts)
- [tests/security/storage.test.ts](../../tests/security/storage.test.ts)
- [tests/sidepanel/protocol.test.ts](../../tests/sidepanel/protocol.test.ts)
- [tests/sidepanel/results.test.tsx](../../tests/sidepanel/results.test.tsx)

## Prontidão

**Pronta tecnicamente para publicação após autorização explícita**, com timeout intermitente e demais limites acima registrados. Preparação local encerrada; nenhuma ação de publicação executada. O comando de staging com caminhos explícitos será fornecido apenas para execução manual, sem builds, temporários ou pesos.
