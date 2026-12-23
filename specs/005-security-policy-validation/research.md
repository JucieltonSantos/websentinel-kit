# Pesquisa e decisões — Security Policy Validation

**Data:** 2026-12-18. **Viabilidade:** GO técnico para planejamento DOM; planejamento aprovado e T001–T004 autorizadas em 2026-12-18. Pesquisa original documental, sem spikes ou geração de vetores; resultados funcionais posteriores em validation-t006.md.

## Contexto e catálogo

Constituição 3.1.0, specs 001/002/003, contratos atuais scan/results, coletores resources/meta-csp, scanner e relatório release-1.2.0 reaproveitados. O responsável aprovou o NO-GO de headers; [004/research.md](../004-http-security-headers/research.md) permanece byte a byte intacto, como registro original. Não reabrir SPIKE-002/004.

Catálogo operacional: src/contracts/scan.ts (enum SEC-001–010, SEC-013/014/015), src/security/scanner.ts (oito ativos), src/security/recommendations.ts e specs anteriores. Catálogo histórico na tag v0.2.0-technical-validation, spec 001: SEC-001–010. Busca por SEC-011/012/016/017 não encontrou atribuições anteriores. Propor os primeiros livres: **SEC-011 — CSP Ineffective Frame Ancestors**; **SEC-012 — Invalid Subresource Integrity**. A atribuição SEC-011/012 foi aprovada e integrada ao catálogo funcional em T001–T004.

## Fontes e decisões

| Referência | Uso e limite |
|---|---|
| [W3C CSP3, 2026-12-08, §§2.2.1/3.3/6.4.2](https://www.w3.org/TR/2026/WD-CSP3-20261208/) | Parsing por diretivas, normalização e exclusão de frame-ancestors em meta; não demonstra política HTTP da página. |
| [WHATWG HTML — CSP state](https://html.spec.whatwg.org/multipage/semantics.html#attr-meta-http-equiv-content-security-policy) | Meta passa uma política serializada ao parser; remove frame-ancestors. Não aplicar parsing de lista de headers à vírgula no conteúdo meta. |
| [MDN frame-ancestors](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Security-Policy/frame-ancestors) | Corrobora canal não suportado e diferença de frame-src; leitura complementar solicitada, sem substituir a norma. |
| [W3C SRI2, 2026-03-20, §§3.2–3.5](https://www.w3.org/TR/2026/WD-sri-2-20260320/) | Algoritmos SHA, parsing tolerante por item, opções e seleção da força. Sintaxe declarativa não equivale a verificação do recurso. Working Draft, não Recommendation final. |
| [SRI Editor’s Draft](https://w3c.github.io/webappsec-subresource-integrity/) | Consultado para conferir gramática e regras de opções; não oferece garantia de interoperabilidade de toda representação. |
| [Infra — Base64](https://infra.spec.whatwg.org/#forgiving-base64-decode) | Decode tolerante admite padding omitido e descarta bits residuais; não impor reencoding canônico como critério adicional. |
| [MDN SRI](https://developer.mozilla.org/en-US/docs/Web/Security/Defenses/Subresource_Integrity) | Explica múltiplos digests/força e CORS. CORS e correspondência de conteúdo ficam fora da regra. |
| [Chromium — SubresourceIntegrity](https://raw.githubusercontent.com/chromium/chromium/main/third_party/blink/renderer/platform/loader/subresource_integrity.cc) | Revisão estática: ParseAttributeAlgorithm aceita aliases sha-256/384/512; ParseDigest normaliza Base64URL; opções são ignoradas. Há caminho ed25519, fora deste perfil. Branch main é móvel e não prova o Chrome instalado. Não houve investigação de headers nem execução de CDP. |
| [OWASP CSP](https://cheatsheetseries.owasp.org/cheatsheets/Content_Security_Policy_Cheat_Sheet.html) e [Third Party JS](https://cheatsheetseries.owasp.org/cheatsheets/Third_Party_Javascript_Management_Cheat_Sheet.html) | Fundamentam remediação: canal HTTP correto e manutenção de metadados SRI. Usar revisões locais congeladas na recuperação, sem atualizar fontes a partir da web. |

**Decisão:** detectar apenas erros declarativos comprovados. **Motivo:** as observações DOM pertencem ao documento autorizado e dispensam correlação de rede. **Alternativas rejeitadas:** substring em CSP, regex de comprimento Base64 isolada, falhar toda lista por um token, conferir digest remoto ou inferir proteção efetiva.

A gramática SRI admite Base64URL, mas o algoritmo publicado de comparação textual e a normalização de navegadores têm diferenças; o perfil do plano aceita equivalentes estruturais e não promete equivalência de execução. Aliases reconhecidos pelo Chrome não geram alerta por simples não canonicidade. Construção cuja compatibilidade não puder ser determinada recebe UNKNOWN. Nem hash fraco válido junto de um forte malformado sustenta afirmação de que o recurso passaria no navegador.

## Corpus existente e protocolo semântico

194 chunks = 193 de knowledge/v1/corpus.json + um TLS em knowledge/v1.1/corpus.json. Leitura textual, sem observar rankings novos:

- SEC-011: csp-014-002 (limite da meta), csp-026-001 (diretiva ignorada em meta), csp-034-001 (configuração do header).
- SEC-012: third-party-js-015-001 (declaração SHA-384), third-party-js-015-002 (manutenção/atualização e CORS). Sustentam remediação, não especificam todos os detalhes de decoding/comprimento; esses vêm das referências normativas. Não atribuir à OWASP a validação de cada detalhe do parser.

Queries exatas no plano. Protocolo prévio: relevante somente quando o próprio chunk explica o erro de canal/remediação de frame-ancestors (SEC-011), ou declarar/manter SRI válido para scripts de terceiros (SEC-012). Contexto genérico de XSS/terceiros e somente ausência de SRI não bastam. Rótulos candidatos: os três IDs de SEC-011 e os dois de SEC-012 acima; demais negativos por padrão, sujeitos à conferência textual integral e congelamento com hash ANTES de vetores/rankings em T005. Não revisar rótulos depois de ver scores.

Não há lacuna textual comprovada para a remediação proposta: prever zero chunks e zero vetores de chunks novos. T005 deve verificar suficiência humana, fixar relevância, medir Hit@3 = 1 por regra e Precision@3 média ≥ 0,5, registrar precisão individual e top-3 com origem/revisão/hash. Três hits da mesma seção não são três fontes independentes. Falha bloqueia aceitação sem reotimização retrospectiva; chunk/fonte novo depende de lacuna textual e aprovação.

## Riscos e pendências

IDs, limites, classificações e perfil tolerante aprovados pelo responsável em 2026-12-18. Interoperabilidade SRI, fronteiras reais, gesto nativo e privacidade serão validados nas seis tarefas; resultados posteriores e limites registrados em validation-t006.md. Pesos/runtime offline não foram conferidos: falta futura bloqueia geração de queries, sem download ou nova dependência implícitos. Revisão humana semântica segue obrigatória; recuperação não modifica findings. Não há bloqueio técnico demonstrado para as duas regras DOM.
