# Viabilidade — WebSentinelKit v1.3.0 — HTTP Security Headers

**Data:** 2026-12-18. **Decisão técnica: NO-GO** para entregar SEC-001 e SEC-003 no escopo solicitado. Registro documental; não constitui aprovação humana, especificação aprovada ou autorização de implementação.

Não foi identificada uma estratégia suportada e suficientemente fundamentada que associe os headers da resposta principal original ao `documentId` efetivamente analisado, respeitando todos os requisitos. A conclusão mantém o bloqueio D03; não afirma impossibilidade universal de qualquer solução futura.

## Contexto recuperado

- [Constituição 3.1.0](../../.specify/memory/constitution.md): princípios III–VIII, X–XI e governança exigem evidência, consentimento, sanitização na origem, privilégio mínimo e aprovação da expansão antes da implementação.
- Especificações [V1](../001-web-security-poc/spec.md), [v1.1](../002-incremental-security-rules/spec.md) e [v1.2](../003-client-side-security/spec.md), com os respectivos planos/pesquisas e [tarefas finais v1.2](../003-client-side-security/tasks.md): identidade documental e cobertura próprias de cada fonte; CSP meta não comprova presença/ausência de headers.
- Decisões arquiteturais registradas no [checkpoint técnico](../../docs/checkpoints/technical-spikes.md): D02 permite observação experimental restrita; D03 proíbe uso integrado sem associação comprovada; D04/D06 preservam identidade, invalidação e limites de ciclo de vida. O checkpoint é histórico, anterior às releases; seus estados globais de produto não substituem a baseline atual.
- [SPIKE-002](../../docs/spikes/002-http-headers.md): aprovado somente como experimento. Capturou headers posteriores ao início, inclusive ausência observada com `headersAvailable: true`; não recuperou resposta anterior nem demonstrou vínculo documental. `documentId` esteve ausente nos cenários registrados; permissões e ciclo do worker têm limites explícitos.
- [SPIKE-004](../../docs/spikes/004-identity.md): encerrado parcialmente por aprovação humana em 2026-11-30. H01–H04 não demonstraram vínculo: nem eventos terminais, reload de mesma URL, redirect, commit ou remetente nativo forneceram o elo faltante. DOM/storage e invalidação tiveram resultados próprios, sem resolver headers. Término forçado não comprovou suspensão natural.
- Baseline informada: **v1.2.0 publicada, oito regras, 390 testes, 194 chunks e oito queries**. O [relatório de preparação](../../docs/validation/release-1.2.0.md) registra 382 Vitest + 8 Playwright; publicação é informação atual do responsável. Essas contagens não foram reexecutadas nesta etapa.

As oito regras preservadas são SEC-002/005/006/009/010/013/014/015. Variantes de evidência `header` já existentes nos contratos não significam capacidade integrada entregue.

## Verificação documental atual

Fontes primárias consultadas em 2026-12-18. Descrições de API são garantias documentadas; conclusão de viabilidade e rejeição de associações presumidas são análise técnica deste relatório.

