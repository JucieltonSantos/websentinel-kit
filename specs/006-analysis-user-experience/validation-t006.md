# Validação técnica — WebSentinelKit v1.3.1 — Ciclo 2

**Data:** 2026-12-28. **Versão de execução:** 1.3.0, preservada.
**Decisão:** GO técnico e **aceite visual humano APROVADO** pelo responsável em 2026-12-28; **T001–T006 concluídas (6/6)**. Preparação de release depende de autorização posterior própria.

## Status e componentes

| Tarefa | Status |
|---|---|
| T001 — Agregação | Concluída; contagens reais, quatro estados, ordem determinística e sem mutação |
| T002 — Resumo | Concluída; aba padrão, indicadores, gráfico CSS e navegação direta |
| T003 — Detalhes | Concluída; dez cards recolhidos, controle individual e dos visíveis |
| T004 — Estado/i18n | Concluída; filtros/expansão EN/PT, reset por scanId aceito, contexto preservado |
| T005 — Identidade/acessibilidade | Concluída tecnicamente; larguras, teclado, foco, contraste e zoom verificados |
| T006 — Validação integrada | Concluída; gates técnicos e aceite visual humano aprovados |

Criados AnalysisSummary/RulePresentation e funções puras em presentation.ts; PresentationState/transições em presentation-state.ts; Overview e RuleDetails. Results compõe as abas e mantém limite interno com chave por scanId; main.tsx muda somente a classe visual de resultado concluído. A chave interna também protege consumidores diretos de Results, sem duplicar a máquina de segurança.

Reutilizados FindingCard, EvidenceSummary, RelatedKnowledge, recommendation/localizeText, traduções/original inglês, protocolo, ViewState, ícones de binóculos e paleta. Nenhuma alteração em motor, coletores, contratos, sanitização, retrieval ou conteúdo OWASP. Rodapé corrigido de oito para dez regras, conforme a baseline já entregue.

## Gates executados

| Gate | Resultado |
|---|---|
| Vitest | **498/498**, 43 arquivos, zero falhas/skips; 474 históricos + **24 novos** |
| Playwright/Chrome | **13/13**, zero falhas/skips; nove históricos + **quatro novos** |
| Total único | **511 testes**, incremento de **28** sobre os 483 anteriores |
| Typecheck | Aprovado |
| Build local MV3 | Aprovado, versão 1.3.0; nenhum ZIP novo |
| Integridade semântica | metricsMet=true; oito rankings históricos preservados; métricas SEC-011/012 intactas |
| Integridade de arquivos | 71 arquivos protegidos byte a byte idênticos à baseline anterior ao Ciclo 2 |
| git diff --check | Aprovado; novos textos também conferidos |

Ambiente observado: Node 24.22.3, pnpm 11.1.2 via Corepack já disponível (rede desabilitada), Chrome 159.0.8154.112. Nenhuma dependência, modelo ou navegador instalado/baixado. Comandos equivalentes aos scripts aprovados: `COREPACK_ENABLE_NETWORK=0 corepack pnpm test`, `typecheck`, `build`, `test:browser --trace on`; `node scripts/evaluate-knowledge-v1.3.mjs --check`; `git diff --check`.

Logs finais: `/tmp/wsk-131-vitest-final.log`, `/tmp/wsk-131-typecheck-final.log`, `/tmp/wsk-131-build-final.log`, `/tmp/wsk-131-browser-final.log`, `/tmp/wsk-131-semantic-check.log`. Traces dos 13 cenários em test-results; não integram produto ou pacote. A suíte integrada anterior passou 13/13 em 42,9 s; a execução final após retirar repetição de texto de risco passou 13/13 em **35,7 s**, registrada separadamente. Reexecuções não aumentam a contagem de testes únicos.

### Evidência TDD e correções

