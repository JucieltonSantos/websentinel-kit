# Preparação local de release — WebSentinelKit v1.1.0

**Data:** 2026-12-11. Preparação autorizada pelo responsável; T001–T006 concluídas (6/6); revisão humana **APPROVED**, com ressalvas separadas em [REVIEW.md](../../knowledge/v1.1/REVIEW.md). Nenhum commit, push, tag, publicação ou submissão à Chrome Web Store foi realizado.

## Validações finais

| Gate | Resultado executado |
|---|---|
| `pnpm test` | 255/255 testes, 27 arquivos, exit 0 |
| `pnpm test:browser` | 7/7 testes Chrome/Playwright, sem skips, exit 0 |
| `pnpm typecheck` | exit 0 |
| `pnpm build` | exit 0 |
| `git diff --check` | exit 0 |
| `node scripts/evaluate-knowledge-v1.1.mjs --check` | exit 0 |

Total: **262 testes aprovados**. Logs da sessão: `/tmp/wsk-v110-{vitest,browser,typecheck,build,evaluation}.log`. Chrome rodou fora do sandbox com autorização de execução; todos os recursos de teste são sintéticos e locais/interceptados. O cenário integrado validou também `demo/six-rules.html`: seis avaliações FAILED, seis findings e 18 hits semânticos offline. O consentimento EN/PT já descrevia ações/overrides e CSP sem leitura de valores; foi revisado e preservado. Política e documentação pública foram atualizadas em EN-US/PT-BR para esse escopo.

## Artefato compilado e inspeção

- Caminho: `.output/websentinel-kit-1.1.0-chrome.zip`
- Tamanho: **1,024,647 bytes**.
- SHA-256: `1fd49dc2ba1fd503965ca87d0899f245da668ea9db66f99f09d568a4c21ed373`.
- Checksum: `.output/websentinel-kit-1.1.0-chrome.zip.sha256`.
- 18 arquivos; 2,497,686 bytes descompactados; CRC íntegro; todos os arquivos comparados byte a byte com `.output/chrome-mv3`.
- Manifesto MV3 versão **1.1.0**, derivada de `package.json`; permissões: `sidePanel`, `activeTab`, `scripting`, `webNavigation`; sem `host_permissions` ou `optional_host_permissions`.
- Nenhum peso ONNX, WASM, runtime de embeddings, arquivo de desenvolvimento, mapa, certificado ou chave privada. Busca por formatos de credenciais e canários de teste não encontrou dados sensíveis. A menção a Transformers.js no bundle é somente o nome da biblioteca no metadado de proveniência aprovado; não há implementação/runtime dessa biblioteca.
- Índices locais, corpus de contexto, ícones, código compilado, atribuição e licenças conferidos. Os ZIPs históricos 1.0.0 e 1.0.1 não foram substituídos.

## Preservação e limitações

Corpus, modelo, embeddings, queries, rankings e scores históricos, além do índice/corpus incremental, foram comparados por SHA-256 com o início desta preparação e estão intactos. A comparação estrutural dos metadados do overlay confirmou alterações somente em `humanReview` e no hash dependente da relevância. Nenhum rótulo, critério ou métrica oficial mudou: Hit@3 **100%**, Precision@3 média **50%** nas duas consultas incrementais. A aprovação qualitativa não foi usada para relabelar os dois hits complementares.

A amostra de duas queries não comprova generalização. Coleta passiva e declarativa não comprova execução de eval, submissão, transmissão HTTP, bloqueio pelo navegador ou CSP efetiva combinada; não inclui headers, cookies, frames ou alterações posteriores. Ensaios instrumentados não substituem todos os gestos nativos nem auditoria universal. A página pública hospedada e o Dashboard não foram alterados: política/listing devem acompanhar a publicação posteriormente autorizada. Sem bloqueio técnico para o pacote local; sem alegação de aprovação da loja.

## Arquivos criados e modificados do incremento

Lista do working tree final, incluindo trabalho anterior preservado; não representa atribuição de autoria apenas a esta preparação. O diretório `.output` é ignorado pelo Git; os artefatos compilados e o checksum estão listados acima.

### Criados / não rastreados

