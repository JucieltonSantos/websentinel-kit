# Especificação funcional: WebSentinelKit V1

**Estado:** escopo e reconciliação V01 aprovados. Constitution 3.1.0 (emenda de idioma aprovada). O planejamento anterior está preservado na tag `v0.2.0-technical-validation`. V01–V14 permanecem concluídas, 14/14 (100%), com GO humano da expansão SEC-006 e V12 aprovada com limitações documentadas. V13 aprovada pela revisão humana em 2026-12-07; V14 e V1 aprovadas pelo responsável em 2026-12-07. V1.0.0 foi publicada no GitHub. O aditivo de manutenção V1.0.1 abaixo especifica o gate de consentimento, sem reabrir ou alterar o aceite histórico da V1.

## Histórias e aceitação

### US1 — Analisar a aplicação atual

O usuário inicia voluntariamente uma análise passiva no Side Panel do documento principal autorizado. A extensão apresenta andamento, as quatro avaliações SEC-005, SEC-006, SEC-009 e SEC-010, cobertura, justificativa e findings com evidência sanitizada, severidade e as duas confianças. Ausência de permissão ou evidência resulta em `NOT_EVALUATED` quando aplicável; não significa segurança. Navegação inesperada ou perda de identidade essencial interrompe a coleta sem misturar documentos. Nenhuma resposta HTTP ou reload para obter headers é requisito da V1.

### US2 — Compreender riscos combinados

**Adiada, não concluída.** COR-001 e COR-002 dependem de capacidades e evidências futuras. Não exibir correlações como disponíveis na V1.

### US3 — Consultar remediação fundamentada

Para cada finding, apresentar recomendação determinística e referências OWASP verificáveis. A recuperação semântica real, local e executada no Chrome é obrigatória para concluir a V1. Quando índice ou fontes forem inválidos ou indisponíveis, apresentar fallback determinístico e limitação sem inventar referências. Geração por LLM está adiada, não é requisito de conclusão e não será implementada na V1.

## Requisitos funcionais

- **RF-001**: Side Panel único, com en-US como idioma padrão e pt-BR como alternativa selecionável, para início voluntário, progresso, quatro avaliações, cobertura, findings e recomendações. Implementação bilíngue pertence à V13, conforme autorização explícita do responsável.
- **RF-002**: análise passiva, sem exploração, payloads de ataque, requisições ou reload para testes. **RF-002a**: observação HTTP e reload para headers estão adiados. **RF-002b**: somente documento principal, localStorage da origem e sessionStorage da aba, e recursos referenciados por esse documento; não analisar iframes, outras abas ou aplicações alheias.
- **RF-003**: exatamente uma avaliação para cada regra SEC-005, SEC-006, SEC-009 e SEC-010; estados `PASSED`, `FAILED`, `NOT_APPLICABLE`, `NOT_EVALUATED`, com justificativas e cobertura.
- **RF-004**: precedência: `NOT_APPLICABLE` quando comprovado; depois `FAILED` quando condição aplicável comprovada, inclusive com cobertura parcial; depois `NOT_EVALUATED` por insuficiência; `PASSED` somente com cobertura suficiente e sem risco previsto. Dados ausentes nunca comprovam segurança.
- **RF-005/005a/005b**: finding apresenta evidência sanitizada, severidade, confiança da evidência e da interpretação separadas, justificativa e remediação; risco potencial, não vulnerabilidade confirmada. SEC-010 tem severidade baixa, as demais média; confiança da evidência alta quando diretamente observada e validada, média quando depende de interpretação; confiança do risco baixa para SEC-005/006 e média para SEC-009/010.
- **RF-006**: minimizar e sanitizar dados na origem antes de mensagens, armazenamento, exibição ou logs. Não persistir nem transmitir credenciais, tokens, valores brutos de storage, dados sensíveis ou URLs completas. **RF-006a**: coleta de cookies adiada.
- **RF-007**: correlações adiadas; não produzir correlações na V1.
- **RF-008**: fornecer remediação determinística e referências rastreáveis, com fallback explícito sem IA.
- **RF-009/009b**: recuperação semântica local real sobre quatro fontes OWASP versionadas e rastreáveis, usando embeddings pré-computados de chunks e quatro consultas canônicas. Verificar IDs, versão, origem e integridade antes do uso; referências válidas não comprovam fundamentação semântica. Sem banco vetorial, inferência de embeddings durante scan, backend ou framework adicional de RAG. Geração por LLM e controles associados são adiados; a IA não cria findings nem modifica severidade ou confiança.
- **RF-009a**: nenhum download de modelo durante scan; downloads futuros requerem ação explícita do usuário, sem dados da aplicação.
- **RF-010**: testes positivos, negativos e de borda para cada regra, demonstração mínima local e documentação bilíngue.
- **RF-011**: internacionalização local em en-US (padrão) e pt-BR, incorporada à V13. O seletor do Side Panel traduz interface, findings, recomendações, estados, severidades, ambas as confianças, mensagens, motivos de cobertura e limitações, sem nova análise. Traduções locais dos trechos OWASP efetivamente recuperados devem preservar sentido e identificadores, permitir consultar o original e identificar explicitamente conteúdo traduzido; ausência ou incompatibilidade de tradução usa o original com indicação. Referências, revisões, atribuições e licenças são preservadas. Idioma não altera embeddings, consultas, rankings, avaliações, severidade, confiança ou identidade. Operação offline, sem APIs externas, LLM, dependências ou permissões novas.

