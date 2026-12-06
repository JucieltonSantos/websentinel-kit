import { z } from 'zod';
import { scanResultSchema, validateScanResult } from '../contracts/results';
import { evidenceSchema } from '../contracts/scan';

const panelStateSchema = z.discriminatedUnion('phase', [
  z.strictObject({ phase: z.literal('IDLE') }),
  z.strictObject({ phase: z.literal('SCANNING') }),
  z.strictObject({ phase: z.literal('COMPLETE'), result: scanResultSchema, evidence: z.array(evidenceSchema).max(1000) }).refine(value => value.result.status === 'COMPLETED' && validateScanResult(value.result, value.evidence)),
  z.strictObject({ phase: z.literal('INTERRUPTED'), reason: z.enum(['NAVIGATION', 'TAB_CHANGED', 'TAB_CLOSED', 'PERMISSION_REMOVED', 'NEW_SCAN', 'CONNECTION_LOST']) }),
  z.strictObject({ phase: z.literal('ERROR'), reason: z.enum(['TAB', 'FRAME_BEFORE', 'EXECUTION', 'RESULT_IDENTITY', 'OBSERVATION', 'FRAME_AFTER', 'EVIDENCE', 'MESSAGE']) }),
]);
export type PanelState = z.infer<typeof panelStateSchema>;
export type CompleteState = Extract<PanelState, { phase: 'COMPLETE' }>;

export function parsePanelState(value: unknown): PanelState | null {
  try {
    const serialized = JSON.stringify(value);
    if (!serialized || new TextEncoder().encode(serialized).byteLength > 1024 * 1024) return null;
    const parsed = panelStateSchema.safeParse(value);
    return parsed.success ? parsed.data : null;
  } catch { return null; }
}
export function isPanelSender(sender: { id?: string; url?: string } | undefined, extensionId: string): boolean {
  return sender?.id === extensionId && sender.url === `chrome-extension://${extensionId}/sidepanel.html`;
}
