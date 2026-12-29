# WebSentinelKit v1.3.1 — User Experience Improvements

Preparação local autorizada em 2026-12-28; T001–T006 concluídas e aceite visual humano aprovado. Sem staging, commit, push, tag, publicação ou submissão à Chrome Web Store.

## Português brasileiro

- Nova aba **Resumo**, padrão após análise válida, com indicadores consolidados por status e severidade, gráfico CSS nativo e lista compacta de achados reais.
- Nova aba **Detalhes**, com dez cards recolhidos por padrão, expansão individual/coletiva dos visíveis e filtros combinados de severidade/status.
- Navegação direta do achado ao detalhe, abrindo somente o card correspondente. Abas/filtros não repetem análise, coleta ou recuperação; expansão/filtros permanecem na troca EN/PT e reiniciam em novo scan válido.
- Binóculos e tema escuro mantidos; abas acessíveis durante rolagem, teclado/foco e contraste verificados em EN/PT, 320px/420px e zoom 200%, sem overflow horizontal ou áreas de rolagem aninhadas adicionais.
- **511 testes automatizados: 498 Vitest + 13 Playwright/Chrome**; 28 novos, 483 históricos preservados. [Validação, ZIP e checksum](docs/validation/release-1.3.1.md).
- Dez regras, 194 chunks OWASP, dez queries, quatro permissões e zero hosts preservados. Nenhuma dependência, persistência, alteração de motor/contratos/sanitização/consentimento ou corpus/embeddings/rankings/scores. NOT_APPLICABLE/NOT_EVALUATED não são aprovados; riscos potenciais não são vulnerabilidades confirmadas.
- Política de privacidade e declarações de coleta preservadas. Limitações semânticas e histórico de timeouts das versões anteriores permanecem documentados; não são declarados corrigidos por esta atualização de interface.

## English

- New **Overview** tab, selected after a valid completed analysis, with consolidated status/severity indicators, native CSS chart and compact list derived from real findings.
- New **Details** tab with ten cards collapsed by default, individual/visible-card bulk expansion and collapse, and combined severity/status filters.
- Direct finding-to-detail navigation opens only the corresponding card. Tabs/filters do not repeat analysis, collection or retrieval; EN/PT changes preserve filters/expansion, while a new valid scan resets them.
- Original binocular logo and dark theme retained; sticky tabs, keyboard/focus and contrast verified at 320px/420px in EN/PT and 200% zoom without horizontal overflow or additional nested scrolling.
- **511 automated tests: 498 Vitest + 13 Playwright/Chrome**; 28 new tests preserve the previous 483. [Validation, ZIP and checksum](docs/validation/release-1.3.1.md).
- Ten rules, 194 OWASP chunks, ten queries, four permissions and zero host permissions remain unchanged. No new dependency or persistence; no changes to the scanner, security contracts, sanitization, consent, corpus, embeddings, rankings or scores. Inapplicable/unevaluated checks are not passed checks, and potential risks are not confirmed vulnerabilities.
- Privacy policy and collection disclosures remain unchanged. Prior semantic limitations and timeout history remain documented. Prepared locally; publication and store submission have not been authorized or performed.

---

# WebSentinelKit v1.3.0 — Security Policy Validation

Preparada localmente em 2026-12-23. **APPROVED WITH DOCUMENTED LIMITATIONS** pelo responsável; seis tarefas concluídas. Sem staging, commit, push, tag, publicação ou submissão à Chrome Web Store.

## Português brasileiro

- Adiciona **SEC-011 — CSP Ineffective Frame Ancestors** (MEDIUM/HIGH/LOW) e **SEC-012 — Invalid Subresource Integrity** (LOW/HIGH/LOW): dez avaliações, preservando as oito regras anteriores.
- SEC-011 identifica frame-ancestors em meta CSP, canal que não suporta a diretiva. Recomenda o header HTTP, sem ler headers nem afirmar ausência de proteção contra clickjacking.
- SEC-012 identifica integrity não vazio sem candidato SHA-256/384/512 estruturalmente utilizável. Considera múltiplos tokens e representações toleradas; ausência/vazio permanece na SEC-010. Não baixa scripts, calcula seus hashes ou comprova correspondência, execução ou bloqueio.
- Sanitização na origem, consentimento explícito, identidade documental, quatro estados e quatro permissões sem hosts preservados. Nenhuma dependência nova, backend, LLM ou runtime de inferência.
- 194 chunks e dez queries. Dois vetores de queries produzidos somente na etapa T005, nenhum nesta preparação; histórico preservado. Hit@3 100% por query nova, Precision@3 média 50%; SEC-012 tem 1/3, com dois hits CSP mantidos não relevantes. Norma do parser separada dos hits OWASP. Cinco testes manuais EN/PT/original confirmados pelo responsável.
- 474 Vitest + 9 Playwright = **483 testes**; resultados finais, ZIP/checksum e limitações em [release-1.3.0.md](docs/validation/release-1.3.0.md). A intermitência histórica de timeout permanece registrada; não foi declarada corrigida.

