# Validação do incremento 3 — 2026-12-06

V10 e V11 concluídas por GO humano final. Progresso atual **14/14 (100%)**. Constituição 3.1.0 aprovada. Estado atual: V12 aprovada com limitações documentadas em specs/001-web-security-poc/tasks.md; V13 aprovada pela revisão humana em 2026-12-07; V14 e V1 aprovadas pelo responsável em 2026-12-07 com limitações documentadas; versão 1.0.0 preparada. Sem git add, commit, push ou tag. As alterações anteriores dos incrementos 1/2 foram preservadas; o estado abaixo é integral, não representa somente trabalho deste incremento.

## Implementação e artefatos

Neste incremento: `knowledge/` com quatro fontes, licenças, baseline preservada, novo derivado e revisão humana; cinco scripts de preparação/download manual/chunking/embeddings/avaliação; `src/knowledge/` com recuperador e carregamento local; `src/sidepanel/related-knowledge.tsx`; integração em `src/sidepanel/results.tsx`, CSS e cópia de atribuições. Testes de conhecimento/painel e adaptação do teste de extensão ao Chrome instalado. Atualização de notices, demo e documentos SDD. A remoção de `src/collectors/partial-result.ts` e a implementação do scanner de quatro regras já pertenciam ao incremento anterior.

Reaproveitados: fontes e revisão OWASP, quatro vetores canônicos e ferramentas já instaladas do SPIKE-005. Originais e baseline mantidos. Modelo MiniLM q8, revisão `b93c588d2682bc2c3ced0fae8a50f3f48004185a`; download manual autorizado e verificado, pesos fora do pacote. Índice atual 1.726.771 bytes, 193 chunks e 384 dimensões. Detalhes, parâmetros, hashes e limites em [README.md](README.md).

## Histórico — resultados das etapas anteriores

- `pnpm test`: **177 testes aprovados em 21 arquivos**, sem regressões; inclui cosseno, ordenação, desempate, dimensões/vetores inválidos, índices e referências inválidos, regra/consulta, fallback, conteúdo escapado e findings preservados.
- `pnpm typecheck`: aprovado.
- `pnpm build`: aprovado; índice emitido em `assets/index-C-VQ9KSl.json`, conferido contra o SHA-256 do manifesto. Fontes/licenças/proveniência copiadas; sem pesos ONNX no pacote.
- `node scripts/evaluate-knowledge.mjs --check`: aprovado, avaliação reproduzida sem regravar artefatos. Hit@3 100%, Precision@3 0,5833. Oito alternativas 75%/0,50 com dois misses SEC-010.
- Baseline anterior: integridade e reprodução verificadas; qualidade continua reprovada (0,333; retorno previsto 2). Originais do spike verificados e preservados.
- `git diff --check`: aprovado. Script de download teve sintaxe Python verificada; sua nova versão persistida não foi executada novamente nem iniciou outro download.
- Manifesto final: `sidePanel`, `activeTab`, `scripting`, `webNavigation`; sem host_permissions e sem ampliação de permissões. Dependências e versões inalteradas.

## Histórico — teste Chrome pertinente aprovado

Executado somente `pnpm exec playwright test tests/browser/extension.test.ts`: **1 teste aprovado**. A extensão compilada apresentou quatro findings e 12 trechos. Foram comparados integralmente texto, ordem, IDs, scores exibidos, URLs e revisões com os resultados reais salvos em `v1/evaluation.json`. Uma chamada a fetch nativo retornou o JSON local com status 200 e SHA-256 igual ao manifesto.

A falha anterior era a asserção de 1 requisição JSON pelo evento Playwright, que observou 0; Resource Timing também retornou []. O observador atual chama fetch nativo, clona a resposta para verificação e devolve o original sem substituir dados. A omissão interna do evento/timing não foi determinada, sem novo spike. O trecho exato da asserção está em `REVIEW.md`. A limitação anterior de execução por revisão automática deixou de bloquear esta repetição; não se executou novamente o teste de coletores, a suíte unitária ou outro experimento.

