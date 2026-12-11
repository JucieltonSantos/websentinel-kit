# Demonstração local — scanner de seis regras

## v1.1.0 — seis regras / six rules

Após iniciar o servidor e carregar a extensão conforme abaixo, abra **https://127.0.0.1:4443/six-rules.html**, clique no ícone, revise o consentimento e autorize. A página sintética deve produzir seis avaliações `FAILED`: SEC-005/006/009/010 e as novas SEC-002 (CSP meta com `unsafe-eval`) e SEC-015 (`formaction` HTTP aplicável, ação padrão HTTPS). A fixture bloqueia o envio pelo handler local e não usa aplicações de terceiros. O scanner não submete formulários nem lê valores de campos.

São esperados seis findings e 18 hits semânticos (três por finding), além dos dois contextos pais de SEC-006. SEC-015 apresenta TLS como referência estática principal e CSP como conhecimento complementar. Trocar EN/PT altera somente a apresentação. A ausência de nonce, destino completo, query e valor sintético nas evidências/painel deve ser preservada. Este roteiro não é confirmação manual de execução; os gates automatizados são registrados na preparação de release.

As páginas históricas `/` e `/index.html` permanecem com quatro findings; agora há seis avaliações: SEC-002 `NOT_EVALUATED`, SEC-015 `NOT_APPLICABLE`. A limpa acrescenta esses mesmos dois estados aos quatro anteriores. O controle SRI em HTTP também tem SEC-002 `NOT_EVALUATED` e SEC-015 `NOT_APPLICABLE`. As confirmações manuais históricas abaixo referem-se à versão anterior.

After starting the local server and loading the extension using the commands below, open **https://127.0.0.1:4443/six-rules.html**, click the toolbar icon, review the disclosure and authorize. Expect six `FAILED` evaluations, six findings and 18 retrieved excerpts plus SEC-006 parent contexts. The new conditions are applicable `unsafe-eval` in CSP meta and an HTTP submitter `formaction` on HTTPS. The fixture blocks submission locally; the scanner never submits forms or reads field values. TLS is SEC-015's main static reference; CSP is complementary. EN/PT switching changes presentation only. Historical fixtures retain their four-rule outcomes while also displaying SEC-002 `NOT_EVALUATED` and SEC-015 `NOT_APPLICABLE`.

## Registro e roteiro histórico da v1

Fixture exclusivamente sintética para V06–V09. A extensão não executa requisições para investigar recursos. A própria página referencia arquivos controlados no loopback, em outra porta, para demonstrar origem externa e HTTP em HTTPS.

## Iniciar

Execute na raiz do repositório. Se o servidor anterior usar a porta 4179, encerre-o com Ctrl+C antes de iniciar este roteiro.

```bash
mkdir -p /tmp/websentinel-demo
openssl req -x509 -newkey rsa:2048 -nodes \
  -keyout /tmp/websentinel-demo/key.pem \
  -out /tmp/websentinel-demo/cert.pem \
  -days 7 -subj '/CN=localhost' \
  -addext 'subjectAltName=DNS:localhost,IP:127.0.0.1'
python3 scripts/serve-demo.py \
  --cert /tmp/websentinel-demo/cert.pem \
  --key /tmp/websentinel-demo/key.pem
```

Requer apenas Python 3 e OpenSSL já disponíveis no ambiente. O certificado e a chave ficam fora do repositório; nenhum certificado é instalado no sistema. O servidor serve somente `demo/`, vinculado a `127.0.0.1`: HTTP 4179, recursos HTTP 4180 e HTTPS 4443. Ctrl+C encerra o servidor. As referências da fixture usam essas portas padrão.

## Instalar a extensão

```bash
pnpm build
```

Em `chrome://extensions`, ative o modo de desenvolvedor e use **Carregar sem compactação** para selecionar:

```text
/home/jucieltonsantos/Documentos/websentinel-kit/.output/chrome-mv3
```

Se a extensão já estiver instalada, clique em **Recarregar**. Abra `https://127.0.0.1:4443/`. O certificado local é autoassinado: avance na intersticial somente para esta fixture de loopback. Depois de chegar à página, clique no ícone WebSentinelKit na barra do Chrome. Isso abre o Side Panel e vincula um pedido ao documento, mas não inicia a coleta. Leia a divulgação e, para prosseguir com a fixture sintética, selecione **Autorizar e iniciar análise**. Fechar o painel sem autorizar não inicia a análise.

## Resultados esperados para validação manual