## English

- Adds **SEC-011 — CSP Ineffective Frame Ancestors** (MEDIUM/HIGH/LOW) and **SEC-012 — Invalid Subresource Integrity** (LOW/HIGH/LOW), preserving all eight prior rules and producing ten evaluations.
- SEC-011 detects a directive delivered through unsupported CSP meta; it recommends the HTTP header without inspecting headers or proving missing clickjacking protection.
- SEC-012 detects nonempty integrity without a structurally usable supported SHA candidate. Mixed tokens and supported tolerant representations are handled; missing/empty integrity remains SEC-010. No script downloads, resource hashing or claims of digest correspondence, execution or blocking.
- Source sanitization, explicit consent, document identity, four states and four permissions without host permissions are unchanged. No new dependency, backend, LLM or inference runtime.
- Reuses 194 chunks and preserves historical query vectors/rankings. Ten static queries total; no embeddings generated during release preparation. New-query Hit@3 100%, mean Precision@3 50%; SEC-012 precision 1/3 with two nonrelevant CSP hits retained. Parser norms are distinct from semantic retrieval. Five manual internationalization/original-content checks confirmed by the project owner.
- **483 tests:** 474 Vitest and 9 Playwright. See the validation report for final checks, ZIP/checksum and residual timeout limitations. Prepared locally, not published or submitted.

---

# WebSentinelKit v1.2.0 — Client-Side Security

Prepared locally / Preparada localmente em **2026-12-14**. Human review: **APPROVED**. T001–T006 concluídas. Publicação depende de autorização; nenhuma submissão, tag, commit ou push executado.

## English

- Adds **SEC-013 — Potential unsafe inline CSP declaration** and **SEC-014 — Potential sensitive credentials in Web Storage**, preserving the previous six rules and producing exactly eight evaluations on complete scans. EN-US/PT-BR deterministic recommendations are approved.
- SEC-013 separates script elements/event attributes, directive precedence, duplicates and multiple meta policies; contextual nonce/hash/strict-dynamic neutralization is evaluated. It does not establish whole-document inline authorization or exploitable XSS; HTTP headers and style-only CSP are outside scope.
- SEC-014 uses explicit key/value heuristics: password candidates 8–4096 characters, API/client secrets 20–256 with controlled format. Empty/placeholder/public identifiers are excluded; JWT deduplication is per entry. No entropy-only decisions, nested expansion or external credential validation.
- Sanitization occurs in the origin context before internal transport. Raw credentials, sensitive keys, token parts, raw CSP, nonces, hashes and credential-derived hashes are not transported or retained. Local processing, explicit one-use consent, document isolation and four permissions without host permissions are preserved.
- Reuses 194 OWASP chunks and all historical vectors/scores; eight canonical queries total. New queries: Hit@3 100%, mean Precision@3 83.33%, humanReview APPROVED. Frozen labels remain unchanged. SEC-014's three hits share one OWASP section; chunk boundaries and the third SEC-013 nonrelevant hit remain limitations. No new embeddings were generated for release preparation.
- No new dependencies, model weights or inference runtime. See [release validation](docs/validation/release-1.2.0.md), [privacy](PRIVACY.md), [demo](demo/README.md) and [semantic review](knowledge/v1.2/REVIEW.md).

## Português brasileiro

