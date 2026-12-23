---
title: WebSentinelKit Privacy Policy
permalink: /privacy/
---

# WebSentinelKit Privacy Policy

**Effective date:** 2026-12-23 · **Product:** WebSentinelKit Chrome extension, version 1.3.0

This policy describes the behavior implemented in WebSentinelKit 1.3.0. It is not legal advice and does not guarantee Chrome Web Store approval.

## Security Policy Validation disclosure — 2026-12-23

Security Policy Validation version 1.3.0 keeps the same four permissions. After consent, SEC-011 examines frame-ancestors directive names in CSP meta. SEC-012 validates the structure of nonempty integrity attributes for external HTTP(S) scripts: SHA-256/384/512 syntax, encoding and represented digest size. At most 16384 code units and 256 tokens per integrity declaration are classified. Only aggregated booleans and coverage leave the page collector; policies, integrity values, digests, options and URLs do not. The scanner never downloads scripts or calculates resource hashes, and does not determine effective framing protection, digest correspondence, execution or blocking. Semantic retrieval covers all ten rules through packaged static queries and 194 existing OWASP chunks; the eight previous routes are unchanged. This local preparation does not publish the hosted policy; that deployment remains a separate authorized step.

A versão 1.3.0 — Security Policy Validation mantém as quatro permissões. Após consentimento, SEC-011 examina nomes da diretiva frame-ancestors em meta CSP. SEC-012 valida a estrutura de integrity não vazio em scripts HTTP(S) externos: sintaxe SHA-256/384/512, codificação e tamanho do digest representado. São classificados até 16384 unidades de código e 256 tokens por declaração. Somente booleanos agregados e cobertura saem do coletor; políticas, valores integrity, digests, opções e URLs não são transportados. O scanner não baixa scripts, não calcula hashes de recursos e não determina proteção efetiva contra framing, correspondência do digest, execução ou bloqueio. A recuperação semântica abrange as dez regras, com queries estáticas empacotadas e 194 chunks OWASP existentes; as oito rotas anteriores estão preservadas. Esta preparação local não publica a política hospedada; essa atualização permanece uma etapa separada sujeita a autorização.

## English

### Purpose

WebSentinelKit provides a user-initiated, passive, local security review of the active web page. It evaluates JWT-compatible structures in `localStorage` and `sessionStorage`, HTTP resource references in HTTPS documents, external scripts without a nonempty Subresource Integrity (`integrity`) declaration, HTTP form destinations on HTTPS pages, applicable `'unsafe-eval'` declarations, contextual script `'unsafe-inline'` declarations in CSP meta, and heuristic potential passwords, API secrets and client secrets in Web Storage. Findings describe potential risks; they do not prove exploitation or validate credentials.

### What is accessed, and when

Clicking the toolbar action opens the Side Panel and creates a one-time authorization request. **Before consent, the extension accesses only browser context metadata needed to bind that request to the page that opened the panel:** the tab ID, window ID, active main-frame document ID, the page origin, a random request ID, and the in-memory service-worker instance identity. It checks that the originating tab and window are still active and that the document is an active HTTP(S) page. These values remain in worker memory and are not written to storage or sent outside the extension. The request ID and worker identity are not disclosed as page content.

Before the user selects **“Authorize and start scan”**, WebSentinelKit does not read page storage, inspect DOM resource, form or CSP meta attributes, execute page collectors, or retrieve semantic knowledge. Chrome's temporary `activeTab` grant from the toolbar gesture is browser authorization to access the tab; it is not the user's informed consent to start the scan.

After explicit consent, the scan is bound to the original tab, window, document ID, and origin. The background revalidates that context before collection and rejects the request if it changed. Consent is one-use, exists only in memory, and is invalidated by navigation, a tab/window context change, loss of the Side Panel connection, permission loss, or service-worker restart. Closing the Side Panel does not authorize or save anything.

The authorized scan examines the top-level document:

