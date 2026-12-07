# Tarefas — WebSentinelKit V1

**Progresso V1:** 14 de 14 tarefas concluídas (**100%**). V01–V14 encerradas; V11 e Constitution 3.1.0 formalmente aprovadas pelo responsável no GO final. V13 aprovada pela revisão humana em 2026-12-07; V14 e V1 aprovadas pelo responsável em 2026-12-07, com limitações documentadas. V12 é gate obrigatório de publicação por ser dependência de V14. O progresso histórico da tag `v0.2.0-technical-validation` permanece 14/71 e não deve ser somado ao contador V1. Testes, implementação e refatoração continuam agrupados por capacidade.

## Incremento 1 — primeiro finding funcional

- [X] V01 Reconciliar Constitution, spec, plano, pesquisa, tarefas, modelo, interfaces, quickstart, schemas e testes de contrato para quatro regras; dependências: aprovação do escopo; aceitação: consistência documental, contratos estritos e testes aplicáveis revisados, sem iniciar V02. Aprovação de encerramento concedida pelo responsável.
- [X] V02 Adaptar os testes preservados T015 à V1 e implementar sanitização na origem em TDD; dependências: V01; aceitação: RED comportamental e GREEN, com canários em mensagens, evidências, logs, dados inválidos e limites, sem valores brutos.
- [X] V03 Confirmar aba e documento principal, gesto, remetente nativo e ciclo seguro; dependências: V01; aceitação: testes positivos e adversariais de identidade, navegação, perda de autorização e reinício sem mistura ou retomada automática.
- [X] V04 Coletar localStorage e implementar SEC-005 em TDD; dependências: V02, V03; aceitação: presença estrutural, ausência e indisponibilidade, sem alegar validade ou autenticação e sem enviar valores.
- [X] V05 Integrar primeira avaliação e finding no Side Panel; dependências: V04; aceitação: análise voluntária mostra resultado e cobertura sem conteúdo bruto, com severidade e duas confianças.

## Incremento 2 — scanner completo

- [X] V06 Adicionar sessionStorage e SEC-006; dependências: V04; aceitação: testes positivos, negativos, borda e indisponibilidade com cobertura correta.
- [X] V07 Coletar fatos sanitizados de recursos e scripts do documento principal; dependências: V02, V03; aceitação: distinguir referências aplicáveis, links, iframes, origem e limites sem transmitir URLs completas.
- [X] V08 Implementar SEC-009/010 em TDD; dependências: V07; aceitação: positivos, negativos e borda, cobertura insuficiente, estado de Mixed Content e presença SRI sem inferir carregamento ou validação.
- [X] V09 Integrar quatro avaliações e remediação determinística; dependências: V05, V06, V08; aceitação: exatamente quatro avaliações, precedência RF-004, fallback offline e nenhuma dependência de IA.

## Incremento 3 — RAG funcional

- [X] V10 Preparar quatro fontes OWASP e índice local rastreável; dependências: V01 e critérios de relevância aprovados antes da avaliação; aceitação: fontes, licenças, revisões, chunks, modelo, consultas canônicas e procedência documentados. Não presumir qualidade do índice anterior.
- [X] V11 Implementar recuperação semântica real no Chrome; dependências: V10; aceitação: Hit@3 100% nas quatro consultas, Precision@3 média ≥ 0,50, revisão humana, referências, desempate e rejeição segura de índice inválido; registrar oito consultas alternativas sem gate, proveniência, licença e reprodução.

## Incremento 4 — entrega da V1

