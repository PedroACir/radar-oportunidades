const test=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const {createHash}=require('node:crypto');
const rules=require('../config/filtros.json');
function setup() {
 const rows={}, sheets={}, logs=[],properties=new Map([['SPREADSHEET_ID','test-sheet']]);let sequence=0;
 const context=vm.createContext({console:{log:s=>logs.push(s)},Date,
 PropertiesService:{getScriptProperties:()=>({getProperty:key=>properties.get(key) ?? null,
 setProperty:(key,value)=>properties.set(key,value),deleteProperty:key=>properties.delete(key)})},
 Utilities:{formatDate:()=> '2026-12-06',getUuid:()=>String(++sequence)},
 LockService:{getScriptLock:()=>({tryLock:()=>true,releaseLock:()=>{}})},
 UrlFetchApp:{fetch:()=>({getResponseCode:()=>200,getContentText:()=> 'xml'})},
 SpreadsheetApp:{openById:()=>book,flush:()=>{}}});
 context.UrlFetchApp.fetchAll=requests=>requests.map(request=>context.UrlFetchApp.fetch(request.url,request));
 const book={getSheetByName:name=>sheets[name],getId:()=> 'test-sheet'};
 for(const file of ['Core','Main','Analise','Notificacoes','Automacao','Validacao','Calibracao']) vm.runInContext(fs.readFileSync('src/'+file+'.js','utf8'),context);
 for(const [name,headers] of Object.entries(context.RADAR_HEADERS)) {
  rows[name]=[Array.from(headers)];
  sheets[name]={getLastRow:()=>rows[name].length,getMaxRows:()=>1000,
   getRange:(r,c,h,w)=>({getValues:()=>Array.from({length:h},(_,i)=>Array.from({length:w},(_,j)=>rows[name][r-1+i]?.[c-1+j]??'')),
   setValues:values=>values.forEach((row,i)=>{rows[name][r-1+i]??=[];row.forEach((v,j)=>rows[name][r-1+i][c-1+j]=v);})})};
 }
 rows['Configurações'].push(['FILTROS_CONFIRMADOS','SIM',''],['FILTROS_JSON',JSON.stringify(rules),''],['FEEDS_JSON',JSON.stringify([{url:'https://example.com/feed'}]),'']);
 context.parseFeedXml=()=>Array.from({length:12},(_,i)=>({title:'MEI nova regra '+i,url:'https://example.com/'+i,summary:'',source:'teste',published:''}));
 return {context,rows,properties};
}
test('coleta salva fila, seleciona dez e reexecução não duplica',()=>{
 const {context,rows}=setup();context.executarColetaManual();context.executarColetaManual();
 assert.equal(rows['Notícias'].length,13);
 assert.equal(rows['Notícias'].slice(1).filter(r=>r[9]==='AGUARDANDO_ANALISE').length,10);
 assert.equal(rows['Notícias'].slice(1).filter(r=>r[9]==='NA_FILA').length,2);
 assert.equal(rows['Execuções'].length,3);
});
test('reexecução conta seleções que o Sheets devolve como células de data',()=>{
 const {context,rows}=setup();
 const oldFeed=context.parseFeedXml;
 context.parseFeedXml=()=>oldFeed().slice(0,1);
 context.executarColetaManual();
 rows['Notícias'][1][10]=new Date('2026-12-06T03:00:00Z');
 context.Utilities.formatDate=(date,zone,pattern)=>{
  assert.equal(zone,'America/Sao_Paulo');
  assert.equal(pattern,'yyyy-MM-dd');
  return '2026-12-06';
 };
 context.parseFeedXml=oldFeed;
 const result=context.executarColetaManual();
 assert.equal(result.noticias,11);
 assert.equal(result.selecionadasParaAnalise,9);
 assert.equal(result.naFila,2);
 assert.equal(rows['Notícias'].slice(1).filter(row=>row[9]==='AGUARDANDO_ANALISE').length,10);
});
test('simulação não grava dados nem log',()=>{
 const {context,rows}=setup();const result=context.simularColeta();
 assert.equal(result.noticias,12);assert.equal(rows['Notícias'].length,1);assert.equal(rows['Execuções'].length,1);
});
test('filtros não confirmados bloqueiam antes de buscar',()=>{
 const {context,rows}=setup();rows['Configurações'][1][1]='NAO';
 context.UrlFetchApp.fetch=()=>{throw Error('não deveria chamar');};
 assert.throws(()=>context.executarColetaManual(),/filtros/i);
});
test('falha de uma fonte preserva dados e gera registro parcial',()=>{
 const {context,rows}=setup();context.UrlFetchApp.fetch=()=>({getResponseCode:()=>503});
 const result=context.executarColetaManual();assert.equal(result.falhas.length,1);
 assert.equal(rows['Execuções'][1][2],'PARCIAL');
});
test('conteúdo de notícia nunca é gravado como fórmula',()=>{
 const {context,rows}=setup();context.parseFeedXml=()=>[{title:'=MEI nova regra',url:'https://example.com',summary:'',source:'teste'}];
 context.executarColetaManual();assert.equal(rows['Notícias'][1][2],"'=MEI nova regra");
});

