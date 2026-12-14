# Contratos de fronteira — v1.2.0

**Estado**: contratos de coleta/avaliação implementados em 2026-12-12. A seção de recuperação nova permanece desenho futuro de T005, adiada explicitamente; nesta etapa as duas regras usam fallback determinístico.

## Documento autorizado → background

- Mesmo executeScript, documentId, frame 0 e gate de consentimento atuais.
- inspectMetaCsp conserva policies/status legados e acrescenta InlineObservation de data-model.md. Leitura e parser locais; nunca retorna content, nonces, hashes ou erros brutos.
- inspectStorage conserva status/jwtLike e acrescenta CredentialSummary por área. O detector JWT é compartilhado na origem; entrada JWT não integra categorias novas. Chave/valor permanecem transitórios no coletor.
- Helpers continuam dentro das funções serializáveis. Aplicar todos os limites na origem; retorno estrito validado novamente no background. Não encaminhar o objeto de entrada/erro para logging.

## Background → evidências/resultados

Projetar somente os campos canônicos de data-model.md, mais identidade/área já existentes. sanitizeEvidence continua fronteira obrigatória; não substitui sanitização no documento. Variante csp-inline usa source meta e facts InlineContext. Storage mantém uma evidência por área com categorias agregadas.

Ativar SEC-013/014 e validar oito avaliações únicas, zero correlações, até um finding por regra e no máximo 1000 evidências no envelope. Resumos novos sem espaço não deslocam os antigos; reduzir cobertura e não emitir finding sem evidência. Coberturas adicionais não alteram as seis avaliações legadas.

## Avaliadores → painel

Entrada: contexto confirmado + evidência sanitizada + cobertura por regra + IDs. Saída: ScanResult validado. Positivo conhecido prevalece sob cobertura parcial; sem positivo incerto é NOT_EVALUATED. PASSED exige cobertura completa e critérios de aplicabilidade do modelo.

SEC-013: evidência de declaração/efeito por contexto; não afirmar CSP ausente, política completa, execução ou XSS. SEC-014: área/categoria e limite heurístico; nunca chave, fragmento ou credencial válida presumida. Ambas MEDIUM; evidenceConfidence HIGH; riskConfidence MEDIUM/LOW respectivamente. UI e recomendações en-US/pt-BR equivalentes, sem nova coleta ao trocar idioma.

Consentimento descreve classificação local de possíveis credenciais e CSP, ausência de transporte de valores e limites. Recusa, navegação e resultado tardio preservam a invalidação pelo documento atual.

## Regra → recuperação opcional

getRelatedKnowledge recebe somente ID de regra, nunca scan/evidência/chave/valor/política. Acrescentar só as duas queries exatas do plano. Rotas antigas e seus índices não mudam. Nova rota usa os 194 chunks congelados e dois vetores novos offline, valida hashes/fontes/revisões/modelo e possui fallback UNAVAILABLE.

Falha de integridade, índice ausente ou retrieval indisponível preserva avaliação, severidade, confianças e recomendação estática. Traduções novas mantêm ID/fonte/revisão/hash e fallback original quando ausentes/inválidas. Nenhuma inferência runtime ou serviço externo.
