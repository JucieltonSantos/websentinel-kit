import { z } from 'zod';
import { evidenceSchema, type Evidence } from '../contracts/scan';

const inputSchema = z.object({
  evidenceId: z.string(), scanId: z.string(), documentId: z.string(), observedAt: z.string(),
  kind: z.literal('storage'), source: z.literal('storage'),
  facts: z.object({ area: z.literal('localStorage'), jwtLike: z.boolean() }),
});

export function sanitizeEvidence(input: unknown): Evidence | null {
  const parsed = inputSchema.safeParse(input);
  if (!parsed.success) return null;
  const value = parsed.data;
  const result = evidenceSchema.safeParse({ ...value, limitations: [] });
  return result.success ? result.data : null;
}
