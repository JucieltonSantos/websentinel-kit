# Contratos de interfaces — V1

## Mensagens e fronteiras

Envelope estrito: `version`, `type`, `requestId`, `scanId`, `documentId` quando aplicável e `payload`; limite 1 MiB, sem propriedades extras, versões desconhecidas ou IDs inválidos. Nunca transmitir DOM bruto, valores ou chaves de storage, tokens, credenciais ou URLs com parâmetros.

`START_SCAN` inicia análise por gesto e contexto autorizado; `SCAN_STATUS` informa fases e limitações; `COLLECT` solicita somente categorias necessárias do documento principal; `EVIDENCE` transporta somente fatos sanitizados e cobertura; `SCAN_RESULT` entrega resultado validado do contexto. As mensagens `REQUEST_EXPLANATION` e `EXPLANATION` existentes são contratos legados de solicitação e resposta; na V1 a recomendação é determinística e não autoriza runtime generativo.

Recebedores validam `sender.id` e superfície; content script exige `tabId`, `frameId=0`, `documentId` e análise ativa a partir de metadados nativos. Painel e worker devem ser superfícies próprias; contexto divergente, sem identidade ou ambíguo é rejeitado. Sanitizar antes de qualquer fronteira. Navegação inesperada ou perda de identidade essencial interrompe; dados não associáveis são descartados.

## Motor determinístico

`evaluate(ruleId, ScanContext, Evidence[], Coverage) → RuleEvaluation + Finding[]` é puro, com mesmo scan/documento. RF-004: `NOT_APPLICABLE` comprovado, depois `FAILED` comprovado inclusive com cobertura parcial, depois `NOT_EVALUATED` por insuficiência, e `PASSED` somente com cobertura suficiente.

| Regra | Fatos sanitizados | Condição de risco |
|---|---|---|
| SEC-005 | localStorage e flag estrutural | JWT semelhante observado |
| SEC-006 | sessionStorage e flag estrutural | JWT semelhante observado |
| SEC-009 | página HTTPS e referência/tentativa HTTP, sem links de navegação | ocorrência observada, sem presumir carregamento |
| SEC-010 | scripts externos HTTP(S) aplicáveis e atributo `integrity` não vazio | script aplicável sem atributo |

`ScanResult` contém exatamente uma avaliação por regra acima e `correlations` vazio, sem criar estados das regras adiadas. Schemas legados isolados para outras fontes e correlação não autorizam coleta nem exibição dessas capacidades.

## Interface e conhecimento

Side Panel em inglês apresenta progresso, quatro estados, cobertura, findings, duas confianças e recomendação. Renderizar conteúdo como texto e validar links. `retrieve(ruleId) → chunks[]` utiliza quatro consultas canônicas e índice local pré-computado, similaridade, desempate estável e validação de fonte, revisão, chunk, dimensão e integridade. `fallback(ruleId, chunksDisponíveis)` é determinístico e informa limitações. Referência válida não comprova sustentação: exigir revisão humana. Geração por LLM é adiada e não integra a V1.
