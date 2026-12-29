# Contrato de interface — Side Panel

**Estado:** proposta para aprovação, 2026-12-28. Campos e restrições em [data-model.md](../data-model.md); não é contrato novo de mensagens.

## Fronteiras preservadas

App mantém consentimento/porta/listeners e updateViewState. Results recebe somente CompleteState aceito e locale. Nenhum handler novo envia AUTHORIZE_SCAN, acessa coletores ou chama scanner. Preservar parsePanelState, contratos Zod, origem exibida, aviso incompleto, diagnóstico e aviso de snapshot anterior. Limpeza de contexto desmonta a UI; retorno assíncrono não a restaura.

## Navegação e filtros

- Overview/Resumo e Details/Detalhes: tablist com tabs e tabpanels relacionados; aba ativa aria-selected e tabIndex=0, outra -1. Setas esquerda/direita circulam, Home/End selecionam primeira/última; Enter/Espaço e clique ativam. Foco visível; tabpanel inativo hidden.
- Severidade: All severities/Todas as severidades, Medium/Média, Low/Baixa. Status: All statuses/Todos os status e quatro traduções atuais. Selects nativos com labels; interseção. Sem achados só aparece em severidade ALL. Limpar filtros restaura ambos ALL, sem alterar expansão.
- Expand visible/Expandir visíveis e Collapse visible/Recolher visíveis: afetam somente cards filtrados. Sem visíveis ficam desabilitados; mostrar estado vazio e controle de limpar filtros.
- Expandir um card não recolhe outros. Ocultar por filtro, alternar aba ou idioma preserva expansão. O clique no achado limpa filtros, abre Detalhes, recolhe todos e expande apenas o card alvo; focar seu summary e rolar o mínimo necessário sem encobri-lo pelo sticky.

## Conteúdo

Resumo: total de verificações, número de achados, quatro indicadores de status, distribuição de achados MEDIUM/LOW em gráfico CSS e legenda textual com contagens, inclusive zero. Lista compacta ordenada usa botão/link com nome identificando regra/título/severidade e risco potencial. Ausência de achados não é aprovação global.

Detalhes: dez cards antes de filtrar; details/summary nativo com open controlado por expandedRuleIds. Cabeçalho identifica regra/título/status e severidade aplicável. Corpo conserva avaliação/cobertura/limites; findings associados conservam evidência sanitizada (mesmo recorte atual de até três observações e contagem adicional), justificativa, duas confianças, recomendação, fonte estática, limitações e RelatedKnowledge. Preservar limites gerais da análise em local acessível nas duas abas, sem duplicar IDs no DOM. Não inventar findings para cards aprovados/não aplicáveis/não avaliados.

Referências semânticas preservam hits, ordem, scores, revisão, licença, notas de relevância e contexto pai SEC-006. Acesso ao original inglês e fallback atuais continuam disponíveis; não alterar traduções OWASP existentes nem apresentar score como confiança.

## Ciclo de vida e apresentação visual

Painéis/cards permanecem montados; hidden e details controlam visibilidade. RelatedKnowledge permanece montado por finding/ruleId, mesmo no card recolhido/filtrado. Nenhuma interação dispara nova recuperação; carga inicial do resultado é permitida. Testar chamadas após montagem estabilizada e resposta durante interações. Invalidação desmonta e ignora retornos tardios pelos cleanups existentes.

Abas sticky na rolagem principal; nenhum scroller interno novo. Preservar binóculos e tema escuro; gráfico sem biblioteca, com equivalente textual e cor acompanhada de rótulo. Contraste, foco, zoom e larguras conforme US4. Nenhum detalhe de implementação aparece como texto de produto.
