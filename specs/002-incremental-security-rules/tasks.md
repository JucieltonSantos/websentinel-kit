# Tarefas — WebSentinelKit v1.1.0: regras HTTP

**Entrada**: [spec.md](spec.md), [plan.md](plan.md)

**Estado**: seis tarefas concluídas. Revisão humana de referências, recomendações, limitações e traduções aprovada pelo responsável em 2026-12-11; preparação de release v1.1.0 autorizada separadamente na mesma sessão.

**Limite**: 6 tarefas no total. TDD obrigatório em cada incremento. IDs canônicos: SEC-002 e SEC-015.

## Fase 1: contratos compartilhados

**Objetivo**: permitir seis avaliações ativas sem alterar os quatro comportamentos atuais.

- [x] T001 Adicionar testes RED para seis avaliações e regressão dos quatro resultados existentes em `tests/contracts/results.test.ts` e `tests/security/scanner.test.ts`; em seguida ampliar `src/contracts/scan.ts`, `src/contracts/results.ts` e `src/security/scanner.ts` conforme `data-model.md` (`ScanResult.evaluations`), preservando IDs, estados, severidade e resultados antigos. Validado por testes de contrato, scanner, typecheck e suíte completa.

## Fase 2: História 1 — SEC-015, submissão insegura de formulário (P1)

**Objetivo**: detectar destinos HTTP declarados em formulários HTTPS sem submeter nem ler valores.

**Teste independente**: `tests/collectors/forms.test.ts` e testes do scanner cobrem ação padrão, `formaction`, submitter associado externamente, resolução relativa/base, destinos limpos, página não HTTPS, URL não classificável, cobertura parcial e canários de URL/valores.

- [x] T002 Escrever primeiro testes RED em `tests/collectors/forms.test.ts` e nos testes SEC-015 de `tests/security/scanner.test.ts`; implementar a projeção sanitizada em `src/collectors/forms.ts` e `src/contracts/scan.ts` conforme `data-model.md` (`FormTargetObservation.facts.scheme`, `FormTargetObservation.facts.targetKind`, `FormTargetObservation.kind` e `FormTargetObservation.source`), integrar no `entrypoints/background.ts` e avaliar em `src/security/forms.ts`, sem transportar destinos ou dados. Validado por testes do coletor, fronteira de sanitização, scanner, identidade Chrome e fluxo integrado com canários.

## Fase 3: História 2 — SEC-002, avaliação insegura de CSP (P1)

**Objetivo**: identificar somente `'unsafe-eval'` aplicável em políticas CSP meta observáveis.

**Teste independente**: `tests/collectors/meta-csp.test.ts` e testes SEC-002 em `tests/security/scanner.test.ts` distinguem fallback de diretivas, diretivas irrelevantes, ausência de meta, múltiplas políticas e parsing inconclusivo.

- [x] T003 Escrever primeiro testes RED em `tests/collectors/meta-csp.test.ts` e nos testes SEC-002 de `tests/security/scanner.test.ts`; implementar a projeção sem texto bruto em `src/collectors/meta-csp.ts` e `src/contracts/scan.ts` conforme `data-model.md` (`CspMetaPolicySummary.facts.cspPresent` e `CspMetaPolicySummary.facts.scriptPolicy`), integrar no `entrypoints/background.ts` e avaliar precedência/token em `src/security/csp.ts`, sem inferir ausência ou política completa. Validado por testes de precedência, diretivas duplicadas, múltiplas políticas, sanitizer, scanner e fluxo integrado com canário de política/nonce.

## Fase 4: apresentação bilíngue e recuperação incremental

**Objetivo**: expor as novas regras de forma consistente sem alterar consentimento, fontes ou ranking histórico.

- [x] T004 Atualizar recomendações, evidências, cobertura, limitações, interface e divulgação de consentimento EN/PT-BR em `src/security/recommendations.ts`, `src/i18n/dictionaries.ts`, `src/sidepanel/results.tsx` e testes correspondentes; apresentar somente fatos sanitizados e restringir retrieval às quatro regras com queries já validadas. Validado em testes de i18n/UI e fluxo integrado EN/PT-BR.
- [x] T005 [P] Implementação e validação automatizada realizadas na retomada: queries/rótulos congelados existentes preservados; overlay de 1 chunk TLS e 2 queries verificado, reutilizando 193 chunks históricos e MiniLM aprovado; hashes, métricas, rankings anteriores, proveniência e seis traduções conferidos; cenário Chrome único valida consentimento, seis avaliações, Top-3 EN/PT-BR, coleta sanitizada e ausência de requisições externas. Nenhum vetor foi regenerado nem peso baixado na retomada. **Gate humano concluído**: responsável aprovou explicitamente a revisão em 2026-12-11, com apoio técnico do ChatGPT; `humanReview: APPROVED`. Ressalvas qualitativas separadas dos rótulos/métricas congelados em [REVIEW.md](../../knowledge/v1.1/REVIEW.md). Evidências: [validation-t005.md](validation-t005.md).

## Fase 5: verificação integrada

**Objetivo**: comprovar preservação, privacidade e comportamento no pacote local.

- [x] T006 Rodar testes Vitest, typecheck, build e os testes browser/Chrome existentes; adicionar asserções de regressão e canários nas fronteiras relevantes; confirmar consentimento prévio, seis avaliações, quatro regras antigas inalteradas, EN/PT-BR, ausência de dados proibidos e manifesto sem permissões novas. Validação original: 243 testes Vitest, typecheck, build e 6/6 testes browser Chrome aprovados. Na retomada de T005, os gates foram repetidos: 255 testes Vitest e 7/7 testes browser/Chrome, typecheck e build aprovados; ver [validation-t005.md](validation-t005.md).

## Dependências e execução

- T001 é pré-requisito de T002, T003 e T005.
- T002 e T003 são histórias independentemente testáveis, mas compartilham o fluxo do background e devem integrar sem sobrescrever coleta ou contratos uma da outra.
- T004 depende de T002 e T003 para os rótulos, recomendações e fatos finais.
- T005 pode executar em paralelo com T002/T003 após T001, pois trabalha no pipeline de knowledge; a revisão de relevância deve ser congelada antes dos rankings.
- T006 cobre os gates da implementação determinística T001–T004. A retomada de T005 acrescentou validação automatizada de retrieval e repetiu os gates finais; o aceite humano das referências foi recebido. A preparação de release foi autorizada, sem publicação ou operações Git.

## Estratégia incremental

1. [x] Completar T001 e preservar os quatro IDs/estados existentes.
2. [x] Implementar e testar SEC-015 e SEC-002 em fatias separadas, com RED antes do código correspondente.
3. [x] Integrar UI, consentimento e retrieval existente, sem criar segunda arquitetura.
4. [x] Executar T006 para privacidade, regressão, idioma, pacote e manifesto.
5. [x] Encerrar T005 após a revisão humana aprovada das referências; a implementação e os gates automatizados da retomada estão documentados em [validation-t005.md](validation-t005.md). A implementação atual não foi publicada e nenhuma operação de release/versionamento foi executada.

**Contagem**: 6/6 tarefas concluídas: T001, T002, T003, T004, T005 e T006. A preparação de release está autorizada; publicação, commit, push e tags não estão autorizados.