Os resultados quantitativos foram aprovados pelo responsável. Revisão humana da fundamentação permanece pendente. As justificativas para os 12 hits e divergências de rótulos herdados, com impactos hipotéticos, estão em [REVIEW.md](REVIEW.md), sem editar gold, avaliação, embeddings ou critérios. V11 continua aberta e V12 não foi iniciada. A ação CDP e o documento do painel não comprovam gesto humano/widget nativo nem os cenários de segurança da V12.

Proveniência e licenças novamente conferidas: quatro arquivos fonte correspondem aos hashes do manifesto; índice emitido corresponde ao SHA-256 congelado; atribuição, licença OWASP CC-BY-SA-4.0, licença Apache-2.0 e proveniência do modelo no pacote são byte a byte iguais aos arquivos fonte. Pesos ONNX e Transformers.js não são distribuídos. Código do projeto MIT. A revisão antiga do modelo não declara licença no card; a evidência Apache-2.0 é uma revisão posterior com os mesmos blobs, conforme `model/provenance.json`. Isso não encerra a auditoria global do pacote prevista para V14.

## Histórico — proposta SEC-006 e planejamento bilíngue

Parecer humano recebido: SEC-005/009/010 e teste Chrome aprovados; SEC-006 insuficiente. Proposta de contexto adjacente e critérios individuais para eventual avaliação futura registrados em `REVIEW.md`, sem implementação, novos rankings, embeddings ou mudança dos rótulos históricos. V11 continua aberta.

Internacionalização incorporada somente ao planejamento de V13: en-US padrão, pt-BR alternativo, dicionários tipados, traduções locais e original/fallback rastreáveis, troca sem reanálise e offline. V14 inclui aceite bilíngue e reconciliação da diretriz de idioma; V12 preservada como gate obrigatório. Documentos SDD atualizados sem implementar V12/V13/V14, alterar Constitution, dependências, permissões ou runtime. Verificação documental: 14 tarefas, 10 concluídas; V11–V14 pendentes. Hashes congelados de índice/rótulos e índice original do spike conferidos; `git diff --check` aprovado. Nenhum teste de código foi repetido nesta revisão exclusivamente documental.

## Histórico — execução da expansão SEC-006 e Constitution 3.1.0

Proposta autorizada e implementada por resolução dos pais reais dos hits, em corpus original já preservado. Não há score nos pais, mudança de ranking, vetor novo ou promoção manual de resultados. Três hits SEC-006 fornecem dois pais, deduplicados, com IDs dos filhos associados; textos integrais em `REVIEW.md`. Carregamento e expansão são exclusivos de SEC-006. Falha mantém hits e remediação determinística.

TDD: 17 falhas comportamentais antes da implementação. Suíte final `pnpm test`: **193 testes em 22 arquivos aprovados**. `pnpm typecheck` e `pnpm build`: aprovados. `pnpm exec playwright test tests/browser/extension.test.ts`: **1 aprovado**, com quatro findings, 12 hits completos preservados e dois pais integrais/deduplicados. Conferiu as duas leituras locais (índice e corpus), status 200 e hashes esperados. Não foi repetido o teste de coletores nem iniciado V12. A ação é instrumentada por CDP e o documento do painel é aberto fora do widget nativo; não constitui gate de segurança.

Build: índice original 1.726.771 bytes inalterado e corpus pai original 119.263 bytes, emitidos como assets locais; não há modelo ou dependência nova. Hashes congelados de corpus/índice/rótulos e os quatro artefatos originais do SPIKE-005 foram conferidos sem regenerar. Nenhum aumento de métricas foi reivindicado. Permissões preservadas: sidePanel, activeTab, scripting, webNavigation, sem hosts.

Constitution **3.1.0 MINOR**: en-US padrão/pt-BR alternativo, preservando inglês para código/identificadores/testes/commits, português para SDD e README bilíngue. Ratificação 2026-11-26 preservada; emenda 2026-12-06. Princípios fundamentais e escopo foram comparados com a versão anterior: idênticos. Na etapa de emenda havia registro permanente e comentário temporário Sync Impact Report para revisão. No encerramento, após aprovação, o comentário temporário foi removido e o registro permanente preservado; nenhum commit foi executado. Internacionalização permanece na V13 e sua validação na V14, ambas não iniciadas. V12 continua obrigatória e não iniciada. Backlog: 14 tarefas, 10 concluídas; V11 aberta para a revisão humana final dos contextos.

