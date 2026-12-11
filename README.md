# WebSentinelKit

![WebSentinelKit geometric binocular symbol](public/icons/websentinelkit-128.png)

[Português](#português) · [English](#english) · [release notes / notas das versões 1.1.0, 1.0.1 e 1.0.0](RELEASE_NOTES.md)

## Português

WebSentinelKit é uma extensão Chrome de código aberto para análise passiva e local de riscos potenciais em aplicações web. O ícone abre o Side Panel; antes da coleta, o painel divulga os dados e pede autorização explícita. Findings não comprovam exploração nem vulnerabilidades confirmadas.

### Funcionalidades

- Seis regras determinísticas: **SEC-005** estrutura semelhante a JWT em `localStorage`; **SEC-006** em `sessionStorage`; **SEC-009** referência HTTP em documento HTTPS; **SEC-010** script externo sem atributo SRI preenchido; **SEC-002** declaração `'unsafe-eval'` aplicável em CSP meta; **SEC-015** destino HTTP declarado em formulário ou `formaction` aplicável em página HTTPS.
- Cobertura, evidência sanitizada, severidade, confiança da evidência e confiança da interpretação, com estados explícitos inclusive para ausência de dados.
- Recomendações determinísticas offline e recuperação semântica local de trechos OWASP, separadas entre si. Não há geração por LLM.
- Interface en-US por padrão e pt-BR alternativo; tradução local identificada, com acesso ao texto original. A preferência dura apenas a sessão do painel e a troca não inicia análise ou recuperação.

### Arquitetura e privacidade

Antes do consentimento, o service worker lê somente metadados mínimos de aba, janela, documento e origem para vincular o pedido à página original. O scanner não lê storage nem DOM antes do botão de autorização. Após consentimento explícito, o service worker executa coletores limitados no documento original e valida as respostas. A coleta reduz dados na origem: valores e chaves de storage, partes de tokens e URLs completas de recursos/formulários, valores de campos e políticas CSP brutas não são enviados como evidências. Fatos sanitizados são comunicados internamente entre os componentes da extensão; os dados analisados não são transmitidos a serviços externos. Não há backend, banco de dados externo ou armazenamento de resultados.

**Divulgação para a Chrome Web Store:** após autorização explícita, a extensão inspeciona valores de `localStorage` e `sessionStorage` em busca de estruturas compatíveis com JWT e declarações de scripts, recursos, destinos de formulários e políticas CSP meta da página ativa. Não lê valores de campos nem submete formulários; retém somente esquema/categoria do destino e resumo CSP sem política bruta ou nonce. Também lê metadados mínimos da aba, janela, documento e origem para vincular e validar o pedido. O processamento ocorre localmente; evidências sanitizadas circulam apenas entre componentes da extensão e os dados analisados não são transmitidos externamente. Consulte a [Política de Privacidade](PRIVACY.md) — também publicada por [GitHub Pages](https://jucieltonsantos.github.io/websentinel-kit/privacy/) — para detalhes.

A recuperação preserva os 193 chunks de quatro fontes OWASP e quatro consultas históricas; um overlay incremental acrescenta um chunk TLS e duas consultas canônicas fixas. Usa similaridade de cosseno e **Top-K = 3**. Não há inferência de embeddings durante a análise nem entrada de dados da página na consulta. Em SEC-006, o *Parent-Child Retrieval* acrescenta o texto integral dos pais dos hits, identificado como contexto adicional, sem score próprio e sem atribuir à OWASP uma afirmação específica sobre JWT em sessionStorage.

Na avaliação histórica das quatro consultas, Hit@3 foi **100%** e Precision@3 média **0,5833**. Oito consultas alternativas tiveram Hit@3 médio **75%** e Precision@3 média **0,50**; são avaliação complementar, não gate. Relevância herdada por seção, conjunto pequeno e divergências de fundamentação limitam a generalização; consulte [VALIDATION.md](knowledge/VALIDATION.md) e [REVIEW.md](knowledge/REVIEW.md). Rankings, embeddings e métricas históricas não são alterados pela tradução.

As duas consultas incrementais têm Hit@3 **100%** e Precision@3 média **50%**, em uma amostra de somente duas queries; os rótulos oficiais permanecem congelados. A revisão humana aprovou recomendações, limitações e traduções, com relevância complementar separada das métricas em [REVIEW.md](knowledge/v1.1/REVIEW.md). SEC-015 referencia TLS como orientação principal; CSP fornece defesa complementar e não comprova transmissão HTTP.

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

Em `chrome://extensions`, habilite o modo de desenvolvedor e carregue sem compactação o diretório `.output/chrome-mv3`. Ao clicar no ícone, revise a divulgação no Side Panel e selecione **Autorizar e iniciar análise** para iniciar a coleta. Siga [demo/README.md](demo/README.md) para iniciar a fixture local HTTP/HTTPS, gerar certificado temporário e verificar as seis regras e os dois idiomas. Os testes de navegador usam Chrome instalado e perfis temporários; os testes instrumentados não substituem o gesto nativo.

### Permissões

- `sidePanel`: apresentar a interface lateral.
- `activeTab`: conceder acesso temporário à aba após o gesto no ícone; isso não substitui consentimento.
- `scripting`: executar os coletores no documento autorizado somente após consentimento.
- `webNavigation`: confirmar identidade e detectar mudanças no documento.

Não há permissões obrigatórias de hosts, cookies ou `webRequest`.

### Limitações, licenças e roadmap

São analisados apenas documento principal, áreas de storage acessíveis e referências observadas; iframes, cookies, headers, dependências CSS e requisições dinâmicas não são cobertos. JWT é detecção estrutural, não validação de assinatura ou finalidade. Referência HTTP não comprova carregamento; atributo SRI não comprova verificação do hash. Ausência de findings não comprova segurança. V12 foi aceita para a PoC com os riscos residuais registrados em [tasks.md](specs/001-web-security-poc/tasks.md); V13 e V14 foram aprovadas pela revisão humana; V1.0.0 foi publicada no GitHub. A v1.1.0 acrescenta as duas regras declarativas e mantém o consentimento da v1.0.1. CSP é avaliada somente em meta, sem combinar headers; destinos declarados não comprovam envio. O ZIP é preparado localmente, sem publicação ou aprovação presumida pela Chrome Web Store.

Código: [MIT](LICENSE). Textos e traduções derivadas da OWASP: **CC-BY-SA-4.0**, com atribuições, revisão, licença e histórico de adaptações em [ATTRIBUTION.md](knowledge/ATTRIBUTION.md). A procedência e a licença Apache-2.0 do modelo usado para os vetores estão em [MODEL-PROVENANCE.json](knowledge/model/provenance.json) e [LICENSE.txt](knowledge/model/LICENSE.txt); pesos do modelo não são distribuídos.

V1.1.0: seis regras implementadas. Roadmap sujeito a aprovação: V1.2 Session Security e V1.3 Advanced Intelligence. Cabeçalhos, cookies, correlações e geração por IA não fazem parte da V1.

## English

WebSentinelKit is an open-source Chrome extension for passive, local analysis of potential web application security risks. The toolbar icon opens the Side Panel; before collection, the panel discloses the data handling and requests explicit authorization. Findings do not prove exploitation or confirmed vulnerabilities.

### Features

- Six deterministic rules: **SEC-005**, JWT-like structure in `localStorage`; **SEC-006**, in `sessionStorage`; **SEC-009**, an HTTP resource reference in an HTTPS document; and **SEC-010**, an external script without a nonempty SRI attribute; **SEC-002**, an applicable `'unsafe-eval'` declaration in CSP meta; **SEC-015**, a declared HTTP form or applicable `formaction` destination on an HTTPS page.
- Coverage, sanitized evidence, severity, evidence confidence and interpretation confidence, including explicit states when data is unavailable.
- Offline deterministic recommendations and local semantic retrieval of OWASP excerpts, presented separately. There is no LLM generation.
- en-US by default and optional pt-BR. Local translations are labeled and the English original remains available. Language preference lasts only for the panel session; changing it does not start a scan or retrieval.

### Architecture and privacy

Before consent, the service worker reads only minimal tab, window, document and origin metadata to bind the request to the original page. The scanner does not read storage or DOM before the authorization button. After explicit consent, the worker runs bounded collectors in the original document and validates their responses. Collection minimizes data at the source: storage keys and values, token parts, complete resource/form URLs, form field values and raw CSP policies are not sent as evidence. Sanitized facts are communicated internally between extension components; analyzed data is not transmitted to external services. There is no backend, external database or result storage.

**Chrome Web Store disclosure:** after explicit authorization, the extension inspects `localStorage` and `sessionStorage` values for JWT-compatible structures and the active page's script, resource, form-destination and CSP meta declarations. It does not read field values or submit forms; only destination scheme/category and CSP summaries without raw policy or nonces are retained. It also reads minimal tab, window, document and origin metadata to bind and validate the request. Processing is local; sanitized evidence is communicated only between extension components, and analyzed data is not transmitted externally. See the [Privacy Policy](PRIVACY.md), also published through [GitHub Pages](https://jucieltonsantos.github.io/websentinel-kit/privacy/), for details.

Retrieval preserves 193 chunks from four OWASP sources and four historical queries; an incremental overlay adds one TLS chunk and two fixed canonical queries. It uses cosine similarity and **Top-K = 3**. No embedding inference runs during a scan, and page data is not used as a query. For SEC-006, *Parent-Child Retrieval* adds the complete parents of retrieved hits as separately labeled context without their own score or a claimed OWASP statement specific to JWT in sessionStorage.

Historical evaluation of the four queries achieved **100% Hit@3** and **0.5833 mean Precision@3**. Eight alternative queries achieved **75% mean Hit@3** and **0.50 mean Precision@3**; these are supplementary, not a gate. Section-inherited relevance, the small set and grounding disagreements limit generalization; see [VALIDATION.md](knowledge/VALIDATION.md) and [REVIEW.md](knowledge/REVIEW.md). Translation does not change historical rankings, embeddings or metrics.

The two incremental queries have **100% Hit@3** and **50% mean Precision@3**, based on only two queries with frozen official labels. Human review approved recommendations, limitations and translations; complementary relevance is recorded separately from metrics in [REVIEW.md](knowledge/v1.1/REVIEW.md). SEC-015 uses TLS as its main guidance; CSP is complementary defense and does not prove HTTP transmission.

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

Enable developer mode in `chrome://extensions` and load `.output/chrome-mv3` unpacked. Clicking the toolbar icon opens the disclosure; review it and choose **Authorize and start scan** to begin collection. Follow [demo/README.md](demo/README.md) to run the local HTTP/HTTPS fixture, generate a temporary certificate and check the six rules and both languages. Browser tests use installed Chrome and temporary profiles; instrumented tests do not replace a native user gesture.

### Permissions

- `sidePanel`: display the side interface.
- `activeTab`: grant temporary tab access after the toolbar gesture; this is not consent.
- `scripting`: execute collectors in the authorized document only after consent.
- `webNavigation`: confirm identity and detect document changes.

No mandatory host, cookie or `webRequest` permissions are requested.

### Limitations, licenses and roadmap

Only the main document, accessible storage areas and observed references are analyzed; iframes, cookies, headers, CSS dependencies and dynamic requests are outside coverage. JWT detection is structural, not signature or purpose verification. An HTTP reference does not prove loading, and an SRI attribute does not prove hash verification. No findings do not establish safety. V12 was accepted for the PoC with residual risks recorded in [tasks.md](specs/001-web-security-poc/tasks.md); V13 and V14 have human approval; v1.0.0 has been published on GitHub. Version 1.1.0 adds the two declarative rules and preserves the v1.0.1 consent flow. CSP inspection covers meta declarations without combining headers; declared destinations do not prove submission. The ZIP is prepared locally, without publication or presumed Chrome Web Store approval.

Code: [MIT](LICENSE). OWASP text and derived translations: **CC-BY-SA-4.0**, with attribution, revision, license and adaptation history in [ATTRIBUTION.md](knowledge/ATTRIBUTION.md). Provenance and the Apache-2.0 license for the embedding model are in [provenance.json](knowledge/model/provenance.json) and [LICENSE.txt](knowledge/model/LICENSE.txt); model weights are not distributed.

V1.1.0: six implemented rules. Roadmap subject to approval: V1.2 Session Security and V1.3 Advanced Intelligence. Headers, cookies, correlations and generative AI are outside V1.
