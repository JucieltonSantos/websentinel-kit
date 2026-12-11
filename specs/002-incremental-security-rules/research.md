# Pesquisa e decisões — WebSentinelKit v1.1.0

**Feature**: [spec.md](spec.md) | **Data**: 2026-12-11

A pesquisa ficou restrita à constituição, spec/plano V1, contratos, coletores, scanner, testes e artefatos OWASP diretamente relevantes. Não foram reexecutados spikes nem alteradas conclusões históricas.

## Decisões

| Tema | Decisão | Evidência e motivo | Alternativas não adotadas |
|---|---|---|---|
| Identificadores | Usar `SEC-002` e `SEC-015` | `src/contracts/scan.ts` e `src/security/scanner.ts` usam IDs com hífen; SEC-002 já está no enum geral, embora ainda não ativo no resultado V1 | Criar IDs sem hífen ou atribuir outro número |
| Ação de formulário | Observar a ação padrão e `formaction` de submitters aplicáveis, usando resolução HTML do navegador | `src/collectors/resources.ts` demonstra resolução contra `document.baseURI`, mas `src/contracts/scan.ts` não possui fatos de formulário | Inspecionar apenas `action`; usar regex de URL; enviar uma submissão de teste |
| CSP meta | Examinar `script-src`, com fallback para `default-src` apenas quando `script-src` falta; comparar o token completo ASCII case-insensitive e ignorar directives não relevantes | CSP3, seção 4.4.1, descreve a lista usada para compilação de strings e o token; a seção 3.3 descreve entrega via meta. A fonte CSP OWASP está fixada no corpus local | Ler headers, inferir CSP ausente, reconstruir política efetiva completa ou analisar código executado |
| Dados transportados | Projetar somente esquema/categoria de destino e resumo CSP; sanitizar antes de mensagens | Constituição IV e contrato estrito `src/contracts/scan.ts`; não há necessidade funcional de enviar valores originais | Transportar URL ou conteúdo da política para reduzir lógica no evaluator |
| Cobertura | Aplicar precedência existente: risco positivo conhecido falha mesmo com cobertura parcial; `PASSED` exige cobertura completa; falta de evidência não é segurança | `specs/001-web-security-poc/spec.md`, RF-004, e `src/contracts/scan.ts` | Tratar resultado parcial como `PASSED` |
| OWASP | Reusar a revisão CSP já incluída, pendente de revisão humana de relevância para ambas as recomendações | `knowledge/sources/Content_Security_Policy_Cheat_Sheet.md` inclui submissões/form-action, diretivas CSP e o token unsafe-eval; `knowledge/v1/corpus.json` contém chunks correspondentes | Adicionar nova fonte ou mudar revisão antes de demonstrar lacuna |
| Embeddings | Manter os vetores de chunks e as quatro queries anteriores; adicionar duas queries fixas e suas métricas | `knowledge/v1` já tem chunks CSP; alterar somente queries preserva o universo de candidatos das quatro regras antigas | Rechunking, regeneração integral ou busca livre com dados da página |
| Arquitetura | Reutilizar background, consentimento, schemas, evaluator, UI e retrieval local; adicionar apenas módulos focados se necessário | `entrypoints/background.ts`, `src/security/scanner.ts` e `src/knowledge/load.ts` já concentram esses fluxos | Novo subsistema, backend, banco, LLM ou dependência sem necessidade |

## Critérios de pesquisa antes da implementação

- Fixar as duas queries e rótulos de relevância antes de rankings, com revisão humana de sustentação.
- Usar a semântica normativa de [CSP3 — compilação de strings](https://www.w3.org/TR/CSP3/#can-compile-strings) e [entrega via meta](https://www.w3.org/TR/CSP3/#meta-element); não transportar conteúdo CSP bruto.
- Confirmar igualdade dos quatro rankings e métricas históricos após a inclusão das queries novas.
- Verificar a disponibilidade dos pesos fixados apenas se necessário para calcular os dois vetores de query; se ausentes, obter autorização para download antes de prosseguir.
- Não declarar política efetiva completa, carregamento de formulário, transmissão de valores ou ausência de CSP com base nesta análise passiva.

## Bloqueios

Nenhum bloqueio para implementar detecção determinística. A construção de vetores das novas queries depende condicionalmente da disponibilidade de pesos verificados do modelo; eles não são parte do repositório. Isso bloqueia somente a atualização do índice semântico, não as regras nem o fallback determinístico.