- **Browser storage:** The collector reads up to 1,000 key/value entries from each accessible `localStorage` and `sessionStorage` area. Values are checked transiently for a three-part JWT-compatible structure whose first two parts decode to JSON objects. The extension does not determine whether a value is a real, valid, signed, unexpired, or authentication token. SEC-014 also uses an explicit controlled list of key names and value heuristics for potential passwords (8–4096 characters), API secrets and client secrets (20–256 characters and controlled format). These are implementation heuristics, not universal validity criteria; length or entropy alone does not establish a credential, and low entropy alone does not exclude one. Empty values, placeholders and recognized public identifiers are excluded; JWTs are deduplicated per entry without suppressing other candidates. Nested structures are not analyzed and credentials are not validated externally. Raw keys, values, prefixes, fragments, credential-derived hashes and token parts are sanitized in the origin context before any internal transport; they are not retained or included in evidence.
- **Scripts and resource declarations:** The collector examines up to 1,000 relevant elements and retains at most 500 HTTP(S) references. It reduces each reference to its scheme, whether it is cross-origin, and—where applicable—whether a script has a nonempty `integrity` attribute. It does not return full resource URLs, query strings, fragments, script contents, resource bodies, or page text. A declared reference does not prove that the browser requested, loaded, blocked, upgraded, or verified that resource.
- **Form declarations:** Up to 500 forms and 1,000 submit controls are inspected. Declared `action` and applicable `formaction` destinations are resolved locally; only HTTP(S) scheme and target category leave the collector. The extension does not read field values, submit forms, or retain full destinations, paths, queries or fragments. Declarations do not prove submission or transmission.
- **CSP meta declarations:** Up to 500 meta policies are inspected. A normalized summary of applicable `unsafe-eval` in `script-src`, or `default-src` when absent, leaves the collector. For unsafe-inline, separate script-element and event-attribute summaries account for directive precedence, duplicates, multiple policies and contextual nonce/hash/strict-dynamic neutralization. Raw policies, nonces, hashes and policy origins are sanitized in the origin context before internal transport and are not retained. Style-only CSP is outside scope; observed declarations do not prove whole-policy inline authorization or exploitable XSS. HTTP headers, policy intersections and actual execution are not evaluated.
- **Page and navigation context:** The current origin and tab, window, frame, document, and navigation metadata are used to bind and validate the scan. The origin may appear in the result. The extension does not build or save a browsing-history list.
- **Local knowledge:** OWASP excerpts, canonical queries, and precomputed vectors are bundled with the extension. Retrieval uses only a fixed rule identifier, not page text, storage values, URLs, or user input.

The count limits above are not per-value or per-attribute byte limits; a large individual storage value or resource attribute may be processed transiently. SEC-014 bounds heuristic interpretation (key 256, raw value 4096 UTF-16 units); unsupported or oversized candidates can reduce coverage independently of JWT detection. SEC-013 similarly limits new interpretation to 65,536 units per meta policy. Collection is a non-atomic snapshot of the top-level document, not continuous monitoring. The extension does not inspect cookies, form field values, iframe documents, response bodies, CSS dependencies, or runtime network traffic.

### Processing and communication

Collection, sanitization, deterministic rule evaluation, and semantic retrieval run locally in the browser. Raw storage values, declared resource/form URLs and CSP meta content are processed transiently inside the page collector; form field values are not read. The collector returns minimized facts to the extension background worker; the worker validates and sanitizes them before forwarding evidence and results to the Side Panel. **This is internal communication between components of the extension, not transmission to the developer or an external analysis service.** Findings do not contain raw storage keys/values, token parts, complete resource/form URLs, field values, or raw CSP policies, nonces or hashes.

WebSentinelKit does not transmit analyzed page data, scan evidence, findings, or browsing history to the developer or third parties. V1.3.0 has no backend, remote analysis service, analytics endpoint, telemetry service, cloud database, or runtime model download. Packaged knowledge files are read locally. Static OWASP source links are available in the interface; if the user opens one, the browser navigates to that external source under its own privacy practices. The scanner does not fetch the page's referenced resources.

### Persistence and retention

Authorization requests, scan state, sanitized evidence, and results are held in memory while the relevant extension contexts are active. A completed result may remain in worker memory and be displayed again if the Side Panel reconnects; WebSentinelKit does not write consent, scan results, or page data to browser storage, a database, or a file. Pending consent is not restored after a worker restart or connection loss. Navigation and relevant context changes invalidate the active request or scan. The extension inspects the page's storage but does not modify it.

### Chrome Web Store Limited Use

The extension uses information received from Chrome APIs only to provide its disclosed, user-facing, local page-security analysis and related operational context validation. It does not sell, use for advertising, or transfer that information to third parties for unrelated purposes.

**The use of information received from Google APIs will adhere to the Chrome Web Store User Data Policy, including the Limited Use requirements.**

### Permissions

