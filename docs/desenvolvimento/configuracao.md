# Configuração e operação do Radar

A instalação usa uma planilha Google e um projeto Apps Script vinculado. Na instalação existente, abra a [planilha operacional](https://docs.google.com/spreadsheets/d/1NwlWqd8ZhyjCx-vv4auwjqX2XjJV6Zxa36npIRuJABQ/edit) e escolha **Extensões → Apps Script** para acessar o projeto correto.

## Preparar uma instalação

1. Prepare as abas Configurações, Calendário, Notícias, Oportunidades e Execuções com os cabeçalhos que o projeto usa na planilha operacional. Importe os dados do calendário e preserve identificadores, recorrências, datas e status.
2. Carregue todos os módulos de `src/` no projeto vinculado e use o manifesto `src/appsscript.json`. Nas propriedades do script, configure `SPREADSHEET_ID` com o identificador dessa planilha.
3. Configure `FEEDS_JSON`, `GOOGLE_ALERTS_RSS` e `FILTROS_JSON`. O calendário importado é lido da aba Calendário a cada ciclo. O código recalcula quais ocorrências entram na janela.
4. Execute `diagnosticarConfiguracao`, `prepararAbasRadar` e `simularColeta`. Confira os resultados e prossiga para a validação em prévia. A preparação cria Análises e Entregas.

## Filtros

`FILTROS_JSON` contém grupos com `tema` e `clauses`. Dentro de uma cláusula, cada lista de `all` é um grupo de alternativas (OU); todos os grupos precisam ocorrer (E). `exclude` veta somente aquela cláusula. Cláusulas e temas são combinados por OU. `TERMOS_INCLUSAO` e `TERMOS_EXCLUSAO` permitem filtros globais adicionais separados por ponto e vírgula.

O tema do filtro é uma indicação de seleção, não a classificação final do Gemini. Termos são comparados sem distinção de maiúsculas ou acentos, respeitando limites de palavras; siglas como IA não correspondem a trechos de outras palavras.

## Validar análise, notificações e automação

As etapas usam o mesmo projeto Apps Script e criam as abas Análises e Entregas quando necessário. Execute `prepararAbasRadar` para criar as duas abas e conferir o estado das integrações sem revelar credenciais. O novo escopo do manifesto permite gerenciar gatilhos. O Google pode pedir autorização novamente ao executar uma função no editor.

1. **Análise.** Nas propriedades do script, defina `GEMINI_API_KEY`, `GEMINI_MODEL` e `GEMINI_USO_GRATUITO_CONFIRMADO=SIM` somente após verificar que o projeto da chave está sem faturamento e que o modelo escolhido está disponível no nível gratuito. Execute `analisarRadarManual` e confira categorias, notas, explicações e fontes nas abas Análises e Oportunidades. O Radar reserva no máximo 10 tentativas de notícias e 3 de calendário por dia. Tentativas com falha contam no limite e o item continua pendente. Use a notícia e as datas já coletadas para calibrar a pontuação e a associação entre fontes.
2. **Prévia.** Execute `simularNotificacoes` e confira o texto de alertas e do resumo no registro de execução. A prévia usa as análises já gravadas.
3. **Envio.** Configure `SLACK_WEBHOOK_URL` com o webhook vinculado a `#radar-oportunidades` e habilite `SLACK_ENVIO_ATIVO=SIM` quando for o momento de enviar. Execute `enviarNotificacoesRadarManual` para testar a entrega. A aba Entregas guarda o estado de cada mensagem. Em caso de `INCERTO` ou `EM_ENVIO` persistente, confira o canal e defina `RADAR_ENTREGA_CHAVE` e `RADAR_ENTREGA_CONFIRMADA` como `SIM` se a mensagem chegou ou `NAO` se estiver ausente. Execute `conferirEntregaRadar` para registrar o resultado e liberar uma nova tentativa quando necessário.
4. **Agendamento.** Após validar as etapas anteriores e acertar a tolerância de horário, defina `RADAR_TOLERANCIA_GATILHO_CONFIRMADA=SIM` e execute `instalarAutomacaoRadar` com a conta que vai manter o gatilho. Ele coleta os feeds em todos os ciclos de 15 minutos, ao longo do dia. Uma fonte que falhar pode voltar a ser consultada no ciclo seguinte. O resumo vence às 18h do último dia, no horário de Brasília. O próximo ciclo disponível envia com o corte original, mesmo que o Apps Script atrase. Para interromper o ciclo, use `desativarAutomacaoRadar` na conta que instalou o gatilho.

Os segredos ficam nas propriedades do script. A ativação de análise, envio e gatilho depende das confirmações acima. O [preço e a disponibilidade dos modelos](https://ai.google.dev/gemini-api/docs/pricing) podem variar. O [webhook do Slack](https://docs.slack.dev/messaging/sending-messages-using-incoming-webhooks/) envia ao canal selecionado na instalação.

### Preparar um Slack de teste

1. Crie um workspace no [Slack](https://slack.com/get-started#/createnew) e conclua a confirmação da conta. O [plano gratuito](https://slack.com/pricing/free) inclui canais e apps suficientes para a demonstração.
2. No workspace, adicione o canal `#radar-oportunidades` pelo botão **+** da barra lateral. Consulte a [criação de canais](https://slack.com/help/articles/201402297-Create-a-channel).
3. Crie um app chamado **Radar de Oportunidades** em [Slack Apps](https://api.slack.com/apps), selecione o workspace e habilite **Incoming Webhooks**. Use **Add New Webhook to Workspace** e autorize o canal `#radar-oportunidades`.
4. Cole a URL apenas em `SLACK_WEBHOOK_URL` nas propriedades do Apps Script. Recarregue a planilha e escolha **Radar → Testar webhook do Slack**. Essa ação publica uma mensagem identificada como teste e registra o resultado na aba Entregas, sem acionar alertas ou resumos.
5. Depois de conferir a mensagem no canal e verificar `VALIDACAO_ANALISE_PREVIA` em `OK` na aba Execuções, escolha **Radar → Ativar envio automático ao Slack** com a conta que instalou o gatilho. O gatilho passa a enviar alertas de prioridade alta e o resumo mensal. Se trocar a URL, teste o novo webhook antes de ativar o envio por esse menu.

### Exceção até o próximo alerta real

Em 08/12/2026, a configuração `SUSPENDER_TETO_ATE_ALERTA_DESDE` liberou a seleção e análise de notícias ao longo dos ciclos, acima do teto diário da demonstração. Cada ciclo pode reservar até dez chamadas para notícias. A primeira linha `ALERTA` com estado `ENVIADO` e instante igual ou posterior à data configurada encerra a exceção automaticamente. Os registros de teste e as entregas pendentes ou incertas ficam fora desse critério. A aba Execuções informa o estado no campo `tetoDiarioSuspenso`.


## Executar a validação real em modo de prévia

Na aba Configurações, a célula B12 da linha `GOOGLE_ALERTS_RSS` aceita uma URL de feed por linha. O Radar usa essa lista junto com `FEEDS_JSON`, que já contém o Sebrae Nacional. Os links são obtidos no [Google Alerts](https://www.google.com/alerts), em **Mostrar opções → Entregar para → Feed RSS**.

Crie uma chave no [Google AI Studio](https://aistudio.google.com/api-keys) em um projeto no nível gratuito, sem faturamento. Confira a disponibilidade do modelo escolhido no [quadro de preços do Gemini](https://ai.google.dev/gemini-api/docs/pricing). Nas propriedades do script, preencha as três propriedades do Gemini descritas acima. Mantenha `SLACK_ENVIO_ATIVO` ausente ou com valor `NAO` enquanto o teste for em prévia.

No editor do Apps Script, execute as funções na ordem abaixo. Autorize a conta Google se solicitado e confirme a linha de evidência na aba Execuções.

| Função | Prova registrada |
|---|---|
| `validarColetaRealRadar` | Duas coletas reais, leitura de ao menos um Google Alerts, ausência de chaves duplicadas, teto diário e uma falha de fonte isolada em simulação com requisição real. |
| `validarAnaliseEPreviaRadar` | Análises de notícia e calendário com o Gemini real e prévias de alertas elegíveis e do resumo mensal. |
| `ativarRadarEmPrevia` | Com a coleta validada, uma notícia analisada e uma prévia do resumo, instala o gatilho. Se o calendário ainda estiver pendente, registra `EM_VALIDACAO` e retoma a fila sem envios ao Slack. |

Com a coleta já validada, recarregue a planilha e escolha **Radar → Validar e ativar em prévia**. Essa ação executa as duas últimas funções em sequência. Autorize a conta Google caso apareça a solicitação. Se o calendário ainda precisar da primeira análise real, cada ação explícita de validação pode fazer uma tentativa extra após o limite interno de três tentativas. A rotina agendada mantém o limite normal. A cota e a disponibilidade do Gemini continuam valendo.

Após instalar, use o registro de execuções agendadas e a aba Execuções para confirmar a primeira rodada. A entrega real ao Slack e a execução no horário do fechamento mensal seguem como verificações próprias de produção.

## Calibrar categoria, prioridade e associação

Execute `executarCalibracaoRadar` no editor depois de priorizar a validação do calendário real. Cada execução envia apenas um caso ao mesmo Gemini, com uma data de referência fixa para comparar prazos. A rotina compartilha o limite diário com a análise de produção. A aba Calibração registra a versão da régua, o modelo, os campos esperados, o resultado e as divergências. Os casos incluem um exemplo inspirado na notícia já gravada do Simples Nacional e sete cenários de teste. Eles cobrem as cinco categorias, a distinção entre prazo e data do evento, repetição de fonte, prorrogação e edição distinta.

Em cada combinação de versão e modelo, o Radar segue para o próximo caso que ainda carece de resposta válida. `DIVERGENCIA` indica que houve uma resposta para a equipe revisar. Para repetir um caso específico, defina `RADAR_CALIBRACAO_CASO` com o identificador da coluna `caso` e remova a propriedade quando terminar. As execuções gravam somente na aba Calibração e não publicam resultados da calibração no Slack. A régua de pontuação continua com os limites sugeridos no RF-06.