- Acrescenta **SEC-013 — Potential unsafe inline CSP declaration** e **SEC-014 — Potential sensitive credentials in Web Storage**, preservando as seis regras anteriores e exatamente oito avaliações em scans completos. Recomendações determinísticas EN-US/PT-BR aprovadas.
- SEC-013 separa elementos script/atributos de eventos, precedência, duplicatas e múltiplas políticas meta; avalia neutralização contextual por nonce/hash/strict-dynamic. Não afirma autorização inline por toda a política ou XSS explorável; headers HTTP e CSP exclusiva de estilos ficam fora do escopo.
- SEC-014 usa heurísticas explícitas de chave/valor: possíveis senhas de 8–4096 caracteres, API/client secrets de 20–256 com formato controlado. Exclui vazios, placeholders e identificadores públicos; deduplica JWT por entrada. Sem decisões por entropia isolada, expansão aninhada ou validação externa.
- Sanitização na origem antes do transporte interno. Credenciais brutas, nomes sensíveis de chaves, partes de tokens, CSP bruta, nonces, hashes e hashes derivados de credenciais não são transportados nem retidos. Processamento local, consentimento explícito de uso único, isolamento documental e quatro permissões sem hosts preservados.
- Reutiliza 194 chunks OWASP e todos os vetores/scores históricos; oito queries canônicas no total. Novas queries: Hit@3 100%, Precision@3 média 83,33%, humanReview APPROVED. Rótulos congelados preservados. Os três hits SEC-014 compartilham uma seção OWASP; fronteiras dos chunks e terceiro hit SEC-013 não relevante continuam limitações. Nenhum embedding gerado nesta preparação.
- Sem novas dependências, pesos ou runtime de inferência. Consulte os relatórios vinculados acima.

---

# WebSentinelKit v1.1.0 — prepared release / release preparada

Prepared locally on 2026-12-11. Human reference review approved; no commit, push, tag, publication or Chrome Web Store submission performed.

## English

- Adds SEC-002 for applicable `unsafe-eval` in CSP meta and SEC-015 for declared HTTP form/submitter destinations on HTTPS pages. Six deterministic evaluations preserve the previous four rules. Findings indicate potential risks, not execution, submission or data leakage.
- Explicit one-use consent covers form declarations and CSP meta. No form field values are read and no forms are submitted. Only scheme/category and normalized CSP summaries leave collectors; no raw policies, nonces or complete destinations are transported.
- SEC-015's main static reference is OWASP Transport Layer Security. CSP remains complementary guidance. EN-US/PT-BR recommendations, limitations and translations have human approval.
- Incremental local retrieval reuses 193 historical chunks and adds one TLS chunk/two fixed queries. Official incremental Hit@3 is 100%; mean Precision@3 is 50%. The two-query sample does not establish generalization; complementary relevance does not change frozen labels, scores or metrics. See [human review](knowledge/v1.1/REVIEW.md).
- Permissions remain `sidePanel`, `activeTab`, `scripting`, `webNavigation`, without host permissions. No backend, runtime LLM, embedding runtime, model weights or new dependencies. Historical v1 artifacts are preserved.
- The synthetic [six-rule demo](demo/README.md) and bilingual [privacy policy](PRIVACY.md) describe the new declarative scope. Header CSP, combined policy effectiveness, actual submissions, redirects and later mutations are not observed.

## Português brasileiro

- Acrescenta SEC-002 para `unsafe-eval` aplicável em CSP meta e SEC-015 para destinos HTTP declarados por formulários/controles de envio em páginas HTTPS. São seis avaliações determinísticas, preservando as quatro regras anteriores. Findings indicam risco potencial, não execução, envio ou vazamento.
- O consentimento explícito de uso único abrange declarações de formulários e CSP meta. Não há leitura de valores de campos nem submissão de formulários. Somente esquema/categoria e resumos CSP normalizados saem dos coletores; políticas brutas, nonces e destinos completos não são transportados.
- A referência estática principal da SEC-015 é OWASP Transport Layer Security; CSP permanece orientação complementar. Recomendações, limitações e traduções EN-US/PT-BR têm aprovação humana.
- A recuperação local incremental reutiliza 193 chunks históricos e acrescenta um chunk TLS/duas queries fixas. Hit@3 incremental oficial de 100%; Precision@3 média de 50%. A amostra de duas consultas não comprova generalização; relevância complementar não altera rótulos, scores ou métricas congelados. Ver [revisão humana](knowledge/v1.1/REVIEW.md).
- Permissões preservadas: `sidePanel`, `activeTab`, `scripting`, `webNavigation`, sem permissões de host. Sem backend, LLM/runtime de embeddings, pesos ou dependências novas. Artefatos históricos da v1 preservados.
- A [demonstração de seis regras](demo/README.md) e a [política de privacidade](PRIVACY.md) bilíngues descrevem o escopo declarativo. CSP em headers, eficácia da política combinada, submissões reais, redirecionamentos e alterações posteriores não são observados.

---

# WebSentinelKit v1.0.1 — privacy update / atualização de privacidade

## English

