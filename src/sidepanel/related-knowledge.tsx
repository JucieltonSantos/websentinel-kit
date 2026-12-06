import React, { useEffect, useState } from 'react';
import { getRelatedKnowledge, type RelatedKnowledge as RelatedState } from '../knowledge/load';
import type { V1RuleId } from '../security/scanner';

export function RelatedKnowledgeContent({ state }: { state: RelatedState | null }) {
  return <section className="related-knowledge" aria-label="Related knowledge">
    <h4>Related knowledge · Semantic retrieval</h4>
    {!state && <p>Loading the packaged local knowledge index…</p>}
    {state?.status === 'UNAVAILABLE' && <p>Related knowledge is unavailable. The deterministic analysis and offline recommendation above remain available.</p>}
    {state?.status === 'AVAILABLE' && <>
      <p>Top 3 by cosine similarity to the fixed rule query. These are retrieved source excerpts, not generated text or a confirmation of the finding.</p>
      {state.hits.map(hit => <article className="knowledge-excerpt" key={hit.chunkId}>
        <h5>{hit.title} · {hit.section}</h5>
        <p className="knowledge-meta">{hit.chunkId} · Cosine similarity {hit.score.toFixed(3)}</p>
        <pre>{hit.text}</pre>
        <p><a href={hit.url} target="_blank" rel="noopener noreferrer">Versioned OWASP source</a></p>
        <p className="knowledge-meta">Revision {hit.revision} · {hit.license} · OWASP Cheat Sheet Series contributors</p>
        {state.expansion?.status === 'AVAILABLE' && state.expansion.contexts.filter(context => context.childChunkIds.includes(hit.chunkId)).map(context => <p key={context.parentChunkId}><a href={`#context-${context.parentChunkId}`}>Original parent context: {context.parentChunkId}</a></p>)}
      </article>)}
      {state.expansion?.status === 'UNAVAILABLE' && <p>Parent context is unavailable. Retrieved excerpts and deterministic guidance remain available.</p>}
      {state.expansion?.status === 'AVAILABLE' && <section className="expanded-contexts" aria-label="Expanded source context for SEC-006">
        <h4>Expanded source context · SEC-006</h4>
        <p>Original parent text, separate from the retrieved excerpts. No similarity score is assigned to this context. Shared parents are shown once.</p>
        <p className="muted"><strong>WebSentinelKit note:</strong> adjacent text restores reading context; it does not establish an explicit statement specific to sessionStorage. Applicability still requires review.</p>
        {state.expansion.contexts.map(context => <article className="knowledge-context" id={`context-${context.parentChunkId}`} key={context.parentChunkId}>
          <h5>{context.title} · {context.section}</h5>
          <p className="knowledge-meta">Parent {context.parentChunkId} · Retrieved children: {context.childChunkIds.join(', ')}</p>
          <pre>{context.text}</pre>
          <p><a href={context.url} target="_blank" rel="noopener noreferrer">Versioned OWASP source</a></p>
          <p className="knowledge-meta">Revision {context.revision} · {context.license} · OWASP Cheat Sheet Series contributors</p>
        </article>)}
      </section>}
      <p className="muted">Relevance varies among the three results. Review the source and its applicability; retrieval does not change severity, confidence or evaluation.</p>
    </>}
  </section>;
}
export function RelatedKnowledge({ ruleId }: { ruleId: V1RuleId }) {
  const [state, setState] = useState<RelatedState | null>(null);
  useEffect(() => {
    let active = true;
    setState(null);
    void getRelatedKnowledge(ruleId).then(value => { if (active) setState(value); });
    return () => { active = false; };
  }, [ruleId]);
  return <RelatedKnowledgeContent state={state} />;
}
