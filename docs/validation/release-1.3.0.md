# Preparação de release — WebSentinelKit v1.3.0 — Security Policy Validation

**Data:** 2026-12-23. Preparação local autorizada pelo responsável; **T001–T006 concluídas (6/6)**. **humanReview: APPROVED**, decisão **APPROVED WITH DOCUMENTED LIMITATIONS**. Sem staging, commit, push, tag, publicação GitHub/Chrome Web Store ou atualização da política hospedada.

## Tarefas e aprovação humana

| Tarefa | Resultado |
|---|---|
| T001 — Contratos e coleta sanitizada | Concluída |
| T002 — Frame Ancestors com TDD | Concluída |
| T003 — Invalid SRI com TDD | Concluída |
| T004 — Integração, recomendações e i18n | Concluída |
| T005 — Recuperação e revisão humana | Concluída; aprovação com limitações |
| T006 — Validação funcional, segurança e privacidade | Concluída; limites residuais aceitos/documentados |

[Tarefas](../../specs/005-security-policy-validation/tasks.md) · [Revisão integral](../../knowledge/v1.3/REVIEW.md). O responsável aprovou explicitamente em 2026-12-23 seis classificações de relevância, recomendações determinísticas EN-US/PT-BR, Hit@3 100% por query e Precision@3 média 50%; aceitou Precision@3 SEC-012 de 1/3 e os dois hits CSP não relevantes. Fundamentação normativa do parser permanece separada da recuperação. Cinco testes manuais de internacionalização/conteúdo original confirmados pelo responsável; não foi fornecido detalhamento individual e nenhum foi inventado.

Capturas de 2026-12-22 mostram painel nativo, dez achados/SEC-011/012 FAILED na fixture positiva e ambas PASSED no controle negativo; os cards exibem recomendações/confianças aprovadas. A série inicial com oito achados foi seguida, após a orientação de recarga, por novas capturas com dez. CONNECTION_LOST exibiu resultado anterior com aviso, não uma análise ativa. Essas observações não provam todos os caminhos de desconexão/suspensão natural nem substituem os testes instrumentados. O encerramento foi explicitamente solicitado pelo responsável, preservando tais limites.

Manifest e evaluation atuais registram APPROVED e a justificativa está em humanReviewRecord/REVIEW.md. relevance.json continua PENDING como registro imutável pré-ranking; não é o status atual da revisão. Nenhuma query, classificação, score, ranking, chunk ou embedding foi alterado nesta preparação.

## Validação final

| Gate | Resultado |
|---|---|
| Vitest — pnpm test | **474/474**, 39 arquivos, zero falhas/skips, 2,92 s |
| Playwright — pnpm test:browser --trace on | **9/9**, zero falhas/skips, primeira execução, 22,2 s |
| Chrome instalado | **159.0.8154.112**; oito cenários Chrome e uma inspeção de build |
| pnpm typecheck | Aprovado, exit 0 |
| pnpm build | Aprovado, exit 0; MV3 **1.3.0** |
| node scripts/evaluate-knowledge-v1.3.mjs --check | Aprovado, exit 0; métricas/relevância e oito rankings reproduzidos |
| Integridade | Corpus, quatro índices, vetores/queries/rótulos/rankings e 21 traduções herdadas preservados |
| Pacote | CRC, SHA-256, inventário e comparação byte a byte aprovados |
| git diff --check | Aprovado; whitespace de arquivos novos também conferido |

**Total: 483 testes únicos (474 + 9)**. Não houve reexecução Chrome nesta preparação. Node 24.14.0/pnpm 11.1.2; nenhum navegador/modelo/dependência baixado. Logs `/tmp/wsk-release-130-{vitest,typecheck,build,evaluation,browser-first}.log`; trace de canários e log copiados para `/tmp/wsk-release-130-chrome-first/`. Traces e logs temporários não integram o ZIP nem o commit proposto.

## Dez regras e limites

| ID | Título canônico |
|---|---|
| SEC-002 | Unsafe CSP evaluation declaration |
| SEC-005 | Potential JWT in localStorage |
| SEC-006 | Potential JWT in sessionStorage |
| SEC-009 | HTTP resource reference in an HTTPS page |
| SEC-010 | External script without declared SRI |
| SEC-011 | CSP Ineffective Frame Ancestors |
| SEC-012 | Invalid Subresource Integrity |
| SEC-013 | Potential unsafe inline CSP declaration |
| SEC-014 | Potential sensitive credentials in Web Storage |
| SEC-015 | Insecure form submission destination |

