# Modelo de dados incremental — v1.2.0

**Estado**: contratos propostos, sem código. Este documento é a fonte canônica dos campos novos/restringidos. Identificadores técnicos em inglês. Campos de identidade, datas, evidências, cobertura e vínculos não listados preservam src/contracts/scan.ts e results.ts.

## Campos canônicos

| Campo exato | Restrição e semântica |
|---|---|
| InlineContext.context | Enum SCRIPT_ELEMENT ou SCRIPT_ATTRIBUTE; único no resumo do documento |
| InlineContext.declarationObserved | Booleano; token completo observado nas listas de scripts/fallback pertinentes ao contexto, mesmo se sombreado/neutralizado; nunca inclui estilos isolados |
| InlineContext.effect | Enum ALLOWS_UNSAFE_INLINE, NO_EFFECTIVE_UNSAFE_INLINE ou UNKNOWN; permite se alguma política permite, senão UNKNOWN se alguma não é determinada, senão sem efeito. ALLOWS_UNSAFE_INLINE exige declarationObserved true |
| InlineContext.modifiers | Array único de 0–3 enums SHADOWED, NONCE_OR_HASH, STRICT_DYNAMIC, somente fatos realmente observados; não contém valores das fontes. Vários podem coexistir em políticas distintas |
| InlineObservation.contexts | Array 0–2 de InlineContext, contextos únicos; vazio quando nenhuma meta CSP é observada; havendo meta, representar ambos os contextos, usando UNKNOWN quando necessário |
| InlineObservation.status | COMPLETE, PARTIAL ou UNAVAILABLE, específico da SEC-013; limite/erro/unknown durante inspeção torna PARTIAL, falha total sem observação UNAVAILABLE. Sem meta acessível pode ser COMPLETE com contexts vazio, mas a avaliação é NOT_EVALUATED |
| CredentialSummary.credentialClasses | Array único 0–3 de PASSWORD_CANDIDATE, API_SECRET_CANDIDATE, CLIENT_SECRET_CANDIDATE; agregação por área, após exclusões do plano; vazio se credentialStatus UNAVAILABLE |
| CredentialSummary.credentialStatus | COMPLETE, PARTIAL ou UNAVAILABLE, independente do status JWT; positivo anterior à falha exige PARTIAL, nunca UNAVAILABLE. Escaneamento concluído sem candidato admite COMPLETE com array vazio |
| NewFinding.severity | MEDIUM para SEC-013 e SEC-014 |
| NewFinding.evidenceConfidence | HIGH para ambas: confiança na observação/classificação determinística, não na validade ou risco |
| NewFinding.riskConfidence | MEDIUM para SEC-013; LOW para SEC-014 |
| ActiveScan.evaluations | Exatamente oito avaliações com IDs únicos SEC-002/005/006/009/010/013/014/015; demais invariantes de referência/contexto preservadas |

InlineObservation estende o retorno de inspectMetaCsp sem substituir policies/status da SEC-002. CredentialSummary estende cada retorno de inspectStorage e a evidência storage existente, mantendo area e jwtLike; não cria observação por entrada. A variante csp-inline usa source meta, facts InlineContext e o envelope de identidade existente. Não acrescentar fonte, permissões ou acesso a headers.

## Invariantes de origem e limites

- Só campos allowlist saem das funções injetadas. Objetos strict; campos extras rejeitados na validação e nunca copiados na projeção.
- Não aceitar política, fonte CSP, nonce/hash, chave original/normalizada, valor, tamanho exato, fragmento, fingerprint ou exceção da página em qualquer campo novo.
- Aplicar os limites e heurísticas do plano na origem, antes do retorno: 500 elementos/políticas CSP novos, 1000 entradas por área, 256 unidades de chave, 4096 valor candidato, 65536 conteúdo CSP inline; máximo de API/client 256. Limite adicional afeta só cobertura nova.
- credentialStatus e InlineObservation.status são projetados em cobertura das novas regras, não nos estados JWT/unsafe-eval legados.
- Evidência adicional respeita orçamento global de 1000. Sem espaço, marcar cobertura nova parcial, sem deslocar evidência legada nem gerar finding sem referência.

## Estados e relações

SEC-013: positivo com evidência → FAILED; ambos os contextos determinados, pelo menos uma política e cobertura completa sem positivo → PASSED; demais → NOT_EVALUATED. SEC-014: positivo com evidência em alguma área → FAILED; duas áreas completas sem positivo → PASSED; demais → NOT_EVALUATED. Nenhuma das regras novas usa NOT_APPLICABLE.

No máximo um finding por regra, somente em FAILED, com evidências positivas sanitizadas do mesmo scanId/documentId. Incerteza não produz finding sem positivo e nunca autoriza PASSED. Validação de resultados interrompidos, referências, IDs e ausência de correlações segue o contrato atual ampliado a oito regras.
