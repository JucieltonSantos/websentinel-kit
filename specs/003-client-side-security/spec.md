# Especificação incremental: WebSentinelKit v1.2.0 — Client-Side Security

**Feature**: `003-client-side-security` | **Criada**: 2026-12-12

**Estado**: planejamento e implementação funcional aprovados em 2026-12-12. Execução em tasks.md; T005 e aceitação semântica de T006 permanecem pendentes por instrução do responsável.

**Entrada**: acrescentar exclusivamente SEC-013 e SEC-014 às seis regras da v1.1.0, com SDD, TDD, Security by Design e Privacy by Design. Artefatos históricos preservados.

## Cenários e testes

### História 1 — Interpretar unsafe-inline em CSP meta (P1)

Após autorizar uma análise, a pessoa usuária distingue a declaração observada de unsafe-inline de seu efeito no contexto de scripts daquela política meta. O aviso representa risco potencial, sem concluir sobre XSS ou política efetiva completa.

**Valor**: evitar alertas baseados apenas na presença textual do token.

**Teste independente**: políticas sintéticas isolam blocos de script e atributos de eventos, precedência, neutralização, políticas múltiplas e retorno sanitizado.

**Aceitação**:

1. Lista aplicável com token completo sem neutralização: `FAILED`, com um finding agregado, severidade `MEDIUM`, confiança na evidência `HIGH` e no risco `MEDIUM`.
2. Diretiva específica substitui a genérica: só a lista selecionada para cada contexto determina o efeito. A declaração sombreada permanece observável sem gerar finding.
3. Nonce/hash sintaticamente válido ou strict-dynamic na mesma lista aplicável neutraliza a autorização ampla por unsafe-inline; registrar declaração e neutralização sem finding. Prefixo malformado não basta para neutralizar.
4. Políticas distintas permissiva/restritiva: a declaração permissiva continua positiva para sua política/contexto; explicar que a interseção e headers não foram avaliados.
5. Cobertura completa e ambos os contextos determinados sem declaração efetiva: `PASSED`, restrito ao escopo meta. Sem meta/lista aplicável ou com incerteza sem positivo: `NOT_EVALUATED`, nunca inferir ausência de CSP.

### História 2 — Identificar possíveis credenciais em Web Storage (P1)

Após consentimento, a pessoa usuária recebe aviso quando heurística explícita combina categoria da chave e propriedades do valor. Visualiza somente área e categoria, sem chave, segredo ou fragmentos.

**Valor**: indicar armazenamento potencialmente sensível sem validar credenciais nem afirmar exposição efetiva.

**Teste independente**: storage sintético nas duas áreas cobre três categorias, exclusões, JWTs, indisponibilidade, mutação e limites, com canários em chaves/valores.

**Aceitação**:

1. Combinação elegível de nome e valor: `FAILED`, um finding agregado, severidade `MEDIUM`, confiança na evidência `HIGH` (correspondência observada) e no risco `LOW` (sensibilidade/validade não demonstradas).
2. Nome sugestivo com vazio, placeholder ou identificador público reconhecido: sem positivo. Aleatoriedade de valor em chave não elegível também não basta.
3. Entrada classificada como JWT pelo detector existente: excluída por entrada, independentemente da chave; outro candidato não JWT da mesma área pode gerar SEC-014. SEC-005/006 permanecem inalteradas.
4. Ambas as áreas completamente avaliadas sem candidato: `PASSED`. Sem positivo e alguma área parcial/indisponível: `NOT_EVALUATED`. Positivo com evidência prevalece sob cobertura parcial, com limitação explícita.
5. Erros e entradas acima dos limites: nenhum canário cruza retornos, mensagens, evidências, logs, UI ou recuperação. Não há validação externa.

### Casos de borda e limitações

- CSP: diretivas duplicadas/vazias, espaços ASCII/caixa, token sem aspas ou substring, políticas separadas por vírgula, nonce/hash inválido, strict-dynamic isolado/combinado, estilos isolados, metas fora de head, conteúdo inválido e limites.
- Avaliar blocos inline e atributos de eventos. URLs javascript:, workers, iframes, headers, Report-Only, momento de aplicação e execução real ficam fora. Não comparar nonce com elemento nem calcular hash de script.
- Storage: somente strings no nível superior, sem busca recursiva em JSON, decodificação ou reconhecimento universal de segredos. Senhas curtas e credenciais sob chaves não previstas podem não ser detectadas.
- Strings de demonstração e chaves públicas não reconhecidas podem parecer credenciais; exclusões também podem ocultar segredos reais. Negativo significa apenas ausência das condições definidas no snapshot coberto.
- Scripts da origem, inclusive terceiros comprometidos, podem acessar storage. A análise não comprova comprometimento, uso da credencial, exploração ou exfiltração. A fotografia não é atômica nem contínua.

## Requisitos

### Requisitos funcionais