test('calendário deduplica ocorrências e título provisório omite o dia',()=>{
 const {context,rows}=setup();
 rows['Calendário'].push(['CAL-1','Volta às aulas Goiás (18/01)','escolar','Comercial','papelarias','pauta',6,'Anual','','2027-01-18','fonte','Previsão (confirmar)']);
 context.executarColetaManual();context.executarColetaManual();
 assert.equal(rows['Oportunidades'].length,2);
 assert.equal(rows['Oportunidades'][1][2],'Volta às aulas Goiás');
 assert.equal(rows['Oportunidades'][1][4],'2027-01-01');
 assert.equal(rows['Oportunidades'][1][5],'janeiro');
});

function geminiAnswer(overrides = {}) {
 return {evento:'',categoria:'Oportunidade',urgencia:2,alcance:2,impacto:2,prazo:'',
  resumo:'Novas regras para pequenos negócios',explicacao:'É preciso avaliar o enquadramento.',
  acao:'Rever o enquadramento',mudancaMaterial:false,...overrides};
}

function enableGemini(properties) {
 properties.set('GEMINI_API_KEY','gemini-test');
 properties.set('GEMINI_MODEL','gemini-test-model');
 properties.set('GEMINI_USO_GRATUITO_CONFIRMADO','SIM');
}

test('análise valida o Gemini, junta fontes e retoma fila com teto de dez tentativas por dia',()=>{
 const {context,rows,properties}=setup();
 context.executarColetaManual();
 // Simula o saldo da véspera, além das dez seleções de hoje.
 for(const row of rows['Notícias'].slice(1)) row[9]='AGUARDANDO_ANALISE';
 enableGemini(properties);
 let calls=0;
 context.UrlFetchApp.fetch=(url,options)=>{
  assert.match(url,/generateContent$/);
  assert.equal(options.headers['x-goog-api-key'],'gemini-test');
  const request=JSON.parse(options.payload);
  const {candidatos}=JSON.parse(request.contents[0].parts[0].text);
  calls++;
  return {getResponseCode:()=>200,getContentText:()=>JSON.stringify({candidates:[{finishReason:'STOP',
   content:{parts:[{text:JSON.stringify(geminiAnswer({evento:candidatos[0]?.chave || ''}))}]}}]})};
 };
 assert.equal(context.analisarRadarManual().noticias,10);
 assert.equal(context.analisarRadarManual().noticias,0);
 assert.equal(calls,10);
 assert.equal(rows['Análises'].length,11);
 assert.equal(rows['Oportunidades'].length,2);
 assert.equal(rows['Oportunidades'][1][6].split('\n').length,10);
 assert.equal(rows['Oportunidades'][1][10],'Alta');
 assert.equal(rows['Notícias'].slice(1).filter(row=>row[9]==='AGUARDANDO_ANALISE').length,2);
});

test('avaliação rejeita categorias, notas e vínculos desconhecidos e aplica a régua ao prazo',()=>{
 const {context}=setup();
 const today='2026-12-06';
 const invalid=[
  geminiAnswer({categoria:'Outro'}),geminiAnswer({alcance:3}),
  geminiAnswer({prazo:'2026-02-30'})
 ];
 for(const response of invalid) assert.throws(()=>context.radarValidateAnalysis(response,[],{},today),/inválida/);
 const notes={urgencia:1,alcance:2,impacto:1};
 assert.equal(context.radarValidateAnalysis(geminiAnswer({...notes,prazo:'2026-12-21'}),[],{},today).prioridade,'Alta');
 assert.equal(context.radarValidateAnalysis(geminiAnswer({...notes,prazo:'2026-12-22'}),[],{},today).prioridade,'Média');
 assert.equal(context.radarValidateAnalysis(geminiAnswer({prazo:'2027-01-01'}),[],{dataExibicao:'janeiro'},today).prazo,'');
});

function analysisEntry(entrada, oportunidade, instante, overrides={}) {
 return {entrada,oportunidade,instante,dados:JSON.stringify({
  ...geminiAnswer(),titulo:'Evento ' + oportunidade,prioridade:'Alta',
  coleta:'2026-12-04T13:00:00.000Z',fontes:['https://example.com'],...overrides
 })};
}

test('fechamento inclui o instante exato, carrega a análise atrasada e evita duplicações',()=>{
 const {context}=setup();
 const journal=[
  analysisEntry('N:1','UM','2026-12-31T21:00:00.000Z'),
  analysisEntry('N:2','DOIS','2026-12-31T21:00:00.001Z',{prioridade:'Baixa'}),
  analysisEntry('N:3','UM','2027-01-02T12:00:00.000Z',{fontes:['https://example.org']})
 ];
 const alerts=[{tipo:'ALERTA',estado:'ENVIADO',periodo:'UM'}];
 const first=context.radarDigestJobs(context.radarMonth('2026-12'),journal,alerts);
 assert.match(first[0].mensagem,/Evento UM/);
 assert.match(first[0].mensagem,/já alertado/);
 assert.doesNotMatch(first[0].mensagem,/Evento DOIS/);
 const second=context.radarDigestJobs(context.radarMonth('2027-01'),journal,alerts.concat(first));
 assert.match(second[0].mensagem,/Evento DOIS/);
 assert.doesNotMatch(second[0].mensagem,/Evento UM/);
 assert.equal(context.radarMonth('2028-02').cutoff,'2028-02-29T21:00:00.000Z');
});

