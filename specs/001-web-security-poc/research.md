# Pesquisa e decisões técnicas — V1

A revisão aprovada adota quatro regras (SEC-005/006/009/010), quatro fontes OWASP e recuperação semântica real local, sem backend, banco de dados ou inferência generativa na V1. A pesquisa e planejamento anteriores estão na tag `v0.2.0-technical-validation`; relatórios experimentais e checkpoints permanecem históricos e inalterados.

## Evidências aproveitáveis e limites

- [Foundation](../../docs/checkpoints/foundation.md) e [SPIKE-001](../../docs/spikes/001-stack.md): stack aprovada para desenvolvimento; Side Panel manualmente observado, automação nativa e reprodução em outras máquinas não comprovadas.
- [SPIKE-004](../../docs/spikes/004-identity.md): documento principal e DOM/storage testados parcialmente com seleção e permissões instrumentadas. Revalidar remetente nativo, aba, documento e mudanças; ausência de snapshot atômico, ABA, suspensão natural e perda efetiva de autorização permanecem limites. A não utilização de headers não resolve automaticamente identidade global.
- [SPIKE-002](../../docs/spikes/002-http-headers.md) e [SPIKE-003](../../docs/spikes/003-cookies.md): resultados e falhas preservados; headers, vínculo HTTP–documento, cookies e seu contexto não integram a V1 e não são aprovados por adiamento.
- [SPIKE-005](../../docs/spikes/005-local-rag.md): embeddings MiniLM reais e índice local em Node; Hit@3 0,700 e Precision@3 0,267 em dez consultas, com SEC-001/005/006 sem relevante no top 3, 11 trechos truncados e execução no Chrome não demonstrada. `retrieve.mjs` usa `node:crypto`, valida consistência mas não autentica origem, e verificação de ID do chunk ocorre na avaliação posterior. O modelo e sua licença de distribuição permanecem sujeitos a auditoria. A geração foi real em recortes mas teve respostas inadequadas, timeout, referência não autorizada e privacidade/offline inconclusivos. Nada disso é aprovado retroativamente.

## Fontes e critérios

HTML5 Security oferece base para riscos de Web Storage; Third Party JavaScript Management descreve SRI; XSS Prevention contextualiza riscos sem provar XSS; Content Security Policy contém o trecho sobre upgrade de requisições inseguras, útil para SEC-009 sem afirmar que ocorreu. HTML5 isolada aborda mixed content apenas em contexto limitado. Fonte, revisão, licença CC BY-SA 4.0 e hash devem ser auditados. Alterar o subconjunto de fontes muda rankings e selo; o índice de cinco fontes não é evidência de qualidade do índice de quatro.

Fixar relevância antes da avaliação e não alterar rótulos após ranking. Nas quatro consultas canônicas: Hit@3 100%, Precision@3 média ≥ 0,50, revisão humana da fundamentação, referências válidas, execução real no Chrome, desempate determinístico, índice inválido seguro e documentação de proveniência, licença e reprodução. Registrar oito consultas alternativas como robustez complementar, sem gate. Sem regenerar embeddings ou baixar modelo nesta V01. Em caso de insuficiência futura, solicitar autorização apropriada antes de novo modelo/download ou experiência.

## Roadmap

V1.1 HTTP Security exige resolver vínculo de resposta e documento. V1.2 Session Security exige associação de aba/documento/store/partição, cobertura e permissões. V1.3 Advanced Intelligence exige correlações no mesmo contexto e demonstração de privacidade, referências, consentimento, qualidade e segurança da geração. Nenhum desses bloqueios foi removido.
