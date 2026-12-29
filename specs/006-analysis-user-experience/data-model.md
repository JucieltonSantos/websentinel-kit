# Modelo de apresentação — definições canônicas

**Data:** 2026-12-28. Entidades locais em memória; nenhuma mudança em schemas, mensagens, scanner ou persistência. Nomes abaixo são identificadores propostos de código futuro. Este arquivo é a fonte canônica das restrições de campos novos.

## Entrada existente

CompleteState aceito por parsePanelState e updateViewState; ScanResult e Evidence dos contratos atuais. Dez avaliações únicas SEC-002/005/006/009/010/011/012/013/014/015. Status PASSED/FAILED/NOT_APPLICABLE/NOT_EVALUATED; severidades de finding MEDIUM/LOW. Não adicionar campos nem normalizar/reclassificar resultados de origem.

## AnalysisSummary

| Campo | Restrição canônica |
|---|---|
| AnalysisSummary.totalRules | Inteiro igual a result.evaluations.length; 10 para o contrato atual; inclui todos os quatro estados, sem implicar que todos foram avaliados |
| AnalysisSummary.findingCount | Inteiro igual a result.findings.length, inclusive zero; não derivar de FAILED |
| AnalysisSummary.statusCounts | Mapa completo dos quatro status, cada valor inteiro não negativo contado nas avaliações; soma igual a totalRules |
| AnalysisSummary.severityCounts | Mapa completo MEDIUM/LOW, cada valor inteiro não negativo contado nos achados; soma igual a findingCount |

Gráfico usa severityCounts/findingCount; com zero, nenhum segmento proporcional. Legenda lista MEDIUM e LOW inclusive zeros; nenhuma categoria fictícia. Indicadores globais independem dos filtros.

## RulePresentation

| Campo | Restrição canônica |
|---|---|
| RulePresentation.ruleId | ID da avaliação existente; único nos dez cards; chave estável independente do idioma |
| RulePresentation.evaluation | Avaliação original correspondente, preservada sem mutação, incluindo reason/coverage/evidenceIds/findingIds |
| RulePresentation.findings | Achados referenciados por evaluation.findingIds e com mesmo ruleId; preservar conteúdo/IDs e não criar achados |
| RulePresentation.severity | Maior severidade real em findings (MEDIUM > LOW), ou null sem achados; nunca inferir severidade de status |

Ordenar cards com achados primeiro (MEDIUM, LOW), desempate ruleId lexical ascendente; cards sem achados depois por ruleId. Lista de achados: MEDIUM, LOW, ruleId e findingId lexicais ascendentes. Comparação sobre IDs ASCII, independente do idioma e da ordem de entrada. Filtros não mutam arrays de origem. Evidências resolvidas pelos IDs atuais; projeção não recebe dados brutos novos.

## PresentationState

| Campo | Restrição canônica |
|---|---|
| PresentationState.scanId | scanId do CompleteState aceito exibido; somente em memória, nunca derivado da URL/origem |
| PresentationState.activeTab | overview ou details; inicial overview |
| PresentationState.severityFilter | ALL, MEDIUM ou LOW; inicial ALL; severidade específica exclui cards sem achados |
| PresentationState.statusFilter | ALL ou um dos quatro status; inicial ALL; conjunto com severityFilter é interseção |
| PresentationState.expandedRuleIds | Conjunto de ruleId existentes nesse resultado; inicial vazio; ocultar não remove expansão; bulk modifica só IDs visíveis |

Idioma pertence ao estado existente de App; não integra a chave e não reinicia PresentationState. Seleção de achado define activeTab=details, ambos os filtros ALL e expandedRuleIds={ruleId alvo}; cada achado abre seu card, mesmo havendo vários no mesmo card. IDs inexistentes não alteram estado.

## Transições

| Evento aceito | Efeito |
|---|---|
| Primeiro COMPLETE ou novo scanId | Criar estado inicial |
| Re-render/mudança de idioma/mesmo scanId | Preservar navegação/filtros/expansão |
| Aba/filtro/toggle/bulk | Mudar somente campo local pertinente; zero coleta/retrieval adicional |
| CONNECTION_LOST com snapshot anterior | Manter apresentação somente junto ao aviso explícito de resultado anterior |
| Invalidação/nova solicitação em ViewState | Descartar apresentação junto ao resultado, sem retenção paralela |
| COMPLETE rejeitado/replay após interrupção | Não criar/resetar apresentação |

A validade é decidida por ViewState/protocolo existentes. Nenhum estado de UI autoriza análise, restaura consentimento ou aceita resultado tardio.
