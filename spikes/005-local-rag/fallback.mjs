const FALLBACK = Object.freeze({
 'SEC-001': 'Review the effective Content Security Policy for the main document.',
 'SEC-002': 'Review whether the script policy needs unsafe evaluation.',
 'SEC-003': 'Review HSTS configuration for the HTTPS origin.',
 'SEC-004': 'Review frame ancestors and framing protections.',
 'SEC-005': 'Review sensitive data stored in localStorage.',
 'SEC-006': 'Review sensitive data stored in sessionStorage.',
 'SEC-007': 'Review the HttpOnly attribute for session cookies.',
 'SEC-008': 'Review the Secure attribute for session cookies.',
 'SEC-009': 'Review references to HTTP resources on HTTPS pages.',
 'SEC-010': 'Review integrity protection for external scripts.'
});
export function fallback(ruleId, reason) {
 if (!Object.hasOwn(FALLBACK, ruleId)) throw new Error('Unknown rule');
 return { mode: 'DETERMINISTIC', ruleId, text: FALLBACK[ruleId], references: [], limitations: [reason, 'Sources not available in this experiment'] };
}
export function validateReferences(references, chunks) {
 return Array.isArray(references) && references.length > 0 && references.every(r => chunks.some(c => r.sourceId === c.sourceId && r.revision === c.revision && r.chunkId === c.chunkId));
}
export function decide(ruleId, { consent, available, timedOut, output, chunks = [] }) {
 if (!consent) return fallback(ruleId, 'Consent absent');
 if (!available) return fallback(ruleId, 'Model unavailable');
 if (timedOut) return fallback(ruleId, 'Timeout');
 if (!output || typeof output.text !== 'string' || !output.text.trim() || !validateReferences(output.references, chunks)) return fallback(ruleId, 'Invalid output or references');
 return { mode: 'LOCAL_AI', ruleId, text: output.text, references: output.references, limitations: ['Reference existence does not establish semantic support'] };
}
