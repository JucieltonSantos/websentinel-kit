# Avisos de terceiros — pacote WebSentinelKit 1.0.0

Inventário do pacote Chrome MV3 efetivamente compilado para a V14. A análise do bundler identifica módulos com tamanho renderizado não zero, distinguindo-os de importações eliminadas. A inspeção também cobre o CSS gerado. Este arquivo substitui o inventário experimental anterior; não declara aprovação jurídica absoluta ou aprovação de loja.

## React, React DOM e scheduler — MIT

Distribuídos: `react@19.3.1`, `react-dom@19.3.1` e `scheduler@0.28.0`. Os três arquivos LICENSE instalados são idênticos:

```text
MIT License

Copyright (c) Meta Platforms, Inc. and affiliates.

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## Zod — MIT

Distribuído: `zod@4.6.7`. O build MV3 adapta a sondagem `allowsEval` em `v4/core/util.js` para `{ value: false }` e substitui `Doc.compile()` em `v4/core/doc.js` por uma rejeição explícita, usando o interpretador sem avaliação dinâmica. A dependência instalada não é modificada; o teste do pacote rejeita `eval` e `Function` no JavaScript gerado. O ajuste deve ser revisto ao atualizar Zod.

```text
MIT License

Copyright (c) 2025 Colin McDonnell

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## WXT e @wxt-dev/browser — MIT

Distribuídos: o helper `defineBackground` de `wxt@0.21.5` e o adaptador `@wxt-dev/browser@0.3.8`. O pacote instalado WXT declara MIT no package.json e no README, mas não contém LICENSE. O texto abaixo acompanha @wxt-dev/browser no mesmo repositório e coincide com a licença raiz consultada em 2026-12-07: https://github.com/wxt-dev/wxt/blob/main/LICENSE. A URL da tag v0.21.5 não estava acessível; a evidência da versão instalada é sua declaração local, não uma licença histórica atribuída a uma tag não verificada.

```text
MIT License

Copyright (c) 2023 Aaron

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## Tailwind CSS — MIT

O CSS gerado incorpora o aviso de `tailwindcss@4.3.5`. Licença do pacote instalado:

```text
MIT License

Copyright (c) Tailwind Labs, Inc.

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## Conhecimento OWASP e traduções — CC-BY-SA-4.0

O pacote incorpora trechos de quatro fontes da OWASP Cheat Sheet Series, revisão `f9bd7a92563e79f8e2e5c5da727ca0929fe4cd89`. Autoria: OWASP Cheat Sheet Series contributors. Fonte, revisão, hashes e adaptações estão em `knowledge/ATTRIBUTION.md`; a licença integral acompanha o build em `knowledge/OWASP-LICENSE.md`.

As traduções pt-BR de nove trechos e dois contextos pais são adaptações do WebSentinelKit sob CC-BY-SA-4.0, identificadas como traduções próprias, com original e referências preservados. Não são traduções oficiais da OWASP; a licença MIT do código não substitui a licença desses textos.

## Modelo e vetores pré-computados

Vetores produzidos com Xenova/all-MiniLM-L6-v2, revisão `b93c588d2682bc2c3ced0fae8a50f3f48004185a`. Não são distribuídos pesos, ONNX runtime ou Transformers.js. A declaração Apache-2.0 foi verificada na revisão posterior `751bff37182d3f1213fa05d7196b954e230abad9`, com os mesmos blobs dos quatro arquivos do modelo. A revisão antiga não declara essa licença no model card. O build inclui `knowledge/MODEL-PROVENANCE.json` e `knowledge/MODEL-LICENSE.txt`.

## Ferramentas de build e limites

WXT inclui dependências de ferramentas; TypeScript, Vite/Rolldown, Vitest e Playwright não são distribuídos como ferramentas na extensão. Lightning CSS (MPL-2.0) pertence à cadeia de geração de CSS: não foram encontrados seus módulos JavaScript renderizados ou binários no pacote final. A lista de módulos renderizados e a inspeção dos arquivos sustentam essa distinção; não se infere distribuição de todo o node_modules a partir do lockfile. O código próprio permanece sob a LICENSE MIT do projeto.