A definição estrutural de JWT é: três partes separadas por pontos; as duas primeiras são Base64URL decodificáveis contendo objetos JSON; a terceira pode estar vazia ou conter caracteres Base64URL. Assinatura, validade e finalidade não são verificadas.

## Regras da V1

#### SEC-005 — Estrutura de JWT em localStorage

- **Objetivo**: indicar possível exposição a JavaScript de conteúdo com estrutura de JWT.
- **Aplicabilidade e evidência**: localStorage acessível no contexto; presença estrutural e localização
  sanitizada, sem valor ou partes do token.
- **Detecção**: `FAILED` se houver conteúdo com estrutura de JWT; `PASSED` se a área acessível e
  avaliada não contiver essa estrutura; indisponibilidade exige `NOT_EVALUATED`.
- **Severidade**: média; confiança conforme RF-005b.
- **Falsos positivos e limitações**: conteúdo pode não ser JWT válido nem token de autenticação;
  assinatura e finalidade não são verificadas; somente armazenamento acessível é coberto.
- **Aceitação**: estrutura presente falha; área avaliada sem estrutura passa; área inacessível não é
  avaliada; nenhuma parte do valor circula ou aparece na evidência.


#### SEC-006 — Estrutura de JWT em sessionStorage

- **Objetivo**: indicar possível exposição a JavaScript de conteúdo com estrutura de JWT.
- **Aplicabilidade e evidência**: sessionStorage acessível no contexto; presença estrutural e
  localização sanitizada, sem valor ou partes do token.
- **Detecção**: `FAILED` se houver conteúdo com estrutura de JWT; `PASSED` se a área acessível e
  avaliada não contiver essa estrutura; indisponibilidade exige `NOT_EVALUATED`.
- **Severidade**: média; confiança conforme RF-005b.
- **Falsos positivos e limitações**: conteúdo pode não ser JWT válido nem token de autenticação;
  assinatura e finalidade não são verificadas; somente armazenamento acessível é coberto.
- **Aceitação**: estrutura presente falha; área avaliada sem estrutura passa; área inacessível não é
  avaliada; nenhuma parte do valor circula ou aparece na evidência.


#### SEC-009 — Mixed Content

- **Objetivo**: identificar exposição a conteúdo inseguro em página segura.
- **Aplicabilidade e evidência**: página HTTPS e referências ou carregamentos observados de recursos
  HTTP; identificar recurso de forma sanitizada e distinguir tentativa de carregamento efetivo quando
  observável. Links comuns de navegação não são recursos desta regra.
- **Detecção**: `FAILED` se houver referência ou tentativa observada de conteúdo HTTP em contexto
  HTTPS; `PASSED` se a cobertura necessária estiver disponível e não houver ocorrência;
  contexto não HTTPS é `NOT_APPLICABLE`. A evidência DEVE distinguir referência, tentativa,
  carregamento efetivo, bloqueio ou atualização quando observados, sem inferir estados desconhecidos.
