# Validação planejada — WebSentinelKit v1.1.0

**Escopo**: roteiro de validação das seis regras implementadas na v1.1.0. T005 concluída com revisão humana aprovada; ver [REVIEW.md](../../knowledge/v1.1/REVIEW.md). Para a demonstração integrada, usar `https://127.0.0.1:4443/six-rules.html` conforme [demo/README.md](../../demo/README.md).

## Pré-requisitos

- Node.js/pnpm e dependências do workspace já instaladas.
- Chrome instalado para cenários de extensão/browser.
- Para regenerar somente vetores das duas novas queries: pesos do modelo da revisão fixada, previamente verificados e autorizados. Build e uso normal não devem baixar modelos.

## Verificações direcionadas

1. Executar testes dos novos coletores, contratos e evaluator:

```bash
pnpm exec vitest run tests/collectors/forms.test.ts tests/collectors/meta-csp.test.ts tests/contracts/scan-model.test.ts tests/contracts/results.test.ts tests/security/scanner.test.ts
```

2. Executar testes de painel e knowledge:

```bash
pnpm exec vitest run tests/sidepanel/results.test.tsx tests/sidepanel/i18n.test.tsx tests/knowledge/retrieve.test.ts tests/knowledge/load.test.ts
```

3. Executar os gates existentes:

```bash
pnpm test
pnpm typecheck
pnpm build
pnpm test:browser
```

## Cenários esperados

- Fixture HTTPS com `action` HTTP falha SEC-015; `formaction` HTTP também falha mesmo com ação padrão HTTPS. Destinos HTTP relativos resolvidos corretamente falham; valores HTTPS passam com cobertura completa; página HTTP é inaplicável.
- A evidência e as mensagens contêm somente esquema/categoria. Canários de URL, input e valores não aparecem em fronteiras, UI ou logs. Nenhum formulário é submetido.
- CSP meta com token aplicável em `script-src` ou fallback `default-src` falha SEC-002; `script-src` sem token prevalece sobre `default-src`; `script-src-elem`/`script-src-attr` isolados não produzem finding.
- Sem CSP meta ou sem diretiva aplicável, SEC-002 é `NOT_EVALUATED`, nunca `PASSED` por ausência presumida. Conteúdo bruto de política não sai do coletor.
- O resultado tem seis avaliações; as quatro regras existentes mantêm os mesmos resultados; UI EN/PT-BR e consentimento explícito permanecem funcionais.
- Os quatro top 3/métricas anteriores e seus vetores são idênticos. As duas queries novas atendem aos critérios congelados e à revisão humana de sustentação. O manifesto mantém as mesmas permissões.

## Limites de prova

Testes unitários não comprovam execução no Chrome nativo nem privacidade de todas as fronteiras. Registrar separadamente cenários automatizados, manuais e não observáveis; não promover limites inconclusivos a PASS. A recuperação semântica é complementar, nunca condição para avaliação determinística.
