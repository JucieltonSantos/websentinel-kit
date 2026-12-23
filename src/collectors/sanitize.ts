import { z } from 'zod';
import { evidenceSchema, credentialFields, inlineContextFields, frameAncestorFields, sriValidationFields, type Evidence } from '../contracts/scan';

const base = { evidenceId: z.string(), scanId: z.string(), documentId: z.string(), observedAt: z.string() };
const inputSchema = z.discriminatedUnion('kind', [
  z.object({ ...base, kind: z.literal('csp-frame-ancestors'), source: z.literal('meta'), facts: z.object(frameAncestorFields) }),
  z.object({ ...base, kind: z.literal('sri-validation'), source: z.literal('resource'), facts: z.object(sriValidationFields) }),
  z.object({ ...base, kind: z.literal('csp-inline'), source: z.literal('meta'), facts: z.object(inlineContextFields) }),
  z.object({ ...base, kind: z.literal('storage'), source: z.literal('storage'), facts: z.object({ area: z.enum(['localStorage', 'sessionStorage']), jwtLike: z.boolean(), credentialClasses: credentialFields.credentialClasses.optional(), credentialStatus: credentialFields.credentialStatus.optional() }) }),
  z.object({ ...base, kind: z.literal('resource'), source: z.literal('resource'), facts: z.object({ scheme: z.enum(['http', 'https']), external: z.boolean(), hasIntegrity: z.boolean().optional(), state: z.literal('REFERENCED') }) }),
  z.object({ ...base, kind: z.literal('form'), source: z.literal('form'), facts: z.object({ scheme: z.enum(['http', 'https']), targetKind: z.enum(['FORM_ACTION', 'SUBMITTER_FORMACTION']) }) }),
  z.object({ ...base, kind: z.literal('meta'), source: z.literal('meta'), facts: z.object({ cspPresent: z.boolean(), scriptPolicy: z.enum(['ALLOWS_UNSAFE_EVAL', 'BLOCKS_UNSAFE_EVAL', 'UNRESTRICTED', 'UNKNOWN']).optional() }) }),
]);

export function sanitizeEvidence(input: unknown): Evidence | null {
  const parsed = inputSchema.safeParse(input);
  if (!parsed.success) return null;
  const result = evidenceSchema.safeParse({ ...parsed.data, limitations: [] });
  return result.success ? result.data : null;
}
