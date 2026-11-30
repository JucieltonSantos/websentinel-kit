# SPIKE-004 — Identidade e contexto

**Estado final: T011 encerrada experimentalmente com resultado parcial, por aprovação explícita do responsável em 30/11/2026.** A revisão dos critérios encerra a investigação técnica, não aprova integralmente as capacidades nem libera T021/T023–T025 ou T013. O fluxo nominal de associação resposta HTTP–documento não foi demonstrado; RF-002a e o cenário de reload da US1 continuam não demonstrados. Os pareceres NO-GO anteriores e seus motivos são preservados como histórico. As seções anteriores à aprovação final refletem o estado de sua respectiva data; prevalece a decisão final registrada ao término deste relatório.

## Escopo e ambiente

Experimento isolado em `spikes/004-identity/`, sem dependências adicionadas e sem alterações do manifesto ou contratos do produto. Node 24.14.0, WXT 0.21.5, TypeScript 7.0.2, Vitest 5.1.2, Playwright 1.65.1; Chrome for Testing **159.0.8154.6**, headless. Fixture HTTPS sintética em `127.0.0.1:4194`, certificado autoassinado temporário, perfil descartável e `--no-sandbox` somente no teste. O sandbox recusou `listen` local com `EPERM`; a execução seguinte teve permissão de sistema para a fixture e o Chrome de teste. O protótipo declara `activeTab`, `sidePanel`, `webRequest`, `webNavigation`, `cookies` opcional e host HTTPS local opcional. A cópia descartável de integração usa `cookies` e host HTTPS local **obrigatórios**. A seleção de aba é instrumentada por `TEST_SELECT` recebido somente do documento empacotado do painel; não representa gesto nativo ou autorização real e não é mecanismo para o produto. A página do painel é aberta como aba.

## Resultado principal e evidências

Em navegação por reload controlado, uma resposta principal e um commit foram observados; `documentId` estava ausente no evento de headers e presente no commit. A fase foi `INTERRUPTED`, motivo `response_document_link_unproven`, e os IDs internos foram descartados. Essa evidência é de Chrome real em fixture e configuração limitadas; não prova que nenhuma estratégia segura exista. Identidade de URL, aba, sequência ou proximidade temporal não foi considerada suficiente. `requestId` não foi presumido equivalente a `documentId`. O caminho de igualdade de IDs da sonda é apenas uma hipótese unitária, sem demonstração de segurança sob concorrência; não é estratégia aprovada.

Uma sonda **independente do fluxo de resposta** usou `webNavigation.getFrame` para obter o documento principal ativo da fixture, `getAllCookieStores` para localizar uma única store que lista a aba, e `cookies.getPartitionKey` com `tabId` e `documentId` obtido do navegador. Conferiu novamente documento, URL, estado ativo, permissão e correspondência da store; contadores de mudanças observadas de navegação, histórico, fragmento, fechamento e permissão invalidam a operação. Obteve os dois resultados na configuração automatizada. Nenhuma store ou partição alheia foi consultada; nenhum cookie foi consultado por essa sonda. Não houve ensaio de alterações intermediárias durante as operações, nem comprovação de completude ou associação dessa sonda à resposta HTTP. A chave não foi derivada de hostname e a store e chave não foram transmitidas ao painel.

Após iniciar uma nova análise em `AWAITING_RESPONSE`, o teste fechou o worker via CDP `Target.getTargets`/`Target.closeTarget` e consultou novamente: houve outra instância, estado `IDLE` e seleção ausente. Isso demonstra perda do estado em **término forçado**, não suspensão natural, nem a comunicação de uma interrupção ao usuário. Não houve persistência ou reinício automático.

## Matriz de cenários

Classificações referem-se somente às condições acima. Não há evidência manual nativa nesta rodada.

| ID | Resultado | Evidência e limite |
|---|---|---|
| I01 | Inconclusivo | Resposta e commit observados, sem vínculo comprovado; nenhum fluxo nominal integrado. |
| I02 | Interrupção segura comprovada | No caso controlado com `documentId` ausente nos headers, houve interrupção e nenhum vínculo; não generalizar a outros eventos. |
| I03 | Parcialmente demonstrado | Reload automatizado de uma página existente provocou resposta e commit e terminou em interrupção; descarte de evidência anterior e gesto manual não foram exercitados. |
| I04 | Não executado | Fixture contém redirect, mas a matriz de respostas intermediárias e documento final não foi executada. |
| I05 | Parcialmente demonstrado | Store única identificada pela aba em consulta independente, com seleção instrumentada e revalidação; integração e mudanças concorrentes não comprovadas. |
| I06 | Parcialmente demonstrado | Chave retornada para documento ativo por API nativa em sonda independente; aplicabilidade integrada, cobertura e mudanças concorrentes não comprovadas. |
| I07 | Não executado | Duas abas simultâneas não foram exercitadas. |
| I08 | Parcialmente demonstrado | Segundo `start` foi rejeitado durante fase ativa; seleção instrumentada, sem disputa simultânea real. |
| I09 | Não executado | Navegação inesperada durante coleta não foi testada. |
| I10 | Não executado | Eventos SPA e fragmento não foram testados. |
| I11 | Não executado | Não há coletor nem protocolo de mensagens de evidência testado; testes de replay e remetentes nativos permanecem pendentes. |
| I12 | Não executado | Nenhuma mudança intermediária foi injetada nas chamadas assíncronas de store/chave. |
| I13 | Parcialmente demonstrado | Término forçado durante `AWAITING_RESPONSE` produziu instância nova sem análise ou seleção. Limite: não mostra notificação de interrupção ao usuário. |
| I14 | Não executado | Suspensão natural não foi investigada. |
| I15 | Não executado | Perda ou revogação durante análise não foi exercitada. |
| I16 | Não executado | Fechamento de aba e expiração não foram testados; timeout não foi implementado. |

O bloqueio do vínculo de resposta foi apresentado antes de prosseguir com cenários dependentes. A sonda independente de store/chave não constitui coleta integrada. Para I13, a evidência comprova apenas ausência de retomada implícita, não uma implementação completa de interrupção.

## Privacidade e limites

A fixture usa valor de cookie, header e query sintéticos com canários. O listener não solicita `responseHeaders` nem serializa eventos; armazena somente IDs necessários transitoriamente e contadores, flags e estados permitidos. A sonda não consulta objetos de cookies. O teste procurou os canários nas respostas verificadas, console capturado, texto inicial do painel e `localStorage`/`sessionStorage` do painel, sem achados. Não foram auditados memória, swap, logs do sistema, todas as fronteiras ou todas as respostas; não se afirma ausência absoluta de vazamento. A instrumentação CDP usa somente descoberta e fechamento do worker, sem habilitar eventos de rede. A fixture define cookie sintético no navegador; o perfil, certificado e chave temporários são removidos ao final. Não foram usados dados reais.

## Verificação e reprodução

- Foundation: `pnpm test` passou (4 arquivos, 61 testes), `pnpm run typecheck` e `pnpm run build` passaram; `pnpm run test:browser` passou (1 teste, documento do painel como página, não painel nativo).
- Spike: `../../node_modules/.bin/tsc --noEmit`, `../../node_modules/.bin/vitest run --config vitest.config.ts` (1 teste unitário, cinco verificações) e `../../node_modules/.bin/wxt build` passaram. O teste unitário simula IDs e não comprova comportamento Chrome.
- Spike: `PLAYWRIGHT_BROWSERS_PATH=/tmp/websentinel-playwright-browsers node tests/browser.mjs` passou no Chrome indicado. O script cria fixture e certificado, usa cópia descartável com permissões e seleção instrumentadas e limpa os temporários. A execução exige acesso à porta local e ao navegador; o caminho do browser é específico deste ambiente. Os resultados não equivalem a consentimento nativo.

## Pendências, riscos e gates

Faltam fluxo nominal de associação comprovado e ensaios de redirects, duas abas, mensagens nativas, alterações intermediárias, permissões, expiração, navegação SPA e suspensão natural. Também faltam ensaios manuais com gesto e permissões nativos, conduzidos um por vez. A amostra é pequena e não comprova todas as versões ou origens. O protótipo não é um scanner e não foi validado para produção.

T023 continua exigindo T018, T020, aprovações T010/T011/T013 e associação comprovada no contexto de coleta; o resultado independente não satisfaz esse gate. T024 e T025 continuam bloqueadas pelas dependências e aprovação T011/T013. T013 continua pendente e deve registrar decisões e bloqueios por capacidade; SPIKE-005 não foi iniciado. A T011 permanece aberta para revisão do responsável e investigação ou decisão sobre o bloqueio fundamental, sem alteração dos critérios.

## Segunda rodada — registro prévio das hipóteses

