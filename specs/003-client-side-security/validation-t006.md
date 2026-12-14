# Validação funcional T006 — incremento v1.2.0

**Data**: 2026-12-12. **Versão do pacote preservada**: 1.1.0.

**Autorização**: responsável aprovou T001–T004 e a validação funcional de T006, adiando explicitamente T005. Este relatório registra execução real, sem preparação de release, commit, push ou tag.

## Estado efetivo

| Tarefa | Resultado |
|---|---|
| T001 | Concluída: contratos estritos, projeção sanitizada e oito avaliações |
| T002 | Concluída: SEC-013 determinística, contextual, com TDD |
| T003 | Concluída: SEC-014 com três heurísticas e TDD |
| T004 | Concluída: background/scanner, recomendações e UI en-US/pt-BR; fallback estático |
| T005 | Pendente por instrução; não executada |
| T006 | Parte funcional concluída; caixa permanece pendente pela aceitação semântica dependente de T005 |

## Validações executadas no estado final do código

| Comando | Resultado |
|---|---|
| pnpm test | 365 testes Vitest aprovados, 31 arquivos; zero falhas ou skips |
| pnpm test:browser | 8 testes Playwright aprovados; sete cenários com Chrome instalado e um de integridade do pacote; zero falhas ou skips |
| pnpm typecheck | Aprovado |
| pnpm build | Aprovado; MV3 gerado para validação, sem release |
| git diff --check | Aprovado |

Chrome usado: Google Chrome 158.0.8127.107. A primeira tentativa dentro da sandbox falhou ao iniciar Chrome com setsockopt EPERM; a execução ampliada aprovada utilizou o mesmo harness, navegador instalado e configuração existentes. Nenhum navegador/peso/dependência foi baixado e nenhuma infraestrutura paralela foi criada.

Baseline informada: 255 Vitest + 7 Playwright. Resultado atual: 365 + 8 = **373 testes aprovados**; acréscimo de 110 Vitest e um Playwright, preservando os testes antigos. Expectativas de cardinalidade/fixtures foram ampliadas para oito; verificações semânticas das seis regras anteriores e seus rankings existentes continuam aprovadas. A fixture histórica six-rules.html também contém unsafe-inline e agora gera um sétimo finding SEC-013; o arquivo da fixture não foi alterado.

## Evidência de TDD

Antes do código funcional correspondente, os novos testes produziram RED: T001 com 8 falhas; T002 com 26; T003 com 66; integração T004 com 5. Os grupos passaram após implementação. Casos posteriores também observaram RED → GREEN para limite em valor não candidato, ordem canônica de categorias e chave com caractere Unicode que não deve sofrer normalização ASCII. Logs de execução temporários ficam em /tmp/wsk-t001-red.log, /tmp/wsk-t002-red.log, /tmp/wsk-t003-red.log, /tmp/wsk-t004-red.log, /tmp/wsk-boundaries-red.log, /tmp/wsk-order-red.log e /tmp/wsk-ascii-red.log; resultados finais estão em /tmp/wsk-vitest-final.log, /tmp/wsk-typecheck-final.log e /tmp/wsk-build-final.log. A saída final do Playwright foi confirmada nesta sessão: 8 passed (31.5s).

## Implementação e classificações

SEC-013 reusa leitura/tokenização/parser de SEC-002, preservando sua projeção legada. Interpreta separadamente blocos script e atributos de eventos; aplica precedência específica → script-src → default-src, primeira diretiva duplicada, políticas múltiplas/vírgulas e neutralização contextual por fontes nonce/hash sintaticamente válidas ou strict-dynamic. Declaração sombreada/neutralizada é exibida sem finding. Uma declaração permissiva por contexto/política pode produzir finding mesmo com outra política restritiva; nunca se afirma autorização efetiva do documento completo. Estilos isolados não produzem positivo. Sem meta/listas suficientes: NOT_EVALUATED, sem afirmar ausência de CSP ou XSS. Severidade MEDIUM, evidência HIGH, risco MEDIUM.

SEC-014 reusa as duas chamadas de storage e o detector JWT por entrada. Nomes normalizados por operações ASCII explícitas, igualdade exata, sem substring:

| Categoria | Nomes normalizados | Forma do valor após trim |
|---|---|---|
| Senha | password, passwd, userpassword, accountpassword | 8–4096 unidades UTF-16 |
| Segredo de API | apisecret, apikey | 20–256 caracteres ASCII de [A-Za-z0-9_+/.=~-], ao menos letra e dígito |
| Client secret | clientsecret | Mesma forma de API |

Não há estimativa de entropia nem requisito de quatro caracteres distintos. Senhas numéricas ou repetitivas são elegíveis; comprimento/nome isolados não provam credencial. O requisito de letra/dígito em API/client é o formato desta heurística, não validade universal. Severidade MEDIUM, confiança na evidência HIGH para correspondência diretamente observada, risco LOW.

Exclusões efetivas: vazio/espaços; lista fechada de placeholders e templates do plano; máscaras explícitas de asteriscos/x; UUID, URL HTTP(S), e-mail e prefixos públicos reconhecidos; JWT pelo detector existente. API/client exigem a forma definida. Entradas JWT não excluem outra credencial da área. JSON/listas sob chave elegível ficam sem análise aninhada e cobertura PARTIAL. Chave acima de 256 unidades ou valor candidato acima dos limites também reduz a cobertura nova, sem mudar JWT. Não há filtro genérico de repetição ou de senha numérica.

As duas regras preservam positivo com evidência sob cobertura parcial e não aprovam negativo insuficiente. Cobertura das novas interpretações é independente da legada. Uma avaliação e no máximo um finding por regra; exatamente oito avaliações únicas em resultados completos. Limite global de 1000 evidências preservado, sem deslocar evidência legada para acomodar resumos inline.

## Evidências de privacidade e isolamento

- Testes de schema/projeção rejeitam campos brutos e removem campos não permitidos: chave, valor, fragmento, prefixo, fingerprint, política, nonce/hash. Exceções da página não são transportadas.
- Funções serializadas executadas em VM e Chrome retornam somente categorias, booleanos, estados e modificadores fixos. Nonces/hashes são reconhecidos localmente, sem calcular/transmitir derivados de credenciais.
- Harness Chrome captura retornos reais de executeScript antes da projeção, mensagens de porta, console do worker, fetches da extensão, evidências/resultados, painel, snapshots e armazenamento da extensão. Canários de credenciais/chaves normalizáveis, políticas, nonces, hashes e fragmentos marcados estão ausentes dessas fronteiras. O worker não fez fetch nem registrou logs no cenário de privacidade; fetches do painel foram apenas de artefatos empacotados das regras antigas.
- Cenário nativo conserva JWT em sessionStorage e outra possível credencial na mesma área; SEC-006 continua gerando finding e SEC-014 é agregada separadamente. Outra área contém senha sintética, sem transportar seu nome/valor.
- Consentimento antecede as cinco chamadas existentes a coletores. Testes preservam recusa/não autorização, IDs documentais, rejeição de remetentes/subframes, navegação/redirect/reload, perda de contexto e descarte de retornos tardios. Troca EN/PT não coleta novamente nem modifica o resultado.
- UI mostra categorias, áreas e declaração/efeito, sem dados brutos. Para SEC-013/014, há recomendação estática e aviso de conhecimento relacionado indisponível, sem invocar recuperação nova.

## Permissões, integridade e pendências

Manifesto compilado: sidePanel, activeTab, scripting, webNavigation. Sem host_permissions ou optional_host_permissions; sem permissões novas. Package/manifest permanecem em 1.1.0.

Diff vazio para knowledge/, src/knowledge/, src/i18n/owasp-pt.json, scripts/, package.json, pnpm-lock.yaml, wxt.config.ts, constituição e specs/001 e specs/002. Índices/vetores/corpus/rankings/scores históricos não foram modificados; testes de integridade/retrieval existentes passaram. Nenhuma query/vetor/chunk novo foi gerado.

T006 permanece pendente somente na parte de integração/qualidade semântica das duas regras novas: T005, métricas Hit@3/Precision@3 e revisão humana. Não houve avaliação de rankings novos nem aprovação humana presumida. Nenhum bloqueio técnico funcional permanece.

