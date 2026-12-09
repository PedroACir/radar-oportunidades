# Como apresentar o Radar

Comece pela pergunta da equipe de comunicação: **entre as notícias de hoje e as datas que se aproximam, quais merecem uma pauta agora?** Uma mesma mudança pode aparecer em vários veículos. Uma data do calendário pode exigir preparação semanas antes. O Radar reúne essas entradas, registra a origem e faz uma primeira triagem para quem decide a pauta.

## Da fonte à mensagem

```mermaid
flowchart TD
    T[Gatilho a cada 15 minutos] --> F[Feeds Sebrae e Google Alerts]
    T --> C[Calendário]
    F --> N[Filtros e deduplicação por URL]
    N --> Q[Fila de notícias]
    C --> J[Ocorrências na janela de planejamento]
    Q --> G[Gemini avalia o item e os possíveis vínculos]
    J --> G
    G --> A[Validar resposta e calcular prioridade]
    A --> H[Análises e Oportunidades]
    H --> D{Versão elegível para alerta de prioridade Alta?}
    D -->|Sim| E[Registrar entrega pendente]
    H --> M[Resumo de todas as prioridades no fechamento mensal]
    M --> E
    E --> S[Webhook do Slack]
    S --> R[Registrar resultado em Entregas]
```

Os endereços do Google Alerts podem permanecer iguais enquanto o conteúdo muda. A cada leitura, o Radar compara as URLs e aplica as consultas de interesse. Para entradas do Google Alerts, exige também um termo da cláusula no título. Essa regra nasceu de dois alertas em que um trecho sobre MEI acompanhava manchetes de outros assuntos. No calendário, a janela é o maior valor entre 60 dias e a antecedência do evento em semanas convertida para dias. A entrada na janela inicia a avaliação.

## Por que Sheets e Apps Script

A equipe já trabalha com um calendário tabular e precisa poder ajustar fontes e consultas. O Sheets oferece uma superfície de edição e consulta compartilhada. Vincular o Apps Script ao arquivo permite ler essas entradas, executar o ciclo na infraestrutura Google e disponibilizar ações de configuração pelo menu Radar. Depois da instalação do gatilho, o computador do operador pode ficar desligado.

Essa escolha reduz a infraestrutura da demonstração e permite inspecionar um caso linha a linha. Também concentra dados, automação e permissões no mesmo arquivo. Quem edita o projeto vinculado pode acessar as propriedades do script. O compartilhamento da planilha deve refletir esse nível de confiança.

## Como ler a planilha principal

| Aba | Quem usa e para quê |
|---|---|
| Configurações | A pessoa responsável mantém os feeds, filtros e parâmetros. A lista de Google Alerts aceita uma URL por linha. |
| Calendário | A equipe mantém datas de referência, recorrências, antecedências e situação da fonte. O script calcula as ocorrências a considerar. |
| Notícias | A operação confere a manchete, o trecho recebido, a URL, a fonte, a coleta e o estado da fila. É o primeiro lugar para investigar uma notícia ausente. |
| Análises | O histórico relaciona entrada, oportunidade e instante à avaliação gravada. Permite conferir notas, prazo, associação e avaliações anuladas. |
| Oportunidades | É a visão da equipe. Reúne título, origem, datas, fonte, estado, categoria, prioridade e explicação. Uma ocorrência de calendário pode aparecer enquanto aguarda análise. |
| Entregas | Cada registro identifica o tipo de mensagem, a versão ou período, o texto e o resultado do envio. Permite distinguir alertas de produção, testes e resultados incertos. |
| Execuções | A operação consulta horário, tipo, estado e detalhes da rodada, incluindo feeds lidos, tamanho da fila e falhas. |
| Calibração | Criada ao executar a calibração. Compara a saída do modelo com o resultado esperado para cada caso de referência. |

**Demonstração sugerida.** Abra a oportunidade “Natal (25/12)”, localize sua ocorrência no Calendário e consulte a avaliação em Análises. Em Entregas, mostre a mensagem sobre preparação de estoque, caixa e equipe. Depois abra uma coleta agendada em Execuções. Assim o público vê de onde veio a pauta, como recebeu prioridade e qual registro confirma o envio.

## Por que combinar Gemini, regras e Slack

O Gemini interpreta texto livre e propõe categoria, ação e relevância. O código verifica os campos e calcula uma nota reproduzível. Urgência, alcance e impacto valem de zero a dois cada. O prazo acrescenta até dois pontos. O total define Baixa (0–2), Média (3–5) ou Alta (6–8). Notícias de fontes diferentes podem se vincular a uma oportunidade existente. Uma nova fonte fica registrada, e uma mudança material da ação ou do prazo pode justificar novo alerta de uma oportunidade Alta.

O Slack leva a pauta ao canal em que a equipe pode discutir a ação. O webhook dá acesso ao canal escolhido na instalação. O Radar registra a intenção de envio antes da chamada e marca ENVIADO quando recebe HTTP 200 com resposta ok. Se a comunicação se interromper e o resultado ficar incerto, a equipe pode conferir o canal antes de repetir. Esse registro comprova o aceite pelo Slack. A qualidade editorial é avaliada comparando a mensagem com o material de origem.

Para encerrar a apresentação, mostre quais etapas já têm evidência em produção e quais dependem de avaliação editorial ou do fechamento mensal. Consulte a [revisão operacional](plano.md#revisão-operacional).
