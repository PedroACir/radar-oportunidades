# Requisitos funcionais

**Situação:** em validação com a equipe.

Identificadores preservados do [levantamento inicial](../../requisitos/radar-oportunidades-requisitos-v0.1.md). Decisões atualizadas em 08/12/2026. **Definido** indica uma decisão registrada; **A completar**, uma decisão pendente; **Proposto**, uma sugestão ainda não aprovada.

Descrevem o que o Radar deve fazer. Os identificadores abaixo pertencem a este documento e serão mantidos nas próximas revisões dele.

### Coletar dados filtrados

| ID | Requisito | Situação |
|---|---|---|
| RF-01 | Coletar todos os dias, a cada ciclo agendado de 15 minutos no horário de Brasília, informações do Google Alerts com os filtros existentes, dos feeds da Agência Sebrae e do arquivo Calendário de Datas do Radar Sebrae.xlsx. Considerar uma janela padrão de 60 dias, ampliada para a antecedência específica do evento quando ela for maior. | Cadência revisada em 08/12/2026. Fontes e janela definidas. |
| RF-02 | Aplicar os filtros e termos de exclusão mantidos pela equipe interna, encaminhando para análise apenas informações que atendam a esses critérios. | Definido. |
| RF-03 | Registrar os dados coletados no Google Sheets, mantendo a fonte e a data da coleta para consulta pela equipe. | Definido. |
| RF-04 | Evitar repetições e reunir notícias de diferentes fontes sobre o mesmo evento em uma única oportunidade. Avaliar a relevância das atualizações pelos critérios de urgência, alcance, impacto no negócio e prazo do RF-06. | Regra inicial implementada. Precisão das associações em calibração. |

### Analisar

| ID | Requisito | Situação |
|---|---|---|
| RF-05 | Analisar as informações selecionadas com o Gemini e classificar cada oportunidade em uma das categorias: Mudança e dúvida, Risco, Oportunidade, Comportamento ou Momento. | Definido. |
| RF-06 | Avaliar urgência, alcance, impacto no negócio e prazo para atribuir prioridade alta, média ou baixa. | Critérios definidos; pontuação a aperfeiçoar no desenvolvimento, conforme proposta abaixo. |
| RF-07 | Apresentar uma breve explicação da relevância de cada oportunidade analisada. | Definido. |

### Notificar

| ID | Requisito | Situação |
|---|---|---|
| RF-08 | Enviar as notificações automaticamente ao canal `#radar-oportunidades` no Slack, sem aprovação humana prévia. | Definido. |
| RF-09 | Enviar um alerta assim que identificar uma oportunidade com prioridade Alta em qualquer uma das cinco categorias, sem aguardar o resumo mensal. | Definido; prazo máximo em RNF-02. |
| RF-10 | Enviar o resumo no último dia de cada mês, às 18h de Brasília, incluindo oportunidades coletadas desde 00h do primeiro dia do próprio mês até o fechamento às 18h, de todas as prioridades. Aplicar o mesmo período ao primeiro resumo. Incluir também registros pendentes do fechamento anterior por coleta atrasada ou reprocessamento após as 18h. | Definido. |
| RF-11 | Incluir no resumo mensal as oportunidades do período que já geraram alertas, com a indicação “já alertado”. | Definido. |
| RF-12 | Incluir nas notificações título, breve resumo, categoria, prioridade, fonte e prazo relevante, quando houver. | Definido: proposta aceita. |


Veja também os [requisitos não funcionais](requisitos-nao-funcionais.md).

## Fontes e calendário — RF-01

