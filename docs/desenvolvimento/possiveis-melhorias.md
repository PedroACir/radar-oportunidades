# Possíveis melhorias

## Primeiro, medir a qualidade do que chega à equipe

Dois alertas invalidados vieram de trechos que não correspondiam às manchetes. Mesmo com o filtro de título, um trecho curto pode sustentar o tema e ainda ser insuficiente para afirmar uma data, uma obrigação ou o número de uma lei. Uma melhoria de baixo impacto arquitetural seria guardar o trecho de evidência que sustenta cada prazo ou afirmação normativa. Quando faltar evidência, o Radar poderia omitir o detalhe ou encaminhar a pauta para revisão.

Executar os oito casos de calibração por versão do modelo e acrescentar exemplos reais de falsas associações, textos truncados e propostas ainda em discussão. Medir quantos alertas Altos a equipe considera acionáveis, quantos repetem o mesmo evento e quanto tempo decorre da coleta ao aceite do Slack. A idade do item mais antigo na fila ajuda a decidir se o teto diário comporta o volume das fontes.

## Quando introduzir um banco de dados

Se consultar históricos, conciliar entregas ou lidar com gravações concorrentes começar a dificultar a operação, um banco relacional como PostgreSQL pode assumir a persistência. Uma tabela de entradas preservaria a origem e a URL normalizada. Oportunidades teriam várias fontes e versões de análise. Uma tabela de entregas teria uma chave única por versão de alerta ou parte de resumo. Índices por estado e data permitiriam buscar pendências sem percorrer toda a planilha.

Uma transação poderia gravar a decisão editorial e a intenção de envio juntas. Um processo separado entregaria a mensagem e registraria a resposta. Uma interrupção depois do aceite do Slack ainda exigiria conciliação. A equipe também passaria a manter migrações, cópias de segurança e testes de restauração. Um primeiro passo reversível seria copiar o histórico em modo de leitura e comparar contagens, vínculos e pendências antes de transferir a escrita.

## Como substituir a planilha por um sistema autenticado

Uma aplicação web poderia oferecer uma lista filtrável de oportunidades com histórico, uma tela de configurações e uma fila de entregas para conferência. A identidade corporativa poderia ser integrada por OpenID Connect. O servidor verificaria as permissões em cada operação. Um leitor consultaria pautas, um editor manteria calendário e filtros, e um administrador cuidaria de credenciais e integrações. Esses perfis são uma proposta para discutir o RNF-01 com a empresa.

As mudanças de filtros, permissões e resoluções de entregas poderiam registrar autor, horário e valores alterados. O webhook e a chave do modelo ficariam em um gerenciador de segredos acessível à identidade do serviço. Durante a transição, a planilha poderia continuar como exportação para consulta pela equipe.

## Execução independente do Apps Script

Um agendador poderia disparar a coleta e trabalhadores em segundo plano poderiam consumir filas de análise e entrega. Isso facilitaria medir atraso por etapa, ajustar a concorrência e aplicar espera progressiva diante de indisponibilidades. O custo seria operar hospedagem, filas, credenciais, métricas e recuperação de falhas.

JavaScript em Node.js permitiria reaproveitar regras do Core e casos de teste. Python seria uma opção se a equipe já o mantiver ou precisar integrar ferramentas de avaliação de modelos e análise de dados. Mudar de linguagem exige revalidar datas de Brasília, filtros, versões de alerta e corte mensal. A independência do Apps Script vem da substituição de seus serviços de planilha, relógio, HTTP e armazenamento de propriedades.

Uma migração pode começar executando o novo serviço em paralelo com envio desabilitado. Comparar decisões para as mesmas entradas, reconciliar chaves e testar o fechamento de mês. Na virada, transferir a responsabilidade pela publicação para um único emissor e manter a possibilidade de reativar o anterior com o histórico de entregas reconciliado.
