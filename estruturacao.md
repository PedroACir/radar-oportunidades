# Guia de estruturação e desenvolvimento

O Radar de Oportunidades será organizado com conceitos de metodologias ágeis, dividindo o trabalho em partes pequenas que possam ser desenvolvidas e validadas aos poucos.

A documentação partirá dos **épicos**, que serão divididos em **histórias de usuário**. Os **requisitos** e as **regras de negócio** detalharão o comportamento esperado e orientarão a implementação e a validação. Um mesmo requisito ou regra poderá atender a mais de uma história.

## Épicos

São grandes objetivos do projeto que agrupam necessidades relacionadas. Como envolvem várias entregas, precisam ser divididos em histórias menores.

No Radar, os épicos podem acompanhar o fluxo principal: **coletar dados filtrados, analisar oportunidades e notificar a equipe**.

## Histórias de usuário

Descrevem uma necessidade do ponto de vista de quem usará o sistema, deixando claro o benefício esperado.

Usaremos o formato: **“Como [usuário], quero [ação ou recurso], para [benefício].”**

Cada história terá critérios de aceitação: condições simples e verificáveis que indicam se a entrega atende à necessidade. Depois, ela poderá ser dividida em tarefas técnicas para orientar o desenvolvimento.

## Requisitos

São descrições objetivas do que o sistema precisa fazer e das condições que deve atender.

São divididos em:

- Funcionais 
- Não Funcionais

### Requisitos funcionais

Definem as ações e funcionalidades do sistema.

**Exemplos:** coletar informações das fontes definidas, registrar os dados no Google Sheets e enviar notificações pelo Slack.

### Requisitos não funcionais

Definem condições de qualidade e uso, como segurança, desempenho e confiabilidade. Sempre que possível, devem permitir uma verificação objetiva.

**Exemplo:** restringir o acesso aos dados e às configurações à equipe autorizada.

## Regras de negócio

São critérios do projeto que orientam decisões e o funcionamento das funcionalidades. Explicam, por exemplo, quais informações devem ser consideradas e em quais situações uma ação deve ocorrer.

**Exemplo:** o resumo mensal deve incluir oportunidades de todas as prioridades, inclusive as que já geraram alertas, identificadas como “já alertado”.

## Exemplo integrado

- **Épico:** notificar a equipe.
- **História:** como integrante da equipe, quero receber alertas de oportunidades de prioridade alta para avaliar rapidamente como agir.
- **Requisito funcional:** enviar alertas automaticamente ao canal `#radar-oportunidades` no Slack.
- **Requisito não funcional:** entregar o alerta em até cinco dias corridos desde a coleta.
- **Regra de negócio:** oportunidades de prioridade alta, em qualquer categoria, devem gerar alertas assim que identificadas, sem aguardar o resumo mensal.
- **Critério de aceitação:** ao identificar uma oportunidade de prioridade alta, o sistema envia o alerta ao canal definido, sem aprovação humana prévia e dentro do prazo máximo.
