import { z } from 'zod';
import { frameAncestorSummarySchema, inlineObservationSchema, type FrameAncestorSummary, type InlineContext, type InlineObservation } from '../contracts/scan';

const policyStateSchema = z.enum(['ALLOWS_UNSAFE_EVAL', 'BLOCKS_UNSAFE_EVAL', 'UNKNOWN']);
export const metaCspObservationSchema = z.strictObject({ policies: z.array(policyStateSchema).max(500), status: z.enum(['COMPLETE', 'PARTIAL', 'UNAVAILABLE']), inline: inlineObservationSchema, frameAncestors: frameAncestorSummarySchema });
export type MetaCspObservation = z.infer<typeof metaCspObservationSchema>;

// Serialized by chrome.scripting; raw policies and source expressions stay here.
export function inspectMetaCsp(): MetaCspObservation {
  const policies: MetaCspObservation['policies'] = [];
  let status: MetaCspObservation['status'] = 'COMPLETE';
  let inspected = false;
  let inlineStatus: InlineObservation['status'] = 'COMPLETE';
  let inlineCount = 0;
  let metaObserved = false;
  const frameAncestors: FrameAncestorSummary = { metaObserved: false, declarationObserved: false, status: 'UNAVAILABLE' };
  const contexts: InlineContext[] = ['SCRIPT_ELEMENT', 'SCRIPT_ATTRIBUTE'].map(context => ({ context: context as InlineContext['context'], declarationObserved: false, effect: 'NO_EFFECTIVE_UNSAFE_INLINE', modifiers: [] }));

  function parsePolicy(content: string): Map<string, string[]> {
    const directives = new Map<string, string[]>();
    for (const rawDirective of content.split(';')) {
      const tokens = rawDirective.trim().split(/[\t\n\f\r ]+/).filter(Boolean);
      if (tokens.length === 0) continue;
      const name = tokens[0]!.toLowerCase();
      if (!/^[a-z0-9-]+$/.test(name) || directives.has(name)) continue;
      directives.set(name, tokens.slice(1));
    }
    return directives;
  }
  function unknownInline() {
    inlineStatus = 'PARTIAL';
    for (const context of contexts) if (context.effect !== 'ALLOWS_UNSAFE_INLINE') context.effect = 'UNKNOWN';
  }
  function inspectInline(directives: Map<string, string[]>) {
    const hasInline = (tokens: string[]) => tokens.some(token => token.toLowerCase() === "'unsafe-inline'");
    for (const context of contexts) {
      const chain = [context.context === 'SCRIPT_ELEMENT' ? 'script-src-elem' : 'script-src-attr', 'script-src', 'default-src'];
      const selected = chain.find(name => directives.has(name));
      const observed = chain.some(name => hasInline(directives.get(name) ?? []));
      context.declarationObserved ||= observed;
      if (!selected) { if (context.effect !== 'ALLOWS_UNSAFE_INLINE') context.effect = 'UNKNOWN'; inlineStatus = 'PARTIAL'; continue; }
      const list = directives.get(selected)!;
      const declared = hasInline(list);
      const modifiers: InlineContext['modifiers'] = [];
      if (chain.slice(chain.indexOf(selected) + 1).some(name => hasInline(directives.get(name) ?? []))) modifiers.push('SHADOWED');
      const nonceOrHash = list.some(token => /^'(?:nonce-|sha(?:256|384|512)-)[A-Za-z0-9+/_-]+={0,2}'$/i.test(token));
      const strictDynamic = list.some(token => token.toLowerCase() === "'strict-dynamic'");
      if (declared && nonceOrHash) modifiers.push('NONCE_OR_HASH');
      if (declared && strictDynamic) modifiers.push('STRICT_DYNAMIC');
      for (const modifier of modifiers) if (!context.modifiers.includes(modifier)) context.modifiers.push(modifier);
      if (declared && !nonceOrHash && !strictDynamic) context.effect = 'ALLOWS_UNSAFE_INLINE';
    }
  }
  function result(): MetaCspObservation {
    return { policies, status, frameAncestors, inline: { contexts: metaObserved ? contexts : [], status: inlineStatus } };
  }
  try {
    const elements = document.querySelectorAll<HTMLMetaElement>('meta[http-equiv]');
    inspected = true;
    frameAncestors.status = elements.length > 500 ? 'PARTIAL' : 'COMPLETE';
    if (elements.length > 500) { status = 'PARTIAL'; unknownInline(); }
    for (const element of Array.from(elements).slice(0, 500)) {
      const equiv = element.getAttribute('http-equiv') ?? '';
      const exactCsp = equiv.replace(/[A-Z]/g, character => character.toLowerCase()) === 'content-security-policy';
      if (exactCsp) frameAncestors.metaObserved = true;
      if (equiv.trim().toLowerCase() !== 'content-security-policy') continue;
      metaObserved = true;
      if (policies.length >= 500) { status = 'PARTIAL'; unknownInline(); break; }
      const content = element.getAttribute('content');
      if (exactCsp && content !== null) {
        if (content.length > 65536) frameAncestors.status = 'PARTIAL';
        else for (const raw of content.split(';')) {
          const segment = raw.replace(/^[\t\n\f\r ]+|[\t\n\f\r ]+$/g, '');
          if (!segment || /[^\x00-\x7f]/.test(segment)) continue;
          const name = segment.split(/[\t\n\f\r ]/, 1)[0]!.replace(/[A-Z]/g, character => character.toLowerCase());
          if (name === 'frame-ancestors') frameAncestors.declarationObserved = true;
        }
      }
      if (content === null || /[^\x00-\x7f]/.test(content)) {
        policies.push('UNKNOWN'); status = 'PARTIAL'; unknownInline(); continue;
      }
      // Preserve the legacy SEC-002 projection, including its single-policy parsing.
      const directives = parsePolicy(content);
      const sourceList = directives.get('script-src') ?? directives.get('default-src');
      policies.push(!sourceList ? 'UNKNOWN' : sourceList.some(token => token.toLowerCase() === "'unsafe-eval'") ? 'ALLOWS_UNSAFE_EVAL' : 'BLOCKS_UNSAFE_EVAL');
      if (content.length > 65536 || !document.head?.contains(element)) { unknownInline(); continue; }
      if (!content.trim()) { unknownInline(); continue; }
      const multiplePolicies = content.includes(',');
      for (const policy of content.split(',')) {
        if (inlineCount >= 500) { unknownInline(); break; }
        inlineCount++;
        inspectInline(multiplePolicies ? parsePolicy(policy) : directives);
      }
    }
    return result();
  } catch {
    status = inspected ? 'PARTIAL' : 'UNAVAILABLE';
    frameAncestors.status = inspected ? 'PARTIAL' : 'UNAVAILABLE';
    if (inspected) unknownInline();
    else inlineStatus = 'UNAVAILABLE';
    return result();
  }
}