test('timeout do Slack exige conferência e somente uma confirmação negativa libera a tentativa',()=>{
 const {context,rows,properties}=setup();
 properties.set('SLACK_WEBHOOK_URL','https://hooks.slack.com/services/T123/B456/example');
 properties.set('SLACK_ENVIO_ATIVO','SIM');
 const item=analysisEntry('N:1','UM','2026-12-07T12:00:00.000Z');
 context.appendRadar(context.radarBook(),'Análises',[item]);
 let calls=0;
 context.UrlFetchApp.fetch=()=>{calls++;throw new Error('timeout');};
 const now=new Date('2026-12-07T14:00:00Z');
 const first=context.radarNotify(now,true);
 assert.equal(first.pendentesDeConferencia,1);
 assert.equal(rows['Entregas'][1][3],'INCERTO');
 context.radarNotify(now,true);
 assert.equal(calls,1);
 context.registrarEntregaConferida('ALERTA:N:1',false);
 context.UrlFetchApp.fetch=()=>{calls++;return {getResponseCode:()=>200,getContentText:()=> 'ok',getHeaders:()=>({})};};
 context.radarNotify(now,true);
 context.radarNotify(now,true);
 assert.equal(calls,2);
 assert.equal(rows['Entregas'][1][3],'ENVIADO');
});

test('coleta agendada consulta novos feeds no mesmo dia e mantém limite e deduplicação',()=>{
 const {context,rows,properties}=setup();
 properties.set('RADAR_COLETA_CONCLUIDA','2026-12-06');
 context.collectRadar(true,true);
 rows['Configurações'].push(['GOOGLE_ALERTS_RSS','https://www.google.com/alerts/feeds/fixture/alerta','']);
 const priorFeed=context.parseFeedXml;
 context.parseFeedXml=(_xml,source)=>source.startsWith('Google Alerts')
  ? [{title:'MEI nova regra adicional',url:'https://example.com/adicional',summary:'',source,published:''}]
  : priorFeed();
 const result=context.collectRadar(true,true);
 assert.equal(result.googleAlertsLidos,1);
 assert.equal(result.noticias,1);
 assert.equal(result.selecionadasParaAnalise,0);
 assert.equal(rows['Notícias'].length,14);
 assert.equal(rows['Execuções'].length,3);
 assert.equal(rows['Execuções'][2][1],'COLETA_AGENDADA');
});

test('coleta mantém o feed saudável e o calendário quando outra fonte falha',()=>{
 const {context,rows}=setup();
 const settings=rows['Configurações'].find(row=>row[0]==='FEEDS_JSON');
 settings[1]=JSON.stringify([{url:'https://example.com/feed'},{url:'https://example.com/falha'}]);
 context.UrlFetchApp.fetch=url=>({getResponseCode:()=>url.endsWith('/falha') ? 503 : 200,getContentText:()=> 'xml'});
 rows['Calendário'].push(['CAL-1','Evento','calendario','Comercial','','',6,'Anual','2026-12-11','','fonte','Conferida']);
 const first=context.executarColetaManual();
 const next=context.executarColetaManual();
 assert.equal(first.calendario,1);
 assert.equal(next.calendario,0);
 assert.equal(first.noticias,12);
 assert.equal(first.falhas.length,1);
 assert.equal(next.noticias,0);
 assert.equal(next.selecionadasParaAnalise,0);
 assert.equal(rows['Execuções'][2][2],'PARCIAL');
});

test('gatilho exige configuração, é instalado uma vez e ignora identidades antigas',()=>{
 const {context,properties}=setup();
 assert.throws(()=>context.instalarAutomacaoRadar(),/tolerância/);
 enableGemini(properties);
 properties.set('SLACK_WEBHOOK_URL','https://hooks.slack.com/services/T123/B456/example');
 properties.set('RADAR_TOLERANCIA_GATILHO_CONFIRMADA','SIM');
 const installed=[];
 context.ScriptApp={
  getProjectTriggers:()=>installed,
  newTrigger:handler=>({timeBased:()=>({everyMinutes:minutes=>({create:()=>{
   assert.equal(minutes,15);
   const trigger={getUniqueId:()=> '127',getHandlerFunction:()=>handler};
   installed.push(trigger);
   return trigger;
  }})})}),
  deleteTrigger:trigger=>installed.splice(installed.indexOf(trigger),1)
 };
 assert.equal(context.instalarAutomacaoRadar().intervaloMinutos,15);
 assert.equal(context.instalarAutomacaoRadar().estado,'ATIVO');
 assert.equal(installed.length,1);
 assert.equal(context.executarCicloRadar({triggerUid:'antigo'}),undefined);
 context.desativarAutomacaoRadar();
 assert.equal(installed.length,0);
 assert.equal(context.executarCicloRadar({triggerUid:'127'}),undefined);
});