- [demo/six-rules.html](../../demo/six-rules.html)
- [docs/validation/release-1.1.0.md](../../docs/validation/release-1.1.0.md)
- [knowledge/v1.1/REVIEW.md](../../knowledge/v1.1/REVIEW.md)
- [knowledge/v1.1/corpus.json](../../knowledge/v1.1/corpus.json)
- [knowledge/v1.1/evaluation.json](../../knowledge/v1.1/evaluation.json)
- [knowledge/v1.1/index.json](../../knowledge/v1.1/index.json)
- [knowledge/v1.1/manifest.json](../../knowledge/v1.1/manifest.json)
- [knowledge/v1.1/relevance.json](../../knowledge/v1.1/relevance.json)
- [scripts/embed-knowledge-v1.1.mjs](../../scripts/embed-knowledge-v1.1.mjs)
- [scripts/evaluate-knowledge-v1.1.mjs](../../scripts/evaluate-knowledge-v1.1.mjs)
- [specs/002-incremental-security-rules/checklists/requirements.md](../../specs/002-incremental-security-rules/checklists/requirements.md)
- [specs/002-incremental-security-rules/contracts/interfaces.md](../../specs/002-incremental-security-rules/contracts/interfaces.md)
- [specs/002-incremental-security-rules/data-model.md](../../specs/002-incremental-security-rules/data-model.md)
- [specs/002-incremental-security-rules/plan.md](../../specs/002-incremental-security-rules/plan.md)
- [specs/002-incremental-security-rules/quickstart.md](../../specs/002-incremental-security-rules/quickstart.md)
- [specs/002-incremental-security-rules/research.md](../../specs/002-incremental-security-rules/research.md)
- [specs/002-incremental-security-rules/spec.md](../../specs/002-incremental-security-rules/spec.md)
- [specs/002-incremental-security-rules/tasks.md](../../specs/002-incremental-security-rules/tasks.md)
- [specs/002-incremental-security-rules/validation-t005.md](../../specs/002-incremental-security-rules/validation-t005.md)
- [src/collectors/forms.ts](../../src/collectors/forms.ts)
- [src/collectors/meta-csp.ts](../../src/collectors/meta-csp.ts)
- [src/security/csp.ts](../../src/security/csp.ts)
- [src/security/forms.ts](../../src/security/forms.ts)
- [tests/collectors/forms.test.ts](../../tests/collectors/forms.test.ts)
- [tests/collectors/meta-csp.test.ts](../../tests/collectors/meta-csp.test.ts)
- [tests/knowledge/supplemental.test.ts](../../tests/knowledge/supplemental.test.ts)
- [tests/knowledge/v1-1-artifacts.test.ts](../../tests/knowledge/v1-1-artifacts.test.ts)

### Modificados / rastreados

- [PRIVACY.md](../../PRIVACY.md)
- [README.md](../../README.md)
- [RELEASE_NOTES.md](../../RELEASE_NOTES.md)
- [demo/README.md](../../demo/README.md)
- [demo/index.html](../../demo/index.html)
- [docs/validation/chrome-web-store-review.md](../../docs/validation/chrome-web-store-review.md)
- [entrypoints/background.ts](../../entrypoints/background.ts)
- [entrypoints/sidepanel/main.tsx](../../entrypoints/sidepanel/main.tsx)
- [knowledge/ATTRIBUTION.md](../../knowledge/ATTRIBUTION.md)
- [knowledge/README.md](../../knowledge/README.md)
- [package.json](../../package.json)
- [src/collectors/sanitize.ts](../../src/collectors/sanitize.ts)
- [src/contracts/results.ts](../../src/contracts/results.ts)
- [src/contracts/scan.ts](../../src/contracts/scan.ts)
- [src/i18n/dictionaries.ts](../../src/i18n/dictionaries.ts)
- [src/i18n/owasp-pt.json](../../src/i18n/owasp-pt.json)
- [src/knowledge/load.ts](../../src/knowledge/load.ts)
- [src/knowledge/retrieve.ts](../../src/knowledge/retrieve.ts)
- [src/security/recommendations.ts](../../src/security/recommendations.ts)
- [src/security/scanner.ts](../../src/security/scanner.ts)
- [src/sidepanel/related-knowledge.tsx](../../src/sidepanel/related-knowledge.tsx)
- [src/sidepanel/results.tsx](../../src/sidepanel/results.tsx)
- [tests/browser/extension.test.ts](../../tests/browser/extension.test.ts)
- [tests/browser/package.test.ts](../../tests/browser/package.test.ts)
- [tests/browser/security-races.test.ts](../../tests/browser/security-races.test.ts)
- [tests/collectors/sanitization.test.ts](../../tests/collectors/sanitization.test.ts)
- [tests/contracts/messages.test.ts](../../tests/contracts/messages.test.ts)
- [tests/contracts/results.test.ts](../../tests/contracts/results.test.ts)
- [tests/contracts/review.test.ts](../../tests/contracts/review.test.ts)
- [tests/contracts/scan-model.test.ts](../../tests/contracts/scan-model.test.ts)
- [tests/fixtures/scan.ts](../../tests/fixtures/scan.ts)
- [tests/identity/background.test.ts](../../tests/identity/background.test.ts)
- [tests/integration/scanner.test.tsx](../../tests/integration/scanner.test.tsx)
- [tests/knowledge/load.test.ts](../../tests/knowledge/load.test.ts)
- [tests/security/scanner.test.ts](../../tests/security/scanner.test.ts)
- [tests/sidepanel/i18n.test.tsx](../../tests/sidepanel/i18n.test.tsx)
- [tests/sidepanel/related-knowledge.test.tsx](../../tests/sidepanel/related-knowledge.test.tsx)
- [tests/sidepanel/results.test.tsx](../../tests/sidepanel/results.test.tsx)
- [wxt.config.ts](../../wxt.config.ts)

## English

The locally prepared v1.1.0 release is ready for the next authorized release step. All six tasks are complete; human review is APPROVED. All 262 checks/tests passed (255 Vitest, 7 Chrome/Playwright), plus typecheck, build, frozen evaluation and diff checks. ZIP size, checksum, manifest and file inventory are recorded above. The package contains only compiled runtime assets and required notices; no weights, embedding runtime, development files or detected secrets. Four permissions and absence of host permissions are preserved. Official retrieval labels and metrics are unchanged; two-query evaluation and declarative scanning have the limits described above. No commit, push, tag, store submission, hosted policy update or publication was performed.
