# Plano de implementação — WebSentinelKit v1.1.0: regras HTTP

**Feature**: `002-incremental-security-rules` | **Data**: 2026-12-11 | **Spec**: [spec.md](spec.md)

**Estado**: Plano original executado; T001–T006 concluídas. O overlay existente com um chunk TLS e duas queries foi aprovado pelo responsável em 2026-12-11; rankings/embeddings históricos preservados. Ver [revisão humana](../../knowledge/v1.1/REVIEW.md). Preparação de release autorizada; publicação excluída.

## Resumo

Adicionar SEC-015 (envio de formulário HTTP em documento HTTPS) e SEC-002 (declaração efetivamente aplicável de `'unsafe-eval'` em CSP meta). Ampliar a avaliação ativa de quatro para seis regras, reutilizando o contexto/consentimento, projeção sanitizada, contratos Zod, motor determinístico, painel bilíngue e recuperação local existentes. Não coletar headers ou cookies, ampliar permissões, alterar a arquitetura ou modificar as quatro regras existentes.

## Contexto técnico

- **Linguagem e plataforma**: TypeScript estrito, extensão Chrome MV3/WXT, execução local no documento principal autorizado.
- **Dependências**: Zod, Vitest e Playwright já existentes. Nenhuma dependência nova prevista.
- **Persistência**: sem banco de dados ou persistência de análise; artefatos OWASP e vetores permanecem empacotados localmente.
- **Validação**: testes unitários/contratuais, typecheck, build e testes browser/Chrome existentes; TDD para cada coletor, regra e contrato novo.
- **Escopo**: somente duas regras novas, seus fatos sanitizados, cobertura, apresentação EN/PT-BR, referências e recuperação opcional. Sem tráfego ativo ou submissão de formulários.

## Verificação da constituição

| Princípio | Decisão do plano | Estado |
|---|---|---|
| SDD e TDD | Esta spec precede tarefas de implementação; novos comportamentos começam por testes RED | Conforme |
| Secure by Design | Interpretação CSP limitada a declarações meta e precedência definida; destinos são resolvidos sem submissão | Conforme |
| Privacy by Design | Sanitização no documento antes das mensagens; nenhum URL, valor de campo ou texto CSP bruto circula | Conforme |
| Local First e análise passiva | Execução determinística local, somente após consentimento atual; sem requisições ou backend | Conforme |
| Privilégio mínimo | Reutilizar permissões existentes, sem novos hosts ou permissões de manifesto | Conforme |
| Evidência e testes | Cobertura/limitações explícitas e testes positivos, negativos, borda e fronteiras | Conforme |
| Idiomas | Textos de findings, cobertura, recomendações e consentimento em en-US e pt-BR; código/testes em inglês | Conforme |
| Limite de release | Exatamente SEC-002 e SEC-015; manter SEC-005/006/009/010 | Conforme |

Nenhuma exceção constitucional ou arquitetural é proposta.

## Decisões de desenho

### SEC-015 — formulários

Adicionar coleta declarativa de formulários no mesmo `executeScript` e `documentId` já autorizados. Usar semântica de resolução HTML da ação do formulário e dos controles de envio aplicáveis com `formaction`, incluindo associação via atributo `form`. Emitir fatos mínimos tipados (esquema e tipo de ação); não reutilizar uma URL sanitizada parcial nem encaminhar o destino. Para documento HTTPS, qualquer destino HTTP observado produz `FAILED`, inclusive sob cobertura parcial; destino malformado reduz cobertura. Sem formulário aplicável: `NOT_APPLICABLE`; página não HTTPS: `NOT_APPLICABLE`; cobertura inconclusiva sem ocorrência: `NOT_EVALUATED`.

### SEC-002 — CSP em meta

Adicionar leitura local das declarações `<meta http-equiv="Content-Security-Policy">`, com resumo booleano/enum sanitizado por política e sem conteúdo `content`. Para compilação dinâmica, considerar `script-src`; usar `default-src` apenas se `script-src` estiver ausente; respeitar a primeira diretiva duplicada. Ignorar `script-src-elem`/`script-src-attr` para esta regra. Encontrar `'unsafe-eval'` aplicável em qualquer política meta gera finding de declaração potencialmente permissiva, não conclusão sobre a política final da página. Sem meta ou sem fonte-lista aplicável analisável: `NOT_EVALUATED`, nunca inferir ausência de CSP. Não observar cabeçalhos nem `Report-Only`.

### Contratos, scanner e interface

- Estender `src/contracts/scan.ts` com a fonte `form` e uma variante de evidência estrita para esquema/categoria de destino, pois o contrato atual não representa formulários. Reutilizar o resumo `meta` existente para CSP se sua validação estrita representar cada política sem ambiguidade.
- Ampliar `src/contracts/results.ts` e `src/security/scanner.ts` para exatamente seis avaliações ativas e adicionar a lógica determinística específica sem alterar precedência, IDs, estados ou classificações existentes.
- Estender recomendações, cobertura, divulgações de consentimento e dicionários EN/PT-BR. Apresentar somente esquema/categoria para formulário e resumo normalizado para CSP.
- Acrescentar testes de regressão que comparam resultados das quatro regras antigas com os mesmos fatos e confirmam ausência de URLs, valores e política bruta nas fronteiras.

## Referências OWASP e recuperação semântica