Registro anterior à instrumentação desta rodada. As quatro hipóteses investigam somente o vínculo resposta–documento; nenhuma autoriza aceitar igualdade de IDs sem semântica documentada. O instrumento deve permanecer passivo e não solicitar headers, cookies ou URLs ao painel. Resultados serão agregados e IDs nativos serão usados apenas transitoriamente para comparação no worker.

| Hipótese | Propriedade pretendida | Evidência suficiente para viabilidade | Possível invalidação |
|---|---|---|---|
| H01: `documentId` em webRequest | Identificar se algum evento fornece identidade nativa do documento **resultante** da resposta principal. | Garantia técnica de semântica de documento resultante no evento relevante, observação nominal e controles de ambiguidade. | Campo ausente, semântica de documento solicitante ou documento anterior, ou ausência de garantia. |
| H02: ciclo até `onCompleted`/`onErrorOccurred` | Vincular eventos da mesma requisição e obter elo nativo à identidade do documento resultante. | `requestId` correlaciona resposta e terminal e outro campo garantido vincula esse ciclo ao documento carregado, com controles. | Terminal sem elo de documento resultante, erro, eventos não observados ou identificador referente apenas ao solicitante. |
| H03: navegação controlada/reload | Vincular uma resposta específica ao documento após reload voluntário, recusando ambiguidades. | Garantia de correspondência entre APIs ou mecanismo nativo equivalente, fluxo nominal e controles de mesma URL, concorrência, atraso, redirect, navegação inesperada e outra aba. | Ausência de ordenação ou identificador compartilhado com semântica adequada; sequências indistinguíveis de navegações diferentes. |
| H04: remetente nativo de content script | Confirmar complementarmente o documento principal que enviou mensagem e associá-lo à resposta. | `sender` confiável vincula ao documento confirmado **e** há elo nativo independente entre esse documento e a requisição; controles resistem a contexto antigo e divergente. | Apenas identidade do documento atual, sem vínculo com `requestId`; remetente ausente/divergente ou contexto substituído. |

Fontes e resultados serão acrescidos a seguir; a ordem entre APIs não será presumida a partir de observações.

### Segunda rodada — fontes e garantias

Pesquisa em fontes primárias em 27/11/2026:

