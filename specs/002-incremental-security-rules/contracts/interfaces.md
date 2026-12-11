# Contratos de interface — WebSentinelKit v1.1.0

**Estado**: contrato proposto para implementação; não altera código nesta etapa.

## Coleta declarativa

### Formulários

A função de coleta recebe o contexto do documento já autorizado e retorna uma observação limitada com lista de fatos `{ scheme, targetKind }` e estado de cobertura. `scheme` aceita somente `http`/`https`; `targetKind` distingue ação padrão de `formaction` de submitter aplicável. Nenhum campo aceita URL, origem, caminho, query, fragmento, método, nome ou valor de controle. A coleta não dispara evento, clique, requisição nem submissão.

A resolução deve seguir as APIs/regras de URL HTML do navegador, inclusive destino padrão, `document.baseURI`, controles de envio aplicáveis e associação de formulário. Resultados inválidos reduzem cobertura; fatos positivos conhecidos permanecem disponíveis.

### CSP meta

A função de coleta recebe somente o documento autorizado e retorna resumos estritos de políticas meta identificadas. Por declaração, o dado normalizado informa presença e um de `ALLOWS_UNSAFE_EVAL`, `BLOCKS_UNSAFE_EVAL` ou `UNKNOWN`. O conteúdo `content`, nonces, hashes, hostnames e demais fontes são transitórios na origem e nunca integram o retorno.

O resumo avalia `'unsafe-eval'` como token-fonte completo, com comparação ASCII case-insensitive, na lista de `script-src`, ou na de `default-src` quando a primeira diretiva está ausente. Usa a primeira ocorrência de diretiva duplicada. Sem política/diretiva interpretável retorna cobertura insuficiente; não afirma ausência de CSP.

## Evidência e mensagens

A extensão dos contratos em `src/contracts/scan.ts` acrescenta fonte/evidência `form`; a variante `meta` existente é reutilizada se comportar os resumos sem ambiguidades. `sanitizeEvidence` permanece a fronteira obrigatória antes de qualquer mensagem. `src/contracts/results.ts` valida exatamente seis avaliações ativas e as mesmas relações entre finding/evidência/estado.

Lista de avaliações ativas: `SEC-002`, `SEC-005`, `SEC-006`, `SEC-009`, `SEC-010`, `SEC-015`. IDs seguem o formato com hífen do projeto. Nenhum contrato transmite política completa, destino ou dado de formulário.

## Avaliação e apresentação

- O evaluator é puro: contexto + fatos sanitizados + cobertura + IDs determinísticos → seis avaliações e findings relacionados.
- Estados seguem a precedência existente. `PASSED` requer cobertura completa; `FAILED` requer evidência positiva; falta de meta CSP aplicável é `NOT_EVALUATED`.
- O painel recebe somente o `ScanResult` validado e evidências sanitizadas. Os fatos novos são apresentados como declarações observadas e risco potencial.
- A troca en-US/pt-BR não inicia nova coleta, análise ou recuperação. Consentimento explícito continua anterior a coletores e knowledge.

## Recuperação

`getRelatedKnowledge(ruleId)` continua aceitando somente ID canônico. As duas novas queries são fixas e versionadas. Artefatos de índice preservam fontes/revisões/hashes e validação atuais; falha de integridade mantém avaliação e recomendação determinísticas, sem alterar finding, severidade, confiança ou cobertura.
