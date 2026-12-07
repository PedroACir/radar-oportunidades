# Configuração da etapa 1

[Planilha de desenvolvimento](https://docs.google.com/spreadsheets/d/1NwlWqd8ZhyjCx-vv4auwjqX2XjJV6Zxa36npIRuJABQ/edit), criada em Meu Drive/ChatGPT.

Abas: Configurações, Calendário, Notícias, Oportunidades e Execuções. O calendário contém os 84 registros do Excel, com as datas de 2026 e 2027, fontes e status preservados. As colunas derivadas da versão Excel não são importadas como valores atuais: o código recalcula a seleção. O arquivo original não foi alterado.

## Ativar na conta Google

A conexão disponível cria e edita Sheets, mas não publica ou executa projetos Apps Script. Esta etapa ainda requer a criação do projeto na conta:

1. Na planilha, abrir **Extensões → Apps Script**.
2. Criar os arquivos de script `Core`, `Feeds` e `Main`, usando o conteúdo dos arquivos correspondentes em `src/` (o editor usa extensão `.gs`).
3. Nas configurações do projeto, exibir `appsscript.json` e usar o manifesto de `src/appsscript.json`.
4. Em **Propriedades do script**, definir `SPREADSHEET_ID` como `1NwlWqd8ZhyjCx-vv4auwjqX2XjJV6Zxa36npIRuJABQ`.
5. Conferir `FEEDS_JSON` e `FILTROS_JSON` na aba Configurações. Os cinco grupos fornecidos foram carregados; URLs específicos dos Google Alerts ainda faltam.
6. Executar `diagnosticarConfiguracao`, autorizar o acesso solicitado pelo Google e executar `simularColeta`.
7. Executar `executarColetaManual`. Conferir Notícias, Oportunidades e Execuções. Repetir a coleta: URLs já registradas e ocorrências já incluídas não devem se duplicar, e a seleção diária deve permanecer limitada a 10 notícias.

Esta etapa não requer chave Gemini nem webhook Slack. Não criar gatilhos ainda. As permissões solicitadas permitem editar a planilha e consultar feeds externos.

## Filtros

`FILTROS_JSON` contém grupos com `tema` e `clauses`. Dentro de uma cláusula, cada lista de `all` é um grupo de alternativas (OU); todos os grupos precisam ocorrer (E). `exclude` veta somente aquela cláusula. Cláusulas e temas são combinados por OU. `TERMOS_INCLUSAO` e `TERMOS_EXCLUSAO` permitem filtros globais adicionais separados por ponto e vírgula.

O tema do filtro é uma indicação de seleção, não a classificação final do Gemini. Termos são comparados sem distinção de maiúsculas ou acentos, respeitando limites de palavras; siglas como IA não correspondem a trechos de outras palavras.

## Verificações antes de encerrar a etapa

- Comparar os resultados com notícias que deveriam passar e falhar em cada grupo.
- Executar duas vezes no mesmo dia e verificar fila, limite e ausência de duplicações.
- Confirmar as datas do calendário e os registros bloqueados por falta de confirmação.
- Simular falha de um feed e verificar que as outras fontes e os dados anteriores permanecem disponíveis.
- Registrar a URL do projeto Apps Script e a evidência da primeira execução integrada.

As etapas 2–4 permanecem planejadas; a etapa 1 não está ativa automaticamente.
