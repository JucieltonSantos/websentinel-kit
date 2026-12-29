# WebSentinelKit v1.3.1 — User Experience Improvements

**Versão preparada localmente em 2026-12-28:** novas abas Resumo/Detalhes, indicadores consolidados, cards recolhidos, filtros e navegação direta; **511 testes automatizados**. T001–T006 concluídas e aceite visual humano aprovado. Dez regras, 194 chunks OWASP, dez queries e quatro permissões sem hosts preservados. [Validação da release](docs/validation/release-1.3.1.md). Sem publicação ou submissão à loja.

**Prepared locally on 2026-12-28:** new Overview/Details tabs, consolidated indicators, collapsed cards, filters and direct navigation; **511 automated tests**. T001–T006 completed with human visual approval. Ten rules, 194 OWASP chunks, ten queries and four permissions without host permissions are preserved. Publication and store submission remain pending authorization.

A revisão semântica da v1.3.0 permanece **APPROVED WITH DOCUMENTED LIMITATIONS**: Hit@3 de 100% por query incremental, Precision@3 média de 50% e precisão individual SEC-012 de 1/3 com dois hits CSP não relevantes. A v1.3.1 não reavalia nem altera esses resultados. / The v1.3.0 semantic review remains **APPROVED WITH DOCUMENTED LIMITATIONS**: 100% Hit@3 per incremental query, 50% mean Precision@3 and SEC-012 precision of 1/3 with two nonrelevant CSP hits. Version 1.3.1 does not change these results. [Revisão / Review](knowledge/v1.3/REVIEW.md) · [Histórico / History](docs/validation/release-1.3.0.md).

![WebSentinelKit geometric binocular symbol](public/icons/websentinelkit-128.png)

