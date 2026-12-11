# Base de conhecimento — V10 e V11

## Overlay v1.1.0 — aprovado / approved

SEC-002 e SEC-015 usam `v1.1/index.json` unido aos 193 chunks da v1; o overlay contém somente um chunk TLS e duas queries. As quatro regras históricas continuam exclusivamente no índice v1. Nenhum vetor, query, modelo, ranking ou score histórico foi modificado. Rótulos congelados: Hit@3 100%, Precision@3 média 50% nas duas consultas novas. Aprovação e ressalvas qualitativas separadas em [v1.1/REVIEW.md](v1.1/REVIEW.md). Apenas duas queries não comprovam generalização. `node scripts/evaluate-knowledge-v1.1.mjs --check` verifica a avaliação sem gerar embeddings ou gravar arquivos.

SEC-002 and SEC-015 use the incremental index over the unchanged v1 base plus one TLS chunk/two fixed queries. Historical retrieval is unchanged. Official incremental Hit@3 is 100%; mean Precision@3 is 50% over only two queries. Human approval and complementary relevance are documented separately in [v1.1/REVIEW.md](v1.1/REVIEW.md); no generalization is claimed. The sections below retain the historical v1 record.

Estado atual: **V10 e V11 concluídas; GO humano final da expansão SEC-006 recebido; V12 e V13 aprovadas, progresso 14/14 (100%); V14 e V1 aprovadas com limitações documentadas**. O pai permanece contexto adicional, sem score próprio e sem alegação literal OWASP sobre JWT em sessionStorage. A aprovação atual consta em `REVIEW.md`; estados pendentes abaixo são históricos. O índice usado pela extensão está em `v1/`. A seção histórica abaixo registra a tentativa inicial de reaproveitamento, preservada sem alterações nos artefatos. Após aprovação explícita do responsável, foram executados novo chunking e download do mesmo modelo. Nenhuma dependência foi instalada.

## Baseline histórica — origem e reaproveitamento

Os artefatos de `spikes/005-local-rag/` são preservados byte a byte. O script `scripts/prepare-knowledge.mjs` verifica seus hashes registrados antes de produzir qualquer saída e confere novamente os originais ao final. O derivado retém **todos** os 102 chunks das quatro fontes aprovadas e exatamente seus vetores existentes, sem seleção manual por regra. A fonte Session Management foi excluída por estar fora do escopo aprovado. IDs, seções, revisões, texto, hashes de chunks e parâmetros dos embeddings são mantidos.

Fonte: OWASP Cheat Sheet Series, revisão `f9bd7a92563e79f8e2e5c5da727ca0929fe4cd89`. As quatro fontes são HTML5 Security, Cross Site Scripting Prevention, Third Party Javascript Management e Content Security Policy. Seus arquivos Markdown locais foram comparados com os hashes do corpus original; as URLs versionadas estão em `corpus.json` e `manifest.json`. Não houve atualização das fontes para versões recentes.

Embeddings históricos: `Xenova/all-MiniLM-L6-v2`, revisão declarada `b93c588d2682bc2c3ced0fae8a50f3f48004185a`, Transformers.js 4.3.2, ONNX CPU q8, mean pooling, normalização, 384 dimensões e tokenizer com truncamento em 512 tokens. O índice derivado ocupa **869.092 bytes**. O manifesto registra hashes dos artefatos de origem, fontes, corpus, índice e licença, além dos hashes históricos dos quatro arquivos do modelo. Hashes confirmam consistência com os artefatos locais; não autenticam por si só a origem externa.

Os pesos não estão mais no diretório temporário ou no cache padrão anteriormente usado. Os vetores podem ser reutilizados sem os pesos, mas novas consultas e novo chunking exigem embeddings adicionais. Nenhuma alternativa recebeu vetor inventado ou obtido de outro ruleId.

## Relevância e avaliação congeladas

`relevance.json` foi gravado antes da primeira avaliação deste derivado e fixado por SHA-256 `a84b481234e58d21d6fb3af99bc331cc1f773086ddd51bbc513ef94ce2a58825`. Foram mantidas as quatro consultas canônicas e os pares fonte/seção de `spikes/005-local-rag/relevance.json`, intersectados com as quatro fontes permitidas. Os rótulos Session Management excluídos ficam registrados. Nenhum rótulo foi acrescentado ou ampliado depois de observar os rankings.