Version 1.0.1 adds an explicit, one-use consent step before page collection. Clicking the toolbar action now opens the Side Panel and captures only minimal in-memory tab/window/document/origin metadata to bind the request. The scan starts only after the user reviews the disclosure and selects **Authorize and start scan**. The original document is revalidated; navigation, context changes, connection or permission loss, and worker restart invalidate the request. No consent is persisted and reconnection does not resume a scan.

The bilingual disclosure and privacy policy distinguish local access, processing, internal sanitized evidence messages, persistence and external transmission. The scanner rules, severities, confidence levels, semantic retrieval, and four manifest permissions remain unchanged. The approved Chrome ZIP and SHA-256 were generated separately under `.output/`; this note does not represent Chrome Web Store approval or publication.

## Português brasileiro

A versão 1.0.1 acrescenta consentimento explícito e de uso único antes da coleta da página. Clicar na ação da barra agora abre o Side Panel e captura somente metadados mínimos de aba/janela/documento/origem, em memória, para vincular o pedido. A análise começa apenas após o usuário revisar a divulgação e selecionar **Autorizar e iniciar análise**. O documento original é revalidado; navegação, mudança de contexto, perda de conexão ou permissão e reinício do worker invalidam o pedido. O consentimento não é persistido e uma reconexão não retoma a análise.

A divulgação bilíngue e a política de privacidade distinguem acesso e processamento local, mensagens internas de evidências sanitizadas, persistência e transmissão externa. As regras do scanner, severidades, níveis de confiança, recuperação semântica e quatro permissões do manifesto permanecem inalterados. O ZIP aprovado e seu SHA-256 foram gerados separadamente em `.output/`; estas notas não representam aprovação ou publicação na Chrome Web Store.

---

# WebSentinelKit v1.0.0 — prepared release / release preparada

Prepared on 2026-12-07. Final human acceptance of V14 and V1 received on 2026-12-07 with documented limitations; no tag, hosted release or store publication has been created.

## English

### Features and architecture

Chrome Manifest V3 extension with an explicit toolbar action, a native Side Panel, bounded collectors in the authorized main document, a service worker that checks tab/document identity, and a deterministic rule engine. Four evaluations cover JWT-like structures in localStorage (SEC-005) and sessionStorage (SEC-006), HTTP resource references in HTTPS documents (SEC-009), and external scripts without declared SRI (SEC-010). Findings describe potential risks, evidence coverage, severity and separate evidence/interpretation confidence.

### Security and privacy

Data is minimized and sanitized in collectors before delivery. Scan results remain in memory. Navigation and context changes invalidate pending work; reconnection does not authorize automatic resumption. The manifest requests only sidePanel, activeTab, scripting and webNavigation, with no mandatory host access. The release build removes Zod's dynamic-evaluation capability probe and keeps its interpreter path for MV3 CSP; installed dependencies are not modified.

### Semantic retrieval and languages

Offline deterministic recommendations are accompanied by local Top-3 cosine retrieval over precomputed embeddings from four versioned OWASP sources. There is no LLM generation, model download or page data in retrieval queries. SEC-006 includes separately labeled, deduplicated parent context without its own similarity score. Historical canonical Hit@3 is 100% and mean Precision@3 is 0.5833. Eight supplementary queries achieved 75% mean Hit@3 and 0.50 mean Precision@3; two SEC-010 misses remain recorded.

The panel defaults to en-US and offers pt-BR through EN/PT controls, including local translations of nine distinct retrieved excerpts and two parent contexts. Original English text, IDs, scores, references and licenses are preserved. Translations are WebSentinelKit adaptations, not official OWASP translations; incompatible or missing translations fall back to the original. Switching language does not rerun analysis or retrieval. Preference lasts only for the current panel session.

### Known limitations

This is a passive portfolio PoC, not proof of exploitation or absence of vulnerabilities. The snapshot is not atomic or continuous. JWT structure is not signature/purpose validation; resource references are not proof of loading; an integrity attribute is not proof of SRI enforcement. Headers, cookies, iframes, CSS dependencies, dynamic requests, correlations and generative AI are outside V1.

V12 was accepted with residual limits: independent authorization revocation during pending collection was not demonstrated natively; worker interruption during pending collection was not demonstrated in Chrome; privacy evidence covers observed surfaces and runs; duplicate delivery was tested by fault injection, not spontaneous browser behavior. These remain limitations, not PASS results. A caught injection error alone does not prove authorization revocation.

### Installation

Use Node.js 24 and pnpm 11 in the ranges in package.json. From the repository root:

