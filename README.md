# Radar de Oportunidades

O Radar ajuda a equipe de comunicação a identificar pautas que exigem atenção de quem trabalha com pequenos negócios. Ele acompanha notícias e datas do calendário Sebrae, explica a relevância de cada oportunidade e avisa a equipe pelo Slack quando a prioridade é alta.

## Como funciona

1. Um gatilho do Google Apps Script consulta os feeds RSS/Atom da Agência Sebrae e do Google Alerts ao longo do dia, em ciclos previstos de 15 minutos. Também seleciona as próximas ocorrências do calendário mantido na planilha.
2. O Radar aplica os filtros da equipe, reconhece URLs já coletadas e guarda as notícias elegíveis em fila. O Gemini avalia os itens selecionados. O código valida a resposta e calcula a prioridade a partir de urgência, alcance, impacto e prazo.
3. A equipe consulta o resultado na aba **Oportunidades**. Uma oportunidade de prioridade Alta ou uma atualização relevante pode gerar um alerta em `#radar-oportunidades` no próprio ciclo. O histórico de entregas evita repetir a mesma versão.
4. O resumo mensal reúne todas as prioridades e identifica oportunidades já alertadas. O corte é às 18h de Brasília no último dia do mês. O envio cabe ao próximo ciclo disponível.

A coleta funciona todos os dias. O orçamento normal de análise é de dez tentativas diárias para notícias e três para calendário. Uma falha do provedor pode consumir uma tentativa e deixar o item na fila. A quantidade de mensagens depende das oportunidades classificadas e das entregas pendentes.

## Consultar e operar

| Para | Consulte |
|---|---|
| Apresentar o projeto, seguir um exemplo na planilha e explicar as escolhas técnicas | [Fluxo e decisões de arquitetura](docs/desenvolvimento/decisoes.md) |
| Configurar fontes, validar uma instalação ou conferir uma entrega incerta | [Guia de configuração e operação](docs/desenvolvimento/configuracao.md) |
| Entender as consultas que selecionam notícias | [Filtros da coleta](docs/desenvolvimento/filtros.md) |
| Conferir requisitos atendidos, evidências e lacunas da demonstração | [Plano de desenvolvimento e revisão operacional](docs/desenvolvimento/plano.md#revisão-operacional) |
| Discutir banco de dados, autenticação e execução independente | [Possíveis melhorias](docs/desenvolvimento/possiveis-melhorias.md) |

## Desenvolver

O código do projeto vinculado à planilha fica em [src](src/). O módulo Core concentra regras de filtros, fila e datas. Os demais módulos cuidam dos feeds, persistência, análise, notificações, automação, validação e calibração. A configuração de referência das consultas fica em [config/filtros.json](config/filtros.json).

Com Node.js 18 ou superior, execute na raiz do repositório:

```sh
npm test
```

Os testes locais cobrem as regras e simulam serviços externos. Para validar credenciais, autorização do gatilho e aceite do webhook em uma instalação, siga o guia de configuração. A chave Gemini e o webhook ficam nas propriedades do script.

## Escopo do produto

Os épicos de [coleta](docs/epicos/EP001.md), [análise](docs/epicos/EP002.md) e [notificação](docs/epicos/EP003.md) reúnem as [histórias de usuário](docs/historias-de-usuario/). Os [requisitos funcionais](docs/requisitos/requisitos-funcionais.md) definem o comportamento esperado. Os [não funcionais](docs/requisitos/requisitos-nao-funcionais.md) tratam de acesso, prazo, clareza, confiabilidade e custo.