The V1.3.0 manifest requests only:

| Permission | Purpose |
|---|---|
| `sidePanel` | Display the disclosure, authorization control, analysis, and results in Chrome's Side Panel. |
| `activeTab` | Obtain temporary access to the tab after the toolbar action gesture. This browser grant is separate from scan consent. |
| `scripting` | Run the bounded storage, resource, form-declaration and CSP meta collectors in the authorized main document, only after consent. |
| `webNavigation` | Read the main-frame document identity and detect navigation changes so consent and analysis remain attached to the original document. Navigation events are not saved as a history log. |

The manifest does not request host permissions, cookies, or `webRequest`.

### User controls

The toolbar action opens the disclosure; the scan starts only when the user selects **“Authorize and start scan”**. The user can close the Side Panel without authorizing. The EN/PT selector changes presentation only. Navigation, switching tabs or windows, closing the panel, permission loss, or extension context loss invalidates a pending request or active scan. Consent is never preselected, automatically accepted, or persisted. Users can also revoke permissions, disable, or uninstall the extension in Chrome settings.

### Security and privacy limitations

JWT detection is structural only and can produce false positives; it does not establish that a value is an authentication credential. Storage values are read transiently because the structural check requires them. The extension's execution is constrained by Chrome's permission model and the user's explicit action, but the analysis is not atomic, does not monitor later changes, and has documented coverage limits. A `PASSED` result or absence of findings is not proof that a page is safe. Revoking access, navigation, browser lifecycle, or extension errors can interrupt a scan.

The disclosure and privacy policy describe local access and internal component communication; local processing does not mean that no user data is handled. This policy does not claim complete compliance with every legal requirement or guarantee Chrome Web Store approval.

### Contact

