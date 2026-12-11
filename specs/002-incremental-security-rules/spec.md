# Especificação incremental: WebSentinelKit v1.1.0 — regras HTTP

**Feature Branch**: `002-incremental-security-rules`

**Criada**: 2026-12-11

**Estado**: Implementada; seis tarefas concluídas e revisão humana aprovada em 2026-12-11. Preparação de release v1.1.0 autorizada, sem publicação.

**Entrada**: incremento v1.1.0 com SEC015 (SEC-015 no identificador canônico do repositório) e SEC002 (SEC-002), preservando a v1.0.1.

## Cenários e testes

### História 1 — Detectar envio de formulário por HTTP (Prioridade: P1)

Ao autorizar uma análise de uma página HTTPS, a pessoa usuária recebe um finding quando um formulário ou um controle de envio aplicável declara um destino que, após resolução segundo as regras de URL do documento, usa HTTP. A análise observa somente declarações; não envia formulários nem lê seus valores.

**Valor**: destinos HTTP podem expor dados inseridos a transporte não criptografado. Uma declaração detectada não prova que o formulário será enviado ou que dados foram expostos.

**Teste independente**: fixtures HTTPS verificam destinos padrão e alternativos, destinos relativos, casos limpos e evidência sanitizada sem submeter formulários.

**Aceitação**:

1. **Dado** um documento HTTPS com `action` resolvido para HTTP, **quando** o usuário autoriza a análise, **então** SEC-015 falha com evidência sanitizada do esquema e do tipo de destino, sem URL completa ou valores de campos.
2. **Dado** um formulário cujo destino padrão usa HTTPS e um botão de envio aplicável com `formaction` resolvido para HTTP, **quando** a regra é avaliada, **então** SEC-015 falha pelo destino alternativo.
3. **Dado** que todas as declarações de destino observadas são HTTPS e a cobertura é completa, **então** SEC-015 passa; sem formulário aplicável, é `NOT_APPLICABLE`.
4. **Dado** um documento que não seja HTTPS, **então** SEC-015 é `NOT_APPLICABLE`; cobertura insuficiente sem evidência positiva resulta em `NOT_EVALUATED`.

### História 2 — Identificar `unsafe-eval` aplicável em CSP meta (Prioridade: P1)

Ao autorizar a análise, a pessoa usuária recebe um finding quando uma política CSP declarada por `<meta http-equiv="Content-Security-Policy">` contém o token-fonte `'unsafe-eval'` na lista que controla compilação dinâmica, após aplicar a precedência de diretivas dessa política. A comparação do token é ASCII case-insensitive e por token completo.

**Valor**: tornar visível uma declaração que permite mecanismos de avaliação dinâmica, sem afirmar que a página executou código por esses mecanismos ou que a política final da página foi calculada.

**Teste independente**: testes de meta tags isolam `script-src`, fallback de `default-src`, diretivas não relevantes, políticas múltiplas, ausência de meta, parsing inválido e conteúdo sanitizado.

**Aceitação**:

1. **Dado** uma política meta com `'unsafe-eval'` na primeira diretiva efetiva `script-src`, **quando** a regra é avaliada, **então** SEC-002 falha.
2. **Dado** que `script-src` não existe e `default-src` contém `'unsafe-eval'`, **então** SEC-002 falha pelo fallback dessa política.
3. **Dado** que `script-src` existe sem `'unsafe-eval'` e `default-src` contém o token, **então** o token de `default-src` não é considerado aplicável a esta avaliação.
4. **Dado** que o token aparece somente em `script-src-elem` ou `script-src-attr`, **então** isso não falha SEC-002.
5. **Dado** que não há política CSP meta observável ou não há diretiva aplicável que possa ser avaliada, **então** SEC-002 é `NOT_EVALUATED`; isso não afirma presença, ausência ou eficácia de CSP na página.
6. **Dado** diretivas aplicáveis completamente analisadas sem o token, **então** SEC-002 passa para o escopo dessas declarações meta.

## Limites e casos de borda

- A regra SEC-015 só avalia a fotografia do documento principal autorizado. Considera a ação padrão do formulário e `formaction` somente em controles de envio aplicáveis associados ao formulário, inclusive associação HTML por `form`; resolve valores relativos usando a URL base do documento e sem conservar o destino.
- Formulários manipulados por JavaScript, `fetch`/XHR, alterações após a coleta, conteúdo dentro de iframes, submissões efetivamente executadas, bloqueios do navegador/CSP e valores digitados não são observados. Uma referência HTTP não prova envio nem exposição.
- Um destino HTTP observado continua sendo risco potencial mesmo se outra camada puder bloqueá-lo. Destinos malformados ou impossíveis de classificar reduzem a cobertura; não autorizam `PASSED`.
- A regra SEC-002 considera somente políticas CSP declaradas em meta tags, não headers HTTP, políticas `Report-Only`, violações reportadas ou execução de `eval`. Para cada meta política, usa `script-src`; somente quando ausente usa `default-src`. Diretivas duplicadas seguem a semântica CSP de considerar a primeira ocorrência. `script-src-elem` e `script-src-attr` não controlam esta verificação.
- Um token efetivamente aplicável em ao menos uma política meta é evidência da declaração permissiva nessa política, não cálculo da interseção entre políticas, headers, momento de aplicação, suporte do navegador ou política efetiva completa da página. Meta tags ausentes ou parsing sem conclusão não significam ausência de CSP nem segurança.
- Ambas as regras são determinísticas e passivas. Evidências, mensagens, resultados, logs, painel e recuperação semântica não incluem URLs completas, valores de formulário ou texto bruto de políticas CSP.