- [X] V12 Validar identidade e privacidade em Chrome real; dependências: V09; aceitação: navegação, permissões, perda de contexto, canários e isolamento ponta a ponta nos cenários observáveis, com limites documentados.
- [X] V13 Preparar demo local, README bilíngue e internacionalização do Side Panel; dependências: V09, V11; aceitação: pelo menos um finding e recuperação rastreável demonstráveis; en-US padrão e pt-BR selecionável com dicionários TypeScript tipados, tradução local da interface/findings/recomendações/estados/severidades/confianças/mensagens/cobertura/limites, troca sem nova análise ou alteração dos resultados/rankings, trechos OWASP traduzidos com indicação e opção de original, fallback para o original, referências/atribuições/licenças preservadas e funcionamento offline; sem APIs externas, LLM, dependências ou permissões novas. Critérios detalhados em RF-011 e na aceitação bilíngue de spec.md.
- [X] V14 Validar build, pacote e aceite final da V1; dependências: V11, V12, V13; aceitação: quatro regras, scanner, recuperação, testes, licenças, procedência, CSP, permissões e reprodutibilidade revisados; interface final en-US/pt-BR, seletor, troca sem reanálise, equivalência das traduções, original/fallback OWASP e funcionamento offline validados no pacote, com atribuições e reconciliação da diretriz de idioma documentadas. V12 permanece gate obrigatório de publicação.

## Mapeamento do planejamento anterior

- **Concluídas e reaproveitadas:** T001–T014, com limitações dos checkpoints históricos.
- **Incorporadas integral ou parcialmente:** T015, T017, T019, T020, T022, T024–T025, T029, T031–T032, T035, T037–T038, T044–T046, T050, T052, T056–T061, T063–T064, T067–T068 e T071. Componentes adiados de tarefas mistas não são concluídos por incorporação.
- **Adiadas, não concluídas:** T016, T018, T021, T023, T027–T028, T030, T033–T034, T036, T040–T043, T047–T048, T051, T053–T054, T065–T066 e T069–T070.
- **Substituídas no novo planejamento:** T026, T039, T049, T055 e T062; não representar seus critérios anteriores como concluídos.

V1.1: HTTP Security; V1.2: Session Security; V1.3: Advanced Intelligence. Bloqueios de identidade HTTP–documento, cookies e inferência permanecem nos relatórios e em [T013](../../docs/checkpoints/technical-spikes.md). O arquivo `tests/collectors/sanitization.test.ts` foi adaptado na V02; o RED anterior por módulo ausente não comprovava as asserções comportamentais.

## Histórico de execução — estados anteriores ao GO final

Os registros abaixo preservam decisões, falhas, divergências e pendências existentes em cada etapa; o estado atual é o progresso acima e o encerramento final ao fim deste documento.

**V02 — validação:** sanitização de fatos de localStorage em TDD: seis falhas comportamentais com implementação vazia, depois 13 testes aprovados; projeção, mensagens, canários, logs, entradas inválidas e limites exercitados. Cenários de headers e cookies ficam adiados; sanitização de recursos permanece para V07. A integração real das fronteiras depende de V03–V05.

**V03–V05 — revisão de encerramento (2026-12-06):** critérios de aceitação preservados. V03 exige testes positivos e adversariais, sem exigir expressamente todas as demonstrações em Chrome antes do encerramento funcional; a validação integrada em Chrome já pertence à V12. O responsável reconheceu a primeira entrega funcional após demonstrar análise por gesto, SEC-005 `FAILED` na fixture sintética e `PASSED` na página limpa, interrupção por troca de aba e recarregamento e preservação identificada como resultado anterior após `CONNECTION_LOST`, descartada na mudança de contexto. A interface observada não exibiu chave ou token. A causa da perda de conexão não foi confirmada; as imagens não demonstram o conteúdo das mensagens internas.

V03 tem testes com APIs simuladas para identidade, remetente, resposta atrasada após navegação, perda de permissão e reinício do background sem recuperar resultado ou autorização. A revisão corrigiu a retomada por reconexão após interrupção: o snapshot inicial da porta, inclusive `SCANNING`, não autoriza retomada; é necessário um novo `SCANNING` transmitido após gesto explícito para aceitar outro `COMPLETE`. V04 tem testes de presença estrutural, ausência, indisponibilidade, entradas malformadas, limites e precedência conservadora da cobertura. V05 apresenta a avaliação parcial real, evidência sanitizada, severidade média e confianças alta da evidência e baixa da interpretação. Nenhum teste simulado comprova isolamento ou privacidade no Chrome. A representação intermediária explícita não altera o contrato final de quatro avaliações nem inventa avaliações das regras restantes.

