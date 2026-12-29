# Chrome Web Store review preparation — WebSentinelKit 1.3.1

## v1.3.1 — User Experience Improvements

Prepared locally on 2026-12-28; T001–T006 and human visual review approved. **511 automated tests** (498 Vitest + 13 Playwright/Chrome). See [release-1.3.1.md](release-1.3.1.md) for final checks and the package checksum. No store submission or publication has been performed.

Listing update (EN): Overview opens by default with consolidated status/severity indicators, a native CSS chart and compact findings. Details shows ten cards collapsed by default, individual/visible-card bulk expansion/collapse, severity/status filters and direct navigation from each finding. Sticky tabs, keyboard/focus, contrast and responsive 320px/420px layouts retain the original binocular logo and dark theme. Language changes preserve expansion and filters. Visual interactions do not initiate additional collection or semantic retrieval. Ten rules, 194 OWASP chunks, ten queries, four permissions and zero host permissions remain unchanged.

Atualização da descrição (PT): Resumo abre por padrão, com indicadores consolidados por status/severidade, gráfico CSS nativo e achados compactos. Detalhes mostra dez cards recolhidos por padrão, expansão/recolhimento individual e coletivo dos visíveis, filtros por severidade/status e navegação direta de cada achado. Abas acessíveis durante rolagem, teclado/foco, contraste e layout em 320px/420px preservam binóculos e tema escuro. Troca de idioma mantém expansão e filtros. Interações visuais não iniciam coleta ou recuperação semântica adicional. Dez regras, 194 chunks OWASP, dez queries, quatro permissões e zero hosts preservados.

This is a presentation-only release. PRIVACY.md remains byte-for-byte unchanged, and the collection/Data Usage disclosures below are preserved; no new data handling, permissions, dependency or persistence was introduced. Existing publication-time checks remain pending until authorized. Esta release altera somente apresentação; política e declarações de coleta permanecem sem mudança, sem novas permissões, dependências, persistência ou tratamento de dados.

Reviewer UX procedure: after explicit consent, verify Overview with ten checks/ten findings (eight MEDIUM and two LOW on ten-rules.html); switch to Details and confirm all cards are collapsed. Check both filters, expand/collapse visible cards and select a finding in Overview to open only its detail. Switch EN/PT, inspect original English OWASP excerpts, navigate by keyboard and inspect 320px/420px. A new authorized valid scan must reset presentation; navigation/context invalidation must discard old results. PASSED, FAILED, NOT_APPLICABLE and NOT_EVALUATED retain distinct meanings; no security score or exploitability claim is added.

## Preserved v1.3.0 disclosure / divulgação preservada

After explicit consent, bounded collectors apply explicit key/value heuristics to potential passwords, API secrets and client secrets in Web Storage, and inspect contextual unsafe-inline CSP meta declarations as well as declared form actions/applicable submitter overrides and CSP meta source lists. They do not read form field values, submit forms, inspect HTTP headers or infer a combined effective CSP. Only destination scheme/category, credential categories and normalized CSP summaries leave collectors; full destinations, queries, policy text and nonces are omitted. The manifest still has the same four permissions and no host permissions. Sanitization in the origin context precedes any internal transport. Raw credentials, sensitive key names, nonces and hashes are not transported or retained; credentials are not externally validated. This document prepares review; it does not submit or publish anything.

Após consentimento explícito, coletores limitados aplicam heurísticas explícitas de chave/valor a possíveis senhas, API secrets e client secrets em Web Storage e inspecionam declarações contextuais unsafe-inline CSP meta, além de ações declaradas de formulários, substituições aplicáveis de controles e listas de fontes CSP meta. Não leem valores de campos, não submetem formulários nem inspecionam headers ou inferem CSP efetiva combinada. Somente esquema/categoria do destino, categorias de possíveis credenciais e resumos CSP saem dos coletores; destinos completos, queries, políticas brutas e nonces são omitidos. As quatro permissões e ausência de permissões de host permanecem. A sanitização na origem precede qualquer transporte interno. Credenciais brutas, nomes sensíveis de chaves, nonces e hashes não são transportados nem retidos; credenciais não são validadas externamente. Este documento prepara a revisão; não realiza submissão nem publicação.

