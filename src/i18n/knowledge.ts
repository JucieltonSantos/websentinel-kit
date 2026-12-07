import translations from './owasp-pt.json';
import { sha256 } from '../knowledge/retrieve';

type Excerpt = { id: string; sourceId: string; revision: string; text: string };
// Translations are adaptations of the identified OWASP sources under CC-BY-SA-4.0.
export async function translateExcerpt(excerpt: Excerpt): Promise<string | null> {
  const entry = (translations as Record<string, { sourceId: string; revision: string; hash: string; text: string }>)[excerpt.id];
  if (!entry || entry.sourceId !== excerpt.sourceId || entry.revision !== excerpt.revision || await sha256(excerpt.text) !== entry.hash) return null;
  return entry.text;
}
