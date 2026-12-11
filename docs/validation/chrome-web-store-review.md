# Chrome Web Store review preparation — WebSentinelKit 1.1.0

## v1.1.0 disclosure / divulgação

After explicit consent, bounded collectors inspect declared form actions/applicable submitter overrides and CSP meta source lists. They do not read form field values, submit forms, inspect HTTP headers or infer a combined effective CSP. Only destination scheme/category and normalized CSP summaries leave collectors; full destinations, queries, policy text and nonces are omitted. The manifest still has the same four permissions and no host permissions. This document prepares review; it does not submit or publish anything.

Após consentimento explícito, coletores limitados inspecionam ações declaradas de formulários, substituições aplicáveis de controles e listas de fontes CSP meta. Não leem valores de campos, não submetem formulários nem inspecionam headers ou inferem CSP efetiva combinada. Somente esquema/categoria do destino e resumos CSP saem dos coletores; destinos completos, queries, políticas brutas e nonces são omitidos. As quatro permissões e ausência de permissões de host permanecem. Este documento prepara a revisão; não realiza submissão nem publicação.

This is an implementation-based Data Usage review and synthetic reviewer procedure, not a completed Developer Dashboard submission, legal opinion, or guarantee of approval.

## Data Usage recommendations

The official FAQ defines handling broadly and says local-only processing still requires disclosure. The matrix distinguishes access, local processing, persistence, internal extension communication, and transmission outside the extension. “No external transmission” does not mean “no handling.”

| Category | Access | Local processing and purpose | Persistence | Internal extension communication | External transmission | Recommendation |
|---|---|---|---|---|---|---|
| **Authentication Information** | Yes, potentially after consent: values in page `localStorage` and `sessionStorage` may contain authentication material. Up to 1,000 values per area are inspected for a JWT-compatible structure. | Transient structural inspection for SEC-005/SEC-006. No token validity or authentication purpose is established. | Raw values are transient in the page collector; minimized facts/results remain in extension memory. No durable storage. | Minimized area/Boolean facts are messaged to the extension worker and Side Panel. | None to the developer or third parties. | **Declare as handled/accessed.** Describe the local purpose; raw values and token parts are not persisted or externally transmitted. |
| **Web History** | Yes, limited. Before consent, tab/window/document identity and page origin are read to bind the request. Current main-frame identity and navigation events validate or invalidate the scan. | Local request binding, document validation and rule applicability; not a visited-page list or history feature. | Metadata exists only in worker/panel memory while active; no history log. | Context metadata and minimized scan facts may be messaged within the extension. | None to the developer or third parties. | **Disclose the limited context access.** Do not call it history tracking; distinguish current origin/context from a browsing-history log. |
| **User Activity** | The extension handles the toolbar action that opens the panel and tab/window/navigation lifecycle events for context control. It does not collect in-page clicks, mouse position, keystrokes, form activity, scrolling, or behavior profiles. | Events are used locally to open a user-facing scan or invalidate pending work. No behavioral analytics, profiling, advertising, or activity measurement. | No activity log; in-memory request state only. | Control events and metadata stay within the browser/extension; minimized findings are internal messages. | None to the developer or third parties. | **Do not claim zero activity-data handling.** If the live Dashboard definition includes browser/extension control events, declare this narrow local handling. If it specifically means website interaction/behavioral data, that in-page activity is not collected. In either case disclose action/navigation metadata in the policy and listing; confirm the exact live form wording. |
| **Website Content** | Yes, after consent: storage values are inspected transiently; script/resource, form-destination and CSP meta attributes are read in the top-level document. No page-content collection occurs before consent. | Local storage-structure, resource/form-declaration and CSP meta inspection. No page text, form field values, script bodies, response bodies, or iframe documents. Evidence is reduced to storage area/Boolean or scheme/cross-origin/integrity facts, destination scheme/category and normalized CSP summaries. Raw CSP/nonces and form destinations are not transported. | No durable storage. Raw values/attributes are transient in the collector; minimized evidence/results are held in memory. | Sanitized facts and results pass from collector to background and Side Panel. | None to the developer or third parties. | **Declare as handled/accessed**, with consent and exact scope. Do not claim the extension never accesses page content or resources. |

### Other declarations and store listing

- **Purpose:** user-authorized passive analysis of the original active main document and local display of minimized findings and bundled OWASP guidance.
- **Sale/sharing:** no sale or sharing with third parties is implemented.
- **External services:** no backend, remote analysis service, analytics endpoint, telemetry, or runtime model service. Retrieval reads packaged extension-local JSON. Opening a static OWASP source link navigates the browser to that external source; the extension does not attach scan data.
- **Retention:** no durable user-data store, consent persistence, or result persistence. Context/request state, sanitized facts, and results may remain in memory while extension contexts are alive.
- **Limited Use:** `PRIVACY.md` contains the explicit statement: “The use of information received from Google APIs will adhere to the Chrome Web Store User Data Policy, including the Limited Use requirements.” Actual use remains limited to the disclosed user-facing scan and operational context validation.
- **Public listing:** prominently state that after affirmative consent the extension locally inspects `localStorage`/`sessionStorage` for JWT-compatible structures and the active page's script/resource, form-destination and CSP meta declarations, without form field values or form submissions; describe tab/document context and no external transmission. The short manifest description is supplemental, not a substitute for the full listing description.

