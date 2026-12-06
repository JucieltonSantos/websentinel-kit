# Pesquisa e decisões técnicas — V1

A revisão aprovada adota quatro regras (SEC-005/006/009/010), quatro fontes OWASP e recuperação semântica real local, sem backend, banco de dados ou inferência generativa na V1. A pesquisa e planejamento anteriores estão na tag `v0.2.0-technical-validation`; relatórios experimentais e checkpoints permanecem históricos e inalterados.

**Estado atual:** V11 encerrada por GO humano; Constituição 3.1.0 aprovada. V12–V14 não iniciadas, com V12 obrigatória para publicar. As decisões e estados parciais abaixo permanecem históricos; o parecer final está ao fim deste documento e em `knowledge/REVIEW.md`.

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

## V10–V11 — derivação aprovada (2026-12-06)

Reaproveitamento puro das quatro fontes: Hit@3 100%, Precision@3 0,333, teto 0,417. Após aprovação explícita, divisão uniforme dos 102 pais em 193 chunks de até 180 tokens, sem sobreposição. Mesmo MiniLM/revisão e quatro vetores canônicos preservados, novos vetores reais offline. Rótulos herdados por seção congelados antes dos rankings; revisão humana permanece pendente. Novo Hit@3 100%, Precision@3 0,5833; alternativas 75%/0,50, com duas falhas SEC-010. Licença Apache-2.0 verificada em revisão posterior com os mesmos quatro blobs, sem declarar licença no card antigo. Recuperador usa Web Crypto, cosseno e registro de referências no Chrome; evidências, limites da instrumentação e reprodução em `knowledge/README.md`. Resultados negativos e artefatos antigos preservados. Nenhuma inferência generativa foi implementada.

## Revisão humana e decisão pontual SEC-006

Responsável aprovou SEC-005/009/010 e o teste Chrome, mas considerou insuficiente SEC-006. Nas quatro fontes fixadas, somente HTML5 menciona sessionStorage, imediatamente antes de alertas de XSS sobre “these objects”. O chunking divide a frase entre `html5-006-001` e `html5-006-002`. Contexto restaurado permite interpretação de Web Storage, mas não cria uma declaração explícita isolada sobre sessionStorage. As alternativas SEC-006 já avaliadas retornam as mesmas duas metades; mudar somente a consulta não resolve a sustentação textual. Proposta mínima: mostrar o contexto original dos pais dos hits de SEC-006, identificado separadamente, mantendo consultas, vetores e rankings. Nenhuma nova avaliação ou implementação foi executada. Critérios individuais propostos e limites estão em `knowledge/REVIEW.md`; dependem de aprovação.

## Internacionalização autorizada para planejamento

en-US padrão e pt-BR alternativo entram em V13, com dicionários TypeScript, traduções locais revisadas de trechos vinculadas a ID/revisão/hash, original acessível e fallback, atribuições preservadas e offline. Não se geram embeddings de tradução nem se altera recuperação por idioma. V14 inclui aceite bilíngue e registro da reconciliação da diretriz anterior de idioma; V12 segue obrigatória. Sem implementar i18n ou iniciar essas tarefas nesta revisão.

## Expansão contextual e emenda 3.1.0 — execução autorizada

A proposta de recuperar o texto original dos pais dos hits SEC-006 foi autorizada e implementada, sem vetor novo, novo ranking ou alterações nos artefatos congelados. O corpus pai existente fornece dois contextos deduplicados para os três hits; não se atribui score aos pais. A nota do produto distingue interpretação contextual de afirmação literal da fonte. V11 aguarda nova revisão humana; as três outras regras permanecem aprovadas e inalteradas.

Emenda constitucional 3.1.0 (MINOR): interface en-US padrão e pt-BR alternativo; código/identificadores/testes/commits em inglês, SDD em português e README bilíngue. A aprovação resolve a divergência documental anterior, sem modificar os demais princípios. Internacionalização segue apenas planejada para V13, aceite final V14, gate de segurança V12 preservado.

## GO humano final — encerramento V11

O responsável aprovou formalmente V11 e a Constituição 3.1.0. A expansão de SEC-006 oferece fundamentação suficiente para a V1 enquanto for contexto adicional explicitamente identificado, sem score ou alegação de afirmação literal específica da OWASP sobre JWT em sessionStorage. O parecer anterior de insuficiência, rótulos herdados, possíveis falsos positivos/negativos de relevância, rankings e métricas continuam preservados e não foram reclassificados. Não se afirma melhora quantitativa pela expansão. V12 segue obrigatória; V13 concentra internacionalização e V14 a validação bilíngue final. A arquitetura existente não foi alterada neste encerramento.
