# Plano — WebSentinelKit v1.3.1 — User Experience Improvements

**Feature:** `006-analysis-user-experience` | **Data:** 2026-12-28 | **Spec:** [spec.md](spec.md).
**Estado:** aprovado pelo responsável em 2026-12-28; Ciclo 2 concluído (T001–T006), com aceite visual humano aprovado pelo responsável em 2026-12-28. Nenhuma branch criada. Evidências em [validation-t006.md](validation-t006.md).

## Resumo

Reorganizar Results em Resumo/Detalhes. Agregar resultados aceitos por parsePanelState/updateViewState em funções puras e manter cards/conteúdo semântico montados durante navegação. Preservar consentimento, worker, scanner e fronteiras de dados.

## Contexto técnico

TypeScript 7.0.2, React 19.3.1, WXT 0.21.5, Zod 4.6.7 e Chrome MV3, conforme package.json. Ambiente declarado Node 24/pnpm 11.1.2. Apenas estado React em memória; gráfico CSS nativo; nenhuma dependência nova.

Vitest 5.1.2 para funções puras e renderização estática; Playwright 1.65.1/Chrome instalado para interação. A configuração atual não fornece DOM ao Vitest: não adicionar jsdom/Testing Library. Objetivo verificável: dez cabeçalhos compactos, corpos recolhidos e zero coleta/retrieval extra por interação.

### Baseline por inspeção

| Item | Evidência | Gate futuro |
|---|---|---|
| 10 regras | src/security/scanner.ts: v1RuleIds | Mesmos IDs/resultados |
| 483 testes | docs/validation/release-1.3.0.md: 474 Vitest + 9 Playwright | Preservar cenários/assertivas e passar novos testes |
| 194 chunks | knowledge/v1/corpus.json (193) + knowledge/v1.1/corpus.json (1) | Mesmos bytes/vetores |
| 10 queries | índices v1/v1.1/v1.2/v1.3: 4+2+2+2 | Mesmas queries/ordens/scores |
| 4 permissões/0 hosts | wxt.config.ts: sidePanel/activeTab/scripting/webNavigation | Manifesto equivalente |
| Versão/dependências | package.json 1.3.0 e pnpm-lock.yaml | Intactos até autorização própria |

Contagens acima são a baseline do planejamento; as execuções do Ciclo 2 estão em validation-t006.md. O contrato aceita até 1000 achados; não deduzir sua contagem de regras/FAILED, embora o scanner atual agregue um por regra.

## Verificação constitucional antes e depois do desenho

| Princípios | Antes | Depois |
|---|---|---|
| I/II — SDD/simplicidade | Conforme | Conforme: funções/componentes locais, sem subsistema novo |
| III/IV — segurança/privacidade | Conforme | Conforme: dados sanitizados existentes e invalidação intacta |
| V/VI/X — local/passivo/privilégio mínimo | Conforme | Conforme: sem coleta/rede/permissão/persistência nova |
| VII/VIII/IX — evidência/determinismo/independência de IA | Conforme | Conforme: agregação fiel, duas confianças e fallback |
| XI/XII — testes/transparência | Conforme | Conforme: TDD futuro e guia reprodutível |
| Idiomas/governança | Conforme | Conforme: PT documental/EN código e testes; aprovação antes de implementar |

Nenhuma exceção proposta. Expansões de regras aprovadas em 002/003/005 são baseline; a alteração não amplia segurança nem modifica constituição.

## Estrutura e reutilização

Artefatos: spec.md, plan.md, research.md, data-model.md, contracts/presentation.md, quickstart.md, tasks.md e checklists/requirements.md nesta pasta. Metadado local ignorado `.specify/feature.json` aponta para 006. Análise final em chat, somente leitura.

| Arquivo futuro | Responsabilidade |
|---|---|
| src/sidepanel/presentation.ts (novo) | Associação, contagens, ordem e filtros puros |
| src/sidepanel/presentation-state.ts (novo) | Transições de UI separadas de ViewState |
| src/sidepanel/overview.tsx (novo) | Indicadores, gráfico CSS e achados compactos |
| src/sidepanel/rule-details.tsx (novo) | Dez accordions e controles dos visíveis |
| src/sidepanel/results.tsx | Abas/estado/composição; reaproveitar FindingCard/EvidenceSummary, movendo somente o necessário para composição local |
| entrypoints/sidepanel/main.tsx | Classe de apresentação compacta, sem mudar consentimento/listeners/porta; chave por scanId centralizada em Results |
| entrypoints/sidepanel/style.css | Compactação, sticky, foco e quebra de conteúdo |
| src/i18n/dictionaries.ts | Rótulos novos bilíngues |
| tests/sidepanel/presentation.test.ts e presentation-state.test.ts (novos) | Projeção e estado |
| tests/sidepanel/overview.test.tsx e rule-details.test.tsx (novos) | Markup/conteúdo |
| tests/sidepanel/results.test.tsx e i18n.test.tsx | Preservar/adaptar assertivas atuais |
| tests/browser/analysis-experience.test.ts (novo) | Interação, chamadas, identidade, teclado e larguras |
| tests/browser/extension.test.ts e security-races.test.ts | Adaptar abertura/seletores sem remover verificações |
| specs/006-analysis-user-experience/validation-t006.md (futuro) | Evidências e prontidão |

