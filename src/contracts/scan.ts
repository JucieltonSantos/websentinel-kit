import { z } from 'zod';

export const idSchema = z.uuid();
// Chromium uses a nonzero 128-bit hex token for native document identifiers.
export const documentIdSchema = z.union([idSchema, z.string().regex(/^[0-9a-fA-F]{32}$/).refine(value => !/^0{32}$/.test(value))]);
export const sourceSchema = z.enum(['header', 'meta', 'storage', 'cookie', 'resource', 'form']);
export const phaseSchema = z.enum(['IDLE', 'WAITING_PERMISSION', 'WAITING_RESPONSE_OR_RELOAD', 'COLLECTING', 'EVALUATING', 'COMPLETED', 'INTERRUPTED']);
const boundedText = z.string().min(1).max(160).regex(/^[a-zA-Z0-9 .,;:()_-]+$/);
const originSchema = z.url().refine(value => {
  try { const url = new URL(value); return ['http:', 'https:'].includes(url.protocol) && value === url.origin; } catch { return false; }
});
export const coverageSchema = z.strictObject({ source: sourceSchema, status: z.enum(['COMPLETE', 'PARTIAL', 'UNAVAILABLE']), reason: boundedText, limits: z.array(boundedText).max(1000) });
export const scanContextSchema = z.strictObject({ scanId: idSchema, tabId: z.number().int().nonnegative(), frameId: z.literal(0), documentId: documentIdSchema.optional(), navigationId: idSchema, origin: originSchema.optional(), startedAt: z.iso.datetime(), phase: phaseSchema }).superRefine((value, ctx) => {
  if (['COLLECTING', 'EVALUATING', 'COMPLETED'].includes(value.phase) && !value.documentId) ctx.addIssue({ code: 'custom', message: 'Confirmed document required' });
});
export const frameAncestorFields = { metaObserved: z.boolean(), declarationObserved: z.boolean(), status: z.enum(['COMPLETE', 'PARTIAL', 'UNAVAILABLE']) };
export const frameAncestorSummarySchema = z.strictObject(frameAncestorFields).refine(value => (!value.declarationObserved || value.metaObserved) && (value.status !== 'UNAVAILABLE' || (!value.metaObserved && !value.declarationObserved)));
export const sriValidationFields = { applicableObserved: z.boolean(), invalidObserved: z.boolean(), status: z.enum(['COMPLETE', 'PARTIAL', 'UNAVAILABLE']) };
export const sriValidationSummarySchema = z.strictObject(sriValidationFields).refine(value => (!value.invalidObserved || value.applicableObserved) && (value.status !== 'UNAVAILABLE' || (!value.applicableObserved && !value.invalidObserved)));
export type FrameAncestorSummary = z.infer<typeof frameAncestorSummarySchema>;
export type SRIValidationSummary = z.infer<typeof sriValidationSummarySchema>;
export const credentialClassSchema = z.enum(['PASSWORD_CANDIDATE', 'API_SECRET_CANDIDATE', 'CLIENT_SECRET_CANDIDATE']);
export const credentialFields = {
  credentialClasses: z.array(credentialClassSchema).max(3).refine(items => new Set(items).size === items.length),
  credentialStatus: z.enum(['COMPLETE', 'PARTIAL', 'UNAVAILABLE']),
};
export const credentialSummarySchema = z.strictObject(credentialFields).refine(value => value.credentialStatus !== 'UNAVAILABLE' || value.credentialClasses.length === 0);
export const inlineContextFields = {
  context: z.enum(['SCRIPT_ELEMENT', 'SCRIPT_ATTRIBUTE']), declarationObserved: z.boolean(),
  effect: z.enum(['ALLOWS_UNSAFE_INLINE', 'NO_EFFECTIVE_UNSAFE_INLINE', 'UNKNOWN']),
  modifiers: z.array(z.enum(['SHADOWED', 'NONCE_OR_HASH', 'STRICT_DYNAMIC'])).max(3).refine(items => new Set(items).size === items.length),
};
export const inlineContextSchema = z.strictObject(inlineContextFields).refine(value => value.effect !== 'ALLOWS_UNSAFE_INLINE' || value.declarationObserved);
export const inlineObservationSchema = z.strictObject({
  contexts: z.array(inlineContextSchema).max(2).refine(items => new Set(items.map(item => item.context)).size === items.length),
  status: z.enum(['COMPLETE', 'PARTIAL', 'UNAVAILABLE']),
}).refine(value => value.status !== 'UNAVAILABLE' || value.contexts.length === 0);
export type InlineContext = z.infer<typeof inlineContextSchema>;
export type InlineObservation = z.infer<typeof inlineObservationSchema>;
export type CredentialSummary = z.infer<typeof credentialSummarySchema>;
// Older sanitized evidence remains readable; missing summaries never imply a clean new rule.
export const storageEvidenceFactsSchema = z.strictObject({
  area: z.enum(['localStorage', 'sessionStorage']), jwtLike: z.boolean(),
  credentialClasses: credentialFields.credentialClasses.optional(), credentialStatus: credentialFields.credentialStatus.optional(),
}).refine(value => (value.credentialClasses === undefined) === (value.credentialStatus === undefined))
  .refine(value => value.credentialStatus !== 'UNAVAILABLE' || value.credentialClasses?.length === 0);