**Validação integrada pendente — V12:** concentrar navegação durante a coleta, perda de autorização durante a análise, canários nas mensagens reais e isolamento/identidade ponta a ponta, reaproveitando os resultados manuais acima quando aplicáveis. V12 permanece aberta e é gate obrigatório da publicação da V1 por ser dependência de V14; encerrar V03–V05 não conclui esse gate. Não houve alteração nos critérios de aceitação de V03–V05, V12 ou V14.

**Verificação do encerramento:** 116 testes Vitest aprovados, typecheck e build aprovados. O teste de navegador existente foi executado, mas não iniciou: executável Chromium exigido pelo Playwright ausente no ambiente. Nenhum navegador ou dependência foi instalado; a limitação de automação permanece registrada.


**V06–V09 — incremento 2 (2026-12-06):** critérios de aceitação preservados. V06 reutiliza um único coletor para localStorage/sessionStorage e mantém sanitização, cobertura e detecção estrutural sem validar JWT. V07 coleta fatos sanitizados de referências do documento principal; distingue scripts, demais recursos, origem e navegação. Não lê frames, formulários, corpos de scripts nem URLs completas fora da origem. CSS e `srcset` não são expandidos e reduzem a cobertura de recursos. V08 aplica SEC-009/010 com precedência conservadora, somente estado `REFERENCED` e declaração de SRI, sem presumir carregamento ou validação. V09 substitui o resultado parcial por `ScanResult` final validado com exatamente quatro avaliações e evidências vinculadas ao mesmo contexto. O painel mostra severidade, duas confianças, cobertura, limites e recomendações determinísticas offline com links estáticos, sem recuperação semântica.

Validação: 150 testes Vitest aprovados, incluindo contratos, casos positivos/negativos/borda, funções serializadas, canários nas fronteiras simuladas, fluxo background–motor–UI com APIs simuladas e renderização do painel. Testes novos tiveram RED comportamental antes da implementação de storage, recursos e regras. Um teste Playwright executou os coletores e as quatro regras no Chrome instalado, em perfil temporário e com recursos de fixture interceptados e controlados: aprovado. Isso não comprova autorização, isolamento nem fluxo nativo da extensão. O teste nativo de extensão foi executado e falhou antes da inicialização pela ausência do Chromium esperado pelo Playwright. Nenhum navegador ou dependência foi instalado.

A fixture HTTP/HTTPS local e o hash SRI do recurso controlado foram verificados; o responsável confirmou o funcionamento esperado no Chrome para o roteiro solicitado: quatro `FAILED` na fixture HTTPS positiva e `PASSED` em SEC-005/006/009 com `NOT_APPLICABLE` em SEC-010 na página limpa. Essa confirmação manual demonstra o fluxo funcional no Side Panel, sem concluir os cenários integrados de segurança da V12. O roteiro completo está em [demo/README.md](../../demo/README.md). Permissões preservadas: `sidePanel`, `activeTab`, `scripting`, `webNavigation`, sem hosts obrigatórios. V12 permanece aberta e obrigatória para publicação; V10 e tarefas posteriores não foram iniciadas. O encerramento destas tarefas registra a implementação e as verificações descritas, sem declarar validação integrada de segurança nem aceite final da V1.


**V10–V11 — preparação do incremento 3 (2026-12-06), gate não atendido:** artefatos do SPIKE-005 e seus hashes históricos preservados. Um derivado em `knowledge/` retém todos os 102 chunks das quatro fontes aprovadas e os vetores existentes de 384 dimensões, sem re-embedding ou seleção manual de hits. Corpus, consultas canônicas, rótulos de relevância intersectados com as fontes permitidas e oito alternativas foram registrados antes dos novos rankings; as alternativas ainda não têm vetores. Modelo histórico: `Xenova/all-MiniLM-L6-v2`, revisão declarada `b93c588d2682bc2c3ced0fae8a50f3f48004185a`, CPU q8, mean pooling, normalização e truncamento em 512 tokens. Índice derivado: 869.092 bytes.

A baseline derivada atingiu Hit@3 de 100% e Precision@3 de 0,333 em cada regra. A média 0,333 não atende ao mínimo 0,50; o teto matemático com o chunking e os rótulos herdados é 0,417. Os misses históricos de SEC-005/006 no índice de cinco fontes não foram reclassificados. A revisão humana de fundamentação permanece pendente; a auditoria de licença da revisão fixada do modelo também não foi concluída. Pesos ausentes no cache local; nenhum download, geração de embeddings, dependência nova ou alteração de permissões foi realizado.