- T001/T004: testes de projeção/estado escritos antes dos módulos; red em `/tmp/wsk-131-t001-t004-red.log`, green 16/16 em `/tmp/wsk-131-t001-t004-green.log`. A primeira chamada também confirmou os 474 testes históricos; comandos dirigidos posteriores usaram pnpm exec vitest run.
- T002/T003: testes dos componentes antes da implementação; red/green em `/tmp/wsk-131-t002-t003-{red,green}.log`, seis testes novos verdes.
- T004: duas novas expectativas de integração falharam antes da composição das abas, em `/tmp/wsk-131-t004-results-red.log`. Chrome com build antigo falhou pela ausência de Overview em `/tmp/wsk-131-t004-browser-red-native.log`.
- T005: teste real encontrou overflow 480px em viewport 320px com zoom 200%, causado pela largura mínima antiga do body. Removido esse mínimo e permitida quebra da linha de status; nenhum overflow nas oito medições finais. Nomes acessíveis dos filtros foram corrigidos separando label e select, sem afrouxar o teste.
- Typecheck inicial detectou acessos indexados possivelmente indefinidos nas fixtures/testes novos; corrigidos antes do gate final. A primeira tentativa Chrome dentro do sandbox falhou por bloqueio de socket; as execuções efetivas usaram autorização do ambiente fora do sandbox.
- Contagem preliminar por cobertura contava também retomadas async. Substituída por breakpoint CDP na entrada da função real, sem alterar o bundle ou relaxar o esperado de dez chamadas. Nenhum timeout ampliado, retry adicionado ou assertiva de segurança removida.

## Ausência de trabalho adicional por interação

[evidence/execution-counts.json](evidence/execution-counts.json) registra zero coletores/retrieval antes de consentir; depois da autorização, **cinco execuções de coletores e dez recuperações iniciais**, uma por achado da fixture de dez regras. Após abas, filtros, expansão individual/coletiva, link do Resumo e EN/PT: **zero coletores, zero recuperações e zero fetches adicionais**; mensagens/resultados permanecem iguais.

A recuperação é contada por breakpoint de entrada na função getRelatedKnowledge identificada no bundle de produção pelo parser existente, incluindo resultados servidos de cache. Coletores são contados no executeScript real do worker; fetches e mensagens observados no documento do painel. Instrumentação existe somente nos testes, sem mudança de contrato, worker, telemetria ou persistência do produto.

[evidence/pending-retrieval-counts.json](evidence/pending-retrieval-counts.json) comprova também carga pendente: dez chamadas iniciais, nenhuma durante interações e nenhuma após liberar respostas. Cards/painéis permanecem montados quando ocultos/recolhidos. Essa carga inicial após COMPLETE mantém o comportamento existente; controles visuais não iniciam novas cargas.

Novo scan válido limpa aba/filtros/expansão. Reload de mesma URL invalida o documento e remove resultados antigos. Os nove testes Chrome herdados continuam cobrindo consentimento, autorização antiga/concorrência, isolamento, navegação/redirect, perda do worker, canários e fallback. Protocol/ViewState/listeners permaneceram intactos; não se declara cobertura universal de todas as corridas ou suspensão natural do worker.

## Layout, acessibilidade e capturas reais

[evidence/layout-and-contrast.json](evidence/layout-and-contrast.json): EN/PT × 320/420px × zoom 100%/200%, oito medições com scrollWidth igual ao viewport e zero scrollers verticais internos. Dez combinações representativas de texto/fundo por medição tiveram contraste mínimo **5,30:1**; a medição converte cores CSS para sRGB e compõe transparência. Teclado validou setas/Home/End, Enter/Espaço, foco em summary, retorno do original inglês, aria-selected/expanded, controles coletivos e foco não encoberto pelo sticky.

Capturas são do **documento real sidepanel.html da extensão compilada instalada no Chrome**, com análise real da fixture sintética demo/ten-rules.html. Não são mockups. O documento é renderizado numa página Chrome controlada por Playwright; a moldura nativa lateral do navegador não está nas capturas e deve ser conferida no aceite humano. Resumo/Detalhes recolhidos são imagens completas; card expandido é recorte de viewport com abas e conteúdo.

