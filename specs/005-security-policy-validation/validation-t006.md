# Validação funcional — Security Policy Validation

**Data:** 2026-12-18. **Autorização:** responsável aprovou IDs, critérios e classificações e autorizou T001–T004 e somente a parte funcional/segurança/privacidade de T006. **T001–T004 concluídas; T005 não executada; T006 permanece aberta.** Pacote continua em **1.2.0**, sem release/ZIP, staging, commit, push ou tag.

## Comportamento implementado

- **SEC-011 — CSP Ineffective Frame Ancestors:** nome completo de diretiva em meta CSP, case folding/whitespace ASCII, separadores, múltiplas metas e duplicadas. Vírgula não cria política nova de header dentro de meta. Segmento não ASCII é ignorado conforme o parser, sem ocultar outra diretiva ASCII independente. Inclusive declaração atual fora de head é observável, sem alegar aplicação. MEDIUM, evidência HIGH, risco LOW; recomendação de entrega por Content-Security-Policy HTTP, sem inferir headers ou ausência de defesa contra clickjacking.
- **SEC-012 — Invalid Subresource Integrity:** somente script HTTP(S) de origem diferente com integrity preenchido segundo a classificação histórica SEC-010. Reutiliza resolução e uma leitura do atributo. Decoding tolerante de Base64/Base64URL, padding admitido, bytes 32/48/64, opções ignoráveis, aliases Chrome e múltiplos tokens. Um candidato utilizável impede invalidar aquele atributo por outros tokens. Um válido não esconde outro script inválido. LOW, evidência HIGH, risco LOW; não baixa nem calcula hashes de scripts, verifica correspondência, CORS, execução ou bloqueio.
- Assinatura ed25519 e casos ambíguos fora do perfil permanecem UNKNOWN/NOT_EVALUATED sem válido SHA; limites aprovados reduzem cobertura. Ausência/vazio pertence somente a SEC-010 no mesmo script.
- Quatro estados preservados: positivo comprovado pode falhar sob cobertura parcial; falta de evidência não significa ausência; PASSED exige cobertura suficiente e se limita ao erro declarativo/estrutura. Resumos não representados pelo orçamento de evidências produzem NOT_EVALUATED, sem remover evidências anteriores.
- Dez avaliações no painel; recomendações determinísticas, resumos, limites e consentimento EN-US/PT-BR. As duas regras novas exibem recuperação indisponível; as oito rotas anteriores continuam disponíveis. Nenhuma alteração funcional em src/knowledge ou em traduções OWASP.

## Testes e verificações

| Verificação | Resultado final |
|---|---|
| Vitest — pnpm test | **452/452**, 37 arquivos, zero falhas/skips, exit 0, 2,99 s |
| Playwright — pnpm exec playwright test --trace on | **9/9**, zero falhas/skips, exit 0, 21,9 s; oito cenários Chrome e uma inspeção do build |
| Typecheck — pnpm typecheck | Aprovado, exit 0 |
| Build — pnpm build | Aprovado, exit 0; Chrome MV3, versão **1.2.0**, sem ZIP |
| git diff --check e whitespace de arquivos novos | Aprovados |
| Manifesto/dependências | Quatro permissões exatas; nenhum host/optional host novo; package.json, pnpm-lock.yaml e wxt.config.ts idênticos |
| Congelamento histórico | **39 arquivos** de knowledge, pacote, lockfile, configuração e research NO-GO idênticos por SHA-256; nenhum corpus, query, embedding ou ranking modificado |

**Incremento:** 70 testes Vitest novos sobre os 382 anteriores; um cenário Chrome novo sobre os oito Playwright anteriores. Total final **461 testes únicos aprovados**. Reexecuções não contam como testes adicionais. O teste histórico de artefatos v1.2 mudou somente a cardinalidade esperada do resultado de análise (8 → 10); critérios de rankings/hashes/fontes/vetores foram mantidos.