- **Severidade**: média; confiança conforme RF-005b.
- **Falsos positivos e limitações**: o navegador pode bloquear ou atualizar o recurso; referência não
  comprova carregamento nem exploração. Recursos não observados ficam fora da cobertura.
- **Aceitação**: ocorrência observada falha com seu estado quando conhecido; cobertura suficiente
  sem ocorrência passa; contexto não HTTPS é inaplicável; cobertura insuficiente não é avaliada.


#### SEC-010 — Script externo sem Subresource Integrity

- **Objetivo**: identificar scripts externos aplicáveis sem verificação de integridade declarada.
- **Aplicabilidade e evidência**: elementos de script do documento principal com `src` HTTP ou
  HTTPS de origem diferente da origem principal e presença de atributo de integridade, identificados
  de forma sanitizada. Scripts inline, de mesma origem e de documentos em iframes estão fora da regra.
- **Detecção**: `FAILED` se um script externo aplicável não declarar integridade; `PASSED` se todos
  os scripts aplicáveis observados a declararem; ausência comprovada de scripts aplicáveis resulta
  em `NOT_APPLICABLE`. Presença significa atributo `integrity` não vazio; isso não comprova que o
  navegador validou a integridade nem que o valor corresponde ao recurso.
- **Severidade**: baixa; confiança conforme RF-005b.
- **Falsos positivos e limitações**: integridade pode não ser viável para recurso mutável; declaração
  não comprova conteúdo seguro ou validação efetiva; scripts não observados não são cobertos.
- **Aceitação**: script aplicável sem atributo falha; todos com atributo passam; nenhum aplicável é
  inaplicável; cobertura ou aplicabilidade indeterminada não é avaliada.


## Fontes e critérios de recuperação

As fontes são HTML5 Security, Cross Site Scripting Prevention, Third Party JavaScript Management e Content Security Policy Cheat Sheets, com versão, proveniência, hash, licença e IDs verificáveis. Quatro consultas canônicas fixas, uma por regra, devem alcançar **Hit@3 100%** e **Precision@3 média ≥ 0,50**. Relevância é definida antes dos rankings e não é alterada após observação. Revisão humana deve confirmar sustentação; referências rastreáveis, desempate determinístico, tratamento seguro de índice inválido, execução real no Chrome e documentação de proveniência, licença e reprodução são obrigatórios. Oito consultas alternativas são avaliação complementar registrada, não gate. Não aplicar critérios retroativamente ao SPIKE-005.

## Requisitos não funcionais e aceitação

Operação local-first sem backend próprio ou banco de dados; permissões mínimas; sem persistência de dados sensíveis; arquitetura transparente, testes e build reproduzíveis, README em português e inglês e demo apenas local. Não adicionar autenticação, histórico, exportação, exploração ou serviços externos. Uma entrega V1 exige quatro regras e recuperação real demonstradas, testes positivos/negativos/borda, identidade e privacidade validadas em Chrome, fontes e licenças verificadas. Resultados parciais informam limitações; não concluem a V1.

## Roadmap

V1.1: HTTP Security; V1.2: Session Security; V1.3: Advanced Intelligence. Headers e associação resposta–documento, cookies e associação aba/documento/store/partição, correlações e inferência generativa seguem bloqueados conforme os checkpoints históricos até evidência e aprovação aplicáveis. Nenhum resultado negativo anterior é convertido em aprovação.

## Aceitação bilíngue — V13, aprovada para planejamento

