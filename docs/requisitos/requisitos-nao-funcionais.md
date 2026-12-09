# Requisitos não funcionais

**Situação:** em validação com a equipe.

Identificadores preservados do [levantamento inicial](../../requisitos/radar-oportunidades-requisitos-v0.1.md). Decisões atualizadas em 06/12/2026. **Definido** indica uma decisão registrada; **A completar**, uma decisão pendente; **Proposto**, uma sugestão ainda não aprovada.

Descrevem as condições de uso e a qualidade esperada do Radar.

| ID | Aspecto | Requisito | Situação |
|---|---|---|---|
| RNF-01 | Acesso por etapa | Na fase de demonstração, não exigir autenticação própria do Radar nem diferenciar perfis de acesso. Antes de uma implantação na empresa, implementar autenticação e definir permissões de consulta e configuração. | Definido para a demonstração; controles de acesso obrigatórios para a futura implantação na empresa. |
| RNF-02 | Prazo de entrega | Entregar o alerta de prioridade alta em, no máximo, cinco dias corridos desde a coleta. Esse limite não substitui o envio assim que a prioridade alta for identificada. | Definido. |
| RNF-03 | Clareza | Usar linguagem simples e objetiva nas explicações e notificações, permitindo à equipe entender a relevância da oportunidade e consultar sua fonte. | Definido: proposta de clareza aceita. |
| RNF-04 | Confiabilidade | Preservar informações já coletadas em caso de falha de análise ou envio e evitar notificações repetidas por uma nova tentativa. A presença de uma oportunidade no alerta e no resumo mensal é intencional. | Definido: proposta de confiabilidade aceita. |
| RNF-05 | Capacidade e custo | Na fase de apresentação, priorizar uma operação de custo baixo, preferencialmente zero, respeitando o prazo dos alertas. Processar no máximo 10 notícias por dia na demonstração. Priorizar recursos gratuitos e não realizar nenhum gasto sem aprovação prévia do solicitante. Uma expansão futura dependerá de orçamento da empresa. | Definido para a demonstração: até 10 notícias por dia e nenhum gasto autorizado por padrão. Qualquer valor dependerá de aprovação prévia; gratuidade é uma preferência, não uma garantia. |


Veja também os [requisitos funcionais](requisitos-funcionais.md).

O teto diário é aplicado às tentativas de análise. A exceção operacional autorizada para notícias termina no primeiro alerta real aceito pelo Slack após o início configurado. Consulte o [guia de operação](../desenvolvimento/configuracao.md#exceção-até-o-próximo-alerta-real).
