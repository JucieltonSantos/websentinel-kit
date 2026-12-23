# Contratos de fronteira — Security Policy Validation

**Estado:** contratos funcionais implementados em 2026-12-18; recuperação local integrada em T005, com revisão humana APPROVED em 2026-12-23, com limitações documentadas. Nenhuma API externa nova.

## Documento consentido → worker

Mesmo executeScript com documentIds confirmado, frame principal, checagem de InjectionResult.documentId/frameId, consentimento de uso único e revisão de contexto antes/depois. inspectMetaCsp/inspectResources retornam os resumos fechados de data-model.md; os parsers e decoding operam na origem, com helpers locais às funções serializadas.

Não retornar CSP, nonce, digest/fragmento SRI, URL ou exceção bruta. Validar novamente com schemas strict; não espalhar objetos recebidos para logs. Falha/truncamento afeta apenas a cobertura nova. Coberturas SEC-002/009/010/013 existentes permanecem independentes.

## Worker → motor/painel

Projetar csp-frame-ancestors e sri-validation no envelope existente após conferência do documento. sanitizeEvidence mantém allowlist obrigatória adicional; não substitui sanitização inicial. Evidência omitida por limite reduz cobertura nova e nunca dá finding sem referência.

Avaliadores puros recebem somente fatos sanitizados e cobertura; produzem os quatro estados conforme spec/plano. Dez avaliações únicas, zero correlações, até um finding novo por regra, classificações do modelo. UI/recomendações EN-US/PT-BR descrevem erro declarativo e limite, sem garantir defesa ou comportamento de recurso.

Consentimento deve divulgar validação local de diretiva/meta e estrutura SRI. Gesto activeTab sozinho não inicia coleta. Recusa, navegação/reload/redirect, troca de aba/janela, fechamento do painel e perda de contexto seguem invalidação existente; sem reuso do consentimento para documento novo, coleta contínua ou retomada automática.

## Regra → retrieval

Somente IDs SEC-011/012 selecionam queries estáticas; nenhuma observação de página entra na busca. Reutilizar getRelatedKnowledge e referências verificadas, com overlay v1.3 e ancestry v1/v1.1/v1.2. Índice ausente/corrompido mantém fallback e resultado determinístico. Todas as rotas, vetores, queries e rankings antigos permanecem intactos. Traduções ligadas a ID/revisão/hash e original disponível; sem modelo em runtime, serviço ou persistência.


**Encerramento em 2026-12-23:** T001–T006 concluídas (6/6); humanReview: APPROVED; decisão APPROVED WITH DOCUMENTED LIMITATIONS. Gates e ZIP da versão 1.3.0 em [release-1.3.0.md](../../../docs/validation/release-1.3.0.md). Estados PENDING e restrições de implementação nas seções anteriores são registros das respectivas etapas históricas, não o status atual. Sem publicação.
