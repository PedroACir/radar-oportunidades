# Radar de Oportunidades — Especificação de Engenharia v0.1

## 1. Visão do produto

O Radar de Oportunidades é uma solução de monitoramento de informações de interesse de MEIs, microempresas (MEs), empresas de pequeno porte (EPPs) e pessoas que pretendem empreender. O fluxo descrito prevê coleta de fontes externas, organização das entradas, pré-filtragem, avaliação com IA, priorização e divulgação para a equipe por Slack.

### 1.1 Problema

Pessoas empreendedoras dispõem de pouco tempo, enfrentam excesso de informação e têm dificuldade para identificar informações confiáveis e relevantes sobre riscos, mudanças, crédito e oportunidades. 

### 1.2 Objetivo

Identificar, classificar e priorizar pautas relevantes para pequenos negócios e encaminhá-las ao fluxo de trabalho da equipe. 

### 1.3 Escopo

- Monitoramento via Google Alerts, RSS da Agência Sebrae e calendário.
- Coleta e organização com Google Sheets e Apps Script.
- Pré-filtro de repetidos e termos de exclusão.
- Análise com Gemini e cálculo de score.
- Priorização alta, média ou baixa.
- Publicação no canal Slack `#radar-oportunidades`: risco alto imediatamente; demais itens quinzenalmente.

**Propostas para completar o projeto [PROPOSTA]:** registro de status do processamento, trilha de auditoria, tratamento de falhas, intervenção humana, histórico de avaliações e monitoramento da execução.

**Fora de escopo por falta de definição [ABERTO]:** portal público para empreendedores, atendimento automatizado, gestão de cadastro de MEIs, envio direto ao público, geração ou publicação automática de matérias.

## 2. Personas, atores e interessados

| ID | Ator/interessado | Papel |
|---|---|---|
| AT-01 | Equipe de conteúdo/curadoria | Recebe e utiliza pautas no Slack ; nomenclatura da equipe |
| AT-02 | Responsável pela operação | Configura monitoramento e supervisiona execução |
| AT-03 | Serviços de origem (Google Alerts, RSS Sebrae, calendário) | Disponibilizam sinais de interesse; |
| AT-04 | Gemini | Apoia análise e classificação; |
| AT-05 | Slack | Canal de divulgação interna; |
| AT-06 | Pessoa empreendedora (MEI, ME, EPP ou potencial empreendedor) | Beneficiário final da seleção de conteúdos; | 

## 3. Requisitos funcionais

### 3.1. Legenda 

**M** = Mínimo para reproduzir o fluxo; 
**D** = Desejável. 

Critérios de aceite expressam comportamento verificável.

### 3.2. Tabela

| ID | Requisito | Prioridade | Base |
|---|---|---|---|
| RF-01 | Obter entradas das fontes Google Alerts, RSS da Agência Sebrae e calendário. | M | Cada entrada capturada tem fonte, título/descrição quando disponíveis, URL/referência e data da coleta. |
| RF-02 | Registrar e organizar entradas coletadas em Google Sheets via Apps Script. | M | Entradas coletadas podem ser consultadas por data e fonte. |
| RF-03 | Identificar e eliminar itens repetidos antes da análise. | M | Mesmo item não segue duas vezes para IA. Estratégia exata de identidade é |
| RF-04 | Excluir itens conforme termos de exclusão. | M | Item com termo configurado não segue à IA e pode ser rastreado. |
| RF-05 | Analisar entradas elegíveis por meio do Gemini. | M | Para entrada elegível, é produzido um resultado estruturado ou uma falha registrada. |
| RF-06 | Classificar cada pauta em uma das cinco categorias de monitoramento. | M | classificação automática | Resultado identifica categoria e justificativa. |
| RF-07 | Avaliar urgência, alcance, impacto no negócio e prazo para produzir um score. | M | Quatro critérios avaliados e score final disponível; fórmula e pesos.|
| RF-08 | Traduzir score em prioridade alta, média ou baixa. | M | Toda pauta pontuada recebe uma das três prioridades; limiares|
| RF-09 | Encaminhar imediatamente ao Slack pautas classificadas como **risco alto**. | M | Pauta de risco alto dispara evento de envio sem esperar o lote quinzenal; janela de tempo exata.|
| RF-10 | Encaminhar quinzenalmente os demais itens ao canal `#radar-oportunidades`. | M | Consolidação do período é publicada uma vez no ciclo; dia/horário. |
| RF-11 | Manter estado de processamento, tentativas e motivo de falha. | D | Falhas de coleta, IA e Slack são identificáveis sem perder a entrada. |
| RF-12 | Permitir revisão humana de classificação e prioridade antes da publicação. | D | Curador pode aprovar, corrigir ou rejeitar pauta. Política de revisão para risco alto.|
| RF-13 | Evitar reenvio de uma mesma pauta ao Slack por falhas/reprocessamento. | D | Tentativas repetidas não produzem notificações duplicadas no caso nominal. |
| RF-14 | Registrar fonte e evidência usadas para justificar análise e score. | D | Cada decisão pode ser auditada até os dados de origem. |