### Arquivos alterados nesta execução

```text
.specify/memory/constitution.md
src/knowledge/context.ts (novo)
src/knowledge/load.ts
src/knowledge/retrieve.ts
src/sidepanel/related-knowledge.tsx
entrypoints/sidepanel/style.css
tests/knowledge/context.test.ts (novo)
tests/knowledge/load.test.ts
tests/sidepanel/related-knowledge.test.tsx
tests/browser/extension.test.ts
specs/001-web-security-poc/spec.md
specs/001-web-security-poc/plan.md
specs/001-web-security-poc/tasks.md
specs/001-web-security-poc/data-model.md
specs/001-web-security-poc/contracts/interfaces.md
specs/001-web-security-poc/quickstart.md
specs/001-web-security-poc/research.md
knowledge/README.md
knowledge/REVIEW.md
knowledge/VALIDATION.md
demo/README.md
```

## Encerramento final — GO humano, revisão para versionamento e próxima sessão

**V11 concluída; 11/14 (78,6%).** O responsável aprovou a expansão SEC-006 como contexto adicional explicitamente identificado, sem score próprio e sem alegar afirmação literal OWASP específica sobre JWT em sessionStorage. O parecer final está em `REVIEW.md`; gold, rankings, scores, métricas, divergências e limitações históricas são preservados. `humanReview: PENDING` nos JSONs congelados é o estado histórico da geração; não substitui o GO documentado. A Constituição 3.1.0 foi aprovada; só o comentário temporário de impacto foi removido, mantendo sua emenda permanente.

### Verificações finais executadas

- `pnpm test`: **193 testes aprovados em 22 arquivos**.
- `pnpm typecheck`: aprovado.
- `pnpm build`: aprovado, incluindo os mesmos assets locais do índice e corpus pai.
- `git diff --check`: aprovado.
- Conferência documental: Constituição 3.1.0, escopo de quatro regras/fontes, exatamente 14 tarefas, 11 concluídas, V12/V13/V14 pendentes. V12 continua gate obrigatório de publicação; internacionalização na V13 e aceite bilíngue final na V14.
- Conferência de integridade: artefatos originais do SPIKE-005 e baseline, corpus/índice/rótulos v1 e fontes conferidos por SHA-256; JSONs emitidos no build byte a byte iguais aos aprovados. Sem reavaliação, regeneração, download ou implementação nova.
- Licenças/atribuições: LICENSE e THIRD_PARTY_NOTICES, OWASP CC-BY-SA-4.0, Apache-2.0 e proveniência/atribuição do modelo no pacote comparados com os arquivos fonte. Sem pesos no pacote; auditoria global final das dependências continua prevista na V14.
- Manifesto: sidePanel, activeTab, scripting e webNavigation, sem host_permissions, preservados.
- Não foi repetido teste de navegador neste encerramento exclusivamente documental: seu resultado pertinente aprovado e os limites de CDP/documento do painel permanecem registrados, sem declarar V12 concluída.

### Revisão dos arquivos elegíveis para versionamento

Escopo: **233 arquivos elegíveis ao Git**, incluindo 80 arquivos novos/modificados existentes e a remoção previamente pendente. Foram revisados nomes/extensões e conteúdo textual, sem incluir ignorados, diretório Git ou arquivos de `/tmp`.

Não foram identificadas credenciais reais, segredos ou tokens reais. A busca sinalizou sete ocorrências, revisadas como sintéticas: JWTs fixos da demo e testes de sanitização/sessionStorage/scanner/storage, e URLs com credenciais artificiais em testes de recursos/contratos (controlled.test e example.com). São canários/fixtures necessários à validação; seus valores não foram copiados para este relatório. Não foram encontrados arquivos de pesos, caches, temporários, certificados ou chaves privadas elegíveis, incluindo chaves de teste. O roteiro de OpenSSL apenas gera certificado e chave em `/tmp/websentinel-demo`; nenhum desses arquivos integra o versionamento.

