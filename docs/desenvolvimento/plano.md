# Plano de desenvolvimento

Usaremos um único projeto Apps Script e uma planilha Google Sheets. Cada entrega precisa de validação antes da seguinte. As quatro etapas abaixo organizam o trabalho sem substituir os épicos e histórias.

| Etapa | Escopo | Épicos e histórias | Requisitos | Situação |
|---|---|---|---|---|
| 1 — Coleta e armazenamento | RSS/Atom, filtros, calendário, persistência e duplicações por URL | EP001; HU01 e parte de HU02 | RF-01 a RF-04; RNF-01, RNF-04 e RNF-05 | Validação real concluída com Sebrae e um feed do Google Alerts |
| 2 — Análise | Gemini, associação por evento, pontuação e explicação | EP002; HU03; conclusão de HU02 | RF-04 a RF-07; RNF-03 e RNF-05 | Notícia e ocorrência de calendário analisadas pelo Gemini. Calibração com os casos de referência pendente |
| 3 — Notificações | Alertas, resumo mensal e controle de envios | EP003; HU04 e HU05 | RF-08 a RF-12; RNF-02 a RNF-04 | Primeiro alerta de produção entregue. Primeiro envio mensal pendente |
| 4 — Automação e recuperação | Agendamento, retomada, limites e testes do fluxo completo | EP001 a EP003; HU01 a HU05 | RF-01, RF-09 e RF-10; RNF-02, RNF-04 e RNF-05 | Coleta e alerta agendados confirmados. Acompanhar recuperação e fechamento mensal |

## Etapa 1

- Guardar entradas de RSS e Atom com texto disponível, fonte, publicação e instante da coleta.
- Aplicar os cinco grupos fornecidos pela equipe; preservar E/OU e exclusões por consulta.
- Guardar notícias excedentes na fila e selecionar até 10 por dia para a etapa de análise. A ordem inicial é a de chegada; empates usam a URL. O teto de análise continua valendo na etapa 2, inclusive para itens selecionados em dias anteriores.
- Evitar duplicações de URLs normalizadas. Notícias diferentes sobre o mesmo evento só serão reunidas na etapa 2.
- Ler o calendário importado, recalcular ocorrências e aplicar as regras de janela e datas provisórias aprovadas.
- Registrar falhas por fonte e preservar entradas já salvas. Usar trava para evitar coletas concorrentes.
- Oferecer execução manual e simulação sem gravação. Nenhum gatilho, chamada à IA ou envio ao Slack nesta etapa.

A aba Notícias separa descoberta (`coleta`) de seleção (`diaSelecao`). Os eventos do calendário são tratados separadamente do limite de 10 notícias, conforme a proposta técnica; o custo de análise de eventos também deverá ser limitado na etapa 2. Os registros do calendário entram como candidatos, sem categoria ou prioridade inventadas.

**Validação real:** em 07/12/2026, o Sebrae e um feed do Google Alerts responderam nas duas coletas. O teste confirmou ausência de duplicações e falha de fonte isolada. O resultado está na aba Execuções.

## Etapa 2

Integrar o Gemini por HTTP com resposta JSON validada. O código calcula a prioridade a partir das notas; a equipe calibra os critérios com exemplos. Associar notícias diferentes do mesmo evento, registrar novas fontes e definir quando uma atualização é relevante. A régua inicial usa a proposta do RF-06. O Radar associa fontes a uma chave existente apenas quando o modelo seleciona uma ocorrência apresentada como candidata. Uma prioridade que passe a Alta, ou uma avaliação Alta com ação ou prazo materialmente alterado, gera uma nova versão de alerta. Essa regra é inicial e requer calibração com exemplos. Usar recursos gratuitos, com aprovação prévia para qualquer gasto.

## Etapa 3

Preparar primeiro as mensagens em modo de teste. Integrar o Slack, controlar alertas por oportunidade/versão e resumos por período. Preservar registros após o fechamento para o resumo seguinte. Entregas com resultado incerto precisam de conferência antes de repetir o envio.

## Etapa 4

Em 08/12/2026, a coleta passou a rodar em todos os ciclos de 15 minutos, em qualquer horário. O ciclo coleta, analisa a fila e envia alertas de prioridade Alta. O resumo continua com corte às 18h do último dia do mês em America/Sao_Paulo e é enviado no ciclo disponível após o fechamento. Verificar retomada após falhas, limite diário e ausência de notificações duplicadas.

## Código e testes