## 4. Regras de negócio

| ID | Regra |
|---|---|
| RN-01 | A classificação temática usa cinco categorias: **1. Mudança e dúvida; 2. Risco; 3. Oportunidade; 4. Comportamento; 5. Momento**. | 
| RN-02 | Pontuar pautas considerando **urgência, alcance, impacto no negócio e prazo**. | 
| RN-03 | Prioridade final deve pertencer a **alta, média ou baixa**. |
| RN-04 | **Risco alto** gera aviso imediato. **Demais itens** entram no envio quinzenal. |
| RN-05 | Itens repetidos e itens com termos de exclusão são descartados no pré-filtro. |
| RN-06 | As expressões de busca da página 7 servem como ponto de partida para a captura por categoria. |
| RN-07 | A classificação da IA não substitui confirmação de fonte, data, aplicabilidade ou validação humana para conteúdo de maior risco. | 
| RN-08 | Diferenciar **importância/score** de **grau de confiança da evidência** para evitar alertas categóricos baseados em material não confirmado. |

### 4.1 Categorias de monitoramento

1. **Mudança e dúvida:** alterações e dúvidas que afetem pequenos negócios.
2. **Risco:** prejuízo, multa, golpe ou erro.
3. **Oportunidade:** crescimento, vendas e economia.
4. **Comportamento:** hábitos de consumidores com impacto no comércio.
5. **Momento:** data, evento, tendência ou contexto que cria oportunidade agora.

## 5. Requisitos não funcionais (propostos — sujeitos a validação)

| ID | Atributo | Requisito inicial / métrica a definir |
|---|---|---|
| RNF-01 | Rastreabilidade | Registrar URL/referência de origem, data de coleta, resultado da análise e razão da prioridade. |
| RNF-02 | Resiliência | Falha temporária de API não deve causar perda silenciosa; prever retentativas controladas. |
| RNF-03 | Idempotência | Reexecução de uma coleta ou envio não deve gerar entradas/alertas indevidamente duplicados. |
| RNF-04 | Segurança | Proteger credenciais de Apps Script, Gemini e Slack; adotar acesso mínimo necessário. |
| RNF-05 | Manutenibilidade | Palavras-chave, termos de exclusão e parâmetros do score devem ser alteráveis sem reescrever o fluxo. |
| RNF-06 | Observabilidade | Permitir verificar última coleta, quantidade de entradas, descartes, falhas e mensagens publicadas. |
| RNF-07 | Usabilidade editorial | Apresentar alertas em linguagem curta, objetiva, com fonte, contexto e ação sugerida — formato a validar com equipe. |
| RNF-08 | Desempenho | Definir volume de itens por coleta e tempo aceitável até a publicação do risco alto após medição inicial. [ABERTO] |
| RNF-09 | Governança de IA | Registrar versão da regra/prompt, reduzir afirmações sem evidências e permitir revisão de resultados duvidosos. |
| RNF-10 | Privacidade | Avaliar se haverá dados pessoais e estabelecer retenção/acessos conforme necessidade real e LGPD. |

## 6. Casos de uso essenciais