Reutilizar sem alteração: protocol.ts, view-state.ts e related-knowledge.tsx em src/sidepanel; src/contracts/*; src/security/recommendations.ts; src/i18n/knowledge.ts; src/knowledge/*; ícones originais. Preservar worker, coletores, motor e owasp-pt.json.

## Fase 0 — Pesquisa

Inspeção da constituição, specs anteriores, release 1.3.0, componentes, contratos e testes concluída. Decisões/alternativas em [research.md](research.md). Nenhuma pesquisa externa necessária. Imagem ausente limita comparação visual, sem impedir o desenho funcional.

## Fase 1 — Desenho

### Projeção e identidade

Consumir somente CompleteState aceito. Definições canônicas em [data-model.md](data-model.md); comportamento em [contracts/presentation.md](contracts/presentation.md). MEDIUM precede LOW; desempatar por ruleId/findingId com comparação lexical de IDs independente do idioma. Cards sem achados ficam ao final. Resumo não é filtrado.

Estado de UI é identificado por scanId aceito, nunca URL/origem. Usar limite de apresentação com chave por scanId dentro de Results; a implementação centraliza o reset para todos os consumidores sem alterar App/ViewState. Nova conclusão aceita inicia Resumo/todos filtros/cards recolhidos. Mesmo scan conserva estado; COMPLETE rejeitado por updateViewState não chega à apresentação. CONNECTION_LOST mantém snapshot com aviso atual; demais invalidações desmontam/descartam como hoje.

### Montagem e recuperação

Manter painéis montados, ocultando inativo com hidden. Cada card tem chave estável ruleId; filtros ocultam sem desmontar. Usar details/summary nativo controlado. FindingCard/RelatedKnowledge continuam montados dentro do corpo recolhido, mesmo em Resumo. Efeito existente dependente de ruleId não repete em aba/filtro/expansão/idioma. Carregamento inicial após COMPLETE é permitido e mantém comportamento atual; não adiá-lo para cliques.

Cache do índice não basta: getRelatedKnowledge recalcula hits por chamada. Não alterar load/retrieve nem adicionar persistência/cache global. Cleanup existente ignora retorno tardio após desmontagem. StrictMode pode duplicar montagem em desenvolvimento; medir zero incremento provocado por interações após estabilização, sem desativar StrictMode.

### Conteúdo e acessibilidade

Reaproveitar FindingCard/EvidenceSummary, recommendation/localizeText, RelatedKnowledge e avisos de análise incompleta/anterior. Agrupar achados dentro dos dez cards, sem segunda lista extensa. Preservar evidência, duas confianças, cobertura, limitações, referências, scores e original inglês; score não vira confiança.

Abas com tablist/tab/tabpanel, relações por ID, aria-selected e foco itinerante; setas/Home/End operam abas. Details/summary usa open controlado e nome com ID/título/status/severidade aplicável; Enter/Espaço nativos. Link do achado foca summary correspondente, com scroll-margin para sticky. Conteúdo oculto fica fora do teclado. Gráfico CSS decorativo aria-hidden tem legenda/contagens textuais equivalentes; zero achados produz estado neutro sem divisão por zero.

Uma rolagem principal do documento, abas sticky, grade adaptável e quebra de IDs/URLs/pre. Preservar logotipo/paleta e ajustar combinações necessárias ao contraste. Critérios de larguras/zoom/teclado em US4.

## Fase 2 — Execução futura e gates

Seis tarefas em [tasks.md](tasks.md); guia em [quickstart.md](quickstart.md). Teste relevante falha primeiro, implementação mínima, verde e refatoração local somente quando necessária. Registrar red/green sem relaxar assertivas. Funções/markup no Vitest, eventos DOM no Chrome existente.

T006 prepara relatório de prontidão. Bump/ZIP/tag/publicação dependem de autorização posterior própria; nenhuma dessas ações integra este ciclo.

## Riscos e limites

| Risco | Mitigação e evidência futura |
|---|---|
| Confundir verificações/achados/aprovação | Testes de contagens independentes, quatro estados e denominadores |
| Desmontagem repetir retrieval | Montagem estável e contadores reais após estabilização |
| Snapshot cruzar documento | ViewState/protocolo/listeners intactos e testes de invalidação/retornos tardios |
| Compactação esconder dados | Assertivas de conteúdo/confianças/proveniência após expansão e fallback |
| Sticky cobrir foco/quebra horizontal | Scroll-margin e medição em EN/PT × 320/420/zoom |
| Seletores adaptados gerarem falso verde | Conservar cenários e assertivas dos 483 testes |
| Intermitência Chrome histórica | Registrar primeira falha/ambiente; não elevar timeout/retry para aceite |
| Imagem ausente | Organização proposta sujeita a revisão visual; não alegar comparação realizada |

**Viabilidade: GO** técnico para apresentação. Desenho, Ciclo 2 e aceite visual humano aprovados; T001–T006 concluídas. Preparação de release permanece sujeita a autorização própria.
