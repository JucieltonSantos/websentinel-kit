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

Side Panel apresenta progresso, quatro estados, cobertura, findings, duas confianças e recomendação; V13 acrescenta en-US padrão e pt-BR alternativo, conforme RF-011. Renderizar conteúdo como texto e validar links. `retrieve(ruleId) → chunks[]` utiliza quatro consultas canônicas e índice local pré-computado, similaridade, desempate estável e validação de fonte, revisão, chunk, dimensão e integridade. `fallback(ruleId, chunksDisponíveis)` é determinístico e informa limitações. Referência válida não comprova sustentação: exigir revisão humana. Geração por LLM é adiada e não integra a V1.

### Recuperação implementada na V11

`getRelatedKnowledge(ruleId)` retorna AVAILABLE com três trechos rastreáveis ou UNAVAILABLE vazio. Não recebe ScanResult, contexto, URL ou texto livre e não envia mensagens ao coletor. O JSON e o manifesto são artefatos do pacote; sua verificação não autentica um pacote inteiro adulterado. A seção de recuperação é independente do contrato final ScanResult e das recomendações determinísticas. Falha não modifica finding, severidade, confiança, cobertura nem avaliação.

### Internacionalização planejada na V13

O seletor altera somente a projeção visual do estado já disponível. `ScanResult`, envelopes, enums, IDs e dados de evidência permanecem inalterados; não traduzir valores canônicos nem reexecutar coleta/análise/recuperação por troca de idioma. Dicionários locais TypeScript traduzem os textos previstos, sem serviço externo. Traduções de hits são vinculadas a ID/revisão/hash, identificadas como tradução, com opção de original e fallback para ele. Renderização continua textual e links versionados permanecem os da fonte original. Locale não é aceito como consulta ou entrada de `getRelatedKnowledge(ruleId)` e não muda o ranking.

### Contexto pai de SEC-006

Somente o retorno de conhecimento de SEC-006 acrescenta `expansion` opcional, separado de `hits`: AVAILABLE com pais deduplicados ou UNAVAILABLE com lista vazia. Os hits mantêm IDs, textos, scores e ordenação; nenhum score é transferido ao pai. A expansão recebe apenas hits e artefatos locais confiáveis, sem dados da página. Índice pai ou referência inválida não transforma uma recuperação válida em finding diferente e não remove a recomendação determinística. O painel identifica texto original, proveniência e nota do produto separadamente. Trata-se de estado de apresentação, não alteração de ScanResult ou de mensagens de coleta.