### UC-01 — Ingerir sinais de oportunidades
- **Ator principal:** rotina agendada (Apps Script); **atores externos:** fontes de informação.
- **Pré-condição:** fontes configuradas e acessíveis.
- **Fluxo principal:** consultar fonte → normalizar metadados → registrar item → executar pré-filtro → enviar elegíveis à análise.
- **Alternativas:** fonte indisponível; entrada sem URL; duplicata; termo excluído.
- **Pós-condição:** item registrado com estado de processamento.

### UC-02 — Avaliar e priorizar pauta
- **Ator principal:** Gemini, acionado pelo orquestrador.
- **Pré-condição:** item elegível após pré-filtro.
- **Fluxo principal:** extrair contexto → identificar categoria → avaliar critérios → produzir score → atribuir prioridade → registrar justificativa.
- **Alternativas:** resposta inválida; fonte insuficiente; conflito de informações; timeout.
- **Pós-condição:** pauta classificada ou sinalizada para intervenção.

### UC-03 — Publicar resultado à equipe
- **Ator principal:** rotina de publicação; **ator externo:** Slack.
- **Pré-condição:** oportunidade pontuada.
- **Fluxo principal:** se risco alto, enviar imediatamente; caso contrário, consolidar no ciclo quinzenal → enviar ao canal → registrar resultado.
- **Alternativas:** Slack indisponível; envio parcialmente concluído; item já enviado.
- **Pós-condição:** notificação confirmada ou falha rastreável.

## 7. Diagramas (Mermaid)

### 7.1 Diagrama de contexto — atores e integrações

```mermaid
flowchart LR
    GA[Google Alerts] --> RADAR["Radar de Oportunidades"]
    RSS[RSS Agência Sebrae] --> RADAR
    CAL[Calendário] --> RADAR
    RADAR <-->|"análise e score"| GEM[Gemini]
    RADAR -->|"alertas / resumo quinzenal"| SL["Slack #radar-oportunidades"]
    SL --> EQ[Equipe editorial]
    OPS[Responsável pela operação] -. "configuração / supervisão (proposta)" .-> RADAR
    EQ -. "beneficia indiretamente" .-> PUB["Público-alvo: MEI, ME, EPP e futuros empreendedores"]
```

### 7.2 Fluxo principal — atividades e decisões

```mermaid
flowchart TD
    A([Execução de coleta]) --> B["Consultar fontes configuradas"]
    B --> C["Registrar/organizar em Google Sheets"]
    C --> D{"Duplicado ou termo excluído?"}
    D -- Sim --> E["Descartar do processamento"]
    D -- Não --> F["Analisar com Gemini"]
    F --> G["Avaliar: urgência, alcance, impacto e prazo"]
    G --> H["Definir score e prioridade"]
    H --> I{"Categoria risco e prioridade alta?"}
    I -- Sim --> J["Enviar alerta imediatamente ao Slack"]
    I -- Não --> K["Acumular para resumo quinzenal"]
    K --> L["Publicar resumo no Slack na data programada"]
    J --> M([Equipe recebe a pauta])
    L --> M
```

> Tratamento explícito de falhas e revisão humana são propostas e foram omitidos deste diagrama de reprodução do fluxo original.

### 7.3 Componentes — arquitetura lógica do fluxo original

```mermaid
flowchart LR
    subgraph Fontes
      GA[Google Alerts]
      RSS[RSS Agência Sebrae]
      C[Calendário]
    end
    subgraph Google[Google Workspace]
      AS[Apps Script: coleta e orquestração]
      SH[(Google Sheets: itens e resultados)]
    end
    PF[Pré-filtro]
    AI[Gemini]
    SC["Score / prioridade"]
    SK[Slack]
    GA --> AS
    RSS --> AS
    C --> AS
    AS <--> SH
    AS --> PF --> AI --> SC --> AS
    AS --> SK
```

### 7.4 Modelo conceitual de dados — sugestão, não implementação aprovada

