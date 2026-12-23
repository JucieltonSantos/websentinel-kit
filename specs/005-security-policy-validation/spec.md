# Especificação — WebSentinelKit v1.3.0 — Security Policy Validation

**Feature:** `005-security-policy-validation` | **Data:** 2026-12-18 | **Estado:** desenho aprovado pelo responsável em 2026-12-18; T001–T004 implementadas, validação funcional em validation-t006.md. T005 aprovada pelo responsável em 2026-12-23, com limitações documentadas; validação final e encerramento em docs/validation/release-1.3.0.md.

**Entrada:** adicionar CSP Ineffective Frame Ancestors e Invalid Subresource Integrity à v1.2.0 publicada, preservando oito regras, 390 testes, 194 chunks, oito queries e quatro permissões sem hosts. IDs propostos após consulta ao catálogo: **SEC-011** e **SEC-012**, respectivamente.

## Cenários e testes

### US1 — Identificar frame-ancestors declarado em meta CSP (P1)

Após consentir, a pessoa usuária recebe aviso de que a diretiva observada não é suportada por esse canal de entrega. A recomendação é configurar o header Content-Security-Policy no servidor. O resultado não afirma ausência de proteção contra clickjacking.

**Valor:** revelar erro declarativo sem inferir política HTTP ou exposição efetiva.
**Teste independente:** documentos sintéticos com políticas únicas/múltiplas, normalização e nomes semelhantes.

**Aceitação:**

1. Diretiva de nome completo frame-ancestors em pelo menos uma meta CSP: FAILED e até um finding agregado; valor vazio, repetição ou localização fora de head não transformam a declaração em proteção.
2. Caixa ASCII e espaços ASCII das diretivas seguem parsing CSP. Ocorrência somente em valor de outra diretiva, texto, comentário, nome semelhante, frame-src ou meta Report-Only não produz positivo.
3. Várias metas são inspecionadas independentemente; uma declaração positiva basta. Não transformar vírgulas em novas políticas dentro de uma meta.
4. Com meta CSP observável e cobertura completa sem a diretiva: PASSED somente para este erro declarativo. Sem meta CSP e com inspeção completa: NOT_APPLICABLE. Incerteza sem positivo: NOT_EVALUATED.
5. Severidade MEDIUM, confiança na evidência HIGH e no risco LOW. A interface explica que outras proteções não foram verificadas.

### US2 — Identificar SRI declarado sem metadado utilizável (P1)

Após consentir, a pessoa usuária distingue um script externo sem SRI de outro com integrity preenchido, porém sem candidato estrutural válido suportado pelo perfil SHA-256/384/512. A avaliação não consulta o recurso.

**Valor:** detectar erro na declaração sem alegar correspondência do digest ou comportamento do navegador.
**Teste independente:** scripts sintéticos com sintaxe, codificação, comprimentos e combinações de tokens controlados.

**Aceitação:**

1. Script HTTP(S) de origem diferente, conforme o escopo de SEC-010, com integrity preenchido e integralmente classificado sem candidato utilizável: FAILED e até um finding agregado SEC-012.
2. Pelo menos um candidato utilizável no mesmo atributo impede classificá-lo como inválido apenas por outros tokens malformados/desconhecidos. Cada script é avaliado separadamente: script válido não neutraliza outro inválido.
3. Candidato utilizável tem algoritmo reconhecido, codificação aceita pelo perfil documentado e digest representado de 32/48/64 bytes. Não rejeitar equivalentes Base64URL/padding admitidos nem opções ignoráveis por mera preferência por formato canônico.
4. Atributo ausente/vazio segundo a classificação histórica pertence exclusivamente à SEC-010 para aquele script. Não gerar SEC-012 duplicado. A mesma análise pode falhar ambas por scripts diferentes.
5. Sem scripts externos com integrity preenchido, com cobertura completa: NOT_APPLICABLE. Todos os candidatos aplicáveis utilizáveis e cobertura completa: PASSED, restrito à estrutura. Limite, erro, extensão fora do perfil ou ambiguidade sem inválido comprovado: NOT_EVALUATED.
6. Severidade LOW, confiança na evidência HIGH e no risco LOW. Não afirmar que o recurso foi baixado, executado, bloqueado, alterado ou que o hash corresponde ao conteúdo.

### Bordas e falsos positivos a evitar

- US1: duplicadas, diretiva nua, segmentos não ASCII, separadores, vírgula, espaços Unicode, metas dinâmicas/fora de head e ausência de content. Não confundir frame-src com frame-ancestors ou texto de valor com nome de diretiva.
- US2: três algoritmos e suas representações; case sensitivity; digest vazio/truncado/longo; padding interno/excessivo; comprimento impossível; múltiplos hashes da mesma força ou de forças distintas; opções; desconhecido isolado/misturado; aliases tolerados pelo Chrome; signatures fora do perfil; atributos enormes e DOM inacessível.
- Presença estrutural de digest não demonstra que a seleção do algoritmo mais forte resultará em correspondência. Uma declaração inválida pode provocar bloqueio ou ser ignorada; nenhum dos efeitos é inferido.
- Snapshot declarativo não atômico; sem shadow DOM, conteúdo de iframes, scripts removidos, recursos importados ou alterações posteriores. Código de página e exceções são dados não confiáveis.

## Requisitos

### Requisitos funcionais

