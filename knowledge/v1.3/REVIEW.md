# Revisão humana — recuperação Security Policy Validation

**humanReview: APPROVED**. **Decisão: APPROVED WITH DOCUMENTED LIMITATIONS**. Revisão explícita pelo responsável pelo projeto em **2026-12-23**; nome pessoal não informado. T005 aprovada e preparação da versão 1.3.0 autorizada; encerramento T006 registrado na validação final. Publicação não autorizada.

## Protocolo e resultado

Queries e rótulos congelados antes de embeddings/ranking em [relevance.json](relevance.json), SHA-256 `8c708b4b9923aab2c233445d00077a1fb43ab475ae8704fc21f060b18c347d80`. [freeze.json](freeze.json) preserva 39 arquivos históricos e 21 traduções. Primeira execução registrada em [evaluation.json](evaluation.json); reprodução somente com `--check`. Nenhuma otimização posterior, rótulo alterado, novo chunk ou fonte.

| Regra | Hit@3 | Precision@3 |
|---|---:|---:|
| SEC-011 | 1 (100%) | 2/3 (66,67%) |
| SEC-012 | 1 (100%) | 1/3 (33,33%) |
| Média | 100% | 50% |

Mínimos técnicos atingidos no primeiro ranking: Hit@3 = 1 por regra e Precision@3 média ≥ 0,5. Precision individual SEC-012 é baixa; dois hits são CSP, não SRI. Score não comprova relevância ou validade normativa. Não há três fontes independentes por query.

O corpus sustenta a remediação, mas não cobre a gramática completa de SRI, algoritmos/decoding/comprimentos ou a distinção formal entre candidatos estruturais e correspondência de conteúdo. Esses critérios determinísticos vêm das referências normativas do [research.md](../../specs/005-security-policy-validation/research.md); não são atribuídos aos hits OWASP. Nenhuma nova fonte/chunk adicionada. Ampliar a fundamentação recuperada exige aprovação prévia; não é necessário para reproduzir este ranking.

Modelo/pipeline: MiniLM `Xenova/all-MiniLM-L6-v2`, revisão `b93c588d2682bc2c3ced0fae8a50f3f48004185a`, Transformers.js 4.3.2, q8/CPU, mean/normalize, truncation/512, 384 dimensões. Quatro arquivos (23.685.047 bytes) ausentes localmente foram baixados com autorização explícita em 2026-12-18 e SHA-256 conferido contra [provenance.json](../model/provenance.json); geração subsequente offline de somente dois vetores de query, zero de chunks. Pesos/runtime não integram build. Oito rankings/scores e 194 chunks/vetores preservados.

## SEC-011 — CSP Ineffective Frame Ancestors

**Query canônica exata:**

`Why is frame-ancestors ignored in CSP meta tags, and how should it be delivered in the Content-Security-Policy response header?`

**Positivos congelados:** `csp-014-002`, `csp-026-001`, `csp-034-001`. Todos os demais IDs negativos.

Limite da meta, diretiva ignorada nesse canal e exemplos específicos de framing no header. csp-032-002 é exemplo genérico de política; csp-014-001 só ensina a declarar meta; csp-009-001 dá contexto de ataque, sem resolver entrega. Não constituem suporte específico pelo protocolo.

### Top 1 — csp-014-001