Os rótulos herdados são uma baseline reproduzível, não revisão humana de fundamentação. Em particular, a pertinência de Web Messaging para SEC-009 já era uma ressalva histórica e permanece como tal. Não houve reclassificação desse rótulo para favorecer ou esconder resultados. Oito consultas alternativas foram definidas antes da avaliação e estão registradas, mas sua avaliação está pendente por falta dos respectivos embeddings.

Recuperação: varredura de todos os vetores retidos, produto escalar de vetores normalizados (equivalente ao cosseno dentro da tolerância numérica), top 3 e desempate por chunk ID, reutilizando o recuperador do spike exclusivamente como ferramenta de build. Revisões e existência de todos os IDs são conferidas contra o corpus antes da avaliação. Esse código usa Node.js e **não** foi incorporado ao runtime Chrome.

| Regra | Top 3 efetivamente recuperado | Hit@3 | Precision@3 |
|---|---|---|---|
| SEC-005 | third-party-js-002; html5-006; third-party-js-010 | 1 | 0,333 |
| SEC-006 | third-party-js-002; html5-006; third-party-js-010 | 1 | 0,333 |
| SEC-009 | csp-033; csp-012; csp-001 | 1 | 0,333 |
| SEC-010 | third-party-js-015; third-party-js-010; third-party-js-004 | 1 | 0,333 |

Hit@3 médio: **100%**. Precision@3 média: **0,333**, inferior a **0,50**. `evaluation.json` contém scores, referências, seções, textos integrais dos trechos efetivamente recuperados e as decisões de relevância herdadas para revisão humana, ainda pendente.

Há apenas 1, 1, 2 e 1 chunks rotulados relevantes por regra, respectivamente. Portanto o teto da Precision@3 média com este corpus e estes rótulos é `(1 + 1 + 2 + 1) / 12 = 0,417`. Mesmo uma ordenação ideal não alcançaria 0,50. Ajustar somente consultas ou embeddings de consulta não resolveria essa limitação. Os misses históricos de SEC-005/006 no corpus de cinco fontes permanecem negativos; o Hit positivo do derivado é uma nova medição em outro conjunto de fontes.

## Proposta histórica — posteriormente aprovada

1. Preservar a baseline atual e seus hashes. Manter quatro fontes, quatro consultas canônicas e os limiares aprovados.
2. Dividir **uniformemente todo o corpus** em blocos menores por parágrafos, com seções identificadas e limite de aproximadamente 150–200 tokens, sem escolher somente trechos relevantes nem duplicar textos para aumentar métricas. Manter referência ao chunk pai e IDs derivados estáveis.
3. Antes dos novos rankings, fixar a versão do procedimento e os rótulos dos novos chunks pela sustentação direta do conteúdo; a herança da seção não substitui revisão do texto. A revisão humana de fundamentação permanece obrigatória.
4. Com autorização, baixar novamente apenas os quatro arquivos da mesma revisão do MiniLM para diretório temporário, verificar os hashes e a licença/proveniência da revisão, e reutilizar Transformers.js 4.3.2 já instalado no spike. Volume histórico: **23.685.047 bytes**, dos quais 22.972.370 bytes são pesos ONNX quantizados. Não instalar dependências, não distribuir pesos e desabilitar modelos remotos durante a geração.
5. Gerar embeddings dos chunks derivados e das oito consultas alternativas, reutilizar os quatro vetores canônicos quando compatíveis com os mesmos parâmetros, e repetir a avaliação sem promessa antecipada de aprovação.

O novo recorte é uma proposta, não um experimento executado. A integração e demonstração de V11 no Chrome ficam pendentes deste gate, da auditoria aplicável e da revisão humana.

## Licenças e atribuição

Textos OWASP: OWASP Cheat Sheet Series contributors, **CC-BY-SA-4.0**, com [licença copiada](sources/LICENSE.md). Cada fonte mantém URL e revisão no manifesto. Os chunks preservam o texto original; o corpus derivado é um subconjunto com exclusão de uma fonte, e esse fato deve acompanhar sua atribuição. Código do projeto segue a licença do repositório; a licença do código não substitui a licença dos textos.

