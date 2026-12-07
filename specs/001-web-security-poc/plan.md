# Plano de implementação — WebSentinelKit V1

**Estado:** V01 aprovada e concluída; escopo aprovado pela Constitution 3.0.0 e emenda de idioma 3.1.0 aprovada. A tag `v0.2.0-technical-validation` preserva o plano anterior. Foundation e decisões experimentais continuam válidas nos limites dos checkpoints.

## Arquitetura

Extensão Chrome MV3 com WXT, React, TypeScript strict, Tailwind, Zod e Vitest. O usuário inicia análise no Side Panel; o background confirma aba e documento principal; o coletor examina DOM e storage e projeta fatos sanitizados na origem. Funções puras produzem avaliações determinísticas SEC-005, SEC-006, SEC-009 e SEC-010. O painel apresenta cobertura, findings e fallback determinístico. Uma base JSON de quatro fontes OWASP usa vetores pré-computados e similaridade no navegador, sem backend, banco de dados, banco vetorial, geração de embeddings durante scan ou framework adicional de RAG.

`activeTab` requer gesto da extensão; permissões devem ser as mínimas demonstradas para a operação, sem host amplo obrigatório. O manifesto definitivo existente não foi alterado nesta reconciliação. Identidade de aba, frame e documento deve ser confirmada com metadados nativos e revalidada; navegação inesperada, perda essencial de autorização, reinício ou contexto incerto interrompem com segurança. Informar cobertura insuficiente; não presumir snapshot atômico ou ausência de mudanças ABA. O vínculo resposta HTTP–documento fica adiado, não resolvido.

Sem coleta de headers ou cookies, correlações ou runtime generativo na V1. As decisões históricas D03/D05/D06/D09–D12 e seus bloqueios permanecem aplicáveis às capacidades futuras. As regras usam a precedência de RF-004 e não inferem segurança por evidência ausente. Links e referências são validados; modelos não acessam dados sensíveis.

## Recuperação e avaliação

Usar HTML5 Security, XSS Prevention, Third Party JavaScript Management e Content Security Policy, com licença, revisão, hash e procedência. CSP contribui para Mixed Content; não inferir carregamento ou upgrade efetivo. Índice experimental em Node é ponto de partida, não comprovação em Chrome nem autenticidade. Os resultados anteriores de SEC-005/006 tiveram misses e não são aprovados retroativamente.

Critérios previamente definidos: quatro consultas canônicas fixas, Hit@3 100%, Precision@3 média ≥ 0,50, revisão humana da fundamentação, desempate determinístico, validação de referência e falha segura para índice inválido, execução real em Chrome e documentação de proveniência, licença e reprodução. Oito consultas alternativas complementares são registradas sem bloquear a V1. Critérios de relevância devem ser fixados antes da avaliação e não alterados após os rankings.

## Estratégia de entrega

V01–V05 primeiro finding funcional; V06–V09 scanner de quatro regras; V10–V11 recuperação semântica; V12–V14 entrega. Dependências e critérios constam em [tasks.md](tasks.md). Priorizar SDD, TDD, funções puras, incrementos pequenos e permissões mínimas. Testes unitários não provam isolamento ou privacidade em Chrome; validar navegação, perda de identidade, canários e execução real. A geração local está adiada e não é requisito da V1.

## Incremento 2 — execução V06–V09

Reutilizar um coletor serializável de storage com seleção explícita de área; nenhuma chave ou parte do valor sai do documento. O coletor de recursos retorna somente esquema HTTP(S), relação de origem, presença de SRI para scripts e estado `REFERENCED`; não lê corpos, conteúdos de iframes nem efetua requisições. Resolve referências contra `document.baseURI`, compara origem com `location.origin` e exclui links de navegação. CSS e `srcset` não são expandidos e reduzem a cobertura de recursos; cobertura de scripts é independente. Limites: 1000 entradas por área, 500 referências em 1000 elementos. Não presumir cobertura além dessa fotografia declarativa.