TDD observado: T001, cinco falhas antes dos schemas/allowlists e cinco aprovações depois; SEC-011, 24 falhas/uma aprovação inicial, depois 25/25; SEC-012, 34 falhas antes e 34/34 depois; integração, três falhas/uma aprovação antes e 4/4 depois. Dois testes adicionais do worker verificam positivos parciais e resumos positivos omitidos por orçamento. As primeiras execuções globais revelaram fixtures/expectativas ainda com oito avaliações ou retornos sem os campos novos; elas foram atualizadas sem remover testes ou relaxar expectativas históricas de detecção.

## Segurança, privacidade e regressão

Coletores retornam somente resumos fechados, sanitizados na origem, antes de executeScript/mensagens; schemas strict, validação adicional/allowlist no worker e vínculos scanId/documentId preservados. Nenhum campo novo permite política, nonce, digest SRI, algoritmo textual desconhecido, URL completa, índice DOM ou exceção bruta.

Canários sintéticos de política/frame ancestor, digest/opções integrity, URL de script, nonce/hash e credenciais ficaram ausentes dos retornos reais, mensagens/estado, logs emitidos pela extensão, UI, armazenamento e entradas de recuperação verificados. Worker não fez fetch; painel buscou somente assets empacotados, inclusive offline. As APIs de armazenamento da extensão estavam indisponíveis no cenário, sem adicionar storage. Isso não é auditoria de toda memória, swap, logs do navegador ou todos os canais possíveis.

Consentimento anterior à leitura foi verificado por ausência de retornos de coletores antes da autorização. Recusa, uso único, alvo original, outra aba/subframe, remetente indevido, reload/navegação/redirect, retorno tardio, perda de conexão/contexto/worker e orçamento foram exercitados pelos testes aplicáveis. Metadados nativos e resultados executeScript foram usados; algumas condições de corrida usam retenção instrumentada de entrega no worker. Não se afirma snapshot atômico, ausência de ABA ou suspensão natural universalmente demonstrada.

A comparação semântica das oito avaliações/findings existentes foi preservada quando apenas os fatos novos variam. A fixture eight-rules.html continua com oito FAILED/findings e 24 trechos históricos. ten-rules.html produziu dez FAILED/findings e os mesmos 24 trechos: nenhum retrieval novo. policy-validation-clean.html confirmou PASSED das duas regras novas, com candidatos SRI válidos e companheiro inválido, sem alegar segurança geral ou limpar automaticamente storage de outras páginas.

## Chrome e limites de compatibilidade

**Google Chrome instalado 159.0.8154.58**, Node 24.14.0 e pnpm 11.1.2, sem downloads. Harness existente, perfis temporários e fixtures locais/interceptadas; opções de lançamento de laboratório não são recomendação para produção.

O cenário novo executou as funções serializadas no Chrome real para três algoritmos, Base64URL, padding omitido, bits residuais não canônicos, opções/aliases, combinações, erros, limites, metadado fora do perfil e parsing CSP. Apenas a navegação principal foi solicitada nesse cenário; scripts declarados eram inertes e não foram buscados. Isso valida coleta/serialização/classificação no navegador, **não é ensaio do enforcement nativo de SRI**, correspondência de digest ou execução/bloqueio. O perfil tolerante está fundamentado nas referências da pesquisa; nenhuma regra foi tornada mais restritiva para fazer o teste passar.

O pipeline completo carregou a extensão, usou ação Chrome instrumentada, consentimento na UI, resultados nativos e alternância de idioma. Não houve nova confirmação humana de clique físico no ícone/Side Panel nativo. Esse aceite manual permanece pendente quando aplicável, junto do aceite integral de T006.

## Falhas, recorrência de timeout e investigação

1. Primeira execução no sandbox: oito cenários Chrome não iniciaram por bloqueio de socket do crashpad (Operation not permitted); inspeção do pacote passou. Execução ampliada solicitada para o navegador instalado/fixtures locais, sem mudar código ou timeout para contornar a falha.
2. Primeira execução ampliada: **8/9**; canários falhou em **1,1 s** por asserção SEC-013: a segunda meta fora de head introduzida pela fixture tornava um contexto inline UNKNOWN. A diretiva nova foi colocada na meta existente para manter o controle histórico; a asserção foi preservada. Contagens do novo total de findings/fallback também foram atualizadas. Reexecução isolada: **1/1**, cenário **4,0 s**.
3. Suíte ampliada seguinte: **8/9**, cenário de canários atingiu o timeout original de **20000 ms**, sem asserção específica. É recorrência do problema documentado na v1.2.0; não foi ocultado nem tratado como correção comprovada.
4. Investigação no mesmo harness: isolado com trace on passou **1/1**, cenário **4,8 s**; trace sem erro, maior operação registrada ~317 ms. Suíte completa com trace on passou **9/9 em 21,9 s**, cenário de canários **4,7 s**; trace do cenário sem erro, maior operação ~247 ms.