As pastas de saída/cache e dependências estão ignoradas. O build está fora do versionamento. `knowledge/model/` contém somente README/model card, licença e proveniência. Índices JSON com vetores pré-computados são artefatos funcionais/reprodutíveis, não pesos do MiniLM.

Necessidade do conhecimento mantido: `v1/` contém runtime e reprodução/avaliação; o corpus pai original é usado pela expansão; a baseline negativa e seus vetores/parâmetros sustentam histórico, testes e reprodução; fontes, licenças e proveniência sustentam referências/atribuição; os quatro documentos existentes têm papéis distintos. Inventário explicado em `knowledge/README.md`. Nenhum artefato histórico foi removido.

### Suficiência da transição

Os documentos existentes são suficientes: `tasks.md` traz progresso, autorização e roteiro de leitura; Constitution/spec definem escopo e aceitação; plan/data-model/interfaces descrevem implementação/fronteiras; research e REVIEW preservam decisões, ressalvas e GO; README de knowledge explica geração/proveniência e necessidade dos artefatos; quickstart e demo/README trazem build, instalação e cenários de validação. Não foi criado documento de transição redundante. A working tree inclui incrementos anteriores ainda não versionados; não presumir novos commits/tags.

Pendências: V12 precisa demonstrar identidade/isolamento/canários e perdas de contexto/autorização no Chrome; V13 implementa demo/README bilíngue e i18n local com traduções/original/fallback sem alterar análise ou ranking; V14 valida pacote final, ambos os idiomas, licenças/proveniência, CSP, permissões, reprodução e gates anteriores. As três permanecem não iniciadas. Aguardar revisão final para versionamento e autorização de nova sessão; não iniciar outra implementação.

## Git status integral e lista exata de arquivos

22 modificados, 1 removido e 58 novos, incluindo alterações anteriores; sem staging.

```text
 M .specify/memory/constitution.md
 M THIRD_PARTY_NOTICES.md
 M demo/clean.html
 M demo/index.html
 M entrypoints/background.ts
 M entrypoints/sidepanel/main.tsx
 M entrypoints/sidepanel/style.css
 M scripts/copy-notices.mjs
 M specs/001-web-security-poc/contracts/interfaces.md
 M specs/001-web-security-poc/data-model.md
 M specs/001-web-security-poc/plan.md
 M specs/001-web-security-poc/quickstart.md
 M specs/001-web-security-poc/research.md
 M specs/001-web-security-poc/spec.md
 M specs/001-web-security-poc/tasks.md
 D src/collectors/partial-result.ts
 M src/collectors/sanitize.ts
 M src/collectors/storage.ts
 M src/sidepanel/view-state.ts
 M tests/browser/extension.test.ts
 M tests/identity/background.test.ts
 M tests/security/storage.test.ts
 M tests/sidepanel/view-state.test.ts
?? demo/README.md
?? demo/controlled.js
?? demo/integrity.html
?? demo/pixel.svg
?? knowledge/ATTRIBUTION.md
?? knowledge/README.md
?? knowledge/REVIEW.md
?? knowledge/VALIDATION.md
?? knowledge/corpus.json
?? knowledge/evaluation.json
?? knowledge/index.json
?? knowledge/manifest.json
?? knowledge/model/LICENSE.txt
?? knowledge/model/README.md
?? knowledge/model/provenance.json
?? knowledge/relevance.json
?? knowledge/sources/Content_Security_Policy_Cheat_Sheet.md
?? knowledge/sources/Cross_Site_Scripting_Prevention_Cheat_Sheet.md
?? knowledge/sources/HTML5_Security_Cheat_Sheet.md
?? knowledge/sources/LICENSE.md
?? knowledge/sources/Third_Party_Javascript_Management_Cheat_Sheet.md
?? knowledge/v1/alternatives.json
?? knowledge/v1/corpus.json
?? knowledge/v1/evaluation.json
?? knowledge/v1/index.json
?? knowledge/v1/manifest.json
?? knowledge/v1/relevance.json
?? scripts/chunk-knowledge.mjs
?? scripts/download-embedding-model.py
?? scripts/embed-knowledge.mjs
?? scripts/evaluate-knowledge.mjs
?? scripts/prepare-knowledge.mjs
?? scripts/serve-demo.py
?? src/collectors/resources.ts
?? src/knowledge/context.ts
?? src/knowledge/load.ts
?? src/knowledge/retrieve.ts
?? src/security/recommendations.ts
?? src/security/resources.ts
?? src/security/scanner.ts
?? src/sidepanel/protocol.ts
?? src/sidepanel/related-knowledge.tsx
?? src/sidepanel/results.tsx
?? tests/browser/scanner.test.ts
?? tests/collectors/injection.test.ts
?? tests/collectors/resources.test.ts
?? tests/collectors/session-storage.test.ts
?? tests/fixtures/scan.ts
?? tests/integration/scanner.test.tsx
?? tests/knowledge/context.test.ts
?? tests/knowledge/derivation.test.ts
?? tests/knowledge/load.test.ts
?? tests/knowledge/retrieve.test.ts
?? tests/security/resources.test.ts
?? tests/security/scanner.test.ts
?? tests/sidepanel/protocol.test.ts
?? tests/sidepanel/related-knowledge.test.tsx
?? tests/sidepanel/results.test.tsx
```