test('validação real confere duas coletas, falha isolada e leitura de Google Alerts',()=>{
 const {context,rows}=setup();
 rows['Configurações'].push(['GOOGLE_ALERTS_RSS','https://www.google.com/alerts/feeds/fixture/alerta','']);
 context.UrlFetchApp.fetch=url=>({getResponseCode:()=>url === 'https://example.com/' ? 503 : 200,getContentText:()=> 'xml'});
 const result=context.validarColetaRealRadar();
 assert.equal(result.estado,'OK');
 assert.equal(result.primeira.googleAlertsLidos,1);
 assert.equal(result.repeticao.noticias,0);
 assert.equal(result.selecionadasNoDia,10);
 assert.equal(result.falhaDeTesteIsolada,true);
 assert.equal(rows['Execuções'].at(-1)[1],'VALIDACAO_COLETA');
});

test('lista simples de Google Alerts preserva o feed original e rejeita fontes inválidas',()=>{
 const {context}=setup();
 const url='https://www.google.com/alerts/feeds/fixture/alerta';
 assert.equal(context.radarFeeds({FEEDS_JSON:'[{"url":"https://example.com/feed"}]',GOOGLE_ALERTS_RSS:url+'\n'+url}).length,2);
 assert.throws(()=>context.radarFeeds({GOOGLE_ALERTS_RSS:'https://google.com.example.org/alerts/feeds/falso'}),/RSS/);
});

test('Gemini repete um 503 após o intervalo indicado e contabiliza ambas as chamadas',()=>{
 const {context,rows,properties}=setup();
 context.parseFeedXml=()=>[{title:'MEI nova regra',url:'https://example.com/noticia',summary:'',source:'teste',published:''}];
 context.executarColetaManual();
 enableGemini(properties);
 const waits=[];
 context.Utilities.sleep=ms=>waits.push(ms);
 let calls=0;
 context.UrlFetchApp.fetch=()=>{
  calls++;
  if(calls===1) return {getResponseCode:()=>503,getHeaders:()=>({'Retry-After':'8'})};
  return {getResponseCode:()=>200,getContentText:()=>JSON.stringify({candidates:[{finishReason:'STOP',
   content:{parts:[{text:JSON.stringify(geminiAnswer())}]}}]})};
 };
 const result=context.analisarRadarManual();
 assert.equal(result.retentativas503,1);
 assert.equal(result.noticias,1);
 assert.deepEqual(waits,[8000]);
 assert.equal(JSON.parse(properties.get('RADAR_ANALISE_DIARIA')).NOTICIA,2);
 assert.equal(rows['Análises'].length,2);
});

test('Gemini preserva a fila quando a janela para retentar é longa ou o teto do dia foi atingido',()=>{
 for(const [retryAfter,used] of [['45',0],['5',9]]) {
  const {context,rows,properties}=setup();
  context.executarColetaManual();
  enableGemini(properties);
  properties.set('RADAR_ANALISE_DIARIA',JSON.stringify({dia:'2026-12-06',NOTICIA:used,CALENDARIO:0}));
  context.Utilities.sleep=()=>assert.fail('não deveria aguardar para chamar');
  context.UrlFetchApp.fetch=()=>({getResponseCode:()=>503,getHeaders:()=>({'retry-after':retryAfter})});
  const result=context.analisarRadarManual();
  assert.equal(result.retentativas503,0);
  assert.equal(result.falhas[0].motivo,'Gemini HTTP 503');
  assert.equal(rows['Notícias'][1][9],'AGUARDANDO_ANALISE');
 }
});

test('calendário pendente permite ativar só a automação em prévia',()=>{
 const {context,rows,properties}=setup();
 rows['Configurações'].push(['GOOGLE_ALERTS_RSS','https://www.google.com/alerts/feeds/fixture/alerta','']);
 context.logRadar(context.radarBook(),'VALIDACAO_COLETA','OK','{}');
 context.logRadar(context.radarBook(),'VALIDACAO_ANALISE_PREVIA','PENDENCIAS',
  JSON.stringify({noticiasAnalisadas:1,calendarioAnalisado:0,partesDoResumo:1}));
 properties.set('RADAR_ANALISE_DIARIA',JSON.stringify({dia:'2026-12-06',NOTICIA:7,CALENDARIO:3}));
 enableGemini(properties);
 const trigger={getUniqueId:()=> '199'};
 context.ScriptApp={getProjectTriggers:()=>[],newTrigger:()=>({timeBased:()=>({everyMinutes:()=>({create:()=>trigger})})})};
 const result=context.ativarRadarEmPrevia();
 assert.equal(result.estado,'EM_VALIDACAO');
 assert.match(result.pendencias[0],/ocorrência do calendário.*tentativa extra/);
 assert.equal(properties.get('RADAR_GATILHO'),'199');
 assert.equal(properties.has('SLACK_ENVIO_ATIVO'),false);
});

