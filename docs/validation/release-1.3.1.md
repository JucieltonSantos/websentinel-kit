# Preparação de release — WebSentinelKit v1.3.1 — User Experience Improvements

**Data:** 2026-12-28. **Versão final:** 1.3.1. Preparação local autorizada pelo responsável após **T001–T006 concluídas (6/6)** e aceite visual humano **APROVADO** (“tudo aprovado”). Publicação GitHub/Chrome Web Store não autorizada nem executada; sem staging, commit, push ou tag.

## Entrega e aceite

Overview/Resumo abre por padrão e consolida contagens reais dos quatro status e severidades, gráfico CSS e lista compacta. Details/Detalhes apresenta dez cards recolhidos por padrão, expansão individual/coletiva dos visíveis, filtros de severidade/status e navegação direta do achado para seu único card. EN/PT preservam filtros/expansão; novo scan válido reinicia apresentação. Layout compacto, binóculos, tema escuro, abas acessíveis durante rolagem, teclado/foco e contraste preservados.

[Especificação](../../specs/006-analysis-user-experience/spec.md) · [Tarefas](../../specs/006-analysis-user-experience/tasks.md) · [Validação e aceite do Ciclo 2](../../specs/006-analysis-user-experience/validation-t006.md). O aceite é global, sem inventar execução manual individual ou comparação com a imagem ausente. As capturas/evidências do Ciclo 2 permanecem históricas, produzidas com versão 1.3.0; os gates abaixo foram executados novamente sobre 1.3.1.

## Validação final

| Gate | Resultado |
|---|---|
| Vitest | **498/498**, 43 arquivos, zero falhas/skips, 2,87 s |
| Playwright/Chrome | **13/13**, zero falhas/skips, primeira execução desta preparação, **36,8 s**, trace habilitado |
| Total único | **511 testes**: 483 históricos + 28 novos (24 Vitest + quatro Playwright) |
| Typecheck | Aprovado, exit 0 |
| Build local MV3 | Aprovado, exit 0, manifesto **1.3.1** |
| Integridade semântica | `node scripts/evaluate-knowledge-v1.3.mjs --check` aprovado; métricas e oito rankings históricos reproduzidos |
| Artefatos históricos | 367/376 arquivos do snapshot anterior à preparação idênticos; nove alterações autorizadas, descritas abaixo |
| Pacote | CRC, SHA-256, inventário e correspondência byte a byte com build aprovados |
| git diff --check | Aprovado; novos textos e links locais também conferidos |

Ambiente: Node 24.22.3, pnpm 11.1.2 já disponível via Corepack, Chrome 159.0.8154.112. Sem instalação/download de dependências, navegador ou modelo. Comandos: `COREPACK_ENABLE_NETWORK=0 corepack pnpm test`, `typecheck`, `build` e `test:browser --trace on --output /tmp/wsk-release-131-chrome-first`; avaliador acima e `git diff --check`.

Logs: `/tmp/wsk-release-131-{vitest,typecheck,build,semantic,browser-first}.log`. Traces/capturas desta execução em `/tmp/wsk-release-131-chrome-first/`; auditoria temporária em `/tmp/wsk-release-131-audit.json`. São evidências de teste, não conteúdo do pacote nem novos arquivos para commit. Nenhum timeout ampliado, retry introduzido, cenário removido ou assertiva de segurança relaxada.

## Arquitetura, segurança e preservação

- **Dez regras:** SEC-002/005/006/009/010/011/012/013/014/015; **194 chunks OWASP**, **dez queries**, **quatro permissões** (sidePanel, activeTab, scripting, webNavigation), **zero hosts/opcionais**. Nenhuma dependência ou persistência nova.
- Código runtime inteiro — inclusive a UI já aprovada — permanece byte a byte igual ao início desta preparação. Motor, contratos, sanitização, coletores, retrieval, traduções OWASP, corpus, embeddings, queries, rótulos, rankings e scores não foram alterados. package.json muda exclusivamente **1.3.0 → 1.3.1**; lockfile e wxt.config.ts intactos.
- **PRIVACY.md intacto**; nenhuma necessidade de alterar política ou coleta foi identificada. Texto de divulgação e matriz Data Usage da documentação da loja preservados literalmente; somente apresentação da versão e roteiro de revisão atualizados.
- Consentimento de uso único, validação do documento, descarte por mudança de contexto/reload/redirect e comportamento de snapshot anterior preservados. Os testes Chrome de isolamento, retornos tardios, canários e fallback passaram; não representam prova universal de todas as corridas ou suspensão natural do worker.
- Instrumentação somente nos testes, no Chrome: **zero coletores/recuperações antes do consentimento**; após autorização, **cinco chamadas de coletores/dez recuperações iniciais** na fixture positiva. Abas, filtros, expansão/recolhimento e EN/PT produziram **zero coleta, zero recuperação e zero fetch adicionais**, com mensagens/resultados inalterados. Cenário com respostas semânticas pendentes também passou, sem chamadas adicionais durante/depois das interações. Contagem de recuperação usa breakpoint de entrada da função real no bundle, não apenas fetch/cache.
- EN/PT × 320/420px × zoom 100%/200%: **oito medições**, sem overflow horizontal ou scrollers internos. Contraste textual amostrado mínimo **5,30:1**; teclado, atributos, foco e abas sticky verificados. Evidências ficam nos anexos execution-counts, pending-retrieval-counts e layout-and-contrast dos traces dos quatro testes novos.