## Requisitos

### Requisitos funcionais

- **FR-001**: o resultado da análise deve conter exatamente uma avaliação para cada uma das seis regras ativas: SEC-002, SEC-005, SEC-006, SEC-009, SEC-010 e SEC-015. Os estados, findings, cobertura e validação continuam seguindo a precedência e os contratos existentes.
- **FR-002**: SEC-015 deve ser aplicável somente em documento HTTPS e classificar como positiva qualquer ação padrão ou alternativa de envio aplicável que resolva para HTTP.
- **FR-003**: SEC-015 deve considerar `action` ausente/vazio e URLs relativos segundo a resolução HTML do navegador, assim como `formaction` apenas em submitters válidos associados ao formulário. Não deve realizar submissões.
- **FR-004**: evidência SEC-015 deve conter somente fatos mínimos sanitizados, como esquema e categoria do destino; não deve transportar URL, origem, caminho, query, fragmento, campo ou valor de formulário.
- **FR-005**: SEC-002 deve reconhecer somente o token-fonte `'unsafe-eval'` completo, com comparação ASCII case-insensitive, na diretiva aplicável de cada CSP meta: `script-src`, ou `default-src` se `script-src` estiver ausente. Não deve inferir a política final da página.
- **FR-006**: SEC-002 não deve inferir ausência de CSP. Sem meta CSP ou sem diretiva aplicável analisável, deve resultar em `NOT_EVALUATED`; conteúdo CSP inválido ou cobertura insuficiente nunca pode produzir `PASSED` por ausência presumida.
- **FR-007**: findings novos devem ter justificativa, severidade, confiança e remediação determinísticas, identificadas como risco potencial. A severidade inicial proposta é média para ambas; alterações exigem revisão baseada em evidência antes da implementação.
- **FR-008**: análise e recuperação continuam locais, iniciadas somente após consentimento explícito e vinculadas ao documento autorizado. A inclusão das regras não adiciona permissões, headers, cookies, backend, banco de dados, LLM ou dependências sem necessidade comprovada.
- **FR-009**: textos da interface, recomendações, cobertura, limitações e divulgações relacionadas devem estar disponíveis em en-US e pt-BR; código e testes permanecem em inglês.
- **FR-010**: cada regra deve ter testes automatizados positivos, negativos e de borda, incluindo canários que comprovem sanitização na origem e ausência de valores brutos nas fronteiras.
- **FR-011**: recomendações OWASP devem manter fonte, revisão, chunk e licença rastreáveis; recuperação é opcional ao resultado determinístico e não altera estado, severidade ou confiança.
- **FR-012**: a versão adiciona somente estas duas regras e preserva os estados, contratos, comportamento e recomendações das quatro regras atuais.

### Entidades

- **Observação de formulário sanitizada**: fatos de esquema HTTP(S), categoria de ação (padrão ou alternativa) e cobertura; sem destino ou dados do formulário.
- **Resumo de política CSP meta**: presença da declaração e resultado normalizado da diretiva aplicável; sem conteúdo bruto, nonce, hash ou valor de origem.
- **Avaliação de regra**: contrato existente de estado, evidências, cobertura, justificativa e referência ao finding.

## Critérios de sucesso

- **SC-001**: cada resultado completo contém seis avaliações únicas; quatro resultados anteriores permanecem idênticos para as mesmas evidências, e os dois novos seguem os casos de aceitação.
- **SC-002**: testes automatizados cobrem destino padrão, `formaction`, resolução relativa, elemento associado externamente, página não HTTPS, ausência de formulário, destinos inválidos e limites de cobertura sem transmitir URLs ou valores.
- **SC-003**: testes automatizados distinguem diretiva aplicável, fallback, token em diretiva não relevante, política meta ausente, múltiplas políticas e parsing inconclusivo, sem reportar ausência de CSP como segurança.
- **SC-004**: verificações de fronteira confirmam que nenhum URL completo, valor de campo ou texto de CSP atravessa coleta, mensagens, evidência, interface, logs ou recuperação.
- **SC-005**: en-US e pt-BR apresentam conteúdo semanticamente equivalente para avaliações, findings e limitações novas, sem alterar códigos canônicos.
- **SC-006**: as consultas e referências novas têm avaliação de relevância congelada antes dos rankings; os quatro rankings históricos e vetores de chunks existentes permanecem inalterados.
- **SC-007**: permissões do manifesto e fluxo de consentimento não mudam; não há dependência de rede, backend ou geração de texto.

## Premissas

- Os identificadores canônicos seguem o formato existente com hífen: `SEC-002` e `SEC-015`; “SEC002” e “SEC015” são abreviações da solicitação.
- O padrão de avaliação de risco potencial da V1 é mantido; severidade média é a hipótese inicial para as duas regras, sujeita à revisão de evidências e dos contratos existentes.
- As referências OWASP existentes de Content Security Policy Cheat Sheet incluem conteúdo sobre restrição de envios de formulários, `form-action`, diretivas CSP e `'unsafe-eval'`; sua adequação deve ser confirmada na revisão humana sem alterar a revisão congelada da fonte.
- A aprovação desta expansão autoriza especificação e planejamento v1.1.0, não implementação, publicação nem operação Git.
