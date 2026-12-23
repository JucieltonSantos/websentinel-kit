# Plano — WebSentinelKit v1.3.0 — Security Policy Validation

**Feature:** `005-security-policy-validation` | **Data:** 2026-12-18 | **Spec:** [spec.md](spec.md)
**Estado:** desenho e implementação T001–T004 aprovados em 2026-12-18; executados, com validação funcional registrada em validation-t006.md. Revisão humana APPROVED WITH DOCUMENTED LIMITATIONS em 2026-12-23; encerramento após gates finais da versão 1.3.0. Identificador de feature não implica branch Git criada.

## Resumo e contexto técnico

Ampliar inspectMetaCsp e inspectResources com dois resumos sanitizados; integrar avaliadores puros SEC-011/012, dez avaliações e recomendações bilíngues. TypeScript/WXT/MV3, Zod, React, Vitest e Playwright existentes. Sem dependência nova, persistência, serviço externo, banco, LLM ou inferência runtime. Mesmo documento principal consentido e quatro permissões sidePanel/activeTab/scripting/webNavigation, sem hosts.

Baseline v1.2.0 publicada: oito regras, 390 testes (382 Vitest + 8 Playwright), 194 chunks e oito queries. Contagens históricas, sem execução nesta etapa. Pesquisa e referências em [research.md](research.md); campos canônicos em [data-model.md](data-model.md).

## Verificação constitucional antes e depois do desenho

| Gate | Resultado do planejamento |
|---|---|
| SDD/governança | Spec → pesquisa/plano/contratos → seis tarefas; aprovação humana antes da implementação. |
| Simplicidade/privilégio mínimo | Dois coletores existentes, mesma arquitetura e permissões; sem subsistema ou refatoração adicional. |
| Segurança/evidência | Condições declarativas determinísticas, cobertura própria, nenhuma alegação de proteção efetiva. |
| Privacidade/local/passivo | Sanitização no documento, sem recurso remoto, dados brutos, persistência ou nova coleta sem consentimento. |
| Testes/idiomas | TDD e Chrome planejados; EN-US/PT-BR; documentação em português, código/testes futuros em inglês. |
| IA/abertura | Retrieval estático opcional, sem runtime de inferência; proveniência e congelamento histórico preservados. |

Conforme antes e após o desenho, sem exceção constitucional. Aprovação de planejamento não é implementação ou aceite.

## Critérios determinísticos

### SEC-011 — CSP Ineffective Frame Ancestors

Selecionar metas do DOM principal cujo http-equiv seja exatamente Content-Security-Policy em comparação ASCII case-insensitive, sem trim do valor enumerado. Preservar as saídas legadas da SEC-002/013, que têm seus próprios critérios. Inspecionar as metas no documento, inclusive fora de head/dinâmicas; o finding descreve a declaração atual, sem afirmar que a meta chegou a ser aplicada.

Cada content é uma política separada. Separar diretivas por ponto e vírgula, remover apenas whitespace ASCII nas extremidades de cada segmento, ignorar segmento vazio/não ASCII como manda o parser CSP; tomar o nome até o primeiro whitespace ASCII e converter apenas A–Z para minúsculas. Comparar nome completo frame-ancestors. Primeira diretiva duplicada prevalece; sua mera declaração, mesmo sem valor, é suficiente para este erro de canal. Nenhum valor/source-list precisa sair da origem ou ser avaliado para isso.

Não dividir content por vírgula: `default-src 'self', frame-ancestors 'none'` não cria uma diretiva frame-ancestors; `default-src 'self'; frame-ancestors 'none'` cria. `frame-ancestors=...`, `x-frame-ancestors`, token em valor, comentário/texto, frame-src e http-equiv Report-Only não contam. Case normalizado não autoriza normalizar whitespace Unicode como ASCII.

Positivo em qualquer meta → FAILED. Sem positivo: inspeção incompleta → NOT_EVALUATED; completa sem meta CSP → NOT_APPLICABLE; completa com meta e sem diretiva → PASSED somente para este erro. Content ausente/vazio não contém a diretiva e não comprova CSP válida. Um finding agregado MEDIUM/HIGH/LOW (severidade/evidência/risco). Recomendação: configurar frame-ancestors no header Content-Security-Policy; outras defesas e headers não foram avaliados.

### SEC-012 — Invalid Subresource Integrity

