# Radar de Oportunidades

Projeto de uso interno para reunir informações relevantes para pequenos negócios, analisar sua importância e notificar a equipe pelo Slack.

**Fluxo principal:** coletar dados filtrados → analisar oportunidades → notificar a equipe.

**Etapa atual:** validação da etapa 1 (coleta e armazenamento). A primeira coleta manual gravou dados na planilha em 07/12/2026. A correção da contagem do limite diário foi aplicada e conferida no Apps Script via `clasp`. O teste de repetição e a configuração do Google Alerts estão pendentes. O código das etapas 2–4 também está no Apps Script, com ativação integrada pendente.

## Estrutura da documentação

A organização segue a referência do [Leitura Quest](https://github.com/PedroACir/leitura-quest), com uma pasta própria para histórias de usuário.

```text
README.md
estruturacao.md
docs/
├── epicos/
│   ├── EP001.md
│   ├── EP002.md
│   └── EP003.md
├── historias-de-usuario/
│   ├── HU01.md
│   ├── HU02.md
│   ├── HU03.md
│   ├── HU04.md
│   └── HU05.md
└── requisitos/
    ├── requisitos-funcionais.md
    └── requisitos-nao-funcionais.md
```

## Por onde começar

O [guia de estruturação](estruturacao.md) explica os conceitos usados. Em seguida, consulte os épicos e suas histórias:

| Épico | Histórias de usuário |
|---|---|
| [EP001 — Coletar dados filtrados](docs/epicos/EP001.md) | [HU01 — Informações de interesse](docs/historias-de-usuario/HU01.md) · [HU02 — Evitar repetições](docs/historias-de-usuario/HU02.md) |
| [EP002 — Analisar oportunidades](docs/epicos/EP002.md) | [HU03 — Entender a relevância](docs/historias-de-usuario/HU03.md) |
| [EP003 — Notificar a equipe](docs/epicos/EP003.md) | [HU04 — Alertas](docs/historias-de-usuario/HU04.md) · [HU05 — Resumo mensal](docs/historias-de-usuario/HU05.md) |

Os [requisitos funcionais](docs/requisitos/requisitos-funcionais.md) descrevem o que o sistema fará. Os [requisitos não funcionais](docs/requisitos/requisitos-nao-funcionais.md) definem as condições de qualidade e uso. Cada história apresenta critérios de aceitação, requisitos relacionados e pendências.

## Ferramentas previstas

- **Google Sheets e Apps Script:** coleta e organização dos dados.
- **Gemini:** análise, classificação e priorização das oportunidades.
- **Slack:** alertas e resumo mensal no canal `#radar-oportunidades`.

A equipe interna mantém os filtros de interesse e os termos de exclusão.

## Decisões atualizadas em 06/12/2026

A coleta será diária, às 8h de Brasília, com Google Alerts, feeds da Agência Sebrae e o [calendário de datas](Calend%C3%A1rio%20de%20Datas%20do%20Radar%20Sebrae.xlsx). A janela padrão do calendário é de 60 dias, ampliada quando a antecedência específica do evento for maior (por exemplo, 12 semanas correspondem a 84 dias). Após cada coleta, as informações serão analisadas e os alertas de prioridade alta serão enviados assim que identificados. Os resumos usam os dados já armazenados, cobrindo o primeiro dia do mês até as 18h do último dia, no horário de Brasília, sem exigir uma coleta especial.

A clareza, o conteúdo das mensagens e a confiabilidade foram aprovados. A fase de apresentação priorizará custo baixo, preferencialmente zero; o processamento será limitado a 10 notícias por dia na demonstração, priorizando recursos gratuitos e sem realizar nenhum gasto sem aprovação prévia do solicitante. A proposta de pontuação e as exceções de datas estão nos [requisitos funcionais](docs/requisitos/requisitos-funcionais.md).

Para os casos provisórios de volta às aulas, usar janeiro do ano correspondente como referência de planejamento. Usar internamente 1º de janeiro para calcular a antecedência e a inclusão na janela, exibindo apenas “janeiro” nas mensagens, sem a expressão “data a confirmar”.

Os demais eventos com datas provisórias ou indefinidas permanecem registrados para acompanhamento, mas ficam fora dos alertas e dos resumos mensais até terem uma data confirmada.

Registros disponibilizados após as 18h do último dia por coleta atrasada ou reprocessamento entram no resumo seguinte, sem duplicações e sem adiar alertas de prioridade alta.

O RNF-05 está definido para a demonstração: até 10 notícias por dia, prioridade para recursos gratuitos e aprovação prévia do solicitante para qualquer gasto. A configuração dos feeds, a calibração da pontuação e o detalhamento do gatilho de novo alerta por atualização ficarão para o desenvolvimento.

Na demonstração, não haverá autenticação própria do Radar nem diferenciação de perfis. A implantação na empresa dependerá de autenticação e definição de permissões (RNF-01). As permissões das ferramentas utilizadas continuam sob suas próprias configurações; essa decisão não implica tornar os dados públicos.

## Como desenvolver

1. Validar as histórias e resolver as pendências necessárias à entrega.
2. Priorizar as histórias e dividi-las em tarefas técnicas.
3. Implementar gradualmente a coleta, a análise e as notificações.
4. Verificar os critérios de aceitação e requisitos, validar com a equipe e atualizar a documentação.

## Documentos de origem

A documentação organizada em `docs/` é o ponto de partida para as próximas revisões. Os arquivos anteriores continuam preservados como referência:

- [Levantamento inicial v0.1](radar-oportunidades-engenharia-v0.1.md).
- [Visão consolidada v0.2](radar-oportunidades-engenharia-v0.2.md), como registro histórico das decisões daquela versão.
- [Requisitos originais v0.1](requisitos/radar-oportunidades-requisitos-v0.1.md).

Os materiais de persona e síntese de tutoria permanecem na raiz como apoio ao levantamento.

## Desenvolvimento

O trabalho segue quatro entregas: coleta e armazenamento, análise, notificações e automação/recuperação. Consulte o [plano com rastreabilidade](docs/desenvolvimento/plano.md), a [configuração da etapa 1](docs/desenvolvimento/configuracao.md) e os [filtros de coleta](docs/desenvolvimento/filtros.md).

Código em `src/`; testes locais com `npm test`, sem instalar dependências.