1. Inicialização usa en-US; seletor oferece en-US e pt-BR. A troca reexibe o mesmo resultado e estado em memória, sem novo gesto de análise, coleta, inferência ou execução do recuperador por causa do idioma.
2. Interface, findings, remediações, estados, severidades, duas confianças, mensagens, motivos de cobertura e limitações dos fluxos previstos têm traduções locais completas e semanticamente equivalentes; códigos e valores canônicos dos contratos permanecem inalterados.
3. Cada trecho OWASP traduzido corresponde ao texto original pelo ID, revisão e hash. O usuário pode consultar o original e reconhece qual conteúdo foi traduzido. Tradução ausente ou de outra revisão/hash recai para o original com indicação explícita, sem referência inventada.
4. Testes da V13 devem verificar completude dos dicionários tipados, troca de idioma sem nova análise nem mudança de resultado/ranking, tradução/original e fallback. Demonstração no Chrome deve cobrir ambos os idiomas e funcionamento offline.
5. V14 valida o pacote bilíngue final e suas atribuições/licenças; V12 continua obrigatória para publicação. V13 foi aprovada pela revisão humana; V14 foi aprovada pelo responsável com limitações documentadas.

## Expansão contextual SEC-006 — autorização e aceitação V11

Apenas para SEC-006, resolver o texto completo dos pais dos hits recuperados pelo vínculo de ID/fonte/revisão existente. Validar hash do corpus pai, referências e texto; deduplicar pais compartilhados e preservar os IDs dos filhos associados. Exibir contexto original separado dos trechos recuperados, com fonte/revisão/licença e sem score próprio. Não alterar consultas, embeddings, top 3, scores, rótulos ou outras regras. Contexto ausente/inválido não remove hits, findings ou recomendações determinísticas. Não confundir nota do produto com afirmação literal OWASP. Associação, integridade, existência, deduplicação, ranking e fallback devem ser exercitados em testes, com demonstração pertinente no Chrome. A expansão não melhora nem reavalia as métricas históricas. O parecer humano final aprovou V11 com a condição de manter o pai como contexto adicional, sem apresentá-lo como afirmação literal específica da OWASP sobre JWT em sessionStorage. V12 permanece obrigatória antes de publicar.

## Aditivo V1.0.1 — divulgação e consentimento explícito

Este aditivo pontual não altera as regras SEC-005/006/009/010, seus resultados, severidades, níveis de confiança, contratos do scanner ou recuperação semântica. O clique na ação da extensão abre o Side Panel, mas não inicia coleta. Antes de exibir o pedido de consentimento, o worker estabelece em memória um contexto mínimo e imutável, vinculado a request ID, tab ID, window ID, document ID, origem e instância vigente do service worker. Se a identidade confiável não puder ser estabelecida, o fluxo falha fechado.

O painel recebe somente o request ID e pode enviar apenas uma autorização explícita pela porta autenticada. O worker consome o pedido de uso único sincronamente antes de qualquer validação assíncrona; o painel não escolhe tab/documento. O worker revalida o contexto original antes e depois de operações assíncronas relevantes, sem substituir sua identidade. Mensagens concorrentes ou antigas, navegação (incluindo documento novo na mesma URL), troca de aba/janela, mudança de documento SPA ou fragmento conforme controles existentes, perda de conexão/permissão ou reinício do worker não autorizam coleta nem retomada automática. Consentimento não é persistido.

Antes do consentimento não há execução de coletores, leitura de storage/DOM/atributos de recursos ou recuperação semântica. Depois dele, permanecem os limites e a sanitização existentes. A divulgação bilíngue explica finalidade, storage, estruturas compatíveis com JWT, declarações de scripts/recursos, contexto mínimo, processamento local, comunicação interna sanitizada e ausência de transmissão externa; oferece política de privacidade e botão explícito. Fechar o painel não autoriza.

**Critérios de aceitação:** (1) clique na ação apenas abre o painel e cria a identidade mínima do pedido; (2) nenhuma chamada de coletor ou recuperação ocorre antes do consentimento; (3) somente autorização estrita, autenticada, vinculada ao request ID vigente e de uso único pode iniciar uma análise; (4) contexto alterado ou perdido falha fechado, inclusive recarregamento da mesma URL, navegação SPA/fragmento coberta pelos listeners existentes, troca de aba/janela, desconexão e reinício; (5) duplo clique, comandos concorrentes e pedido antigo não iniciam análises duplicadas; (6) reconexão não restaura autorização; (7) quatro permissões e comportamento do scanner/recuperação permanecem inalterados; (8) EN e PT-BR expõem divulgação acessível, responsiva, sem consentimento pré-selecionado ou persistente.
