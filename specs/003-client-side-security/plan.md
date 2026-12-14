# Plano incremental — WebSentinelKit v1.2.0

**Feature**: `003-client-side-security` | **Data**: 2026-12-12 | **Spec**: [spec.md](spec.md)

**Estado**: planejamento aprovado em 2026-12-12; execução funcional registrada em tasks.md e validation-t006.md. T005 permanece adiada. Git permanece em main; o identificador da feature não implica branch criada.

## Resumo

Estender os coletores CSP/storage e fatos sanitizados para SEC-013/014; ampliar contratos/scanner para oito regras; reutilizar recomendações estáticas bilíngues e retrieval opcional por duas queries fixas. Preservar serialização por chrome.scripting: helpers das funções injetadas devem continuar locais a elas.

## Contexto técnico

- TypeScript estrito, Chrome MV3/WXT, React, Zod, Vitest e Playwright existentes; Node 24/pnpm 11 conforme package.json. Nenhuma dependência nova.
- Análise efêmera local do documento principal autorizado; sem persistência de snapshots/segredos.
- Limites herdados: 500 elementos meta[http-equiv], 500 resumos CSP, 1000 entradas por área storage e 1000 evidências por análise. Não ampliá-los nem deslocar evidências das seis regras antigas.
- Limites novos só da interpretação adicional: chave até 256 unidades UTF-16; valor candidato até 4096; CSP inline até 65536 unidades UTF-16 por conteúdo meta e 500 políticas analisadas. Exceder marca cobertura nova PARTIAL, sem alterar fatos/cobertura antiga. Não representam limite de bytes da leitura getItem/getAttribute existente.
- Processamento adicional linear dentro desses limites, regex sem retrocesso não limitado, sem recursão, estimativa de entropia ou detector universal.
- Validação futura: RED → GREEN → ajuste local; typecheck, suites, build e Chrome. Nenhum teste funcional foi executado agora.

## Verificação da constituição

| Gate | Antes do desenho | Depois do desenho |
|---|---|---|
| I/II: SDD e simplicidade | Reuso incremental | Spec/contratos e seis tarefas; sem refatoração arquitetural |
| III/VII: segurança/evidência | Riscos potenciais e limites | Declaração/efeito e observação/risco distintos |
| IV: privacidade | Segredos transitórios só na origem | Allowlist, canários e erros sem texto da página |
| V/VI/VIII/IX: local/passivo/determinístico | Consentimento e documento atuais | Sem validação externa/IA runtime; fallback estático |
| X: privilégio mínimo | Quatro permissões atuais | Sem hosts/dependências/permissões novas |
| XI/XII: testes/transparência | TDD e regressão planejados | Matriz/quickstart e rastreabilidade OWASP |
| Idiomas | Documentação pt-BR | Código/testes em inglês; UI en-US e pt-BR |
| Expansão de escopo | Planejamento autorizado | Aprovação explícita antes de executar T001 |

Nenhuma violação/exceção proposta. Aprovação de implementação é gate futuro de governança, não bloqueio técnico do planejamento.

## Decisões de desenho

### SEC-013 — contextos e classificação

Reutilizar a leitura/parser de src/collectors/meta-csp.ts da SEC-002, tokenização ASCII e primeira ocorrência de diretiva. Acrescentar interpretação inline na mesma função serializável; conservar exatamente a projeção policies/status de unsafe-eval. Listas separadas por vírgula são interpretadas adicionalmente para SEC-013, sem corrigir incidentalmente a regra antiga. Meta fora de head ou contexto de aplicação indeterminável não sustenta positivo novo: marcar incerteza. Não inferir se meta dinâmica já teve efeito.

| Contexto | Primeira diretiva presente, inclusive vazia |
|---|---|
| SCRIPT_ELEMENT | script-src-elem → script-src → default-src |
| SCRIPT_ATTRIBUTE | script-src-attr → script-src → default-src |

