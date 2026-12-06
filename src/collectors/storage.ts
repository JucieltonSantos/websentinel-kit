import { z } from 'zod';

export const storageFactsSchema = z.strictObject({ status: z.enum(['COMPLETE', 'PARTIAL', 'UNAVAILABLE']), jwtLike: z.boolean() }).refine(value => value.status !== 'UNAVAILABLE' || !value.jwtLike);
export type StorageFacts = z.infer<typeof storageFactsSchema>;

// Serialized by chrome.scripting: keep all helpers inside this function.
export function inspectStorage(name: 'localStorage' | 'sessionStorage' = 'localStorage'): StorageFacts {
  let found = false;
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
      if (key === null) return { status: 'PARTIAL', jwtLike: found };
      const value = area.getItem(key);
      if (value === null) return { status: 'PARTIAL', jwtLike: found };
      const parts = value.split('.');
      if (parts.length === 3 && isObject(parts[0] ?? '') && isObject(parts[1] ?? '') && /^[A-Za-z0-9_-]*$/.test(parts[2] ?? '')) found = true;
    }
    return { status: area.length === length && length <= 1000 ? 'COMPLETE' : 'PARTIAL', jwtLike: found };
  } catch { return { status: found ? 'PARTIAL' : 'UNAVAILABLE', jwtLike: found }; }
}