test('validação aceita notícia e calendário já comprovados mesmo com outro item indisponível',()=>{
 const {context,rows,properties}=setup();
 enableGemini(properties);
 rows['Oportunidades'].push(['cal-pendente','CAL-PENDENTE:2026-12-12','Evento pendente','CALENDARIO',
  '2026-12-12','2026-12-12','fonte','2026-12-04T13:00:00.000Z','AGUARDANDO_ANALISE']);
 context.appendRadar(context.radarBook(),'Análises',[
  analysisEntry('N:1','UM','2026-12-07T12:00:00.000Z'),
  analysisEntry('C:1','DOIS','2026-12-07T12:01:00.000Z')
 ]);
 context.UrlFetchApp.fetch=()=>({getResponseCode:()=>503,getHeaders:()=>({'retry-after':'60'})});
 const report=context.validarAnaliseEPreviaRadar();
 assert.equal(report.analise.falhas[0].motivo,'Gemini HTTP 503');
 assert.equal(report.estado,'OK');
});

test('régua desmarca mudança material para evento novo e separa data do evento do prazo explícito',()=>{
 const {context}=setup();
 const calendar=[{chave:'CAL-1:2026-12-25',titulo:'Natal',dataExibicao:'2026-12-25'}];
 const [candidate]=context.radarCandidates({titulo:'Natal'},new Map(),calendar);
 assert.equal(candidate.dataEvento,'2026-12-25');
 assert.equal(candidate.prazo,undefined);
 const result=context.radarValidateAnalysis(geminiAnswer({mudancaMaterial:true}),[],{},'2026-12-07');
 assert.equal(result.mudancaMaterial,false);
});

test('calibração compara categoria, prazo e vínculo mantendo a fila de produção intacta',()=>{
 const {context,rows,properties}=setup();
 enableGemini(properties);
 properties.set('RADAR_CALIBRACAO_CASO','prazo-prorrogado');
 const seen=[];
 context.UrlFetchApp.fetch=(url,options)=>{
  const {candidatos,hoje}=JSON.parse(JSON.parse(options.payload).contents[0].parts[0].text);
  seen.push(hoje);
  assert.equal(candidatos[0].chave,'EDITAL-A');
  const result=geminiAnswer({evento:'EDITAL-A',prazo:'2026-12-12',mudancaMaterial:false});
  return {getResponseCode:()=>200,getContentText:()=>JSON.stringify({
   candidates:[{finishReason:'STOP',content:{parts:[{text:JSON.stringify(result)}]}}]
  })};
 };
 const report=context.executarCalibracaoRadar();
 assert.equal(report.estado,'DIVERGENCIA');
 assert.deepEqual(Array.from(report.comparacao.divergencias),['prazo','mudancaMaterial']);
 assert.deepEqual(seen,['2026-12-07']);
 assert.equal(rows['Calibração'][1][4],'DIVERGENCIA');
 assert.equal(rows['Análises'].length,1);
 assert.equal(rows['Oportunidades'].length,1);
 assert.equal(rows['Notícias'].length,1);
 assert.equal(JSON.parse(properties.get('RADAR_ANALISE_DIARIA')).NOTICIA,1);
});

test('calibração compartilha o limite de calendário e registra indisponibilidade sem gravar uma análise',()=>{
 const {context,rows,properties}=setup();
 enableGemini(properties);
 properties.set('RADAR_CALIBRACAO_CASO','volta-as-aulas');
 properties.set('RADAR_ANALISE_DIARIA',JSON.stringify({dia:'2026-12-06',NOTICIA:0,CALENDARIO:2}));
 let requests=0;
 context.UrlFetchApp.fetch=()=>{
  requests++;
  return {getResponseCode:()=>503,getHeaders:()=>({})};
 };
 assert.equal(context.executarCalibracaoRadar().estado,'FALHA_API');
 assert.equal(context.executarCalibracaoRadar().estado,'LIMITE_DIARIO');
 assert.equal(requests,1);
 assert.equal(rows['Calibração'].length,2);
 assert.equal(rows['Análises'].length,1);
});

test('validação manual faz uma chamada extra de calendário enquanto a rotina comum preserva o teto',()=>{
 const {context,rows,properties}=setup();
 enableGemini(properties);
 properties.set('RADAR_ANALISE_DIARIA',JSON.stringify({dia:'2026-12-06',NOTICIA:10,CALENDARIO:3}));
 context.appendRadar(context.radarBook(),'Análises',[analysisEntry('N:1','UM','2026-12-07T12:00:00.000Z')]);
 for(const key of ['1','2']) rows['Oportunidades'].push(['id-'+key,'CAL-'+key+':2026-12-12','Evento '+key,'CALENDARIO',
  '2026-12-12','2026-12-12','fonte','2026-12-04T13:00:00.000Z','AGUARDANDO_ANALISE']);
 let calls=0;
 context.UrlFetchApp.fetch=()=>{
  calls++;
  return {getResponseCode:()=>200,getContentText:()=>JSON.stringify({
   candidates:[{finishReason:'STOP',content:{parts:[{text:JSON.stringify(geminiAnswer({categoria:'Momento'}))}]}}]
  })};
 };
 assert.equal(context.analisarRadarManual().calendario,0);
 assert.equal(calls,0);
 const report=context.validarAnaliseEPreviaRadar();
 assert.equal(report.estado,'OK');
 assert.equal(report.analise.tentativaExtraCalendario,true);
 assert.equal(report.calendarioAnalisado,1);
 assert.equal(context.validarAnaliseEPreviaRadar().analise.tentativaExtraCalendario,false);
 assert.equal(calls,1);
 assert.equal(JSON.parse(properties.get('RADAR_ANALISE_DIARIA')).CALENDARIO,4);
});