A proposta mínima é novo chunking uniforme, preservação da baseline e geração de novos vetores com o mesmo modelo, mantendo fontes, consultas e limiares. Novos rótulos devem ser fixados antes de novos rankings, sem ampliar os atuais após observação. O download repetido dos quatro arquivos do modelo (23.685.047 bytes históricos) e a revisão de chunking dependem de aprovação explícita. Procedimento, hashes, rankings, textos recuperados, atribuições e limitações estão em [knowledge/README.md](../../knowledge/README.md), `manifest.json` e `evaluation.json`. V10 e V11 permanecem abertas; não houve integração de recuperação no Side Panel nem demonstração deste runtime no Chrome. O scanner e as recomendações determinísticas do incremento 2 continuam disponíveis; V12 não foi iniciada.


**V10 — encerramento após autorização do novo chunking/download (2026-12-06):** quatro fontes e consultas preservadas; baseline de 102 chunks e originais do SPIKE-005 inalterados. Novo derivado `knowledge/v1/` com 193 chunks uniformes de até 180 tokens, sem sobreposição, IDs ligados aos pais e rótulos congelados antes dos rankings. Modelo MiniLM original q8, 384 dimensões; quatro arquivos baixados com autorização e hashes verificados, sem dependências novas. A declaração Apache-2.0 foi verificada em revisão posterior com os mesmos blobs; a ausência de declaração no card antigo permanece documentada. Proveniência, fontes CC-BY-SA-4.0, licenças, parâmetros, manifesto, scripts e reprodução em `knowledge/README.md`. V10 concluída sem presumir qualidade ou aceite semântico pelo reaproveitamento.

**V11 — implementação pronta para revisão, não concluída:** recuperador Chrome/MV3 usa somente ruleId e consultas canônicas pré-computadas, JSON local, Web Crypto, cosseno e top 3 com desempate estável. Valida índice e registro de fontes/chunks; fallback preserva scanner e recomendações determinísticas. Painel apresenta os trechos recuperados e links versionados em seção distinta, sem alterar contratos, findings, estados, severidade ou confianças. Índice: 1.726.771 bytes. Hit@3 canônico 100%; Precision@3 média 0,5833 (SEC-005/006/010: 0,6667; SEC-009: 0,3333). Oito alternativas: Hit@3 médio 75%, Precision@3 média 0,50, com duas falhas SEC-010 preservadas. Relevância herdada por seção não substitui revisão humana, ainda PENDING.

O Chrome instalado carregou a extensão compilada por CDP e mostrou quatro findings e os 12 trechos esperados no documento do painel. A ação foi instrumentada, sem demonstração de gesto humano/widget nativo. O teste falhou posteriormente na observação do fetch; a asserção foi ajustada, mas a revisão automática impediu a repetição por limite de uso. Não registrar a suíte de navegador como aprovada. Validação manual semântica e revisão humana permanecem pendentes; roteiro em `demo/README.md` e `knowledge/REVIEW.md`. V12–V14 não iniciadas; gate de publicação preservado. Permissões e dependências inalteradas.

**Verificação final do incremento 3:** 177 testes em 21 arquivos aprovados; typecheck, build e `git diff --check` aprovados. Avaliação reproduzida pelo recuperador compartilhado. Índice, atribuições e permissões do pacote conferidos. A suíte de navegador permanece com falha posterior à demonstração funcional e repetição pendente, conforme registrado acima. V11 aguarda revisão humana, sem alterar seus critérios de aceitação.

**Revisão humana solicitada — complemento:** responsável aprovou os resultados quantitativos de V10/V11. Repetido somente `tests/browser/extension.test.ts` no Chrome instalado: aprovado, com correspondência dos 12 textos completos, IDs, scores, URLs e revisões. Observação do fetch nativo confirmou JSON local, status 200 e hash do manifesto; eventos Playwright e Resource Timing não expunham a leitura neste ambiente. Análise de relevância e impactos hipotéticos registrados em `knowledge/REVIEW.md`, separadamente dos rótulos congelados, que permanecem intactos. Sem otimização, geração, mudança de critérios ou início de V12. V11 continua aberta para decisão humana sobre a fundamentação.

