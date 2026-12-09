# Contribuindo para o WebSentinelKit

Obrigado pelo interesse em contribuir. Este guia resume o fluxo mínimo para
abrir uma contribuição pequena, revisável e sem duplicar trabalho.

## Antes de começar

- Verifique issues e pull requests abertos para confirmar que a mudança ainda
  não existe.
- Prefira PRs pequenos e focados: um problema por PR.
- O projeto segue desenvolvimento orientado por especificação (SDD) e TDD:
  especificação, plano e tarefas precedem a implementação em
  [`specs/001-web-security-poc/`](specs/001-web-security-poc/). Mudanças de
  regra ou de comportamento devem vir acompanhadas de teste positivo, negativo
  e de borda, quando aplicável.

## Ambiente

Requisitos (os mesmos do README):

- Node.js 24
- pnpm 11.1.2 ou compatível dentro da faixa declarada em `package.json`
- Python 3 e OpenSSL (somente para a fixture de demonstração)
- Chrome instalado (para `pnpm test:browser`)

```bash
pnpm install --frozen-lockfile
pnpm test
pnpm typecheck
pnpm build
pnpm test:browser
```

Execute pelo menos `pnpm test` e `pnpm typecheck` antes de abrir o PR e
descreva no corpo do PR o que foi executado — e o que não foi.

## Privacidade e segurança (não negociável)

- Nunca adicione tokens, chaves, cookies, URLs completas com credenciais ou
  valores reais de `localStorage`/`sessionStorage` em fixtures, testes,
  capturas de tela ou descrições de PR. Use apenas valores sintéticos.
- Evidências continuam sanitizadas: chaves de storage, partes de tokens e URLs
  completas de recursos não devem ser expostas.
- Findings são estruturais: não afirmam exploração nem vulnerabilidade
  confirmada. Não eleve severidade sem evidência correspondente.
- Os coletores são serializados via `chrome.scripting`: helpers usados por
  `inspectStorage`/`inspectResources` devem permanecer dentro da própria
  função, como já documentado no código.
- Não transmita dados analisados para serviços externos; não há backend neste
  projeto.

## Estilo do PR

- Título curto no padrão usado no histórico (`feat(scope): ...`,
  `docs: ...`, `fix(scope): ...`).
- Corpo com: problema, mudança feita, testes executados e limitações.
- Se a mudança tocar textos em português, verifique o equivalente em inglês
  (e vice-versa); a interface tem en-US por padrão e pt-BR alternativo.
- Não altere rankings, embeddings ou métricas históricas de
  [`knowledge/`](knowledge/) sem registro em `VALIDATION.md`/`REVIEW.md`.

---

## English summary

Small, focused PRs are preferred; check open issues/PRs first to avoid
duplication. The project uses specification-driven development and TDD, so
behavior changes should include positive, negative and boundary tests.
Requirements: Node.js 24, pnpm 11.1.2 (see `package.json`), Python 3/OpenSSL
for the demo fixture, and Chrome for browser tests. Run `pnpm test` and
`pnpm typecheck` before opening a PR and state what was (and was not) run.
Never commit real tokens, keys, cookies, credentialed URLs or storage values —
synthetic fixtures only. Evidence stays sanitized, findings are structural
(not confirmed vulnerabilities), collectors must keep their helpers inside
the serialized function, and analyzed data is never sent to external services.
