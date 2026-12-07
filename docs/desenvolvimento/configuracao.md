# Configuração da etapa 1

[Planilha de desenvolvimento](https://docs.google.com/spreadsheets/d/1NwlWqd8ZhyjCx-vv4auwjqX2XjJV6Zxa36npIRuJABQ/edit), criada em Meu Drive/ChatGPT.

[Projeto Apps Script vinculado](https://script.google.com/u/0/home/projects/1_BZZIm8x-PkkDYvCg08RwUf4HA5lJpgP3kgWms5TXBMPIXcKeg2PzUKo/edit), informado pelo responsável pela configuração.

Abas: Configurações, Calendário, Notícias, Oportunidades e Execuções. O calendário contém os 84 registros do Excel, com as datas de 2026 e 2027, fontes e status preservados. As colunas derivadas da versão Excel não são importadas como valores atuais: o código recalcula a seleção. O arquivo original não foi alterado.

## Configuração inicial na conta Google

Para configurar o projeto na conta, use o editor vinculado à planilha. As funções manuais são executadas diretamente no editor.

1. Na planilha, abrir **Extensões → Apps Script**.
2. Criar os arquivos de script `Core`, `Feeds` e `Main`, usando o conteúdo dos arquivos correspondentes em `src/` (o editor usa extensão `.gs`).
3. Nas configurações do projeto, exibir `appsscript.json` e usar o manifesto de `src/appsscript.json`.
4. Em **Propriedades do script**, definir `SPREADSHEET_ID` como `1NwlWqd8ZhyjCx-vv4auwjqX2XjJV6Zxa36npIRuJABQ`.
5. Conferir `FEEDS_JSON` e `FILTROS_JSON` na aba Configurações. Os cinco grupos fornecidos foram carregados; URLs específicos dos Google Alerts ainda faltam.
6. Executar `diagnosticarConfiguracao`, autorizar o acesso solicitado pelo Google e executar `simularColeta`.
7. Executar `executarColetaManual`. Conferir Notícias, Oportunidades e Execuções. Repetir a coleta: URLs já registradas e ocorrências já incluídas não devem se duplicar, e a seleção diária deve permanecer limitada a 10 notícias.

Esta etapa não requer chave Gemini nem webhook Slack. Não criar gatilhos ainda. As permissões solicitadas permitem editar a planilha e consultar feeds externos.

## Retomar a validação

A aba Execuções registra a primeira coleta em 07/12/2026 às 10h49 (Brasília), com status `OK`: uma notícia da Agência Sebrae Nacional e 15 ocorrências do calendário. O único feed configurado nessa coleta era o da Agência Sebrae Nacional. A inspeção das oportunidades confirmou chaves únicas entre as 15 ocorrências e exibição de “janeiro” nas três ocorrências provisórias de volta às aulas selecionadas.

A correção de [`Main`](../../src/Main.js) já está no Apps Script. A leitura via `clasp` após o envio confirmou o conteúdo dos cinco arquivos do projeto. A correção conta também seleções anteriores armazenadas pelo Sheets como células de data.

1. Executar `simularColeta` e conferir `falhas` no Registro de execução. Depois executar `executarColetaManual` duas vezes no mesmo dia. Conferir se URLs e chaves de calendário já existentes aparecem uma única vez e se a coluna `diaSelecao` registra até 10 notícias para o dia. O feed pode trazer notícias novas entre as coletas.
2. Incluir em `FEEDS_JSON` os endereços RSS dos alertas da equipe e repetir a simulação para verificar a leitura das fontes configuradas. Confirmar o caso de falha de uma fonte com uma configuração temporária de teste, preservando a configuração de uso.

## Filtros

`FILTROS_JSON` contém grupos com `tema` e `clauses`. Dentro de uma cláusula, cada lista de `all` é um grupo de alternativas (OU); todos os grupos precisam ocorrer (E). `exclude` veta somente aquela cláusula. Cláusulas e temas são combinados por OU. `TERMOS_INCLUSAO` e `TERMOS_EXCLUSAO` permitem filtros globais adicionais separados por ponto e vírgula.

O tema do filtro é uma indicação de seleção, não a classificação final do Gemini. Termos são comparados sem distinção de maiúsculas ou acentos, respeitando limites de palavras; siglas como IA não correspondem a trechos de outras palavras.

## Verificações antes de encerrar a etapa

- Comparar os resultados com notícias que deveriam passar e falhar em cada grupo.
- Executar duas vezes no mesmo dia e verificar fila, limite e ausência de duplicações.
- Confirmar as datas do calendário e os registros bloqueados por falta de confirmação.
- Simular falha de um feed e verificar que as outras fontes e os dados anteriores permanecem disponíveis.
- Registrar a URL do projeto Apps Script e a evidência da primeira execução integrada.

O código das etapas 2–4 está no Apps Script. A confirmação da coleta real e a autorização da conta precedem a ativação do gatilho.

## Validar análise, notificações e automação

As etapas usam o mesmo projeto Apps Script e criam as abas Análises e Entregas quando necessário. Execute `prepararAbasRadar` para criar as duas abas e conferir o estado das integrações sem revelar credenciais. O novo escopo do manifesto permite gerenciar gatilhos. O Google pode pedir autorização novamente ao executar uma função no editor.

1. **Análise.** Nas propriedades do script, defina `GEMINI_API_KEY`, `GEMINI_MODEL` e `GEMINI_USO_GRATUITO_CONFIRMADO=SIM` somente após verificar que o projeto da chave está sem faturamento e que o modelo escolhido está disponível no nível gratuito. Execute `analisarRadarManual` e confira categorias, notas, explicações e fontes nas abas Análises e Oportunidades. O Radar reserva no máximo 10 tentativas de notícias e 3 de calendário por dia. Tentativas com falha contam no limite e o item continua pendente. Use a notícia e as datas já coletadas para calibrar a pontuação e a associação entre fontes.
2. **Prévia.** Execute `simularNotificacoes` e confira o texto de alertas e do resumo no registro de execução. A prévia usa as análises já gravadas.
3. **Envio.** Configure `SLACK_WEBHOOK_URL` com o webhook vinculado a `#radar-oportunidades` e habilite `SLACK_ENVIO_ATIVO=SIM` quando for o momento de enviar. Execute `enviarNotificacoesRadarManual` para testar a entrega. A aba Entregas guarda o estado de cada mensagem. Em caso de `INCERTO` ou `EM_ENVIO` persistente, confira o canal e defina `RADAR_ENTREGA_CHAVE` e `RADAR_ENTREGA_CONFIRMADA` como `SIM` se a mensagem chegou ou `NAO` se estiver ausente. Execute `conferirEntregaRadar` para registrar o resultado e liberar uma nova tentativa quando necessário.
4. **Agendamento.** Após validar as etapas anteriores e acertar a tolerância de horário, defina `RADAR_TOLERANCIA_GATILHO_CONFIRMADA=SIM` e execute `instalarAutomacaoRadar` com a conta que vai manter o gatilho. Ele verifica o ciclo a cada 15 minutos, coleta a partir das 08h e permite nova tentativa de coleta parcial após uma hora. O resumo vence às 18h do último dia, no horário de Brasília. O próximo ciclo disponível envia com o corte original, mesmo que o Apps Script atrase. Para interromper o ciclo, use `desativarAutomacaoRadar` na conta que instalou o gatilho.

Os segredos ficam nas propriedades do script. A ativação de análise, envio e gatilho depende das confirmações acima. O [preço e a disponibilidade dos modelos](https://ai.google.dev/gemini-api/docs/pricing) podem variar. O [webhook do Slack](https://docs.slack.dev/messaging/sending-messages-using-incoming-webhooks/) envia ao canal selecionado na instalação.

### Preparar um Slack de teste

1. Crie um workspace no [Slack](https://slack.com/get-started#/createnew) e conclua a confirmação da conta. O [plano gratuito](https://slack.com/pricing/free) inclui canais e apps suficientes para a demonstração.
2. No workspace, adicione o canal `#radar-oportunidades` pelo botão **+** da barra lateral. Consulte a [criação de canais](https://slack.com/help/articles/201402297-Create-a-channel).
3. Crie um app chamado **Radar de Oportunidades** em [Slack Apps](https://api.slack.com/apps), selecione o workspace e habilite **Incoming Webhooks**. Use **Add New Webhook to Workspace** e autorize o canal `#radar-oportunidades`.
4. Cole a URL apenas em `SLACK_WEBHOOK_URL` nas propriedades do Apps Script. Recarregue a planilha e escolha **Radar → Testar webhook do Slack**. Essa ação publica uma mensagem identificada como teste e registra o resultado na aba Entregas, sem acionar alertas ou resumos.
5. Depois de conferir a mensagem no canal e verificar `VALIDACAO_ANALISE_PREVIA` em `OK` na aba Execuções, escolha **Radar → Ativar envio automático ao Slack** com a conta que instalou o gatilho. O gatilho passa a enviar alertas de prioridade alta e o resumo mensal. Se trocar a URL, teste o novo webhook antes de ativar o envio por esse menu.


## Executar a validação real em modo de prévia

Na aba Configurações, a célula B12 da linha `GOOGLE_ALERTS_RSS` aceita uma URL de feed por linha. O Radar usa essa lista junto com `FEEDS_JSON`, que já contém o Sebrae Nacional. Os links são obtidos no [Google Alerts](https://www.google.com/alerts), em **Mostrar opções → Entregar para → Feed RSS**.

Crie uma chave no [Google AI Studio](https://aistudio.google.com/api-keys) em um projeto no nível gratuito, sem faturamento. O modelo `gemini-3.1-flash-lite` consta no [nível gratuito](https://ai.google.dev/gemini-api/docs/pricing#gemini-3.1-flash-lite). Nas propriedades do script, preencha as três propriedades do Gemini descritas acima. Mantenha `SLACK_ENVIO_ATIVO` ausente ou com valor `NAO` enquanto o teste for em prévia.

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

Em cada combinação de versão e modelo, o Radar segue para o próximo caso que ainda carece de resposta válida. `DIVERGENCIA` indica que houve uma resposta para a equipe revisar. Para repetir um caso específico, defina `RADAR_CALIBRACAO_CASO` com o identificador da coluna `caso` e remova a propriedade quando terminar. As execuções gravam somente na aba Calibração e deixam o Slack em prévia. A régua de pontuação continua com os limites sugeridos no RF-06.
