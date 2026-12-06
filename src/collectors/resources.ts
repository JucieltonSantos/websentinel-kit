import { z } from 'zod';

const resourceFactSchema = z.strictObject({ scheme: z.enum(['http', 'https']), external: z.boolean(), hasIntegrity: z.boolean().optional(), state: z.literal('REFERENCED') });
export const resourceObservationSchema = z.strictObject({ resources: z.array(resourceFactSchema).max(500), resourceCoverage: z.enum(['COMPLETE', 'PARTIAL', 'UNAVAILABLE']), scriptCoverage: z.enum(['COMPLETE', 'PARTIAL', 'UNAVAILABLE']) }).refine(value => (value.resourceCoverage !== 'UNAVAILABLE' || value.resources.length === 0) && (value.scriptCoverage !== 'UNAVAILABLE' || !value.resources.some(item => item.hasIntegrity !== undefined)));
export type ResourceFact = z.infer<typeof resourceFactSchema>;
export type ResourceObservation = z.infer<typeof resourceObservationSchema>;

// Serialized by chrome.scripting. All helpers must remain inside this function.
export function inspectResources(): ResourceObservation {
  const resources: ResourceFact[] = [];
  let inspected = false;
  let resourceCoverage: ResourceObservation['resourceCoverage'] = 'COMPLETE';
  let scriptCoverage: ResourceObservation['scriptCoverage'] = 'COMPLETE';
  try {
    const elements = document.querySelectorAll('script[src],link[href],img[src],img[srcset],audio[src],video[src],video[poster],source[src],source[srcset],track[src],embed[src],object[data],input[type="image"][src]');
    const base = document.baseURI;
    const origin = location.origin;
    inspected = true;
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
        if (resources.length >= 500) return { resources, resourceCoverage: 'PARTIAL', scriptCoverage: 'PARTIAL' };
        try {
          const url = new URL(raw, base);
          if (url.protocol !== 'http:' && url.protocol !== 'https:') continue;
          resources.push({ scheme: url.protocol === 'http:' ? 'http' : 'https', external: url.origin !== origin, ...(script ? { hasIntegrity: !!element.getAttribute('integrity')?.trim() } : {}), state: 'REFERENCED' });
        } catch {
          resourceCoverage = 'PARTIAL';
          if (script) scriptCoverage = 'PARTIAL';
        }
      }
    }
    return { resources, resourceCoverage, scriptCoverage };
  } catch {
    return { resources, resourceCoverage: inspected ? 'PARTIAL' : 'UNAVAILABLE', scriptCoverage: inspected ? 'PARTIAL' : 'UNAVAILABLE' };
  }
}
