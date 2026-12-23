# Modelo de dados — Security Policy Validation

**Estado:** contratos e coleta implementados em T001–T004, autorizadas em 2026-12-18. Fonte canônica dos campos e limites novos. Envelope de identidade, UUIDs, datas, cobertura e referências existentes permanecem em src/contracts/scan.ts e results.ts.

## Campos canônicos

| Campo exato | Restrição/semântica |
|---|---|
| FrameAncestorSummary.metaObserved | Booleano; ao menos uma meta http-equiv CSP no recorte inspecionado, segundo o plano; inclui declaração fora de head. |
| FrameAncestorSummary.declarationObserved | Booleano; nome completo frame-ancestors após parsing; true exige metaObserved true. |
| FrameAncestorSummary.status | COMPLETE/PARTIAL/UNAVAILABLE, próprio de SEC-011; UNAVAILABLE exige ambos os booleanos false. Positivo antes de falha conserva declaração e status PARTIAL. |
| SRIValidationSummary.applicableObserved | Booleano; script externo HTTP(S) representado com hasIntegrity true. |
| SRIValidationSummary.invalidObserved | Booleano; ao menos um atributo aplicável completamente classificado INVALID. True exige applicableObserved true. Não representa um token isolado inválido. |
| SRIValidationSummary.status | COMPLETE/PARTIAL/UNAVAILABLE, próprio de SEC-012. UNKNOWN em atributo ou enumeração incompleta torna PARTIAL; UNAVAILABLE exige ambos os booleanos false. Positivo anterior a erro fica PARTIAL. |
| IntegrityClassification.state | Enum interno ABSENT/USABLE/INVALID/UNKNOWN, por script conforme plano. Não transportado por script nem associado a URL/índice. |
| PolicyValidationLimits.metaElements | Máximo 500 meta[http-equiv] compartilhado com a visita atual; excesso marca cobertura SEC-011 parcial. |
| PolicyValidationLimits.policyLength | Máximo 65536 unidades UTF-16 de content para a interpretação nova; excesso não é analisado e torna cobertura SEC-011 parcial, sem alterar SEC-002/013. |
| PolicyValidationLimits.integrityLength | Máximo 16384 unidades UTF-16 por integrity não vazio; excesso → UNKNOWN. Não é limite da alocação de getAttribute. |
| PolicyValidationLimits.integrityTokens | Máximo 256 tokens por atributo dentro do limite de tamanho; sem USABLE nem INVALID conclusivo até o corte → UNKNOWN. USABLE comprovado basta para existência. |
| NewFinding.severity | MEDIUM para SEC-011; LOW para SEC-012. |
| NewFinding.evidenceConfidence | HIGH para ambas, referente à observação/classificação declarativa. |
| NewFinding.riskConfidence | LOW para ambas; exposição/efetividade não demonstradas. |
| ActiveScan.evaluations | Exatamente dez avaliações únicas SEC-002/005/006/009/010/011/012/013/014/015. Demais invariantes de scanId/documentId, referências e zero correlações preservadas. |

## Observações, evidências e relações

inspectMetaCsp acrescenta frameAncestors: FrameAncestorSummary sem mudar policies/status/inline legados. inspectResources acrescenta integrityValidation: SRIValidationSummary sem mudar resources/resourceCoverage/scriptCoverage. O mesmo valor integrity origina hasIntegrity e a classificação nova; a leitura nunca sai da origem.

Novas evidências agregadas: kind csp-frame-ancestors, source meta, facts FrameAncestorSummary; kind sri-validation, source resource, facts SRIValidationSummary. Cada variante usa o envelope existente (evidenceId, scanId, documentId, observedAt, limitations). No máximo uma de cada por análise; se coleta integralmente indisponível, omitir a evidência e expressar UNAVAILABLE na cobertura. Resumo sem espaço não sustenta finding.

Objetos strict com campos extras rejeitados, listas/strings herdadas limitadas. Sem texto de política, digest, token, URL, índice DOM, contagem por script, tamanho exato ou erro bruto. Cobertura e reasons usam mensagens fixas, não dados da página. IDs/documento só no envelope de análise existente.

## Estados e limites herdados

SEC-011: declaração → FAILED; sem declaração e status insuficiente → NOT_EVALUATED; COMPLETE sem meta → NOT_APPLICABLE; COMPLETE com meta → PASSED. SEC-012: inválido → FAILED; sem inválido e status insuficiente → NOT_EVALUATED; COMPLETE sem aplicáveis → NOT_APPLICABLE; COMPLETE com aplicáveis → PASSED. Positivo exige evidência preservada do contexto.

Limites herdados de recursos (500 fatos/1000 elementos) e evidências (1000) não aumentam. Recursos não representados e corte de enumeração reduzem cobertura nova; não inferir ausência em elementos não visitados. Anexar resumos após evidências antigas; preservar espaço/ordem das anteriores. No máximo um finding por regra, somente em FAILED, referências positivas válidas do mesmo scanId/documentId. Resultados interrompidos continuam sem evidências de contexto perdido.