Limitações: heurísticas não validam sensibilidade/autenticidade; dados de demonstração e identificadores públicos não reconhecidos podem gerar falso positivo; nomes não previstos/valores curtos/estruturas aninhadas podem escapar. CSP meta não equivale à política combinada, headers ou execução real. Snapshot não atômico, contexto principal e limites explícitos. Contagens/tamanhos não são garantia de limite de bytes de getItem/getAttribute; os limites adicionais restringem apenas a interpretação nova.

## Arquivos desta etapa

Os oito documentos de planejamento já existiam no workspace antes desta etapa, ainda sem commit. A lista abaixo distingue criações desta implementação de alterações; arquivos de planejamento não tocados foram preservados.

### Criados

- [tests/contracts/client-side.test.ts](../../tests/contracts/client-side.test.ts)
- [tests/security/csp-inline.test.ts](../../tests/security/csp-inline.test.ts)
- [tests/collectors/storage-credentials.test.ts](../../tests/collectors/storage-credentials.test.ts)
- [tests/security/client-side-scan.test.tsx](../../tests/security/client-side-scan.test.tsx)
- [specs/003-client-side-security/validation-t006.md](validation-t006.md)

### Modificados

- [entrypoints/background.ts](../../entrypoints/background.ts)
- [src/collectors/meta-csp.ts](../../src/collectors/meta-csp.ts)
- [src/collectors/sanitize.ts](../../src/collectors/sanitize.ts)
- [src/collectors/storage.ts](../../src/collectors/storage.ts)
- [src/contracts/results.ts](../../src/contracts/results.ts)
- [src/contracts/scan.ts](../../src/contracts/scan.ts)
- [src/i18n/dictionaries.ts](../../src/i18n/dictionaries.ts)
- [src/security/csp.ts](../../src/security/csp.ts)
- [src/security/recommendations.ts](../../src/security/recommendations.ts)
- [src/security/scanner.ts](../../src/security/scanner.ts)
- [src/security/storage.ts](../../src/security/storage.ts)
- [src/sidepanel/results.tsx](../../src/sidepanel/results.tsx)
- [tests/browser/extension.test.ts](../../tests/browser/extension.test.ts)
- [tests/browser/scanner.test.ts](../../tests/browser/scanner.test.ts)
- [tests/browser/security-races.test.ts](../../tests/browser/security-races.test.ts)
- [tests/collectors/injection.test.ts](../../tests/collectors/injection.test.ts)
- [tests/collectors/meta-csp.test.ts](../../tests/collectors/meta-csp.test.ts)
- [tests/collectors/session-storage.test.ts](../../tests/collectors/session-storage.test.ts)
- [tests/contracts/messages.test.ts](../../tests/contracts/messages.test.ts)
- [tests/contracts/results.test.ts](../../tests/contracts/results.test.ts)
- [tests/contracts/review.test.ts](../../tests/contracts/review.test.ts)
- [tests/fixtures/scan.ts](../../tests/fixtures/scan.ts)
- [tests/identity/background.test.ts](../../tests/identity/background.test.ts)
- [tests/integration/scanner.test.tsx](../../tests/integration/scanner.test.tsx)
- [tests/security/scanner.test.ts](../../tests/security/scanner.test.ts)
- [tests/security/storage.test.ts](../../tests/security/storage.test.ts)
- [tests/sidepanel/protocol.test.ts](../../tests/sidepanel/protocol.test.ts)
- [tests/sidepanel/results.test.tsx](../../tests/sidepanel/results.test.tsx)
- [specs/003-client-side-security/spec.md](spec.md)
- [specs/003-client-side-security/plan.md](plan.md)
- [specs/003-client-side-security/tasks.md](tasks.md)
- [specs/003-client-side-security/contracts/interfaces.md](contracts/interfaces.md)

## Atualização posterior — preparação v1.2.0 em 2026-12-14

Revisão semântica aprovada explicitamente pelo responsável: **humanReview: APPROVED**. O estado pendente e a versão 1.1.0 acima são o registro daquela etapa, anterior à aprovação/preparação da release. Estado corrente, gates finais e artefato: [release-1.2.0.md](../../docs/validation/release-1.2.0.md). Queries/rótulos e artefatos históricos preservados; nenhum embedding novo nesta preparação.