### Histórico congelado e exceção de versão

O ledger original `knowledge/v1.3/freeze.json`, os registros de aprovação e `evaluation.json` permanecem intocados. Continuam 38/39 arquivos literalmente preservados no ledger, cuja exceção histórica é package.json. A nova autorização de versão está registrada neste relatório e na solicitação do responsável, sem reescrever a aprovação histórica 1.2.0 → 1.3.0.

O verificador offline e seu teste foram ajustados somente para exigir versão corrente **1.3.1**; a normalização desse campo de volta a 1.2.0 ainda precisa produzir exatamente o SHA-256 congelado, garantindo todos os demais bytes. Não é mudança no motor de recuperação. O teste de pacote agora exige manifesto 1.3.1. Mantidas as verificações de índices/bytes, rankings/scores, proveniência e traduções. A avaliação semântica segue reproduzível byte a byte.

Métricas históricas SEC-011/012: Hit@3 = 1 por regra; Precision@3 2/3 e 1/3, média 0,5. Dois hits CSP não relevantes da SEC-012 continuam registrados. Recuperação não comprova gramática SRI, correspondência de digest, exploração ou proteção efetiva. A interface não promove NOT_APPLICABLE/NOT_EVALUATED a PASSED nem cria score de segurança.

### Preparação atual versus incremento completo

Nesta preparação, nove arquivos anteriores mudaram: README.md, RELEASE_NOTES.md, docs/validation/chrome-web-store-review.md, package.json, scripts/evaluate-knowledge-v1.3.mjs, tests/browser/package.test.ts, tests/knowledge/v1-3-artifacts.test.ts e os aditivos em specs/006-analysis-user-experience/spec.md/tasks.md. Criados este relatório e o ZIP/checksum; o restante da implementação aprovada foi preservado.

Os cinco ZIPs e cinco checksums anteriores (1.0.0, 1.0.1, 1.1.0, 1.2.0 e 1.3.0) foram conferidos pelo snapshot e pelos SHA-256 declarados: **dez arquivos intactos**. Relatórios históricos, incidentes de timeout, revisão semântica e evidências do Ciclo 2 não foram substituídos.

## Pacote final

- ZIP: `.output/websentinel-kit-1.3.1-chrome.zip`.
- Checksum: `.output/websentinel-kit-1.3.1-chrome.zip.sha256`.
- Tamanho: **1,057,109 bytes**, 1.008 MiB; **2,595,255 bytes** descompactados.
- SHA-256: `3a6adb0583887a9946ec6401574c4e599a830fcfb4789c4e520e8c0a24128cec`.
- **20 entradas**, CRC íntegro, nomes únicos/caminhos relativos seguros; cada entrada idêntica ao build validado. `sha256sum -c` aprovado.
- Manifesto MV3 **1.3.1**, igual ao package.json; mesmas quatro permissões e nenhuma permissão de host/opcional.
- ZIP exclusivo do build Chrome validado, entradas ordenadas, timestamp fixo 2026-12-28, compressão DEFLATE. Gerado somente após os gates; nenhuma versão anterior sobrescrita.
- Apenas código/estilos, quatro índices, corpus pai, ícones, manifesto/HTML e licenças/atribuições. Sem demo, testes, logs, screenshots, fontes de desenvolvimento, mapas, certificados/chaves, pesos ONNX/WASM ou runtime de inferência. O teste AST existente passou contra eval/Function executáveis e imports HTTP; exemplos OWASP permanecem strings inertes.

Inventário:

- `LICENSE`
- `THIRD_PARTY_NOTICES.md`
- `assets/corpus-gNMoqHXE.json`
- `assets/index-Bz4ngftI.json`
- `assets/index-C-VQ9KSl.json`
- `assets/index-CqTPmhjc.json`
- `assets/index-DEmV-nKO.json`
- `assets/sidepanel-CJ1a2epv.css`
- `background.js`
- `chunks/sidepanel-OoCu9ALw.js`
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

## Limitações e bloqueios