For privacy questions or reports, use [WebSentinelKit GitHub Issues](https://github.com/jucieltonsantos/websentinel-kit/issues). **Do not post passwords, tokens, cookies, private keys, personal data, production URLs, or other sensitive information in public issues.** Use synthetic examples and redact logs and screenshots.

## Português brasileiro

### Finalidade

O WebSentinelKit oferece uma análise de segurança passiva, local e iniciada pelo usuário para a página ativa. Avalia estruturas compatíveis com JWT em `localStorage` e `sessionStorage`, referências HTTP em documentos HTTPS, scripts externos sem declaração Subresource Integrity (`integrity`) não vazia, destinos HTTP de formulários em páginas HTTPS, declarações `'unsafe-eval'` aplicáveis, declarações contextuais de scripts `'unsafe-inline'` em CSP meta e possíveis senhas, API secrets e client secrets em Web Storage por heurísticas. Os findings descrevem riscos potenciais; não comprovam exploração nem validam credenciais.

### O que é acessado e quando

Clicar na ação da extensão abre o Side Panel e cria um pedido de autorização de uso único. **Antes do consentimento, a extensão acessa somente metadados de contexto do navegador necessários para vincular esse pedido à página que abriu o painel:** ID da aba, ID da janela, ID do documento principal ativo, origem da página, ID aleatório do pedido e identidade da instância do service worker em memória. Confirma que a aba e a janela de origem continuam ativas e que o documento é uma página HTTP(S) ativa. Esses valores permanecem na memória do worker, não são gravados em armazenamento nem enviados para fora da extensão. O ID do pedido e a identidade do worker não são divulgados como conteúdo da página.

Antes de o usuário selecionar **“Autorizar e iniciar análise”**, o WebSentinelKit não lê o armazenamento da página, não inspeciona atributos de recursos, formulários ou CSP meta no DOM, não executa coletores na página nem recupera conhecimento semântico. A concessão temporária de `activeTab` pelo gesto na ação da extensão é uma autorização do navegador para acessar a aba; não é o consentimento informado do usuário para iniciar a análise.

Após o consentimento explícito, a análise permanece vinculada à aba, janela, ID de documento e origem originais. O background revalida esse contexto antes da coleta e rejeita o pedido se ele mudou. O consentimento é de uso único, existe somente em memória e é invalidado por navegação, mudança de contexto de aba/janela, perda de conexão com o Side Panel, perda de permissão ou reinício do service worker. Fechar o Side Panel não autoriza nem salva nada.

A análise autorizada examina o documento principal:

- **Armazenamento do navegador:** O coletor lê até 1.000 entradas de chave/valor em cada área acessível de `localStorage` e `sessionStorage`. Os valores são verificados transitoriamente quanto a uma estrutura de três partes compatível com JWT, cujas duas primeiras partes decodificam para objetos JSON. A extensão não determina se um valor é um token real, válido, assinado, não expirado ou de autenticação. SEC-014 também usa uma lista explícita e controlada de nomes de chaves e heurísticas de valores para possíveis senhas (8–4096 caracteres), API secrets e client secrets (20–256 caracteres e formato controlado). São heurísticas da implementação, não critérios universais de validade; comprimento ou entropia isolados não comprovam credencial, e baixa entropia isolada não a exclui. Vazios, placeholders e identificadores públicos reconhecidos são excluídos; JWTs são deduplicados por entrada sem suprimir outros candidatos. Estruturas aninhadas não são analisadas e credenciais não são validadas externamente. Chaves e valores brutos, prefixos, fragmentos, hashes derivados de credenciais e partes de tokens são sanitizados na origem antes de qualquer transporte interno; não são retidos nem incluídos nas evidências.
- **Scripts e declarações de recursos:** O coletor examina até 1.000 elementos relevantes e retém no máximo 500 referências HTTP(S). Reduz cada referência ao esquema, se é de outra origem e — quando aplicável — se o script possui atributo `integrity` não vazio. Não retorna URLs completas, parâmetros de consulta, fragmentos, conteúdo de scripts, corpos de recursos ou texto da página. Uma referência declarada não comprova que o navegador solicitou, carregou, bloqueou, atualizou ou verificou o recurso.
- **Declarações de formulários:** São inspecionados até 500 formulários e 1.000 controles de envio. Destinos declarados em `action` e `formaction` aplicável são resolvidos localmente; somente esquema HTTP(S) e categoria do destino saem do coletor. A extensão não lê valores de campos, não submete formulários nem retém destinos completos, caminhos, queries ou fragmentos. Declarações não comprovam envio ou transmissão.
- **Declarações CSP meta:** São inspecionadas até 500 políticas meta. Um resumo normalizado de `unsafe-eval` aplicável em `script-src`, ou `default-src` quando ausente, sai do coletor. Para unsafe-inline, resumos separados de elementos script e atributos de eventos consideram precedência, duplicatas, múltiplas políticas e neutralização contextual por nonce/hash/strict-dynamic. Políticas brutas, nonces, hashes e origens da política são sanitizados na origem antes do transporte interno e não são retidos. CSP exclusiva de estilos fica fora do escopo; declarações observadas não comprovam autorização inline pela política completa nem XSS explorável. Cabeçalhos HTTP, interseções de políticas e execução efetiva não são avaliados.
- **Contexto da página e navegação:** A origem atual e os metadados de aba, janela, frame, documento e navegação são usados para vincular e validar a análise. A origem pode aparecer no resultado. A extensão não cria nem salva uma lista do histórico de navegação.
- **Conhecimento local:** Trechos OWASP, consultas canônicas e vetores pré-computados são empacotados com a extensão. A recuperação usa somente um identificador fixo de regra, não texto da página, valores de armazenamento, URLs ou entrada do usuário.

Os limites de quantidade acima não são limites de bytes por valor ou atributo; um valor de armazenamento ou atributo de recurso individual grande pode ser processado transitoriamente. SEC-014 limita a interpretação heurística (chave 256, valor bruto 4096 unidades UTF-16); candidatos não suportados ou excessivos podem reduzir a cobertura independentemente da detecção JWT. SEC-013 limita a nova interpretação a 65.536 unidades por política meta. A coleta é uma fotografia não atômica do documento principal, não monitoramento contínuo. A extensão não inspeciona cookies, valores de campos de formulários, documentos de iframes, corpos de respostas, dependências CSS ou tráfego de rede em tempo de execução.

### Processamento e comunicação

A coleta, sanitização, avaliação determinística das regras e recuperação semântica são executadas localmente no navegador. Valores brutos de armazenamento, URLs declaradas de recursos/formulários e conteúdo de CSP meta são processados transitoriamente dentro do coletor na página; valores de campos de formulário não são lidos. O coletor retorna fatos minimizados ao worker de background da extensão; o worker os valida e sanitiza antes de encaminhar evidências e resultados ao Side Panel. **Essa é uma comunicação interna entre componentes da extensão, não uma transmissão ao desenvolvedor ou a um serviço externo de análise.** Os findings não contêm chaves/valores brutos de armazenamento, partes de tokens, URLs completas de recursos/formulários, valores de campos ou políticas CSP brutas, nonces ou hashes.

O WebSentinelKit não transmite dados da página analisada, evidências, findings ou histórico de navegação ao desenvolvedor ou a terceiros. A V1.3.0 não possui backend, serviço remoto de análise, endpoint de analytics, serviço de telemetria, banco de dados em nuvem ou download de modelo em tempo de execução. Os arquivos de conhecimento empacotados são lidos localmente. A interface disponibiliza links estáticos para fontes OWASP; se o usuário abrir um deles, o navegador navega até essa fonte externa, sob as práticas de privacidade do site. O scanner não busca os recursos referenciados pela página.

### Persistência e retenção

Pedidos de autorização, estado da análise, evidências sanitizadas e resultados ficam em memória enquanto os contextos relevantes da extensão estão ativos. Um resultado concluído pode permanecer na memória do worker e ser exibido novamente se o Side Panel reconectar; o WebSentinelKit não grava consentimento, resultados de análise ou dados da página no armazenamento do navegador, em banco de dados ou arquivo. Consentimento pendente não é restaurado após reinício do worker ou perda de conexão. Navegação e mudanças relevantes de contexto invalidam o pedido ou a análise ativa. A extensão inspeciona o armazenamento da página, mas não o modifica.

### Limited Use da Chrome Web Store

A extensão usa informações recebidas das APIs do Chrome somente para fornecer sua análise local de segurança da página, divulgada e voltada ao usuário, e para a validação operacional do contexto relacionado. Não vende, usa para publicidade nem transfere essas informações a terceiros para finalidades não relacionadas.

**O uso de informações recebidas das APIs do Google seguirá a Chrome Web Store User Data Policy, incluindo os requisitos de Limited Use.**

### Permissões

O manifesto V1.3.0 solicita somente:

| Permissão | Finalidade |
|---|---|
| `sidePanel` | Exibir a divulgação, controle de autorização, análise e resultados no Side Panel do Chrome. |
| `activeTab` | Obter acesso temporário à aba após o gesto na ação da extensão. Essa concessão do navegador é separada do consentimento para análise. |
| `scripting` | Executar os coletores limitados de armazenamento, recursos, declarações de formulários e CSP meta no documento principal autorizado, somente após consentimento. |
| `webNavigation` | Ler a identidade do documento principal e detectar mudanças de navegação para manter consentimento e análise vinculados ao documento original. Eventos de navegação não são salvos como histórico. |

O manifesto não solicita permissões de host, cookies nem `webRequest`.

### Controles do usuário

A ação da extensão abre a divulgação; a análise só começa quando o usuário seleciona **“Autorizar e iniciar análise”**. É possível fechar o Side Panel sem autorizar. O seletor EN/PT altera somente a apresentação. Navegação, troca de aba ou janela, fechamento do painel, perda de permissão ou do contexto da extensão invalidam um pedido pendente ou uma análise ativa. O consentimento nunca é pré-selecionado, aceito automaticamente ou persistido. Também é possível revogar permissões, desativar ou desinstalar a extensão nas configurações do Chrome.

### Limitações de segurança e privacidade

A detecção de JWT é somente estrutural e pode gerar falsos positivos; não estabelece que um valor seja uma credencial de autenticação. Os valores de armazenamento são lidos transitoriamente porque a verificação estrutural depende deles. A execução da extensão é limitada pelo modelo de permissões do Chrome e pela ação explícita do usuário, mas a análise não é atômica, não monitora mudanças posteriores e tem limites de cobertura documentados. Um resultado `PASSED` ou a ausência de findings não prova que a página é segura. Revogação de acesso, navegação, ciclo de vida do navegador ou erros da extensão podem interromper uma análise.

A divulgação e esta política descrevem o acesso local e a comunicação interna entre componentes; processamento local não significa ausência de tratamento de dados do usuário. Esta política não declara conformidade integral com todos os requisitos legais nem garante aprovação pela Chrome Web Store.

### Contato

Para dúvidas ou relatos sobre privacidade, use o [GitHub Issues do WebSentinelKit](https://github.com/jucieltonsantos/websentinel-kit/issues). **Não publique senhas, tokens, cookies, chaves privadas, dados pessoais, URLs de produção ou outras informações sensíveis em issues públicas.** Use exemplos sintéticos e remova dados sensíveis de logs e capturas.
