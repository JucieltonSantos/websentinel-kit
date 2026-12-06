import type { V1RuleId } from './scanner';

// Authored offline fallback. These static links are not semantic retrieval.
export const recommendations: Record<V1RuleId, { title: string; risk: string; evidence: string; action: string; limitation: string; source: string; url: string }> = {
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
};