- `src/Core.js`: filtros, URLs, fila e datas, sem dependência de serviços Google.
- `src/Feeds.js`: leitura de RSS/Atom com XmlService.
- `src/Main.js`: leitura e gravação no Sheets, HTTP e execução manual.
- `src/Analise.js` registra análises, associa fontes e aplica a régua inicial.
- `src/Calibracao.js` compara saídas do Gemini com oito casos de referência e grava a evidência na aba Calibração.
- `src/Notificacoes.js` prepara alertas e resumos, registra envios e trata entregas incertas.
- `src/Automacao.js` coordena o ciclo e gerencia o gatilho.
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
- Primeira coleta manual registrada no Sheets em 07/12/2026, às 10h49 de Brasília, com status `OK`, uma notícia do Sebrae Nacional e 15 ocorrências do calendário. O agendamento fica para a etapa 4.
- Correção verificada com um teste que simula uma seleção anterior devolvida como data pelo Sheets e novas entradas na reexecução. Atualização aplicada e conferida no Apps Script via `clasp`.
- O Gemini analisou uma notícia e uma ocorrência do calendário em 07/12/2026. A planilha registrou `VALIDACAO_ANALISE_PREVIA` com `OK`. A fila registrou uma indisponibilidade `503` numa tentativa posterior de análise do calendário.
- Em 08/12/2026, a coleta agendada registrou `OK` às 08h10 de Brasília. Às 08h55, o gatilho enviou ao Slack um teste identificado com uma oportunidade real de prioridade Alta. A entrega foi registrada como `ENVIADO` com origem `GATILHO`.
- Às 09h10, o gatilho habilitou o envio automático e entregou o primeiro alerta de produção. `ATIVACAO_SLACK` e `NOTIFICACOES` registraram `OK`, com um alerta enviado, zero falhas e zero alertas fora do prazo. A reexecução simulada com essa entrega real gerou zero alertas adicionais.
- Os testes locais cobrem associação de fontes, teto diário, corte mensal, entregas incertas e instalação do gatilho. A simulação de fechamento de dezembro com as oportunidades reais incluiu dois registros e gerou uma única parte. O envio do resumo no fechamento real continua pendente.
- A primeira notícia real passou na comparação de categoria, prioridade e prazo com o caso de referência. A análise histórica marcou mudança material sem evento anterior. A régua atual elimina essa inconsistência nas novas avaliações. A execução dos oito casos com o Gemini continua pendente.

## Revisão operacional

Conferência de 9 de dezembro de 2026. Os horários abaixo usam Brasília. A suíte local passou nos 53 testes. As evidências de produção vêm das abas Notícias, Análises, Execuções e Entregas. A revisão consultou o histórico existente, sem gerar mensagens adicionais.

| Escopo | Evidência | Limite da validação |
|---|---|---|
| EP001 · HU01–02 · RF-01–04 | A coleta das 08h55 registrou 36 feeds do Google Alerts lidos, zero falhas e 23 notícias na fila. Há registros agendados ao longo da manhã. Há testes de reexecução e URL normalizada. | O intervalo é nominal. Entre os registros das 08h25 e 08h55 há uma lacuna de meia hora. O histórico consultado não identifica a causa. |
| EP002 · HU02–03 · RF-04–07 | Há análises de notícias e calendário, categorias, prioridades e explicações. O código calcula a pontuação e restringe as associações a eventos candidatos. | Falta concluir os oito casos de calibração com o modelo real e conferir a fidelidade dos prazos e justificativas. |
| EP003 · HU04 · RF-08–09 e RF-12 | A aba Entregas contém sete alertas de produção com aceite do Slack, dois alertas invalidados e quatro mensagens de teste. À 00h12 de 09/12 houve cinco aceites, incluindo duas pautas do calendário e três notícias. | O aceite comprova a integração. A equipe ainda precisa avaliar relevância e precisão do conteúdo. |
| EP003 · HU05 · RF-10–11 | Testes e simulação cobrem o corte mensal, itens já alertados e inclusão no período seguinte. | Falta observar o primeiro resumo real e reconciliar suas partes e itens com a planilha. |
| RNF-01–05 | Acesso pelas ferramentas, confirmação de entrega, controle de tentativas e tratamento de resultados incertos estão implementados. | Perfis corporativos são uma entrega futura. Clareza, confiabilidade e prazo de cinco dias precisam de acompanhamento contínuo. |

### Alertas e limites

Em 08/12 às 15h41, o webhook aceitou o alerta sobre jornada de trabalho. Esse foi o primeiro registro elegível após o início da suspensão do teto. Em 09/12 às 08h55, Execuções já registrava `tetoDiarioSuspenso=false`. Os dois alertas invalidados e as mensagens de teste ficaram fora desse critério.

O teto normal é de dez notícias selecionadas e até dez tentativas de análise de notícias por dia, com três tentativas diárias separadas para calendário. O estoque na fila pode superar dez. As tentativas com falha também consomem orçamento. A suspensão autoriza até dez tentativas de notícias por ciclo e preserva o teto do calendário. Os limites e a disponibilidade do provedor continuam valendo. No Slack, a rotina despacha até oito mensagens aceitas por tipo por passagem. Não há uma franquia editorial diária ou mensal de alertas.

### Achados para a calibração

- **Afirmações sem apoio no trecho coletado.** O alerta sobre MEI em 2027 menciona uma lei específica e fixa 1º de janeiro. A manchete e o trecho preservados em Notícias abordam faturamento e desenquadramento, mas não identificam essa lei nem esse dia. No alerta sobre jornada de trabalho, o texto fixa 31 de dezembro quando a entrada menciona apenas o mês. São lacunas de evidência editorial, independentemente da validade jurídica das afirmações.
- **Correspondência entre manchete e trecho.** Duas entregas sobre manchetes alheias ao MEI foram invalidadas. O filtro atualizado exige um termo da cláusula no título dos itens do Google Alerts. Acompanhar também notícias úteis que essa restrição possa excluir.
- **Prazo de entrega.** A fila observada e as tentativas consumidas por indisponibilidade do Gemini podem atrasar notícias importantes. O código sinaliza alertas preparados depois de cinco dias. Para avaliar o RNF-02, comparar o instante da coleta ao aceite efetivo, incluindo espera na fila de envio.