O responsável confirmou o funcionamento esperado do roteiro HTTPS positivo e da página limpa no Chrome: quatro `FAILED` na página positiva e três `PASSED` com SEC-010 `NOT_APPLICABLE` na limpa. As demais linhas são expectativas para testes adicionais, sem confirmação manual específica registrada. A página limpa remove somente as chaves sintéticas usadas pela fixture, inclusive a chave da versão anterior. Não utilize essa origem para outros dados durante a demonstração.

| Página | SEC-005 | SEC-006 | SEC-009 | SEC-010 |
|---|---|---|---|---|
| `https://127.0.0.1:4443/` | FAILED | FAILED | FAILED | FAILED |
| `https://127.0.0.1:4443/clean.html` | PASSED | PASSED | PASSED | NOT_APPLICABLE |
| `http://127.0.0.1:4179/` | FAILED | FAILED | NOT_APPLICABLE | FAILED |
| `http://127.0.0.1:4179/integrity.html` | PASSED | PASSED | NOT_APPLICABLE | PASSED |

Após cada navegação, clique novamente no ícone, revise a divulgação e selecione **Autorizar e iniciar análise**. Na v1.1.0, cada análise deve mostrar exatamente seis avaliações, cobertura e, quando houver falha, finding com evidência sanitizada, severidade, duas confianças e recomendação determinística. Os resultados não devem mostrar chave de storage, token ou suas partes, URL de recurso, parâmetros, conteúdo de scripts ou HTML bruto.

O certificado não altera a classificação: SEC-009 verifica o esquema HTTPS e referências HTTP. O navegador pode bloquear ou tratar recursos de loopback de modo especial. A evidência do scanner é `REFERENCED`, sem afirmar requisição, carregamento, bloqueio ou upgrade. SEC-010 verifica somente atributo `integrity` não vazio. O controle SRI contém o hash SHA-384 do arquivo local; o scanner não valida esse hash nem comprova enforcement do navegador.