- **Agência Sebrae:** [página oficial dos feeds RSS](https://agenciasebrae.com.br/siga-nosso-feed-rss/). A página reúne feeds nacionais, estaduais e por editoria; os feeds específicos serão configurados na implementação.
- **Google Alerts:** usar os alertas e filtros existentes; registrar os endereços ou a forma de acesso na configuração.
- **Calendário:** [Calendário de Datas do Radar Sebrae.xlsx](../../Calend%C3%A1rio%20de%20Datas%20do%20Radar%20Sebrae.xlsx), abas `Calendário` e `Pendências`.

A célula B1 da aba Calendário define o padrão de **60 dias de antecedência**. Para cada evento, usar **janela em dias = máximo entre 60 e a antecedência em semanas × 7**. Na ausência de antecedência específica, usar 60 dias. Selecionar ocorrências com dias restantes entre zero e a janela do evento, inclusive. Assim, um evento com antecedência de 12 semanas entra no Radar até **84 dias antes**, enquanto um evento com 3 semanas mantém a janela de 60 dias.

A fórmula atual da coluna “Na janela?” da planilha considera apenas o padrão de B1. Na implementação, adaptar a seleção à regra por evento aprovada acima. Recalcular “Próxima ocorrência”, “Dias até a data” e a inclusão na janela em cada execução, pois os resultados salvos dependem da data da última atualização. O arquivo Excel permanece como fonte; suas fórmulas não foram alteradas nesta revisão.

Preservar evento, data, origem, tipo, públicos/ofícios, sugestão de pauta, antecedência em semanas, regra de recorrência, fonte e status. A antecedência específica varia de **1 a 12 semanas** e orienta o planejamento; não significa que todas as datas gerem alertas de prioridade alta.

**Volta às aulas com data provisória:** usar **janeiro do ano correspondente como referência de planejamento**, sem exibir um dia específico e sem usar a expressão “data a confirmar” nas notificações. Janeiro é a referência para a pauta, não uma confirmação do início das aulas de cada rede. Preservar os dados e o status originais da fonte. Para calcular a antecedência e a inclusão na janela, usar internamente **1º de janeiro do ano correspondente**. Essa referência de cálculo não representa a data real de início das aulas; nas mensagens, exibir apenas **“janeiro”**. Datas escolares confirmadas continuam seguindo o calendário informado.

**Demais eventos com datas provisórias ou indefinidas:** manter os registros para acompanhamento, mas excluí-los dos alertas e dos resumos mensais até que exista uma data confirmada. Após a confirmação, aplicar normalmente a janela de antecedência e os demais critérios de seleção e prioridade. A exceção de janeiro se aplica somente aos casos provisórios de volta às aulas.

A planilha mantém datas fixas, móveis, mensais e únicas, com referências a 2026 e 2027. Sua aba Pendências orienta revisão anual em janeiro. Datas ainda indefinidas não devem ser inventadas. O status “Conferida” é uma informação da planilha, não uma nova verificação das fontes realizada nesta revisão.

Continuam pendentes na fonte: datas de 2027 da Semana do MEI, Alimenta, Semana Global do Empreendedorismo e Prêmio Sebrae de Jornalismo; calendários escolares ausentes ou provisórios; confirmação de datas calculadas e prazos anuais. A coluna de status também registra casos com apenas uma fonte e divergências, como o início das aulas em Minas Gerais. Essas são pendências dos dados do calendário.

## Pontuação inicial sugerida — RF-06

**Proposta para experimentar e aperfeiçoar durante o desenvolvimento; ainda não aprovada.** Atribuir de 0 a 2 pontos por critério, com pesos iguais:

| Critério | 0 pontos | 1 ponto | 2 pontos |
|---|---|---|---|
| Urgência | Pode aguardar o próximo ciclo | Exige preparação neste ciclo | Exige ação imediata |
| Alcance | Público restrito | Um segmento relevante | Vários segmentos relevantes |
| Impacto no negócio | Efeito pequeno | Efeito moderado | Ganho ou prejuízo significativo |
| Prazo para agir | Mais de 60 dias | De 16 a 60 dias | De 0 a 15 dias |

Somar os quatro critérios: **0–2 = baixa; 3–5 = média; 6–8 = alta**. Prazo não informado deve ser marcado como tal; para o teste inicial, sugerimos 0 nesse critério, sem inventar uma data. Prazos vencidos precisam de reavaliação da possibilidade de ação, não de pontuação máxima automática.

Exemplo: urgência 2 + alcance 1 + impacto 2 + prazo 2 = **7 pontos, prioridade alta**. O prazo para agir pode anteceder o evento devido à preparação necessária.

Para atualizações (RF-04), a proposta é comparar a avaliação anterior com a nova. Alterações que elevem a prioridade ou mudem materialmente a ação ou seu prazo podem ser relevantes. A implementação gera uma nova versão de alerta quando a oportunidade passa a Alta ou permanece Alta com mudança material de ação ou prazo. Uma nova fonte por si só apenas enriquece o registro.

## Coleta, alertas e fechamento mensal

A coleta roda ao longo de todo o dia, a cada ciclo agendado de 15 minutos. Cada coleta é seguida da análise da fila. Alertas de prioridade alta são enviados assim que identificados, com limite de cinco dias corridos **desde a coleta**, não desde a publicação da notícia.

O resumo mensal utiliza os dados já armazenados pelas coletas, sem exigir uma coleta especial no fechamento. Todos os resumos seguem o mês civil: por exemplo, de **01/12 às 00h até 31/12 às 18h**, no horário de Brasília. O recorte usa a data de coleta registrada no RF-03, mesmo quando o evento do calendário ocorrer em um mês futuro. Como exceção ao recorte mensal, informações registradas após as 18h do último dia por coleta atrasada ou reprocessamento entram no resumo seguinte. Preservar a data original da coleta e controlar a inclusão no resumo para evitar perdas e duplicações. Por exemplo, um registro disponibilizado em 31/12 às 19h entra no resumo de janeiro. Essa transferência não adia alertas de prioridade alta, que continuam sendo enviados assim que identificados.