1. Manter a revisão/hashes das quatro fontes OWASP atuais. A Content Security Policy Cheat Sheet fixada já contém os tópicos de restrição de envios/`form-action`, diretivas CSP e o significado de `'unsafe-eval'`; revisar os chunks candidatos e a sustentação humana antes de congelar rótulos. Não acrescentar uma fonte só por conveniência nem alterar textos licenciados.
2. Preservar `knowledge/v1/corpus.json`, seus 193 vetores de chunks, quatro queries existentes, rankings e avaliações históricas. Não reexecutar chunking nem regenerar embeddings existentes.
3. Fixar duas queries canônicas (SEC-015 e SEC-002), seus rótulos de relevância e critérios antes de observar rankings. Usar os chunks CSP já indexados. Acrescentar somente os vetores das duas novas queries; copiar literalmente os quatro vetores de query atuais e os vetores de chunks existentes.
4. Confirmar que os top 3 e métricas congeladas para as quatro regras atuais permanecem idênticos. Avaliar Hit@3/Precision@3 para as duas queries novas e obter revisão humana de sustentação; retrieval indisponível mantém regra e remediação determinísticas.
5. Atualizar manifesto, validação estrita, testes e texto traduzido somente para os trechos novos que forem exibidos e aprovados. Vincular traduções por ID, fonte, revisão e hash; quando não houver tradução válida, usar o fallback original existente.
6. Verificar localmente o caminho de modelo fixado antes de criar os dois vetores de query. Se os arquivos verificados não estiverem disponíveis, solicitar autorização antes de novo download; não instalar dependência e não recalcular vetores de chunks.

## Arquivos e contratos potencialmente impactados

### Coleta, contratos e avaliação

- `entrypoints/background.ts` — incluir observações novas no fluxo existente de consentimento, identidade e sanitização.
- `src/collectors/forms.ts` (novo) e `src/collectors/meta-csp.ts` (novo) — snapshot declarativo e projeção mínima; reutilizar o caminho de execução serializada existente.
- `src/contracts/scan.ts` — fonte/evidência de formulário e resumo CSP meta, se necessário; `src/contracts/results.ts` — cardinalidade/lista ativa de seis regras.
- `src/security/forms.ts` (novo), `src/security/csp.ts` (novo) e `src/security/scanner.ts` — avaliadores determinísticos, IDs, cobertura e findings.
- `src/security/recommendations.ts` — textos estáticos e limitações das duas regras.

### Interface, idioma e knowledge

- `src/i18n/dictionaries.ts`, `src/i18n/owasp-pt.json` e `src/i18n/knowledge.ts` — textos EN/PT-BR, avisos e traduções rastreáveis.
- `src/sidepanel/results.tsx` e `src/sidepanel/related-knowledge.tsx` — apresentação sanitizada, apenas se os componentes atuais não cobrirem os novos fatos.
- `src/knowledge/retrieve.ts` e `src/knowledge/load.ts` — tipos/queries para seis IDs e validação dos artefatos incrementais.
- `knowledge/v1/relevance.json`, `evaluation.json`, `index.json` e `manifest.json` — somente adições de query/avaliação com baseline e vetores anteriores preservados.
- `scripts/evaluate-knowledge.mjs` e testes de knowledge — reproduzir avaliação, referências, igualdade do baseline e fallback.

### Testes relacionados

- `tests/collectors/forms.test.ts` e `tests/collectors/meta-csp.test.ts` (novos); `tests/collectors/injection.test.ts` e `tests/collectors/sanitization.test.ts`.
- `tests/contracts/scan-model.test.ts` e `tests/contracts/results.test.ts`.
- `tests/security/scanner.test.ts` e testes específicos dos avaliadores.
- `tests/sidepanel/results.test.tsx`, `tests/sidepanel/i18n.test.tsx` e testes de consentimento/protocolo pertinentes.
- `tests/knowledge/retrieve.test.ts`, `tests/knowledge/load.test.ts` e validação/reprodução do índice.
- `wxt.config.ts` e permissões do manifesto são invariantes de validação, não alvos previstos de edição.

## Limitações e riscos residuais

- A regra de formulários não observa submissões customizadas por JavaScript, o clique efetivamente realizado, valores, destino alterado após a fotografia ou bloqueios de outra política. Finding significa destino HTTP declarado, não vazamento confirmado.
- A regra CSP analisa conteúdo textual meta com escopo limitado; não calcula o resultado combinado com headers, políticas posteriores/anteriores, suporte do navegador ou código em execução. Parsing desconhecido é cobertura insuficiente.
- Avaliações negativas dependem de snapshot completo e limites declarados; ausência de evidência não é evidência de segurança.
- Métricas do recuperador avaliam os rótulos congelados e não substituem a revisão humana das referências.

## Bloqueios técnicos

Não há bloqueio para especificar ou iniciar a implementação determinística. Há uma dependência condicional para recuperação: os pesos do modelo não são distribuídos no repositório, e a criação de dois vetores de query exige acesso aos arquivos fixados e verificados. Primeiro confirmar se o caminho local autorizado ainda existe; se não existir, pausar somente a etapa de embedding e obter autorização para download. A avaliação OWASP das referências é gate de qualidade, não motivo para ampliar o escopo.

## Estrutura do repositório afetada

```text
src/
├── collectors/       # novas projeções locais de forms e CSP meta
├── contracts/        # evidência e seis avaliações
├── security/         # SEC-015, SEC-002 e recomendações
├── i18n/             # interface, divulgação e referências bilíngues
├── knowledge/        # queries/rule IDs, fallback e validação
└── sidepanel/        # apresentação dos findings sanitizados
entrypoints/background.ts
knowledge/v1/         # apenas queries e avaliação incrementais
scripts/              # avaliação congelada e reproduzível
 tests/               # TDD por coletor, contrato, regra, painel e knowledge
```

A implementação deve permanecer nos módulos existentes e nos dois coletores/avaliadores novos; nenhum backend, serviço, permissão ou subsistema paralelo é previsto.
