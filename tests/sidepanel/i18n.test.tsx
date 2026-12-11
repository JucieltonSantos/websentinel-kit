import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import baseline from '../../knowledge/manifest.json';
import supplementalManifest from '../../knowledge/v1.1/manifest.json';
import manifest from '../../knowledge/v1/manifest.json';
import { defaultLocale, diagnostic, dictionaries, localizeText, recommendation } from '../../src/i18n/dictionaries';
import { translateExcerpt } from '../../src/i18n/knowledge';
import { expandParentContexts } from '../../src/knowledge/context';
import { createRetriever, createSupplementalRetriever } from '../../src/knowledge/retrieve';
import { RelatedKnowledgeContent } from '../../src/sidepanel/related-knowledge';
import { Results } from '../../src/sidepanel/results';
import { completeState } from '../fixtures/scan';

describe('local presentation translations', () => {
  it('defaults to English and covers every interface key in both locales', () => {
    expect(defaultLocale).toBe('en-US');
    expect(Object.keys(dictionaries['pt-BR']).sort()).toEqual(Object.keys(dictionaries['en-US']).sort());
    expect(Object.values(dictionaries['pt-BR']).every(value => value.length > 0)).toBe(true);
    expect(dictionaries['en-US'].consentButton).toBe('Authorize and start scan');
    expect(dictionaries['pt-BR'].consentButton).toBe('Autorizar e iniciar análise');
    for (const locale of ['en-US', 'pt-BR'] as const) {
      expect(dictionaries[locale].consentMetadata).toContain(locale === 'en-US' ? 'document identity' : 'identidade do documento');
      expect(dictionaries[locale].consentStorage).toContain('localStorage');
      expect(dictionaries[locale].consentStorage).toContain('sessionStorage');
      expect(dictionaries[locale].consentResources).toContain(locale === 'en-US' ? 'script' : 'scripts');
      expect(dictionaries[locale].consentForms).toContain(locale === 'en-US' ? 'form actions' : 'ações declaradas');
      expect(dictionaries[locale].consentCsp).toContain(locale === 'en-US' ? 'CSP meta' : 'CSP meta');
      expect(dictionaries[locale].consentLocal).toContain(locale === 'en-US' ? 'locally' : 'localmente');
      expect(dictionaries[locale].consentNoExternal).toContain(locale === 'en-US' ? 'not transmitted' : 'não são transmitidos');
      expect(dictionaries[locale].consentClose).toContain(locale === 'en-US' ? 'without authorizing' : 'sem autorizar');
    }
  });
  it('renders the same scan in both languages without mutating the result', () => {
    const state = completeState(); const before = JSON.stringify(state);
    const en = renderToStaticMarkup(<Results state={state} locale="en-US" />);
    const pt = renderToStaticMarkup(<Results state={state} locale="pt-BR" />);
    expect(en).toContain('Potential JWT in localStorage');
    expect(pt).toContain('Possível JWT em localStorage');
    expect(pt).toContain('Recomendação · Determinística offline');
    expect(JSON.stringify(state)).toBe(before);
  });
  it('localizes every rule recommendation and keeps its reference unchanged', () => {
    for (const rule of ['SEC-005', 'SEC-006', 'SEC-009', 'SEC-010', 'SEC-002', 'SEC-015'] as const) {
      const en = recommendation('en-US', rule), pt = recommendation('pt-BR', rule);
      for (const key of ['title', 'risk', 'evidence', 'action', 'limitation'] as const) expect(pt[key]).not.toBe(en[key]);
      expect(pt.url).toBe(en.url);
      expect(pt.source).toBe(en.source);
      if (rule === 'SEC-015') {
        expect(en.source).toBe('OWASP Transport Layer Security');
        expect(en.url).toBe('https://cheatsheetseries.owasp.org/cheatsheets/Transport_Layer_Security_Cheat_Sheet.html#use-tls-for-all-pages');
      }
      expect(localizeText('pt-BR', en.evidence)).toBe(pt.evidence);
      expect(localizeText('pt-BR', en.risk)).toBe(pt.risk);
    }
    expect(diagnostic('pt-BR', 'CONNECTION_LOST')).toBe('Conexão perdida (CONNECTION_LOST)');
  });
  it('shows the original and an explicit fallback without changing references or scores', () => {
    const hit = { sourceId: 'html5', revision: 'unknown', chunkId: 'missing', section: 'Example', score: 0.42, text: 'Original excerpt <script>', title: 'OWASP', url: 'https://github.com/OWASP/CheatSheetSeries/blob/revision/source', license: 'CC-BY-SA-4.0' };
    const before = JSON.stringify(hit);
    const pt = renderToStaticMarkup(<RelatedKnowledgeContent locale="pt-BR" state={{ status: 'AVAILABLE', hits: [hit] }} />);
    expect(pt).toContain(dictionaries['pt-BR'].fallback);
    expect(pt).toContain('Original excerpt &lt;script&gt;');
    expect(pt).toContain('lang="en"');
    expect(pt).toContain('0.420');
    expect(pt).toContain(hit.url);
    expect(JSON.stringify(hit)).toBe(before);
  });
  it('translates all canonical hits and expanded parents only when identity and original hash match', async () => {
    const retrieve = await createRetriever(readFileSync('knowledge/v1/index.json', 'utf8'), manifest);
    for (const rule of ['SEC-005', 'SEC-006', 'SEC-009', 'SEC-010'] as const) {
      const hits = retrieve(rule);
      for (const hit of hits) {
        const translated = await translateExcerpt({ id: hit.chunkId, sourceId: hit.sourceId, revision: hit.revision, text: hit.text });
        expect(translated).not.toBeNull();
        expect(translated).not.toBe(hit.text);
        expect(await translateExcerpt({ id: hit.chunkId, sourceId: hit.sourceId, revision: hit.revision, text: hit.text + ' changed' })).toBeNull();
        expect(await translateExcerpt({ id: hit.chunkId, sourceId: hit.sourceId, revision: 'wrong', text: hit.text })).toBeNull();
        expect(await translateExcerpt({ id: hit.chunkId, sourceId: 'wrong', revision: hit.revision, text: hit.text })).toBeNull();
      }
    }
    const hits = retrieve('SEC-006');
    const parents = await expandParentContexts(hits, readFileSync('knowledge/corpus.json', 'utf8'), { corpusSha256: baseline.artifacts['corpus.json'].sha256, sources: manifest.sources, references: manifest.references });
    for (const parent of parents) expect(await translateExcerpt({ id: parent.parentChunkId, sourceId: parent.sourceId, revision: parent.revision, text: parent.text })).not.toBeNull();
    expect(await translateExcerpt({ id: 'missing', sourceId: 'html5', revision: 'x', text: 'x' })).toBeNull();
  });
  it('translates each supplemental Top-3 excerpt only when source, revision, and hash match', async () => {
    const retrieve = await createSupplementalRetriever(readFileSync('knowledge/v1/index.json', 'utf8'), manifest, readFileSync('knowledge/v1.1/index.json', 'utf8'), supplementalManifest);
    for (const rule of ['SEC-002', 'SEC-015'] as const) {
      for (const hit of retrieve(rule)) {
        const translated = await translateExcerpt({ id: hit.chunkId, sourceId: hit.sourceId, revision: hit.revision, text: hit.text });
        expect(translated).not.toBeNull();
        expect(translated).not.toBe(hit.text);
        expect(await translateExcerpt({ id: hit.chunkId, sourceId: hit.sourceId, revision: hit.revision, text: `${hit.text} changed` })).toBeNull();
      }
    }
  });
});