Com a página já carregada, as recomendações continuam disponíveis sem Internet. São textos empacotados e links estáticos para [HTML5 Security](https://cheatsheetseries.owasp.org/cheatsheets/HTML5_Security_Cheat_Sheet.html#local-storage), [Content Security Policy](https://cheatsheetseries.owasp.org/cheatsheets/Content_Security_Policy_Cheat_Sheet.html#upgrading-insecure-requests) e [Third Party Javascript Management](https://cheatsheetseries.owasp.org/cheatsheets/Third_Party_Javascript_Management_Cheat_Sheet.html#subresource-integrity). Abrir um link requer rede; ler a recomendação não requer. O incremento 3 acrescenta a recuperação local descrita abaixo.

## Limites e verificações já executadas

- Coleta limitada ao documento principal: até 1000 entradas por área de storage; até 500 referências HTTP(S) em 1000 elementos. Não lê DOM de iframes, valores de campos ou conteúdo de scripts. A v1.1.0 acrescenta projeções sanitizadas de declarações de formulários e CSP meta.
- Recursos cobertos: declarações diretas de scripts, imagens, mídia, objetos e links de recursos aplicáveis. Links de navegação são excluídos. CSS e `srcset` não são expandidos; sua presença reduz a cobertura de SEC-009. A cobertura de scripts é independente.
- A fotografia não é atômica nem monitora alterações futuras; dependências de CSS, requisições dinâmicas, nós removidos e conteúdo de outros frames ficam fora da observação.
- Na perda de conexão, um resultado concluído pode permanecer identificado como anterior e possivelmente desatualizado, apenas na memória do painel. Mudanças de contexto o descartam. Reconexão não retoma a análise automaticamente.
- Testes unitários e integração com APIs simuladas exercitam canários, identidade e contratos. Um teste no Chrome instalado executou os coletores e as quatro regras em DOM/storage reais com recursos interceptados e controlados; não comprovou o fluxo nativo da extensão nem a identidade ponta a ponta.
- Na execução histórica do incremento 2, o teste nativo dependia do Chromium ausente no ambiente. O fluxo funcional do Side Panel foi confirmado manualmente pelo responsável para a fixture HTTPS positiva e a página limpa. A V12 foi posteriormente aprovada com as limitações residuais preservadas em specs/001-web-security-poc/tasks.md.


## Validar Related knowledge — incremento 3

Execute `pnpm build`, recarregue a extensão em `chrome://extensions`, feche e abra novamente o painel. Use o mesmo diretório compilado e servidor acima. Abra `https://127.0.0.1:4443/`, clique no ícone da extensão e autorize explicitamente a análise no painel. Cada um dos quatro findings deve manter sua recomendação **Offline deterministic** e apresentar **Related knowledge · Semantic retrieval** com três trechos, ID, cosseno e link OWASP versionado.

Primeiros IDs esperados: SEC-005 `html5-006-002`; SEC-006 `third-party-js-002-001`; SEC-009 `csp-033-001`; SEC-010 `third-party-js-015-001`. Os demais hits e textos completos estão em `knowledge/REVIEW.md`. Leia os trechos e verifique sua sustentação para cada regra; confirme o que considerar adequado e aponte trechos sem relação direta. Essa revisão humana foi recebida: V11 aprovada, incluindo SEC-006 com contexto adicional identificado e sem alegação literal OWASP sobre JWT em sessionStorage. Os textos são recuperados, não gerados; o cosseno não é confiança do finding.

O índice já está no pacote: leitura dos trechos não exige Internet nem modelo. Somente abrir links externos exige rede. A página limpa mantém as avaliações sem findings e, portanto, não mostra seções de conhecimento de findings inexistentes. No erro do índice, a interface deve informar indisponibilidade e preservar a recomendação determinística; esse fallback foi exercitado com entradas controladas em testes, não por confirmação manual do responsável.

No Chrome instalado, o teste instrumentado pendente foi repetido e passou, verificando os quatro findings e os 12 textos completos, IDs, scores e referências contra a avaliação real. A asserção por evento Playwright e a tentativa por Resource Timing não observaram o JSON; foram substituídas por observação do fetch nativo e conferência de status 200 e SHA-256. O aceite humano da fundamentação foi recebido; gesto humano, widget nativo e segurança ponta a ponta não são comprovados por essa instrumentação. As ressalvas de relevância, sem mudar rótulos, estão em `knowledge/REVIEW.md`. A V12 foi aprovada com limitações documentadas; V14 também foi aprovada pelo responsável; o pacote continua sem publicação.

## Conferir a expansão contextual de SEC-006

Recarregue o build em `chrome://extensions`, feche/reabra o painel e analise a fixture positiva pelo ícone da extensão. Após os três trechos de SEC-006, confira **Expanded source context · SEC-006**: pais `third-party-js-002` e `html5-006`, sem score próprio. O texto HTML5 deve conter inteira a frase “steal all the data in these objects”, e os dois filhos HTML5 devem apontar para esse único contexto. Os textos completos para comparação estão em `knowledge/REVIEW.md`. As três outras regras mantêm a apresentação anterior, sem expansão.

O teste automatizado pertinente no Chrome compilado passou com a expansão: 12 hits preservados, dois pais completos/deduplicados, índice e corpus locais com hashes conferidos. O fallback de contexto ausente/corrompido foi exercitado nos testes unitários, mantendo hits e remediação. O parecer humano final aprovou SEC-006 com o contexto adicional explicitamente separado; essas verificações não substituem o gate V12. A internacionalização da Constitution 3.1.0 foi implementada e aprovada pela revisão humana na V13.

## Interface bilíngue — revisão V13

Depois do build e da instalação acima, analise a fixture positiva. O painel começa em **EN**; selecione **PT** no cabeçalho para traduzir o resultado já exibido e volte a **EN**. Não é necessário clicar no ícone novamente. Verifique os estados, cobertura, achados e recomendações. Em cada trecho OWASP traduzido, confira a indicação de tradução própria e use **Mostrar texto original em inglês**; os IDs, scores, links e revisões devem permanecer iguais. Para SEC-006, confira também os dois contextos pais traduzidos e separados dos hits, sem score próprio. Se uma tradução estiver ausente ou incompatível, o original aparece com indicação. A preferência permanece somente enquanto o painel estiver aberto. A automação verificou o fluxo bilíngue offline no Chrome compilado; a revisão humana da V13 foi aprovada em 2026-12-07; o pacote final foi aprovado na V14, com limitações documentadas.

## English — local demo

Run the certificate and `python3 scripts/serve-demo.py` commands in **Iniciar** above, build with `pnpm build`, and load `.output/chrome-mv3` unpacked in Chrome. Open `https://127.0.0.1:4443/`, accept the local self-signed certificate for this fixture only, click the extension icon, review the disclosure and select **Authorize and start scan**. The positive page should show four `FAILED` evaluations; `/clean.html` should show three `PASSED` and SEC-010 `NOT_APPLICABLE`. These are potential risks, not proof of exploitation. The HTTP and integrity-control expectations are in the table above.

Use **EN/PT** in the Side Panel to switch the displayed language without another scan. Portuguese OWASP excerpts and SEC-006 parent contexts are labeled as WebSentinelKit translations, not official OWASP translations; the original English text is available. IDs, ordering, scores and versioned references remain unchanged. The panel starts in English each session. The fixture and packaged knowledge work offline; opening source links requires network access.
