# Guia de validação futura — V1

Este roteiro descreve capacidades a implementar; Foundation e spikes anteriores não demonstram a V1. Preparar demo exclusivamente local, Chrome e ambiente de build documentados, e base com quatro fontes OWASP, versões, licença e hashes verificáveis.

1. Iniciar análise por gesto na página local, confirmar aba/documento, progresso e quatro estados SEC-005/006/009/010 no Side Panel. Não iniciar requisições ou reload para teste.
2. Exercitar fixtures com e sem estruturas JWT em ambas as áreas; não afirmar validade ou finalidade. Verificar dados indisponíveis e cobertura parcial.
3. Em contexto HTTPS, verificar referência HTTP e distinção entre referência, tentativa e carregamento conhecido; testar script externo com e sem SRI, mesmo domínio e inline. Não inferir bloqueio, upgrade ou validação de SRI.
4. Navegar, trocar documento, fechar aba ou reiniciar worker durante coleta; verificar interrupção e rejeição de mensagens atrasadas sem mistura de contextos. Testar negação/perda de permissão.
5. Inserir apenas canários sintéticos em URLs, storage e conteúdo; inspecionar evidências, mensagens, logs, armazenamento e UI. Nenhum valor bruto deve atravessar fronteiras.
6. Sem IA generativa e sem rede, confirmar scanner e fallback. Demonstrar recuperação semântica local real em Chrome, quatro consultas canônicas e referências válidas; conferir Hit@3 100% e Precision@3 média ≥ 0,50 com relevância fixada previamente e revisão humana. Registrar oito consultas alternativas sem tratá-las como gate.
7. Verificar build limpo, lockfile, licenças, procedência da base e índice, CSP e permissões mínimas; repetir procedimento de reprodução documentado. Executar testes positivos, negativos e de borda e demo local. Resultados não são declarados antes da execução.