| Idioma/largura | Resumo | Dez cards recolhidos | Um card expandido |
|---|---|---|---|
| EN 320px | [Captura](evidence/overview-en-320.png) | [Captura](evidence/details-collapsed-en-320.png) | [Captura](evidence/details-expanded-en-320.png) |
| EN 420px | [Captura](evidence/overview-en-420.png) | [Captura](evidence/details-collapsed-en-420.png) | [Captura](evidence/details-expanded-en-420.png) |
| PT 320px | [Captura](evidence/overview-pt-320.png) | [Captura](evidence/details-collapsed-pt-320.png) | [Captura](evidence/details-expanded-pt-320.png) |
| PT 420px | [Captura](evidence/overview-pt-420.png) | [Captura](evidence/details-collapsed-pt-420.png) | [Captura](evidence/details-expanded-pt-420.png) |

A imagem de referência original não está disponível. Nenhuma comparação com ela foi declarada. O teste de contraste é amostral; não substitui revisão humana de todos os controles nativos, estados e conteúdo semântico longo. Montagem estável preserva o comportamento semântico, sem pretender reduzir memória ou volume do corpus.

## Arquivos do Ciclo 2

**Código novo:** src/sidepanel/presentation.ts, presentation-state.ts, overview.tsx e rule-details.tsx.

**Código modificado:** src/sidepanel/results.tsx, src/i18n/dictionaries.ts, entrypoints/sidepanel/main.tsx e style.css.

**Testes novos:** tests/fixtures/presentation.ts; tests/sidepanel/presentation.test.ts, presentation-state.test.ts, overview.test.tsx e rule-details.test.tsx; tests/browser/analysis-experience.test.ts e helpers/results.ts.

**Testes modificados:** tests/sidepanel/results.test.tsx; tests/browser/extension.test.ts e security-races.test.ts. Somente adaptação da abertura da interface/novas expectativas; cenários e assertivas de segurança herdados mantidos.

**SDD atualizado:** spec.md, plan.md, tasks.md e quickstart.md. **Criados:** este relatório, 12 PNGs e quatro JSONs de evidência em evidence/. research.md, data-model.md, contracts/presentation.md e checklist de requisitos do Ciclo 1 preservados.

[evidence/integrity.json](evidence/integrity.json) registra os arquivos protegidos e invariantes: dez regras, 194 chunks, dez queries, quatro permissões/zero hosts, package.json 1.3.0 e lockfile intactos. Nenhum staging, commit, push, tag, bump, pacote ou publicação.

## Aceite visual humano — aprovado em 2026-12-28

Após a orientação para execução local, o responsável declarou **“tudo aprovado”**. Este registro confirma o aceite global da entrega e de suas limitações documentadas, encerrando T006. Não foi fornecido detalhamento da execução de cada cenário manual; nenhum teste individual adicional, captura nativa ou comparação com a imagem ausente é presumido. Os 511 testes e as evidências técnicas acima permanecem os da validação anterior, sem reexecução nesta atualização documental.

### Checklist aceito pelo responsável

- [x] Aceito: logotipo original, tema escuro, legibilidade e hierarquia no Side Panel nativo em 320px/420px, EN/PT.
- [x] Aceito: Resumo, indicadores e gráfico: fixture positiva tem dez verificações/dez achados, oito MEDIUM e dois LOW; estados desconhecidos/inaplicáveis não parecem aprovação.
- [x] Aceito: dez cards recolhidos e um expandido, com evidência, duas confianças, recomendação, limitações e referências legíveis.
- [x] Aceito: filtros, estado vazio, expansão dos visíveis e clique do Resumo abrindo exclusivamente o destino.
- [x] Aceito: teclado, foco/sticky, contraste e zoom de 200%, sem rolagem horizontal ou áreas internas de rolagem.
- [x] Aceito: preservação de filtros/expansão em EN/PT, acesso ao inglês original e fallback de conhecimento.
- [x] Aprovação global registrada em 2026-12-28; T006 encerrada. Referência original ausente, sem comparação declarada.

Aceite visual e encerramento de T006 não autorizam automaticamente alterar versão ou preparar/publicar release. Aguardar autorização específica da v1.3.1.