Security Policy Validation adds SEC-011 (frame-ancestors in CSP meta, an unsupported delivery mechanism) and SEC-012 (nonempty external-script integrity without a structurally usable supported SHA candidate). SHA syntax/encoding/represented lengths are classified transiently in the page collector; only Boolean summaries and coverage leave it. No script is downloaded or hashed; raw integrity, digests/options, full URLs and CSP policies are not transported. It does not inspect HTTP headers, prove clickjacking protection, verify digest/content correspondence or establish execution/blocking. Ten local evaluations, 194 OWASP chunks and ten fixed queries; no inference runtime, new dependencies or permissions.

Security Policy Validation acrescenta SEC-011 (frame-ancestors em meta CSP, canal não suportado) e SEC-012 (integrity não vazio sem candidato SHA suportado estruturalmente utilizável). Sintaxe/codificação/comprimentos representados são classificados transitoriamente na origem; saem somente booleanos e cobertura. Sem download/hash de scripts, transporte de integrity/digests/opções/URLs completas ou CSP bruta, leitura de headers, prova de proteção contra clickjacking ou correspondência com conteúdo/execução/bloqueio. Dez avaliações locais, 194 chunks OWASP e dez queries; sem runtime de inferência, novas dependências ou permissões.

This is an implementation-based Data Usage review and synthetic reviewer procedure, not a completed Developer Dashboard submission, legal opinion, or guarantee of approval.

## Data Usage recommendations

The official FAQ defines handling broadly and says local-only processing still requires disclosure. The matrix distinguishes access, local processing, persistence, internal extension communication, and transmission outside the extension. “No external transmission” does not mean “no handling.”

| Category | Access | Local processing and purpose | Persistence | Internal extension communication | External transmission | Recommendation |
|---|---|---|---|---|---|---|---|---|
| **Authentication Information** | Yes, potentially after consent: values in page `localStorage` and `sessionStorage` may contain authentication material. Up to 1,000 values per area are inspected for JWT-compatible structures and explicit credential heuristics. | Transient structural inspection for SEC-005/SEC-006 plus controlled key/value heuristics for potential passwords, API secrets and client secrets (SEC-014). No nested analysis or external credential validation. No token validity or authentication purpose is established. | Raw values are transient in the page collector; minimized facts/results remain in extension memory. No durable storage. | Minimized area/Boolean/category facts are messaged to the extension worker and Side Panel. | None to the developer or third parties. | **Declare as handled/accessed.** Describe the local purpose; raw values and token parts are not persisted or externally transmitted. |
| **Web History** | Yes, limited. Before consent, tab/window/document identity and page origin are read to bind the request. Current main-frame identity and navigation events validate or invalidate the scan. | Local request binding, document validation and rule applicability; not a visited-page list or history feature. | Metadata exists only in worker/panel memory while active; no history log. | Context metadata and minimized scan facts may be messaged within the extension. | None to the developer or third parties. | **Disclose the limited context access.** Do not call it history tracking; distinguish current origin/context from a browsing-history log. |
| **User Activity** | The extension handles the toolbar action that opens the panel and tab/window/navigation lifecycle events for context control. It does not collect in-page clicks, mouse position, keystrokes, form activity, scrolling, or behavior profiles. | Events are used locally to open a user-facing scan or invalidate pending work. No behavioral analytics, profiling, advertising, or activity measurement. | No activity log; in-memory request state only. | Control events and metadata stay within the browser/extension; minimized findings are internal messages. | None to the developer or third parties. | **Do not claim zero activity-data handling.** If the live Dashboard definition includes browser/extension control events, declare this narrow local handling. If it specifically means website interaction/behavioral data, that in-page activity is not collected. In either case disclose action/navigation metadata in the policy and listing; confirm the exact live form wording. |
| **Website Content** | Yes, after consent: storage values are inspected transiently; script/resource, form-destination and CSP meta attributes are read in the top-level document. No page-content collection occurs before consent. | Local storage-structure, resource/form-declaration and CSP meta inspection. No page text, form field values, script bodies, response bodies, or iframe documents. Evidence is reduced to storage area/Boolean/credential-category or scheme/cross-origin/integrity facts, destination scheme/category and normalized CSP summaries. Raw credentials, sensitive keys, CSP/nonces/hashes and form destinations are not transported. | No durable storage. Raw values/attributes are transient in the collector; minimized evidence/results are held in memory. | Sanitized facts and results pass from collector to background and Side Panel. | None to the developer or third parties. | **Declare as handled/accessed**, with consent and exact scope. Do not claim the extension never accesses page content or resources. |