**Causa do timeout permanece indeterminada.** Nenhum timeout, asserção, estratégia de retry ou coletor foi relaxado para produzir GREEN. Sucesso posterior não comprova eliminação da intermitência. Não há falha funcional reproduzível remanescente nos cenários; o risco de timeout permanece registrado.

Logs em /tmp/wsk-130-*.log; traces de sucesso copiados para /tmp/wsk-130-canaries-success-trace.zip e /tmp/wsk-130-canaries-full-success-trace.zip; traces gerais em test-results/ (ignorados, não propostos para versionamento).

## Pendências e escopo preservado

T005 aguarda autorização: sem novos vetores, queries, índices ou revisão humana semântica. T006 fica aberta até essa etapa e seu aceite completo; confirmação manual aplicável e intermitência permanecem explícitas. Nenhuma investigação HTTP, webRequest ou debugger foi reaberta; o harness Chrome existente foi reutilizado. Nenhuma nova arquitetura, dependência, permissão/host, backend, banco ou LLM. Nenhuma versão, pacote de release ou operação Git de escrita.

## Arquivos desta implementação

Criados nesta execução: quatro testes novos, duas fixtures DOM e este relatório. O diretório de SDD e o NO-GO já existiam ao iniciar a implementação; o NO-GO e o checklist de qualidade não foram alterados.

### Criados

- `demo/ten-rules.html`
- `demo/policy-validation-clean.html`
- `tests/contracts/policy-validation.test.ts`
- `tests/security/csp-frame-ancestors.test.ts`
- `tests/security/invalid-sri.test.ts`
- `tests/security/policy-validation-scan.test.tsx`
- `specs/005-security-policy-validation/validation-t006.md`

### Modificados

- `PRIVACY.md`
- `README.md`
- `demo/README.md`
- `entrypoints/background.ts`
- `specs/005-security-policy-validation/contracts/interfaces.md`
- `specs/005-security-policy-validation/data-model.md`
- `specs/005-security-policy-validation/plan.md`
- `specs/005-security-policy-validation/quickstart.md`
- `specs/005-security-policy-validation/research.md`
- `specs/005-security-policy-validation/spec.md`
- `specs/005-security-policy-validation/tasks.md`
- `src/collectors/meta-csp.ts`
- `src/collectors/resources.ts`
- `src/collectors/sanitize.ts`
- `src/contracts/results.ts`
- `src/contracts/scan.ts`
- `src/i18n/dictionaries.ts`
- `src/security/csp.ts`
- `src/security/recommendations.ts`
- `src/security/resources.ts`
- `src/security/scanner.ts`
- `src/sidepanel/results.tsx`
- `tests/browser/extension.test.ts`
- `tests/browser/scanner.test.ts`
- `tests/browser/security-races.test.ts`
- `tests/collectors/resources.test.ts`
- `tests/contracts/messages.test.ts`
- `tests/contracts/results.test.ts`
- `tests/contracts/review.test.ts`
- `tests/fixtures/scan.ts`
- `tests/identity/background.test.ts`
- `tests/knowledge/v1-2-artifacts.test.ts`
- `tests/security/client-side-scan.test.tsx`
- `tests/security/resources.test.ts`
- `tests/security/scanner.test.ts`
- `tests/sidepanel/protocol.test.ts`
- `tests/sidepanel/results.test.tsx`

## Validação após integração semântica T005 — 2026-12-18

Esta seção acrescenta evidência, sem substituir as falhas e reexecuções anteriores. Parte técnica de T005 concluída, **humanReview: PENDING**; T005/T006 continuam abertas. Ver [validation-t005.md](validation-t005.md) e [revisão integral](../../knowledge/v1.3/REVIEW.md).

