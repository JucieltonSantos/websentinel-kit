# Revisão humana — recuperação incremental v1.1.0

**Estado:** APPROVED · **Data:** 2026-12-11. O responsável pelo projeto aprovou explicitamente as referências, recomendações determinísticas, limitações e traduções EN-US/PT-BR, com apoio da revisão técnica do ChatGPT.

## Português brasileiro

Parecer qualitativo separado da avaliação quantitativa congelada:

| Chunk | Parecer humano | Rótulo oficial preservado |
|---|---|---|
| `xss-011-002` | Relevância complementar por mencionar funções de avaliação dinâmica. | não relevante |
| `csp-032-001` | Relevância complementar por abordar restrições de submissão de formulários. | não relevante |
| `csp-007-001` | Sustenta defesa complementar de restrição de destinos; não comprova transmissão HTTP. | relevante |

SEC-015 usa **OWASP Transport Layer Security — Use TLS For All Pages** como referência estática principal. O contrato de recomendação mantém um único link estático; CSP permanece nas referências semânticas e na documentação como defesa complementar. Nenhum contrato foi ampliado para múltiplas referências.

Os rótulos, duas queries, embeddings, rankings e scores foram preservados integralmente. Hit@3 oficial = **100%** nas duas queries; Precision@3 = **1/3** em SEC-002 e **2/3** em SEC-015; média oficial = **50%**. A revisão qualitativa não relabela resultados nem altera retrospectivamente métricas.

A amostra tem somente **duas consultas canônicas fixas**, sem amostra independente de generalização. As métricas medem concordância com os rótulos congelados, não precisão universal, sustentação de todas as recomendações nem eficácia de uma política CSP. Três dos seis hits são oficialmente não relevantes. Similaridade de cosseno não mede confiança do finding. Os trechos complementares não comprovam execução de `eval`, submissão de formulário, transporte HTTP efetivo ou vazamento. Não foram introduzidas consultas alternativas, novo modelo ou reajustes após esta revisão. O registro de congelamento prévio foi herdado; esta revisão não reconstrói a cronologia anterior.

O aceite autoriza concluir T005. A preparação da release v1.1.0 foi autorizada; publicação, commit, push e tags permanecem fora da autorização.

## English

**Human review approved by the project owner on 2026-12-11**, supported by ChatGPT's technical review. References, deterministic recommendations, limitations and EN-US/PT-BR translations are approved.

`xss-011-002` provides complementary relevance about dynamic evaluation functions; `csp-032-001` provides complementary relevance about form-submission restrictions. Their frozen official labels remain non-relevant. `csp-007-001` supports complementary destination restrictions and does not prove HTTP transmission; its official relevant label is unchanged.

SEC-015's main static reference is OWASP Transport Layer Security, “Use TLS For All Pages.” The existing single-reference contract is preserved; CSP remains complementary semantic/documentation guidance.

All frozen labels, queries, vectors, rankings and scores are unchanged. Official Hit@3 is **100%**; mean Precision@3 is **50%** (SEC-002: 1/3; SEC-015: 2/3). Two fixed canonical queries are a small sample without independent generalization evidence. Metrics reflect frozen labels, not universal retrieval quality or proof of vulnerability. Cosine similarity is not finding confidence. No execution, submission, actual HTTP transport or data leakage is established by these references. Qualitative approval does not retrospectively change quantitative results.
