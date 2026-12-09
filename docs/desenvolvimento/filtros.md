# Filtros iniciais de coleta

Os cinco grupos fornecidos pelo solicitante estão em [config/filtros.json](../../config/filtros.json): Mudança e dúvida, Risco, Oportunidade, Comportamento e Momento. Foram transformados em 24 cláusulas para o código, preservando combinações e exclusões locais.

Interpretações adotadas devido a aspas e parênteses incompletos no texto recebido:

- `|` separa consultas alternativas; grupos adjacentes exigem correspondência conjunta.
- Cursos gratuitos e capacitação gratuitas foram tratados como alternativas, junto de Sebrae.
- Inteligência artificial ou IA deve aparecer junto de pequenos negócios, MEI ou microempreendedor.
- A exclusão de consignado vale para a consulta de crédito; concurso/consurso e processo valem para editais.
- O fragmento `l”inha de crédito` foi normalizado para `linha de crédito`; `consurso` foi preservado junto da correção `concurso`.
- `Promampe` e `Frampre` foram mantidos literalmente porque a grafia dos programas precisa ser confirmada; não houve substituição por outro programa presumido.
- `IBS`, `CBS` e `Simples Nacional` são exigidos em conjunto, conforme a consulta recebida.

Essas interpretações devem ser conferidas com exemplos na validação da coleta. Não são expressões regulares fornecidas pelo usuário: o código procura termos/frases literais e combina os resultados.

A página informada é o diretório de feeds da Agência Sebrae. O feed nacional usado é `https://agenciasebrae.com.br/feed/`. Os endereços dos feeds do Google Alerts ficam na configuração operacional. Para essas notícias, o filtro exige que o título contenha ao menos um termo da cláusula atendida. Isso reduz correspondências causadas por trechos sobre outras notícias.
