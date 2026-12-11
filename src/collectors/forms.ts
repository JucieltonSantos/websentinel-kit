import { z } from 'zod';

const formTargetSchema = z.strictObject({ scheme: z.enum(['http', 'https']), targetKind: z.enum(['FORM_ACTION', 'SUBMITTER_FORMACTION']) });
export const formObservationSchema = z.strictObject({ targets: z.array(formTargetSchema).max(1000), status: z.enum(['COMPLETE', 'PARTIAL', 'UNAVAILABLE']) });
export type FormObservation = z.infer<typeof formObservationSchema>;

// Serialized by chrome.scripting; only resolved scheme and target category leave the document.
export function inspectForms(): FormObservation {
  const targets: FormObservation['targets'] = [];
  let status: FormObservation['status'] = 'COMPLETE';
  let inspected = false;
  try {
    const forms = document.querySelectorAll<HTMLFormElement>('form');
    const submitters = document.querySelectorAll<HTMLButtonElement | HTMLInputElement>('button, input');
    const formSet = new Set(forms);
    inspected = true;
    if (forms.length > 500 || submitters.length > 1000) status = 'PARTIAL';

    function addTarget(resolvedAction: string, targetKind: FormObservation['targets'][number]['targetKind']) {
      if (targets.length >= 1000) { status = 'PARTIAL'; return; }
      try {
        const url = new URL(resolvedAction, document.baseURI);
        if (url.protocol === 'http:' || url.protocol === 'https:') {
          targets.push({ scheme: url.protocol === 'http:' ? 'http' : 'https', targetKind });
        }
      } catch {
        status = 'PARTIAL';
      }
    }

    for (const form of Array.from(forms).slice(0, 500)) addTarget(form.action, 'FORM_ACTION');
    for (const control of Array.from(submitters).slice(0, 1000)) {
      const tagName = control.tagName.toLowerCase();
      const type = control.type.toLowerCase();
      const isSubmitter = (tagName === 'button' && type === 'submit')
        || (tagName === 'input' && (type === 'submit' || type === 'image'));
      if (!isSubmitter || !control.form || !formSet.has(control.form) || control.getAttribute('formaction') === null) continue;
      addTarget(control.formAction, 'SUBMITTER_FORMACTION');
    }
    return { targets, status };
  } catch {
    return { targets, status: inspected ? 'PARTIAL' : 'UNAVAILABLE' };
  }
}