**SEC-011:** MEDIUM/HIGH/LOW (severidade/evidência/risco). Diretiva frame-ancestors em meta CSP, mecanismo que não a suporta; parsing/normalização/duplicadas e múltiplas metas observados. Recomenda o header Content-Security-Policy; não inspeciona headers nem afirma ausência de defesa contra clickjacking.

**SEC-012:** LOW/HIGH/LOW. Integrity não vazio em script externo HTTP(S) sem candidato SHA suportado estruturalmente utilizável. Reutiliza SEC-010/coleta, admite candidatos SHA-256/384/512, decoding tolerante e listas mistas conforme o perfil aprovado. Um token inválido não invalida lista com candidato utilizável. Ausência/vazio fica em SEC-010; casos fora do perfil/indisponíveis não viram ausência. Não baixa scripts, calcula hashes dos recursos ou comprova correspondência digest/conteúdo, CORS, execução ou bloqueio.

As oito regras antigas, quatro estados e critérios determinísticos foram preservados. Positivo comprovado pode produzir FAILED sob cobertura parcial; PASSED exige cobertura suficiente. Não se afirma snapshot atômico, eficácia total CSP ou vulnerabilidade explorável. Os testes existentes cobrem regressão oito regras, consentimento, contexto documental, navegação/retornos tardios e privacidade por canários.

## Semântica e preservação histórica

- **194 chunks OWASP** (193 base + um TLS), **dez queries canônicas**. Zero geração de embeddings nesta preparação; dois vetores novos foram gerados somente em T005, com modelo MiniLM/revisão/q8/pipeline fixados. Nenhum peso/runtime integra o pacote.
- SEC-011: Hit@3 1, Precision@3 2/3; SEC-012: Hit@3 1, Precision@3 1/3; média 50%. Rótulos congelados antes do primeiro ranking, inclusive os três hits não relevantes. Os dois hits CSP da SEC-012 não são norma de SRI.
- Recuperação sustenta remediação, não gramática completa/decoding/comprimentos/correspondência. As referências normativas do parser constam no research original, separadas de OWASP. Não houve ampliação de corpus ou otimização.
- **Ledger freeze.json inalterado:** 38/39 arquivos byte a byte idênticos. package.json muda exclusivamente 1.2.0 → 1.3.0, autorizado pelo responsável; avaliador/teste revertem somente esse campo em memória e exigem o SHA-256 congelado. Nenhum hash histórico foi substituído. authorizedHistoricalChanges documenta a exceção; evaluation informa 38 preservados literalmente.
- Snapshot adicional: 51 arquivos imutáveis preservados; as únicas exceções são package.json e os três registros v1.3 de aprovação (manifest/evaluation/REVIEW). São preservados todos os arquivos knowledge fora desses três, oito rankings/ordem/scores, rótulos/vetores novos e antigos, lockfile/configuração, NO-GO HTTP e relatórios de releases anteriores. Os 21 registros de tradução herdados permanecem idênticos; cinco adaptações novas da etapa T005 mantidas.
- **Quatro ZIPs anteriores e quatro checksums** (1.0.0, 1.0.1, 1.1.0 e 1.2.0) conferidos contra snapshot antes da preparação: oito arquivos intactos.

## Privacidade e permissões

Somente **sidePanel, activeTab, scripting, webNavigation**; zero host_permissions/optional_host_permissions/optional_permissions. package.json altera só versão; pnpm-lock.yaml e wxt.config.ts idênticos. Nenhuma nova dependência, backend, banco, LLM, permissão ou arquitetura.

Sanitização na origem antes de transporte, consentimento explícito de uso único e identidade/documentIds preservados. Nenhum dado de página entra nas queries; recuperação apenas por ID estático e assets locais. Canários sintéticos passaram no worker/retorno injetado/mensagens/UI/armazenamento/retrieval observáveis; worker sem fetch e painel somente com assets da extensão no cenário. Chrome storage indisponível sem permissão storage; não foi adicionada permissão para testes. São evidências de fronteiras verificadas, não auditoria universal de memória, browser logs ou todos os canais.

README bilíngue, release notes, PRIVACY e roteiro de revisão da loja atualizados para o escopo real. Política hospedada e Dashboard não foram atualizados; este documento não constitui parecer legal ou aprovação da loja.

## Pacote verificado