### GitHub Pages — single policy source

`PRIVACY.md` is the only policy source and declares the Jekyll permalink `/privacy/`. In repository **Settings → Pages**, select the production branch root as the publishing source. Verify that `https://jucieltonsantos.github.io/websentinel-kit/privacy/` serves the complete bilingual policy over HTTPS, then enter that URL in the Chrome Web Store Dashboard. Do not maintain a second copy of the policy. Pages deployment and URL availability are not verified by this code change and must be confirmed before submission.

### Disclosure and publication review

V1.1.0 opens the Side Panel without running collectors, captures only the minimal tab/window/document/origin metadata needed to bind a one-use request, displays bilingual in-product disclosure, and starts collection only after the explicit authorization button. It revalidates the original document and invalidates pending work on navigation, tab/window changes, panel connection loss, permission loss, or worker restart. Consent is not persistent.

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

In the fresh profile, open `chrome://extensions`, enable Developer mode, and choose **Load unpacked** for the generated `.output/chrome-mv3` directory. Open `https://127.0.0.1:4443/six-rules.html`; accept the self-signed certificate warning only for this loopback test. Click the WebSentinelKit toolbar icon. **Review the disclosure first; no content collection occurs at this stage.** To start the scan, explicitly select **“Authorize and start scan”** (or **“Autorizar e iniciar análise”**). Closing the Side Panel without selecting the button cancels the request.

Expected results for the six-rule HTTPS fixture (automated Chrome coverage; no new manual run claimed):

| Rule | Expected status |
|---|---|
| SEC-005 — JWT-compatible structure in `localStorage` | `FAILED` |
| SEC-006 — JWT-compatible structure in `sessionStorage` | `FAILED` |
| SEC-009 — HTTP references in an HTTPS document | `FAILED` |
| SEC-010 — external script without nonempty SRI | `FAILED` |
| SEC-002 — applicable unsafe-eval in CSP meta | `FAILED` |
| SEC-015 — HTTP submitter destination on HTTPS | `FAILED` |

Check that the panel presents exactly six evaluations, the current origin, coverage/limitations, and findings with the expected severity/confidence and deterministic recommendation. Evidence must not expose storage keys/values, token parts, full resource URLs, query strings, form field values, CSP policy text/nonces, script bodies, or page HTML. These outcomes are potential-risk findings, not proof of exploitation.

### 3. Check clean and SRI-control pages

Navigate to each page, click the toolbar icon, review the disclosure, then explicitly authorize the scan:

| Page | SEC-005 | SEC-006 | SEC-009 | SEC-010 | SEC-002 | SEC-015 |
|---|---|---|---|---|---|---|
| `https://127.0.0.1:4443/clean.html` | `PASSED` | `PASSED` | `PASSED` | `NOT_APPLICABLE` | `NOT_EVALUATED` | `NOT_APPLICABLE` |
| `http://127.0.0.1:4179/integrity.html` | `PASSED` | `PASSED` | `NOT_APPLICABLE` | `PASSED` | `NOT_EVALUATED` | `NOT_APPLICABLE` |

The fixture's clean/control pages remove only its named synthetic storage entries. The SRI page's nonempty integrity attribute is a presence control; the scanner does not validate its hash or browser enforcement. SEC-009 reports declared references and does not prove a network request or successful load. The HTTP resource requests in this lab are made by Chrome to the local fixture, not by the scanner to investigate the page.

### 4. Check language and local knowledge

Use the EN/PT selector in the disclosure and Side Panel. Confirm that labels and the original-text control work and that changing the language does not authorize or start a scan. After authorization and page load, recommendations and packaged OWASP retrieval should work offline; opening an OWASP source link requires ordinary browser network access. No remote analysis service is needed.

### 5. Reviewer boundaries

- The fixture is synthetic and should be tested in an isolated profile.
- Do not paste credentials or real user data into the fixture.
- Before consent the extension reads only the stated tab/window/document/origin metadata; after consent the scanner reads storage values transiently but sends only minimized facts through extension messaging.
- Entry and element caps are count limits, not per-value or per-attribute byte limits.
- Collection is a bounded, non-atomic snapshot of the top-level document; it is not a full-site audit or continuous monitor.
- A `PASSED` state or no findings is not a security guarantee.
- Automated suites are engineering evidence. Distinguish simulated API tests from tests in installed Chrome; neither alone proves Chrome Web Store approval or all real user-gesture behavior.

For detailed fixture behavior, see [`demo/README.md`](../../demo/README.md). For privacy questions, use the public contact channel in [`PRIVACY.md`](../../PRIVACY.md) and do not submit sensitive information.
