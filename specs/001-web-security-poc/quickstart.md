# Guia de validação futura — V1

Este roteiro descreve capacidades a implementar; Foundation e spikes anteriores não demonstram a V1. Preparar demo exclusivamente local, Chrome e ambiente de build documentados, e base com quatro fontes OWASP, versões, licença e hashes verificáveis.

1. Iniciar análise por gesto na página local, confirmar aba/documento, progresso e quatro estados SEC-005/006/009/010 no Side Panel. Não iniciar requisições ou reload para teste.
2. Exercitar fixtures com e sem estruturas JWT em ambas as áreas; não afirmar validade ou finalidade. Verificar dados indisponíveis e cobertura parcial.
3. Em contexto HTTPS, verificar referência HTTP e distinção entre referência, tentativa e carregamento conhecido; testar script externo com e sem SRI, mesmo domínio e inline. Não inferir bloqueio, upgrade ou validação de SRI.
4. Navegar, trocar documento, fechar aba ou reiniciar worker durante coleta; verificar interrupção e rejeição de mensagens atrasadas sem mistura de contextos. Testar negação/perda de permissão.
5. Inserir apenas canários sintéticos em URLs, storage e conteúdo; inspecionar evidências, mensagens, logs, armazenamento e UI. Nenhum valor bruto deve atravessar fronteiras.
6. Sem IA generativa e sem rede, confirmar scanner e fallback. Demonstrar recuperação semântica local real em Chrome, quatro consultas canônicas e referências válidas; conferir Hit@3 100% e Precision@3 média ≥ 0,50 com relevância fixada previamente e revisão humana. Registrar oito consultas alternativas sem tratá-las como gate.
7. Verificar build limpo, lockfile, licenças, procedência da base e índice, CSP e permissões mínimas; repetir procedimento de reprodução documentado. Executar testes positivos, negativos e de borda e demo local. Resultados não são declarados antes da execução.

## Scanner de quatro regras — incremento 2

O scanner V06–V09 está disponível para validação funcional; siga [demo/README.md](../../demo/README.md) para certificado temporário, servidor HTTP/HTTPS local, build, instalação e matriz de resultados esperados. As recomendações são determinísticas e offline. O incremento 3 acrescenta a recuperação descrita abaixo, aprovada pela revisão humana final. V12 permanece um gate obrigatório para publicação.

## Incremento 3 encerrado por GO humano

V10 e V11 concluídas; fundamentação e expansão SEC-006 aprovadas pelo responsável. Recarregue a extensão compilada e analise a fixture positiva: cada finding deve apresentar Related knowledge com três trechos e referências versionadas, separados da recomendação determinística. Siga `demo/README.md` e `knowledge/REVIEW.md`. O teste instrumentado pendente no Chrome passou após ajuste da observação do JSON e confirmou os 12 trechos reais; limites e detalhes em `knowledge/README.md`. V12 permanece obrigatória e não iniciada.

## Aceitação planejada da internacionalização — V13/V14, não executada

Na V13: iniciar em en-US, selecionar pt-BR no Side Panel e voltar a en-US após uma análise, sem novo scan ou coleta. Conferir todos os estados, findings, recomendações, severidades, duas confianças, mensagens, cobertura e limitações. Comparar IDs/estados/valores e ordem dos hits antes/depois da troca: devem ser os mesmos. Confirmar traduções OWASP locais identificadas, acesso ao original, referências/atribuições/licenças e fallback para original quando faltar tradução ou mudar seu hash/revisão. Repetir offline, sem requisições de tradução/modelo. Verificar completude dos dicionários TypeScript. V14 repete o aceite bilíngue no pacote final; V12 mantém seu gate obrigatório de segurança. Este roteiro é futuro, não uma validação já executada.

## Expansão contextual SEC-006 — aprovada com ressalva preservada

Após `pnpm build`, recarregue a extensão e analise a fixture positiva. Na seção de conhecimento de SEC-006, os três trechos e scores devem permanecer iguais, seguidos de **Expanded source context · SEC-006**. Os pais `third-party-js-002` e `html5-006` aparecem uma vez cada; os filhos `html5-006-002` e `html5-006-001` apontam ao mesmo pai HTML5. Os pais exibem texto completo, fonte/revisão/licença, sem score de cosseno. A frase “steal all the data in these objects” fica inteira no texto pai. Conferir a interpretação da fonte sem considerar menor persistência uma proteção contra JavaScript. As outras três regras não exibem essa expansão. Fallback de contexto é exercitado em testes. V11 foi aprovada mantendo o pai como contexto adicional, sem alegar afirmação literal OWASP sobre JWT em sessionStorage. V12 não foi iniciada e permanece obrigatória para publicar.
