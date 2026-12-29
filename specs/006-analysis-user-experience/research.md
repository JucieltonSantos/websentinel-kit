# Pesquisa e decisões — experiência da análise

**Data:** 2026-12-28. Pesquisa exclusivamente local; nenhuma implementação ou execução de suíte.

| Decisão | Fundamentação no repositório | Alternativas consideradas |
|---|---|---|
| Projeção pura de CompleteState | protocol.ts valida dez avaliações/associações; results.tsx já recebe resultado/evidência | Alterar ScanResult/worker: desnecessário e fora do escopo |
| Contadores independentes | result.evaluations e result.findings têm semânticas distintas; NOT_EVALUATED/NOT_APPLICABLE não são PASSED | Derivar achados de FAILED ou score global: induz interpretação incorreta |
| Gráfico CSS por severidade | Contrato atual aceita somente MEDIUM/LOW; tema já possui cores correspondentes | Biblioteca: vedada; gráfico por status: manter estados como indicadores distintos |
| Cards por ruleId | Evaluation.findingIds relaciona achados; EvidenceSummary/FindingCard já exibem conteúdo sanitizado | Lista de avaliações e lista longa de achados duplicam rolagem |
| Montagem estável de painéis/cards | RelatedKnowledge usa efeito por ruleId; load.ts guarda retriever/índice, mas executa retrieval a cada chamada | Desmontar ao filtrar ou montar ao expandir repetiria/acionaria retrieval por interação |
| UI separada de ViewState | view-state.ts rejeita replay e mantém snapshot apenas em CONNECTION_LOST; main.tsx descarta snapshot em mudanças | Reescrever invalidação ou chavear por origem arrisca misturar documentos |
| Details/summary controlado | HTML nativo, sem dependência; estado por ruleId sobrevive a idioma | Biblioteca de accordions: vedada; open não controlado dificulta expansão exclusiva/coletiva |
| Vitest puro/SSR e Chrome para interação | vitest.config.ts sem DOM; testes atuais usam renderToStaticMarkup; Playwright já instalado | Adicionar DOM/testing library viola restrição |

## Evidências consultadas

Constituição 3.1.0; specs 001 (incluindo consentimento v1.0.1), 002, 003 e 005; research histórico 004 (NO-GO HTTP, preservado); docs/validation/release-1.3.0.md; entrypoints/sidepanel/main.tsx/style.css; src/sidepanel/*; src/contracts/scan.ts/results.ts; src/security/scanner.ts/recommendations.ts; src/i18n/dictionaries.ts/knowledge.ts; src/knowledge/load.ts; tests/sidepanel/*; testes Chrome existentes; package.json e wxt.config.ts.

Baseline inspecionada: dez IDs ativos; 193+1 chunks; queries 4+2+2+2; quatro permissões sem hosts. Os 483 testes são resultado histórico documentado, sem reexecução neste ciclo. Severidades reais MEDIUM/LOW; HIGH existe como confiança, não como severidade de finding neste contrato.

## Limitações e aprovação

Não há imagem disponível junto ao pedido textual: não inferir dados/comportamento de referência ausente. Organização será revisada com base nos requisitos; conferir imagem quando acessível antes do aceite visual. Limites semânticos da v1.3.0, inclusive baixa precisão SEC-012, continuam documentados e não são reavaliados por esta mudança.

Proposta para aprovação: gráfico por severidade, filtros conjuntivos, limpeza de filtros no link do Resumo e montagem estável. Nenhuma nova capacidade de segurança, emenda constitucional ou autorização de release é necessária para este planejamento; implementação depende do próximo ciclo aprovado.