## Git status completo

```text
On branch main
Your branch is up to date with 'origin/main'.

Changes not staged for commit:
  (use "git add/rm <file>..." to update what will be committed)
  (use "git restore <file>..." to discard changes in working directory)
	modified:   .specify/memory/constitution.md
	modified:   THIRD_PARTY_NOTICES.md
	modified:   demo/clean.html
	modified:   demo/index.html
	modified:   entrypoints/background.ts
	modified:   entrypoints/sidepanel/main.tsx
	modified:   entrypoints/sidepanel/style.css
	modified:   scripts/copy-notices.mjs
	modified:   specs/001-web-security-poc/contracts/interfaces.md
	modified:   specs/001-web-security-poc/data-model.md
	modified:   specs/001-web-security-poc/plan.md
	modified:   specs/001-web-security-poc/quickstart.md
	modified:   specs/001-web-security-poc/research.md
	modified:   specs/001-web-security-poc/spec.md
	modified:   specs/001-web-security-poc/tasks.md
	deleted:    src/collectors/partial-result.ts
	modified:   src/collectors/sanitize.ts
	modified:   src/collectors/storage.ts
	modified:   src/sidepanel/view-state.ts
	modified:   tests/browser/extension.test.ts
	modified:   tests/identity/background.test.ts
	modified:   tests/security/storage.test.ts
	modified:   tests/sidepanel/view-state.test.ts

Untracked files:
  (use "git add <file>..." to include in what will be committed)
	demo/README.md
	demo/controlled.js
	demo/integrity.html
	demo/pixel.svg
	knowledge/ATTRIBUTION.md
	knowledge/README.md
	knowledge/REVIEW.md
	knowledge/VALIDATION.md
	knowledge/corpus.json
	knowledge/evaluation.json
	knowledge/index.json
	knowledge/manifest.json
	knowledge/model/LICENSE.txt
	knowledge/model/README.md
	knowledge/model/provenance.json
	knowledge/relevance.json
	knowledge/sources/Content_Security_Policy_Cheat_Sheet.md
	knowledge/sources/Cross_Site_Scripting_Prevention_Cheat_Sheet.md
	knowledge/sources/HTML5_Security_Cheat_Sheet.md
	knowledge/sources/LICENSE.md
	knowledge/sources/Third_Party_Javascript_Management_Cheat_Sheet.md
	knowledge/v1/alternatives.json
	knowledge/v1/corpus.json
	knowledge/v1/evaluation.json
	knowledge/v1/index.json
	knowledge/v1/manifest.json
	knowledge/v1/relevance.json
	scripts/chunk-knowledge.mjs
	scripts/download-embedding-model.py
	scripts/embed-knowledge.mjs
	scripts/evaluate-knowledge.mjs
	scripts/prepare-knowledge.mjs
	scripts/serve-demo.py
	src/collectors/resources.ts
	src/knowledge/context.ts
	src/knowledge/load.ts
	src/knowledge/retrieve.ts
	src/security/recommendations.ts
	src/security/resources.ts
	src/security/scanner.ts
	src/sidepanel/protocol.ts
	src/sidepanel/related-knowledge.tsx
	src/sidepanel/results.tsx
	tests/browser/scanner.test.ts
	tests/collectors/injection.test.ts
	tests/collectors/resources.test.ts
	tests/collectors/session-storage.test.ts
	tests/fixtures/scan.ts
	tests/integration/scanner.test.tsx
	tests/knowledge/context.test.ts
	tests/knowledge/derivation.test.ts
	tests/knowledge/load.test.ts
	tests/knowledge/retrieve.test.ts
	tests/security/resources.test.ts
	tests/security/scanner.test.ts
	tests/sidepanel/protocol.test.ts
	tests/sidepanel/related-knowledge.test.tsx
	tests/sidepanel/results.test.tsx

no changes added to commit (use "git add" and/or "git commit -a")
```

