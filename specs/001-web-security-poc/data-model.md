# Modelo de dados — V1

Dados transitórios, exceto base de conhecimento empacotada. Não persistir evidência ou dados sensíveis.

## Pedido de consentimento V1.0.1

`ConsentRequest` existe exclusivamente em memória no service worker e contém `requestId`, `tabId`, `windowId`, `documentId`, origem, identidade da instância do worker e estado de uso único. O painel recebe o request ID opaco, nunca a autoridade sobre alvo ou documento. O comando de autorização aceita somente esse ID na porta autenticada do Side Panel; o worker consome o pedido de forma síncrona antes da revalidação assíncrona. Uma vez consumido, expirado ou invalidado, não pode ser retomado nem recriado por reconexão. Mudança de documento, navegação, troca de aba/janela, perda de conexão/permissão ou reinício invalida o contexto. Esses metadados mínimos não são evidência do scanner, não são persistidos e não são enviados externamente.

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

## Integração do scanner V06–V09

`ScanResult` passa a ser a única representação de resultado. A porta do painel transporta resultado e evidências sanitizadas para resolver os IDs de evidência, validando o contrato final e seus vínculos; fases `IDLE`, `SCANNING`, `INTERRUPTED` e `ERROR` são estados de apresentação, não resultados alternativos. São mantidas quatro coberturas, uma por regra: as duas de storage distinguem as áreas pelo motivo, e as de recursos distinguem referências gerais de declarações de scripts. `incomplete` é verdadeiro quando alguma cobertura é parcial ou indisponível; o término do processamento não implica cobertura completa.

Recursos coletados neste incremento usam exclusivamente `REFERENCED`. `hasIntegrity` aparece somente em declarações de scripts HTTP(S), de modo que recursos de mídia não são tratados como scripts pela SEC-010. Nenhuma evidência contém endereço ou conteúdo do recurso. Recomendações estáticas são selecionadas pelo `remediationId`, sem alterar finding, severidade ou confianças.

### Artefatos de recuperação V10–V11

O derivado `knowledge/v1/index.json` fixa quatro fontes e consultas, modelo e parâmetros, e 193 chunks com `parentChunkId`, `chunkId`, seção, texto, SHA-256 e vetor de 384 dimensões. O manifesto empacotado fixa hash integral e registro independente das referências. `KnowledgeHit` entrega texto, cosseno, fonte, revisão, ID, título, URL e licença; vetores não são enviados à interface. A recuperação recebe somente ruleId e não compõe ou altera ScanResult. Seu estado AVAILABLE/UNAVAILABLE pertence apenas à seção de conhecimento e não cria novos estados de avaliação.

## Internacionalização planejada — V13

`Locale` é a união TypeScript `en-US | pt-BR`, com padrão en-US, mantida somente como estado de apresentação do painel. Dicionários tipados compartilham chaves; não transportar locale com evidências nem acrescentá-lo ao ScanResult. Enums e identificadores continuam canônicos; somente rótulos e mensagens apresentados são localizados. O mesmo resultado é reexibido sem alterar dados ou iniciar análise.

Tradução OWASP local associa `sourceId`, `revision`, `chunkId` e hash do texto original ao texto traduzido e ao idioma. Preserva o original, autoria, licença e referência. Se a associação não corresponder ao hit atual ou faltar tradução, renderizar original com indicação. Nenhum vetor ou ranking é produzido para a tradução; o locale não faz parte da chave/entrada do recuperador. Essa representação foi implementada e aprovada pela revisão humana na V13.

### ParentContext — somente apresentação de SEC-006

`ParentContext` contém fonte, revisão, ID do pai, seção, texto integral original, título, URL/licença e lista de IDs dos filhos recuperados associados. Não contém score, vetor ou rótulo de relevância novo. O mapa filho–pai é obtido do registro de referências congelado, não inferido de proximidade textual. O corpus pai original e seu SHA-256 são reutilizados; referências e hashes de texto são validados antes de uso. Cada pai aparece uma vez por expansão. `expansion` opcional no estado de conhecimento pode ser AVAILABLE com contextos ou UNAVAILABLE vazio; ausência desse campo mantém o comportamento das três outras regras. Não altera ScanResult ou o contrato final de quatro avaliações.