- **FR-001:** produzir exatamente dez avaliações únicas, acrescentando SEC-011/012 e preservando semântica, severidades, confianças e recomendações de SEC-002/005/006/009/010/013/014/015.
- **FR-002:** reconhecer a diretiva frame-ancestors pelo parsing do nome completo em cada meta CSP e agregar observações; não inferir ausência de CSP, headers ou proteção contra framing.
- **FR-003:** recomendar entrega de frame-ancestors por Content-Security-Policy HTTP, distinguindo declaração observada e proteção efetiva desconhecida.
- **FR-004:** classificar SRI por script externo com integrity preenchido, considerando algoritmos suportados, codificação, tamanho e combinação de tokens; ausência pertence à SEC-010.
- **FR-005:** um token inválido não invalida candidato utilizável no mesmo atributo; incerteza de parsing/compatibilidade não sustenta finding nem PASSED.
- **FR-006:** estados seguem aplicabilidade comprovada, positivo com evidência, insuficiência e cobertura completa; no máximo um finding por regra, somente com evidências do documento autorizado.
- **FR-007:** sanitizar na origem antes de comunicação, logging ou exibição; transportar somente fatos fixos e cobertura, sem CSP, nonce, digest SRI, URL, fragmento ou erro bruto.
- **FR-008:** preservar consentimento explícito de uso único, isolamento do documento, invalidação por navegação/reload/redirect/mudança de aba ou perda de contexto, sem retomada implícita.
- **FR-009:** manter análise passiva e local, sem baixar scripts, calcular hashes de recursos, ler headers, realizar spikes HTTP/webRequest/debugger, acrescentar permissões/hosts, backend, banco ou LLM.
- **FR-010:** recomendações, evidências, limites e consentimento em en-US padrão/pt-BR, com classificações propostas das histórias; troca de idioma não coleta novamente.
- **FR-011:** planejar exatamente duas queries canônicas novas, priorizando os 194 chunks existentes e preservando bytes, embeddings, oito queries, rankings, scores e rotas históricas. Nenhuma inferência em runtime.
- **FR-012:** congelar relevância antes dos rankings novos; medir Hit@3/Precision@3, revisar sustentação humana e manter fallback determinístico. Fonte/chunk novo exige lacuna textual e aprovação próprias.
- **FR-013:** testes futuros com TDD, positivos/negativos/bordas, regressão das oito regras e canários nas fronteiras, incluindo Chrome real.
- **FR-014:** implementação autorizada somente para T001–T004 e a parte funcional/segurança/privacidade de T006. Não executar T005, gerar embeddings, adicionar dependências, alterar versão, gerar pacote, staging, commit, push ou tag. Preservar o research histórico de 004.

### Entidades principais

- **Resumo Frame Ancestors:** meta aplicável observada, declaração encontrada e cobertura própria.
- **Resumo SRI:** candidato aplicável observado, declaração inválida comprovada e cobertura própria, sem identificar script ou digest.
- **Avaliação/finding:** identidade e referências existentes, estado, justificativa e duas dimensões de confiança.
- **Query canônica:** pergunta fixa por regra; nunca recebe conteúdo da aplicação.

## Critérios de sucesso

- **SC-001:** dez avaliações únicas; resultados semânticos das oito regras anteriores idênticos para entradas equivalentes.
- **SC-002:** 100% dos casos de aceitação e borda definidos no plano têm resultado esperado, sem duplicidade por ausência de SRI nem falso positivo por mistura de tokens.
- **SC-003:** zero canários brutos de CSP, digests, URLs e exceções nas fronteiras verificadas; recusa e troca de documento impedem coleta/aceitação indevida.
- **SC-004:** textos novos equivalentes em en-US/pt-BR, com limites explícitos, sem alegar proteção/execução/validação de conteúdo.
- **SC-005:** duas queries novas, Hit@3 = 1 por regra e Precision@3 média ≥ 0,5; aprovação humana de ambas e igualdade dos oito rankings históricos, incluindo ordem e scores.
- **SC-006:** baseline de 390 testes preservada e novos testes aprovados, com validação Chrome, sem ampliar permissões, dependências ou arquitetura.

## Premissas

- Viável para planejamento com dados DOM e coletores existentes; implementação funcional aprovada; aceite integral depende das validações e da etapa semântica futura. Contagens são baseline, não testes executados nesta etapa.
- SEC-011/012 estão livres no enum/catálogo consultados; IDs e classificações foram aprovados pelo responsável neste ciclo. Não reutilizar SEC-004 (proteção contra clickjacking) nem SEC-010 (ausência declarada de SRI).
- O NO-GO de headers foi aprovado pelo responsável nesta sessão e permanece histórico, sem alteração de seu research. Este ciclo exclui novas investigações HTTP.
- Critérios específicos de parsing e compatibilidade estão no plano/pesquisa; diferenças não resolvidas devem reduzir cobertura em vez de gerar certeza indevida.


**Encerramento em 2026-12-23:** T001–T006 concluídas (6/6); humanReview: APPROVED; decisão APPROVED WITH DOCUMENTED LIMITATIONS. Gates e ZIP da versão 1.3.0 em [release-1.3.0.md](../../docs/validation/release-1.3.0.md). Estados PENDING e restrições de implementação nas seções anteriores são registros das respectivas etapas históricas, não o status atual. Sem publicação.
