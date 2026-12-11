# Modelo de dados — WebSentinelKit v1.1.0

**Feature**: [spec.md](spec.md) | **Contratos existentes**: `src/contracts/scan.ts`, `src/contracts/results.ts`

## Observação de destino de formulário

### Entidade: `FormTargetObservation`

Um item por ação padrão ou alternativa de envio observada no documento principal.

| Campo | Tipo/limite | Regra |
|---|---|---|
| `evidenceId`, `scanId`, `documentId`, `observedAt` | IDs/data existentes | Reutilizam a base estrita de evidência; pertencem à mesma análise/documento |
| `kind`, `source` | literal `form` | Nova variante de evidência e nova fonte no contrato |
| `facts.scheme` | enum `http` / `https` | Somente esquema resolvido, sem URL |
| `facts.targetKind` | enum `FORM_ACTION` / `SUBMITTER_FORMACTION` | Distingue destino padrão de alternativa |
| `limitations` | lista existente de texto limitado | Descreve limites de snapshot/cobertura, sem conteúdo da página |

A cobertura é independente para formulários. Um `http` observado é evidência positiva mesmo quando outra observação está incompleta. Ausência de formulário aplicável é `NOT_APPLICABLE`; cobertura desconhecida sem positivo é `NOT_EVALUATED`.

## Resumo de CSP meta

### Entidade: `CspMetaPolicySummary`

Um item sanitizado por política CSP meta inspecionada. Não existe campo de texto bruto.

| Campo | Tipo/limite | Regra |
|---|---|---|
| `evidenceId`, `scanId`, `documentId`, `observedAt` | IDs/data existentes | Reutilizam a base estrita de evidência |
| `kind`, `source` | literal `meta` | Reutiliza a variante meta existente |
| `facts.cspPresent` | booleano | `true` para uma declaração CSP meta identificada; não significa CSP globalmente presente/ausente |
| `facts.scriptPolicy` | enum existente | `ALLOWS_UNSAFE_EVAL`, `BLOCKS_UNSAFE_EVAL` ou `UNKNOWN`, conforme a lista aplicável observada |

Para cada política, `script-src` precede `default-src`; diretivas não aplicáveis não contribuem. `UNKNOWN`, nenhuma meta observada ou ausência de lista aplicável nunca significa `PASSED`. Cobertura deve registrar parsing incompleto sem incluir o conteúdo original.

## Avaliação, finding e knowledge

- `RuleEvaluation` e `Finding` mantêm campos, estados e referências existentes; `ScanResult.evaluations` passa a conter exatamente os seis IDs ativos: SEC-002, SEC-005, SEC-006, SEC-009, SEC-010 e SEC-015.
- SEC-015 e SEC-002 usam severidade proposta MEDIUM e confiança da evidência/risco compatíveis com o padrão existente; a revisão de aceitação deve ratificar a classificação antes de codificá-la.
- Knowledge continua recebendo somente `ruleId`. Duas queries fixas novas se juntam às quatro atuais; nenhum dado de formulário, URL, CSP ou contexto da análise entra na recuperação.
- En-US e pt-BR alteram somente textos de apresentação; IDs, enums, fatos e severidade permanecem canônicos.