test('menu da planilha ativa a prévia em uma ação depois da validação',()=>{
 const {context,rows,properties}=setup();
 rows['Configurações'].push(['GOOGLE_ALERTS_RSS','https://www.google.com/alerts/feeds/fixture/alerta','']);
 enableGemini(properties);
 context.logRadar(context.radarBook(),'VALIDACAO_COLETA','OK','{}');
 context.appendRadar(context.radarBook(),'Análises',[
  analysisEntry('N:1','UM','2026-12-07T12:00:00.000Z'),
  analysisEntry('C:1','DOIS','2026-12-07T12:01:00.000Z')
 ]);
 let installed=0, callback, alert;
 const trigger={getUniqueId:()=> '127',getHandlerFunction:()=> 'executarCicloRadar'};
 context.ScriptApp={getProjectTriggers:()=>[],newTrigger:()=>({timeBased:()=>({everyMinutes:()=>({create:()=>{
  installed++;
  return trigger;
 }})})})};
 const menu={addItem:(label,handler)=>{if(label==='Validar e ativar em prévia') callback=handler;return menu;},addToUi:()=>{}};
 context.SpreadsheetApp.getUi=()=>({createMenu:name=>{assert.equal(name,'Radar');return menu;},alert:message=>{alert=message;}});
 context.onOpen();
 context[callback]();
 assert.equal(installed,1);
 assert.equal(properties.get('RADAR_GATILHO'),'127');
 assert.equal(properties.has('SLACK_ENVIO_ATIVO'),false);
 assert.match(alert,/Automação ativa/);
 assert.equal(rows['Execuções'].at(-1)[1],'ATIVACAO_PREVIA');
});

test('ciclo agendado coleta e envia alerta elegível sem intervenção, uma vez por versão',()=>{
 const {context,rows,properties}=setup();
 properties.set('RADAR_GATILHO','127');
 properties.set('SLACK_ENVIO_ATIVO','SIM');
 properties.set('SLACK_WEBHOOK_URL','https://hooks.slack.com/services/T123/B456/example');
 properties.set('RADAR_PROXIMO_RESUMO','2099-12');
 enableGemini(properties);
 context.Utilities.formatDate=(_date,_zone,pattern)=>pattern === "yyyy-MM-dd'T'HH:mm" ? '2026-12-06T02:15' : '2026-12-06';
 context.parseFeedXml=()=>[{title:'MEI nova regra',url:'https://example.com/noticia',summary:'',source:'teste',published:''}];
 let feedCalls=0, slackCalls=0;
 context.UrlFetchApp.fetch=(url,options)=>{
  if(url.startsWith('https://hooks.slack.com/')){
   slackCalls++;
   assert.match(JSON.parse(options.payload).text,/Radar de Oportunidades \| Alerta/);
   return {getResponseCode:()=>200,getContentText:()=> 'ok',getHeaders:()=>({})};
  }
  if(url.endsWith(':generateContent')) return {getResponseCode:()=>200,getContentText:()=>JSON.stringify({
   candidates:[{finishReason:'STOP',content:{parts:[{text:JSON.stringify(geminiAnswer())}]}}]
  })};
  feedCalls++;
  return {getResponseCode:()=>200,getContentText:()=> 'xml'};
 };
 const first=context.executarCicloRadar({triggerUid:'127'});
 context.executarCicloRadar({triggerUid:'127'});
 assert.equal(first.coleta.noticias,1);
 assert.equal(first.analise.noticias,1);
 assert.equal(feedCalls,2);
 assert.equal(slackCalls,1);
 assert.equal(rows['Entregas'][1][3],'ENVIADO');
});