O background injeta as três coletas no mesmo `documentId` nativo autorizado, valida todos os resultados e revalida o documento após a coleta. O motor puro usa evidências sanitizadas e coberturas por regra para produzir o `ScanResult` final com exatamente quatro avaliações. Estados de andamento continuam sendo metadados de interface; a representação parcial de resultado do incremento 1 é removida. Recomendações são textos locais com referências OWASP estáticas verificadas, identificadas como tal, sem índice, chunks ou recuperação semântica. O resultado não é persistido.

A demonstração controlada HTTP/HTTPS e o procedimento manual estão em [demo/README.md](../../demo/README.md). Testes funcionais dos coletores em Chrome não substituem a validação nativa da extensão ou o gate integrado V12.

## Recuperação local — incremento 3

V10 prepara `knowledge/v1/` a partir do SPIKE-005 preservado; V11 recupera somente por ruleId no painel. JSON pré-computado, MiniLM q8 384 dimensões, cosseno, top 3 e desempate por ID; manifesto empacotado fixa índice e registro de referências. Web Crypto e Zod validam antes do uso, sem APIs Node no runtime. Não há entrada de página nem inferência. A seção Related knowledge distingue os trechos da remediação determinística, mantida no fallback. Métricas automáticas atingidas e revisão humana final aprovada: V11 encerrada, incluindo a expansão SEC-006 como contexto adicional, sem atribuir à OWASP afirmação literal específica sobre JWT em sessionStorage. Fonte, download autorizado, reprodução e falhas históricas: `knowledge/README.md`. Permissões preservadas; V12 continua gate obrigatório.

## Internacionalização — planejamento aprovado para V13

Decisão explícita do responsável: en-US padrão e pt-BR alternativo, mantendo 14 tarefas. A emenda constitucional 3.1.0 formaliza essa ampliação da diretriz anterior, preservando en-US padrão, código/identificadores/testes/commits em inglês, documentação SDD em português e README bilíngue. A divergência textual de idioma foi reconciliada; implementação da interface permanece na V13 e validação final na V14. Nenhum outro princípio foi alterado.

Usar dicionários locais tipados em TypeScript, com chaves comuns e completude conferida pelo compilador; um seletor simples controla apenas a apresentação do painel. Não introduzir biblioteca de i18n, serviço de tradução, LLM, dependência ou permissão. Não exigir persistência de preferência nem histórico; en-US é o padrão de uma nova sessão do painel. Trocar idioma preserva o resultado e o ciclo de autorização existentes, sem nova análise, coleta ou chamada de recuperação por causa do idioma.

Traduzir a apresentação de interface, findings, recomendações, estados, severidades, confianças, motivos de cobertura, mensagens e limites. Identificadores de regras, enums, fatos e contratos canônicos não são traduzidos ou reescritos. Traduções de trechos OWASP são textos locais revisados, vinculados a fonte/revisão/chunk/hash, sem vetor próprio. Exibir indicação de tradução e acesso ao texto original; inconsistência ou ausência retorna o original com indicação. Links versionados e atribuições/licenças acompanham ambos; traduções são adaptações sob a licença aplicável ao texto OWASP, não tornam os textos MIT.

A língua não entra na API de recuperação, não muda a consulta canônica e não afeta scores ou ordenação. V13 deve testar completude, estados normais/erro/interrupção, troca sem análise ou alteração do resultado, traduções/original/fallback e offline. V14 deve conferir ambos os idiomas no pacote final, rastreabilidade/licenças e decisão de governança de idioma. V12 continua gate de segurança obrigatório. O planejamento acima foi implementado na V13; V12 foi aprovada com limitações e V13 foi aprovada pela revisão humana. V14 foi aprovada pelo responsável com limitações documentadas.

## SEC-006 — expansão contextual autorizada na V11