Cadeias independentes, sem fallback entre elem e attr. Referências: documentação Mozilla de [script-src-elem](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Security-Policy/script-src-elem) e [script-src-attr](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Security-Policy/script-src-attr).

Comparar token completo com aspas simples sem distinguir caixa ASCII. Nonce/hash que corresponda à gramática CSP ou strict-dynamic na lista selecionada neutraliza a autorização ampla por unsafe-inline nos dois contextos. Ver [CSP3 §6.7.3.2](https://www.w3.org/TR/2026/WD-CSP3-20261208/#allow-all-inline). Validar gramática na origem, sem verificar força/correspondência com script/digest real. Fonte malformada não neutraliza; unsafe-hashes não restaura autorização ampla; fonte de outra diretiva/política não neutraliza a lista avaliada.

Retornar dois resumos agregados por contexto. declarationObserved considera apenas script-src-elem/script-src-attr/script-src/default-src, inclusive listas sombreadas pertinentes ao contexto. effect é ALLOWS_UNSAFE_INLINE se alguma política permite o contexto; senão UNKNOWN se alguma não foi determinada; senão NO_EFFECTIVE_UNSAFE_INLINE. Categorias fixas explicam sombreamento/neutralização. Não calcular interseção de políticas.

- Positivo utilizável em qualquer contexto: FAILED, um finding agregado SEC-013.
- Sem positivo, cobertura completa, ao menos uma política e dois contextos determinados: PASSED somente nas declarações observadas.
- Demais casos: NOT_EVALUATED. Não usar NOT_APPLICABLE para ausência de meta, estilos isolados ou ausência de inline real.
- Declaração sombreada/neutralizada é informativa sem finding. NO_EFFECTIVE_UNSAFE_INLINE não significa bloquear todo inline: scripts específicos ainda podem ser autorizados.

### SEC-014 — heurísticas propostas

Reutilizar as duas chamadas a inspectStorage. Classificar JWT por entrada com o detector existente antes das heurísticas; manter seu comportamento e a exclusão exclusivamente por entrada.

Normalizar chave apenas localmente: trim de espaços ASCII, minúsculas ASCII e remoção de underscore, hífen, ponto e espaço ASCII. Exigir igualdade com a lista fechada; nunca substring. Nem chave normalizada sai da origem.

| Categoria | Nomes normalizados | Valor após trim |
|---|---|---|
| PASSWORD_CANDIDATE | password, passwd, userpassword, accountpassword | 8–4096 unidades UTF-16; não exigir mistura de classes para preservar frases secretas |
| API_SECRET_CANDIDATE | apisecret, apikey | 20–256 caracteres ASCII de [A-Za-z0-9_+/.=~-], ao menos letra e dígito |
| CLIENT_SECRET_CANDIDATE | clientsecret | Mesma forma da categoria API |

Senhas e segredos de integração/API ou clientes OAuth justificam as classes pelo acesso de scripts ao storage da origem. Não incluir token/secret genéricos, PIN ou PEM. A forma não comprova credencial privada, válida ou utilizável.

**Ajuste da aprovação de implementação (2026-12-12)**: baixa entropia não é filtro de exclusão; senhas numéricas/repetitivas permanecem elegíveis e API/client não exigem quatro caracteres distintos. Máscaras de placeholder continuam excluídas.

**Exclusões, em ordem, antes de positivo nas três classes**:

1. Ausente/vazio após trim e JWT reconhecido pelo detector herdado.
2. Lista fechada sem distinguir caixa ASCII: null, undefined, none, true, false, password, password123, changeme, change-me, replace-me, your-api-key, your_api_key, your-client-secret, your_client_secret, example, sample, dummy, test, redacted, [redacted], <redacted>. Também marcadores completos <...>, ${...} ou {{...}}, strings só de asteriscos ou x (qualquer caixa),.
3. UUID canônico; URL absoluta HTTP(S); e-mail de forma simples ^[^\s@]+@[^\s@]+\.[^\s@]+$; prefixos pk_, publishable_, public_ ou anon_ sem distinguir caixa. São filtros conservadores de possíveis dados públicos, não prova de publicidade. Não excluir todo hexadecimal.
4. Chave elegível com valor iniciado em { ou [ não é analisada recursivamente e torna a cobertura heurística PARTIAL. Chave acima de 256 ou valor candidato acima do máximo da classe também torna a cobertura PARTIAL. Valor curto/forma incompatível é negativo para esta heurística, não prova de segurança.

Agregação só de categorias únicas por área, sem contagem por entrada, chave, valor, tamanho exato, digest/fingerprint, prefixos/sufixos. Preservar positivo antes de erro/mutação/limite; credentialStatus é separado do status JWT, inclusive em exceção após candidato não JWT.

SEC-014 combina ambas as áreas em uma avaliação e até um finding: positivo com evidência → FAILED; ambas completas sem positivo → PASSED; incerteza sem positivo → NOT_EVALUATED. Storage vazio acessível é completo. Restrições canônicas em [data-model.md](data-model.md).

### Integração e fronteiras

- Ampliar ruleIdSchema/resultado para oito e incluir LOW para riskConfidence da SEC-014. Não mudar classificações das seis anteriores.
- Estender fatos storage com categorias/cobertura próprias. Nova variante mínima csp-inline, source meta, comporta até dois resumos. sanitizeEvidence aplica allowlist estrita; a sanitização principal ocorre antes do retorno da função injetada.
- Mesmo scanId/documentId, frame 0 e consentimento. Coberturas próprias evitam degradar JWT/unsafe-eval por limites novos.
- Respeitar 1000 evidências: anexar resumos novos só no espaço disponível, sem remover evidência antiga. Resumo omitido reduz cobertura nova e não sustenta finding. IDs/referências estritos continuam.
- UI explica área/categoria e declaração/efeito, evidência/risco e cobertura. Remediações determinísticas: remover autorização ampla/refatorar handlers e revisar nonce/hash adequados; minimizar credenciais no storage e revisar necessidade/vida útil. Não recomendar sessionStorage como proteção contra scripts; não implementar cookies.

## Recuperação semântica incremental

Critérios e levantamento textual em [research.md](research.md). Exatamente duas queries, sem alternativas novas:

- SEC-013: `How can unsafe-inline in a script CSP be replaced with nonces, hashes, and external scripts or event listeners?`
- SEC-014: `Why should passwords, API secrets, and client secrets not be kept in localStorage or sessionStorage accessible to JavaScript?`

Futuro overlay knowledge/v1.2 e scripts derivados dos incrementais existentes. Não reexecutar geradores antigos sobre seus diretórios. Rotas/índices das seis regras antigas permanecem exatos; somente SEC-013/014 ranqueiam a união dos 194 chunks. Estender minimamente os validadores hoje fixos para as duas queries v1.1, sem generalização arquitetural.

Reutilizar Xenova/all-MiniLM-L6-v2, revisão b93c588d2682bc2c3ced0fae8a50f3f48004185a, 384 dimensões, q8/CPU, mean pooling, normalize, truncation e tokenizerMaxLength 512. Futuramente gerar somente dois vetores de query offline com pesos verificados pela proveniência; zero vetores de chunks se não houver lacuna. Agora não gerar vetores, instalar dependências ou baixar pesos. Se modelo/runtime offline faltar, registrar bloqueio de T005; não presumir autorização de download.

Congelar relevância/rótulos com hash antes de geração/ranking. Hit@3 = 1 por regra; Precision@3 média ≥ 0,5, registrando também valores individuais. Revisão humana confere sustentação de cada trecho, sem aprovar pelo score. Falha de métrica/revisão exige registrar o resultado e novo protocolo aprovado antes de repetir, sem ajustar rótulos retrospectivamente. Score baixo não comprova lacuna. Chunk novo só após demonstrar afirmação sem apoio e aprovar fonte/revisão/licença; não previsto agora.

## Estrutura e fases

Documentos desta feature: spec.md, plan.md, tasks.md, research.md (decisões/relevância), data-model.md (restrições canônicas), contracts/interfaces.md (fronteiras), quickstart.md (validação futura), checklists/requirements.md (gate Spec Kit). Auxiliares delimitados às obrigações do fluxo.

| Fase | Componentes reutilizados/estendidos futuramente |
|---|---|
| Contratos | src/contracts/scan.ts, src/contracts/results.ts, src/collectors/sanitize.ts |
| US1 | src/collectors/meta-csp.ts, src/security/csp.ts; testes CSP existentes e tests/security/csp-inline.test.ts novo |
| US2 | src/collectors/storage.ts, src/security/storage.ts; testes storage existentes e tests/collectors/storage-credentials.test.ts novo |
| Integração US1/US2 | entrypoints/background.ts, src/security/scanner.ts, src/security/recommendations.ts, src/i18n/dictionaries.ts, src/sidepanel/results.tsx |
| Recuperação | src/knowledge/retrieve.ts, src/knowledge/load.ts, src/i18n/owasp-pt.json, src/i18n/knowledge.ts; novos knowledge/v1.2/{relevance,index,manifest,evaluation}.json, knowledge/v1.2/REVIEW.md, scripts/embed-knowledge-v1.2.mjs, scripts/evaluate-knowledge-v1.2.mjs, tests/knowledge/v1-2-artifacts.test.ts |
| Validação | tests/contracts/, tests/collectors/, tests/security/, tests/integration/scanner.test.tsx, tests/sidepanel/, tests/browser/; specs/003-client-side-security/validation-t006.md futuro |

Fase 0: decisões sem spike; fase 1: dados/contratos/validação; fase 2: [seis tarefas](tasks.md). Nenhuma implementação faz parte desta entrega de planejamento.

## Matriz mínima de validação futura

| Área | Positivos | Negativos | Bordas e fronteiras |
|---|---|---|---|
| SEC-013 | unsafe-inline aplicável em cada contexto; default-src; política permissiva entre múltiplas | estilos; substring/sem aspas; específica restritiva; nonce/hash válido; strict-dynamic isolado/combinado | duplicadas nas duas ordens, lista vazia, fonte malformada, vírgulas, metas fora de head/dinâmicas, ausência/inacessível, 500/501 e tamanho, cobertura parcial com/sem positivo, canários de CSP/nonce/hash |
| SEC-014 | três classes em cada área; segredo hexadecimal elegível; candidato não JWT junto a JWT | vazios, todos os placeholders/filtros públicos, chave fora da lista, valor curto/incompatível, JWT sob chave elegível | 7/8/4096/4097 senha; 19/20/256/257 API/client; chave 256/257; 1000/1001 entradas; JSON; mutação/erro antes/depois de positivo; canários em chave/valor/exceção |
| Integração | oito avaliações; finding agregado; UI EN/PT | recusa de consentimento; retrieval indisponível sem alterar finding | navegação/reload e resultado tardio, campos extras/IDs cruzados, limite global de evidências, equivalência semântica das seis antigas |
| Retrieval | duas queries, critérios congelados, métricas e revisão humana | índice adulterado/ausente e modelo local indisponível | igualdade de bytes/vetores/top-3/ordem/scores históricos, traduções rastreáveis, nenhuma inferência runtime |

## Decisões pendentes e bloqueios

Aprovação humana deste desenho (incluindo expansão, severidade/confianças/heurísticas) antes de T001; revisão humana de rankings permanece futura em T005. Nenhum bloqueio técnico comprovado. Modelo/runtime offline e concordância com Chrome serão verificados nas tarefas futuras; se falharem, registrar bloqueio e revisar o desenho antes da aceitação. Não houve download ou spike.