Modelo: o relatório histórico registra Apache-2.0 na página corrente, mas não confirmação conclusiva da licença na revisão fixada. Os pesos ausentes não foram auditados novamente. As consultas de metadados dessa revisão não puderam ser verificadas pela ferramenta de navegação nesta sessão. Portanto a auditoria está **pendente** e não há aprovação de distribuição por esta preparação.

## Reprodução

```bash
node scripts/prepare-knowledge.mjs
node scripts/prepare-knowledge.mjs --check
```

O primeiro comando recria somente os derivados em `knowledge/`; o segundo compara os bytes reproduzidos com os arquivos existentes, sem regravá-los. Ambos retornam **código 2** quando a integridade/reprodução é válida, mas o gate de qualidade não é atendido. Erros de integridade/procedência também interrompem o processo, com erro explícito. Não tratar o código 2 como aprovação da recuperação. O gate continua bloqueado mesmo que os testes de integridade dos artefatos passem.

## Derivado atual — em uso e aprovado

O responsável aprovou explicitamente novo chunking e download do mesmo modelo. Todos os 102 chunks pais foram divididos uniformemente em **193 chunks**, sem sobreposição, por parágrafos e espaços, até **180 tokens incluindo o título**. IDs preservam o pai, por exemplo `html5-006-002`. Nenhum trecho foi selecionado manualmente para o runtime. O corpus foi fixado por SHA-256 `f8c82aeff7d83fdcce816ee75a723c2bed2ed389cfb855e8bde0c5fa11070150` e os rótulos por `814b1d9676ae9dd6aeaef34dc9c7e32ee7491d51c8c9cc6c54fff5d3d1289ac2`, antes de gerar os novos embeddings e rankings.

Os rótulos aplicam uniformemente a relevância histórica de fonte/seção aos filhos. Esse critério é grosseiro: não confirma sustentação direta de cada trecho. Nenhum rótulo foi ajustado após observar rankings; a revisão humana dos textos era **PENDING** na avaliação congelada; o GO final, com ressalvas preservadas, está em `REVIEW.md`. As métricas abaixo medem os rótulos congelados, não substituem esse aceite.

Foram baixados **23.685.047 bytes** para `/tmp/websentinel-v10-model`, com autorização: quatro arquivos da revisão MiniLM original. SHA-256 de todos os arquivos, Git blob dos arquivos pequenos e SHA-256 LFS dos pesos foram verificados. A revisão antiga não declara licença no model card. A revisão `751bff37182d3f1213fa05d7196b954e230abad9` declara Apache-2.0 e publica exatamente os mesmos quatro blobs. Evidências em [model/provenance.json](model/provenance.json), model card e licença copiados; não se declara uma licença inexistente no card antigo. Pesos não são distribuídos na extensão. A auditoria global do pacote permanece na V14.

Transformers.js **4.3.2**, já instalado no spike, ONNX CPU q8, mean pooling, normalização e 384 dimensões. Geração com modelos remotos desabilitados. Os quatro vetores canônicos foram reaproveitados exatamente; 193 vetores de chunks e oito alternativas foram calculados. O limite de 180 evita o truncamento histórico em 512 tokens.

Índice atual: **1.726.771 bytes**, SHA-256 `2214a995c819fa95e9d88f5f155c1687711414698b662903223dfabdd5ecee18`. Fontes e consultas canônicas não mudaram.

| Regra | Top 3, na ordem recuperada | Hit@3 | Precision@3 |
|---|---|---|---|
| SEC-005 | html5-006-002; html5-006-001; third-party-js-002-001 | 1 | 0,667 |
| SEC-006 | third-party-js-002-001; html5-006-002; html5-006-001 | 1 | 0,667 |
| SEC-009 | csp-033-001; xss-015-001; csp-012-001 | 1 | 0,333 |
| SEC-010 | third-party-js-015-001; third-party-js-004-004; third-party-js-015-002 | 1 | 0,667 |