- ZIP: `.output/websentinel-kit-1.3.0-chrome.zip`.
- Tamanho: **1,053,656 bytes** (1.005 MiB).
- SHA-256: `e7781e5b0e42e8aaedd77f783c97279ca82916d290306c430da5e2d34832998f`.
- Checksum: `.output/websentinel-kit-1.3.0-chrome.zip.sha256`.
- **20 entradas**, **2,580,912 bytes** descompactados; CRC íntegro, nomes únicos/caminhos relativos seguros, cada entrada idêntica ao build validado.
- Manifesto interno 1.3.0, igual ao package.json. ZIP gerado apenas do build Chrome MV3 já validado, com nomes ordenados/data fixa 2026-12-23 e compressão DEFLATE.
- Inventário permitido de runtime, quatro índices/corpus, ícones e licenças; sem código/demo/testes/scripts/node_modules de desenvolvimento, mapas, certificados/chaves, ONNX/WASM/pesos ou runtime de inferência. Inspeção AST do JavaScript aprovada contra eval/Function executáveis; exemplos OWASP permanecem strings inertes.
- Inspeção adicional de 15 canários sintéticos, padrões de chave privada/certificado e identificadores selecionados de inferência aprovada. Isso não demonstra ausência universal de todo tipo de dado sensível. Metadados estáticos de modelo/licença são mantidos para proveniência.

Inventário do ZIP:

- `LICENSE`
- `THIRD_PARTY_NOTICES.md`
- `assets/corpus-gNMoqHXE.json`
- `assets/index-Bz4ngftI.json`
- `assets/index-C-VQ9KSl.json`
- `assets/index-CqTPmhjc.json`
- `assets/index-DEmV-nKO.json`
- `assets/sidepanel-BxpQ2lhe.css`
- `background.js`
- `chunks/sidepanel-DWJUDiNq.js`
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

## Intermitência e pendências externas

A v1.2.0 e a implementação funcional v1.3 registram timeouts originais de 20 s do teste de canários, com reexecuções/trace separados. Esses incidentes permanecem em release-1.2.0.md e validation-t006.md. **A causa anterior continua indeterminada**. Nesta preparação, a primeira suíte Chrome com trace passou 9/9 e o canário em 5,2 s. Nenhum timeout foi ampliado, retry adicionado, asserção relaxada ou código funcional alterado para produzir GREEN. Um sucesso não prova eliminação da intermitência.

Não há bloqueio técnico remanescente para este pacote local com as limitações aprovadas. Publicação GitHub, hospedagem da política, revisão das respostas atuais do Developer Dashboard e submissão/aprovação da Chrome Web Store permanecem etapas externas dependentes de autorização. Suspensão natural universal do worker, todas as corridas e enforcement nativo de SRI não foram demonstrados; não são apresentados como testes manuais concluídos.

## Arquivos para revisão e commit manual

Inventário do incremento completo atualmente no workspace, incluindo T001–T004/T005 anteriores preservadas. Não atribui todas as alterações à preparação de release. `.output` é ignorado e os ZIPs/checksums não entram no comando proposto.

### Criados (28)

- `demo/policy-validation-clean.html`
- `demo/ten-rules.html`
- `docs/validation/release-1.3.0.md`
- `knowledge/v1.3/REVIEW.md`
- `knowledge/v1.3/evaluation.json`
- `knowledge/v1.3/freeze.json`
- `knowledge/v1.3/index.json`
- `knowledge/v1.3/manifest.json`
- `knowledge/v1.3/relevance.json`
- `scripts/embed-knowledge-v1.3.mjs`
- `scripts/evaluate-knowledge-v1.3.mjs`
- `specs/004-http-security-headers/research.md`
- `specs/005-security-policy-validation/checklists/requirements.md`
- `specs/005-security-policy-validation/contracts/interfaces.md`
- `specs/005-security-policy-validation/data-model.md`
- `specs/005-security-policy-validation/plan.md`
- `specs/005-security-policy-validation/quickstart.md`
- `specs/005-security-policy-validation/research.md`
- `specs/005-security-policy-validation/spec.md`
- `specs/005-security-policy-validation/tasks.md`
- `specs/005-security-policy-validation/validation-t005.md`
- `specs/005-security-policy-validation/validation-t006.md`
- `tests/contracts/policy-validation.test.ts`
- `tests/knowledge/policy-validation.test.ts`
- `tests/knowledge/v1-3-artifacts.test.ts`
- `tests/security/csp-frame-ancestors.test.ts`
- `tests/security/invalid-sri.test.ts`
- `tests/security/policy-validation-scan.test.tsx`

### Modificados (37)