- 474 Vitest + 9 Playwright = **483 testes aprovados**. Typecheck, build, avaliação semântica --check, integridade e git diff --check aprovados. Chrome 159.0.8154.58.
- Primeira suíte Chrome desta etapa com `--trace on`: 9/9 em 31,4 s, canários 8,7 s. Timeout não reapareceu; sem retries ou mudanças de timeout/assertivas para ocultar falhas. A causa da intermitência anterior continua não conclusiva.
- Dez avaliações/findings e 30 trechos na fixture positiva. Corrupção exclusiva do índice v1.3 preserva as oito recuperações antigas e fallback novo; corrupção exclusiva de v1.2 preserva recuperação nova. Original/EN/PT, consentimento, isolamento, canários e ausência de tráfego da extensão para fontes remotas confirmados no harness existente.
- Modelo verificado e geração de dois vetores de query somente, offline após download dos quatro arquivos fixados explicitamente autorizado. Zero chunks/fontes novos; 39 arquivos e oito rankings históricos idênticos, 21 traduções antigas preservadas.

Persistem revisão humana semântica e pendências manuais de T006 já descritas; nenhuma autorização de preparação de release inferida.


## Aprovação humana e encerramento autorizado — 2026-12-23

**humanReview: APPROVED**, decisão **APPROVED WITH DOCUMENTED LIMITATIONS**, por manifestação explícita do responsável nesta conversa. Seis classificações de relevância e recomendações EN-US/PT-BR aprovadas; Hit@3 de 100% por query e Precision@3 média de 50% aceitos. Baixa precisão SEC-012 (1/3), dois hits CSP não relevantes e distinção entre normas do parser e recuperação preservados. Cinco testes manuais de internacionalização/conteúdo original confirmados pelo responsável, sem inventar resultados individuais não fornecidos.

Capturas de 2026-12-22 mostram o Side Panel nativo, dez findings na fixture positiva, SEC-011/012 FAILED, ambas PASSED no controle negativo e recomendações/classificações novas. A primeira série com oito findings foi seguida, após a orientação de recarga, por novas capturas com dez. CONNECTION_LOST exibiu aviso de resultado anterior; não constitui análise ativa nem prova de resolução de toda intermitência. Consentimento, isolamento e demais fronteiras permanecem sustentados pelos testes existentes, com limites de instrumentação preservados.

O responsável autorizou encerrar T005/T006 com essas limitações e preparar a versão **1.3.0**. Os parágrafos anteriores registram estados históricos, inclusive PENDING; não são o status atual. Resultado dos gates finais, pacote e inventário em [release-1.3.0.md](../../docs/validation/release-1.3.0.md). Sem nova otimização, alteração de corpus/vetores/rótulos/scores/rankings, dependência, permissão ou publicação.

O ledger pré-ranking permanece imutável. Na preparação, 38/39 arquivos continuam idênticos; a exceção autorizada é somente package.json 1.2.0 → 1.3.0, conferida contra seu hash congelado revertendo exclusivamente o campo de versão em memória. Nenhuma dependência muda. O registro original de 39 arquivos idênticos continua válido para a etapa anterior ao bump.


## Gates finais e tarefas encerradas — 2026-12-23

T005/T006 encerradas com autorização explícita e limitações documentadas, **6/6 tarefas concluídas**. **474/474 Vitest**, 39 arquivos; **9/9 Playwright/Chrome** na primeira execução com trace, 22,2 s, cenário de canários 5,2 s. Chrome **159.0.8154.112**; Node 24.14.0/pnpm 11.1.2. Typecheck, build MV3 **1.3.0**, avaliação semântica --check, integridade e git diff --check aprovados. Nenhum timeout nesta execução; os incidentes e limites anteriores permanecem sem diagnóstico conclusivo, sem alteração de timeout/retries/assertivas.

ZIP local com CRC e comparação byte a byte aprovados; quatro ZIPs anteriores e seus checksums preservados. Inventário, tamanho/SHA-256 e comando git add proposto em [release-1.3.0.md](../../docs/validation/release-1.3.0.md). Nenhum staging, commit, push, tag, publicação ou submissão à loja realizado.
