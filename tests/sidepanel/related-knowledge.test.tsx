import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import baseline from '../../knowledge/manifest.json';
import supplementalManifest from '../../knowledge/v1.1/manifest.json';
import manifest from '../../knowledge/v1/manifest.json';
import { expandParentContexts } from '../../src/knowledge/context';
import { createRetriever, createSupplementalRetriever } from '../../src/knowledge/retrieve';
import { RelatedKnowledgeContent } from '../../src/sidepanel/related-knowledge';
import { Results } from '../../src/sidepanel/results';
import { completeState } from '../fixtures/scan';

describe('related knowledge UI', () => {
  it('renders actual retrieved excerpts and traceable references as text, separate from recommendations', async () => {
    const retrieve = await createRetriever(readFileSync('knowledge/v1/index.json', 'utf8'), manifest);
    const hits = retrieve('SEC-010');
    const html = renderToStaticMarkup(<RelatedKnowledgeContent state={{ status: 'AVAILABLE', hits }} />);
    expect(html).toContain('Semantic retrieval');
    expect(html).toContain('Top 3 by cosine similarity');
    for (const hit of hits) expect(html).toContain(hit.chunkId);
    expect(html).toContain('Versioned OWASP source');
    expect(html).toContain('CC-BY-SA-4.0');
    expect(html).not.toContain('<script');
    expect(html).toContain('&lt;script');
  });
  it('renders supplemental SEC-002 and SEC-015 hits with revisioned sources in both locales', async () => {
    const retrieve = await createSupplementalRetriever(
      readFileSync('knowledge/v1/index.json', 'utf8'), manifest,
      readFileSync('knowledge/v1.1/index.json', 'utf8'), supplementalManifest,
    );
    for (const ruleId of ['SEC-002', 'SEC-015'] as const) {
      const hits = retrieve(ruleId);
      const en = renderToStaticMarkup(<RelatedKnowledgeContent state={{ status: 'AVAILABLE', hits }} locale="en-US" />);
      const pt = renderToStaticMarkup(<RelatedKnowledgeContent state={{ status: 'AVAILABLE', hits }} locale="pt-BR" />);
      expect(hits).toHaveLength(3);
      expect(en).toContain('Top 3 by cosine similarity');
      expect(en).toContain('Versioned OWASP source');
      expect(en).toContain('CC-BY-SA-4.0');
      expect(pt).toContain('Três resultados por similaridade de cosseno');
      expect(pt).toContain('Tradução ausente ou incompatível; exibindo o texto original em inglês.');
      for (const hit of hits) { expect(en).toContain(hit.chunkId); expect(en).toContain(hit.url); }
    }
  });
  it('keeps the scanner result and deterministic guidance intact when retrieval is unavailable', () => {
    const state = completeState();
    const before = JSON.stringify(state);
    const guidance = renderToStaticMarkup(<Results state={state} />);
    const fallback = renderToStaticMarkup(<RelatedKnowledgeContent state={{ status: 'UNAVAILABLE', hits: [] }} />);
    expect(fallback).toContain('deterministic analysis and offline recommendation above remain available');
    expect(guidance).toContain('Offline deterministic');
    expect(guidance).toContain('MEDIUM SEVERITY');
    expect(JSON.stringify(state)).toBe(before);
  });
  it('separates complete parent text from the three unchanged scored excerpts and deduplicates context', async () => {
    const hits = (await createRetriever(readFileSync('knowledge/v1/index.json', 'utf8'), manifest))('SEC-006');
    const contexts = await expandParentContexts(hits, readFileSync('knowledge/corpus.json', 'utf8'), { corpusSha256: baseline.artifacts['corpus.json'].sha256, sources: manifest.sources, references: manifest.references });
    const state = completeState(); const original = JSON.stringify(state);
    const guidance = renderToStaticMarkup(<Results state={state} />);
    const html = renderToStaticMarkup(<RelatedKnowledgeContent state={{ status: 'AVAILABLE', hits, expansion: { status: 'AVAILABLE', contexts } }} />);
    expect(html.match(/class="knowledge-excerpt"/g)).toHaveLength(3);
    expect(html.match(/class="knowledge-context"/g)).toHaveLength(2);
    expect(html).toContain('Original parent text');
    expect(html).toContain('No similarity score is assigned to this context');
    expect(html).toContain('WebSentinelKit note');
    expect(html).toContain('steal all the data in these objects');
    expect(html).toContain('CC-BY-SA-4.0');
    expect(guidance).toContain('Offline deterministic');
    expect(JSON.stringify(state)).toBe(original);
  });
  it('renders parent-context fallback without removing the real hits or deterministic recommendation', async () => {
    const hits = (await createRetriever(readFileSync('knowledge/v1/index.json', 'utf8'), manifest))('SEC-006');
    const state = completeState(); const original = JSON.stringify(state);
    const html = renderToStaticMarkup(<RelatedKnowledgeContent state={{ status: 'AVAILABLE', hits, expansion: { status: 'UNAVAILABLE', contexts: [] } }} />);
    expect(html).toContain('Parent context is unavailable');
    for (const hit of hits) expect(html).toContain(hit.chunkId);
    expect(renderToStaticMarkup(<Results state={state} />)).toContain('Offline deterministic');
    expect(JSON.stringify(state)).toBe(original);
  });
});
