# Plano de desenvolvimento

Usaremos um único projeto Apps Script e uma planilha Google Sheets. Cada entrega precisa de validação antes da seguinte. As quatro etapas abaixo organizam o trabalho sem substituir os épicos e histórias.

| Etapa | Escopo | Épicos e histórias | Requisitos | Situação |
|---|---|---|---|---|
| 1 — Coleta e armazenamento | RSS/Atom, filtros, calendário, persistência e duplicações por URL | EP001; HU01 e parte de HU02 | RF-01 a RF-04; RNF-01, RNF-04 e RNF-05 | Código local e planilha preparados; publicação e validação integrada pendentes |
| 2 — Análise | Gemini, associação por evento, pontuação e explicação | EP002; HU03; conclusão de HU02 | RF-04 a RF-07; RNF-03 e RNF-05 | Planejada |
| 3 — Notificações | Alertas, resumo mensal e controle de envios | EP003; HU04 e HU05 | RF-08 a RF-12; RNF-02 a RNF-04 | Planejada |
| 4 — Automação e recuperação | Agendamento, retomada, limites e testes do fluxo completo | EP001 a EP003; HU01 a HU05 | RF-01, RF-09 e RF-10; RNF-02, RNF-04 e RNF-05 | Planejada |

## Etapa 1

- Guardar entradas de RSS e Atom com texto disponível, fonte, publicação e instante da coleta.
- Aplicar os cinco grupos fornecidos pela equipe; preservar E/OU e exclusões por consulta.
- Guardar notícias excedentes na fila e selecionar até 10 por dia para a etapa de análise. A ordem inicial é a de chegada; empates usam a URL. O teto de análise continua valendo na etapa 2, inclusive para itens selecionados em dias anteriores.
- Evitar duplicações de URLs normalizadas. Notícias diferentes sobre o mesmo evento só serão reunidas na etapa 2.
- Ler o calendário importado, recalcular ocorrências e aplicar as regras de janela e datas provisórias aprovadas.
- Registrar falhas por fonte e preservar entradas já salvas. Usar trava para evitar coletas concorrentes.
- Oferecer execução manual e simulação sem gravação. Nenhum gatilho, chamada à IA ou envio ao Slack nesta etapa.

A aba Notícias separa descoberta (`coleta`) de seleção (`diaSelecao`). Os eventos do calendário são tratados separadamente do limite de 10 notícias, conforme a proposta técnica; o custo de análise de eventos também deverá ser limitado na etapa 2. Os registros do calendário entram como candidatos, sem categoria ou prioridade inventadas.

**Para concluir:** publicar o Apps Script, autorizar na conta Google e validar uma coleta real e sua repetição; configurar os feeds do Google Alerts quando disponíveis. O feed nacional do Sebrae respondeu como RSS na verificação externa. Os testes locais usam serviços Google simulados e não substituem a execução na conta.

## Etapa 2

Integrar o Gemini por HTTP com resposta JSON validada. O código calcula a prioridade a partir das notas; a equipe calibra os critérios com exemplos. Associar notícias diferentes do mesmo evento, registrar novas fontes e definir quando uma atualização é relevante. Usar recursos gratuitos; qualquer gasto exige aprovação prévia.

## Etapa 3

Preparar primeiro as mensagens em modo de teste. Integrar o Slack, controlar alertas por oportunidade/versão e resumos por período. Preservar registros após o fechamento para o resumo seguinte. Entregas com resultado incerto precisam de conferência antes de repetir o envio.

## Etapa 4

Programar coleta diária às 8h e resumo no último dia às 18h, no fuso America/Sao_Paulo. Gatilhos do Apps Script podem atrasar: validar com o solicitante a tolerância antes de ativar o agendamento. O corte de dados do resumo permanece às 18h. Verificar retomada após falhas, limite diário e ausência de notificações duplicadas.

## Código e testes

- `src/Core.js`: filtros, URLs, fila e datas, sem dependência de serviços Google.
- `src/Feeds.js`: leitura de RSS/Atom com XmlService.
- `src/Main.js`: leitura e gravação no Sheets, HTTP e execução manual.
- `src/appsscript.json`: fuso, runtime e permissões.
- `config/filtros.json`: cinco grupos de consultas.
- `tests/`: regras e integração simulada; executar `npm test` (Node 18 ou superior, sem dependências).

Veja a [configuração e ativação](configuracao.md) e as [interpretações dos filtros](filtros.md).

## Evidências desta entrega

- Planilha nativa criada, com cinco abas, fuso America/Sao_Paulo e os 84 registros conferidos célula a célula com a extração do Excel.
- Cinco grupos de filtros (24 cláusulas) carregados e conferidos.
- Feed nacional do Sebrae acessível e identificado como RSS 2.0.
- Testes de regras, extração RSS/Atom e integração simulada com Sheets; sem chamadas Gemini ou Slack.
- Formatação conferida por metadados (cabeçalhos, congelamento e larguras); inspeção visual no navegador não disponível.
- Código ainda não publicado no Apps Script; nenhuma coleta executada na planilha e nenhum agendamento ativo.
