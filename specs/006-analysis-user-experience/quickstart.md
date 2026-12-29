# Guia de validação futura — UX do Side Panel

**Estado:** roteiro aprovado; execução técnica do Ciclo 2 registrada em [validation-t006.md](validation-t006.md). Aceite visual humano aprovado pelo responsável em 2026-12-28; T006 encerrada. Usar Node 24, pnpm 11.1.2, dependências e Chrome já instalados; não instalar dependências/navegadores. Campos em [data-model.md](data-model.md), interação em [contracts/presentation.md](contracts/presentation.md).

## TDD e verificação automatizada

1. Escrever cenários relevantes em inglês nos arquivos de tests/sidepanel e tests/browser previstos no plano. Primeiro registrar falha funcional esperada (red); implementar o mínimo e registrar green. Não alterar timeouts, retries ou assertivas de segurança para obter verde.
2. Executar testes dirigidos conforme tarefa: `pnpm exec vitest run tests/sidepanel/presentation.test.ts tests/sidepanel/presentation-state.test.ts`; para markup, arquivos overview/rule-details/results/i18n. Interações reais no novo tests/browser/analysis-experience.test.ts, usando o mesmo padrão de instalação da extensão dos testes existentes.
3. Após integração aprovada: `pnpm test`, `pnpm typecheck`, `pnpm build`, `pnpm test:browser --trace on`, `node scripts/evaluate-knowledge-v1.3.mjs --check` e `git diff --check`. Execuções efetivas estão no relatório de validação; neste ambiente o pnpm existente foi invocado por `COREPACK_ENABLE_NETWORK=0 corepack pnpm`, sem download. Build local serve aos testes Chrome e mantém versão 1.3.0; não gerar ZIP nem publicar.
4. Preservar os 474 cenários Vitest + 9 Playwright históricos e aprovar novos. Registrar primeira execução, falhas, ambiente e eventuais reexecuções separadas. Chrome intermitente não é evidência de correção por retry.

## Matriz de aceitação

| Cenário | Resultado esperado / observação |
|---|---|
| Misto: 3 PASSED, 3 FAILED, 2 NOT_APPLICABLE, 2 NOT_EVALUATED; achados reais associados | Dez verificações, somas corretas, severidades contadas pelos achados; nenhum estado desconhecido vira aprovado |
| Zero achados e todas NOT_EVALUATED | Zero/estado neutro; sem divisão por zero, score de segurança ou mensagem de aprovação |
| Dez positivas em demo/ten-rules.html | Resumo padrão, dez cards recolhidos em Detalhes, MEDIUM antes de LOW; desempate por ID |
| Cards individuais/coletivos e filtro sem resultado | Interseção correta, controles apenas dos visíveis, limpar filtros sem perder expansão oculta |
| Clique em achado antes filtrado | Detalhes, filtros ALL, somente alvo aberto e foco em summary visível |
| Troca EN/PT, abas e filtros durante/depois de retrieval | Expansão preservada e zero incremento em coleta/avaliação/getRelatedKnowledge por interação, medido após estabilização |
| Indisponibilidade de retrieval/tradução | Finding e recomendação determinística permanecem; inglês original/fallback/proveniência mantidos |
| Novo scan e replay do mesmo scan | Novo scan válido reinicia estado; mesmo scan não reinicia; COMPLETE rejeitado não restaura |
| Reload mesma URL, SPA/fragmento, mudança/fechamento de aba, perda de permissão e worker | Invalidação existente preservada, sem resultado antigo atribuído ao documento novo; snapshot CONNECTION_LOST explicitamente anterior |
| Antes de consentir, duplo clique e autorização antiga | Zero coleta/retrieval antes de consentir; uma autorização vigente de uso único, sem duplicação |
| EN/PT × 320/420px e zoom 200% | document.scrollWidth <= clientWidth, nenhuma rolagem aninhada nova, sticky/foco visíveis; legendas e status sem dependência exclusiva de cor |
| Teclado/contraste | Tab/setas/Home/End nas abas, Enter/Espaço nos accordions, filtros/bulk/links operáveis; texto 4,5:1 e texto grande/controles/foco 3:1 |

Usar fixture válida do contrato e padrões de testes existentes, sem enfraquecer schemas nem alterar fixtures históricas de scanner para ajustar a UI. Instrumentar chamadas no contexto de teste, sem telemetria, logs de dados reais ou mudanças no worker. Imagem de referência ausente: comparar requisitos/tema atual; revisão visual adicional quando a referência estiver disponível.

## Integridade e evidência

Comparar bytes contra baseline anterior à implementação: src/contracts, src/collectors, src/security, src/knowledge, knowledge, entrypoints/background.ts, src/i18n/owasp-pt.json, ícones, package.json, lockfile e wxt.config.ts. Confirmar dez regras/194 chunks/dez queries/quatro permissões/zero hosts. Testes de apresentação podem mudar seletores e abrir cards, mas não remover cenários/assertivas herdadas.

Registrar em validation-t006.md: resultados reais, contagens históricas versus novas, capturas EN/PT nas duas larguras, medidas de overflow/contraste, foco, contadores, fallback, invalidação e riscos residuais. Revalidar se a imagem se tornar acessível. Prontidão técnica não autoriza bump, pacote, staging, commit, push, tag ou publicação.