test('teste real de webhook é separado dos alertas e a ativação depende do webhook testado',()=>{
 const {context,rows,properties}=setup();
 const webhook='https://hooks.slack.com/services/T123/B456/example';
 properties.set('SLACK_WEBHOOK_URL',webhook);
 context.Utilities.DigestAlgorithm={SHA_256:'SHA_256'};
 context.Utilities.computeDigest=(_algorithm,value)=>createHash('sha256').update(value).digest();
 context.Utilities.base64EncodeWebSafe=buffer=>buffer.toString('base64url');
 context.ScriptApp={getProjectTriggers:()=>[]};
 assert.throws(()=>context.ativarEnvioSlackRadar(),/prévia/);
 properties.set('RADAR_GATILHO','127');
 const trigger={getUniqueId:()=> '127',getHandlerFunction:()=> 'executarCicloRadar'};
 context.ScriptApp.getProjectTriggers=()=>[trigger];
 assert.throws(()=>context.ativarEnvioSlackRadar(),/Teste o webhook/);
 let posts=0;
 context.UrlFetchApp.fetch=(url,options)=>{
  posts++;
  assert.equal(url,webhook);
  assert.match(JSON.parse(options.payload).text,/Teste de integração/);
  return {getResponseCode:()=>200,getContentText:()=> 'ok',getHeaders:()=>({})};
 };
 assert.equal(context.testarWebhookRadar().estado,'ENVIADO');
 assert.equal(context.testarWebhookRadar().estado,'ENVIADO');
 assert.equal(posts,1);
 assert.equal(rows['Entregas'][1][1],'TESTE_SLACK');
 assert.equal(JSON.stringify(rows['Entregas']).includes(webhook),false);
 assert.equal(properties.has('SLACK_ENVIO_ATIVO'),false);
 properties.set('SLACK_WEBHOOK_URL','https://hooks.slack.com/services/T123/B456/outro');
 assert.throws(()=>context.ativarEnvioSlackRadar(),/Teste o webhook/);
 properties.set('SLACK_WEBHOOK_URL',webhook);
 assert.throws(()=>context.ativarEnvioSlackRadar(),/ocorrência do calendário/);
 context.logRadar(context.radarBook(),'VALIDACAO_ANALISE_PREVIA','OK','{}');
 context.ativarEnvioSlackRadar();
 assert.equal(properties.get('SLACK_ENVIO_ATIVO'),'SIM');
 assert.equal(posts,1);
});

test('diagnóstico do Gemini diferencia término incompleto de campos inválidos',()=>{
 const {context}=setup();
 context.UrlFetchApp.fetch=()=>({getResponseCode:()=>200,getContentText:()=>JSON.stringify({
  candidates:[{finishReason:'MAX_TOKENS'}]
 })});
 assert.throws(()=>context.radarGemini({key:'test',model:'gemini-test'},{},[],'2026-12-06'),/MAX_TOKENS/);
 assert.throws(()=>context.radarValidateAnalysis(geminiAnswer({prazo:'domingo',acao:''}),[],{},'2026-12-06'),
  /campos: prazo, acao/);
});

test('ciclo em prévia registra validação completa quando o calendário é retomado',()=>{
 const {context,rows,properties}=setup();
 enableGemini(properties);
 properties.set('RADAR_GATILHO','127');
 context.appendRadar(context.radarBook(),'Análises',[analysisEntry('N:1','UM','2026-12-07T12:00:00.000Z')]);
 rows['Oportunidades'].push(['id-c','CAL-C:2026-12-20','Evento','CALENDARIO',
  '2026-12-20','2026-12-20','fonte','2026-12-06T14:00:00.000Z','AGUARDANDO_ANALISE']);
 context.UrlFetchApp.fetch=()=>({getResponseCode:()=>200,getContentText:()=>JSON.stringify({
  candidates:[{finishReason:'STOP',content:{parts:[{text:JSON.stringify(geminiAnswer({categoria:'Momento'}))}]}}]
 })});
 const result=context.executarCicloRadar({triggerUid:'127'});
 assert.equal(result.analise.calendario,1);
 assert.equal(result.notificacoes.estado,'ENVIO_DESATIVADO');
 assert.equal(rows['Execuções'].at(-1)[1],'VALIDACAO_ANALISE_PREVIA');
 assert.equal(rows['Execuções'].at(-1)[2],'OK');
});

test('análise de calendário usa a chave da planilha mesmo se o modelo devolver outro evento',()=>{
 const {context,rows,properties}=setup();
 enableGemini(properties);
 rows['Oportunidades'].push(['id-c','CAL-C:2026-12-20','Evento','CALENDARIO',
  '2026-12-20','2026-12-20','fonte','2026-12-06T14:00:00.000Z','AGUARDANDO_ANALISE']);
 context.UrlFetchApp.fetch=(_url,options)=>{
  const schema=JSON.parse(options.payload).generationConfig.responseJsonSchema;
  assert.equal(schema.required.includes('evento'),false);
  assert.equal(schema.required.includes('mudancaMaterial'),false);
  return {getResponseCode:()=>200,getContentText:()=>JSON.stringify({
   candidates:[{finishReason:'STOP',content:{parts:[{text:JSON.stringify(geminiAnswer({
    categoria:'Momento',evento:'nome inventado',mudancaMaterial:true
   }))}]}}]
  })};
 };
 assert.equal(context.analisarRadarManual().calendario,1);
 assert.equal(rows['Análises'][1][1],'CAL-C:2026-12-20');
 const result=JSON.parse(rows['Análises'][1][3]);
 assert.equal(result.evento,'');
 assert.equal(result.mudancaMaterial,false);
});