Médias canônicas: **Hit@3 100%; Precision@3 0,5833**. Oito alternativas: Hit@3 médio **75%**, Precision@3 média **0,50**. As duas alternativas SEC-010 têm Hit@3 zero; preservadas como falhas complementares, sem ajuste posterior. Resultados completos, scores, textos efetivamente recuperados e referências: [v1/evaluation.json](v1/evaluation.json). Um roteiro legível para revisão está em [REVIEW.md](REVIEW.md).

## Runtime e fallback

`src/knowledge/retrieve.ts` implementa cosseno, top 3 e desempate ASCII por ID; usa Web Crypto e Zod, sem API exclusiva de Node. Confere hash integral contra o manifesto empacotado, fonte/revisão/chunk pai/ID/seção/hash contra o registro de referências, 384 dimensões, finitude e normalização. Esse manifesto é uma âncora do próprio pacote; hashes não autenticam um pacote integralmente adulterado.

`load.ts` busca exclusivamente o JSON empacotado e recebe apenas um ruleId. Não recebe página, URL, storage nem token. O painel mostra textos e referências reais, com escape React, separadamente da recomendação determinística; cosseno não é confiança do finding. Uma falha mantém scanner e remediação determinística disponíveis. Não há inferência, download de modelo, backend ou consulta livre no runtime.

## Reprodução do derivado atual

O build normal usa os artefatos pré-computados e não baixa nem executa modelos. Para regenerar, use Node 24 e a instalação **já existente** de Transformers.js 4.3.2 no spike. Não instalar dependências nem baixar novamente sem autorização. O script de download é uma operação manual separada, nunca chamado pelo build/runtime:

```bash
python3 scripts/download-embedding-model.py --destination /tmp/websentinel-v10-model --allow-download
WSK_EMBEDDING_MODEL_PATH=/tmp/websentinel-v10-model node scripts/chunk-knowledge.mjs
WSK_EMBEDDING_MODEL_PATH=/tmp/websentinel-v10-model node scripts/embed-knowledge.mjs
node scripts/evaluate-knowledge.mjs --check
pnpm test
pnpm typecheck
pnpm build
pnpm test:browser
```

O primeiro passo valida metadados fixados e hashes antes de usar os arquivos. Chunking não executa rankings; embeddings recusam corpus/rótulos diferentes dos congelados. O avaliador usa o mesmo recuperador TypeScript do navegador. `--check` reproduz a avaliação sem gravar arquivos. Regeneração de floats depende também do runtime ONNX/plataforma registrados; qualquer mudança de bytes requer nova revisão do manifesto, sem substituir silenciosamente hashes históricos. A reprodução da baseline anterior continua retornando código 2 por falha de qualidade, independentemente do sucesso do derivado atual.

## Validação e pendências

Testes unitários e de integração verificam integridade, cosseno, ordenação, desempate, vetores inválidos, referências, fallback e preservação do resultado (177 aprovados no incremento anterior). Nesta revisão, foi repetido **somente** o teste pendente: `pnpm exec playwright test tests/browser/extension.test.ts`, aprovado. A extensão compilada exibiu quatro findings e 12 trechos; o teste comparou os 12 textos integrais, IDs, scores exibidos, URLs e revisões com a avaliação real salva.

A observação anterior por eventos Playwright retornou zero eventos JSON; Resource Timing também ficou vazio. A asserção atual observa o fetch nativo sem substituir seus dados, verifica uma leitura local, status 200 e hash da resposta igual ao manifesto. A causa interna de omissão desses eventos no Chrome/Playwright não foi determinada; não se abriu outro spike. Detalhes e asserção em [REVIEW.md](REVIEW.md). A ação é instrumentada via CDP e o documento do painel é renderizado fora do widget nativo; não constitui prova de gesto humano ou dos cenários V12.

O responsável aprovou as métricas quantitativas. A análise técnica de fundamentação identificou ressalvas nos rótulos herdados de SEC-006, um possível falso negativo em SEC-010 e rótulos Web Messaging fora dos hits de SEC-009. As divergências e seus impactos hipotéticos estão separadamente em [REVIEW.md](REVIEW.md), sem alterar os rótulos congelados nem os critérios. Fontes, índice e notices distribuídos foram novamente conferidos por hashes/comparação de bytes, sem regeneração. O roteiro manual continua em [demo/README.md](../demo/README.md).

