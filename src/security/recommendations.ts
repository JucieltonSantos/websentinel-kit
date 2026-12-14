import type { V1RuleId } from './scanner';

// Authored offline fallback. These static links are not semantic retrieval.
export const recommendations: Record<V1RuleId, { title: string; risk: string; evidence: string; action: string; limitation: string; source: string; url: string }> = {
  'SEC-013': {
    title: 'Potential unsafe inline CSP declaration',
    risk: 'An observed CSP meta policy contains unsafe-inline with permissive inline semantics for a script context. This is a potential risk, not confirmation of inline execution or exploitable XSS.',
    evidence: 'An applicable unsafe-inline declaration without contextual neutralization was observed in a CSP meta policy.',
    action: 'Remove broad unsafe-inline authorization where possible. Move inline scripts to reviewed external files and event handlers to addEventListener; review a nonce or hash based CSP for required inline scripts.',
    limitation: 'Only meta declarations are inspected, separately by script context and policy. Headers, application timing and the combined effective document policy are not evaluated.',
    source: 'OWASP Content Security Policy', url: 'https://cheatsheetseries.owasp.org/cheatsheets/Content_Security_Policy_Cheat_Sheet.html#refactoring-inline-code',
  },
  'SEC-014': {
    title: 'Potential sensitive credentials in Web Storage',
    risk: 'A directly observed key and value combination matches a potential credential heuristic. Scripts in this origin can read Web Storage; sensitivity, validity and authentication use are not established.',
    evidence: 'A potential password, API secret or client secret heuristic matched in Web Storage. Names and values are omitted.',
    action: 'Review whether credentials need browser storage. Minimize sensitive data and retention; sessionStorage also remains readable by page scripts. Review script access and XSS prevention.',
    limitation: 'Explicit heuristics are not universal credential validity criteria. Placeholders and public identifiers may still resemble credentials; nested data and external credential validation are not inspected.',
    source: 'OWASP HTML5 Security', url: 'https://cheatsheetseries.owasp.org/cheatsheets/HTML5_Security_Cheat_Sheet.html#local-storage',
  },
  'SEC-005': {
    title: 'Potential JWT in localStorage',
    risk: 'JWT-like data is accessible to scripts running in this origin. This is a potential exposure, not a confirmed vulnerability.',
    evidence: 'JWT-like structure observed in localStorage. No key or token part is retained.',
    action: 'Review whether this data is sensitive and needs browser storage. Avoid storing session identifiers or sensitive credentials in localStorage; reduce script access and prevent XSS.',
    limitation: 'Token validity, signature, payload meaning and authentication use are not verified.',
    source: 'OWASP HTML5 Security', url: 'https://cheatsheetseries.owasp.org/cheatsheets/HTML5_Security_Cheat_Sheet.html#local-storage',
  },
  'SEC-006': {
    title: 'Potential JWT in sessionStorage',
    risk: 'JWT-like data in sessionStorage is accessible to scripts in this tab and origin. A shorter lifetime does not protect it from script access.',
    evidence: 'JWT-like structure observed in sessionStorage. No key or token part is retained.',
    action: 'Review whether this data is sensitive and must be retained. Minimize browser storage of sensitive data, shorten its lifetime and prevent XSS; sessionStorage remains readable by page scripts.',
    limitation: 'Token validity, signature, payload meaning and authentication use are not verified.',
    source: 'OWASP HTML5 Security', url: 'https://cheatsheetseries.owasp.org/cheatsheets/HTML5_Security_Cheat_Sheet.html#local-storage',
  },
  'SEC-009': {
    title: 'HTTP resource reference in an HTTPS page',
    risk: 'An HTTP resource is referenced by an HTTPS document. Insecure transport may expose resource integrity or confidentiality if the resource is fetched over HTTP.',
    evidence: 'HTTP resource reference observed in the main document; state REFERENCED.',
    action: 'Serve referenced resources over HTTPS and replace HTTP URLs. Review CSP upgrade-insecure-requests as defense in depth and verify resource compatibility.',
    limitation: 'A reference does not prove a request, successful loading, browser blocking or an HTTPS upgrade.',
    source: 'OWASP Content Security Policy', url: 'https://cheatsheetseries.owasp.org/cheatsheets/Content_Security_Policy_Cheat_Sheet.html#upgrading-insecure-requests',
  },
  'SEC-010': {
    title: 'External script without declared SRI',
    risk: 'An external HTTP or HTTPS script has no nonempty integrity attribute. Changes to that resource may affect code executed by the page.',
    evidence: 'External script reference with a missing or empty integrity attribute.',
    action: 'Review and pin the script version. For immutable external scripts, generate SRI metadata from reviewed content and configure compatible CORS. Review updates before changing integrity metadata.',
    limitation: 'Attribute presence does not validate the hash, script contents, successful loading or browser enforcement.',
    source: 'OWASP Third Party Javascript Management', url: 'https://cheatsheetseries.owasp.org/cheatsheets/Third_Party_Javascript_Management_Cheat_Sheet.html#subresource-integrity',
  },
  'SEC-002': {
    title: 'Unsafe CSP evaluation declaration',
    risk: 'An applicable CSP meta source list contains the unsafe-eval source expression, which permits dynamic string compilation for that policy. This is a potential risk, not proof of execution or a complete effective policy analysis.',
    evidence: 'An applicable unsafe-eval source expression was observed in a CSP meta policy.',
    action: "Remove 'unsafe-eval' from the applicable script-src or default-src directive when possible. Review application dependencies that compile strings and prefer safer alternatives.",
    limitation: 'HTTP headers and the combined effective policy are not evaluated; declaration does not prove that a string compilation occurred.',
    source: 'OWASP Content Security Policy', url: 'https://cheatsheetseries.owasp.org/cheatsheets/Content_Security_Policy_Cheat_Sheet.html',
  },
  'SEC-015': {
    title: 'Insecure form submission destination',
    risk: 'A form or applicable submitter declares an HTTP destination on an HTTPS page. This is a potential exposure, not proof that the form was submitted or data was transmitted.',
    evidence: 'An HTTP scheme was observed for a form action or applicable formaction; no destination or form values are retained.',
    action: 'Use an HTTPS destination for the form and each submitter override, and verify any redirects remain protected.',
    limitation: 'The scan observes declarations only; it does not submit forms or observe script-driven submissions, later mutations, or browser/CSP blocking.',
    source: 'OWASP Transport Layer Security', url: 'https://cheatsheetseries.owasp.org/cheatsheets/Transport_Layer_Security_Cheat_Sheet.html#use-tls-for-all-pages',
  },
};
