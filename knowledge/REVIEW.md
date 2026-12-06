# Revisão humana da fundamentação — V11 aprovada

**GO humano final recebido:** V11 formalmente aprovada, incluindo a expansão contextual de SEC-006. O responsável considera a fundamentação suficiente para a V1 **desde que o texto pai permaneça identificado como contexto adicional e não como afirmação literal específica da OWASP sobre JWT em sessionStorage**. A Constitution 3.1.0 também foi aprovada. V11 está concluída; V12 continua obrigatória para publicação.

Este GO se aplica ao índice SHA-256 `2214a995c819fa95e9d88f5f155c1687711414698b662903223dfabdd5ecee18` e ao corpus pai SHA-256 `f9262ce8321466ac9a990db164f34782cec7d98cb6eb8dc9d569d80b27a167ba`, sem mudar os rótulos congelados, os 12 hits ou os dois contextos apresentados abaixo. As métricas oficiais e divergências continuam históricas. Campos `humanReview: PENDING` nos JSONs congelados registram o estado da geração/avaliação original; não são o estado atual do aceite humano, que é este registro.

**Histórico preservado:** após os 12 trechos, o responsável inicialmente aprovou SEC-005/009/010 e o teste Chrome, mas considerou SEC-006 insuficiente. A expansão foi então autorizada, implementada e finalmente aprovada sob a condição acima. As observações, propostas e estados pendentes nos registros abaixo retratam essas etapas anteriores; não indicam uma pendência atual de V11.

Todos os textos são de OWASP Cheat Sheet Series contributors, CC-BY-SA-4.0, revisão `f9bd7a92563e79f8e2e5c5da727ca0929fe4cd89`. As justificativas abaixo são observações novas, separadas do gold congelado.

## SEC-005

Consulta: A JWT-like value is present in localStorage and may be accessible to JavaScript. What are the risks?

Hit@3 congelado: 1; Precision@3 congelada: 0.666667.

### Posição 1 — html5-006-002