```bash
pnpm install --frozen-lockfile
pnpm test
pnpm typecheck
pnpm build
pnpm test:browser
```

In Chrome, enable developer mode at chrome://extensions and load `.output/chrome-mv3` unpacked. Use the local fixture and certificate instructions in [demo/README.md](demo/README.md), then click the extension icon. Browser checks use installed Chrome and temporary profiles. No package-manager or model installation is triggered by a scan.

Code is MIT; OWASP text and derived translations are CC-BY-SA-4.0. Runtime notices, attribution and model provenance accompany the compiled package. This preparation is not legal certification or Chrome Web Store approval.

## Português brasileiro

### Funcionalidades e arquitetura

Extensão Chrome Manifest V3 com ação explícita no ícone, Side Panel nativo, coletores limitados ao documento principal autorizado, service worker que confere identidade de aba/documento e motor determinístico. Quatro avaliações cobrem estruturas semelhantes a JWT em localStorage (SEC-005) e sessionStorage (SEC-006), referências HTTP em documentos HTTPS (SEC-009) e scripts externos sem SRI declarado (SEC-010). Os findings descrevem riscos potenciais, cobertura, severidade e confianças separadas da evidência e da interpretação.

### Segurança e privacidade

Os coletores minimizam e sanitizam os dados antes da entrega. Resultados permanecem em memória. Navegação e mudanças de contexto invalidam trabalho pendente; reconexão não autoriza retomada automática. O manifesto solicita somente sidePanel, activeTab, scripting e webNavigation, sem acesso obrigatório a hosts. O build elimina a sondagem de avaliação dinâmica do Zod e usa seu interpretador para compatibilidade com CSP do MV3; dependências instaladas não são modificadas.

### Recuperação semântica e idiomas

Recomendações determinísticas offline são acompanhadas de recuperação local dos três resultados de maior similaridade de cosseno, usando embeddings pré-computados de quatro fontes OWASP versionadas. Não há geração por LLM, download de modelo ou dados da página nas consultas. SEC-006 inclui contexto pai deduplicado e identificado separadamente, sem score próprio. Hit@3 canônico histórico: 100%; Precision@3 média: 0,5833. As oito consultas complementares tiveram Hit@3 médio de 75% e Precision@3 média de 0,50; dois misses de SEC-010 permanecem registrados.

O painel inicia em en-US e oferece pt-BR por EN/PT, incluindo traduções locais de nove trechos distintos e dois contextos pais. Original, IDs, scores, referências e licenças são preservados. Traduções são adaptações próprias do WebSentinelKit, não traduções oficiais da OWASP; ausência ou incompatibilidade usa o original. A troca não reexecuta análise ou recuperação. A preferência dura apenas a sessão do painel.

### Limitações conhecidas

É uma PoC passiva de portfólio, não comprovação de exploração ou de ausência de vulnerabilidades. A observação não é atômica nem contínua. Estrutura JWT não valida assinatura/finalidade; referência não comprova carregamento; atributo integrity não comprova aplicação de SRI. Headers, cookies, iframes, dependências CSS, requisições dinâmicas, correlações e IA generativa estão fora da V1.

V12 foi aceita com limites residuais: revogação independente de autorização durante coleta pendente não demonstrada no fluxo nativo; interrupção do worker durante coleta pendente não demonstrada no Chrome; privacidade restrita às superfícies e execuções observadas; duplicação validada por injeção de falha, não por ocorrência espontânea. Esses resultados continuam limitações, não PASS. Uma falha de injeção capturada isoladamente não comprova revogação.

### Instalação

Use Node.js 24 e pnpm 11 nas faixas declaradas em package.json. Os comandos são os mesmos da seção Installation acima. Em chrome://extensions, habilite o modo de desenvolvedor e carregue `.output/chrome-mv3` sem compactação. Siga [demo/README.md](demo/README.md) para a fixture local e o certificado temporário e clique no ícone da extensão. Os testes de navegador usam Chrome instalado e perfis temporários. A análise não instala pacotes ou modelos.

Código MIT; textos OWASP e traduções derivadas CC-BY-SA-4.0. O pacote compilado inclui avisos, atribuições e proveniência do modelo. Esta preparação não é certificação jurídica nem aprovação pela Chrome Web Store.

Versão preparada em 2026-12-07. V14 e V1 aprovadas pelo responsável em 2026-12-07, com limitações documentadas; nenhuma tag, release hospedada ou publicação em loja foi criada.