- Score cosseno integral: `0.6154024532972625`.
- Relevância congelada: **NÃO RELEVANTE**. Não relevante pelo protocolo: ensina a declarar meta, mas não explica o limite de frame-ancestors. Não recomendar meta como correção desta regra.
- Origem: `csp` · Content Security Policy · seção `3. Content-Security-Policy Meta Tag`.
- Revisão: `f9bd7a92563e79f8e2e5c5da727ca0929fe4cd89`; SHA-256 do texto: `0b24e99c415706af4c99f973e5c80b9e69f36f262bb8064f2e14d878d47047bc`.
- Referência congelada: [Content Security Policy](https://github.com/OWASP/CheatSheetSeries/blob/f9bd7a92563e79f8e2e5c5da727ca0929fe4cd89/cheatsheets/Content_Security_Policy_Cheat_Sheet.md). Licença CC-BY-SA-4.0; OWASP Cheat Sheet Series contributors.

**Texto original integral, sem correção editorial:**

````text
Sometimes you cannot use the Content-Security-Policy header if you are, e.g., Deploying your HTML files in a CDN where the headers are out of your control.

In this case, you can still use CSP by specifying a `http-equiv` meta tag in the HTML markup, like so:

```html
<meta http-equiv="Content-Security-Policy" content="...">
```
````

**Adaptação PT-BR integral (mesmo ID/revisão/hash de origem):**

````text
Às vezes você não pode usar o header Content-Security-Policy, por exemplo, ao publicar arquivos HTML em uma CDN na qual os headers estão fora do seu controle.

Nesse caso, ainda pode usar CSP especificando uma meta tag `http-equiv` na marcação HTML, assim:

```html
<meta http-equiv="Content-Security-Policy" content="...">
```
````

### Top 2 — csp-034-001

- Score cosseno integral: `0.5827663976282251`.
- Relevância congelada: **RELEVANTE**. Relevante: exemplos específicos de frame-ancestors via header para controlar framing. Não prova headers nem proteção da página analisada.
- Origem: `csp` · Content Security Policy · seção `Preventing framing attacks (clickjacking, cross-site leaks)`.
- Revisão: `f9bd7a92563e79f8e2e5c5da727ca0929fe4cd89`; SHA-256 do texto: `425f3f833d2b24a51c8d6c5bb814870fde1bae38630f22c12f51a59a29f4aaa4`.
- Referência congelada: [Content Security Policy](https://github.com/OWASP/CheatSheetSeries/blob/f9bd7a92563e79f8e2e5c5da727ca0929fe4cd89/cheatsheets/Content_Security_Policy_Cheat_Sheet.md). Licença CC-BY-SA-4.0; OWASP Cheat Sheet Series contributors.

**Texto original integral, sem correção editorial:**

````text
- To prevent all framing of your content use:
    - `Content-Security-Policy: frame-ancestors 'none';`
- To allow for the site itself, use:
    - `Content-Security-Policy: frame-ancestors 'self';`
- To allow for trusted domain, do the following:
    - `Content-Security-Policy: frame-ancestors trusted.com;`
````

**Adaptação PT-BR integral (mesmo ID/revisão/hash de origem):**

````text
- Para impedir todo framing do seu conteúdo, use:
    - `Content-Security-Policy: frame-ancestors 'none';`
- Para permitir o próprio site, use:
    - `Content-Security-Policy: frame-ancestors 'self';`
- Para permitir um domínio confiável, faça o seguinte:
    - `Content-Security-Policy: frame-ancestors trusted.com;`
````

### Top 3 — csp-014-002

- Score cosseno integral: `0.5669157460119473`.
- Relevância congelada: **RELEVANTE**. Relevante: explicita indisponibilidade de proteções de framing na entrega por meta. Ler no contexto da seção de meta.
- Origem: `csp` · Content Security Policy · seção `3. Content-Security-Policy Meta Tag`.
- Revisão: `f9bd7a92563e79f8e2e5c5da727ca0929fe4cd89`; SHA-256 do texto: `b2feb55aba8034e1984a5a32295391a956100fe30796d36d612104b3c3ffc00b`.
- Referência congelada: [Content Security Policy](https://github.com/OWASP/CheatSheetSeries/blob/f9bd7a92563e79f8e2e5c5da727ca0929fe4cd89/cheatsheets/Content_Security_Policy_Cheat_Sheet.md). Licença CC-BY-SA-4.0; OWASP Cheat Sheet Series contributors.

**Texto original integral, sem correção editorial:**

````text
Almost everything is still supported, including full XSS defenses. However, you will not be able to use [framing protections](https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Content-Security-Policy/frame-ancestors), [sandboxing](https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Content-Security-Policy/sandbox), or a [CSP violation logging endpoint](https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Content-Security-Policy/report-to).
````

**Adaptação PT-BR integral (mesmo ID/revisão/hash de origem):**

````text
Quase tudo continua sendo suportado, incluindo defesas completas contra XSS. Porém, você não poderá usar [proteções contra framing](https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Content-Security-Policy/frame-ancestors), [sandboxing](https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Content-Security-Policy/sandbox) ou um [endpoint de registro de violações CSP](https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Content-Security-Policy/report-to).
````

### Recomendação determinística vigente

**en-US**

- `title`: CSP Ineffective Frame Ancestors
- `risk`: A frame-ancestors directive is declared in a CSP meta element, a delivery mechanism that does not support this directive. Other framing defenses have not been evaluated.
- `evidence`: A complete frame-ancestors directive name was observed in a CSP meta declaration.
- `action`: Configure frame-ancestors in the Content-Security-Policy HTTP response header on the server, with the intended allowed ancestors. A meta element cannot deliver this directive.
- `limitation`: Only current DOM declarations are inspected. This does not establish missing clickjacking protection, HTTP header presence or effective framing defenses.

**pt-BR**

- `title`: Frame Ancestors ineficaz em CSP meta
- `risk`: Uma diretiva frame-ancestors está declarada em meta CSP, um mecanismo de entrega que não suporta essa diretiva. Outras defesas contra framing não foram avaliadas.
- `evidence`: Um nome completo da diretiva frame-ancestors foi observado em uma declaração CSP meta.
- `action`: Configure frame-ancestors no header HTTP Content-Security-Policy do servidor, com os ancestrais permitidos pretendidos. Uma meta tag não pode entregar essa diretiva.
- `limitation`: Somente declarações atuais do DOM são inspecionadas. Isso não comprova ausência de proteção contra clickjacking, presença de headers HTTP ou defesas efetivas contra framing.

Classificação preservada: MEDIUM; evidência HIGH; risco LOW.

## SEC-012 — Invalid Subresource Integrity

**Query canônica exata:**

`How should valid SHA-256, SHA-384, or SHA-512 integrity metadata be declared and maintained for third-party scripts?`

**Positivos congelados:** `third-party-js-015-001`, `third-party-js-015-002`. Todos os demais IDs negativos.

Declaração de metadados com exemplo SHA-384 e manutenção diante de mudanças. Não documentam todos os algoritmos, decoding ou comprimentos; normas do research fundamentam o parser. Contexto genérico de SRI e referência isolada não bastam.

### Top 1 — csp-020-001

- Score cosseno integral: `0.5503386892964599`.
- Relevância congelada: **NÃO RELEVANTE**. Não relevante: hash em script-src CSP de scripts inline; não descreve metadados SRI nem sua validação.
- Origem: `csp` · Content Security Policy · seção `Hashes`.
- Revisão: `f9bd7a92563e79f8e2e5c5da727ca0929fe4cd89`; SHA-256 do texto: `e4cef4046d99ab5d647d328a430332decbb4cca4c5001ab344426567f764e9e1`.
- Referência congelada: [Content Security Policy](https://github.com/OWASP/CheatSheetSeries/blob/f9bd7a92563e79f8e2e5c5da727ca0929fe4cd89/cheatsheets/Content_Security_Policy_Cheat_Sheet.md). Licença CC-BY-SA-4.0; OWASP Cheat Sheet Series contributors.

**Texto original integral, sem correção editorial:**

````text
When inline scripts are required, the `script-src 'hash_algo-hash'` is another option for allowing only specific scripts to execute.

```text
Content-Security-Policy: script-src 'sha256-V2kaaafImTjn8RQTWZmF4IfGfQ7Qsqsw9GWaFjzFNPg='
```

To get the hash, look at Google Chrome developer tools for violations like this:
````

**Adaptação PT-BR integral (mesmo ID/revisão/hash de origem):**

````text
Quando scripts inline são necessários, `script-src 'hash_algo-hash'` é outra opção para permitir a execução apenas de scripts específicos.

```text
Content-Security-Policy: script-src 'sha256-V2kaaafImTjn8RQTWZmF4IfGfQ7Qsqsw9GWaFjzFNPg='
```

Para obter o hash, veja nas ferramentas de desenvolvedor do Google Chrome violações como esta:
````

### Top 2 — csp-031-001

- Score cosseno integral: `0.5060799423684684`.
- Relevância congelada: **NÃO RELEVANTE**. Não relevante: exemplo de CSP strict-dynamic com hash inline; não é declaração integrity de script externo.
- Origem: `csp` · Content Security Policy · seção `Hash-based Strict Policy`.
- Revisão: `f9bd7a92563e79f8e2e5c5da727ca0929fe4cd89`; SHA-256 do texto: `6ccd43bdb415fde7f7c2de8aef3403b05994c581ee9484b9478f87f2b734b3d6`.
- Referência congelada: [Content Security Policy](https://github.com/OWASP/CheatSheetSeries/blob/f9bd7a92563e79f8e2e5c5da727ca0929fe4cd89/cheatsheets/Content_Security_Policy_Cheat_Sheet.md). Licença CC-BY-SA-4.0; OWASP Cheat Sheet Series contributors.

**Texto original integral, sem correção editorial:**

````text
```text
Content-Security-Policy:
  script-src 'sha256-{HASHED_INLINE_SCRIPT}' 'strict-dynamic';
  object-src 'none';
  base-uri 'none';
```
````

**Adaptação PT-BR integral (mesmo ID/revisão/hash de origem):**

````text
```text
Content-Security-Policy:
  script-src 'sha256-{HASHED_INLINE_SCRIPT}' 'strict-dynamic';
  object-src 'none';
  base-uri 'none';
```
````

### Top 3 — third-party-js-015-001

- Score cosseno integral: `0.43244509055058117`.
- Relevância congelada: **RELEVANTE**. Relevante para remediação: explica declaração de metadados SRI de conteúdo revisado e exemplo SHA-384. Não especifica todos os algoritmos/decoding/comprimentos e não demonstra correspondência do recurso observado.
- Origem: `third-party-js` · Third Party Javascript Management · seção `Subresource Integrity`.
- Revisão: `f9bd7a92563e79f8e2e5c5da727ca0929fe4cd89`; SHA-256 do texto: `ed375ba2d4f37cec949fbebfa18d4683edba4779d78b9490b25aa64ddca13184`.
- Referência congelada: [Third Party Javascript Management](https://github.com/OWASP/CheatSheetSeries/blob/f9bd7a92563e79f8e2e5c5da727ca0929fe4cd89/cheatsheets/Third_Party_Javascript_Management_Cheat_Sheet.md). Licença CC-BY-SA-4.0; OWASP Cheat Sheet Series contributors.

**Texto original integral, sem correção editorial:**

````text
[Subresource Integrity](https://www.w3.org/TR/SRI/) will ensure that only the code that has been reviewed is executed. The developer generates integrity metadata for the vendor JavaScript, and adds it to the script element like this:

```javascript
<script src="https://analytics.vendor.com/v1.1/script.js"
   integrity="sha384-MBO5IDfYaE6c6Aao94oZrIOiC7CGiSNE64QUbHNPhzk8Xhm0djE6QqTpL0HzTUxk"
   crossorigin="anonymous">
</script>
```
````

**Adaptação PT-BR integral (mesmo ID/revisão/hash de origem):**

````text
[Subresource Integrity](https://www.w3.org/TR/SRI/) garantirá que apenas o código revisado seja executado. O desenvolvedor gera metadados de integridade para o JavaScript do fornecedor e os adiciona ao elemento script, assim:

```javascript
<script src="https://analytics.vendor.com/v1.1/script.js"
   integrity="sha384-MBO5IDfYaE6c6Aao94oZrIOiC7CGiSNE64QUbHNPhzk8Xhm0djE6QqTpL0HzTUxk"
   crossorigin="anonymous">
</script>
```
````

### Recomendação determinística vigente

**en-US**

- `title`: Invalid Subresource Integrity
- `risk`: An external script declares nonempty integrity metadata without a structurally usable supported SHA candidate. This is a declaration error; actual resource verification is unknown.
- `evidence`: A nonempty integrity declaration on an external script has no structurally valid supported SHA candidate.
- `action`: Review and pin the external script version. Correct SHA-256, SHA-384 or SHA-512 integrity metadata in the site build process using reviewed content, and review metadata when updating the resource.
- `limitation`: No script is downloaded or hashed by the scanner. Structural candidates do not establish digest correspondence, resource execution, blocking or effective SRI enforcement.

**pt-BR**

- `title`: Subresource Integrity inválido
- `risk`: Um script externo declara integrity não vazio sem candidato SHA suportado estruturalmente utilizável. É um erro declarativo; a verificação efetiva do recurso é desconhecida.
- `evidence`: Uma declaração integrity não vazia em script externo não possui candidato SHA suportado estruturalmente válido.
- `action`: Revise e fixe a versão do script externo. Corrija os metadados integrity SHA-256, SHA-384 ou SHA-512 no processo de build do site a partir de conteúdo revisado; revise os metadados ao atualizar o recurso.
- `limitation`: O scanner não baixa scripts nem calcula seus hashes. Candidatos estruturais não comprovam correspondência de digest, execução, bloqueio ou aplicação efetiva de SRI.

Classificação preservada: LOW; evidência HIGH; risco LOW.

## Referências normativas já aprovadas e limites

- [W3C CSP3, WD 2026-12-08](https://www.w3.org/TR/2026/WD-CSP3-20261208/): parsing/delivery e frame-ancestors. [HTML CSP state](https://html.spec.whatwg.org/multipage/semantics.html#attr-meta-http-equiv-content-security-policy), documento vivo consultado no research de 2026-12-18; não incorporado ao corpus.
- [W3C SRI2, WD 2026-03-20](https://www.w3.org/TR/2026/WD-sri-2-20260320/): candidatos SHA e processamento. [Infra Base64](https://infra.spec.whatwg.org/#forgiving-base64-decode), documento vivo citado no research; sem nova captura/fonte neste incremento.
- MDN complementar já registrado no research: [frame-ancestors](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Security-Policy/frame-ancestors) e [SRI](https://developer.mozilla.org/en-US/docs/Web/Security/Defenses/Subresource_Integrity). Não são chunks novos; sem revisão imutável disponível nesses links vivos.
- Cada hit OWASP acima está ligado à revisão imutável f9bd7a92563e79f8e2e5c5da727ca0929fe4cd89. O texto antigo pode usar termos absolutos ou links antigos: preservá-lo não é endossar inferências sobre a página. O painel mantém original e limitações determinísticas; CSP hashes e SRI têm finalidades distintas.

## Decisão humana recebida — 2026-12-23

Seis classificações congeladas e recomendações determinísticas EN-US/PT-BR revisadas e aprovadas. Hit@3 de 100% por query e Precision@3 média de 50% aceitos. Baixa precisão individual da SEC-012 aceita com os dois hits CSP não relevantes preservados. Fundamentação normativa do parser SRI separada da recuperação. Cinco testes manuais de internacionalização e conteúdo original confirmados pelo responsável. Sem alteração retroativa de queries, rótulos, scores ou rankings.

Aprovação recebida do responsável pelo projeto: **APPROVED WITH DOCUMENTED LIMITATIONS**. O status operacional é **humanReview: APPROVED**, também em manifest.json e evaluation.json. relevance.json conserva PENDING como registro imutável anterior ao ranking; esse campo histórico não representa a decisão atual.

As capturas de 2026-12-22 evidenciam o Side Panel nativo, a fixture positiva com dez achados e SEC-011/012 FAILED, o controle negativo com ambas PASSED e recomendações/confianças aprovadas. A primeira série mostrava oito achados; após a orientação para recarregar a extensão, a nova série de capturas mostrou dez. CONNECTION_LOST com resultado anterior foi observado e identificado como tal, sem concluir falha nova ou correção de toda intermitência. Os cinco testes manuais EN/PT/original foram confirmados em texto pelo responsável em 2026-12-23; não se inventa detalhamento individual além dessa confirmação.

Aceitas as limitações: Precision@3 SEC-012 de 1/3, dois hits CSP não relevantes, recuperação sem fundamentação normativa completa do parser, amostra de duas queries e fontes não independentes. Resultados de coleta/classificação não demonstram enforcement nativo, correspondência de digest ou proteção efetiva. Aprovação humana não é aprovação da Chrome Web Store nem autorização para publicação.

Na preparação autorizada da versão, o ledger original fica intacto: 38/39 arquivos continuam byte a byte idênticos; package.json muda exclusivamente de versão 1.2.0 para 1.3.0, com verificação contra o hash histórico após reverter somente esse campo em memória. Nenhuma dependência foi alterada.