- **FR-001**: emitir exatamente oito avaliações únicas: SEC-002/005/006/009/010/013/014/015; preservar semântica, classificação e recomendações das seis anteriores.
- **FR-002**: SEC-013 deve selecionar separadamente a lista de blocos e atributos, respeitando precedência, primeira diretiva duplicada, políticas múltiplas e tokens completos.
- **FR-003**: SEC-013 deve distinguir declaração observada, sombreamento/neutralização e efeito permissivo, considerando nonce/hash/strict-dynamic; estilos isolados não geram positivo.
- **FR-004**: SEC-013 limita conclusões a declarações meta, sem inferir ausência de CSP, política completa, execução ou XSS. Sem lista analisável: `NOT_EVALUATED`.
- **FR-005**: SEC-014 deve combinar chave e valor elegíveis em conjunto fechado de heurísticas para senha, segredo de API e segredo de cliente; nome isolado não prova credencial.
- **FR-006**: excluir vazios, placeholders, identificadores públicos reconhecidos e JWTs por entrada, preservando outros candidatos da área. Exclusões/limiares devem ser verificáveis.
- **FR-007**: sanitizar na origem antes do retorno entre componentes, persistência, logging, UI ou retrieval. Não transportar CSP, nonce/hash, credenciais/fragmentos, chaves ou exceções da página; somente categorias/enums/booleanos fixos.
- **FR-008**: preservar limites, identidade do documento e cobertura; limitações novas não alteram avaliações antigas. Positivo com evidência prevalece; `PASSED` exige cobertura completa do escopo novo.
- **FR-009**: novos findings têm evidência, justificativa e remediação determinísticas, severidade `MEDIUM`, confiança na evidência `HIGH`, confiança no risco `MEDIUM` para SEC-013 e `LOW` para SEC-014. Explicar a diferença entre observação e risco.
- **FR-010**: integrar scanner, consentimento, fatos, limitações e recomendações em en-US padrão e pt-BR; manter códigos canônicos e não coletar novamente ao trocar idioma.
- **FR-011**: manter análise passiva/local iniciada pelo usuário; sem novas dependências/permissões, validação externa, headers, cookies, correlações, backend, banco de dados ou inferência de IA em runtime.
- **FR-012**: acrescentar somente duas queries canônicas, reutilizando os 194 chunks quando suficientes e modelo/configuração existentes; preservar bytes, embeddings, rankings e scores das seis regras anteriores; não recalcular vetores existentes.
- **FR-013**: fixar critérios/rótulos antes dos rankings, medir Hit@3/Precision@3 e exigir revisão humana para ambas. Falha de retrieval mantém fallback e findings. Chunk novo exige lacuna textual comprovada.
- **FR-014**: implementação futura com TDD, positivos/negativos/borda, canários e regressão Chrome. Agora somente planejamento: sem código funcional, vetores, pesos, spikes, mudança de versão, commit, push ou tags.

### Entidades

- **Resumo CSP inline**: contexto, declaração e efeito, sem a política/fontes.
- **Resumo de credenciais por área**: categorias únicas e cobertura própria, sem identificar entradas.
- **Avaliação e finding**: contratos existentes ampliados para oito regras; mantêm análise/documento e duas dimensões de confiança.
- **Query canônica**: texto estático por regra, nunca conteúdo da aplicação.

## Critérios de sucesso

- **SC-001**: cada resultado terminal contém oito avaliações únicas; entradas equivalentes preservam os resultados semânticos das seis regras anteriores.
- **SC-002**: todos os cenários CSP de US1 e da matriz do plano distinguem declaração/efeito, incluindo precedência e neutralização sem vazamento.
- **SC-003**: todos os cenários storage de US2 e da matriz do plano seguem as três heurísticas/exclusões, sem duplicidade JWT e sem certeza indevida.
- **SC-004**: zero canários de políticas, nonces, hashes, credenciais, fragmentos e chaves nos retornos, mensagens, evidências, erros/logs capturados, UI e entradas de recuperação dos testes de fronteira.
- **SC-005**: todos os textos novos de consentimento, finding, recomendação e limitação têm equivalência en-US/pt-BR; troca de idioma conserva o resultado e não coleta novamente.
- **SC-006**: exatamente duas queries novas; Hit@3 = 1 por regra e Precision@3 média ≥ 0,5; revisão humana aprovada para ambas sem mudar rótulos após rankings. Seis top-3 históricos, ordem e scores idênticos.
- **SC-007**: gates futuros incluem os 255 testes Vitest e 7 Chrome informados para v1.1.0 mais os novos; manifesto, versão e consentimento preservados neste incremento planejado.

## Premissas

- Constituição 3.1.0 exige aprovação da expansão antes da implementação. A solicitação autoriza este planejamento; nenhuma emenda ou aprovação de implementação é presumida.
- Severidades, confianças e heurísticas são propostas para aprovação conjunta; os artefatos não dependem de esclarecimento adicional.
- Contagens de testes são baseline informada, não resultado executado nesta etapa documental.
- Corpus consultado textualmente, sem gerar vetores nem observar rankings novos; não há lacuna de remediação demonstrada agora.