- `PRIVACY.md`
- `README.md`
- `RELEASE_NOTES.md`
- `demo/README.md`
- `docs/validation/chrome-web-store-review.md`
- `entrypoints/background.ts`
- `package.json`
- `src/collectors/meta-csp.ts`
- `src/collectors/resources.ts`
- `src/collectors/sanitize.ts`
- `src/contracts/results.ts`
- `src/contracts/scan.ts`
- `src/i18n/dictionaries.ts`
- `src/i18n/owasp-pt.json`
- `src/knowledge/load.ts`
- `src/knowledge/retrieve.ts`
- `src/security/csp.ts`
- `src/security/recommendations.ts`
- `src/security/resources.ts`
- `src/security/scanner.ts`
- `src/sidepanel/results.tsx`
- `tests/browser/extension.test.ts`
- `tests/browser/package.test.ts`
- `tests/browser/scanner.test.ts`
- `tests/browser/security-races.test.ts`
- `tests/collectors/resources.test.ts`
- `tests/contracts/messages.test.ts`
- `tests/contracts/results.test.ts`
- `tests/contracts/review.test.ts`
- `tests/fixtures/scan.ts`
- `tests/identity/background.test.ts`
- `tests/knowledge/v1-2-artifacts.test.ts`
- `tests/security/client-side-scan.test.tsx`
- `tests/security/resources.test.ts`
- `tests/security/scanner.test.ts`
- `tests/sidepanel/protocol.test.ts`
- `tests/sidepanel/results.test.tsx`

## Comando proposto — não executado

Lista explícita dos arquivos a revisar/integrar ao commit. Sem diretórios abrangentes, glob ou git add -A; não inclui logs, imagens pessoais, pesos, certificados ou arquivos .output.

```bash
git add -- \
  PRIVACY.md \
  README.md \
  RELEASE_NOTES.md \
  demo/README.md \
  demo/policy-validation-clean.html \
  demo/ten-rules.html \
  docs/validation/chrome-web-store-review.md \
  docs/validation/release-1.3.0.md \
  entrypoints/background.ts \
  knowledge/v1.3/REVIEW.md \
  knowledge/v1.3/evaluation.json \
  knowledge/v1.3/freeze.json \
  knowledge/v1.3/index.json \
  knowledge/v1.3/manifest.json \
  knowledge/v1.3/relevance.json \
  package.json \
  scripts/embed-knowledge-v1.3.mjs \
  scripts/evaluate-knowledge-v1.3.mjs \
  specs/004-http-security-headers/research.md \
  specs/005-security-policy-validation/checklists/requirements.md \
  specs/005-security-policy-validation/contracts/interfaces.md \
  specs/005-security-policy-validation/data-model.md \
  specs/005-security-policy-validation/plan.md \
  specs/005-security-policy-validation/quickstart.md \
  specs/005-security-policy-validation/research.md \
  specs/005-security-policy-validation/spec.md \
  specs/005-security-policy-validation/tasks.md \
  specs/005-security-policy-validation/validation-t005.md \
  specs/005-security-policy-validation/validation-t006.md \
  src/collectors/meta-csp.ts \
  src/collectors/resources.ts \
  src/collectors/sanitize.ts \
  src/contracts/results.ts \
  src/contracts/scan.ts \
  src/i18n/dictionaries.ts \
  src/i18n/owasp-pt.json \
  src/knowledge/load.ts \
  src/knowledge/retrieve.ts \
  src/security/csp.ts \
  src/security/recommendations.ts \
  src/security/resources.ts \
  src/security/scanner.ts \
  src/sidepanel/results.tsx \
  tests/browser/extension.test.ts \
  tests/browser/package.test.ts \
  tests/browser/scanner.test.ts \
  tests/browser/security-races.test.ts \
  tests/collectors/resources.test.ts \
  tests/contracts/messages.test.ts \
  tests/contracts/policy-validation.test.ts \
  tests/contracts/results.test.ts \
  tests/contracts/review.test.ts \
  tests/fixtures/scan.ts \
  tests/identity/background.test.ts \
  tests/knowledge/policy-validation.test.ts \
  tests/knowledge/v1-2-artifacts.test.ts \
  tests/knowledge/v1-3-artifacts.test.ts \
  tests/security/client-side-scan.test.tsx \
  tests/security/csp-frame-ancestors.test.ts \
  tests/security/invalid-sri.test.ts \
  tests/security/policy-validation-scan.test.tsx \
  tests/security/resources.test.ts \
  tests/security/scanner.test.ts \
  tests/sidepanel/protocol.test.ts \
  tests/sidepanel/results.test.tsx
```

Checklist Spec Kit: 10/10 marcado, zero pendências; arquivo de checklist preservado como revisão de planejamento. `.specify/extensions.yml` inexistente: nenhum hook configurado. Apenas consultas/diff Git foram executados; nenhuma operação Git de escrita ou publicação.