### Other declarations and store listing

- **Purpose:** user-authorized passive analysis of the original active main document and local display of minimized findings and bundled OWASP guidance.
- **Sale/sharing:** no sale or sharing with third parties is implemented.
- **External services:** no backend, remote analysis service, analytics endpoint, telemetry, or runtime model service. Retrieval reads packaged extension-local JSON. Opening a static OWASP source link navigates the browser to that external source; the extension does not attach scan data.
- **Retention:** no durable user-data store, consent persistence, or result persistence. Context/request state, sanitized facts, and results may remain in memory while extension contexts are alive.
- **Limited Use:** `PRIVACY.md` contains the explicit statement: “The use of information received from Google APIs will adhere to the Chrome Web Store User Data Policy, including the Limited Use requirements.” Actual use remains limited to the disclosed user-facing scan and operational context validation.
- **Public listing:** prominently state that after affirmative consent the extension locally inspects `localStorage`/`sessionStorage` for JWT-compatible structures and heuristic potential passwords/API/client secrets, and the active page's script/resource, form-destination and CSP meta declarations (unsafe-eval and contextual unsafe-inline), without form field values or form submissions; describe tab/document context and no external transmission. The short manifest description is supplemental, not a substitute for the full listing description.

### GitHub Pages — single policy source

`PRIVACY.md` is the only policy source and declares the Jekyll permalink `/privacy/`. In repository **Settings → Pages**, select the production branch root as the publishing source. Verify that `https://jucieltonsantos.github.io/websentinel-kit/privacy/` serves the complete bilingual policy over HTTPS, then enter that URL in the Chrome Web Store Dashboard. Do not maintain a second copy of the policy. Pages deployment and URL availability are not verified by this code change and must be confirmed before submission.

### Disclosure and publication review

V1.3.0 opens the Side Panel without running collectors, captures only the minimal tab/window/document/origin metadata needed to bind a one-use request, displays bilingual in-product disclosure, and starts collection only after the explicit authorization button. It revalidates the original document and invalidates pending work on navigation, tab/window changes, panel connection loss, permission loss, or worker restart. Consent is not persistent.

This addresses the identified **pre-collection in-product disclosure/consent gap**, but is **not a declaration of full policy compliance or approval**. The official Disclosure Requirements also discuss disclosure and affirmative consent before installation. The developer must review how that requirement applies to this update and the Dashboard's live wording. The policy page must be publicly reachable, the store listing must have the prominent complementary disclosure, and Data Usage answers must match the shipped package before submission.