## Diff de arquivos rastreados

```text
 .specify/memory/constitution.md                    | 22 ++++--
 THIRD_PARTY_NOTICES.md                             |  6 ++
 demo/clean.html                                    |  9 ++-
 demo/index.html                                    | 13 +++-
 entrypoints/background.ts                          | 63 +++++++++++------
 entrypoints/sidepanel/main.tsx                     | 21 +++---
 entrypoints/sidepanel/style.css                    |  4 ++
 scripts/copy-notices.mjs                           | 10 ++-
 specs/001-web-security-poc/contracts/interfaces.md | 14 +++-
 specs/001-web-security-poc/data-model.md           | 20 ++++++
 specs/001-web-security-poc/plan.md                 | 34 ++++++++-
 specs/001-web-security-poc/quickstart.md           | 16 +++++
 specs/001-web-security-poc/research.md             | 24 +++++++
 specs/001-web-security-poc/spec.md                 | 17 ++++-
 specs/001-web-security-poc/tasks.md                | 71 ++++++++++++++++---
 src/collectors/partial-result.ts                   | 14 ----
 src/collectors/sanitize.ts                         | 13 ++--
 src/collectors/storage.ts                          |  9 ++-
 src/sidepanel/view-state.ts                        |  8 +--
 tests/browser/extension.test.ts                    | 81 ++++++++++++++++++++--
 tests/identity/background.test.ts                  | 37 +++++++---
 tests/security/storage.test.ts                     | 10 +--
 tests/sidepanel/view-state.test.ts                 |  3 +-
 23 files changed, 413 insertions(+), 106 deletions(-)
```

O diff não contabiliza o conteúdo dos arquivos novos ainda não rastreados; todos estão listados no status.


## V14 — release 1.0.0 aprovada com limitações documentadas — 2026-12-07

A revisão SDD confrontou Constitution 3.1.0, requisitos RF-001–011, plano, contratos, backlog, implementação, README, demo e registros de validação. Nenhum critério foi alterado. V12, V13 e V14 estão aprovadas pelo responsável e o progresso é 14/14 (100%). O pacote foi aceito para o escopo da PoC, sem publicação ou versionamento Git.

