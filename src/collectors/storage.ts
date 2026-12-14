import { z } from 'zod';
import { credentialFields, type CredentialSummary } from '../contracts/scan';

export const storageFactsSchema = z.strictObject({ status: z.enum(['COMPLETE', 'PARTIAL', 'UNAVAILABLE']), jwtLike: z.boolean(), ...credentialFields }).refine(value => value.status !== 'UNAVAILABLE' || !value.jwtLike).refine(value => value.credentialStatus !== 'UNAVAILABLE' || value.credentialClasses.length === 0);
export type StorageFacts = z.infer<typeof storageFactsSchema>;

// Serialized by chrome.scripting: keep all helpers inside this function.
export function inspectStorage(name: 'localStorage' | 'sessionStorage' = 'localStorage'): StorageFacts {
  let found = false;
  let credentialStatus: CredentialSummary['credentialStatus'] = 'COMPLETE';
  const credentialClasses: CredentialSummary['credentialClasses'] = [];
  let credentialInspected = false;
  function result(status: StorageFacts['status']): StorageFacts {
    const order = ['PASSWORD_CANDIDATE', 'API_SECRET_CANDIDATE', 'CLIENT_SECRET_CANDIDATE'];
    credentialClasses.sort((a, b) => order.indexOf(a) - order.indexOf(b));
    return { status, jwtLike: found, credentialStatus, credentialClasses };
  }
  function classify(key: string, raw: string) {
    if (key.length > 256) { credentialStatus = 'PARTIAL'; return; }
    const name = key.replace(/^[\t\n\f\r ]+|[\t\n\f\r ]+$/g, '').replace(/[A-Z]/g, char => char.toLowerCase()).replace(/[_ .-]/g, '');
    let category: CredentialSummary['credentialClasses'][number];
    if (['password', 'passwd', 'userpassword', 'accountpassword'].includes(name)) category = 'PASSWORD_CANDIDATE';
    else if (['apisecret', 'apikey'].includes(name)) category = 'API_SECRET_CANDIDATE';
    else if (name === 'clientsecret') category = 'CLIENT_SECRET_CANDIDATE';
    else return;
    if (raw.length > 4096) { credentialStatus = 'PARTIAL'; return; }
    const value = raw.trim();
    if (!value) return;
    const lower = value.toLowerCase();
    const placeholders = ['null', 'undefined', 'none', 'true', 'false', 'password', 'password123', 'changeme', 'change-me', 'replace-me', 'your-api-key', 'your_api_key', 'your-client-secret', 'your_client_secret', 'example', 'sample', 'dummy', 'test', 'redacted', '[redacted]', '<redacted>'];
    if (placeholders.includes(lower) || /^(?:\*+|[xX]+)$/.test(value)) return;
    if ((value.startsWith('<') && value.endsWith('>')) || (value.startsWith('${') && value.endsWith('}')) || (value.startsWith('{{') && value.endsWith('}}'))) return;
    if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value) || /^(?:pk_|publishable_|public_|anon_)/i.test(value)) return;
    if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return;
    if (/^https?:\/\//i.test(value)) { try { new URL(value); return; } catch { /* Not a recognized public URL. */ } }
    if (value.startsWith('{') || value.startsWith('[')) { credentialStatus = 'PARTIAL'; return; }
    const maximum = category === 'PASSWORD_CANDIDATE' ? 4096 : 256;
    if (value.length > maximum) { credentialStatus = 'PARTIAL'; return; }
    if (category === 'PASSWORD_CANDIDATE') { if (value.length < 8) return; }
    else if (value.length < 20 || !/^[A-Za-z0-9_+/.=~-]+$/.test(value) || !/[A-Za-z]/.test(value) || !/[0-9]/.test(value)) return;
    // Repetition and numeric passwords are not excluded for low entropy.
    if (!credentialClasses.includes(category)) credentialClasses.push(category);
  }
  try {
    const area = name === 'sessionStorage' ? sessionStorage : localStorage;
    const length = area.length;
    const isObject = (part: string): boolean => {
      if (!part || !/^[A-Za-z0-9_-]+$/.test(part) || part.length % 4 === 1) return false;
      try {
        const encoded = part.replace(/-/g, '+').replace(/_/g, '/');
        const binary = atob(encoded.padEnd(Math.ceil(encoded.length / 4) * 4, '='));
        const bytes = Uint8Array.from(binary, char => char.charCodeAt(0));
        const value: unknown = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
        return value !== null && typeof value === 'object' && !Array.isArray(value);
      } catch { return false; }
    };
    for (let i = 0; i < Math.min(length, 1000); i++) {
      const key = area.key(i);
      if (key === null) { credentialStatus = 'PARTIAL'; return result('PARTIAL'); }
      const value = area.getItem(key);
      if (value === null) { credentialStatus = 'PARTIAL'; return result('PARTIAL'); }
      credentialInspected = true;
      const parts = value.split('.');
      const jwtLike = parts.length === 3 && isObject(parts[0] ?? '') && isObject(parts[1] ?? '') && /^[A-Za-z0-9_-]*$/.test(parts[2] ?? '');
      if (jwtLike) found = true;
      else classify(key, value);
    }
    const status = area.length === length && length <= 1000 ? 'COMPLETE' : 'PARTIAL';
    if (status === 'PARTIAL') credentialStatus = 'PARTIAL';
    return result(status);
  } catch {
    credentialStatus = credentialInspected ? 'PARTIAL' : 'UNAVAILABLE';
    return result(found ? 'PARTIAL' : 'UNAVAILABLE');
  }
}