const policy = z.enum(['ALLOWS_UNSAFE_EVAL', 'BLOCKS_UNSAFE_EVAL', 'UNRESTRICTED', 'UNKNOWN']);
const evidenceBase = { evidenceId: idSchema, scanId: idSchema, documentId: documentIdSchema, observedAt: z.iso.datetime(), limitations: z.array(boundedText).max(1000) };
export const evidenceSchema = z.discriminatedUnion('kind', [
  z.strictObject({ ...evidenceBase, kind: z.literal('csp-frame-ancestors'), source: z.literal('meta'), facts: frameAncestorSummarySchema }),
  z.strictObject({ ...evidenceBase, kind: z.literal('sri-validation'), source: z.literal('resource'), facts: sriValidationSummarySchema }),
  z.strictObject({ ...evidenceBase, kind: z.literal('csp-inline'), source: z.literal('meta'), facts: inlineContextSchema }),
  z.strictObject({ ...evidenceBase, kind: z.literal('storage'), source: z.literal('storage'), facts: storageEvidenceFactsSchema }),
  z.strictObject({ ...evidenceBase, kind: z.literal('cookie'), source: z.literal('cookie'), facts: z.strictObject({ candidate: z.boolean(), httpOnly: z.boolean(), secure: z.boolean() }) }),
  z.strictObject({ ...evidenceBase, kind: z.literal('header'), source: z.literal('header'), facts: z.discriminatedUnion('header', [
    z.strictObject({ header: z.literal('csp'), present: z.boolean(), scriptPolicy: policy.optional(), frameAncestors: z.enum(['RESTRICTED', 'UNRESTRICTED', 'UNKNOWN']).optional() }).refine(value => value.present || (value.scriptPolicy === undefined && value.frameAncestors === undefined)),
    z.strictObject({ header: z.literal('hsts'), present: z.boolean(), hstsEffective: z.boolean().optional() }).refine(value => value.present || value.hstsEffective !== true),
    z.strictObject({ header: z.literal('xfo'), present: z.boolean(), xfoRestricts: z.boolean().optional() }).refine(value => value.present || value.xfoRestricts !== true),
  ]) }),
  z.strictObject({ ...evidenceBase, kind: z.literal('meta'), source: z.literal('meta'), facts: z.strictObject({ cspPresent: z.boolean(), scriptPolicy: policy.optional() }).refine(value => value.cspPresent || value.scriptPolicy === undefined) }),
  z.strictObject({ ...evidenceBase, kind: z.literal('resource'), source: z.literal('resource'), facts: z.strictObject({ scheme: z.enum(['http', 'https']), external: z.boolean(), hasIntegrity: z.boolean().optional(), state: z.enum(['REFERENCED', 'ATTEMPTED', 'LOADED', 'BLOCKED', 'UPGRADED', 'UNKNOWN']) }) }),
  z.strictObject({ ...evidenceBase, kind: z.literal('form'), source: z.literal('form'), facts: z.strictObject({ scheme: z.enum(['http', 'https']), targetKind: z.enum(['FORM_ACTION', 'SUBMITTER_FORMACTION']) }) }),
]);
export const ruleIdSchema = z.enum(['SEC-001','SEC-002','SEC-003','SEC-004','SEC-005','SEC-006','SEC-007','SEC-008','SEC-009','SEC-010','SEC-011','SEC-012','SEC-013','SEC-014','SEC-015']);
export const ruleEvaluationSchema = z.strictObject({ ruleId: ruleIdSchema, scanId: idSchema, status: z.enum(['PASSED', 'FAILED', 'NOT_APPLICABLE', 'NOT_EVALUATED']), evidenceIds: z.array(idSchema).max(1000), coverage: coverageSchema, reason: boundedText, findingIds: z.array(idSchema).max(1000) }).superRefine((value, ctx) => {
  if (value.status === 'FAILED' && (!value.evidenceIds.length || !value.findingIds.length)) ctx.addIssue({ code: 'custom', message: 'Failed requires evidence and findings' });
  if (value.status !== 'FAILED' && value.findingIds.length) ctx.addIssue({ code: 'custom', message: 'Only failed evaluations have findings' });
  if (value.status === 'PASSED' && value.coverage.status !== 'COMPLETE') ctx.addIssue({ code: 'custom', message: 'Passed requires complete coverage' });
});
export type ScanContext = z.infer<typeof scanContextSchema>;
export type Evidence = z.infer<typeof evidenceSchema>;
export type Coverage = z.infer<typeof coverageSchema>;
export type RuleEvaluation = z.infer<typeof ruleEvaluationSchema>;
export const validateScanContext = (input: unknown): boolean => scanContextSchema.safeParse(input).success;
export const validateEvidence = (input: unknown): boolean => evidenceSchema.safeParse(input).success;
export const validateCoverage = (input: unknown): boolean => coverageSchema.safeParse(input).success;
export const validateRuleEvaluation = (input: unknown): boolean => ruleEvaluationSchema.safeParse(input).success;
const transitions: Record<z.infer<typeof phaseSchema>, readonly z.infer<typeof phaseSchema>[]> = { IDLE: ['WAITING_PERMISSION'], WAITING_PERMISSION: ['WAITING_RESPONSE_OR_RELOAD', 'INTERRUPTED'], WAITING_RESPONSE_OR_RELOAD: ['COLLECTING', 'INTERRUPTED'], COLLECTING: ['EVALUATING', 'INTERRUPTED'], EVALUATING: ['COMPLETED', 'INTERRUPTED'], COMPLETED: [], INTERRUPTED: [] };
export function canTransition(from: string, to: string): boolean { const a = phaseSchema.safeParse(from); const b = phaseSchema.safeParse(to); return a.success && b.success && transitions[a.data].includes(b.data); }
