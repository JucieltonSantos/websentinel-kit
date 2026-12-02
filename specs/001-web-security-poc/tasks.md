# Tarefas — WebSentinelKit V1

**Progresso V1:** 1 de 14 tarefas concluídas; V01 aprovada e encerrada pelo responsável. O progresso histórico permanece 14 de 71 tarefas concluídas na tag `v0.2.0-technical-validation`; não somar os dois contadores. V01 não inicia V02. Testes, implementação e refatoração são agrupados por capacidade, com SDD, TDD, KISS e YAGNI.

## Incremento 1 — primeiro finding funcional

- [X] V01 Reconciliar Constitution, spec, plano, pesquisa, tarefas, modelo, interfaces, quickstart, schemas e testes de contrato para quatro regras; dependências: aprovação do escopo; aceitação: consistência documental, contratos estritos e testes aplicáveis revisados, sem iniciar V02. Aprovação de encerramento concedida pelo responsável.
- [ ] V02 Adaptar os testes preservados T015 à V1 e implementar sanitização na origem em TDD; dependências: V01; aceitação: RED comportamental e GREEN, com canários em mensagens, evidências, logs, dados inválidos e limites, sem valores brutos.
- [ ] V03 Confirmar aba e documento principal, gesto, remetente nativo e ciclo seguro; dependências: V01; aceitação: testes positivos e adversariais de identidade, navegação, perda de autorização e reinício sem mistura ou retomada automática.
- [ ] V04 Coletar localStorage e implementar SEC-005 em TDD; dependências: V02, V03; aceitação: presença estrutural, ausência e indisponibilidade, sem alegar validade ou autenticação e sem enviar valores.
- [ ] V05 Integrar primeira avaliação e finding no Side Panel; dependências: V04; aceitação: análise voluntária mostra resultado e cobertura sem conteúdo bruto, com severidade e duas confianças.

## Incremento 2 — scanner completo

- [ ] V06 Adicionar sessionStorage e SEC-006; dependências: V04; aceitação: testes positivos, negativos, borda e indisponibilidade com cobertura correta.
- [ ] V07 Coletar fatos sanitizados de recursos e scripts do documento principal; dependências: V02, V03; aceitação: distinguir referências aplicáveis, links, iframes, origem e limites sem transmitir URLs completas.
- [ ] V08 Implementar SEC-009/010 em TDD; dependências: V07; aceitação: positivos, negativos e borda, cobertura insuficiente, estado de Mixed Content e presença SRI sem inferir carregamento ou validação.
- [ ] V09 Integrar quatro avaliações e remediação determinística; dependências: V05, V06, V08; aceitação: exatamente quatro avaliações, precedência RF-004, fallback offline e nenhuma dependência de IA.

## Incremento 3 — RAG funcional

- [ ] V10 Preparar quatro fontes OWASP e índice local rastreável; dependências: V01 e critérios de relevância aprovados antes da avaliação; aceitação: fontes, licenças, revisões, chunks, modelo, consultas canônicas e procedência documentados. Não presumir qualidade do índice anterior.
- [ ] V11 Implementar recuperação semântica real no Chrome; dependências: V10; aceitação: Hit@3 100% nas quatro consultas, Precision@3 média ≥ 0,50, revisão humana, referências, desempate e rejeição segura de índice inválido; registrar oito consultas alternativas sem gate, proveniência, licença e reprodução.

## Incremento 4 — entrega da V1

- [ ] V12 Validar identidade e privacidade em Chrome real; dependências: V09; aceitação: navegação, permissões, perda de contexto, canários e isolamento ponta a ponta nos cenários observáveis, com limites documentados.
- [ ] V13 Preparar demo local e README bilíngue; dependências: V09, V11; aceitação: pelo menos um finding e recuperação rastreável demonstráveis, com instruções e limitações.
- [ ] V14 Validar build, pacote e aceite final da V1; dependências: V11, V12, V13; aceitação: quatro regras, scanner, recuperação, testes, licenças, procedência, CSP, permissões e reprodutibilidade revisados.

## Mapeamento do planejamento anterior

- **Concluídas e reaproveitadas:** T001–T014, com limitações dos checkpoints históricos.
- **Incorporadas integral ou parcialmente:** T015, T017, T019, T020, T022, T024–T025, T029, T031–T032, T035, T037–T038, T044–T046, T050, T052, T056–T061, T063–T064, T067–T068 e T071. Componentes adiados de tarefas mistas não são concluídos por incorporação.
- **Adiadas, não concluídas:** T016, T018, T021, T023, T027–T028, T030, T033–T034, T036, T040–T043, T047–T048, T051, T053–T054, T065–T066 e T069–T070.
- **Substituídas no novo planejamento:** T026, T039, T049, T055 e T062; não representar seus critérios anteriores como concluídos.

V1.1: HTTP Security; V1.2: Session Security; V1.3: Advanced Intelligence. Bloqueios de identidade HTTP–documento, cookies e inferência permanecem nos relatórios e em [T013](../../docs/checkpoints/technical-spikes.md). O arquivo `tests/collectors/sanitization.test.ts` é preservado para V02; seu RED histórico não prova as asserções comportamentais.
