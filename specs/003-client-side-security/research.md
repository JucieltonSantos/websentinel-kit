# Decisões e relevância pré-ranking — v1.2.0

**Data**: 2026-12-12 | **Estado**: decisões propostas; nenhum vetor/ranking novo produzido.

## Decisões incrementais

| Decisão | Fundamentação | Alternativa rejeitada |
|---|---|---|
| Interpretar contexto e efeito na origem | Coletores retornam hoje apenas estado unsafe-eval e booleano JWT; contratos adicionais são necessários | Transportar política/chaves/valores para parser central viola privacidade |
| Reusar leitura/parser e detector JWT | Mesmas fontes e limites; evitar mudança semântica das seis regras antigas | Novo coletor independente ou refatoração arquitetural desnecessários |
| Três classes por chave e valor | Modelo de ameaça: scripts da origem podem ler credenciais persistidas/transitórias | Entropia isolada, substring genérica e nome isolado aumentam falsos positivos |
| Uma avaliação/finding por regra | Scanner já agrega positivos | Finding por chave expõe identidade e duplica ocorrências |
| Cobertura nova independente | Limite de nova heurística não torna JWT/unsafe-eval desconhecido | Compartilhar a cobertura nova com regras antigas altera resultados históricos |
| Overlay v1.2 apenas para novas regras | Rotas atuais usam 193 chunks para quatro regras e 194 para SEC-002/015 | Reindexar tudo pode alterar rankings/scores históricos |

A semântica de neutralização foi conferida na [CSP3, revisão de 08/12/2026](https://www.w3.org/TR/2026/WD-CSP3-20261208/#allow-all-inline). O plano adota essa referência de interpretação e validação, sem adicioná-la ao corpus OWASP nem trocar fontes congeladas. Não há desconhecimento que justifique spike técnico nesta etapa.

## Verificação textual dos 194 chunks

Leitura local dos textos/IDs, sem usar scores: knowledge/v1/index.json contém 193 chunks; knowledge/v1.1/index.json contém um chunk TLS. Fontes CSP e HTML5 abaixo estão fixadas na revisão f9bd7a92563e79f8e2e5c5da727ca0929fe4cd89. Índices, textos e vetores permanecem intactos.

| Regra | Chunks existentes examinados que sustentam recomendações | Conclusão delimitada |
|---|---|---|
| SEC-013 | csp-004-001 (restrição inline), csp-018-001 (nonces), csp-020-001/002 (hashes), csp-022-001 (strict-dynamic), csp-024-003/004 (diretivas/fallback), csp-028-001 (unsafe-inline), csp-035-001/002 (scripts externos e addEventListener) | Há suporte para remover autorização ampla e explicar alternativas; a tabela unsafe-inline isolada não explica neutralização. A interpretação precisa se apoia no contrato CSP3, sem atribuir toda essa semântica a um chunk genérico |
| SEC-014 | html5-006-001/002 (armazenamento sensível, acesso por scripts, limites de sessionStorage), html5-006-003 (visibilidade compartilhada na origem) | Há suporte ao risco e à minimização de dados; nenhum trecho demonstra validade de credencial nem aprova os limiares heurísticos |

Não demonstrada lacuna para as recomendações propostas; planejar zero novos chunks. Não usar chunk de IndexedDB como se provasse comportamento de Web Storage. Não afirmar aprovação humana ou suficiência do futuro top-3 com base nesta consulta textual.

## Protocolo de relevância definido antes dos rankings novos

1. Um chunk é relevante se seu próprio texto sustenta diretamente interpretação da condição ou remediação indicada. Associação à mesma fonte, correspondência lexical ou contexto geral sobre XSS não basta. Contexto pai pode explicar um trecho, mas não torna retroativamente relevante um filho sem suporte.
2. SEC-013: suporte direto para significado de unsafe-inline, alternativas por nonce/hash, contexto de diretivas de scripts/fallback ou remoção/refatoração de inline. Trecho sobre unsafe-eval exclusivamente, estilo exclusivamente ou XSS genérico é não relevante.
3. SEC-014: suporte direto para dados sensíveis em Web Storage, acesso por JavaScript, minimização/retenção ou visibilidade na origem. Trechos exclusivos de IndexedDB, cookies, API servidor ou armazenamento sem relação com a condição não são relevantes.
4. Rótulos iniciais propostos para SEC-013: csp-004-001, csp-018-001, csp-020-001, csp-020-002, csp-022-001, csp-024-003, csp-024-004, csp-028-001, csp-035-001, csp-035-002. Para SEC-014: html5-006-001, html5-006-002, html5-006-003. Demais chunks não relevantes por padrão neste protocolo. IDs/revisão devem ser conferidos e congelados com hash em knowledge/v1.2/relevance.json antes de gerar embeddings ou observar top-3 em T005.
5. Queries exatas são as duas de plan.md. Não criar queries alternativas, procurar a que melhora score nem ajustar rótulos após rankings.
6. Hit@3 = 1 se algum dos três primeiros for relevante; Precision@3 = relevantes nos três primeiros / 3. Gate: Hit@3 = 1 em cada regra, Precision@3 média ≥ 0,5; registrar também precisão individual. Aplicar cosseno, desempate por chunkId e configuração existentes.
7. Revisão humana: responsável identificado, data, query, IDs/revisões/hashes, julgamento de cada top-3, limites e adequação do texto EN/PT, decisão de aprovação/rejeição e motivo. Score alto não prova sustentação. Registrar em knowledge/v1.2/REVIEW.md, inicialmente PENDING.
8. Comparar os seis top-3/ordem/scores aos evaluation.json de v1 e v1.1; preservar seus bytes/vetores/queries e rotas. Modelo local ausente bloqueia geração, sem download implícito. Falha métrica/revisão bloqueia aceitação de T005, sem enfraquecer critérios; evidência de lacuna é textual, não score baixo.

## Pendências

Aprovação do plano e depois revisão humana de T005. Disponibilidade do runtime/pesos offline não foi validada agora; isso é gate futuro, não bloqueio técnico comprovado. Nenhuma dependência, fonte, peso ou embedding adicionado.