| Critério | Método/evidência | Resultado |
|---|---|---|
| Quatro regras, positivos, negativos, borda, fonte indisponível e exatamente quatro avaliações | Vitest e Chrome com fixtures sintéticas; scanner compilado e contratos | PASS |
| Orientação determinística, recuperação e contexto SEC-006 | Chrome compilado: quatro findings, 12 hits e dois pais, preservados contra avaliação congelada | PASS |
| Índice ausente/inválido e contexto indisponível | Testes unitários de 404/corrupção; Chrome com resposta do índice corrompida preservou quatro avaliações e recomendações | PASS |
| en-US padrão, pt-BR, teclado, lang, original/fallback, referências e scores | Testes de dicionários e traduções; Chrome offline após carregar a fixture; mensagens idênticas e duas leituras locais durante troca | PASS |
| Identidade, isolamento, descarte tardio e portas de frames/documentos reais | Regressão V12 no Chrome instrumentado; metadados nativos preservados | PASS |
| Sanitização, ausência de persistência e consultas sem dados da página | Canários nas superfícies observadas e revisão de entrypoints/src; apenas dois fetches locais na recuperação | PASS |
| Revogação independente durante coleta pendente no fluxo nativo | Não demonstrada; aceite residual V12 preservado | INCONCLUSIVE |
| Encerramento do worker durante coleta pendente no Chrome | Não demonstrado; reinício após conclusão verificado | INCONCLUSIVE |
| Privacidade além das superfícies observadas e duplicação espontânea | Não demonstradas; duplicação foi injeção de falha sobre retorno nativo | INCONCLUSIVE |
| MV3, permissões mínimas, código local, sem avaliação dinâmica | Teste do pacote e inspeção textual de JS/HTML; CSP restritiva padrão do Chrome, sem unsafe-eval | PASS |
| Conteúdo do pacote, ausência de artefatos de desenvolvimento e padrões de segredo | Inventário dos 13 arquivos; sem certificados/chaves, pesos, caches, testes, spikes ou demo | PASS |
| Licenças e atribuições no pacote | Inventário do bundler, textos locais e comparação byte a byte das cópias | PASS |
| Integridade do conhecimento e traduções | Fontes, corpus, índice, rótulos, hashes de texto, metadados das 11 traduções e model card local | PASS |
| Reprodutibilidade neste ambiente | Dois builds sequenciais com mesma lista de arquivos e mesmos bytes | PASS |
| Reprodutibilidade em ambiente limpo ou outro sistema | Não executada nesta etapa; não inferida do resultado local | INCONCLUSIVE |
| Aceite humano final da release | Aprovação explícita do responsável em 2026-12-07 | PASS |

### Correções e regressão

O teste de pacote falhou inicialmente ao detectar Function no código gerado, primeiro como sondagem e depois como alias do compilador Zod. wxt.config.ts transforma apenas Zod 4.6.7: allowsEval torna-se false e Doc.compile rejeita compilação dinâmica. A dependência instalada não é modificada; o interpretador continua validando os mesmos contratos. A transformação falha explicitamente se suas estruturas esperadas mudarem. Os avisos registram a adaptação MIT. O teste final não encontra os identificadores eval/Function no JavaScript e o teste do painel não registra violação de CSP durante o fluxo exercitado.

Resultados finais: `pnpm test` — 198 testes em 23 arquivos; `pnpm typecheck` — aprovado; `pnpm build` — aprovado; `pnpm test:browser` — seis testes aprovados (cinco fluxos Chrome instrumentados e uma inspeção estática do pacote); `git diff --check` — aprovado. Instalação descompactada e execução da extensão compilada no Chrome foram verificadas por CDP em perfis temporários; o fluxo nativo de gesto e Side Panel tem o aceite humano V12/V13, sem converter CDP em gesto humano.

### Inventário e licenciamento

A análise WXT/Vite/Rolldown identificou módulos com tamanho renderizado não zero de react@19.3.1, react-dom@19.3.1, scheduler@0.28.0, zod@4.6.7, wxt@0.21.5 e @wxt-dev/browser@0.3.8, todos com declaração MIT. Tailwind CSS 4.3.5 aparece no CSS gerado. Os textos aplicáveis estão em THIRD_PARTY_NOTICES.md. Os módulos Lightning CSS da cadeia de build e seus binários não aparecem no pacote inspecionado. O grafo instalado no repositório não é tratado como conteúdo distribuído.

