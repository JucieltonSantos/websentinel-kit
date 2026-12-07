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
