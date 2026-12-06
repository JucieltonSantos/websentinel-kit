import { z } from 'zod';

export const partialResultSchema = z.discriminatedUnion('phase', [
  z.strictObject({ phase: z.literal('IDLE') }),
  z.strictObject({ phase: z.literal('SCANNING') }),
  z.strictObject({ phase: z.literal('COMPLETE'), evaluation: z.enum(['FAILED', 'PASSED', 'NOT_EVALUATED']), coverage: z.enum(['COMPLETE', 'PARTIAL', 'UNAVAILABLE']) }),
  z.strictObject({ phase: z.literal('INTERRUPTED'), reason: z.enum(['NAVIGATION', 'TAB_CHANGED', 'TAB_CLOSED', 'PERMISSION_REMOVED', 'NEW_SCAN', 'CONNECTION_LOST']) }),
  z.strictObject({ phase: z.literal('ERROR'), reason: z.enum(['TAB', 'FRAME_BEFORE', 'EXECUTION', 'RESULT_IDENTITY', 'OBSERVATION', 'FRAME_AFTER', 'EVIDENCE', 'MESSAGE']) }),
]);
export type PartialResult = z.infer<typeof partialResultSchema>;

export function isPanelSender(sender: { id?: string; url?: string } | undefined, extensionId: string): boolean {
  return sender?.id === extensionId && sender.url === `chrome-extension://${extensionId}/sidepanel.html`;
}
