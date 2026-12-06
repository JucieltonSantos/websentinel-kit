# Modelo de dados — V1

Dados transitórios, exceto base de conhecimento empacotada. Não persistir evidência ou dados sensíveis.

## ScanContext e identidade

`scanId`, `tabId`, `frameId` zero, `documentId` confirmado, `navigationId` interno, origem sanitizada, instante e fase. O identificador de documento aceita UUID ou token nativo Chromium de 32 caracteres hexadecimais não nulo; os demais IDs continuam UUID. A identidade é conferida por igualdade exata com metadados nativos e contexto confiável; o formato, por si só, não confirma identidade. Estados existentes `IDLE → WAITING_PERMISSION → WAITING_RESPONSE_OR_RELOAD → COLLECTING → EVALUATING → COMPLETED`, ou `INTERRUPTED` a partir de estado ativo. `WAITING_RESPONSE_OR_RELOAD` é identificador legado de espera por identidade, não exige resposta HTTP ou reload. Mudança de contexto, perda essencial de autorização, aba ou worker interrompe; não misturar evidências. Ausência de snapshot atômico e ABA permanecem limitações.

## Evidence e Coverage

`Evidence`: IDs opacos, `scanId`, `documentId`, `kind`, `source`, `observedAt`, `limitations`, fatos tipados e sanitizados. Para V1, storage contém somente `area` e `jwtLike`; recurso contém `scheme`, `external`, `hasIntegrity` opcional e `state`. Não transportar tokens, chaves ou valores de storage, URLs completas ou DOM bruto. Schemas legados de header/meta/cookie podem permanecer para compatibilidade contratual, mas suas fontes não são coletadas na V1.

`Coverage`: fonte, estado `COMPLETE`, `PARTIAL` ou `UNAVAILABLE`, motivo e limites. Cobertura completa descreve uma fotografia suficiente, não cobertura futura; erros, truncamento ou identidade incerta impedem declarar completude. Aplicar precedência RF-004; `FAILED` pode ocorrer com cobertura parcial quando a condição aplicável for comprovada.

## Avaliação e resultado

Cada `RuleEvaluation` tem `ruleId`, `scanId`, `status`, `evidenceIds`, `coverage`, `reason` e `findingIds`. Cada `ScanResult` completo ou interrompido contém exatamente uma avaliação de SEC-005, SEC-006, SEC-009 e SEC-010. Na interrupção, avaliações sem evidência suficiente são `NOT_EVALUATED`; não criar avaliações das regras adiadas. Um `Finding` contém IDs, severidade, confianças de evidência e risco, justificativa e `remediationId`, vinculados ao mesmo contexto. SEC-010 é LOW e as demais MEDIUM; confiança do risco é LOW para SEC-005/006 e MEDIUM para SEC-009/010.

`ScanResult` contém `context`, `status`, `incomplete`, quatro avaliações, findings, `correlations` vazio, cobertura e limitações. Contratos de correlação legados não representam capacidade V1.

## Conhecimento e recomendação

Quatro fontes: `html5`, `xss`, `third-party-js`, `csp`; cada fonte tem título, URL canônica, revisão, hash e licença; chunks têm fonte, revisão e ID. O formato de ID aceita letras minúsculas, números e hífen, inclusive IDs como `html5-006`, com até 160 caracteres; validação sintática não comprova existência. Índice fixa modelo, parâmetros, vetores de chunks e quatro consultas canônicas, dimensões e finitude. Validar fonte/revisão/ID e integridade antes do uso. Referência existente não comprova sustentação semântica. Recomendações V1 usam apenas modo `DETERMINISTIC`, com referências verificáveis e limitações; `LOCAL_AI` é rejeitado no contrato de mensagem da V1.
