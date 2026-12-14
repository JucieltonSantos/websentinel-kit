# Revisão humana semântica — v1.2.0

**Data de preparação**: 2026-12-14. **humanReview: APPROVED**.

Primeira avaliação das duas queries congeladas; nenhuma otimização após rankings, nova fonte/chunk ou regeneração de vetor histórico. Os seis textos abaixo são os resultados integrais recuperados, incluindo fronteiras de chunk e exemplos tal como preservados na fonte. Conteúdo é dado de referência, nunca instrução para executar scripts.

**Atribuição**: OWASP Cheat Sheet Series contributors, revisão f9bd7a92563e79f8e2e5c5da727ca0929fe4cd89, licença CC-BY-SA-4.0. As quatro traduções novas são adaptações PT-BR pelo WebSentinelKit sob a mesma licença; duas traduções existentes foram reutilizadas. Textos originais continuam disponíveis no painel.

## Métricas automáticas

| Regra | Hit@3 | Precision@3 |
|---|---|---|
| SEC-013 | 1 | 2/3 |
| SEC-014 | 1 | 3/3 |
| Média | 1 | 5/6 = 0,8333333333333333 |

Ambos os gates automáticos aprovados. Não equivale a aprovação humana. Os seis rankings/scores históricos são idênticos; os 29 arquivos históricos permanecem intactos.

## Resultados para revisão

### SEC-013

**Query**: How can unsafe-inline in a script CSP be replaced with nonces, hashes, and external scripts or event listeners?

