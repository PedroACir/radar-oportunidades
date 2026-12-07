# Radar de Oportunidades — Requisitos v0.2

**Situação:** em validação com a equipe. Esta versão simplifica o levantamento com base nas respostas da seção 10 da [v0.1](radar-oportunidades-engenharia-v0.1.md) e nas decisões desta conversa. A v0.1 permanece preservada.

## 1. Objetivo

Ajudar a equipe interna a identificar informações relevantes para pequenos negócios, reunindo notícias e datas importantes, avaliando sua importância e enviando notificações pelo Slack.

O Radar será usado em um **ambiente controlado e interno da empresa**. A equipe mantém os filtros de interesse e utiliza os resultados para decidir quais oportunidades merecem atenção.

## 2. Fluxo principal

**Coletar dados filtrados → Analisar → Notificar**

### Coletar dados filtrados

- Reunir informações do **Google Alerts**, com os filtros já funcionais, do **feed de notícias do Sebrae** e do **calendário de datas importantes para empreendedores**.
- Usar os filtros e termos de exclusão mantidos pela equipe interna.
- Organizar os dados no **Google Sheets**, por meio do **Apps Script**, mantendo a fonte e a data da coleta.
- Evitar repetições. Notícias de várias fontes sobre o mesmo evento representam **uma única oportunidade**.

**Resultado esperado:** informações de interesse reunidas e prontas para análise.

### Analisar

O **Gemini** analisa as informações e classifica cada oportunidade em uma das categorias:

| Categoria | O que observar |
|---|---|
| Mudança e dúvida | Alterações e dúvidas que afetam pequenos negócios |
| Risco | Possibilidade de prejuízo, multa, golpe ou erro |
| Oportunidade | Possibilidades de crescer, vender ou economizar |
| Comportamento | Hábitos dos consumidores que afetam os negócios |
| Momento | Datas, eventos ou tendências que criam oportunidades |

A análise considera **urgência, alcance, impacto no negócio e prazo** para atribuir uma prioridade: **alta, média ou baixa**. A forma de calcular essa pontuação ainda será definida com a equipe.

**Resultado esperado:** oportunidade classificada, com prioridade e uma breve explicação de sua relevância.

### Notificar

Os envios são **automáticos**, sem aprovação humana prévia, para o canal **`#radar-oportunidades`** no Slack.

| Notificação | Quando enviar | O que incluir |
|---|---|---|
| Alerta de prioridade alta | Assim que identificado, com limite máximo de **5 dias corridos desde a coleta** | Oportunidades com prioridade **Alta**, em qualquer uma das cinco categorias |
| Resumo mensal | **Último dia de cada mês, às 18h de Brasília** | Oportunidades coletadas desde o fechamento mensal anterior, de todas as prioridades, incluindo baixa |

Oportunidades que já geraram alertas também aparecem no resumo do período, com a indicação **“já alertado”**. O limite de cinco dias é o máximo tolerado; o alerta deve sair assim que a prioridade alta for identificada.

**Sugestão de conteúdo da mensagem, a validar:** título, breve resumo, categoria, prioridade, fonte e prazo relevante, quando houver.

**Resultado esperado:** a equipe recebe as oportunidades de prioridade alta e uma visão mensal das oportunidades.

## 3. Jornada e histórias da equipe

A equipe define seus interesses e mantém os filtros. O Radar coleta e analisa as informações automaticamente. A equipe recebe os alertas e o resumo no Slack, consulta as fontes e decide como aproveitar as oportunidades.

| Como integrante da equipe, quero… | Como validar se atende à necessidade |
|---|---|
| Receber informações alinhadas aos nossos interesses. | A coleta usa as fontes e os filtros definidos pela equipe. |
| Ver uma única oportunidade para cada evento. | Notícias de fontes diferentes sobre o mesmo evento aparecem reunidas. |
| Entender o que merece atenção. | Cada oportunidade analisada apresenta categoria, prioridade e breve explicação. |
| Ser avisado assim que uma oportunidade de prioridade alta for identificada. | O alerta é automático, sem esperar o resumo mensal, e respeita o limite de cinco dias corridos desde a coleta. |
| Receber uma visão mensal das oportunidades. | O resumo chega na data e no horário definidos, inclui todas as prioridades e marca as oportunidades já alertadas. |

## 4. O que falta definir

As decisões sobre uso interno, ferramentas, automação e horários já estão registradas acima. Para completar o fluxo, restam estas definições:

| Etapa | Pergunta para a equipe |
|---|---|
| Coleta | Quais são os endereços das fontes e onde será mantido o calendário? Com qual frequência devemos coletar e com que antecedência considerar as datas importantes? |
| Análise | Como distinguir prioridade alta, média e baixa usando os quatro critérios? |
| Análise | Quando uma nova notícia sobre o mesmo evento deve atualizar a oportunidade e justificar outro alerta? |
| Notificação | O formato sugerido da mensagem atende à equipe? Qual período considerar no primeiro resumo mensal? |
| Planejamento | Qual o volume esperado de informações e o orçamento disponível para uso da IA? |

**Sugestão para a próxima conversa:** usar algumas notícias reais para a equipe indicar prioridades alta, média e baixa. Esses exemplos ajudam a definir a pontuação sem começar por uma fórmula abstrata.

## 5. Caminho até a implementação

O levantamento e as decisões estão reunidos neste documento. O próximo passo é validar as perguntas restantes e conferir se a jornada e as histórias representam o trabalho da equipe.

Com isso definido, a implementação futura seguirá o mesmo fluxo:

| Etapa | Ferramentas previstas |
|---|---|
| Coletar e organizar | Google Sheets e Apps Script — obrigatórios |
| Analisar e priorizar | Gemini, com critérios definidos pela equipe |
| Notificar | Slack, com alertas de prioridade alta e resumo mensal |

Os detalhes técnicos serão tratados quando avançarmos para essa etapa. **O trabalho atual permanece somente na documentação; nenhum desenvolvimento foi realizado.**