**Parecer humano e planejamento aprovado — revisão atual:** SEC-005, SEC-009, SEC-010 e teste Chrome aprovados. SEC-006 tem fundamentação insuficiente; V11 continua não concluída. Sua proposta de exibição de contexto adjacente aguarda aprovação, sem executar nova recuperação, mudar consulta, rótulos ou embeddings. Resultados e parecer em `knowledge/REVIEW.md`.

Internacionalização aprovada para planejamento: en-US padrão, pt-BR alternativo, incorporada à V13 com RF-011 e critérios bilíngues; V14 deve validar a interface final e registrar a reconciliação da diretriz de idioma. Não há implementação de i18n nesta revisão. Permanecem exatamente 14 tarefas, progresso 10/14, e V12/V13/V14 não iniciadas. O gate de segurança V12 e os limiares de recuperação não foram alterados.

**Expansão contextual SEC-006 — execução autorizada e verificada:** resolução dos pais dos três hits pelo registro de referências congelado e corpus original. Pais `third-party-js-002` e `html5-006` deduplicados, com texto integral e vínculo dos filhos; não recebem score. Índice, vetores, consultas, ranks e rótulos preservados. Fallback de contexto não remove hits, finding ou recomendação. Nenhuma mudança funcional em SEC-005/009/010.

Validação: RED comportamental com 17 falhas nas asserções antes da implementação; GREEN com 193 testes em 22 arquivos, typecheck e build aprovados. Teste pertinente da extensão compilada no Chrome instalado: 1 aprovado, comparando os 12 hits e os dois pais completos, deduplicação e hashes dos JSONs locais. A ação é instrumentada por CDP; não conclui V12 nem o parecer humano de fundamentação. V11 permanece aberta.

Constitution 3.1.0: emenda de idioma explicitamente autorizada, en-US padrão/pt-BR alternativo, registro permanente de migração V13/V14, demais princípios preservados. A divergência documental anterior foi reconciliada. Não houve implementação de i18n. Permanecem 14 tarefas, 10 concluídas; V12/V13/V14 não iniciadas. Texto completo dos contextos para revisão final em `knowledge/REVIEW.md`.

## Encerramento do incremento 3 — GO humano final

O responsável aprovou formalmente V11, a expansão contextual de SEC-006 e a Constitution 3.1.0. A fundamentação é suficiente para a V1 **desde que o pai permaneça identificado como contexto adicional, separado dos hits, sem score próprio e sem ser apresentado como afirmação literal específica da OWASP sobre JWT em sessionStorage**. A condição é preservada na implementação e em `knowledge/REVIEW.md`. O parecer parcial anterior e todas as divergências de relevância permanecem históricos.

V11 concluída sem mudar critérios, consultas, embeddings, índices, rankings, scores ou rótulos. Hit@3 canônico histórico 100%, Precision@3 média 0,583333; alternativas 75%/0,50 com dois misses SEC-010 preservados. A expansão não é declarada melhoria de métricas. O teste Chrome pertinente já aprovado demonstra o fluxo instrumentado e os textos, sem substituir identidade/privacidade ponta a ponta.

Progresso final: **11/14 (78,6%)**. V12 obrigatória para publicação: navegação durante coleta, perda de autorização, contexto/worker, canários nas mensagens reais e isolamento/identidade ponta a ponta. V13: demo, README bilíngue e interface en-US/pt-BR com dicionários tipados, traduções locais/original/fallback e offline, sem reanálise ou mudança de ranking. V14: pacote e aceite final, incluindo V12, interface bilíngue, licenças, proveniência, CSP, permissões e reprodução. Nenhuma dessas três tarefas foi iniciada.

## Retomada registrada ao encerrar V11 — histórico

