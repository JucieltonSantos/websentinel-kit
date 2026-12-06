import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { createRetriever } from '../../src/knowledge/retrieve';
import manifest from '../../knowledge/v1/manifest.json';
import { RelatedKnowledgeContent } from '../../src/sidepanel/related-knowledge';
import { Results } from '../../src/sidepanel/results';
import { completeState } from '../fixtures/scan';
import { expandParentContexts } from '../../src/knowledge/context';
import baseline from '../../knowledge/manifest.json';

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