[Português](#português) · [English](#english) · [release notes / notas das versões 1.3.1, 1.3.0, 1.2.0, 1.1.0, 1.0.1 e 1.0.0](RELEASE_NOTES.md)

## Português

WebSentinelKit é uma extensão Chrome de código aberto para análise passiva e local de riscos potenciais em aplicações web. O ícone abre o Side Panel; antes da coleta, o painel divulga os dados e pede autorização explícita. Findings não comprovam exploração nem vulnerabilidades confirmadas.

### Funcionalidades

- **Resumo por padrão:** total de verificações e achados, quatro status separados (PASSED, FAILED, NOT_APPLICABLE e NOT_EVALUATED), distribuição por severidade em gráfico CSS e lista compacta de achados. Inaplicáveis/não avaliadas não são aprovadas; não há score artificial de segurança.
- **Detalhes:** dez cards recolhidos por padrão, expansão individual ou de todos os visíveis, filtros combinados por severidade/status e clique no achado para abrir exclusivamente seu detalhe.
- Layout compacto com binóculos e tema escuro preservados, abas acessíveis durante rolagem, teclado/foco e validação em 320px/420px, EN/PT e zoom de 200%, sem overflow horizontal ou rolagem interna adicional. Trocar abas/filtros/idioma não repete análise, coleta ou recuperação; filtros/expansão sobrevivem à troca de idioma.
- **511 testes automatizados:** 498 Vitest e 13 Playwright/Chrome, preservando os 483 anteriores. [Evidências e pacote](docs/validation/release-1.3.1.md).

- Dez regras determinísticas: **SEC-005** estrutura semelhante a JWT em `localStorage`; **SEC-006** em `sessionStorage`; **SEC-009** referência HTTP em documento HTTPS; **SEC-010** script externo sem atributo SRI preenchido; **SEC-002** declaração `'unsafe-eval'` aplicável em CSP meta; **SEC-015** destino HTTP declarado em formulário ou `formaction` aplicável em página HTTPS; **SEC-013** declaração CSP meta `unsafe-inline` potencialmente permissiva para scripts; **SEC-014** possíveis credenciais sensíveis em Web Storage por heurísticas explícitas de chave e valor. **SEC-011 — CSP Ineffective Frame Ancestors:** diretiva frame-ancestors em meta, canal que não a suporta; **SEC-012 — Invalid Subresource Integrity:** integrity não vazio sem candidato SHA suportado estruturalmente utilizável.
- Cobertura, evidência sanitizada, severidade, confiança da evidência e confiança da interpretação, com estados explícitos inclusive para ausência de dados.
- Recomendações determinísticas offline e recuperação semântica local de trechos OWASP, separadas entre si. Não há geração por LLM.
- Interface en-US por padrão e pt-BR alternativo; tradução local identificada, com acesso ao texto original. A preferência dura apenas a sessão do painel e a troca não inicia análise ou recuperação.


**Regras novas:** SEC-011 observa a declaração frame-ancestors em meta e recomenda o header HTTP Content-Security-Policy; não inspeciona headers nem comprova ausência de proteção contra clickjacking. SEC-012 aceita candidatos estruturais SHA-256/384/512, listas mistas e representações toleradas; ausência/vazio pertence à SEC-010. Não baixa recursos, calcula hashes de scripts ou comprova correspondência digest/conteúdo, execução ou bloqueio. MEDIUM/HIGH/LOW para SEC-011 e LOW/HIGH/LOW para SEC-012 (severidade/evidência/risco). Os quatro estados PASSED, FAILED, NOT_APPLICABLE e NOT_EVALUATED preservam cobertura e incerteza.

### Arquitetura e privacidade

Antes do consentimento, o service worker lê somente metadados mínimos de aba, janela, documento e origem para vincular o pedido à página original. O scanner não lê storage nem DOM antes do botão de autorização. Após consentimento explícito, o service worker executa coletores limitados no documento original e valida as respostas. A coleta reduz dados na origem: valores e chaves de storage, partes de tokens e URLs completas de recursos/formulários, valores de campos e políticas CSP brutas não são enviados como evidências. Fatos sanitizados são comunicados internamente entre os componentes da extensão; os dados analisados não são transmitidos a serviços externos. Não há backend, banco de dados externo ou armazenamento de resultados.

**Divulgação para a Chrome Web Store:** após autorização explícita, a extensão inspeciona valores de `localStorage` e `sessionStorage` em busca de estruturas compatíveis com JWT e possíveis senhas, API secrets e client secrets por heurísticas explícitas de chave/valor; também inspeciona declarações de scripts, recursos, destinos de formulários e políticas CSP meta da página ativa. Não lê valores de campos nem submete formulários; retém somente esquema/categoria do destino e resumo CSP meta de unsafe-eval/unsafe-inline sem política bruta, nonce ou hash. A sanitização ocorre na origem, antes de qualquer transporte interno; credenciais brutas e nomes sensíveis de chaves não são transportados nem retidos, e não há validação externa de credenciais. Também lê metadados mínimos da aba, janela, documento e origem para vincular e validar o pedido. O processamento ocorre localmente; evidências sanitizadas circulam apenas entre componentes da extensão e os dados analisados não são transmitidos externamente. Consulte a [Política de Privacidade](PRIVACY.md) — [página pública](https://jucieltonsantos.github.io/websentinel-kit/privacy/), cuja atualização para esta versão depende de publicação autorizada — para detalhes.

A recuperação preserva os 193 chunks de quatro fontes OWASP e quatro consultas históricas; um overlay incremental acrescenta um chunk TLS e duas consultas canônicas fixas. Usa similaridade de cosseno e **Top-K = 3**. Não há inferência de embeddings durante a análise nem entrada de dados da página na consulta. Em SEC-006, o *Parent-Child Retrieval* acrescenta o texto integral dos pais dos hits, identificado como contexto adicional, sem score próprio e sem atribuir à OWASP uma afirmação específica sobre JWT em sessionStorage.

Na avaliação histórica das quatro consultas, Hit@3 foi **100%** e Precision@3 média **0,5833**. Oito consultas alternativas tiveram Hit@3 médio **75%** e Precision@3 média **0,50**; são avaliação complementar, não gate. Relevância herdada por seção, conjunto pequeno e divergências de fundamentação limitam a generalização; consulte [VALIDATION.md](knowledge/VALIDATION.md) e [REVIEW.md](knowledge/REVIEW.md). Rankings, embeddings e métricas históricas não são alterados pela tradução.

As duas consultas incrementais da v1.1 têm Hit@3 **100%** e Precision@3 média **50%**, em uma amostra de somente duas queries; os rótulos oficiais permanecem congelados. A revisão humana aprovou recomendações, limitações e traduções, com relevância complementar separada das métricas em [REVIEW.md](knowledge/v1.1/REVIEW.md). SEC-015 referencia TLS como orientação principal; CSP fornece defesa complementar e não comprova transmissão HTTP.


A v1.2.0 reutiliza os **194 chunks** e acrescenta somente duas queries canônicas (oito no total). Para SEC-013/014: **Hit@3 100%**, **Precision@3 média 83,33%**, revisão humana **APPROVED** em 2026-12-14. Os três hits SEC-014 pertencem à mesma seção OWASP Local Storage; fronteiras dos chunks e o terceiro hit SEC-013 não relevante limitam a sustentação. Queries, rótulos e embeddings/rankings/scores históricos permanecem congelados. Ver [revisão v1.2](knowledge/v1.2/REVIEW.md) e [validação da release](docs/validation/release-1.2.0.md).

SEC-013 distingue elementos script e atributos de eventos, precedência, duplicatas e múltiplas políticas; nonce, hash e strict-dynamic podem neutralizar unsafe-inline no contexto. Não determina a autorização pela política completa nem XSS explorável; CSP exclusiva de estilos fica fora do escopo. SEC-014 considera nomes explícitos de chaves e possíveis senhas de 8–4096 caracteres ou API/client secrets de 20–256 caracteres com formato controlado. Esses limites são heurísticos, não prova de validade. Exclui vazios, placeholders e identificadores públicos reconhecidos; deduplica JWT por entrada, preservando SEC-005/006 e outras credenciais. Não usa entropia isolada, não descarta só por baixa entropia, não expande estruturas aninhadas nem valida credenciais externamente.

### Stack e engenharia

TypeScript, React, WXT, Zod, Vitest e Playwright, com Manifest V3. O projeto segue SDD: [especificação](specs/001-web-security-poc/spec.md), [plano](specs/001-web-security-poc/plan.md) e [tarefas](specs/001-web-security-poc/tasks.md) precedem a implementação. TDD e testes positivos, negativos e de borda sustentam os controles e regras.

### Instalação, demonstração e testes

Requisitos: Node.js 24 e pnpm 11.1.2 ou compatível dentro da faixa declarada em `package.json`, Python 3, OpenSSL e Chrome instalado.

```bash
pnpm install --frozen-lockfile
pnpm test
pnpm typecheck
pnpm build
pnpm test:browser
```

Em `chrome://extensions`, habilite o modo de desenvolvedor e carregue sem compactação o diretório `.output/chrome-mv3`. Ao clicar no ícone, revise a divulgação no Side Panel e selecione **Autorizar e iniciar análise** para iniciar a coleta. Siga [demo/README.md](demo/README.md) para iniciar a fixture local HTTP/HTTPS, gerar certificado temporário e verificar as dez regras e os dois idiomas. Os testes de navegador usam Chrome instalado e perfis temporários; os testes instrumentados não substituem o gesto nativo.

### Permissões

- `sidePanel`: apresentar a interface lateral.
- `activeTab`: conceder acesso temporário à aba após o gesto no ícone; isso não substitui consentimento.
- `scripting`: executar os coletores no documento autorizado somente após consentimento.
- `webNavigation`: confirmar identidade e detectar mudanças no documento.

Não há permissões obrigatórias de hosts, cookies ou `webRequest`.

### Limitações, licenças e roadmap

São analisados apenas documento principal, áreas de storage acessíveis e referências observadas; iframes, cookies, headers, dependências CSS e requisições dinâmicas não são cobertos. JWT é detecção estrutural, não validação de assinatura ou finalidade. Referência HTTP não comprova carregamento; atributo SRI não comprova verificação do hash. Ausência de findings não comprova segurança. V12 foi aceita para a PoC com os riscos residuais registrados em [tasks.md](specs/001-web-security-poc/tasks.md); V13 e V14 foram aprovadas pela revisão humana; V1.0.0 foi publicada no GitHub. A v1.2.0 acrescenta SEC-013/014 e preserva o fluxo de consentimento. CSP é avaliada somente em meta, sem combinar headers; destinos declarados não comprovam envio. O ZIP é preparado localmente, sem publicação ou aprovação presumida pela Chrome Web Store.

Código: [MIT](LICENSE). Textos e traduções derivadas da OWASP: **CC-BY-SA-4.0**, com atribuições, revisão, licença e histórico de adaptações em [ATTRIBUTION.md](knowledge/ATTRIBUTION.md). A procedência e a licença Apache-2.0 do modelo usado para os vetores estão em [MODEL-PROVENANCE.json](knowledge/model/provenance.json) e [LICENSE.txt](knowledge/model/LICENSE.txt); pesos do modelo não são distribuídos.

V1.3.1 — User Experience Improvements: melhorias exclusivamente de apresentação, com aceite visual humano e dez regras preservadas; publicação depende de autorização. Cabeçalhos, cookies, correlações e geração por IA não fazem parte da V1.

## English

WebSentinelKit is an open-source Chrome extension for passive, local analysis of potential web application security risks. The toolbar icon opens the Side Panel; before collection, the panel discloses the data handling and requests explicit authorization. Findings do not prove exploitation or confirmed vulnerabilities.

### Features

- **Overview by default:** total checks/findings, separate PASSED, FAILED, NOT_APPLICABLE and NOT_EVALUATED counts, a native CSS severity chart and compact findings list. Inapplicable/unevaluated checks are not passed checks; no artificial security score.
- **Details:** ten cards collapsed by default, individual or visible-card bulk expansion/collapse, combined severity/status filters and direct finding navigation that opens only its corresponding detail.
- Compact layout with the original binocular logo/dark theme, sticky tabs, keyboard/focus support and validation at 320px/420px in EN/PT and 200% zoom without horizontal overflow or additional nested scrolling. Tabs/filters/language do not repeat analysis, collection or retrieval; filters/expansion survive language changes.
- **511 automated tests:** 498 Vitest and 13 Playwright/Chrome, preserving the previous 483. [Evidence and package](docs/validation/release-1.3.1.md).

- Ten deterministic rules: **SEC-005**, JWT-like structure in `localStorage`; **SEC-006**, in `sessionStorage`; **SEC-009**, an HTTP resource reference in an HTTPS document; and **SEC-010**, an external script without a nonempty SRI attribute; **SEC-002**, an applicable `'unsafe-eval'` declaration in CSP meta; **SEC-015**, a declared HTTP form or applicable `formaction` destination on an HTTPS page; **SEC-013**, a potentially permissive script `unsafe-inline` CSP meta declaration; **SEC-014**, potential sensitive credentials in Web Storage using explicit key/value heuristics. **SEC-011 — CSP Ineffective Frame Ancestors**, frame-ancestors declared in an unsupported CSP meta delivery mechanism; **SEC-012 — Invalid Subresource Integrity**, nonempty integrity without a structurally usable supported SHA candidate.
- Coverage, sanitized evidence, severity, evidence confidence and interpretation confidence, including explicit states when data is unavailable.
- Offline deterministic recommendations and local semantic retrieval of OWASP excerpts, presented separately. There is no LLM generation.
- en-US by default and optional pt-BR. Local translations are labeled and the English original remains available. Language preference lasts only for the panel session; changing it does not start a scan or retrieval.


**New rules:** SEC-011 observes frame-ancestors in CSP meta and recommends delivery through the Content-Security-Policy response header; it does not inspect headers or establish missing clickjacking protection. SEC-012 accepts structurally usable SHA-256/384/512 candidates, mixed lists and supported tolerant representations; missing/empty integrity belongs to SEC-010. It never fetches resources, hashes scripts or establishes digest/content correspondence, execution or blocking. Severity/evidence/risk are MEDIUM/HIGH/LOW for SEC-011 and LOW/HIGH/LOW for SEC-012. PASSED, FAILED, NOT_APPLICABLE and NOT_EVALUATED preserve coverage and uncertainty.

### Architecture and privacy

Before consent, the service worker reads only minimal tab, window, document and origin metadata to bind the request to the original page. The scanner does not read storage or DOM before the authorization button. After explicit consent, the worker runs bounded collectors in the original document and validates their responses. Collection minimizes data at the source: storage keys and values, token parts, complete resource/form URLs, form field values and raw CSP policies are not sent as evidence. Sanitized facts are communicated internally between extension components; analyzed data is not transmitted to external services. There is no backend, external database or result storage.

**Chrome Web Store disclosure:** after explicit authorization, the extension inspects `localStorage` and `sessionStorage` values for JWT-compatible structures and potential passwords, API secrets and client secrets using explicit key/value heuristics, and inspects the active page's script, resource, form-destination and CSP meta declarations. It does not read field values or submit forms; only destination scheme/category and CSP meta unsafe-eval/unsafe-inline summaries without raw policy, nonces or hashes are retained. Source-context sanitization precedes any internal transport; raw credentials and sensitive key names are neither transported nor retained, and credentials are not externally validated. It also reads minimal tab, window, document and origin metadata to bind and validate the request. Processing is local; sanitized evidence is communicated only between extension components, and analyzed data is not transmitted externally. See the [Privacy Policy](PRIVACY.md), and its [public page](https://jucieltonsantos.github.io/websentinel-kit/privacy/), whose update for this version still requires publication authorization, for details.

Retrieval preserves 193 chunks from four OWASP sources and four historical queries; an incremental overlay adds one TLS chunk and two fixed canonical queries. It uses cosine similarity and **Top-K = 3**. No embedding inference runs during a scan, and page data is not used as a query. For SEC-006, *Parent-Child Retrieval* adds the complete parents of retrieved hits as separately labeled context without their own score or a claimed OWASP statement specific to JWT in sessionStorage.

Historical evaluation of the four queries achieved **100% Hit@3** and **0.5833 mean Precision@3**. Eight alternative queries achieved **75% mean Hit@3** and **0.50 mean Precision@3**; these are supplementary, not a gate. Section-inherited relevance, the small set and grounding disagreements limit generalization; see [VALIDATION.md](knowledge/VALIDATION.md) and [REVIEW.md](knowledge/REVIEW.md). Translation does not change historical rankings, embeddings or metrics.

The two v1.1 incremental queries have **100% Hit@3** and **50% mean Precision@3**, based on only two queries with frozen official labels. Human review approved recommendations, limitations and translations; complementary relevance is recorded separately from metrics in [REVIEW.md](knowledge/v1.1/REVIEW.md). SEC-015 uses TLS as its main guidance; CSP is complementary defense and does not prove HTTP transmission.


Version 1.2.0 reuses all **194 chunks** and adds only two canonical queries (**eight total**). SEC-013/014 achieve **100% Hit@3**, **83.33% mean Precision@3**, with human review **APPROVED** on 2026-12-14. All three SEC-014 hits belong to the same OWASP Local Storage section; chunk boundaries and the nonrelevant third SEC-013 hit limit grounding. Queries, labels and historical embeddings/rankings/scores remain frozen. See [v1.2 review](knowledge/v1.2/REVIEW.md) and [release validation](docs/validation/release-1.2.0.md).

SEC-013 distinguishes script elements and event attributes, precedence, duplicates and multiple policies; nonce, hash and strict-dynamic may neutralize contextual unsafe-inline. It does not establish whole-policy authorization or exploitable XSS; style-only CSP is outside scope. SEC-014 uses explicit key names and candidate passwords of 8–4096 characters or API/client secrets of 20–256 characters with a controlled format. These are heuristic limits, not validity criteria. Empty values, placeholders and recognized public identifiers are excluded; JWTs are deduplicated per entry while preserving SEC-005/006 and other credentials. Entropy alone is not evidence, low entropy alone is not an exclusion, nested structures are not expanded and credentials are not externally validated.

### Stack and engineering

TypeScript, React, WXT, Zod, Vitest and Playwright on Manifest V3. The project follows specification-driven development: [specification](specs/001-web-security-poc/spec.md), [plan](specs/001-web-security-poc/plan.md) and [tasks](specs/001-web-security-poc/tasks.md) precede implementation. TDD and positive, negative and boundary tests support the rules and controls.

### Installation, demo and tests

Requirements: Node.js 24, pnpm 11.1.2 or a compatible version in the range in `package.json`, Python 3, OpenSSL and installed Chrome.

```bash
pnpm install --frozen-lockfile
pnpm test
pnpm typecheck
pnpm build
pnpm test:browser
```

Enable developer mode in `chrome://extensions` and load `.output/chrome-mv3` unpacked. Clicking the toolbar icon opens the disclosure; review it and choose **Authorize and start scan** to begin collection. Follow [demo/README.md](demo/README.md) to run the local HTTP/HTTPS fixture, generate a temporary certificate and check the ten rules and both languages. Browser tests use installed Chrome and temporary profiles; instrumented tests do not replace a native user gesture.

### Permissions

- `sidePanel`: display the side interface.
- `activeTab`: grant temporary tab access after the toolbar gesture; this is not consent.
- `scripting`: execute collectors in the authorized document only after consent.
- `webNavigation`: confirm identity and detect document changes.

No mandatory host, cookie or `webRequest` permissions are requested.

### Limitations, licenses and roadmap

Only the main document, accessible storage areas and observed references are analyzed; iframes, cookies, headers, CSS dependencies and dynamic requests are outside coverage. JWT detection is structural, not signature or purpose verification. An HTTP reference does not prove loading, and an SRI attribute does not prove hash verification. No findings do not establish safety. V12 was accepted for the PoC with residual risks recorded in [tasks.md](specs/001-web-security-poc/tasks.md); V13 and V14 have human approval; v1.0.0 has been published on GitHub. Version 1.2.0 adds SEC-013/014 and preserves the consent flow. CSP inspection covers meta declarations without combining headers; declared destinations do not prove submission. The ZIP is prepared locally, without publication or presumed Chrome Web Store approval.

Code: [MIT](LICENSE). OWASP text and derived translations: **CC-BY-SA-4.0**, with attribution, revision, license and adaptation history in [ATTRIBUTION.md](knowledge/ATTRIBUTION.md). Provenance and the Apache-2.0 license for the embedding model are in [provenance.json](knowledge/model/provenance.json) and [LICENSE.txt](knowledge/model/LICENSE.txt); model weights are not distributed.

V1.3.1 — User Experience Improvements: presentation improvements with human visual approval and ten unchanged rules. Publication requires authorization. Headers, cookies, correlations and generative AI are outside V1.

### Canonical rule names / Nomes canônicos

| ID | Canonical title |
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