Parecer humano: SEC-005/009/010 e teste Chrome aprovados; fundamentação de SEC-006 insuficiente. A expansão proposta foi aprovada para implementação. `src/knowledge/context.ts` resolve os pais de todos os hits SEC-006 a partir do registro de referências do índice existente e do corpus pai preservado em `knowledge/corpus.json`. O hash esperado vem do manifesto original, sem regravá-lo. Todo o corpus pai é empacotado como JSON local (119.263 bytes); apenas os pais dos hits são exibidos. Não há escolha manual de resultados.

`load.ts` carrega o corpus somente para SEC-006, confere integridade/existência/vínculos e deduplica por ID do pai em ordem de primeira ocorrência. Pais contêm texto original e IDs dos filhos, sem score. UI identifica separadamente trechos e contexto, com atribuição, revisão e link; notas do produto ficam fora das citações. Falha de contexto mantém hits e remediação determinística. As outras regras retornam o mesmo estado de recuperação anterior, sem expansão. Índices, vetores, consultas, rankings e rótulos históricos permanecem intactos. A revisão humana final aprovou a fundamentação contextual para V1 sob essa distinção; V11 está encerrada. A demonstração funcional e esse aceite não concluem V12 nem autorizam publicação.

## Estado para continuidade

V01–V14 concluídas, 14/14 (100%). Constitution 3.1.0 e V13 aprovadas pelo responsável. V14 e o pacote 1.0.0 foram aprovados pelo responsável em 2026-12-07, com limitações documentadas. Rotas de retomada e procedimentos estão em `tasks.md`, `quickstart.md`, `demo/README.md` e nos documentos existentes de `knowledge/`; não criar plano paralelo ou reexecutar spikes históricos.

## Aditivo de manutenção V1.0.1 — gate de consentimento

Manter o fluxo de privacidade separado da implementação do scanner: a ação da barra estabelece uma identidade mínima do documento e abre a divulgação; somente o comando `AUTHORIZE_SCAN` autenticado, contendo request ID e sem alvo fornecido pelo painel, autoriza o consumo único do pedido em memória. Validar a identidade original antes e depois de esperas assíncronas; invalidar em navegação, mudança de aba/janela, perda de conexão/permissão ou reinício do worker. Não persistir consentimento. Não alterar permissões, contratos do scanner, regras, resultados, embeddings ou ranking.

Escopo de validação: testes unitários/integrados simulados para ausência de coleta pré-consentimento, identidade, mensagens repetidas/concorrentes/obsoletas, invalidação e reconexão; testes Playwright no Chrome instalado para consentimento visível e funcionamento EN/PT com fixture sintética. Registrar separadamente aquilo que depende de APIs simuladas e o que foi exercitado no navegador real; não atribuir cobertura nativa a cenários simulados. A política bilíngue é fonte única em `PRIVACY.md`, consumida pelo GitHub Pages via permalink `/privacy/`; disponibilidade do site e aprovação no Dashboard são gates externos.


## Estado atual — V12 e V13

V12 aprovada pelo responsável com as limitações inconclusivas descritas em tasks.md; 14/14 tarefas concluídas. V13 foi aprovada pelo responsável em 2026-12-07; V14 foi aprovada pelo responsável com limitações documentadas. A preferência de idioma é mantida em memória, com en-US no início de cada sessão do painel, conforme a decisão de planejamento acima; não persistir resultados nem dados da página.


## V14 — preparação da release 1.0.0

Validar o mesmo escopo aprovado e preservar o aceite e os riscos residuais da V12. A inspeção do pacote identificou sondagem e compilação dinâmica no Zod 4.6.7; a correção de build em wxt.config.ts mantém apenas o interpretador e rejeita compilação dinâmica. O ajuste é específico da versão fixada e falha se as estruturas esperadas mudarem. A regressão verifica o JavaScript efetivamente gerado. Módulos renderizados, licenças, conteúdo, hashes e reprodução no mesmo ambiente são conferidos na seção V14 de knowledge/VALIDATION.md. V14 e V1 aprovadas pelo responsável em 2026-12-07. Versão 1.0.0 preparada; nenhuma publicação ou operação de versionamento Git foi executada.
