# Especificação — WebSentinelKit v1.3.1 — User Experience Improvements

**Feature:** `006-analysis-user-experience` (identificador documental; nenhuma branch criada).
**Criada em:** 2026-12-28. **Estado:** planejamento aprovado e Ciclo 2 autorizado pelo responsável em 2026-12-28. T001–T006 concluídas; aceite visual humano aprovado pelo responsável em 2026-12-28 (“tudo aprovado”). Evidências em [validation-t006.md](validation-t006.md).
**Entrada:** melhorar exclusivamente o Side Panel, reduzindo rolagem e facilitando a interpretação dos resultados reais da v1.3.0.

## Cenários de usuário e testes

### US1 — Compreender a análise pelo Resumo (P1)

A pessoa usuária conclui uma análise autorizada e vê uma síntese antes dos textos completos.
**Prioridade:** principal ganho de interpretação e organização.
**Teste independente:** resultado válido sintético com dez avaliações, quatro estados e achados de severidades diferentes; conferir indicadores e lista sem nova coleta.

**Aceitação:**

1. Dada nova conclusão válida, selecionar Resumo e exibir total de verificações, quantidade de achados, distribuição de achados por severidade e contagens separadas de PASSED, FAILED, NOT_APPLICABLE e NOT_EVALUATED.
2. Dados estados mistos, os quatro contadores somam o total de avaliações. Somente PASSED entra na quantidade aprovada; a distribuição por severidade soma a quantidade de achados, não de verificações.
3. Dado resultado sem achados, mostrar zero, distribuição vazia e mensagem contextual, sem sugerir segurança comprovada nem ocultar verificações não avaliadas.
4. Ao ativar um achado, abrir Detalhes, limpar filtros que poderiam ocultá-lo, expandir somente sua verificação e levar foco ao respectivo cabeçalho.

### US2 — Investigar verificações em Detalhes (P1)

A pessoa usuária percorre cabeçalhos compactos e expande as verificações de interesse.
**Prioridade:** reduzir conteúdo inicial sem perder evidência ou orientação.
**Teste independente:** entrar em Detalhes e testar expansão individual/coletiva e filtros sem depender do clique no Resumo.

**Aceitação:**

1. Sem filtros, mostrar dez cards inicialmente recolhidos com ID, título e status; severidade somente quando houver achado associado.
2. Expandir exibe justificativa, cobertura, evidências sanitizadas existentes, confianças da evidência e do risco separadas, riscos potenciais, recomendações, limitações e referências semânticas quando aplicáveis. Sem achado, manter justificativa/cobertura sem inventar severidade ou risco.
3. Expandir/recolher todos atua somente nos visíveis. Ordenar primeiro verificações com achados por severidade decrescente e desempate estável por ID; sem achados ficam ao final por ID.
4. Filtros simultâneos por status e severidade mostram a interseção; nenhum resultado exibe mensagem e opção de limpar filtros. Indicadores do Resumo continuam globais.

### US3 — Navegar, trocar idioma e manter contexto (P1)

A pessoa usuária alterna abas, filtros e idioma preservando a investigação e a identidade da análise.
**Prioridade:** impedir repetição de trabalho e associação indevida de resultados.
**Teste independente:** interações no mesmo resultado, seguidas de nova análise e invalidação.

**Aceitação:**

1. Abas, filtros, expansão e idioma não iniciam análise/coleta nem repetem recuperação semântica. Expansão permanece ao alternar idioma e ao ocultar cards por filtro.
2. Nova análise válida concluída inicia Resumo, filtros limpos e todos os cards recolhidos. Atualização do mesmo resultado não reinicia a investigação.
3. Mudança de documento/aba/navegação/permissão/contexto mantém a invalidação atual. Retornos tardios e reconexão não restauram análise inválida. Em CONNECTION_LOST, o snapshot permitido pelo fluxo atual permanece explicitamente anterior e é descartado ao mudar contexto.
4. EN-US continua padrão; PT-BR traduz todos os controles novos. Trechos originais em inglês, proveniência e fallback continuam acessíveis.
5. Antes da autorização explícita, nenhuma interação inicia coleta ou recuperação. Pedido, divulgação e botão de consentimento mantêm comportamento atual.

### US4 — Operar um painel compacto e acessível (P2)

A pessoa usuária lê e opera o painel em 320px/420px, com teclado ou mouse.
**Prioridade:** tornar o ganho funcional utilizável nas larguras alvo.
**Teste independente:** ambos os idiomas/larguras, cards recolhidos/expandidos, textos longos e teclado.

**Aceitação:**

1. Manter logotipo original de binóculos, tema escuro e hierarquia compacta. Abas permanecem acessíveis durante rolagem.
2. Nas duas larguras, zero rolagem horizontal e uma rolagem vertical principal; textos longos quebram linha, sem áreas de rolagem aninhadas desnecessárias.
3. Abas, filtros, controles coletivos e accordions têm nomes acessíveis, operação por teclado e foco visível. Seleção/expansão é anunciada; status/severidade não dependem apenas de cor. Cabeçalho focado não fica encoberto pelas abas.
4. Contraste mínimo de 4,5:1 para texto comum e 3:1 para texto grande e indicadores visuais de controles/foco; validar também zoom de 200%.

### Casos de borda

- Sem achados, todas não avaliadas, quatro estados mistos e FAILED sob cobertura parcial: não inferir aprovação global.
- Empates, ordem de entrada diferente, idioma diferente e vários achados para a mesma regra em entrada aceita pelo contrato.
- Filtro vazio, controle coletivo sem visíveis, expansão oculta por filtro e link do Resumo cujo destino estava filtrado.
- Retrieval/tradução indisponíveis ou concluídos após desmontagem; preservar fallback e ignorar resposta tardia.
- Mesma URL com documento novo, novo scan no mesmo documento, replay do mesmo scan, interrupção e reconexão. URL/origem não definem identidade.
- IDs/referências/textos longos, todos os cards expandidos, zoom e foco no último card.

