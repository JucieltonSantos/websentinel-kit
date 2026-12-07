# WebSentinelKit

![WebSentinelKit geometric binocular symbol](public/icons/websentinelkit-128.png)

[Português](#português) · [English](#english) · [v1.0.0 release notes / notas da release](RELEASE_NOTES.md)

## Português

WebSentinelKit é uma extensão Chrome de código aberto para análise passiva e local de riscos potenciais em aplicações web. A análise começa por ação explícita do usuário no ícone e seus resultados aparecem no Side Panel. Findings não comprovam exploração nem vulnerabilidades confirmadas.

### Funcionalidades

- Quatro regras determinísticas: **SEC-005** estrutura semelhante a JWT em `localStorage`; **SEC-006** em `sessionStorage`; **SEC-009** referência HTTP em documento HTTPS; **SEC-010** script externo sem atributo SRI preenchido.
- Cobertura, evidência sanitizada, severidade, confiança da evidência e confiança da interpretação, com estados explícitos inclusive para ausência de dados.
- Recomendações determinísticas offline e recuperação semântica local de trechos OWASP, separadas entre si. Não há geração por LLM.
- Interface en-US por padrão e pt-BR alternativo; tradução local identificada, com acesso ao texto original. A preferência dura apenas a sessão do painel e a troca não inicia análise ou recuperação.

### Arquitetura e privacidade

O service worker associa a análise à aba e ao documento principal autorizado, executa coletores limitados e valida as respostas. O motor determinístico produz os resultados; o Side Panel apresenta estado, orientação e conhecimento relacionado. A coleta reduz dados na origem: valores e chaves de storage, partes de tokens e URLs completas de recursos não são enviados como evidências. Não há backend, banco de dados externo ou armazenamento de resultados. A observação é pontual, não atômica e não monitora mudanças posteriores.

A recuperação usa embeddings pré-computados de quatro fontes OWASP e quatro consultas canônicas fixas, similaridade de cosseno e **Top-K = 3**. Não há inferência de embeddings durante a análise nem entrada de dados da página na consulta. Em SEC-006, o *Parent-Child Retrieval* acrescenta o texto integral dos pais dos hits, identificado como contexto adicional, sem score próprio e sem atribuir à OWASP uma afirmação específica sobre JWT em sessionStorage.

Na avaliação histórica das quatro consultas, Hit@3 foi **100%** e Precision@3 média **0,5833**. Oito consultas alternativas tiveram Hit@3 médio **75%** e Precision@3 média **0,50**; são avaliação complementar, não gate. Relevância herdada por seção, conjunto pequeno e divergências de fundamentação limitam a generalização; consulte [VALIDATION.md](knowledge/VALIDATION.md) e [REVIEW.md](knowledge/REVIEW.md). Rankings, embeddings e métricas históricas não são alterados pela tradução.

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

Em `chrome://extensions`, habilite o modo de desenvolvedor e carregue sem compactação o diretório `.output/chrome-mv3`. Siga [demo/README.md](demo/README.md) para iniciar a fixture local HTTP/HTTPS, gerar certificado temporário e verificar as quatro regras e os dois idiomas. Os testes de navegador usam Chrome instalado e perfis temporários; os testes instrumentados não substituem o gesto nativo.

### Permissões

- `sidePanel`: apresentar a interface lateral.
- `activeTab`: autorizar temporariamente a aba após o gesto do usuário.
- `scripting`: executar os coletores no documento autorizado.
- `webNavigation`: confirmar identidade e detectar mudanças no documento.

Não há permissões obrigatórias de hosts, cookies ou `webRequest`.

### Limitações, licenças e roadmap

São analisados apenas documento principal, áreas de storage acessíveis e referências observadas; iframes, cookies, headers, dependências CSS e requisições dinâmicas não são cobertos. JWT é detecção estrutural, não validação de assinatura ou finalidade. Referência HTTP não comprova carregamento; atributo SRI não comprova verificação do hash. Ausência de findings não comprova segurança. V12 foi aceita para a PoC com os riscos residuais registrados em [tasks.md](specs/001-web-security-poc/tasks.md); V13 e V14 foram aprovadas pela revisão humana; V1 concluída com limitações documentadas. O pacote 1.0.0 está preparado, sem publicação.

Código: [MIT](LICENSE). Textos e traduções derivadas da OWASP: **CC-BY-SA-4.0**, com atribuições, revisão, licença e histórico de adaptações em [ATTRIBUTION.md](knowledge/ATTRIBUTION.md). A procedência e a licença Apache-2.0 do modelo usado para os vetores estão em [MODEL-PROVENANCE.json](knowledge/model/provenance.json) e [LICENSE.txt](knowledge/model/LICENSE.txt); pesos do modelo não são distribuídos.

Roadmap sujeito a aprovação: V1.1 HTTP Security, V1.2 Session Security e V1.3 Advanced Intelligence. Cabeçalhos, cookies, correlações e geração por IA não fazem parte da V1.

## English

WebSentinelKit is an open-source Chrome extension for passive, local analysis of potential web application security risks. The user starts analysis explicitly with the extension icon and reads results in the Side Panel. Findings do not prove exploitation or confirmed vulnerabilities.

### Features

- Four deterministic rules: **SEC-005**, JWT-like structure in `localStorage`; **SEC-006**, in `sessionStorage`; **SEC-009**, an HTTP resource reference in an HTTPS document; and **SEC-010**, an external script without a nonempty SRI attribute.
- Coverage, sanitized evidence, severity, evidence confidence and interpretation confidence, including explicit states when data is unavailable.
- Offline deterministic recommendations and local semantic retrieval of OWASP excerpts, presented separately. There is no LLM generation.
- en-US by default and optional pt-BR. Local translations are labeled and the English original remains available. Language preference lasts only for the panel session; changing it does not start a scan or retrieval.

### Architecture and privacy

The service worker binds the scan to the authorized tab and main document, runs bounded collectors and validates their responses. A deterministic engine produces results; the Side Panel displays status, guidance and related knowledge. Collection minimizes data at the source: storage keys and values, token parts and complete resource URLs are not sent as evidence. There is no backend, external database or result storage. The snapshot is not atomic and does not monitor later changes.

Retrieval uses precomputed embeddings from four OWASP sources and four fixed canonical queries, cosine similarity and **Top-K = 3**. No embedding inference runs during a scan, and page data is not used as a query. For SEC-006, *Parent-Child Retrieval* adds the complete parents of retrieved hits as separately labeled context without their own score or a claimed OWASP statement specific to JWT in sessionStorage.

Historical evaluation of the four queries achieved **100% Hit@3** and **0.5833 mean Precision@3**. Eight alternative queries achieved **75% mean Hit@3** and **0.50 mean Precision@3**; these are supplementary, not a gate. Section-inherited relevance, the small set and grounding disagreements limit generalization; see [VALIDATION.md](knowledge/VALIDATION.md) and [REVIEW.md](knowledge/REVIEW.md). Translation does not change historical rankings, embeddings or metrics.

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

Enable developer mode in `chrome://extensions` and load `.output/chrome-mv3` unpacked. Follow [demo/README.md](demo/README.md) to run the local HTTP/HTTPS fixture, generate a temporary certificate and check the four rules and both languages. Browser tests use installed Chrome and temporary profiles; instrumented tests do not replace a native user gesture.

### Permissions

- `sidePanel`: display the side interface.
- `activeTab`: temporarily authorize the tab following a user gesture.
- `scripting`: execute collectors in the authorized document.
- `webNavigation`: confirm identity and detect document changes.

No mandatory host, cookie or `webRequest` permissions are requested.

### Limitations, licenses and roadmap

Only the main document, accessible storage areas and observed references are analyzed; iframes, cookies, headers, CSS dependencies and dynamic requests are outside coverage. JWT detection is structural, not signature or purpose verification. An HTTP reference does not prove loading, and an SRI attribute does not prove hash verification. No findings do not establish safety. V12 was accepted for the PoC with residual risks recorded in [tasks.md](specs/001-web-security-poc/tasks.md); V13 and V14 have human approval; V1 is complete with documented limitations. The 1.0.0 package is prepared and unpublished.

Code: [MIT](LICENSE). OWASP text and derived translations: **CC-BY-SA-4.0**, with attribution, revision, license and adaptation history in [ATTRIBUTION.md](knowledge/ATTRIBUTION.md). Provenance and the Apache-2.0 license for the embedding model are in [provenance.json](knowledge/model/provenance.json) and [LICENSE.txt](knowledge/model/LICENSE.txt); model weights are not distributed.

Roadmap subject to approval: V1.1 HTTP Security, V1.2 Session Security and V1.3 Advanced Intelligence. Headers, cookies, correlations and generative AI are outside V1.