test('falha no lote paralelo preserva as fontes disponíveis por consulta individual',()=>{
 const {context}=setup();
 context.UrlFetchApp.fetchAll=()=>{throw new Error('timeout do lote');};
 context.UrlFetchApp.fetch=url=>{
  if(url.endsWith('/fora')) throw new Error('timeout');
  return {getResponseCode:()=>200,getContentText:()=> 'xml'};
 };
 const result=context.radarReadFeeds([
  {url:'https://example.com/fora'},{url:'https://www.google.com/alerts/feeds/fixture/ok'}
 ]);
 assert.equal(result.items.length,12);
 assert.equal(result.googleAlertsLidos,1);
 assert.deepEqual(Array.from(result.errors),['Fonte 0: falha de conexão']);
});

test('candidatos irrelevantes são omitidos e um vínculo desconhecido não invalida a classificação',()=>{
 const {context}=setup();
 const calendar=[{chave:'CAL-010:2027-01-01',titulo:'Início do perdão de dívidas do MEI',dataExibicao:'2027-01-01'}];
 const item={tipo:'NOTICIA',titulo:'Papelarias fazem promoções para atrair clientes'};
 const candidates=context.radarCandidates(item,new Map(),calendar);
 assert.equal(candidates.length,0);
 const result=context.radarValidateAnalysis(geminiAnswer({evento:'CAL-010:2027-01-01',mudancaMaterial:true}),candidates,item,'2026-12-08');
 assert.equal(result.evento,'');
 assert.equal(result.vinculoDescartado,true);
 assert.equal(result.mudancaMaterial,false);
 assert.equal(result.prioridade,'Alta');
});

test('uma análise anulada não produz projeção nem impede a reanálise',()=>{
 const {context,rows,properties}=setup();
 enableGemini(properties);
 rows['Notícias'].push(['1','chave','MEI nova regra','','https://example.com/1','fonte','','2026-12-06T14:00:00Z','','AGUARDANDO_ANALISE']);
 const bad=analysisEntry('N:1','CAL-ERRADO','2026-12-06T14:01:00Z',{anulada:true});
 context.appendRadar(context.radarBook(),'Análises',[bad]);
 assert.equal(context.radarSnapshots([bad]).size,0);
 context.UrlFetchApp.fetch=()=>({getResponseCode:()=>200,getContentText:()=>JSON.stringify({
  candidates:[{finishReason:'STOP',content:{parts:[{text:JSON.stringify(geminiAnswer())}]}}]
 })});
 assert.equal(context.analisarRadarManual().noticias,1);
 assert.equal(rows['Análises'].at(-1)[1],'N:1');
 assert.equal(rows['Oportunidades'].at(-1)[1],'N:1');
});

test('suspensão ignora testes e termina só com alerta real enviado após o início',()=>{
 const {context,rows,properties}=setup();
 const now=Date.now();
 const iso=ms=>new Date(ms).toISOString();
 const book=context.radarBook();
 rows['Configurações'].push(['SUSPENDER_TETO_ATE_ALERTA_DESDE',iso(now-60000),'']);
 context.appendRadar(book,'Entregas',[
  {tipo:'ALERTA',estado:'ENVIADO',instante:iso(now-120000)},
  {tipo:'TESTE_FLUXO_REAL',estado:'ENVIADO',instante:iso(now-45000)},
  {tipo:'ALERTA',estado:'PENDENTE',instante:iso(now-30000)},
  {tipo:'ALERTA',estado:'INCERTO',instante:iso(now-20000)}
 ]);
 properties.set('RADAR_ANALISE_DIARIA',JSON.stringify({dia:'2026-12-06',NOTICIA:10,CALENDARIO:3}));
 enableGemini(properties);
 assert.equal(context.collectRadar(true,true).tetoDiarioSuspenso,true);
 assert.equal(context.collectRadar(true,true).selecionadasParaAnalise,0);
 assert.equal(rows['Notícias'].slice(1).filter(r=>r[9]==='AGUARDANDO_ANALISE').length,10);
 const models=[];
 context.Utilities.sleep=()=>{};
 context.UrlFetchApp.fetch=url=>{
  models.push(url.split('/').at(-1).split(':')[0]);
  if(models.length===1) return {getResponseCode:()=>503,getHeaders:()=>({})};
  return {getResponseCode:()=>200,getContentText:()=>JSON.stringify({
   candidates:[{finishReason:'STOP',content:{parts:[{text:JSON.stringify(geminiAnswer())}]}}]
  })};
 };
 assert.equal(context.analisarRadarManual().noticias,9);
 assert.equal(models[1],'gemini-3.5-flash-lite');
 assert.equal(context.radarTetoSuspenso(book,context.radarConfig(book)),true);
 context.appendRadar(book,'Entregas',[{tipo:'ALERTA',estado:'ENVIADO',instante:iso(now-10000)}]);
 assert.equal(context.radarTetoSuspenso(book,context.radarConfig(book)),false);
 assert.equal(context.analisarRadarManual().noticias,0);
});