## Requisitos

### Requisitos funcionais

- **RF01 — Consentimento:** preservar integralmente autorização de uso único, coleta somente após consentimento, contratos, sanitização e mecanismos de segurança. Consumir apenas resultados já validados.
- **RF02 — Resumo / Overview:** após conclusão válida, exibir Resumo por padrão, totais reais, distribuição real por severidade, quatro contagens de status, gráfico compacto e lista navegável. NOT_APPLICABLE/NOT_EVALUATED não são aprovados; achados são riscos potenciais, não vulnerabilidades comprovadamente exploráveis.
- **RF03 — Detalhes / Details:** dez cards recolhidos inicialmente, ID/título/status/severidade aplicável, expansão individual/coletiva dos visíveis, conteúdo existente preservado, ordem determinística, filtros combinados e abertura exclusiva do card escolhido no Resumo.
- **RF04 — Estado:** navegação/filtros/expansão locais à análise, sem repetir coleta ou recuperação; idioma preserva expansão; nova conclusão válida reinicia estado; preservar invalidação e identificação explícita do snapshot anterior.
- **RF05 — Identidade e acessibilidade:** binóculos, tema escuro, hierarquia compacta, abas acessíveis durante rolagem, sem rolagem horizontal em 320px/420px, teclado, foco, contraste e accordions conforme US4.
- **RF06 — Internacionalização:** EN-US padrão/PT-BR alternativo; traduzir abas/filtros/indicadores/estados vazios/controles e preservar originais em inglês. Alterar traduções atuais somente quando necessário ao novo contexto.

### Restrições de escopo

Não adicionar regras, dependências (inclusive gráficos), permissões, hosts ou persistência. Não alterar motor, contratos de coleta/sanitização, corpus, embeddings, queries, scores ou rankings. Gráfico com CSS ou SVG nativo. Não mudar consentimento, refatorar fora do escopo ou modificar versão 1.3.0 nesta etapa. No Ciclo 1, somente SDD e análise foram autorizados, sem implementação. O responsável aprovou em 2026-12-28 o Ciclo 2: implementar T001–T005 e validar tecnicamente T006, inicialmente mantendo aceite visual humano pendente. O aceite visual foi concedido pelo responsável em 2026-12-28, encerrando T006. Permanecem vedados staging, commit, push, tag, pacote e publicação.

**Baseline obrigatória:** 10 regras; 483 testes existentes (474 Vitest + 9 Playwright); 194 chunks OWASP; 10 queries; 4 permissões; zero hosts; nenhuma dependência nova. Contagens de testes são evidência histórica da release, não execução neste ciclo.

### Entidades principais

- Resultado validado: avaliações, achados, evidências sanitizadas, cobertura e identidade existentes.
- Resumo: totais/distribuições derivados do resultado completo.
- Verificação de apresentação: avaliação associada aos achados/evidências sem mudar conteúdo.
- Estado de navegação: análise vigente, aba, filtros e cards expandidos, apenas em memória.

## Critérios de sucesso

- **SC-001:** contadores coincidem com o resultado em todos os cenários; soma dos quatro estados igual ao total de avaliações e soma das severidades igual ao total de achados.
- **SC-002:** sem filtros, dez cabeçalhos disponíveis e zero corpos abertos inicialmente; uma ativação de achado abre somente seu detalhe.
- **SC-003:** zero novas coletas e zero recuperações adicionais provocadas por abas/filtros/idioma/expansão; preservação e reset de estado conforme US3 em todos os cenários planejados.
- **SC-004:** quatro combinações de largura/idioma sem rolagem horizontal, abas acessíveis durante rolagem, operação completa por teclado e contraste conforme US4, inclusive zoom 200%.
- **SC-005:** preservar 483 testes e aprovar novos testes via TDD; manter dez regras, 194 chunks, dez queries, permissões, dependências e versão atual até autorização de release.
- **SC-006:** 100% dos textos novos nos dois idiomas; evidências, riscos potenciais, duas confianças, limites, proveniência e acesso ao original disponíveis inclusive com falha de recuperação/tradução.

## Premissas e decisões para aprovação

- Features 002/003/005 e release 1.3.0 compõem a baseline atual. O escopo histórico de quatro regras na constituição não é reaberto ou ampliado pela mudança de apresentação.
- O anexo acessível contém apenas texto; a imagem mencionada não foi disponibilizada. Organização proposta deriva dos requisitos/tema atual; comparação com a imagem não foi realizada. A referência continuou indisponível no aceite visual; nenhuma comparação com ela foi declarada.
- Gráfico representa severidade dos achados; quatro estados têm indicadores próprios. Não introduzir score global, percentagem de segurança ou severidade inexistente.
- Planejamento e implementação do Ciclo 2 aprovados pelo responsável. Aceite visual humano aprovado e T006 encerrada em 2026-12-28. Alteração de versão, pacote e publicação dependem de autorização posterior própria.

## Preparação da release — 2026-12-28

Após o encerramento de T001–T006 e o aceite visual humano, o responsável autorizou a preparação local da v1.3.1. A mudança de versão, documentação pública, gates finais e ZIP/checksum estão em [release-1.3.1.md](../../docs/validation/release-1.3.1.md). Essa autorização sucede as restrições de preparação dos ciclos anteriores; não autoriza staging, commit, push, tag ou publicação. O relatório de T006 e suas evidências de execução na versão 1.3.0 permanecem históricos e inalterados.