WXT instalado declara MIT e não contém LICENSE; o texto do pacote irmão @wxt-dev/browser coincide com a licença raiz oficial consultada (https://github.com/wxt-dev/wxt/blob/main/LICENSE). A licença na tag v0.21.5 não estava acessível e não foi atribuída a essa tag sem verificação. Isso limita a evidência histórica upstream; não há declaração de incompatibilidade conhecida. Não se afirma conformidade jurídica absoluta ou aprovação pela Chrome Web Store.

OWASP e as traduções próprias permanecem CC-BY-SA-4.0, com autoria, revisão, links, modificações e licença integral. O model card local corresponde ao hash da evidência Apache-2.0 registrada; os pesos não foram baixados nem revalidados nesta etapa e não são distribuídos. A ressalva sobre a revisão antiga sem declaração explícita de licença é preservada na proveniência.

### Integridade e reprodução

Índice: SHA-256 `2214a995c819fa95e9d88f5f155c1687711414698b662903223dfabdd5ecee18`; corpus pai: `f9262ce8321466ac9a990db164f34782cec7d98cb6eb8dc9d569d80b27a167ba`. Foram conferidos os artefatos dos manifestos, quatro fontes, 193 textos do índice, 102 pais, 11 metadados de traduções e os vetores canônicos preservados. Os JSONs congelados mantêm seus campos humanReview históricos; o GO humano está nos documentos de revisão. Hashes demonstram consistência com a âncora local, não autenticidade de um pacote integralmente adulterado.

Reprodução: Linux x86_64, Node 24.14.0, pnpm 11.1.2, dependências já instaladas e mesmo lockfile/working tree. Dois `pnpm build` sequenciais produziram os mesmos 13 arquivos byte a byte. Não foi feita instalação limpa, troca de sistema ou regeneração do conhecimento. O ZIP usa ordem de arquivos e metadados fixos e foi reaberto para comparar cada conteúdo com o diretório auditado.

### Pacote preparado

Diretório: `.output/chrome-mv3`. ZIP: `.output/websentinel-kit-1.0.0-chrome.zip`. Checksum: `.output/websentinel-kit-1.0.0-chrome.zip.sha256`.

| Arquivo distribuído | Bytes |
|---|---:|
| `LICENSE` | 1073 |
| `THIRD_PARTY_NOTICES.md` | 7767 |
| `assets/corpus-gNMoqHXE.json` | 119263 |
| `assets/index-C-VQ9KSl.json` | 1726771 |
| `assets/sidepanel-Bomuetoz.css` | 11550 |
| `background.js` | 107219 |
| `chunks/sidepanel-BaBzaBdU.js` | 408471 |
| `knowledge/ATTRIBUTION.md` | 2527 |
| `knowledge/MODEL-LICENSE.txt` | 11358 |
| `knowledge/MODEL-PROVENANCE.json` | 1586 |
| `knowledge/OWASP-LICENSE.md` | 18637 |
| `manifest.json` | 344 |
| `sidepanel.html` | 366 |

Total descompactado: **2416932 bytes**; ZIP: **984900 bytes**. SHA-256 do ZIP: `960648c2739e211b9656135b5efd50e4a040c9284ee90fc89566d6f0778e7d7a`.

O repositório contém fontes, fixtures, testes, spikes e registros históricos necessários à engenharia; esses diretórios não integram os 13 arquivos distribuíveis. A internacionalização e suas traduções estão incorporadas ao JavaScript do painel. A inspeção de segredos usa padrões de chaves privadas/certificados e tokens comuns, complementada pela revisão dos arquivos; não é garantia absoluta sobre qualquer segredo possível.

Parecer técnico: **GO com limitações documentadas**, aceito pelo responsável em 2026-12-07 para encerrar V14 e V1. Os riscos residuais da V12 continuam aceitos e inconclusivos nos termos registrados. Notas bilíngues em RELEASE_NOTES.md; versão declarada e manifesto compilado 1.0.0. Nenhuma tag, release remota, commit ou publicação foi criada.


Aceite final registrado em 2026-12-07. A aprovação humana altera somente o estado de aceite da release; os demais resultados INCONCLUSIVE da matriz permanecem inconclusivos. Código e ZIP aprovados preservados nesta atualização documental.