Usar a [Constitution 3.1.0](../../.specify/memory/constitution.md), [spec.md](spec.md) para escopo/aceitação, [plan.md](plan.md) e [data-model.md](data-model.md) para arquitetura, [interfaces](contracts/interfaces.md) para fronteiras e este backlog para trabalho restante. [research.md](research.md) preserva decisões/limitações; [knowledge/README.md](../../knowledge/README.md) descreve artefatos e reprodução; [REVIEW.md](../../knowledge/REVIEW.md) é o registro do GO humano e de suas ressalvas; [VALIDATION.md](../../knowledge/VALIDATION.md) reúne verificações e status integral dos arquivos. [quickstart.md](quickstart.md) e [demo/README.md](../../demo/README.md) fornecem procedimentos de build/instalação/validação e os cenários futuros.

A working tree inclui mudanças ainda não versionadas dos incrementos anteriores; não descartar ou presumir commits/tags novos. Não baixar modelos, regenerar embeddings ou instalar dependências por rotina de retomada. O próximo trabalho é V12, somente após revisão final para versionamento e autorização de continuidade; este GO encerra V11 e não autoriza iniciar V12–V14. Não é necessário outro documento de transição.

## V12 — aceite humano com limitações documentadas

O responsável aprovou V12 para a PoC com limitações residuais, sem reclassificar resultados inconclusivos. Chrome nativo: gesto, Side Panel, transição entre abas, quatro avaliações, recuperação/SEC-006 e CONNECTION_LOST com resultado anterior confirmados pelo responsável. Chrome instrumentado: identidade, isolamento, rejeição de portas reais de frames e outros documentos, navegação e redirecionamento com respostas nativas pendentes, descarte tardio, duplicação por injeção de falha e reinício do worker após conclusão. Foram aprovados 193 testes unitários e cinco testes de navegador em rodadas distintas; typecheck, build e diff check passaram.

Permanecem inconclusivos: revogação independente de autorização durante coleta no fluxo nativo; interrupção do worker durante coleta no Chrome; ausência de vazamento além das superfícies observadas; e duplicação espontânea pelo navegador. A captura ACCESS_DENIED não identifica a causa. Os controles e resultados simulados/instrumentados não substituem essas evidências. O critério V12 exige cenários observáveis com limites documentados: o aceite humano não altera esse critério nem declara os pontos inconclusivos como PASS. V12 é gate obrigatório cumprido para a PoC; V13 segue aberta para revisão humana e V14 permanece pendente.

## V13 — verificação anterior ao aceite humano

Interface en-US por padrão e pt-BR selecionável por botões EN/PT no cabeçalho, com nomes acessíveis, foco por teclado, aria-pressed e atualização de lang. Dicionários TypeScript tipados localizam rótulos, estados, diagnósticos, cobertura, limites, findings e recomendações. A preferência foi avaliada e mantida somente em memória, conforme plan.md: cada sessão começa em en-US, sem persistir dados da análise.

Traduções próprias CC-BY-SA-4.0 para nove hits distintos das quatro consultas canônicas e os dois pais SEC-006, totalizando 14 ocorrências na fixture positiva. Fonte, ID, revisão e hash vinculam cada tradução ao original; ausência ou incompatibilidade usa o original com indicação. Original acessível por botão. Índice, corpus, vetores, consultas, rankings e scores preservados. README principal e documentação da demo bilíngues; as três páginas de fixture também incluem explicação pt-BR.

Verificação: 198 testes Vitest em 23 arquivos, typecheck, build, cinco testes Playwright no Chrome instalado e diff check aprovados. Teste compilado troca por teclado e verifica as 14 traduções, acesso ao original, mensagens idênticas e apenas duas leituras locais (índice/corpus), com modo offline após carregar a fixture. Testes unitários cobrem dicionários, recomendações, ausência/incompatibilidade de tradução e fallback textual com referências/scores preservados. A troca não é dependência do efeito que chama getRelatedKnowledge(ruleId).

V13 permanece aberta para revisão humana da equivalência das traduções, legibilidade e fluxo nativo bilíngue. Progresso: 12/14 (85,7%). V14 não iniciada. Permissões e dependências preservadas; sem download de modelo, regeneração de embeddings ou operações de versionamento.

## V13 — aceite humano e encerramento

