# Radar de Oportunidades — Requisitos funcionais e não funcionais v0.1

**Situação:** em construção e validação com a equipe.
**Base:** [documentação consolidada v0.2](../radar-oportunidades-engenharia-v0.2.md) e decisões registradas com o solicitante.

Este documento reúne somente os requisitos do Radar para uso em um ambiente controlado e interno da empresa. Histórias de usuário e fluxos serão trabalhados posteriormente. Esta é a primeira versão deste documento específico; as versões anteriores da documentação geral permanecem preservadas.

## 1. Objetivo e escopo

Reunir informações de interesse para pequenos negócios, analisar sua relevância e notificar a equipe interna. O escopo se concentra em **coletar dados filtrados, analisar e notificar**.

Nas tabelas, **Definido** significa que o requisito consta da base consolidada; **A completar** indica que seu detalhamento depende de uma decisão; **Proposto** identifica uma sugestão ainda não aprovada.

## 2. Requisitos funcionais

Descrevem o que o Radar deve fazer. Os identificadores abaixo pertencem a este documento e serão mantidos nas próximas revisões dele.

### Coletar dados filtrados

| ID | Requisito | Situação |
|---|---|---|
| RF-01 | Coletar informações do Google Alerts com os filtros já funcionais, do feed de notícias do Sebrae e do calendário de datas importantes para empreendedores. | A completar: endereços, calendário e frequência da coleta. |
| RF-02 | Aplicar os filtros e termos de exclusão mantidos pela equipe interna, encaminhando para análise apenas informações que atendam a esses critérios. | Definido. |
| RF-03 | Registrar os dados coletados no Google Sheets, mantendo a fonte e a data da coleta para consulta pela equipe. | Definido. |
| RF-04 | Evitar informações repetidas e reunir notícias de diferentes fontes sobre o mesmo evento em uma única oportunidade. | A completar: quando uma atualização representa novidade relevante. |

### Analisar

| ID | Requisito | Situação |
|---|---|---|
| RF-05 | Analisar as informações selecionadas com o Gemini e classificar cada oportunidade em uma das categorias: Mudança e dúvida, Risco, Oportunidade, Comportamento ou Momento. | Definido. |
| RF-06 | Avaliar urgência, alcance, impacto no negócio e prazo para calcular a pontuação e atribuir prioridade alta, média ou baixa. | A completar: pontuação e critérios que distinguem as prioridades. |
| RF-07 | Apresentar uma breve explicação da relevância de cada oportunidade analisada. | Definido. |

### Notificar

| ID | Requisito | Situação |
|---|---|---|
| RF-08 | Enviar as notificações automaticamente ao canal `#radar-oportunidades` no Slack, sem aprovação humana prévia. | Definido. |
| RF-09 | Enviar um alerta assim que identificar uma oportunidade com prioridade Alta em qualquer uma das cinco categorias, sem aguardar o resumo mensal. | Definido; prazo máximo em RNF-02. |
| RF-10 | Enviar um resumo mensal no último dia de cada mês, às 18h de Brasília, com as oportunidades coletadas desde o fechamento mensal anterior, incluindo prioridades alta, média e baixa. | A completar: período do primeiro resumo. |
| RF-11 | Incluir no resumo mensal as oportunidades do período que já geraram alertas, com a indicação “já alertado”. | Definido. |
| RF-12 | Incluir nas notificações título, breve resumo, categoria, prioridade, fonte e prazo relevante, quando houver. | Proposto: validar conteúdo com a equipe. |

## 3. Requisitos não funcionais

Descrevem as condições de uso e a qualidade esperada do Radar.

| ID | Aspecto | Requisito | Situação |
|---|---|---|---|
| RNF-01 | Acesso interno | Restringir o acesso aos dados organizados pelo Radar e às suas configurações à equipe autorizada pela empresa. | Uso interno definido; pessoas autorizadas a indicar. |
| RNF-02 | Prazo de entrega | Entregar o alerta de prioridade alta em, no máximo, cinco dias corridos desde a coleta. Esse limite não substitui o envio assim que a prioridade alta for identificada. | Definido. |
| RNF-03 | Clareza | Usar linguagem simples e objetiva nas explicações e notificações, permitindo à equipe entender a relevância da oportunidade e consultar sua fonte. | Proposto: validar com exemplos de mensagens. |
| RNF-04 | Confiabilidade | Preservar informações já coletadas em caso de falha de análise ou envio e evitar notificações repetidas por uma nova tentativa. A presença de uma oportunidade no alerta e no resumo mensal é intencional. | Proposto. |
| RNF-05 | Capacidade e custo | Processar o volume de informações acordado com a equipe, respeitando o prazo dos alertas e o orçamento aprovado para a IA. | A completar: volume esperado e orçamento. |

## 4. Ferramentas e responsabilidades já estabelecidas

- **Google Sheets e Apps Script:** obrigatórios para coleta e organização dos dados.
- **Gemini:** previsto para análise das informações.
- **Slack:** canal de notificação da equipe.
- **Equipe interna:** responsável por manter os filtros de interesse e os termos de exclusão.

Essas definições orientam os requisitos, sem detalhar a implementação nesta etapa.

## 5. Pontos para decidirmos aos poucos

| Assunto | Decisão necessária | Requisitos relacionados |
|---|---|---|
| Coleta | Quais endereços serão usados, onde ficará o calendário e com que frequência coletar? Com qual antecedência considerar as datas importantes? | RF-01 |
| Prioridade | Como os quatro critérios determinam prioridade alta, média ou baixa? | RF-06 |
| Atualizações | Quando uma nova informação sobre o mesmo evento justifica atualizar a oportunidade ou enviar outro alerta? | RF-04, RF-09 |
| Resumo e mensagens | Qual o início do primeiro período mensal? O conteúdo sugerido das notificações atende à equipe? | RF-10, RF-12, RNF-03 |
| Condições de uso | Quem terá acesso? Qual o volume e orçamento esperados? A proposta de preservar dados e evitar reenvios atende à necessidade? | RNF-01, RNF-04, RNF-05 |

**Primeiro ponto sugerido para discussão:** frequência de coleta. Os demais pontos podem ser tratados em sequência, sem exigir todas as respostas de uma vez.