**V11 encerrada por GO humano final**, com contexto SEC-006 separado da citação literal e divergências históricas preservadas. V12 continua obrigatória para publicação, sem início neste incremento.

## Histórico — parecer parcial e proposta SEC-006 antes da expansão

Responsável aprovou as métricas, SEC-005/009/010 e o teste Chrome; considerou insuficiente SEC-006. O exame das quatro fontes fixadas identificou a frase de XSS dividida entre dois chunks e contexto adjacente de sessionStorage, mas nenhuma declaração literal específica e inequívoca sobre sua exposição a JavaScript. A proposta mínima é exibir contexto original dos pais dos hits SEC-006 separadamente, sem mudar vetores, consultas, rótulos, rankings ou as três outras regras, para novo parecer humano. Se essa interpretação contextual não bastar, será necessária autorização adicional para fundamentação fora da revisão atual. Detalhes e critérios individuais propostos para eventual avaliação futura: [REVIEW.md](REVIEW.md). Nada dessa proposta foi implementado; V11 permanece aberta.

## Expansão contextual SEC-006 — implementada após autorização

`src/knowledge/context.ts` resolve os pais usando o registro filho–pai congelado e `knowledge/corpus.json` original (119.263 bytes, SHA-256 `f9262ce8321466ac9a990db164f34782cec7d98cb6eb8dc9d569d80b27a167ba`). O corpus é empacotado como um segundo JSON local; seu hash esperado vem do manifesto da baseline, sem alterar o manifesto ou o índice. Fontes, revisões, IDs e hashes de texto são verificados. Não há seleção manual de um pai para promover ao ranking.

Somente SEC-006 carrega esse corpus. Os três hits resolvem para dois pais em ordem de primeira ocorrência: `third-party-js-002` e `html5-006`. O pai HTML5 aparece uma vez, associado aos dois filhos, e ambos os contextos preservam texto integral e atribuição. São apresentados separadamente e sem score. Falha na expansão informa indisponibilidade, preservando os hits e a recomendação determinística; as outras regras não recebem expansão. O hash do índice, embeddings, consultas, rankings e rótulos permanece intacto. Não se declara melhora de métricas históricas.

TDD: 17 falhas comportamentais antes da implementação; suíte final 193 testes em 22 arquivos aprovada, typecheck e build aprovados. O teste pertinente da extensão compilada no Chrome foi aprovado, conferindo 12 hits, dois pais integrais/deduplicados e as duas respostas locais com seus hashes. A validação é instrumentada, não o gate V12. Contextos completos e limites estão em [REVIEW.md](REVIEW.md), aguardando revisão humana final da V11. Não houve modelo, download ou dependência nova.

## Artefatos mantidos e necessidade para versionamento

- `sources/`: quatro fontes fixadas e licença, necessárias para proveniência, atribuição, auditoria e reprodução, sem atualizar revisão.
- Corpus/índice/rótulos/avaliação/manifesto na raiz: baseline negativa preservada, parâmetros e vetores canônicos reutilizados, evidências de origem e testes de reprodução. O corpus pai também é usado pelo runtime de contexto SEC-006. A baseline não é distribuída como outro índice de runtime.
- `v1/`: índice/manifesto efetivamente consumidos pelo painel, corpus de geração e referências, gold congelado, vetores das oito alternativas e avaliação reproduzível. Nenhum arquivo é peso de modelo; vetores pré-computados são parte funcional aprovada.
- `model/`: somente model card, licença e proveniência/hashes, sem pesos. Sustentam a auditoria da geração e a atribuição do pacote.
- README/ATTRIBUTION/REVIEW/VALIDATION: respectivamente procedimento, atribuição, parecer humano e evidências/verificações. Papéis distintos; não foi criado documento redundante de transição.

Nenhum artefato histórico foi removido. Não regenerar arquivos congelados só para mudar `PENDING`: a aprovação humana atual é registrada em `REVIEW.md`. A documentação de retomada aponta para estes arquivos e para o SDD existente; os pesos não são necessários para build, testes normais ou uso da extensão. V12, V13 e V14 foram aprovadas pelo responsável, com os aceites e limites em `tasks.md`.