References: [User Data FAQ](https://developer.chrome.com/docs/webstore/program-policies/user-data-faq/), [Disclosure Requirements](https://developer.chrome.com/docs/webstore/program-policies/disclosure-requirements/), [Limited Use](https://developer.chrome.com/docs/webstore/program-policies/limited-use/), and [Data Handling](https://developer.chrome.com/docs/webstore/program-policies/data-handling/). Review the live Developer Dashboard form and applicable legal obligations at submission time.

## Synthetic test instructions for reviewers

Use a **fresh Chrome profile** and only the synthetic loopback fixture. Do not sign in to a real account or use production sites during this test. The fixture creates a temporary self-signed certificate and uses only `127.0.0.1`; do not install the certificate system-wide.

### 1. Start the controlled lab

From the repository root, with Node.js/pnpm, Python 3, OpenSSL, and Chrome available:

```bash
pnpm install --frozen-lockfile
pnpm build
mkdir -p /tmp/websentinel-demo
openssl req -x509 -newkey rsa:2048 -nodes \
  -keyout /tmp/websentinel-demo/key.pem \
  -out /tmp/websentinel-demo/cert.pem \
  -days 7 -subj '/CN=localhost' \
  -addext 'subjectAltName=DNS:localhost,IP:127.0.0.1'
python3 scripts/serve-demo.py \
  --cert /tmp/websentinel-demo/cert.pem \
  --key /tmp/websentinel-demo/key.pem
```

The server binds only to `127.0.0.1` and serves repository fixtures on HTTP `4179`, controlled resources on HTTP `4180`, and HTTPS `4443`. Keep the private key in `/tmp`; do not add it to the repository. Stop the server with Ctrl+C and remove the temporary certificate/key after review.

### 2. Load the extension and review the positive fixture

In the fresh profile, open `chrome://extensions`, enable Developer mode, and choose **Load unpacked** for the generated `.output/chrome-mv3` directory. Open `https://127.0.0.1:4443/ten-rules.html`; accept the self-signed certificate warning only for this loopback test. Click the WebSentinelKit toolbar icon. **Review the disclosure first; no content collection occurs at this stage.** To start the scan, explicitly select **“Authorize and start scan”** (or **“Autorizar e iniciar análise”**). Closing the Side Panel without selecting the button cancels the request.

Expected results for the ten-rule HTTPS fixture (automated Chrome coverage and manual positive/negative screenshots on 2026-12-22; five manual internationalization/original-content checks confirmed by the project owner on 2026-12-23):

| Rule | Expected status |
|---|---|
| SEC-005 — Potential JWT in localStorage | `FAILED` |
| SEC-006 — Potential JWT in sessionStorage | `FAILED` |
| SEC-009 — HTTP resource reference in an HTTPS page | `FAILED` |
| SEC-010 — External script without declared SRI | `FAILED` |
| SEC-002 — Unsafe CSP evaluation declaration | `FAILED` |
| SEC-015 — Insecure form submission destination | `FAILED` |
| SEC-013 — Potential unsafe inline CSP declaration | `FAILED` |
| SEC-014 — Potential sensitive credentials in Web Storage | `FAILED` |
| SEC-011 — CSP Ineffective Frame Ancestors | `FAILED` |
| SEC-012 — Invalid Subresource Integrity | `FAILED` |

Check Overview for totals/statuses/severities, then open Details and expand the visible cards to inspect exactly ten evaluations, the current origin, coverage/limitations, and findings with the expected severity/confidence and deterministic recommendation. Expect ten findings and 30 semantic excerpts, in addition to SEC-006 parent contexts. Evidence must not expose raw integrity/digests/options, storage keys/values, token parts, full resource URLs, query strings, form field values, CSP policy text/nonces/hashes, raw credentials, sensitive keys, script bodies, or page HTML. These outcomes are potential-risk findings, not proof of exploitation.

### 3. Check clean and SRI-control pages

For the new rules, open `https://127.0.0.1:4443/policy-validation-clean.html`, click the toolbar icon and explicitly authorize again. SEC-011 and SEC-012 must be PASSED with sufficient coverage. The mixed usable-plus-invalid integrity list must not create a false positive. Other findings may remain from synthetic storage in the previous page. PASSED does not prove effective framing protection, digest correspondence or native SRI enforcement. Manual screenshots confirmed both new controls PASSED on 2026-12-22.

The table below retains the eight historical rule columns; every scan now has ten evaluations. For `clean.html`, the two new rules are NOT_APPLICABLE; for `integrity.html`, SEC-011 is NOT_APPLICABLE and SEC-012 is PASSED for structural metadata only.

Navigate to each page, click the toolbar icon, review the disclosure, then explicitly authorize the scan:

| Page | SEC-005 | SEC-006 | SEC-009 | SEC-010 | SEC-002 | SEC-015 | SEC-013 | SEC-014 |
|---|---|---|---|---|---|---|---|---|
| `https://127.0.0.1:4443/clean.html` | `PASSED` | `PASSED` | `PASSED` | `NOT_APPLICABLE` | `NOT_EVALUATED` | `NOT_APPLICABLE` | `NOT_EVALUATED` | `PASSED` |
| `http://127.0.0.1:4179/integrity.html` | `PASSED` | `PASSED` | `NOT_APPLICABLE` | `PASSED` | `NOT_EVALUATED` | `NOT_APPLICABLE` | `NOT_EVALUATED` | `PASSED` |

The fixture's clean/control pages remove only its named synthetic storage entries. SEC-010 checks the SRI page's nonempty integrity presence; SEC-012 checks structural metadata. Neither checks digest correspondence or browser enforcement. SEC-009 reports declared references and does not prove a network request or successful load. The HTTP resource requests in this lab are made by Chrome to the local fixture, not by the scanner to investigate the page.

### 4. Check language and local knowledge

Use the EN/PT selector in the disclosure and Side Panel. In Details, expand the target card before inspecting its OWASP excerpts; expansion/filters must survive language changes. Confirm that labels and the original-text control work and that changing the language does not authorize or start a scan. After authorization and page load, recommendations and packaged OWASP retrieval should work offline; opening an OWASP source link requires ordinary browser network access. No remote analysis service is needed.

### 5. Reviewer boundaries

- The fixture is synthetic and should be tested in an isolated profile.
- Do not paste credentials or real user data into the fixture.
- Before consent the extension reads only the stated tab/window/document/origin metadata; after consent the scanner reads storage values transiently but sends only minimized facts through extension messaging.
- Entry and element caps are count limits. SEC-014 bounds new heuristic interpretation to 256 key/4096 raw-value units, and SEC-013 to 65,536 units per meta policy; unsupported/oversized input may reduce their coverage independently of old rules.
- Collection is a bounded, non-atomic snapshot of the top-level document; it is not a full-site audit or continuous monitor.
- A `PASSED` state or no findings is not a security guarantee.
- Automated suites are engineering evidence. Distinguish simulated API tests from tests in installed Chrome; neither alone proves Chrome Web Store approval or all real user-gesture behavior.

For detailed fixture behavior, see [`demo/README.md`](../../demo/README.md). For privacy questions, use the public contact channel in [`PRIVACY.md`](../../PRIVACY.md) and do not submit sensitive information.

## Historical v1.3.0 release evidence / evidências históricas

See [release-1.3.0.md](release-1.3.0.md) for final checks and package checksum; [release-1.2.0.md](release-1.2.0.md) and the feature validation retain historical timeout failures and separate rerun evidence. Human review is APPROVED WITH DOCUMENTED LIMITATIONS on 2026-12-23. New-query Hit@3 is 100%; mean Precision@3 is 50%, with SEC-012 individual precision 1/3 and two nonrelevant CSP hits retained. Parser norms are separate from these retrieved excerpts. Publication, the hosted privacy update and store submission have not been performed. SEC-013/014 are heuristic/declarative observations, not validated secrets, whole-policy authorization or exploitable XSS. Header CSP and style-only inline CSP remain outside scope. The three SEC-014 semantic hits share one OWASP Local Storage section; chunk-boundary limits remain. Public policy deployment, live Dashboard answers and store approval still require the publication step.