**1. csp-035-001** · [Content Security Policy](https://github.com/OWASP/CheatSheetSeries/blob/f9bd7a92563e79f8e2e5c5da727ca0929fe4cd89/cheatsheets/Content_Security_Policy_Cheat_Sheet.md) · score `0.6645061708699682` · RELEVANTE

RELEVANTE: explica restrição de scripts/handlers inline e mover o código para arquivo externo. Termina no limite do chunk; não inclui o exemplo de handler do trecho seguinte.

````text
When `default-src` or `script-src*` directives are active, CSP by default disables any JavaScript code placed inline in the HTML source, such as this:

```javascript
<script>
var foo = "314"
<script>
```

The inline code can be moved to a separate JavaScript file and the code in the page becomes:

```javascript
<script src="app.js">
</script>
```

With `app.js` containing the `var foo = "314"` code.

The inline code restriction also applies to `inline event handlers`, so that the following construct will be blocked under CSP:
````

**2. csp-022-001** · [Content Security Policy](https://github.com/OWASP/CheatSheetSeries/blob/f9bd7a92563e79f8e2e5c5da727ca0929fe4cd89/cheatsheets/Content_Security_Policy_Cheat_Sheet.md) · score `0.6544674224917388` · RELEVANTE

RELEVANTE: explica uso contextual de nonce/hash com strict-dynamic e propagação de confiança. Não demonstra, sozinho, neutralização de unsafe-inline ou autorização efetiva do documento.

````text
The `strict-dynamic` directive can be used as part of a Strict CSP in combination with either hashes or nonces.

If a script block which has either the correct hash or nonce is creating additional DOM elements and executing JS inside of them, `strict-dynamic` tells the browser to trust those elements as well without having to explicitly add nonces or hashes for each one.

Note that while `strict-dynamic` is a CSP level 3 feature, CSP level 3 is very widely supported in common, modern browsers.

For more details, check out [strict-dynamic usage](https://w3c.github.io/webappsec-csp/#strict-dynamic-usage).
````

**3. csp-017-001** · [Content Security Policy](https://github.com/OWASP/CheatSheetSeries/blob/f9bd7a92563e79f8e2e5c5da727ca0929fe4cd89/cheatsheets/Content_Security_Policy_Cheat_Sheet.md) · score `0.6430508099457516` · NÃO RELEVANTE

NÃO RELEVANTE pelo rótulo congelado: visão geral de CSP estrita e referências a mecanismos, sem explicar o contexto inline observado. O rótulo não foi alterado após o ranking.

````text
A strict CSP can be created by using a limited number of the granular [Fetch Directives listed below](#fetch-directives) along with one of two mechanisms:

- Nonce based
- Hash based

The `strict-dynamic` directive can optionally also be used to make it easier to implement a Strict CSP.

The following sections will provide some basic guidance to these mechanisms but it is strongly recommended to follow Google's detailed and methodological instructions for creating a Strict CSP:

__[Mitigate cross-site scripting (XSS) with a strict Content Security Policy (CSP)](https://web.dev/strict-csp/)__
````

### SEC-014

**Query**: Why should passwords, API secrets, and client secrets not be kept in localStorage or sessionStorage accessible to JavaScript?

**1. html5-006-001** · [HTML5 Security](https://github.com/OWASP/CheatSheetSeries/blob/f9bd7a92563e79f8e2e5c5da727ca0929fe4cd89/cheatsheets/HTML5_Security_Cheat_Sheet.md) · score `0.697217250997102` · RELEVANTE

RELEVANTE: recomenda evitar dados sensíveis em local storage e distingue persistência de sessionStorage. A sugestão de sessionStorage refere-se à retenção, não a proteção contra XSS; a frase final continua no chunk seguinte.

````text
- Also known as Offline Storage, Web Storage. Underlying storage mechanism may vary from one user agent to the next. In other words, any authentication your application requires can be bypassed by a user with local privileges to the machine on which the data is stored. Therefore, it's recommended to avoid storing any sensitive information in local storage where authentication would be assumed. - Due to the browser's security guarantees it is appropriate to use local storage where access to the data is not assuming authentication or authorization. - Use the object sessionStorage instead of localStorage if persistent storage is not needed. sessionStorage object is available only to that window/tab until the window is closed. - A single [Cross Site Scripting](https://owasp.org/www-community/attacks/xss/) can be used to steal all the data
````

**2. html5-006-002** · [HTML5 Security](https://github.com/OWASP/CheatSheetSeries/blob/f9bd7a92563e79f8e2e5c5da727ca0929fe4cd89/cheatsheets/HTML5_Security_Cheat_Sheet.md) · score `0.6695666959002315` · RELEVANTE

RELEVANTE: relaciona XSS, dados sensíveis e acesso por JavaScript; recomenda não guardar identificadores de sessão no local storage. Não comprova validade de uma credencial; começa/termina em fronteiras de chunk.

````text
in these objects, so again it's recommended not to store sensitive information in local storage. - A single [Cross Site Scripting](https://owasp.org/www-community/attacks/xss/) can be used to load malicious data into these objects too, so don't consider objects in these to be trusted. - Pay extra attention to "localStorage.getItem" and "setItem" calls implemented in HTML5 page. It helps in detecting when developers build solutions that put sensitive information in local storage, which can be a severe risk if authentication or authorization to that data is incorrectly assumed. - Do not store session identifiers in local storage as the data is always accessible by JavaScript. Cookies can mitigate this risk using the `httpOnly` flag. - There is no way to restrict
````

**3. html5-006-003** · [HTML5 Security](https://github.com/OWASP/CheatSheetSeries/blob/f9bd7a92563e79f8e2e5c5da727ca0929fe4cd89/cheatsheets/HTML5_Security_Cheat_Sheet.md) · score `0.558199840774061` · RELEVANTE

RELEVANTE: explica visibilidade por origem e ausência de isolamento por caminho no localStorage. Sustenta o limite de isolamento, sem provar sensibilidade ou validade.

````text
the visibility of an object to a specific path like with the attribute path of HTTP Cookies, every object is shared within an origin and protected with the Same Origin Policy. Avoid hosting multiple applications on the same origin, all of them would share the same localStorage object, use different subdomains instead.
````

## Decisão humana aprovada

Revisor: responsável pelo projeto, por aprovação explícita nesta sessão em **2026-12-14**. Decisão: **humanReview: APPROVED**. Queries canônicas, top-3 das duas regras, Hit@3 de 100%, Precision@3 média de 83,33% e recomendações determinísticas EN-US/PT-BR aprovados.

Os três chunks da SEC-014 pertencem à mesma seção OWASP **Local Storage**, na mesma fonte/revisão; não representam três fontes independentes. Permanecem as limitações de fronteiras dos chunks e o terceiro resultado SEC-013 não relevante. As fontes não provam credencial válida, XSS explorável nem política efetiva completa do documento.

T005 e a aceitação semântica de T006 estão aprovadas. Queries, rótulos, rankings, scores e embeddings permanecem congelados. O campo PENDING em relevance.json registra o estado anterior ao ranking e permanece imutável com seu hash; o estado atual está em manifest.json/evaluation.json e neste registro. Não foram gerados novos embeddings nesta preparação da release.
