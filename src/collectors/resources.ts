import { z } from 'zod';
import { sriValidationSummarySchema, type SRIValidationSummary } from '../contracts/scan';

const resourceFactSchema = z.strictObject({ scheme: z.enum(['http', 'https']), external: z.boolean(), hasIntegrity: z.boolean().optional(), state: z.literal('REFERENCED') });
export const resourceObservationSchema = z.strictObject({ resources: z.array(resourceFactSchema).max(500), resourceCoverage: z.enum(['COMPLETE', 'PARTIAL', 'UNAVAILABLE']), scriptCoverage: z.enum(['COMPLETE', 'PARTIAL', 'UNAVAILABLE']), integrityValidation: sriValidationSummarySchema }).refine(value => (value.resourceCoverage !== 'UNAVAILABLE' || value.resources.length === 0) && (value.scriptCoverage !== 'UNAVAILABLE' || !value.resources.some(item => item.hasIntegrity !== undefined)));
export type ResourceFact = z.infer<typeof resourceFactSchema>;
export type ResourceObservation = z.infer<typeof resourceObservationSchema>;

// Serialized by chrome.scripting. All helpers must remain inside this function.
export function inspectResources(): ResourceObservation {
  const resources: ResourceFact[] = [];
  let inspected = false;
  const integrityValidation: SRIValidationSummary = { applicableObserved: false, invalidObserved: false, status: 'UNAVAILABLE' };

  // This parser is serialized with the collector. No raw metadata crosses its return.
  function classifyIntegrity(raw: string): 'USABLE' | 'INVALID' | 'UNKNOWN' {
    if (raw.length > 16384) return 'UNKNOWN';
    const tokens = raw.split(/[\t\n\f\r ]+/).filter(Boolean);
    let unknown = raw.includes('\v') || tokens.length > 256;
    for (const token of tokens.slice(0, 256)) {
      if (token.startsWith('ed25519-')) { unknown = true; continue; }
      const optionIndex = token.indexOf('?');
      const expression = optionIndex < 0 ? token : token.slice(0, optionIndex);
      if (optionIndex >= 0 && /[^\x21-\x7e]/.test(token.slice(optionIndex + 1))) { unknown = true; continue; }
      const match = /^(sha(?:256|384|512)|sha-(?:256|384|512))-/.exec(expression);
      if (!match) continue;
      const value = expression.slice(match[0].length);
      if (!/^[A-Za-z0-9+/_-]+={0,2}$/.test(value)) continue;
      try {
        const decoded = atob(value.replace(/-/g, '+').replace(/_/g, '/'));
        const expected = { sha256: 32, sha384: 48, sha512: 64 }[match[1]!.replace('sha-', 'sha') as 'sha256' | 'sha384' | 'sha512'];
        if (decoded.length === expected) return 'USABLE';
      } catch { /* Invalid Base64 is a local negative candidate, never a logged error. */ }
    }
    return unknown ? 'UNKNOWN' : 'INVALID';
  }

  let resourceCoverage: ResourceObservation['resourceCoverage'] = 'COMPLETE';
  let scriptCoverage: ResourceObservation['scriptCoverage'] = 'COMPLETE';
  try {
    const elements = document.querySelectorAll('script[src],link[href],img[src],img[srcset],audio[src],video[src],video[poster],source[src],source[srcset],track[src],embed[src],object[data],input[type="image"][src]');
    const base = document.baseURI;
    const origin = location.origin;
    inspected = true;
    integrityValidation.status = elements.length > 1000 ? 'PARTIAL' : 'COMPLETE';
    if (document.querySelector('style,[style]')) resourceCoverage = 'PARTIAL';
    if (elements.length > 1000) resourceCoverage = scriptCoverage = 'PARTIAL';
    for (let index = 0; index < Math.min(elements.length, 1000); index++) {
      const element = elements[index]!;
      const tag = element.tagName.toLowerCase();
      const script = tag === 'script';
      if (!['script', 'link', 'img', 'audio', 'video', 'source', 'track', 'embed', 'object', 'input'].includes(tag)) continue;
      if (tag === 'input' && element.getAttribute('type')?.toLowerCase() !== 'image') continue;
      if (tag === 'link') {
        const rel = (element.getAttribute('rel') ?? '').toLowerCase().split(/\s+/);
        if (!rel.some(value => ['stylesheet', 'preload', 'modulepreload', 'icon', 'manifest'].includes(value))) continue;
        if (rel.includes('stylesheet')) resourceCoverage = 'PARTIAL';
      }
      // srcset parsing and CSS dependencies are deliberately outside this snapshot.
      if (element.getAttribute('srcset')?.trim()) resourceCoverage = 'PARTIAL';
      const attributes = tag === 'link' ? ['href'] : tag === 'object' ? ['data'] : tag === 'video' ? ['src', 'poster'] : ['src'];
      for (const attribute of attributes) {
        const raw = element.getAttribute(attribute)?.trim();
        if (!raw) continue;
        if (resources.length >= 500) { integrityValidation.status = 'PARTIAL'; return { resources, resourceCoverage: 'PARTIAL', scriptCoverage: 'PARTIAL', integrityValidation }; }
        try {
          const url = new URL(raw, base);
          if (url.protocol !== 'http:' && url.protocol !== 'https:') continue;
          const integrity = script ? element.getAttribute('integrity') : null;
          const hasIntegrity = !!integrity?.trim();
          resources.push({ scheme: url.protocol === 'http:' ? 'http' : 'https', external: url.origin !== origin, ...(script ? { hasIntegrity } : {}), state: 'REFERENCED' });
          if (script && url.origin !== origin && hasIntegrity) {
            integrityValidation.applicableObserved = true;
            const classification = classifyIntegrity(integrity!);
            if (classification === 'INVALID') integrityValidation.invalidObserved = true;
            if (classification === 'UNKNOWN') integrityValidation.status = 'PARTIAL';
          }
        } catch {
          resourceCoverage = 'PARTIAL';
          if (script) { scriptCoverage = 'PARTIAL'; integrityValidation.status = 'PARTIAL'; }
        }
      }
    }
    return { resources, resourceCoverage, scriptCoverage, integrityValidation };
  } catch {
    integrityValidation.status = inspected ? 'PARTIAL' : 'UNAVAILABLE';
    return { resources, resourceCoverage: inspected ? 'PARTIAL' : 'UNAVAILABLE', scriptCoverage: inspected ? 'PARTIAL' : 'UNAVAILABLE', integrityValidation };
  }
}