Em 2026-12-07, após informar que realizou a revisão, o responsável confirmou explicitamente a aprovação da V13. Internacionalização, traduções locais e original/fallback, interface e demonstração bilíngues e README aceitos para o escopo definido, com as verificações automatizadas registradas acima. Nenhum critério de aceitação foi alterado. As limitações inconclusivas aceitas na V12 permanecem preservadas.

V13 concluída; progresso atual **13/14 (92,9%)**. Resta V14, pendente e não iniciada. Este aceite não autoriza publicação nem inicia a validação final. Sem alterações de código ou reexecução de testes nesta atualização exclusivamente documental.

## V14 — validação anterior ao aceite humano

Execução autorizada para preparar 1.0.0 sem ampliar escopo. Versão ajustada em package.json; o manifesto compilado herda 1.0.0. O teste de pacote reproduziu a presença de Function no JavaScript gerado pelo Zod, inclusive por alias. A correção mínima de build força allowsEval=false e rejeita Doc.compile, sem alterar dependências instaladas, schemas ou permissões. O teste de regressão rejeita os identificadores de avaliação dinâmica e confere manifesto, artefatos e cópias de licenças. Avisos de terceiros atualizados a partir dos módulos renderizados, incluindo os helpers WXT; release notes em inglês e português preparadas em RELEASE_NOTES.md.

Validações: 198 testes Vitest, typecheck, build e seis testes Playwright aprovados; dois builds sequenciais idênticos no mesmo ambiente. O teste Chrome adicional de índice corrompido preserva quatro avaliações/findings e recomendações determinísticas. Auditoria, tamanhos, hashes, inventário de módulos e limites constam na seção V14 de knowledge/VALIDATION.md. Não houve download de modelos, regeneração de embeddings ou alteração de métricas congeladas. Os inconclusivos aceitos na V12 permanecem inconclusivos. V14 permanece desmarcada: progresso 13/14 (92,9%), aguardando aprovação humana final antes de encerrar a V1. Nenhuma tag, release remota ou publicação foi criada.

## V14 — aceite humano final e encerramento da V1

Em 2026-12-07, o responsável aprovou explicitamente o relatório final e o parecer GO com limitações documentadas. V14 concluída e V1 aceita para o escopo da PoC: **14/14 tarefas (100%)**, Constituição 3.1.0 e versão 1.0.0. Critérios e métricas históricas preservados. Os inconclusivos aceitos na V12 e os limites de licenciamento, privacidade e reprodução registrados no relatório não foram convertidos em PASS.

O aceite se refere ao pacote preparado em .output/chrome-mv3 e ao ZIP websentinel-kit-1.0.0-chrome.zip, SHA-256 960648c2739e211b9656135b5efd50e4a040c9284ee90fc89566d6f0778e7d7a. Permanecem os resultados aprovados de 198 testes Vitest, seis testes Playwright, typecheck, build e diff check. Esta atualização registra o aceite e não altera o código ou o pacote aprovado. Nenhuma operação git add, commit, push, tag ou publicação foi executada.

## Manutenção V1.0.1 — consentimento e conformidade

Este conjunto é independente do histórico V01–V14: as 14 tarefas originais permanecem concluídas e inalteradas. Itens abaixo acompanham a preparação da atualização pontual; nenhum status implica aprovação da Chrome Web Store.

- [x] M1 — Estabelecer identidade mínima imutável do pedido na abertura do Side Panel; falhar fechado quando não confiável.
- [x] M2 — Exibir divulgação EN/PT e exigir consentimento explícito de uso único pela porta autenticada; não iniciar coleta ou recuperação antes.
- [x] M3 — Validar contexto original após operações assíncronas e invalidar em navegação/reload, troca de aba/janela, desconexão, perda de permissão ou reinício; impedir duplicação e retomada automática.
- [x] M4 — Cobrir contratos, races e invalidações por testes simulados e documentar limites de prova; exercer a interface no Chrome instalado com fixture sintética.
- [x] M5 — Atualizar pontualmente documentação SDD, política pública, instruções e metadados de versão sem modificar o scanner, permissões, conhecimento ou histórico da V1.
- [x] M6 — Completar testes, typecheck, build, validação do pacote/permissões/conhecimento e revisão visual bilíngue; gerar ZIP e checksum somente após aprovação visual e técnica.