Reutilizar resolução de URL, HTTP(S), comparação de origem inclusive portas e booleano hasIntegrity da SEC-010. Somente scripts externos da fotografia representada; scripts inline, mesma origem, outros esquemas e outros elementos não são aplicáveis. Não inferir execução pelo tipo/tag. Ler integrity uma vez por script para derivar o booleano histórico (`!!value?.trim()`) e a classificação nova sem discrepância entre leituras. Ausente/vazio pela regra histórica é ABSENT e não gera SEC-012.

Para valor não vazio, examinar todos os tokens delimitados por whitespace ASCII (TAB/LF/FF/CR/SPACE; não Unicode). Identificadores canônicos reconhecidos por igualdade case-sensitive: sha256/sha384/sha512, seguidos por hífen. Perfil de compatibilidade aceita também sha-256/sha-384/sha-512 observados no código Chrome, sem recomendá-los como forma canônica. Não converter digest ou algoritmo para minúsculas.

Em cada token, separar opções a partir do primeiro `?`; opções formadas por VCHAR ASCII são ignoráveis, inclusive múltiplos `?`, sem invalidar o digest. Separar algoritmo do restante respeitando os aliases; não cortar hífens pertencentes ao Base64URL. Validar alfabeto Base64/Base64URL, normalizar `-`/`_` para `+`/`/` e aplicar decoding tolerante de Infra. Exigir bytes decodificados exatos:

| Algoritmo | Bytes | Base64 com padding usual / sem padding |
|---|---|---|
| SHA-256 | 32 | 44 / 43 caracteres |
| SHA-384 | 48 | 64 / 64 caracteres |
| SHA-512 | 64 | 88 / 86 caracteres |

Comprimento textual sozinho não basta. Padding interno/excessivo, resto 1 módulo 4 após o tratamento permitido, símbolo inválido ou tamanho de digest incorreto não são candidatos válidos. Não exigir bits residuais canônicos/reencoding idêntico quando o decoding tolerante aceita a representação. São operações sobre o atributo, não cálculo do hash do recurso.

Algoritmo desconhecido é ignorado como candidato SHA; somente desconhecidos/malformados e nenhum candidato válido → INVALID se a lista foi completamente classificada. Há uma exceção de cobertura: ed25519 identifica extensão de assinatura conhecida fora do perfil; não concluir invalidade universal por ausência de SHA nesse caso, usar UNKNOWN quando nenhum candidato SHA válido resolver o critério. VT (U+000B) no atributo e opções contendo caracteres fora de VCHAR também resultam UNKNOWN quando não há outro candidato SHA utilizável. São casos de divergência entre o perfil normativo e tolerâncias do navegador. Nova divergência descoberta em T006 bloqueia o caso até revisão documentada; não autoriza classificação ad hoc.

Classificação por atributo: candidato válido encontrado → USABLE, mesmo com outros tokens inválidos/desconhecidos; sem válido e com possibilidade não resolvida/limite → UNKNOWN; sem válido e lista completamente resolvida → INVALID. Não permitir que um válido num script esconda INVALID em outro. Um válido encontrado antes do limite basta para existência; se nenhuma classificação ficou comprovada, manter UNKNOWN. A cobertura de enumeração de scripts continua independente.

Agregação: INVALID comprovado com evidência → FAILED; sem inválido e cobertura parcial/indisponível → NOT_EVALUATED; completa sem candidato aplicável → NOT_APPLICABLE; completa com aplicáveis USABLE → PASSED somente para estrutura. Um finding agregado LOW/HIGH/LOW. A seleção normativa sha512 > sha384 > sha256 limita conclusões: USABLE não quer dizer que a lista passará na verificação real, especialmente com hash mais forte malformado. Não verificar CORS, bytes, correspondência, execução ou bloqueio.

## Coleta, limites e fronteiras

Estender funções serializáveis existentes com helpers internos; não importar parser para dentro de função injetada que perderia referências. Criar avaliadores em src/security/csp.ts e src/security/resources.ts. Classificar antes do retorno de executeScript; worker só valida/projeta enums/booleanos. Reaproveitar pipeline de consentimento, documentIds, conferência de resultado/frameId e revisões de contexto.

Limites canônicos de observação estão em data-model.md. Preservar 500 recursos, 1000 elementos visitados, 500 metas e orçamento de 1000 evidências históricos. Coberturas novas não degradam as antigas; esgotamento de recursos/candidatos ou erro afeta cobertura nova, com positivo já comprovado preservado. Acrescentar resumos após evidências antigas; se não couberem, não deslocar anteriores nem gerar finding sem referência. Limites não são garantia de tamanho alocado por getAttribute.