```mermaid
erDiagram
    FONTE ||--o{ ITEM_COLETADO : fornece
    ITEM_COLETADO ||--o{ AVALIACAO : recebe
    CATEGORIA ||--o{ AVALIACAO : classifica
    AVALIACAO ||--o{ PUBLICACAO : origina
    LOTE_ENVIO o|--o{ PUBLICACAO : agrupa
    FONTE {
       string id PK
       string nome
       string tipo
       string endereco
    }
    ITEM_COLETADO {
       string id PK
       string fonte_id FK
       string titulo
       string url
       datetime coletado_em
       string estado
       string chave_deduplicacao
    }
    CATEGORIA {
       int id PK
       string nome
    }
    AVALIACAO {
       string id PK
       string item_id FK
       int categoria_id FK
       number urgencia
       number alcance
       number impacto
       number prazo
       number score
       string prioridade
       string justificativa
       datetime avaliado_em
    }
    LOTE_ENVIO {
       string id PK
       datetime data_prevista
       string estado
    }
    PUBLICACAO {
       string id PK
       string avaliacao_id FK
       string lote_id FK
       string destino
       string estado
       datetime enviado_em
    }
```

**Observações:** o modelo é conceitual e pode ser representado por abas no Sheets no MVP; tipos, chaves, histórico, limites e campos finais ainda devem ser definidos. A hipótese “uma avaliação pode gerar mais de uma publicação” comporta reenvios rastreados, mas a política operacional ainda precisa ser validada.

## 8. Matriz mínima de rastreabilidade

| Evidência | Requisitos vinculados |
|---|---|
| Público e dificuldades — pp. 2–4 | Visão do produto, RNF-07 |
| Categorias e critérios de pontuação — p. 6 | RF-06, RF-07, RN-01, RN-02 |
| Consultas de monitoramento — p. 7 | RF-01, RN-06 |
| Fluxo ponta a ponta — p. 8 | RF-01 a RF-05, RF-08 a RF-10, RN-03 a RN-05 |
| Controles adicionais de engenharia [PROPOSTA] | RF-11 a RF-14, RN-07, RN-08, RNFs |

## 9. Questões em aberto para validação com stakeholders

| ID | Pergunta | Por que importa |
|---|---|---|
| Q-01 | O produto monitora pautas **para uso interno da equipe** ou entrega conteúdo diretamente ao empreendedor? | Define atores, interfaces e escopo. |
| Q-02 | Quais são as fontes específicas de calendário e os feeds RSS? | Define integrações e formatos. |
| Q-03 | Quem mantém expressões de busca e termos de exclusão? | Define responsabilidade e configuração. |
| Q-04 | Como definir score: escala, pesos e limiares? | Evita classificação subjetiva e não reproduzível. |
| Q-05 | “Risco alto” significa categoria Risco + prioridade Alta? | Define o gatilho imediato. |
| Q-06 | Pautas de prioridade baixa devem aparecer no resumo quinzenal? | Define política de publicação. |
| Q-07 | Qual dia/horário do lote quinzenal e qual janela de dados? | Define agendamento e consistência. |
| Q-08 | Existe aprovação humana antes de envio ou alertas são automáticos? | Define governança e tempo de resposta. |
| Q-09 | Qual a quantidade esperada de itens/dia e orçamento de IA? | Define viabilidade do Apps Script e custos. |
| Q-10 | Google Sheets/Apps Script são obrigatórios ou apenas tecnologias sugeridas para protótipo? | Define liberdade arquitetural. |
| Q-11 | Qual prazo máximo aceitável entre captura e alerta de risco alto? | Define SLA operacional e periodicidade de coleta. |
| Q-12 | O que é uma “oportunidade” única quando múltiplas fontes noticiam o mesmo evento? | Define deduplicação sem perda de evidências. |

## 10. Respostas

Q-01: Somente equipe interna
Q-02: As fontes serao sempre o Google Alerts com os filtros já funcionais, o feed de noticias do SEBRAE e o "calendario", que
conterá as datas importantes para os empreendedores.
Q-03: A equipe interna
Q-04: **A definir**
Q-05: Sim
Q-06: Na verdade, o resumo será mensal, mas sim.
Q-07: O lote será liberado no ultimo dia de cada mes, enquanto a janela de dados conterá as coletas do ultimo alerta mensal
até o seguinte.
Q-08: Automatizado
Q-09: **A definir**
Q-10: Obrigatórios.
Q-11: 5 dias.
Q-12: Uma oportunidade unica é justamente quando multiplas fontes noticiam o mesmo evento.