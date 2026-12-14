# Validação futura — v1.2.0

Este guia será executado somente depois de aprovada a implementação. Agora não instalar dependências, gerar vetores, baixar pesos ou rodar novos spikes. Pré-requisitos: ambiente Node 24/pnpm 11 e Chrome já usados pelo projeto, dependências existentes e baseline v1.1.0 preservada.

1. Em T001–T004, adicionar primeiro testes que falhem por comportamento ausente e registrar RED → GREEN. Cobrir a matriz de plan.md, limites de data-model.md, fronteiras de contracts/interfaces.md e seis regras anteriores. Fixtures usam dados sintéticos, nunca credenciais reais.
2. Em T005, congelar as duas queries e rótulos de research.md com hash antes de ranking; verificar pesos locais contra knowledge/model/provenance.json e disponibilidade do runtime existente. Se faltar, registrar bloqueio, sem download ou dependência nova. Gerar somente os dois vetores novos no overlay; reutilizar os 194 vetores de chunks e preservar rotas/artefatos antigos. Executar o avaliador incremental futuro e revisão humana; métricas ainda não foram medidas.
3. Executar os comandos existentes, após implementação:

```sh
pnpm typecheck
pnpm test
pnpm build
pnpm test:browser
```

A suite browser atual contém sete testes Chrome segundo a baseline informada. Ampliá-la para os novos cenários, preservando os antigos. Validar extensão carregada, consentimento aceito/recusado, navegação/reload/resultados tardios, oito avaliações e ambos os idiomas. As políticas/segredos de fixture devem ser sintéticos e os testes não devem explorar XSS, submeter formulários ou validar credenciais em serviço externo.

4. Capturar retornos injetados, mensagens, evidências/resultados, console/erros e texto do painel. Asserir ausência dos canários completos e de fragmentos marcados de CSP/nonce/hash, chaves e valores. Asserir que retrieval recebe só IDs, sem dados da página. Nenhuma chamada externa provocada pela extensão.
5. Comparar projeções semânticas das seis avaliações/findings antigos (status, severidade, confianças, razão/remediação e fatos legados), desconsiderando apenas os UUIDs/timestamps gerados. Comparar bytes dos artefatos antigos e igualdade exata dos vetores/top-3/ordem/scores; idiomas não alteram resultados.
6. Registrar em validation-t006.md os comandos/resultados reais, contagens, Chrome usado, canários/fronteiras cobertos, igualdade legada, métricas, responsável pela revisão e pendências. Conferir diff: sem permissões/dependências novas, versão ainda 1.1.0 neste escopo, sem commit/push/tag. Critérios não satisfeitos impedem aceitação; não registrá-los como aprovados por planejamento.

Aceitação exige T001–T006 concluídas, revisão humana de T005 e nenhuma regressão, exposição ou violação de governança. Este guia não autoriza implementação/publicação.