Nenhuma CSP, digest SRI, algoritmo desconhecido textual, URL, fragmento, caminho, nonce, hash derivado ou exceção bruta cruza o retorno, mensagem, logs, UI ou retrieval. Não registrar consola de página como evidência: erros nativos de SRI podem conter URL/digest. Canários de privacidade exercitam o que a extensão transporta/emite.

## Recuperação semântica

Exatamente duas queries canônicas novas, fixas antes de rankings:

- SEC-011: `Why is frame-ancestors ignored in CSP meta tags, and how should it be delivered in the Content-Security-Policy response header?`
- SEC-012: `How should valid SHA-256, SHA-384, or SHA-512 integrity metadata be declared and maintained for third-party scripts?`

Reutilizar 194 chunks/vetores e modelo/configuração atuais: Xenova/all-MiniLM-L6-v2, revisão b93c588d2682bc2c3ced0fae8a50f3f48004185a, 384 dimensões, q8/CPU, mean pooling/normalize e tokenizerMaxLength 512. Somente dois vetores de query novos offline no futuro; zero geração nesta etapa. Novo overlay knowledge/v1.3 com pins de ancestralidade v1/v1.1/v1.2. Rotas antigas continuam nos índices exatos, inclusive oito top-3/ordem/scores e bytes históricos.

T005 segue protocolo de research.md, congela rótulos antes dos rankings e exige Hit@3 = 1 por regra, Precision@3 média ≥ 0,5 e revisão humana de sustentação/EN/PT. Falta de modelo local não autoriza download/instalação. Falha de retrieval mantém findings e remediação determinística; falha dos gates bloqueia aceite sem alterar retrospectivamente critérios. Priorizar zero chunks novos; lacuna textual e aprovação antecedem qualquer expansão.

## Estrutura e execução futura

Documentos: spec.md, research.md, plan.md, data-model.md, contracts/interfaces.md, quickstart.md, checklists/requirements.md e tasks.md. Ponteiro Spec Kit em .specify/feature.json; Git não muda de branch.

| Tarefa | Arquivos principais futuros |
|---|---|
| T001 | src/contracts/scan.ts, results.ts; src/collectors/meta-csp.ts, resources.ts, sanitize.ts; testes de contratos/coletores |
| T002 | src/security/csp.ts; tests/security/csp-frame-ancestors.test.ts |
| T003 | src/security/resources.ts; tests/security/invalid-sri.test.ts |
| T004 | entrypoints/background.ts; src/security/scanner.ts, recommendations.ts; src/i18n/dictionaries.ts; src/sidepanel/results.tsx |
| T005 | src/knowledge/load.ts, retrieve.ts; src/i18n/owasp-pt.json; knowledge/v1.3; scripts/embed-knowledge-v1.3.mjs, evaluate-knowledge-v1.3.mjs |
| T006 | tests/browser/scanner.test.ts, security-races.test.ts, package.test.ts; demo/ten-rules.html; validation-t006.md |

Matriz e comandos de validação em quickstart.md. IDs, critérios, limites, classificações e tarefas aprovados pelo responsável em 2026-12-18. Implementação funcional autorizada somente para T001–T004 e parte de T006; não executar T005. Revisão humana semântica e aceite integral de T006 permanecem pendentes.

## Execução técnica de T005 — 2026-12-18

Execução de recuperação autorizada após aprovação funcional. Download dos quatro arquivos já fixados autorizado explicitamente após constatação de ausência local; pipeline idêntico, geração offline de dois vetores e zero chunks. Overlay v1.3 valida pins v1/v1.1/v1.2: somente bytes v1/v1.1 são necessários ao ranking novo, pois v1.2 contém queries independentes. A integridade integral de v1.2 é conferida no ledger/testes/avaliação; falha runtime nesse asset não degrada as regras novas. Nenhuma rota histórica foi redirecionada.

Primeiro ranking: Hit@3 100% em ambas, Precision@3 2/3 e 1/3, média 50%. Lacuna de especificidade normativa SRI mantida explícita, sem expansão do corpus ou rótulos alterados. Revisão [PENDING](../../knowledge/v1.3/REVIEW.md); evidências em validation-t005.md. A frase anterior “não executar T005” registra a autorização da etapa funcional; nesta etapa a execução técnica foi autorizada, sem autorização de release.


**Encerramento em 2026-12-23:** T001–T006 concluídas (6/6); humanReview: APPROVED; decisão APPROVED WITH DOCUMENTED LIMITATIONS. Gates e ZIP da versão 1.3.0 em [release-1.3.0.md](../../docs/validation/release-1.3.0.md). Estados PENDING e restrições de implementação nas seções anteriores são registros das respectivas etapas históricas, não o status atual. Sem publicação.
