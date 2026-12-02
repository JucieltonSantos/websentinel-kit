# Plano de implementação — WebSentinelKit V1

**Estado:** V01 aprovada e concluída; escopo aprovado pela Constitution 3.0.0. A tag `v0.2.0-technical-validation` preserva o plano anterior. Foundation e decisões experimentais continuam válidas nos limites dos checkpoints.

## Arquitetura

Extensão Chrome MV3 com WXT, React, TypeScript strict, Tailwind, Zod e Vitest. O usuário inicia análise no Side Panel; o background confirma aba e documento principal; o coletor examina DOM e storage e projeta fatos sanitizados na origem. Funções puras produzem avaliações determinísticas SEC-005, SEC-006, SEC-009 e SEC-010. O painel apresenta cobertura, findings e fallback determinístico. Uma base JSON de quatro fontes OWASP usa vetores pré-computados e similaridade no navegador, sem backend, banco de dados, banco vetorial, geração de embeddings durante scan ou framework adicional de RAG.

`activeTab` requer gesto da extensão; permissões devem ser as mínimas demonstradas para a operação, sem host amplo obrigatório. O manifesto definitivo existente não foi alterado nesta reconciliação. Identidade de aba, frame e documento deve ser confirmada com metadados nativos e revalidada; navegação inesperada, perda essencial de autorização, reinício ou contexto incerto interrompem com segurança. Informar cobertura insuficiente; não presumir snapshot atômico ou ausência de mudanças ABA. O vínculo resposta HTTP–documento fica adiado, não resolvido.

Sem coleta de headers ou cookies, correlações ou runtime generativo na V1. As decisões históricas D03/D05/D06/D09–D12 e seus bloqueios permanecem aplicáveis às capacidades futuras. As regras usam a precedência de RF-004 e não inferem segurança por evidência ausente. Links e referências são validados; modelos não acessam dados sensíveis.

## Recuperação e avaliação

Usar HTML5 Security, XSS Prevention, Third Party JavaScript Management e Content Security Policy, com licença, revisão, hash e procedência. CSP contribui para Mixed Content; não inferir carregamento ou upgrade efetivo. Índice experimental em Node é ponto de partida, não comprovação em Chrome nem autenticidade. Os resultados anteriores de SEC-005/006 tiveram misses e não são aprovados retroativamente.

Critérios previamente definidos: quatro consultas canônicas fixas, Hit@3 100%, Precision@3 média ≥ 0,50, revisão humana da fundamentação, desempate determinístico, validação de referência e falha segura para índice inválido, execução real em Chrome e documentação de proveniência, licença e reprodução. Oito consultas alternativas complementares são registradas sem bloquear a V1. Critérios de relevância devem ser fixados antes da avaliação e não alterados após os rankings.

## Estratégia de entrega

V01–V05 primeiro finding funcional; V06–V09 scanner de quatro regras; V10–V11 recuperação semântica; V12–V14 entrega. Dependências e critérios constam em [tasks.md](tasks.md). Priorizar SDD, TDD, funções puras, incrementos pequenos e permissões mínimas. Testes unitários não provam isolamento ou privacidade em Chrome; validar navegação, perda de identidade, canários e execução real. A geração local está adiada e não é requisito da V1.