| Fonte | Garantia relevante e consequência |
|---|---|
| [webRequest](https://developer.chrome.com/docs/extensions/reference/api/webRequest#event-onHeadersReceived) | `documentId` opcional identifica o documento solicitante; `requestId` relaciona eventos da requisição. Headers também são opcionais e redirects/autenticação podem produzir múltiplas respostas. Não documenta o vínculo ao documento resultante. |
| [webNavigation](https://developer.chrome.com/docs/extensions/reference/api/webNavigation#event-onCommitted) | Commit identifica o documento carregado, sem `requestId`. A documentação nega ordenação entre as duas APIs; eventos antigos podem chegar após nova navegação. Frame persiste entre documentos. |
| [scripting](https://developer.chrome.com/docs/extensions/reference/api/scripting#type-InjectionResult) e [MessageSender](https://developer.chrome.com/docs/extensions/reference/api/runtime#type-MessageSender) | Identificam o documento da execução/remetente. Essa confirmação não fornece o identificador da resposta que o criou. |
| [activeTab](https://developer.chrome.com/docs/extensions/develop/concepts/activeTab#what-activetab-allows) | Concede acesso temporário à origem principal, inclusive para webRequest. Pode sobreviver a navegação na mesma origem; portanto não representa consentimento documental nem invalidação automática da análise. |

Não foi encontrada mudança nessas garantias que justifique repetir H01–H04. Eventos adicionais, espera por `onCompleted`, duas leituras iguais ou um nonce de análise sem uma ponte autenticada à resposta não eliminam a ambiguidade. Igualar identificadores de APIs diferentes sem contrato semântico também não resolve.

## Estratégias e alternativas de aquisição

| Candidata | Avaliação |
|---|---|
| Quatro permissões atuais + DOM/meta | Confirma o documento, mas não disponibiliza os headers completos da resposta original. Ausência de meta não prova ausência de CSP. |
| Adicionar webRequest + activeTab | Caminho de observação MV3 plausível para resposta futura da origem autorizada; preserva o bloqueio de associação. Permissão adicional não cria a ponte documental. |
| Host opcional da origem exata | Alternativa de acesso se comprovadamente necessária. Não resolve identidade e pode conceder acesso persistente mais amplo que uma análise. Não recomendar host obrigatório amplo. |
| declarativeNetRequest | Não fornece o vínculo requerido: `getMatchedRules` retorna regra/aba/tempo; o evento com detalhes é restrito a extensões desempacotadas. Regras de alteração de headers ainda mudariam o objeto observado, contrariando a análise passiva. [Referência](https://developer.chrome.com/docs/extensions/reference/api/declarativeNetRequest#event-onRuleMatchedDebug). |
| debugger/CDP | Transporte suportado, com permissão `debugger` e aviso de sessão. Network associa resposta a request/loader/frame; Page associa frame a loader. Esses campos não documentam equivalência ao `documentId` das APIs de extensão. Uma eventual ponte autenticada entre contextos exigiria desenho e validação próprios; não foi demonstrada nem é descartada como impossibilidade. Não é solução aprovada do produto. [debugger](https://developer.chrome.com/docs/extensions/reference/api/debugger), [Network](https://raw.githubusercontent.com/ChromeDevTools/devtools-protocol/master/pdl/domains/Network.pdl), [Page](https://raw.githubusercontent.com/ChromeDevTools/devtools-protocol/master/pdl/domains/Page.pdl). |
| PerformanceNavigationTiming | Expõe tempos/metadados de navegação, não um inventário completo de CSP/HSTS da resposta original. [Interface normativa](https://www.w3.org/TR/2026/WD-navigation-timing-2-20261202/#sec-PerformanceNavigationTiming). |
| fetch/HEAD adicional | Produz outra resposta, potencialmente diferente por cache, autenticação, service worker ou estado do servidor. Não é prova da resposta original; excluído conforme a solicitação. |

Não houve novo spike, navegação experimental, captura de headers, requisição de teste à aplicação ou alteração de manifesto. A pesquisa acessou somente documentação pública.

## Matriz dos requisitos de segurança

| Requisito | Resultado nesta revisão |
|---|---|
| Coletar headers do documento principal | Captura posterior demonstrada apenas nos recortes do SPIKE-002; não retrospectiva. |
| Associar à resposta do documento analisado | **Bloqueado**, inclusive para reload de mesma URL e resposta final após redirect. |
| Consentimento explícito antes da coleta | Gate atual deve ser preservado. Gesto activeTab não substitui confirmação. Novo documento invalida a autorização anterior; observar uma resposta futura exigiria escopo de autorização específico, sem reutilizar silenciosamente o consentimento antigo para coletar conteúdo. |
| Navegação/reload/redirect | Descartar candidatos e evidências antigas; resposta intermediária não pode representar a final. Confirmar o novo documento não recupera a associação faltante. |
| Mudança de aba/janela, fechamento, perda de contexto/permissão/worker | Invalidar a operação e rejeitar eventos/resultados tardios; sem retomada implícita. Controles existentes não demonstram ciclo integrado de headers. |
| Evitar associação exclusivamente por URL/tabId/tempo | Preservado: essas correlações são rejeitadas, inclusive combinadas quando não fornecem prova documental. |
| Ausência comprovada versus indisponibilidade | Array disponível, completo e associado sem o header pode provar ausência. Campo ausente, evento perdido ou resposta não associável significa indisponibilidade. Array vazio sem vínculo não comprova ausência para o documento. |

A fonte indisponível não gera finding nem `PASSED`. Mantém-se a precedência existente: `NOT_APPLICABLE` por inaplicabilidade comprovada; `FAILED` por evidência utilizável; `NOT_EVALUATED` por insuficiência; `PASSED` somente com cobertura suficiente. Perda da identidade essencial interrompe a análise. Duas regras permanentemente `NOT_EVALUATED` não constituem entrega v1.3.0.

## Distinções que uma futura especificação deverá preservar

- **CSP:** header de enforcement, meta e Report-Only são fontes distintas. Report-Only monitora sem impor restrições; políticas de enforcement múltiplas se aplicam conjuntamente. Presença de header não prova proteção suficiente; ausência do header não prova ausência de toda CSP. Não alterar SEC-002/013 para calcular política completa. [CSP3 §§3 e 8.1](https://www.w3.org/TR/2026/WD-CSP3-20261208/).
- **HSTS:** aplicabilidade exige distinguir HTTPS autenticado de HTTP, hosts DNS de IPs e contexto desconhecido. Header malformado ou `max-age=0` não é header ausente. Ausência na resposta não prova ausência de proteção: estado previamente aprendido, política ancestral e preload podem proteger o host. Não inferir estado efetivo só pelo esquema HTTPS. [RFC 6797 §§8 e 11](https://www.rfc-editor.org/rfc/rfc6797), [HSTS no Chromium](https://www.chromium.org/hsts/).
- **Privacidade:** processar somente os headers necessários no callback de origem e produzir enums/booleanos limitados antes de mensagens, logs ou UI. Não transportar política bruta, nonce/hash CSP, Set-Cookie, URLs completas ou outros headers. IDs somente efêmeros para validação; nenhuma persistência ou dado de página em queries semânticas.

Definir se SEC-001/003 detectam ausência literal ou ausência de proteção efetiva continua sendo decisão de especificação, condicionada à fonte viável. Não substituir uma pela outra para contornar o bloqueio.

## Alternativas de regras passivas sem headers

Propostas para escolha humana, sem IDs novos, especificação ou implementação autorizados:

| Alternativa | Evidência determinística no documento principal | Limite da conclusão |
|---|---|---|
| Diretiva frame-ancestors em CSP meta | Token de diretiva presente na política meta; esse canal não suporta a diretiva. | Declaração ignorada nesse canal, sem afirmar ausência de proteção contra framing. |
| Tentativa de CSP Report-Only via meta | `http-equiv` correspondente a Content-Security-Policy-Report-Only. | Canal não suportado, sem concluir se há política/reporting por header. |
| SRI declarado sem metadado utilizável | Script externo com `integrity` não vazio, mas sem digest de algoritmo suportado e formato válido, após parser compatível com o navegador. | Erro declarativo; sem baixar script, verificar digest real ou afirmar comprometimento. Complementa SEC-010, cuja ausência declarada permanece inalterada. |

As duas primeiras derivam de [CSP3 §3.3](https://www.w3.org/TR/2026/WD-CSP3-20261208/#meta-element); a terceira requer validar parsing, algoritmos e bordas contra [Subresource Integrity](https://www.w3.org/TR/sri/). Reutilizariam coleta consentida vinculada por `executeScript.documentIds` e sanitização local, com cobertura própria. Viabilidade de implementação e suficiência do corpus para essas alternativas ainda não foram avaliadas.

## Encaminhamento e aprovações

**Etapa 2 não acionada:** não foram criados `spec.md`, `plan.md` ou `tasks.md`, nem queries, embeddings, rankings ou artefatos de release. O fluxo Spec Kit depende do GO técnico definido na solicitação. Somente este relatório foi criado; constituição, decisões históricas, código, permissões, versão, corpus e oito regras permanecem intactos.

Para reabrir headers, exigir primeiro uma garantia/API nova ou hipótese de ponte documental fundamentada, com justificativa de por que não repete H01–H04. Depois, aprovação humana do escopo experimental e de permissões, seguida de demonstração nominal e controles de mesma URL, concorrência, eventos atrasados, redirects, cache/304, service worker, BFCache/prerender, troca de aba e perda do worker/contexto. Unitários com IDs simulados não substituem Chrome real, gesto, consentimento e permissões nativos.

Se esse gate for resolvido, aplicar Spec Kit, critérios determinísticos das duas regras e testes unitários/integração/Chrome; planejar exatamente duas queries novas sobre os 194 chunks existentes. Congelar relevância antes dos rankings, preservar os oito rankings históricos e não regenerar embeddings antigos ou introduzir runtime de inferência. Nenhum desses passos está autorizado para implementação agora.

Decisões humanas pendentes: escolher eventual escopo passivo alternativo; ou autorizar uma investigação nova justificada, especialmente se envolver `debugger` ou hosts opcionais. Qualquer mudança de manifesto e toda implementação continuam dependentes de autorização explícita. Aprovação humana isolada não substitui a prova técnica da associação.

Validação desta etapa: revisão de coerência com D03 e resultados históricos, referências locais e `git diff --check`. Nenhuma suíte funcional foi reexecutada para esta alteração exclusivamente documental; os 390 testes permanecem baseline histórica. Sem staging, commit, push, tag, mudança de versão ou pacote.