Não há bloqueio técnico para o pacote local com as limitações aceitas. O histórico de timeouts em release-1.2.0.md, specs/005-security-policy-validation/validation-t006.md e no Ciclo 2 permanece disponível; as falhas iniciais/ajustes de implementação não são apagados. **Causa da intermitência histórica continua indeterminada.** Nesta preparação, a primeira execução Chrome passou 13/13 e o teste de canários terminou em **5,2 s**, sem timeout ou reexecução. Esse sucesso não prova eliminação do problema histórico.

As capturas automatizadas mostram o documento real sidepanel.html em Chrome controlado por Playwright, sem a moldura lateral nativa; o responsável concedeu aceite global. Referência original ausente, contraste amostral e limites semânticos continuam declarados. Não se afirma auditoria universal nem novos testes manuais não relatados.

Política hospedada, respostas atuais do Developer Dashboard, publicação GitHub e submissão/aprovação na Chrome Web Store continuam etapas externas dependentes de autorização. Esta preparação não as executou nem constitui aprovação jurídica/da loja.

## Arquivos e comando para commit manual — não executado

Inventário completo do incremento no workspace em relação ao Git, incluindo os Ciclos 1/2 preservados: **14 arquivos modificados e 37 criados**. A lista explícita abaixo contém todos os 51 arquivos para revisão; não atribui novas implementações à preparação de release. Código novo: quatro módulos de apresentação; testes/fixtures/helpers novos: sete arquivos. Documentação nova: este relatório e 25 arquivos da feature (nove Markdown, 12 PNGs sintéticos e quatro JSONs). README EN/PT, notas e revisão da loja atualizados; PRIVACY.md inalterado.

`.output` é ignorado: ZIP/checksum não entram em git add. Também não entram traces, logs, chaves, dependências, dados pessoais ou arquivos dos diretórios privados. O comando serve para execução manual após revisão; não foi executado.

```bash
git add -- \
  README.md \
  RELEASE_NOTES.md \
  docs/validation/chrome-web-store-review.md \
  docs/validation/release-1.3.1.md \
  entrypoints/sidepanel/main.tsx \
  entrypoints/sidepanel/style.css \
  package.json \
  scripts/evaluate-knowledge-v1.3.mjs \
  specs/006-analysis-user-experience/checklists/requirements.md \
  specs/006-analysis-user-experience/contracts/presentation.md \
  specs/006-analysis-user-experience/data-model.md \
  specs/006-analysis-user-experience/evidence/details-collapsed-en-320.png \
  specs/006-analysis-user-experience/evidence/details-collapsed-en-420.png \
  specs/006-analysis-user-experience/evidence/details-collapsed-pt-320.png \
  specs/006-analysis-user-experience/evidence/details-collapsed-pt-420.png \
  specs/006-analysis-user-experience/evidence/details-expanded-en-320.png \
  specs/006-analysis-user-experience/evidence/details-expanded-en-420.png \
  specs/006-analysis-user-experience/evidence/details-expanded-pt-320.png \
  specs/006-analysis-user-experience/evidence/details-expanded-pt-420.png \
  specs/006-analysis-user-experience/evidence/execution-counts.json \
  specs/006-analysis-user-experience/evidence/integrity.json \
  specs/006-analysis-user-experience/evidence/layout-and-contrast.json \
  specs/006-analysis-user-experience/evidence/overview-en-320.png \
  specs/006-analysis-user-experience/evidence/overview-en-420.png \
  specs/006-analysis-user-experience/evidence/overview-pt-320.png \
  specs/006-analysis-user-experience/evidence/overview-pt-420.png \
  specs/006-analysis-user-experience/evidence/pending-retrieval-counts.json \
  specs/006-analysis-user-experience/plan.md \
  specs/006-analysis-user-experience/quickstart.md \
  specs/006-analysis-user-experience/research.md \
  specs/006-analysis-user-experience/spec.md \
  specs/006-analysis-user-experience/tasks.md \
  specs/006-analysis-user-experience/validation-t006.md \
  src/i18n/dictionaries.ts \
  src/sidepanel/overview.tsx \
  src/sidepanel/presentation-state.ts \
  src/sidepanel/presentation.ts \
  src/sidepanel/results.tsx \
  src/sidepanel/rule-details.tsx \
  tests/browser/analysis-experience.test.ts \
  tests/browser/extension.test.ts \
  tests/browser/helpers/results.ts \
  tests/browser/package.test.ts \
  tests/browser/security-races.test.ts \
  tests/fixtures/presentation.ts \
  tests/knowledge/v1-3-artifacts.test.ts \
  tests/sidepanel/overview.test.tsx \
  tests/sidepanel/presentation-state.test.ts \
  tests/sidepanel/presentation.test.ts \
  tests/sidepanel/results.test.tsx \
  tests/sidepanel/rule-details.test.tsx
```
