import { useEffect, useState } from 'react';
import { dictionaries, type Locale } from '../i18n/dictionaries';
import { translateExcerpt } from '../i18n/knowledge';
import { getRelatedKnowledge, type RelatedKnowledge as RelatedState } from '../knowledge/load';
import type { RetrievableRuleId } from '../knowledge/retrieve';

function ExcerptText({ id, sourceId, revision, text, locale }: { id: string; sourceId: string; revision: string; text: string; locale: Locale }) {
  const [translation, setTranslation] = useState<string | null>(null);
  const [original, setOriginal] = useState(false);
  useEffect(() => {
    let active = true;
    setTranslation(null); setOriginal(false);
    if (locale === 'pt-BR') void translateExcerpt({ id, sourceId, revision, text }).then(value => { if (active) setTranslation(value); });
    return () => { active = false; };
  }, [id, sourceId, revision, text, locale]);
  const t = dictionaries[locale];
  return <>
    {locale === 'pt-BR' && <p className="knowledge-meta">{translation ? (original ? t.original : t.translated) : t.fallback}</p>}
    <pre lang={locale === 'pt-BR' && translation && !original ? 'pt-BR' : 'en'}>{locale === 'pt-BR' && translation && !original ? translation : text}</pre>
    {locale === 'pt-BR' && translation && <button type="button" className="text-toggle" onClick={() => setOriginal(!original)}>{original ? t.showTranslation : t.showOriginal}</button>}
  </>;
}

export function RelatedKnowledgeContent({ state, locale = 'en-US' }: { state: RelatedState | null; locale?: Locale }) {
  const t = dictionaries[locale];
  return <section className="related-knowledge" aria-label={t.related}>
    <h4>{t.related}</h4>
    {!state && <p>{t.loading}</p>}
    {state?.status === 'UNAVAILABLE' && <p>{t.relatedUnavailable}</p>}
    {state?.status === 'AVAILABLE' && <>
      <p>{t.top}</p>
      {state.hits.map(hit => <article className="knowledge-excerpt" key={hit.chunkId}>
        <h5>{hit.title} · {hit.section}</h5>
        <p className="knowledge-meta">{hit.chunkId} · {t.cosine} {hit.score.toFixed(3)}</p>
        <ExcerptText id={hit.chunkId} sourceId={hit.sourceId} revision={hit.revision} text={hit.text} locale={locale} />
        <p><a href={hit.url} target="_blank" rel="noopener noreferrer">{t.source}</a></p>
        <p className="knowledge-meta">{t.revision} {hit.revision} · {hit.license} · OWASP Cheat Sheet Series contributors</p>
        {state.expansion?.status === 'AVAILABLE' && state.expansion.contexts.filter(context => context.childChunkIds.includes(hit.chunkId)).map(context => <p key={context.parentChunkId}><a href={`#context-${context.parentChunkId}`}>{t.parentLink}: {context.parentChunkId}</a></p>)}
      </article>)}
      {state.expansion?.status === 'UNAVAILABLE' && <p>{t.parentUnavailable}</p>}
      {state.expansion?.status === 'AVAILABLE' && <section className="expanded-contexts" aria-label={t.expanded}>
        <h4>{t.expanded}</h4><p>{t.parentDescription}</p>
        <p className="muted"><strong>{t.note}</strong> {t.parentNote}</p>
        {state.expansion.contexts.map(context => <article className="knowledge-context" id={`context-${context.parentChunkId}`} key={context.parentChunkId}>
          <h5>{context.title} · {context.section}</h5>
          <p className="knowledge-meta">{t.parent} {context.parentChunkId} · {t.children}: {context.childChunkIds.join(', ')}</p>
          <ExcerptText id={context.parentChunkId} sourceId={context.sourceId} revision={context.revision} text={context.text} locale={locale} />
          <p><a href={context.url} target="_blank" rel="noopener noreferrer">{t.source}</a></p>
          <p className="knowledge-meta">{t.revision} {context.revision} · {context.license} · OWASP Cheat Sheet Series contributors</p>
        </article>)}
      </section>}
      <p className="muted">{t.relevance}</p>
    </>}
  </section>;
}
export function RelatedKnowledge({ ruleId, locale = 'en-US' }: { ruleId: RetrievableRuleId; locale?: Locale }) {
  const [state, setState] = useState<RelatedState | null>(null);
  useEffect(() => {
    let active = true;
    setState(null);
    void getRelatedKnowledge(ruleId).then(value => { if (active) setState(value); });
    return () => { active = false; };
  }, [ruleId]);
  return <RelatedKnowledgeContent state={state} locale={locale} />;
}
