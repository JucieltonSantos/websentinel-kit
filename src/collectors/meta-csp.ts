import { z } from 'zod';

const policyStateSchema = z.enum(['ALLOWS_UNSAFE_EVAL', 'BLOCKS_UNSAFE_EVAL', 'UNKNOWN']);
export const metaCspObservationSchema = z.strictObject({ policies: z.array(policyStateSchema).max(500), status: z.enum(['COMPLETE', 'PARTIAL', 'UNAVAILABLE']) });
export type MetaCspObservation = z.infer<typeof metaCspObservationSchema>;

// Serialized by chrome.scripting; only per-policy summaries leave the document.
export function inspectMetaCsp(): MetaCspObservation {
  const policies: MetaCspObservation['policies'] = [];
  let status: MetaCspObservation['status'] = 'COMPLETE';
  let inspected = false;

  function summarizePolicy(content: string): MetaCspObservation['policies'][number] {
    const directives = new Map<string, string[]>();
    for (const rawDirective of content.split(';')) {
      const tokens = rawDirective.trim().split(/[\t\n\f\r ]+/).filter(Boolean);
      if (tokens.length === 0) continue;
      const name = tokens[0]!.toLowerCase();
      if (!/^[a-z0-9-]+$/.test(name) || directives.has(name)) continue;
      directives.set(name, tokens.slice(1));
    }
    const sourceList = directives.get('script-src') ?? directives.get('default-src');
    if (!sourceList) return 'UNKNOWN';
    return sourceList.some(token => token.toLowerCase() === "'unsafe-eval'") ? 'ALLOWS_UNSAFE_EVAL' : 'BLOCKS_UNSAFE_EVAL';
  }

  try {
    const elements = document.querySelectorAll<HTMLMetaElement>('meta[http-equiv]');
    inspected = true;
    if (elements.length > 500) status = 'PARTIAL';
    for (const element of Array.from(elements).slice(0, 500)) {
      if ((element.getAttribute('http-equiv') ?? '').trim().toLowerCase() !== 'content-security-policy') continue;
      if (policies.length >= 500) { status = 'PARTIAL'; break; }
      const content = element.getAttribute('content');
      if (content === null || /[^\x00-\x7f]/.test(content)) {
        policies.push('UNKNOWN');
        status = 'PARTIAL';
        continue;
      }
      policies.push(summarizePolicy(content));
    }
    return { policies, status };
  } catch {
    return { policies, status: inspected ? 'PARTIAL' : 'UNAVAILABLE' };
  }
}