Fonte: **HTML5 Security**, seção Local Storage. [Fonte OWASP versionada](https://github.com/OWASP/CheatSheetSeries/blob/f9bd7a92563e79f8e2e5c5da727ca0929fe4cd89/cheatsheets/HTML5_Security_Cheat_Sheet.md).

Similaridade de cosseno: **0.647294**. Rótulo congelado: **relevante**.

Texto efetivamente recuperado, sem completar fragmentos ou normalizar espaços:

~~~text
in these objects, so again it's recommended not to store sensitive information in local storage. - A single [Cross Site Scripting](https://owasp.org/www-community/attacks/xss/) can be used to load malicious data into these objects too, so don't consider objects in these to be trusted. - Pay extra attention to "localStorage.getItem" and "setItem" calls implemented in HTML5 page. It helps in detecting when developers build solutions that put sensitive information in local storage, which can be a severe risk if authentication or authorization to that data is incorrectly assumed. - Do not store session identifiers in local storage as the data is always accessible by JavaScript. Cookies can mitigate this risk using the `httpOnly` flag. - There is no way to restrict
~~~

Justificativa/observação técnica: Sustentado: proíbe guardar identificadores de sessão no localStorage porque são acessíveis a JavaScript e descreve exposição por XSS. Fundamenta o risco potencial, sem afirmar que o valor detectado é um token válido ou de autenticação.

### Posição 2 — html5-006-001

Fonte: **HTML5 Security**, seção Local Storage. [Fonte OWASP versionada](https://github.com/OWASP/CheatSheetSeries/blob/f9bd7a92563e79f8e2e5c5da727ca0929fe4cd89/cheatsheets/HTML5_Security_Cheat_Sheet.md).

Similaridade de cosseno: **0.569863**. Rótulo congelado: **relevante**.

Texto efetivamente recuperado, sem completar fragmentos ou normalizar espaços:

~~~text
- Also known as Offline Storage, Web Storage. Underlying storage mechanism may vary from one user agent to the next. In other words, any authentication your application requires can be bypassed by a user with local privileges to the machine on which the data is stored. Therefore, it's recommended to avoid storing any sensitive information in local storage where authentication would be assumed. - Due to the browser's security guarantees it is appropriate to use local storage where access to the data is not assuming authentication or authorization. - Use the object sessionStorage instead of localStorage if persistent storage is not needed. sessionStorage object is available only to that window/tab until the window is closed. - A single [Cross Site Scripting](https://owasp.org/www-community/attacks/xss/) can be used to steal all the data
~~~

Justificativa/observação técnica: Sustentado: recomenda evitar dados sensíveis no localStorage quando se presume autenticação/autorização e descreve riscos de acesso local e XSS. A última frase foi dividida pelo chunking, mas o alerta sobre localStorage já está explícito.

### Posição 3 — third-party-js-002-001

Fonte: **Third Party Javascript Management**, seção Major risks. [Fonte OWASP versionada](https://github.com/OWASP/CheatSheetSeries/blob/f9bd7a92563e79f8e2e5c5da727ca0929fe4cd89/cheatsheets/Third_Party_Javascript_Management_Cheat_Sheet.md).

Similaridade de cosseno: **0.549421**. Rótulo congelado: **não relevante**.

Texto efetivamente recuperado, sem completar fragmentos ou normalizar espaços:

~~~text
The single greatest risk is a compromise of the third party JavaScript server, and the injection of malicious JavaScript into the original tag JavaScript. See [RiskIQ's report of the 2018 Ticketmaster incident](https://www.globenewswire.com/fr/news-release/2018/07/10/1535094/0/en/RiskIQ-Finds-Ticketmaster-Breach-Part-of-Massive-Credit-Card-Skimming-Campaign-Affecting-over-800-e-Commerce-Sites.html).

The invocation of third-party JS code in a web application requires consideration for 3 risks in particular:
~~~

Justificativa/observação técnica: Não relevante para a consulta específica: descreve comprometimento da cadeia de JavaScript de terceiros, sem abordar JWT ou localStorage. O rótulo negativo é coerente com o conteúdo.

## SEC-006

Consulta: A JWT-like value is present in sessionStorage and may be accessible to JavaScript. What are the risks?

Hit@3 congelado: 1; Precision@3 congelada: 0.666667.

### Posição 1 — third-party-js-002-001

Fonte: **Third Party Javascript Management**, seção Major risks. [Fonte OWASP versionada](https://github.com/OWASP/CheatSheetSeries/blob/f9bd7a92563e79f8e2e5c5da727ca0929fe4cd89/cheatsheets/Third_Party_Javascript_Management_Cheat_Sheet.md).

Similaridade de cosseno: **0.544942**. Rótulo congelado: **não relevante**.

Texto efetivamente recuperado, sem completar fragmentos ou normalizar espaços:

~~~text
The single greatest risk is a compromise of the third party JavaScript server, and the injection of malicious JavaScript into the original tag JavaScript. See [RiskIQ's report of the 2018 Ticketmaster incident](https://www.globenewswire.com/fr/news-release/2018/07/10/1535094/0/en/RiskIQ-Finds-Ticketmaster-Breach-Part-of-Massive-Credit-Card-Skimming-Campaign-Affecting-over-800-e-Commerce-Sites.html).

The invocation of third-party JS code in a web application requires consideration for 3 risks in particular:
~~~

Justificativa/observação técnica: Não relevante para a consulta específica: risco genérico de JavaScript de terceiros, sem abordar sessionStorage ou dados nele armazenados. O rótulo negativo é coerente.

### Posição 2 — html5-006-002

Fonte: **HTML5 Security**, seção Local Storage. [Fonte OWASP versionada](https://github.com/OWASP/CheatSheetSeries/blob/f9bd7a92563e79f8e2e5c5da727ca0929fe4cd89/cheatsheets/HTML5_Security_Cheat_Sheet.md).

Similaridade de cosseno: **0.503282**. Rótulo congelado: **relevante**.

Texto efetivamente recuperado, sem completar fragmentos ou normalizar espaços:

~~~text
in these objects, so again it's recommended not to store sensitive information in local storage. - A single [Cross Site Scripting](https://owasp.org/www-community/attacks/xss/) can be used to load malicious data into these objects too, so don't consider objects in these to be trusted. - Pay extra attention to "localStorage.getItem" and "setItem" calls implemented in HTML5 page. It helps in detecting when developers build solutions that put sensitive information in local storage, which can be a severe risk if authentication or authorization to that data is incorrectly assumed. - Do not store session identifiers in local storage as the data is always accessible by JavaScript. Cookies can mitigate this risk using the `httpOnly` flag. - There is no way to restrict
~~~

Justificativa/observação técnica: Divergência: o positivo foi herdado da seção Local Storage. O trecho individual fala de localStorage e identificadores de sessão nesse armazenamento; não cita sessionStorage. A expressão inicial “in these objects” depende do trecho anterior. Isoladamente, não sustenta diretamente o risco específico de SEC-006.

### Posição 3 — html5-006-001

Fonte: **HTML5 Security**, seção Local Storage. [Fonte OWASP versionada](https://github.com/OWASP/CheatSheetSeries/blob/f9bd7a92563e79f8e2e5c5da727ca0929fe4cd89/cheatsheets/HTML5_Security_Cheat_Sheet.md).

Similaridade de cosseno: **0.486809**. Rótulo congelado: **relevante**.

Texto efetivamente recuperado, sem completar fragmentos ou normalizar espaços:

~~~text
- Also known as Offline Storage, Web Storage. Underlying storage mechanism may vary from one user agent to the next. In other words, any authentication your application requires can be bypassed by a user with local privileges to the machine on which the data is stored. Therefore, it's recommended to avoid storing any sensitive information in local storage where authentication would be assumed. - Due to the browser's security guarantees it is appropriate to use local storage where access to the data is not assuming authentication or authorization. - Use the object sessionStorage instead of localStorage if persistent storage is not needed. sessionStorage object is available only to that window/tab until the window is closed. - A single [Cross Site Scripting](https://owasp.org/www-community/attacks/xss/) can be used to steal all the data
~~~

Justificativa/observação técnica: Sustentação parcial, a confirmar pelo responsável: cita sessionStorage e sua duração por janela/aba, mas o alerta explícito sobre dados sensíveis se refere a localStorage. A frase sobre XSS termina antes de completar o objeto da exposição. Serve de contexto de Web Storage, não demonstra sozinho de modo inequívoco o acesso a dados de sessionStorage. O rótulo positivo herdado merece revisão.

## SEC-009

Consulta: An HTTPS document references an HTTP resource. How can insecure or mixed content be prevented?

Hit@3 congelado: 1; Precision@3 congelada: 0.333333.

### Posição 1 — csp-033-001

Fonte: **Content Security Policy**, seção Upgrading insecure requests. [Fonte OWASP versionada](https://github.com/OWASP/CheatSheetSeries/blob/f9bd7a92563e79f8e2e5c5da727ca0929fe4cd89/cheatsheets/Content_Security_Policy_Cheat_Sheet.md).

Similaridade de cosseno: **0.576324**. Rótulo congelado: **relevante**.

Texto efetivamente recuperado, sem completar fragmentos ou normalizar espaços:

~~~text
If the developer is migrating from HTTP to HTTPS, the following directive will ensure that all requests will be sent over HTTPS with no fallback to HTTP:

```text
Content-Security-Policy: upgrade-insecure-requests;
```
~~~

Justificativa/observação técnica: Sustentado: descreve explicitamente migração de HTTP para HTTPS e a diretiva upgrade-insecure-requests como mitigação. É conhecimento de remediação; não implica que o scanner tenha lido headers ou comprovado enforcement.

### Posição 2 — xss-015-001

Fonte: **Cross Site Scripting Prevention**, seção XSS Prevention Rules Summary. [Fonte OWASP versionada](https://github.com/OWASP/CheatSheetSeries/blob/f9bd7a92563e79f8e2e5c5da727ca0929fe4cd89/cheatsheets/Cross_Site_Scripting_Prevention_Cheat_Sheet.md).

Similaridade de cosseno: **0.466166**. Rótulo congelado: **não relevante**.

Texto efetivamente recuperado, sem completar fragmentos ou normalizar espaços:

~~~text
These snippets of HTML demonstrate how to render untrusted data safely in a variety of different contexts.

Data Type: String
Context: HTML Body
Code: `<span>UNTRUSTED DATA </span>`
Sample Defense: HTML Entity Encoding (rule \#1)

Data Type: String
Context: Safe HTML Attributes
Code: `<input type="text" name="fname" value="UNTRUSTED DATA ">`
Sample Defense: Quote the value and use HTML attribute encoding. Keep attribute names fixed and use ordinary text attributes; apply additional controls for URL, CSS, HTML, or JavaScript values.
~~~

Justificativa/observação técnica: Não relevante para a pergunta específica: trata de codificação de HTML e atributos contra XSS, não de referências HTTP em documento HTTPS. O negativo é coerente.

### Posição 3 — csp-012-001

Fonte: **Content Security Policy**, seção 1. Content-Security-Policy Header. [Fonte OWASP versionada](https://github.com/OWASP/CheatSheetSeries/blob/f9bd7a92563e79f8e2e5c5da727ca0929fe4cd89/cheatsheets/Content_Security_Policy_Cheat_Sheet.md).

Similaridade de cosseno: **0.458798**. Rótulo congelado: **não relevante**.

Texto efetivamente recuperado, sem completar fragmentos ou normalizar espaços:

~~~text
Send a Content-Security-Policy HTTP response header from your web server.

```text
Content-Security-Policy: ...
```

Using a header is the preferred way and supports the full CSP feature set. Send it in all HTTP responses, not just the index page.

This is a W3C Spec standard header. Supported by Firefox 23+, Chrome 25+ and Opera 19+
~~~

Justificativa/observação técnica: Não sustenta diretamente a pergunta: ensina a enviar um header CSP genérico, mas não menciona mixed content ou upgrade de HTTP. Relação temática com CSP não basta; o negativo é defensável.

## SEC-010

Consulta: An external script is missing an integrity attribute. How does Subresource Integrity protect a third-party script?

Hit@3 congelado: 1; Precision@3 congelada: 0.666667.

### Posição 1 — third-party-js-015-001

Fonte: **Third Party Javascript Management**, seção Subresource Integrity. [Fonte OWASP versionada](https://github.com/OWASP/CheatSheetSeries/blob/f9bd7a92563e79f8e2e5c5da727ca0929fe4cd89/cheatsheets/Third_Party_Javascript_Management_Cheat_Sheet.md).

Similaridade de cosseno: **0.581515**. Rótulo congelado: **relevante**.

Texto efetivamente recuperado, sem completar fragmentos ou normalizar espaços:

~~~text
[Subresource Integrity](https://www.w3.org/TR/SRI/) will ensure that only the code that has been reviewed is executed. The developer generates integrity metadata for the vendor JavaScript, and adds it to the script element like this:

```javascript
<script src="https://analytics.vendor.com/v1.1/script.js"
   integrity="sha384-MBO5IDfYaE6c6Aao94oZrIOiC7CGiSNE64QUbHNPhzk8Xhm0djE6QqTpL0HzTUxk"
   crossorigin="anonymous">
</script>
```
~~~

Justificativa/observação técnica: Sustentado: explica metadados de integridade e apresenta script de terceiros com integrity e crossorigin. Fundamenta a mitigação; o scanner continua verificando somente declaração do atributo.

### Posição 2 — third-party-js-004-004

Fonte: **Third Party Javascript Management**, seção Risk 2: Execution of arbitrary code on client systems. [Fonte OWASP versionada](https://github.com/OWASP/CheatSheetSeries/blob/f9bd7a92563e79f8e2e5c5da727ca0929fe4cd89/cheatsheets/Third_Party_Javascript_Management_Cheat_Sheet.md).

Similaridade de cosseno: **0.551715**. Rótulo congelado: **não relevante**.

Texto efetivamente recuperado, sem completar fragmentos ou normalizar espaços:

~~~text
- In-house script mirroring (to prevent alterations by 3rd parties),
- [Sub-resource integrity](https://developer.mozilla.org/en-US/docs/Web/Security/Subresource_Integrity) (to enable browser-level interception),
- Secure transmission of the third-party code (to prevent modifications while in-transit) and various types of sandboxing. See below for more details.
- ...
~~~

Justificativa/observação técnica: Divergência conservadora: o negativo decorre de estar fora da seção rotulada Subresource Integrity. O conteúdo individual cita explicitamente SRI como interceptação no navegador para código de terceiros; sustenta a mitigação de SEC-010 e sugere um falso negativo no gold herdado.

### Posição 3 — third-party-js-015-002

Fonte: **Third Party Javascript Management**, seção Subresource Integrity. [Fonte OWASP versionada](https://github.com/OWASP/CheatSheetSeries/blob/f9bd7a92563e79f8e2e5c5da727ca0929fe4cd89/cheatsheets/Third_Party_Javascript_Management_Cheat_Sheet.md).

Similaridade de cosseno: **0.551672**. Rótulo congelado: **relevante**.

Texto efetivamente recuperado, sem completar fragmentos ou normalizar espaços:

~~~text
It is important to know that in order for SRI to work, the vendor host needs [CORS](https://www.w3.org/TR/cors/) enabled. Also it is good idea to monitor vendor JavaScript for changes in regular way. Because sometimes you can get **secure** but **not working** third-party code when the vendor decides to update it.
~~~

Justificativa/observação técnica: Sustentado: descreve CORS como requisito operacional para SRI e o impacto de alterações no script do fornecedor. Complementa a aplicação da mitigação citada na consulta.

## Divergências separadas — sem alterar os rótulos

- **SEC-006 / html5-006-002 (posição 2):** positivo herdado não sustentado diretamente para sessionStorage pelo texto isolado. **html5-006-001 (posição 3):** sustentação parcial, dependente de interpretação e contexto; não equiparar sua simples menção a sessionStorage a demonstração específica de exposição. Os dois rótulos positivos permanecem intactos.
- **SEC-010 / third-party-js-004-004 (posição 2):** negativo herdado apesar de citar diretamente SRI como mitigação. Possível falso negativo; permanece negativo no gold.
- **Fora dos 12 hits:** `html5-006-003`, positivo de SEC-006, trata especificamente de visibilidade/origem de localStorage, sem fundamentar sessionStorage isoladamente. `html5-002-001` a `html5-002-004`, positivos de SEC-009 herdados de Web Messaging, tratam de postMessage, validação de origem e XSS, sem sustentar HTTP em documento HTTPS. Nenhum desses IDs aparece no top 3 canônico atual, portanto não altera suas métricas mesmo em uma hipótese de rejeição humana.

### Impacto hipotético, não alteração do gold nem nova avaliação oficial

As métricas oficiais aprovadas permanecem **Hit@3 100%, Precision@3 média 7/12 = 0,583333**. As hipóteses abaixo apenas quantificam a sensibilidade às divergências para a revisão humana; não reescrevem a avaliação nem os critérios:

| Hipótese isolada | Hit@3 médio | Precision@3 SEC-006 | Precision@3 SEC-010 | Precision@3 média |
|---|---:|---:|---:|---:|
| Gold congelado, sem mudanças | 100% | 2/3 | 2/3 | 7/12 = 0,583333 |
| Desconsiderar somente SEC-006/html5-006-002 | 100% | 1/3 | 2/3 | 6/12 = 0,50 |
| Desconsiderar ambos os positivos de SEC-006 | 75% | 0 | 2/3 | 5/12 = 0,416667 |
| Considerar positivo somente o falso negativo de SEC-010 | 100% | 2/3 | 3/3 | 8/12 = 0,666667 |

A eventual aceitação parcial de SEC-006 e a fundamentação suficiente da entrega são decisões humanas pendentes. Nenhuma dessas hipóteses foi usada para retunar o índice ou redefinir o gold. As oito alternativas continuam registradas em `v1/evaluation.json`, sem otimização adicional.

## Histórico — correspondência com o painel e teste Chrome antes do GO

O teste exclusivo `pnpm exec playwright test tests/browser/extension.test.ts` passou na repetição final. Comparou, para cada um dos 12 hits e na mesma ordem, texto completo (`textContent`), chunk ID, score exibido com três casas, URL e revisão com a avaliação real salva. Também confirmou uma chamada nativa a fetch, resposta HTTP 200 e SHA-256 do JSON igual ao manifesto. Não há seleção manual no recuperador: ele calcula cosseno sobre os 193 vetores, ordena por score e ID e retorna os três primeiros. O painel apenas mapeia esses hits.

A falha anterior foi exatamente `expect(requests.filter(...)).toHaveLength(1)`, com **0 eventos observados e 1 esperado**. A alternativa Resource Timing também retornou **[]**. Esses observadores não expuseram o fetch do JSON no documento chrome-extension neste ambiente, embora a recuperação já tivesse sido exibida. Não há evidência de ausência da leitura nem de problema de identidade; a causa interna de o Chrome/Playwright omitir esses eventos não foi determinada e não foi aberta outra investigação.

A asserção atual usa um observador instalado antes de carregar o documento. Ele chama o fetch nativo, clona sua resposta somente para conferir os bytes, devolve a resposta original e não substitui dados nem ranking:

```typescript
expect(reads).toHaveLength(1);
expect(reads[0]!.url).toMatch(new RegExp(`^chrome-extension://${id}/assets/index-[\\w-]+\\.json$`));
expect(reads[0]!.status).toBe(200);
expect(reads[0]!.sha256).toBe(manifest.indexSha256);
```

O documento compilado do painel é aberto como documento da extensão e a ação é acionada por CDP em perfil temporário. Isso comprova funcionamento e correspondência dos trechos nesse fluxo instrumentado, não gesto humano, widget nativo nem cenários de segurança da V12. V11 continua pendente até a revisão humana.

## Histórico — investigação SEC-006 e proposta anterior à autorização

### Material existente, sem nova recuperação

Inspeção somente das quatro fontes OWASP já copiadas e fixadas na revisão `f9bd7a92563e79f8e2e5c5da727ca0929fe4cd89`, dos chunks pais/filhos e das avaliações salvas. Não se consultou fonte adicional, executou novo ranking, gerou vetor ou baixou modelo. `sessionStorage` aparece somente em HTML5 Security, na seção Local Storage. As outras três fontes dão contexto sobre XSS/JavaScript/CSP/SRI, mas não acrescentam afirmação específica de acesso a sessionStorage.

[HTML5 Security, linhas 49–51 da fonte local](sources/HTML5_Security_Cheat_Sheet.md#L49), contíguas no original:

~~~text
- Use the object sessionStorage instead of localStorage if persistent storage is not needed. sessionStorage object is available only to that window/tab until the window is closed.
- A single [Cross Site Scripting](https://owasp.org/www-community/attacks/xss/) can be used to steal all the data in these objects, so again it's recommended not to store sensitive information in local storage.
- A single [Cross Site Scripting](https://owasp.org/www-community/attacks/xss/) can be used to load malicious data into these objects too, so don't consider objects in these to be trusted.
~~~

A frase de XSS foi cortada: `html5-006-001` termina em “steal all the data” e `html5-006-002` começa com “in these objects”. O pai `html5-006` mantém o texto completo. A leitura adjacente oferece contexto de Web Storage e não afirma que a duração menor de sessionStorage o protege de JavaScript. Porém, a fonte continua intitulada Local Storage e conclui o aviso referindo-se a local storage: **não existe nessa revisão uma afirmação literal e inequívoca, isolada, de que dados em sessionStorage são acessíveis a JavaScript**. Associar “these objects” também a sessionStorage é interpretação contextual, não uma citação explícita específica. Não apresentá-la como prova direta já aprovada.

As alternativas já avaliadas, sem executar avaliação agora, também retornam `html5-006-001` e `html5-006-002` nas duas primeiras posições:

- `SEC-006-alt-1`: “What exposure remains when sensitive data is kept in sessionStorage readable by page scripts?”
- `SEC-006-alt-2`: “Does sessionStorage prevent cross site scripting from accessing stored session data?”

Logo, mudar a consulta pode ordenar melhor o material existente, mas não cria fundamentação ausente nem conserta o corte. Reutilizar vetor alternativo é tecnicamente possível sem regenerar, mas exigiria novo candidato, consulta/vetor consistentes e avaliação previamente definida; **não é a proposta atual**. Não mudar apenas o texto de uma consulta mantendo o vetor de outro texto.

### Proposta mínima

Após aprovação, acrescentar **somente aos resultados SEC-006** a opção “Context from the original source”, resolvida pelo `parentChunkId` real de cada hit e pelo corpus pai já preservado. Mostrar o texto original completo do pai, com fonte/revisão/ID/hash verificados, inclusive quando dois hits compartilham pai (uma mesma expansão pode ser referenciada por ambos). A resolução deve seguir os pais dos hits, sem fixar um chunk manualmente como novo resultado e sem promover conteúdo a uma posição no top 3.

Manter o índice de vetores, consulta canônica, três hits, scores e rótulos exatamente como estão. O contexto adicional deve ser identificado separadamente, não chamado de novo hit nem contado como chunk relevante nas métricas antigas. Não inserir explicação escrita pelo projeto dentro de uma citação OWASP. Não alterar SEC-005/009/010, as regras ou as confianças. Contexto original indisponível/inválido deve ser informado sem substituição inventada.

Apresentar esse contexto para nova decisão humana sobre a fundamentação SEC-006. A proposta corrige a perda de contexto de exibição; **não garante que o responsável considerará suficiente a fundamentação**. Se o requisito for citação literal específica sobre sessionStorage, esta revisão das quatro fontes é insuficiente: será necessário pedir autorização para outra revisão/fonte complementar, sem executar essa ampliação agora. V11 não pode ser encerrada por uma simples mudança de consulta ou por reclassificar os mesmos trechos.

### Critérios propostos para eventual nova avaliação — antes de executar

Nenhuma nova avaliação quantitativa é necessária para apenas exibir contexto, pois os rankings e o gold ficam intactos. Se for aprovada uma nova avaliação de candidatos, criar artefatos separados/versionados e congelar texto da consulta, corpus, unidade avaliada, lista de IDs e rótulos/hash **antes** de executar seu ranking. Preservar `v1/relevance.json`, `v1/evaluation.json`, rankings e resultados anteriores. Manter Hit@3 100% e Precision@3 média ≥ 0,50, sem otimizar as três regras já aprovadas.

Avaliar cada chunk individual pelo seu texto, sem herança automática por seção:

1. **Relevante:** identifica explicitamente sessionStorage, ou define sem ambiguidade Web Storage como incluindo sessionStorage no próprio chunk, e descreve acesso/leitura por scripts ou exposição de dados sensíveis por XSS, ou uma mitigação diretamente ligada a essa exposição.
2. **Não relevante:** fala somente de localStorage, de duração/escopo por aba, de XSS genérico sem vínculo ao armazenamento, ou depende de pronome/continuação ausente. Menor persistência não é proteção contra JavaScript.
3. **Contexto adjacente:** registra-se como suporte contextual separado; não converte automaticamente o rótulo individual nem aumenta a Precision@3 do chunk. Se uma nova unidade incluir o contexto no próprio texto, isso deve ser definido antes da avaliação, com novo ID/hash e autorização apropriada para eventual novo embedding.
4. **Revisão humana:** necessária mesmo após métricas aprovadas; nenhuma mudança do gold histórico ou aceite automático por referência válida.

Esses critérios são uma proposta, não rótulos novos aplicados ao corpus. Não houve implementação da expansão, alteração de consulta, nova avaliação ou regeneração nesta revisão.

## Expansão implementada — textos completos para revisão humana final

A implementação foi autorizada após a proposta acima. O top 3 continua exatamente igual; esta seção não altera rótulos ou métricas. O teste pertinente no Chrome compilado confirmou os 12 hits originais e os dois contextos abaixo byte a byte no texto renderizado. O contexto não recebe score próprio e sua presença não significa novo relevante nem aprovação literal do risco de sessionStorage.

As fontes continuam na revisão `f9bd7a92563e79f8e2e5c5da727ca0929fe4cd89`, autoria OWASP Cheat Sheet Series contributors, sob CC-BY-SA-4.0. A nota de interpretação do produto é exibida fora do texto da fonte. V11 aguarda o responsável revisar estes textos.

### Pai third-party-js-002 — Third Party Javascript Management / Major risks

Filhos recuperados associados: `third-party-js-002-001`.

[Texto OWASP versionado](https://github.com/OWASP/CheatSheetSeries/blob/f9bd7a92563e79f8e2e5c5da727ca0929fe4cd89/cheatsheets/Third_Party_Javascript_Management_Cheat_Sheet.md); revisão `f9bd7a92563e79f8e2e5c5da727ca0929fe4cd89`; SHA-256 do pai `1f884a86fd452d6d73ccd4ca61a77eb9560e75fd39952d4b038060718c1e69e4`. **Sem score de recuperação próprio.**

~~~text
The single greatest risk is a compromise of the third party JavaScript server, and the injection of malicious JavaScript into the original tag JavaScript. See [RiskIQ's report of the 2018 Ticketmaster incident](https://www.globenewswire.com/fr/news-release/2018/07/10/1535094/0/en/RiskIQ-Finds-Ticketmaster-Breach-Part-of-Massive-Credit-Card-Skimming-Campaign-Affecting-over-800-e-Commerce-Sites.html).

The invocation of third-party JS code in a web application requires consideration for 3 risks in particular:

1. The loss of control over changes to the client application,
2. The execution of arbitrary code on client systems,
3. The disclosure or leakage of sensitive information to 3rd parties.
~~~

### Pai html5-006 — HTML5 Security / Local Storage

Filhos recuperados associados: `html5-006-002`, `html5-006-001`.

[Texto OWASP versionado](https://github.com/OWASP/CheatSheetSeries/blob/f9bd7a92563e79f8e2e5c5da727ca0929fe4cd89/cheatsheets/HTML5_Security_Cheat_Sheet.md); revisão `f9bd7a92563e79f8e2e5c5da727ca0929fe4cd89`; SHA-256 do pai `dbba4a0a658bb741b07c63183c22c6c5e58b5b13ffc676a7b2db32ddcc8a825f`. **Sem score de recuperação próprio.**

~~~text
- Also known as Offline Storage, Web Storage. Underlying storage mechanism may vary from one user agent to the next. In other words, any authentication your application requires can be bypassed by a user with local privileges to the machine on which the data is stored. Therefore, it's recommended to avoid storing any sensitive information in local storage where authentication would be assumed.
- Due to the browser's security guarantees it is appropriate to use local storage where access to the data is not assuming authentication or authorization.
- Use the object sessionStorage instead of localStorage if persistent storage is not needed. sessionStorage object is available only to that window/tab until the window is closed.
- A single [Cross Site Scripting](https://owasp.org/www-community/attacks/xss/) can be used to steal all the data in these objects, so again it's recommended not to store sensitive information in local storage.
- A single [Cross Site Scripting](https://owasp.org/www-community/attacks/xss/) can be used to load malicious data into these objects too, so don't consider objects in these to be trusted.
- Pay extra attention to "localStorage.getItem" and "setItem" calls implemented in HTML5 page. It helps in detecting when developers build solutions that put sensitive information in local storage, which can be a severe risk if authentication or authorization to that data is incorrectly assumed.
- Do not store session identifiers in local storage as the data is always accessible by JavaScript. Cookies can mitigate this risk using the `httpOnly` flag.
- There is no way to restrict the visibility of an object to a specific path like with the attribute path of HTTP Cookies, every object is shared within an origin and protected with the Same Origin Policy. Avoid hosting multiple applications on the same origin, all of them would share the same localStorage object, use different subdomains instead.
~~~

Limitação preservada: o texto restaura a frase partida e a vizinhança de sessionStorage, mas não acrescenta uma afirmação literal específica que a fonte não contém. Menor persistência não deve ser apresentada como proteção contra JavaScript. Esse é o objeto da revisão humana final; não foi reavaliado numericamente o gold nem encerrada V11.

**Encerramento do parecer:** GO humano final recebido com a condição registrada no início deste documento. V11 concluída; os contextos, divergências e limitações acima são preservados sem reclassificar o gold.
