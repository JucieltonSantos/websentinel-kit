# Atribuição da base empacotada

Os trechos de conhecimento são derivados de textos de **OWASP Cheat Sheet Series contributors**, sob **CC-BY-SA-4.0**. A licença integral acompanha o pacote em `knowledge/OWASP-LICENSE.md`.

Fontes da revisão `f9bd7a92563e79f8e2e5c5da727ca0929fe4cd89`:

- [HTML5 Security](https://github.com/OWASP/CheatSheetSeries/blob/f9bd7a92563e79f8e2e5c5da727ca0929fe4cd89/cheatsheets/HTML5_Security_Cheat_Sheet.md).
- [Cross Site Scripting Prevention](https://github.com/OWASP/CheatSheetSeries/blob/f9bd7a92563e79f8e2e5c5da727ca0929fe4cd89/cheatsheets/Cross_Site_Scripting_Prevention_Cheat_Sheet.md).
- [Third Party Javascript Management](https://github.com/OWASP/CheatSheetSeries/blob/f9bd7a92563e79f8e2e5c5da727ca0929fe4cd89/cheatsheets/Third_Party_Javascript_Management_Cheat_Sheet.md).
- [Content Security Policy](https://github.com/OWASP/CheatSheetSeries/blob/f9bd7a92563e79f8e2e5c5da727ca0929fe4cd89/cheatsheets/Content_Security_Policy_Cheat_Sheet.md).
- [Transport Layer Security](https://github.com/OWASP/CheatSheetSeries/blob/f9bd7a92563e79f8e2e5c5da727ca0929fe4cd89/cheatsheets/Transport_Layer_Security_Cheat_Sheet.md) — somente o parágrafo da seção “Use TLS For All Pages”, no overlay incremental `knowledge/v1.1`; as quatro fontes e os 193 chunks históricos permanecem inalterados.

Adaptações: exclusão da fonte Session Management, divisão uniforme por parágrafos e espaços em blocos sem sobreposição, até 180 tokens incluindo o título, IDs derivados ligados à seção original e embeddings para recuperação. Os trechos mantêm o conteúdo da fonte, com normalização de espaços quando parágrafos longos são divididos; a licença do código do projeto não substitui CC-BY-SA dos textos.

Embeddings: `Xenova/all-MiniLM-L6-v2`, revisão `b93c588d2682bc2c3ced0fae8a50f3f48004185a`, ONNX q8, 384 dimensões, mean pooling e normalização. O pacote contém vetores pré-computados, não os pesos do modelo. A licença Apache-2.0 declarada na revisão `751bff37182d3f1213fa05d7196b954e230abad9` foi verificada com os mesmos quatro blobs usados na geração; a revisão antiga não declara explicitamente licença no model card. A evidência e os hashes estão em `knowledge/MODEL-PROVENANCE.json`; o texto da Apache-2.0 acompanha o pacote em `knowledge/MODEL-LICENSE.txt`.

Traduções pt-BR locais em `src/i18n/owasp-pt.json`: adaptações de nove trechos distintos recuperados pelas quatro consultas históricas, de dois contextos pais SEC-006 e dos seis hits das consultas SEC-002/SEC-015, realizadas pelo WebSentinelKit; não são traduções oficiais da OWASP. Cada entrada registra ID, fonte, revisão e hash do original. As traduções são disponibilizadas sob **CC-BY-SA-4.0**, com autoria original OWASP Cheat Sheet Series contributors, referências e texto da licença preservados no pacote. Os textos de código do projeto permanecem sob MIT.