- [Chrome webRequest](https://developer.chrome.com/docs/extensions/reference/api/webRequest): descreve `documentId` como UUID do documento que faz a requisição, e `requestId` como identificador único na sessão do navegador para relacionar eventos da mesma requisição. `onHeadersReceived` pode ocorrer várias vezes por redirects/autenticação; `onCompleted` é conclusão da requisição. Em `onErrorOccurred`, a documentação explicita que `documentId` não está presente para navegação de frame. Isso não documenta o ID do documento **resultante** como elo da resposta principal. Os campos têm diferenças de opcionalidade conforme o evento; não tratar uma declaração de tipo como garantia de semântica de documento carregado.
- [Schema público web_request.json do Chromium](https://chromium.googlesource.com/chromium/src/+/refs/heads/main/extensions/common/api/web_request.json): confirma a descrição de `documentId` de `onCompleted` como documento solicitante e explicita a ausência em navegação de frame em `onErrorOccurred`. O arquivo do branch principal pode mudar; blob consultado `514137fb0de1db7b1a38c652325b4e846877c709`.
- [Chrome webNavigation](https://developer.chrome.com/docs/extensions/reference/api/webNavigation): garante a ordem documentada dentro de uma navegação bem-sucedida, mas explicitamente não define ordenação entre `webRequest` e `webNavigation`. Eventos de rede podem chegar depois de outra navegação iniciar. `onCommitted.documentId` identifica o documento carregado; não é fornecido um `requestId` nesse evento. Datas e ordem observadas entre APIs não constituem garantia.
- [Chrome runtime.MessageSender](https://developer.chrome.com/docs/extensions/reference/api/runtime#type-MessageSender): metadados nativos incluem `documentId`, `frameId`, `tab` e identidade da extensão quando disponíveis. Eles identificam o contexto remetente, não a resposta de rede; lifecycle de uma porta pode mudar após a criação.

A distinção entre documento solicitante e documento resultante decorre das descrições acima; valores iguais, se eventualmente aparecerem, não provam que os campos tenham semântica equivalente. Não foi encontrado nas fontes consultadas um identificador documentado de navegação exposto que vincule diretamente os dois conjuntos de eventos. Isso não é prova de inexistência de qualquer solução ou API futura.

### Segunda rodada — procedimento e resultados

Em `spikes/004-identity/`, foi adicionada sonda com listeners passivos de `onBeforeRequest`, `onBeforeSendHeaders`, `onHeadersReceived`, `onBeforeRedirect`, `onResponseStarted`, `onCompleted` e `onErrorOccurred`, além de navegação e mensagem de content script empacotado. Os listeners não solicitam arrays de headers ou request body; não há `extraHeaders`, bloqueio, alterações de respostas ou coleta CDP. Na origem, o worker retém temporariamente IDs para comparação e projeta apenas tipo de evento, números sintéticos por requisição/documento, presença de ID e flags; nenhuma URL ou ID nativo é enviado ao painel. O content script envia apenas um marcador constante. O receptor confere `sender.id`, `sender.tab.id`, `sender.frameId=0` e `sender.documentId` nativo; compara-o com o documento observado no commit. É sonda de laboratório, não protocolo de produto, e não comprova autenticação abrangente de remetente ou tratamento de mensagens antigas.

Fixture HTTPS preexistente e sintética, navegador Chrome for Testing **159.0.8154.6** headless, `--no-sandbox` somente no teste, certificado e perfil descartáveis. A cópia experimental recebeu host HTTPS local obrigatório para observação e content script; seleção da aba foi instrumentada. Não equivale a gesto nativo, permissão opcional, reload manual ou prova em outros hosts/versões. Não foram alteradas respostas da fixture, não foram feitas requisições para recuperar headers e não se usou CDP nesta rodada.

| Caso | Observação limitada |
|---|---|
| Dois reloads automatizados, mesma URL | Em cada um, `onBeforeRequest`, `onBeforeSendHeaders`, `onHeadersReceived`, `onResponseStarted` e `onCompleted` tiveram o mesmo identificador de requisição sintético projetado e nenhum `documentId`; commit e content script concordaram quanto ao documento. Os dois documentos tiveram números sintéticos distintos. Nenhum elo de requisição para documento foi demonstrado. |
| Redirect local | O mesmo número sintético de requisição apareceu nos eventos intermediários e finais; status intermediário foi classificado como redirect e o último como final. `documentId` ausente em todos os eventos observados; documento do commit coincidiu com remetente do content script. Não prova associação da resposta final. |
| `onErrorOccurred` | Listener instalado, mas nenhum erro ocorreu nesses casos; comportamento experimental de erro **não executado**. |

Nessas três observações, `webRequest.onCompleted` foi entregue antes de `webNavigation.onCommitted`; essa sequência é apenas observada e não contradiz ou substitui a ausência de ordenação documentada entre as APIs. Os controles de reloads concorrentes, resposta atrasada, navegação inesperada e outra aba não foram executados: nenhuma hipótese apresentou fundamento para associação nominal que os tornasse validação de uma estratégia promissora. O controle de mesma URL e o redirect acima são caracterizações, não validação adversarial completa.

Canários sintéticos de URL, header e cookie não apareceram nos snapshots projetados ou console capturado no teste desta rodada; não foi feita auditoria de memória, sistema, toda a interface ou todos os canais. A fixture original envia cookie sintético ao navegador; a sonda não consulta a API de cookies nem solicita valores. Os números de documentos e requisições são rótulos locais para teste, não dados da página nem mecanismo de associação do produto.

### Segunda rodada — avaliação e decisão

- **H01:** descartada como fundamento suficiente neste recorte. Nos eventos exercitados o campo estava ausente, e a documentação consultada o define como documento que faz a requisição, não como o documento resultante. A amostra não prova ausência universal.
- **H02:** `requestId` correlaciona os eventos observados da mesma requisição, inclusive redirect; `onCompleted` não forneceu elo com o documento resultante. `onErrorOccurred` não foi exercitado e sua documentação não oferece esse elo para navegação de frame.
- **H03:** não demonstrada como viável. Mesmo URL e reload controlado produziram documentos distintos; não há garantia de ordenação entre APIs nem chave compartilhada demonstrada. Não se deve aceitar a sequência como prova, mesmo quando parece nominal.
- **H04:** confirmou complementarmente o remetente do content script e o commit nos testes; não relaciona, por si, essa identidade ao `requestId` da resposta. Não é solução para o vínculo faltante.

**Recomendação atual:** não há estratégia de associação aprovada. Descartar fatos de resposta cuja procedência para o documento não puder ser comprovada e manter a cobertura de headers insuficiente com `NOT_EVALUATED` quando necessário, respeitando RF-004. As demais evidências só podem ser avaliadas conforme sua própria identidade e cobertura. Interrupção segura não equivale a sucesso de coleta.

Alternativas a submeter ao responsável, sem implementá-las: investigar futura API ou esclarecimento oficial que exponha relação nativa comprovável; ou revisar explicitamente a especificação e a experiência da PoC para admitir análise parcial sem os headers quando essa prova faltar. `PerformanceNavigationTiming`, observação de página ou uma requisição adicional não devem ser presumidas como fonte equivalente de headers ou vínculo confiável; nenhuma foi validada aqui. Não se propõe `debugger` como solução do produto.

**Parecer atualizado: NO-GO para concluir T011 ou alegar associação integrada.** Preservam-se o histórico da primeira rodada, a pendência de T011, os gates de T023–T025/T013 e as limitações documentadas. O fluxo nominal exigido pelo responsável ainda não foi demonstrado.

Verificações desta rodada: `tsc --noEmit`, Vitest (1 teste), build WXT e `PLAYWRIGHT_BROWSERS_PATH=/tmp/websentinel-playwright-browsers node tests/round2-browser.mjs` passaram. Não foram repetidos testes da Foundation nesta rodada; o registro anterior permanece histórico. Nenhuma dependência foi adicionada e o manifesto definitivo e os contratos compartilhados não foram alterados.

## Decisão arquitetural B e planejamento revisado da T011

O responsável aprovou explicitamente a alternativa B — análise parcial por capacidade — sem reduzir
as dez regras SEC-001–SEC-010, as duas correlações ou o RAG local e sem alterar a Constituição. A
análise mantém um único contexto autorizado: `scanId`, aba e documento principal confirmado. Cada
fonte deve comprovar sua própria identidade, aplicabilidade e cobertura nesse contexto. A decisão não
aprova T011 nem substitui seus critérios de encerramento.

A associação de headers à resposta do documento permanece não comprovada. Se a identidade essencial
do documento continuar comprovada, a fonte de headers não associáveis fica indisponível e seus fatos
são descartados; outras fontes só podem ser avaliadas com comprovação própria. Se a identidade
essencial for perdida ou comprometer o contexto autorizado, interromper a análise com segurança.
RF-004 e sua precedência são preservados integralmente; IA não infere evidências ausentes e correlações
exigem evidências positivas do mesmo contexto comprovado. Incremento parcial não é conclusão integral,
e regras permanentemente `NOT_EVALUATED` não são capacidades entregues. RF-002a e o cenário 5 de
reload de US1 continuam vigentes, não demonstrados e não marcados como atendidos.

### Matriz experimental revisada — planejamento, sem novos resultados

A coluna **Independência de headers** indica somente a viabilidade de testar a propriedade em fixture
sem associar headers; não implica autorização de execução ou aprovação. O histórico e as classificações
de I01–I16 acima permanecem inalterados. Resultados unitários simulados, integração Chrome real,
gesto nativo e suspensão natural devem ser identificados separadamente. Não há autorização nesta etapa
para executar os ensaios ou investigar novamente o vínculo `requestId`/`documentId`.

| ID | Foco revisado e evidência necessária | Independência de headers |
|---|---|---|
| I01 | Associação nominal da resposta ao documento confirmado; mantém o fluxo nominal exigido e não demonstrado. | **Bloqueado:** vínculo da resposta pendente; nenhuma nova investigação autorizada. |
| I02 | Associação quando o evento de headers não fornece `documentId`; manter histórico de interrupção e ausência de vínculo. | **Bloqueado:** interrupção observada não prova coleta; nenhuma nova investigação autorizada. |
| I03 | Documento após reload manual, rejeição de evidências anteriores e confirmação por metadados nativos. | **Parcial:** identidade e descarte independentes; associar a resposta e atender RF-002a/US1 continuam bloqueados. |
| I04 | Navegação com redirect e documento final: preservar distinção de contextos e descarte seguro. | **Parcial:** identidade e interrupção podem ser investigadas; associação das respostas intermediária/final permanece bloqueada. |
| I05 | Store única aplicável à aba autorizada, com identidade e permissão revalidadas antes/depois de operações. | **Sim**, para identidade/store; não comprova cobertura integral de cookies. |
| I06 | Chave obtida para documento principal confirmado, não derivada apenas de hostname; sem consultar partições alheias. | **Sim**, para chave/documento; não comprova cobertura integral ou coleta. |
| I07 | Duas abas com eventos concorrentes; somente contexto autorizado aceita evidência. | **Sim**, para isolamento de documento, mensagens e fontes não-header. |
| I08 | Inícios concorrentes na mesma aba e em abas diferentes; validar política de uma análise ativa e rejeição consistente. | **Sim**, sem pressupor isolamento já demonstrado. |
| I09 | Navegação inesperada durante coleta de DOM, storage ou cookie; invalidar operações e interromper quando identidade essencial se perder. | **Sim**, sem associar respostas. |
| I10 | SPA e fragmento: observar eventos, aplicar invalidação prevista no plano e rejeitar evidência anterior. | **Sim**, para contexto/documento; não inferir nova identidade ou resposta. |
| I11 | Mensagens de content script para DOM/storage com `sender` nativo, documento/aba corretos; rejeitar atrasadas, duplicadas, antigas, de outra aba ou incompatíveis. | **Sim**; confirmação do remetente não prova vínculo com header. |
| I12 | DOM/storage e cookie: mudanças intermediárias de contexto, permissão ou documento durante operações assíncronas; revalidar antes/depois e rejeitar resultado ambíguo. | **Sim** para essas fontes; cobertura e sanitização devem ser verificadas na origem. |
| I13 | Terminar worker forçadamente durante operação ativa; demonstrar perda de identidade, interrupção visível e nenhuma retomada implícita. | **Sim**, sem confundir término forçado com suspensão natural. |
| I14 | Tentar reproduzir suspensão natural com DevTools fechado, sem manter worker vivo; registrar inconclusivo se não verificável. | **Sim**, condicionado à reprodutibilidade; não substituir por término forçado. |
| I15 | Perda ou revogação durante coleta; distinguir permissão apenas da fonte e perda do contexto essencial. | **Sim**, com gesto e condições reais documentados; não presumir que revogar host revoga `activeTab`. |
| I16 | Fechamento da aba e timeout durante coleta; encerrar de modo seguro, sem reaproveitar evidência incerta. | **Sim**, para ciclo global e fontes independentes. |

### Critérios propostos por capacidade — não alteram o encerramento de T011

- **Documento e mensagens:** ao menos um fluxo nominal demonstrado em Chrome real e rejeições de aba,
  frame, remetente, documento ou análise incompatíveis; não aceitar identidade declarada apenas no
  payload. Demonstrar tratamento de mensagens atrasadas e duplicadas e invalidação após mudança.
- **DOM e storage:** coleta somente no documento principal autorizado, sanitização na origem e
  cobertura por recorte; demonstrar acesso e limites, falha e navegação concorrente. Valores brutos e
  conteúdo arbitrário não atravessam fronteiras. Um teste de identidade não comprova regras finais.
- **Cookies:** comprovar aba/documento/store/chave aplicáveis no contexto real de coleta, revalidar
  identidade e permissão em operações assíncronas e não consultar stores ou partições alheias. Projetar
  somente fatos sanitizados; cobertura parcial/indisponível não sustenta `PASSED` ou ausência
  conclusiva. Interrupção segura isolada não comprova capacidade de coleta ou cobertura completa.
- **Concorrência e ciclo:** demonstrar rejeição de contextos misturados e interrupção ao perder
  identidade essencial; nenhuma análise é reiniciada implicitamente após perda de estado. Término
  forçado e suspensão natural são evidências distintas; cenário não reproduzido permanece inconclusivo.
- **Headers:** indisponibilidade segura pode ser demonstrada como comportamento parcial; capacidade
  nominal exige vínculo comprovado e segue bloqueada. Não declarar RF-002a ou reload de US1 atendidos.

Esses critérios qualificam resultados por capacidade e não redefinem silenciosamente a aprovação
original de T011: associação comprovada ou interrupção segura sem mistura, evidência e revisão do
responsável continuam necessárias; o fluxo nominal de associação resposta–documento exigido na
primeira autorização permanece não demonstrado. Não há autorização para marcar T011 concluída.

### Revisão contratual — proposta separada, sem alteração

O modelo e schemas já representam `Coverage` por fonte, estados `COMPLETE`, `PARTIAL`, `UNAVAILABLE`,
resultado incompleto e dez avaliações. Porém `RuleEvaluation.coverage` contém um único `Coverage` com
uma única `source`, enquanto uma avaliação como SEC-001/002 depende de header e meta. A lista de
`ScanResult.coverage` pode carregar várias fontes, mas o contrato não define uma associação estruturada
e verificável entre múltiplas coberturas e a conclusão de cada regra. Um único objeto agregado textual
pode comunicar limitações, mas não comprova mecanicamente quais fontes e recortes justificam o estado.

Proposta para revisão futura, **não aprovada nem implementada**: primeiro especificar uma regra
conservadora de agregação das coberturas por fonte; se a necessidade de verificação mecânica for
comprovada, avaliar referências ou lista fechada de coberturas por avaliação, sem dados brutos. Isso
impactaria `data-model.md`, `contracts/interfaces.md`, schemas Zod, mensagens/resultados, validação de
referências e testes de contrato, motor, orquestração e interface. Preservar RF-004, compatibilidade
planejada e validação de mesmo `scanId`/documento; submeter mudança separadamente antes de implementá-la.

Também permanecem os limites conhecidos: `Coverage` de cookie não comprova mecanicamente store e
partição; texto de `reason`/`limits` não prova o recorte. A associação deve ser verificada na coleta e
na integração; um discriminador sanitizado só deve ser proposto se sua necessidade for demonstrada.
Os schemas validam formato e algumas referências, não provam a origem nativa, a sequência temporal, a
sanitização semântica ou a suficiência real de cobertura. Esses são riscos de integração, não evidência
de que seja necessária uma alteração de schema nesta etapa.

### Gates preservados

T011 permanece aberta e T013 pendente, com suas dependências e revisão por capacidade. T021 mantém suas
dependências formais e o bloqueio técnico de associação para uso integrado; T023 requer T018, T020,
aprovação T010/T011/T013 e associação comprovada ao contexto; T024 mantém T021–T023 e aprovações
T011/T013; T025 depende de T024. A decisão B não libera T021, T023, T024 ou T025. T012 não foi iniciada.

## Bloco 1 — identidade, DOM e storage

**Estado:** executado para revisão do responsável; parecer preliminar **GO limitado para investigar o
bloco 2 após a revisão e autorização do responsável**, não aprovação de T011 ou de coleta definitiva.
T011 permanece com **NO-GO para conclusão**. Não foram iniciados os blocos 2 ou 3, T012, nem nova
investigação dos vínculos I01/I02. Preservam-se os resultados e limitações anteriores.

### Ambiente, recorte e estratégia

Fixture HTTPS sintética existente em `127.0.0.1:4194`, Node 24.14.0, WXT 0.21.5, Vitest 5.1.2,
Playwright 1.65.1 e Chrome for Testing **159.0.8154.6** headless, `--no-sandbox` apenas em teste.
Certificado e perfil são temporários e descartáveis. A cópia experimental recebeu host HTTPS local
obrigatório; seleção da aba e reload foram instrumentados pelo Playwright. Não houve gesto de seleção,
concessão ou reload manual nativo; o documento do painel foi aberto como página. O manifesto definitivo
não mudou e não se declarou `cookies` obrigatório para este teste.

A sonda do bloco 1 usa `webNavigation.getFrame` no frame principal, exige documento ativo, URL da
origem local autorizada e `documentId`, gera `scanId` por análise e confirma novamente o frame e a
URL em pontos assíncronos. Envia comando ao content script direcionado ao `documentId` confirmado.
Na resposta, valida remetente nativo (`sender.id`, `sender.tab.id`, `sender.frameId`,
`sender.documentId` e origem derivada de `sender.url`) e confronta `scanId`, `documentId`, ID da
operação pendente e formato fechado. Uma revisão em memória é invalidada por navegação, histórico,
fragmento, fechamento ou remoção de permissão. Os testes desta rodada exercitaram apenas os eventos
explicitamente indicados abaixo; os demais continuam pendentes. Não se usa correspondência da
resposta HTTP como prova de identidade. Headers são declarados `UNAVAILABLE` nessa sonda.

O content script projeta apenas três booleanos sintéticos: presença de marcador DOM e presença de
uma chave definida na fixture em cada storage. Não executa regras SEC, não exporta texto DOM, nomes ou
valores de storage e não consulta cookies. Quando uma operação é suspensa pelo controle de teste,
recalcula os três fatos antes de enviar; se diferirem, sinaliza alteração e o worker descarta a amostra
sem interromper o contexto. Essa comparação limitada não detecta mudanças que retornem ao valor inicial
(ABA), itens não inspecionados ou alterações após a segunda leitura. Não comprova fotografia completa,
cobertura de storage/DOM nem solução definitiva para consistência temporal.

### Cenários e evidências do bloco 1

| Cenário | Resultado e limites |
|---|---|
| Fluxo nominal | **Integração Chrome real, parcial:** documento principal confirmado; fatos booleanos dos três recortes foram aceitos com `headers: UNAVAILABLE` e contexto ativo. Seleção e permissões foram instrumentadas; não há capacidade completa de coleta demonstrada. |
| I03 — reload | **Parcial:** reload automatizado produziu `documentId` distinto, invalidou fatos anteriores e permitiu nova análise após confirmação independente. Não houve reload manual nativo, preservação de evidência anterior ou associação da resposta. |
| I04 — redirect | **Parcial:** navegação automatizada para redirect local gerou documento final com ID distinto, invalidou fatos anteriores e permitiu nova análise no documento final. Não prova associação de respostas nem cobre redirects arbitrários. |
| I11 — mensagens | **Parcial:** mensagens reais do content script com `scanId` ou `documentId` de payload divergente, propriedade adicional e duplicata foram rejeitadas. Após alteração de histórico e início de nova análise, uma mensagem atrasada da análise anterior no mesmo documento foi rejeitada. A correspondência de extensão, aba, frame, documento e origem foi testada também com metadados **simulados** em Vitest; remetente real de outra aba/frame ou documento anterior não foi exercitado nesta rodada. |
| I12 — dados | **Parcial:** alterar o marcador DOM e remover as duas chaves enquanto a operação estava suspensa fez as duas fotografias diferirem; a amostra foi descartada e o contexto permaneceu ativo. A comparação limitada tem o risco ABA descrito acima. |
| I12 — identidade | **Parcial:** alteração de histórico enquanto a operação estava suspensa invalidou o contexto e os fatos; a resposta antiga foi rejeitada após início de nova análise. Não foram injetadas todas as interleavings durante `getFrame` ou mudanças de permissão. |

Os IDs nativos são mantidos em memória apenas para validação e não aparecem nos snapshots de estado;
as comparações de documentos de teste, o driver recebe os IDs para verificar desigualdade sem
imprimi-los. A propriedade adicional enviada como teste adversarial continha apenas canário sintético
e foi rejeitada; não continha dado real. Canários sintéticos de DOM, storage, URL, cookie, header e
payload não apareceram nos snapshots de estado verificados, console capturado, texto inicial e
`localStorage`/`sessionStorage` do painel. A leitura do código mostra projeção explícita dos fatos;
a verificação não capturou todos os tráfegos de mensagem e não auditou memória, swap, logs do sistema
ou todas as fronteiras. Não se afirma ausência absoluta de vazamento.

### Validação e pendências

- `../../node_modules/.bin/tsc --noEmit`: passou.
- `../../node_modules/.bin/vitest run --config vitest.config.ts`: passou, 2 arquivos e 2 testes; o
  teste de remetente usa metadados simulados, não comprova casos reais de outra aba/frame.
- `../../node_modules/.bin/wxt build`: passou.
- `PLAYWRIGHT_BROWSERS_PATH=/tmp/websentinel-playwright-browsers node tests/block1-browser.mjs`:
  passou nos casos descritos com Chrome for Testing 159.0.8154.6. Permissão de sistema foi necessária
  para abrir a fixture local e executar o navegador; nenhuma dependência foi adicionada.
- **Pendências manuais:** seleção e reload por gesto nativo, permissão efetiva em contexto real e
  confirmação com Chrome instalado; executar um cenário por vez. Também faltam remetentes reais de
  outra aba/frame ou documento anterior, mudanças intermediárias adicionais, erros de leitura e
  validação de cobertura completa. A comparação de fatos não resolve mudanças transitórias ABA.

Necessidade contratual nova **não comprovada** por este recorte: a sonda não constrói
`RuleEvaluation`, não avalia regras nem agrega cobertura. A limitação previamente identificada de
`RuleEvaluation.coverage` para múltiplas fontes permanece para proposta separada; nenhum contrato foi
alterado.

O GO preliminar limita-se à possibilidade de investigar o bloco 2 após revisão humana dos riscos acima.
Não aprova capacidade de DOM/storage para o produto, nem store, partição, isolamento entre abas ou
concorrência. T021, T023, T024 e T025 continuam bloqueadas e T013 permanece pendente. RF-002a e o
cenário de reload da US1 seguem não demonstrados.

## Bloco 2 — cookies e isolamento

**Estado:** executado após aprovação do responsável para o bloco 1 e autorização limitada ao bloco 2.
A T011 continua com **NO-GO para conclusão**. Não foram iniciados o bloco 3, T012, coletores
ou regras definitivas, nem investigação adicional de I01/I02. Este resultado requer revisão do
responsável; não aprova T023 ou comprova cobertura completa de cookies.

### Ambiente e sonda

Chrome for Testing **159.0.8154.6**, headless, Node 24.14.0, WXT 0.21.5 e Playwright 1.65.1;
fixture HTTPS sintética em `127.0.0.1:4194`, certificado e perfis descartáveis. Foram abertas duas
abas reais da mesma origem com documentos diferentes. A cópia experimental com resultado positivo
recebeu `cookies` e host HTTPS local como obrigatórios; outra cópia manteve `cookies` opcional e não
concedida. Seleção da aba foi instrumentada, não houve gesto ou concessão nativos. `--no-sandbox` foi
usado apenas no navegador de teste. O manifesto do produto e permissões de host do produto não mudaram;
não foi solicitado host HTTP adicional.

A sonda experimental confirma documento principal ativo e origem, seleciona store única pela lista de
abas em `getAllCookieStores`, obtém `getPartitionKey` para a aba e o documento confirmado e consulta
apenas a URL aplicável nessa store, uma vez para cookie sintético não particionado e uma para cookie
sintético da chave obtida. Em cada consulta filtra pelo nome fixo sintético e projeta imediatamente
somente um booleano; objeto bruto, nome, store ID e partition key não são enviados ao painel ou logs.
A identidade do documento, revisão de contexto, permissão `cookies` e correspondência única da store
são verificadas em etapas subsequentes. O resultado é sempre `PARTIAL`, inclusive em consultas vazias;
não se presume ausência de cookies ou cobertura integral. A comparação de store e frame não prova que
nenhuma alteração intermediária ocorreu, nem elimina ABA. Nenhuma regra SEC-007/008 ou COR-002 foi
implementada.

### Resultados

| Cenário | Resultado e limite |
|---|---|
| I05 — store | **Parcialmente demonstrado:** na cópia com permissões instrumentadas, uma store listou a aba autorizada; associação foi revalidada e consulta restrita a essa store. Teste unitário com metadados simulados rejeitou ausência e múltiplas associações; ausência/ambiguidade reais de store não foram reproduzidas. `getAllCookieStores` retorna metadados de stores, mas não se consultaram cookies de stores alheias. |
| I06 — partição | **Parcialmente demonstrado:** `getPartitionKey` foi chamada para aba e documento principal confirmado; consultas separadas retornaram fatos positivos de um cookie sintético não particionado e de um particionado, sem expor IDs/chave/valores. Chave não foi derivada de hostname. Recorte local não demonstra completude, compatibilidade universal ou comportamento em todos os esquemas. |
| I07 — abas e frames | **Parcialmente demonstrado em Chrome real:** duas abas da mesma origem e um subframe real foram usados. O envelope sintético correto foi encaminhado por content script da outra aba e por content script do subframe; ambos remetentes nativos foram rejeitados, enquanto o frame principal autorizado foi aceito. Documento anterior real não foi exercitado; a matriz solicitava outro frame **ou** documento anterior. |
| I08 — concorrência | **Parcialmente demonstrado:** duas solicitações simultâneas de início no módulo experimental produziram apenas uma análise ativa; seleção de outra aba e operação simultânea incompatível foram rejeitadas. Operação anterior suspensa foi liberada depois que nova análise já tinha resultados e não alterou esses resultados. O teste não demonstra um orquestrador definitivo nem coordenação entre os módulos isolados dos blocos 1 e 2. |
| I12 — identidade | **Parcialmente demonstrado:** navegação da aba autorizada em três pausas invalidou o contexto e descartou fatos. As pausas ocorreram respectivamente **após o retorno** da identificação da store, da obtenção da chave e das consultas de cookies, antes da revalidação/aceitação; não simulam todas as mudanças dentro da execução interna das APIs. A continuação antiga foi liberada após nova análise e não a contaminou. |
| I12 — fatos no mesmo documento | **Limitação observada:** ao remover cookie sintético após sua leitura e antes da aceitação, o contexto continuou ativo e o resultado parcial reteve o booleano da fotografia anterior. Isso não comprova atualidade no instante da entrega nem detecta ABA. Não se usa dupla leitura como prova de imutabilidade e não se implementou monitoramento/sincronização global. |
| Indisponibilidade da fonte | **Parcialmente demonstrado:** em perfil separado com `cookies` não concedida e host local disponível, a fonte retornou `UNAVAILABLE` sem fatos e o contexto permaneceu ativo. Não é teste de recusa nativa ou de revogação durante operação. |

A pausa programada e seleção por mensagem são instrumentações de laboratório, não controles que um
usuário teria no produto. As consultas foram executadas sobre cookies criados pela fixture no perfil
isolado; não foi testada a aquisição de permissão em diálogo nativo. O teste não determina se um
cookie foi transmitido em requisição, nem elimina os limites de visibilidade por esquema do SPIKE-003.
Em particular, não há autorização para solicitar host HTTP adicional automaticamente.

### Privacidade e verificação

Cookies sintéticos contêm canários distintos. Os canários não apareceram em snapshots de resultados
verificados, console capturado, texto e `localStorage`/`sessionStorage` do painel. O código mantém os
objetos retornados pela API apenas durante a projeção no worker e não os serializa ou persiste como
evidência. A fixture e o navegador naturalmente recebem/armazenam os cookies sintéticos no perfil
descartável, que é removido ao final. Não houve inspeção de todos os canais, memória, swap ou logs do
sistema; não se afirma ausência absoluta de exposição. O teste de remetentes usa envelope com IDs
sintéticos da análise para desafiar content scripts experimentais; não envia valores de cookies.

- `tsc --noEmit`: passou.
- Vitest: 3 arquivos e 3 testes passaram; a ambiguidade de store foi testada somente com metadados
  simulados, não é comprovação em Chrome real.
- WXT build: passou.
- `PLAYWRIGHT_BROWSERS_PATH=/tmp/websentinel-playwright-browsers node tests/block2-browser.mjs`:
  passou nos recortes acima, com duas abas reais, subframe real e perfis descartáveis. O teste exige
  permissão de sistema para fixture e navegador.

**Riscos e pendências:** atualidade/ABA dos fatos, mudanças dentro das chamadas assíncronas e perda de
permissão durante operação continuam não demonstradas; suspensão, encerramento, timeout e revogação
pertencem ao bloco 3. Faltam validação nativa de permissões e seleção, cenários de stores reais
ambíguas/ausentes e prova de cobertura aplicável em outros contextos. Não foram encontradas necessidades
contratuais novas comprovadas por esta sonda, que não gera `RuleEvaluation`; permanece a revisão
separada sobre múltiplas coberturas por regra.

**Parecer preliminar:** resultados suficientes para revisão do bloco 2 e eventual decisão sobre
investigar o bloco 3, com a limitação temporal explicitada; não são GO para T011, T023 ou cobertura
integral. T021, T023, T024 e T025 continuam bloqueadas; T013 continua pendente e RF-002a/reload de US1
permanecem não demonstrados.

## Bloco 3 — ciclo de vida e interrupção

**Estado:** executado para revisão consolidada, após aprovação do responsável dos resultados do bloco 2.
A T011 permanece com **NO-GO para conclusão**. Nenhuma conclusão de T011, T013, T021, T023, T024 ou
T025 foi aprovada; T012 não foi iniciada. I01/I02 não foram repetidos nem foi investigado o vínculo
`requestId`/`documentId` nesta rodada.

### Ambiente e limites do experimento

Chrome for Testing **159.0.8154.6**, headless, Node 24.14.0, WXT 0.21.5, Vitest 5.1.2 e Playwright
1.65.1; fixture HTTPS local sintética em `127.0.0.1:4194`, certificados e perfis descartáveis.
A cópia principal tinha host HTTPS local obrigatório e `cookies` opcional; outra cópia manteve host
opcional para tentativa de concessão/revogação. A seleção da aba e os comandos de navegação foram
instrumentados; o painel experimental foi aberto como página. Cliques Playwright não comprovam
seleção por ícone, concessão `activeTab`, interação com diálogo nativo ou abertura do Side Panel nativo.
`--no-sandbox` é restrito ao teste. O manifesto definitivo não foi alterado e nenhuma dependência foi
adicionada.

A sonda mantém análise e evidência sintética apenas em memória volátil, registra listeners de navegação
e permissões, invalida fatos e pendências ao perder identidade, e usa timeout experimental em memória.
O painel mantém em sua própria memória o identificador da instância e se uma análise foi iniciada por
ele. **Ao consultar status**, compara a instância e exibe interrupção se houve troca; falha de
comunicação tem estado separado no código, mas não foi induzida e comprovada neste teste. Não há
monitoramento contínuo nem recuperação dessa indicação se o próprio painel for fechado. Nenhuma
análise é retomada automaticamente; trata-se de sonda, não implementação definitiva.

### Resultados do bloco 3

| Cenário | Resultado e limitações |
|---|---|
| I09 — navegação inesperada | **Parcialmente demonstrado:** navegação automatizada durante análise ativa gerou `INTERRUPTED`, limpou pendência e fato, e o painel mostrou interrupção após consulta. Não houve reinício automático. A mensagem do content script do documento destruído não foi entregue; rejeição de mensagem antiga com remetente preservado foi exercitada em I10/I16. |
| I10 — SPA e fragmento | **Parcialmente demonstrado:** `pushState`, `replaceState`, retorno no histórico e fragmento geraram interrupção e rejeitaram mensagem sintética antiga com remetente nativo do documento, que manteve `documentId`. No retorno, a URL voltou à inicial e ainda assim a análise permaneceu interrompida. São os eventos exercitados, não prova de todos os frameworks ou ciclos possíveis. |
| I13 — término forçado | **Parcialmente demonstrado:** CDP foi usado somente para `Target.getTargets` e `Target.closeTarget`, sem eventos de rede; worker foi encerrado durante análise ativa. Ao consultar status, o painel mostrou `INTERRUPTED: worker instance lost`; a nova instância estava `IDLE`, sem seleção, rejeitou mensagem antiga e exigiu nova seleção/ação para iniciar. Não houve persistência da análise nem reinício automático. A verificação dependeu de painel previamente aberto e consulta de status; não demonstra aviso espontâneo nem comportamento se painel e worker forem ambos fechados. |
| I14 — suspensão natural | **Inconclusivo:** em ensaio separado, sem CDP, polling ou painel aberto, aguardaram-se 42 s; não foi observado evento de fechamento, a instância permaneceu a mesma e o estado continuou `ACTIVE`. O ensaio usou build anterior à adição da seleção manual pelo ícone; não foi repetido após esse ajuste. Não comprova suspensão natural nem impossibilidade de reproduzi-la; automação ou condições do ambiente podem influenciar. Não confundir com I13. |
| I15 — cookies | **Parcialmente demonstrado:** a permissão opcional `cookies` foi concedida e removida em painel de teste com cliques automatizados; durante operação de cookie pausada após obtenção de chave, a revogação real gerou `UNAVAILABLE` sem fatos, enquanto o contexto permaneceu ativo. A cópia tinha host local obrigatório; não demonstra diálogo nativo de negação, nem todas as corridas dentro da API. |
| I15 — autorização global | **Inconclusivo:** tentativa de conceder host local opcional em perfil headless não resultou em concessão; não se demonstrou revogação real dessa autorização. A causa não foi estabelecida. Não equiparar revogação de host opcional a revogação de `activeTab`. Falha de acesso de causa desconhecida e perda real de `activeTab` também não foram reproduzidas. |
| I16 — timeout | **Parcialmente demonstrado:** timeout sintético de 500 ms interrompeu, limpou pendência/fato e rejeitou mensagem antiga, inclusive depois de nova análise iniciada explicitamente. Trata-se de timer experimental em worker ativo; não comprova prazo durante suspensão/reinício. |
| I16 — fechamento da aba | **Parcialmente demonstrado:** fechar a aba com análise ativa gerou `INTERRUPTED`, removeu o fato e fez painel indicar `tab_closed` após consulta. A tentativa de entrega ao documento fechado falhou; após iniciar nova análise em outra aba, ela permaneceu sem fatos anteriores. Falha de entrega não equivale a rejeição de mensagem efetivamente entregue. |

Canários sintéticos não apareceram no estado de painel, no `localStorage`/`sessionStorage` do painel
ou no console capturado nos cenários exercitados. Nenhum evento completo, cookie bruto, token ou
conteúdo de storage foi serializado como evidência; o envelope de teste contém apenas IDs sintéticos e
um booleano. Não foram auditados memória, swap, logs do sistema nem todos os canais; não se afirma
ausência absoluta de exposição. Observações de fontes diferentes não são um snapshot atômico; os
riscos de atualidade e ABA descritos nos blocos 1 e 2 permanecem. Não foram adicionados listeners
permanentes de cookies, `MutationObserver` ou mecanismos de sincronização global.

### Matriz consolidada I01–I16

A matriz sintetiza as rodadas sem substituir os registros anteriores; **parcial** significa evidência
limitada às condições e instrumentação documentadas, não capacidade aprovada para o produto.

| ID | Classificação consolidada | Limite principal |
|---|---|---|
| I01 | Inconclusivo | Vínculo nominal resposta–documento não demonstrado. |
| I02 | Interrupção segura comprovada no caso controlado | Não prova capacidade de associar headers. |
| I03 | Parcialmente demonstrado | Identidade e descarte após reload automatizado; resposta e gesto manual não demonstrados. |
| I04 | Parcialmente demonstrado | Documento final após redirect local; resposta não associada. |
| I05 | Parcialmente demonstrado | Store por aba em fixture; ausência e ambiguidade apenas simuladas. |
| I06 | Parcialmente demonstrado | Chave nativa e dois tipos sintéticos; cobertura integral não comprovada. |
| I07 | Parcialmente demonstrado | Outra aba e subframe reais rejeitados em fixture; sem prova geral. |
| I08 | Parcialmente demonstrado | Concorrência no módulo experimental; sem orquestrador integrado definitivo. |
| I09 | Parcialmente demonstrado | Navegação interrompeu no cenário automatizado; documento destruído não entregou mensagem. |
| I10 | Parcialmente demonstrado | Quatro eventos exercitados com mesmo documento; sem cobertura universal. |
| I11 | Parcialmente demonstrado | Remetentes reais de outra aba/subframe e mensagens incompatíveis rejeitados; documento anterior real não entregue. |
| I12 | Parcialmente demonstrado | Mudanças de contexto e alguns dados testadas em pausas instrumentadas; ABA e interleavings internos pendentes. |
| I13 | Parcialmente demonstrado | Término forçado e painel aberto com consulta; aviso espontâneo e painel fechado não comprovados. |
| I14 | Inconclusivo | Suspensão natural não observada em 42 s; sem prova de impossibilidade. |
| I15 | Parcialmente demonstrado | Revogação real de `cookies` no recorte; host/`activeTab` global inconclusivos. |
| I16 | Parcialmente demonstrado | Timeout e fechamento com painel consultado; suspensão e entrega após documento destruído não comprovadas. |

### Classificação proposta por capacidade e gates

- **Headers:** bloqueada como capacidade integrada; RF-002a e cenário de reload da US1 permanecem
  não demonstrados. Indisponibilidade segura não comprova coleta.
- **Documento, DOM e storage:** fluxo sintético nominal observado, com controles parciais de identidade
  e invalidação; capacidade definitiva e cobertura permanecem não aprovadas.
- **Cookies e partição:** associação sintética observada no recorte; cobertura, temporalidade, gesto
  e condições de permissão continuam limitados; capacidade definitiva não aprovada.
- **Isolamento e ciclo:** evidências parciais de abas, mensagens, navegação, timeout e término forçado;
  suspensão natural, perda global de autorização e algumas corridas permanecem inconclusivas.
- **Conclusão:** T011 permanece aberta e com NO-GO. O checkpoint T013 continua pendente e deve registrar
  decisões e bloqueios por capacidade, após suas dependências e revisão. T021 depende de seus gates
  formais e de vínculo seguro para uso integrado; T023 requer associação comprovada no contexto e
  aprovações; T024 e T025 preservam suas dependências de T011/T013 e coleta. Nenhuma foi liberada.

### Verificação e manual pendente

`tsc --noEmit`, Vitest (3 arquivos e 3 testes) e build WXT passaram. O teste
`PLAYWRIGHT_BROWSERS_PATH=/tmp/websentinel-playwright-browsers node tests/block3-browser.mjs` passou
nos cenários automatizados indicados; a tentativa `tests/block3-natural.mjs` registrou o resultado
inconclusivo acima. A primeira execução do teste de término forçado leu o painel antes da atualização
assíncrona e falhou; o teste foi ajustado para aguardar a atualização e as execuções posteriores
passaram. Nenhuma evidência de teste manual é alegada.

Pendências manuais incluem gesto real de seleção, permissão e eventual revogação de host, comportamento
nativo de `activeTab`, abertura real do Side Panel e suspensão natural. Para revisão humana, executar
**um cenário por vez**, com versão do Chrome e condições anotadas. Não iniciar nova rodada sem
orientação do responsável.


#### Primeiro cenário manual proposto — host opcional

Somente após revisão do responsável: em perfil Chrome de teste, carregar a extensão experimental gerada
em `spikes/004-identity/.output/chrome-mv3` com host local **opcional**, sem alterar o manifesto do
produto. Iniciar a fixture local `fixture-block2.mjs` usando certificado e chave temporários; acessar
`https://127.0.0.1:4194/setup` e registrar versão do Chrome. Clicar no ícone da extensão enquanto a
aba da fixture estiver ativa. No painel nativo, solicitar **Grant local host** e registrar se a permissão
foi realmente concedida; se não for concedida, parar e classificar o cenário inconclusivo. Iniciar
**Start lifecycle analysis**, remover com **Remove local host** e consultar **Check lifecycle status**.
O resultado esperado da sonda é interrupção com `host_permission_removed`. Registrar o resultado e o
evento efetivo sem assumir que a concessão temporária de `activeTab` tenha sido revogada. Este é um
único cenário, não executado até agora; não executar os demais cenários manuais nessa mesma rodada.

Para preparar essa fixture em um terminal, na raiz do repositório, sem instalar dependências:

```sh
wsk_b3_dir=$(mktemp -d /tmp/wsk-b3-manual.XXXXXX)
openssl req -x509 -newkey rsa:2048 -nodes -keyout "$wsk_b3_dir/key.pem" -out "$wsk_b3_dir/cert.pem" -days 1 -subj '/CN=127.0.0.1' -addext 'subjectAltName=IP:127.0.0.1'
WSK_TLS_KEY="$wsk_b3_dir/key.pem" WSK_TLS_CERT="$wsk_b3_dir/cert.pem" node spikes/004-identity/fixture-block2.mjs
```

O certificado é autoassinado e restrito ao teste local; o navegador poderá pedir confirmação para
acessar a fixture. Após o cenário, parar a fixture com Ctrl+C e remover apenas a pasta temporária
identificada por `wsk_b3_dir` no mesmo terminal: `rm -r -- "$wsk_b3_dir"`.

### Preparação do primeiro cenário manual — pendente de execução

O responsável autorizou priorizar a validação nativa de host opcional; ainda não há resultado manual.
Para distinguir interrupção preventiva de perda de acesso, foi adicionada somente ao manifesto do
spike a permissão experimental `scripting` e ao painel o botão **Probe document access**. A prova tenta
executar no frame principal uma função empacotada que retorna apenas `true`; não lê DOM ou storage.
`SUCCEEDED` demonstra que essa operação teve acesso naquele instante, mas não identifica se a origem
da autorização foi host opcional ou `activeTab`. `FAILED` demonstra somente falha da operação e não
estabelece sua causa. A interrupção no evento de remoção do host continua preventiva e não prova, por
si, perda de `activeTab` ou autorização global. O manifesto definitivo não foi alterado.

A fixture HTTPS sintética foi iniciada localmente para o primeiro cenário. Typecheck e build da sonda
experimental passaram após a adição da prova. O cenário ainda depende de execução e retorno do
responsável; nenhum outro cenário manual foi iniciado e T011 permanece aberta.

#### Primeiro cenário manual — tentativa inconclusiva e diagnóstico

O responsável relatou uma tentativa com `permissionResult: true`, `NO_SELECTED_TAB`,
`START_REJECTED` e estado `IDLE`; após selecionar a fixture pelo ícone, uma prova de acesso isolada
retornou `SUCCEEDED`. Em seguida, nova concessão retornou `permissionResult: true`, mas o início da
análise retornou `START_REJECTED`. Não foi demonstrada análise ativa ou remoção de host durante uma
análise ativa. Os resultados não estabelecem a causa da rejeição, perda de `activeTab` ou de acesso,
e a tentativa permanece inconclusiva.

A sonda experimental foi ajustada para informar no painel o motivo da rejeição (`NO_SELECTED_TAB`,
`ALREADY_ACTIVE`, `CONTEXT_CHANGED`, `DOCUMENT_NOT_CONFIRMED` ou `DOCUMENT_QUERY_FAILED`) e mostrar
se existe aba selecionada na consulta de status; não se expõem URL nem dados de aplicação. Typecheck
e build passaram. Isso requer recarregar a extensão experimental no Chrome e não altera o manifesto
definitivo. Nenhum novo cenário foi iniciado ou concluído; aguarda-se o retorno do responsável.

#### Primeiro cenário manual — perda de instância durante nova tentativa

Após `ACTIVE`, o responsável informou concessão `permissionResult: true`, prova
`NO_SELECTED_TAB`, falha genérica de operação de permissão e `INTERRUPTED: worker instance lost`.
A instância do worker foi perdida na sequência, mas sua causa ou tipo de encerramento não foram
estabelecidos; o resultado não demonstra que uma análise estava ativa no momento de remoção do host,
nem que o host tenha sido removido ou que `activeTab` tenha sido revogada. Não constitui evidência
de suspensão natural. O cenário permanece inconclusivo.

O painel experimental passou a apresentar um botão de consulta booleana da permissão de host e uma
classificação fechada de falhas da operação de permissão, sem imprimir mensagens de erro ou URLs.
A consulta não identifica a origem de uma possível autorização temporária. Nenhum heartbeat ou
persistência de contexto foi adicionado. Typecheck e build passaram; a extensão experimental precisa
ser recarregada para usar o diagnóstico. Aguarda-se a continuação do mesmo cenário pelo responsável.

#### Primeiro cenário manual — retorno adicional

O responsável relatou, nesta ordem, `permissionResult: true`, `probe: SUCCEEDED`, status
`phase: ACTIVE` com `selected: true` e, por fim, `probe: NO_SELECTED_TAB`. Ainda não foi informado
qual botão gerou o resultado de permissão, se **Remove local host** foi acionado ou se o status
`ACTIVE` foi obtido antes ou depois da remoção. A sequência não prova remoção de host durante a
análise, perda de `activeTab` ou interrupção por perda de autorização. A diferença de seleção pode
estar relacionada à perda de instância ou outra condição, sem diagnóstico suficiente. Aguardam-se os
esclarecimentos do responsável; o cenário continua inconclusivo.

#### Primeiro cenário manual — remoção falhou com sobreposição de permissões

O responsável confirmou que o primeiro `permissionResult: true` era de **Grant local host**. Na
continuação, relatou probe `SUCCEEDED`, início `ACTIVE`, falha de remoção
`permissionOperation: FAILED`, `category: OTHER`, status ainda `ACTIVE`, novo probe `SUCCEEDED` e
`hostPermissionReported: true`. Assim, a remoção não foi demonstrada; acesso e análise permaneceram
nos instantes observados. A consulta de permissão não identifica isoladamente a origem da autorização.
Não se conclui perda de `activeTab` ou autorização global, e não se sabe a causa da falha.

A inspeção revelou que o manifesto experimental utilizado declarava a mesma origem tanto em
`optional_host_permissions` quanto em `content_scripts.matches`. A documentação do Chrome diferencia
as duas declarações e inclui permissões associadas a content scripts em sua API de permissões:
[Declare permissions](https://developer.chrome.com/docs/extensions/develop/concepts/declare-permissions)
e [Permissions API](https://developer.chrome.com/docs/extensions/reference/api/permissions). Essa
sobreposição é uma possível interferência, **não causa comprovada**. Para continuar o mesmo cenário,
foi preparada uma cópia descartável do build em `/tmp/wsk-host-review.1ULrpL`, com nome distinto,
sem `content_scripts` estáticos e com host local ainda opcional. A cópia serve apenas à prova manual
de host/worker, não às sondas DOM/storage; não altera manifesto definitivo ou contratos. Aguarda-se
execução manual nessa cópia; nenhum resultado de remoção é presumido.

#### Primeiro cenário manual — resultado na cópia sem content script estático

Em 30/11/2026, o responsável relatou, na cópia experimental **WebSentinelKit Host Manual** sem
`content_scripts` estáticos, os seguintes resultados na sequência solicitada: probe inicial
`SUCCEEDED`; início `ACTIVE`; **Remove local host** com `permissionResult: true`; consulta de estado
`INTERRUPTED`, motivo `host_permission_removed`, com `selected: true`; probe posterior `SUCCEEDED`.
A versão exata do Chrome usado não foi informada. A cópia declara host local opcional, e sua seleção
foi feita pelo gesto no ícone conforme o procedimento manual; a remoção retornou sucesso e a sonda
registrou o evento de remoção. Não houve coleta de conteúdo do documento no probe.

O resultado demonstra **remoção reportada de host opcional**, interrupção preventiva na sonda e
sucesso de uma operação inofensiva de acesso ao frame principal após a remoção, naquele contexto e
instante. O acesso persistente é compatível com `activeTab` ou outra autorização aplicável, mas o
experimento não identifica qual; não prova que `activeTab` tenha permanecido ou tenha sido revogada.
Também não demonstra perda efetiva de acesso ao documento, nem que a interrupção tenha sido causada por
uma perda global real de autorização. Não altera o resultado inconclusivo anterior: aquela tentativa
usou manifesto distinto com sobreposição de content script e host; não se estabeleceu a causa da falha.

### Proposta de limitações e encerramento experimental — sujeita a revisão

O responsável autorizou preparar uma proposta, não concluir T011 ou liberar tarefas. A investigação
poderia ser **formalmente encerrada com resultado parcial** somente após revisão explícita dos
critérios de encerramento da T011 e aprovação do responsável, preservando os resultados negativos,
inconclusivos, bloqueios e requisitos integrais. Essa eventual decisão reconheceria o encerramento da
investigação técnica, não aprovação integral de capacidades nem satisfação automática de seus gates.
O fluxo nominal de associação resposta–documento exigido na autorização inicial não foi demonstrado;
os critérios atuais não pode ser tratado como demonstrado ou substituído silenciosamente por
interrupção segura. A decisão B não remove RF-002a, o cenário 5 da US1, as dez regras, as duas
correlações ou o RAG local. Regras permanentemente `NOT_EVALUATED` não são capacidades entregues.

| Capacidade ou limitação | Proposta de classificação e consequência |
|---|---|
| Identidade, DOM e storage | Fluxo sintético nominal e controles específicos demonstrados; validação integrada, cobertura e gesto/reload nativos permanecem necessários. Não aprovar coletores definitivos por esse resultado. |
| Store e partition key | Associação e consultas sintéticas parcialmente demonstradas, com seleção e permissões instrumentadas; cobertura aplicável, permissões e mudanças assíncronas continuam gates de integração de cookies. |
| Isolamento e interrupção | Casos controlados de abas, remetentes, navegação, timeout e término forçado demonstrados parcialmente; integração real, concorrência e perda efetiva de autorização global permanecem a validar. |
| Host opcional | Remoção reportada, interrupção preventiva e probe posterior positivo no ensaio manual; origem da autorização restante desconhecida. Não comprova perda de `activeTab` ou de acesso ao documento. |
| Suspensão natural | Não reproduzida em 42 s; requisito de integração futura para comportamento seguro ou limitação formal a revisar, não capacidade demonstrada. |
| Notificação espontânea da perda do worker | Não demonstrada; painel experimental sinaliza ao consultar status. A detecção e comunicação adequadas permanecem requisito de integração de T024/T025; não afirmar que o requisito de produto foi satisfeito. |
| Perda de comunicação | Não induzida; distinção entre perda de comunicação e reinício permanece requisito de integração e UX segura. |
| Ausência de snapshot atômico e ABA | Limitações técnicas permanentes do experimento; documentar temporalidade e não inferir estabilidade com duas leituras iguais. T024/T025 e regras/correlações precisam comprovar aplicabilidade e identidade ou descartar/indicar insuficiência conforme RF-004. |
| Cobertura parcial de cookies | Limitação da observação; `FAILED` por ocorrência aplicável comprovada permanece possível, enquanto insuficiência impede `PASSED` e ausência conclusiva, salvo inaplicabilidade independentemente comprovada. T023 só avança com seus requisitos e gates próprios. |
| Visibilidade de cookies por esquema | Limitação herdada do SPIKE-003; verificar necessidade e autorização no contexto aplicável. Não solicitar host HTTP automaticamente ou presumir cobertura suficiente. |
| Associação de headers | **Bloqueio funcional:** não foi comprovado vínculo de resposta principal ao documento. Fatos não associáveis devem ser descartados; indisponibilidade da fonte não comprova RF-002a, reload da US1 ou capacidade de SEC-001–004. |

### Gates preservados na proposta

- **T013:** pendente; exige T008–T012 concluídas ou falhas registradas, decisões e bloqueios por
  capacidade e aprovação do checkpoint. Qualquer eventual encerramento parcial revisado de T011 não
  conclui T013 nem elimina a pendência de T012.
- **T021:** mantém dependências formais; evidência de headers só pode alimentar análise integrada com
  vínculo seguro ao documento. A indisponibilidade não constitui coleta funcional aprovada.
- **T023:** mantém T018, T020, aprovações T010/T011/T013 e associação comprovada para o contexto
  aplicável. O resultado sintético com cobertura parcial não concede aprovação automática.
- **T024:** mantém T021–T023 e aprovações T011/T013, além dos demais requisitos. Avaliar eventual
  divisão por capacidade somente mediante revisão explícita das dependências, sem dispensar identidade.
- **T025:** mantém dependência de T024 e deve verificar integração, perda de identidade e limites em
  Chrome real; ensaios de spike não a substituem.
- **PoC integral:** segue incompleta enquanto capacidades e critérios obrigatórios — incluindo RF-002a,
  cenário de reload da US1, dez regras, duas correlações e RAG local — não forem atendidos. Fallback,
  fixtures e estados permanentes de indisponibilidade não são prova dessas entregas.

Este texto é proposta de revisão: nenhum gate foi liberado, nenhum critério de tarefa foi alterado,
nenhuma nova rodada foi autorizada e T011 continua aberta.


## Aprovação final — encerramento experimental parcial da T011

Em 30/11/2026, o responsável aprovou formalmente a revisão dos critérios e o encerramento da
investigação experimental T011 com resultado parcial. Essa aprovação autoriza marcar T011 concluída
como investigação, sem declarar atendido o fluxo nominal inicialmente exigido, sem converter
resultados inconclusivos em sucessos e sem aprovar implementação definitiva. Os pareceres NO-GO
anteriores permaneceram corretos para os critérios e evidências disponíveis na ocasião; em
particular, o bloqueio de associação de resposta HTTP ao documento permanece.

A classificação final das capacidades e a matriz I01–I16 permanecem as registradas nas seções
consolidadas acima e na validação manual final: fluxo sintético nominal de documento/DOM/storage
demonstrado no recorte; cookies, store, partição, concorrência e isolamento parcialmente
demonstrados; suspensão natural, perda de comunicação e perda efetiva de autorização global
inconclusivas; associação de headers bloqueada. Os limites de cobertura de cookies e visibilidade por
esquema, ausência de snapshot atômico, ABA, aviso espontâneo do worker não demonstrado e versão exata
do Chrome manual não informada permanecem. A remoção reportada de host gerou interrupção preventiva,
mas probe posterior demonstrou acesso naquele instante; não comprova revogação de `activeTab` nem
perda efetiva de acesso. Não há aprovação técnica integral por capacidade nesta decisão.

T013 avaliará posteriormente gates por capacidade, sem liberar automaticamente T021, T023, T024 ou
T025 nem alterar suas dependências formais. As referências dessas tarefas à aprovação T011 exigem
aprovação técnica aplicável, não apenas este encerramento experimental. T012 não foi iniciada.
RF-004 e sua precedência, RF-002a e cenário 5 da US1 não demonstrados, dez regras, duas correlações,
RAG e inferência locais, contexto autorizado único, sanitização, menor privilégio e critérios de
conclusão integral permanecem. Regras permanentemente `NOT_EVALUATED` não são capacidades entregues.

### Revisão final de qualidade

Em 30/11/2026, passaram os testes unitários da Foundation (61 testes) e do SPIKE-004 (3 testes),
seus respectivos typechecks e builds, e as seis suítes existentes de navegador do SPIKE-004 em
Chromium automatizado 159.0.8154.6. O teste existente de suspensão aguardou 42 segundos sem observar
fechamento do worker; I14 continua inconclusivo. Essa versão automatizada não identifica a versão do
Chrome utilizada na interação manual. `git diff --check` e a verificação de whitespace dos arquivos
não rastreados não apontaram problemas.

**Desvio de procedimento:** ao executar todas as suítes existentes de navegador, foram executados
também `browser.mjs` e `round2-browser.mjs`, que repetem cenários I01/I02, apesar da restrição
anterior de não os repetir. Isso não foi autorizado como nova investigação; os resultados de
regressão não mudam as conclusões, os bloqueios ou os pareceres históricos.

A revisão dos arquivos pendentes, inclusive não rastreados, não encontrou padrões pesquisados de
chaves privadas, credenciais ou endereços de e-mail, nem arquivos de certificado, chaves, logs,
traces ou artefatos de build propostos para versionamento. Canários literais permanecem em fixtures
e testes; o valor extra usado pela sonda para testar rejeição foi substituído por um marcador sem
canário. Os testes cobrem somente as fronteiras exercitadas e a busca por padrões não prova ausência
absoluta de dados sensíveis. Não houve mudanças nos contratos, na Constitution, no manifesto
definitivo ou nas dependências. Diretórios de build gerados localmente permanecem ignorados pelo Git.
