const test=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const rules=require('../config/filtros.json');
function setup() {
 const rows={}, sheets={}, logs=[];let sequence=0;
 const context=vm.createContext({console:{log:s=>logs.push(s)},Date,
 PropertiesService:{getScriptProperties:()=>({getProperty:()=> 'test-sheet'})},
 Utilities:{formatDate:()=> '2026-12-06',getUuid:()=>String(++sequence)},
 LockService:{getScriptLock:()=>({tryLock:()=>true,releaseLock:()=>{}})},
 UrlFetchApp:{fetch:()=>({getResponseCode:()=>200,getContentText:()=> 'xml'})},
 SpreadsheetApp:{openById:()=>book,flush:()=>{}}});
 const book={getSheetByName:name=>sheets[name],getId:()=> 'test-sheet'};
 for(const file of ['Core','Main']) vm.runInContext(fs.readFileSync('src/'+file+'.js','utf8'),context);
 for(const [name,headers] of Object.entries(context.RADAR_HEADERS)) {
  rows[name]=[Array.from(headers)];
  sheets[name]={getLastRow:()=>rows[name].length,getMaxRows:()=>1000,
   getRange:(r,c,h,w)=>({getValues:()=>Array.from({length:h},(_,i)=>Array.from({length:w},(_,j)=>rows[name][r-1+i]?.[c-1+j]??'')),
   setValues:values=>values.forEach((row,i)=>{rows[name][r-1+i]??=[];row.forEach((v,j)=>rows[name][r-1+i][c-1+j]=v);})})};
 }
 rows['Configurações'].push(['FILTROS_CONFIRMADOS','SIM',''],['FILTROS_JSON',JSON.stringify(rules),''],['FEEDS_JSON',JSON.stringify([{url:'https://example.com/feed'}]),'']);
 context.parseFeedXml=()=>Array.from({length:12},(_,i)=>({title:'MEI nova regra '+i,url:'https://example.com/'+i,summary:'',source:'teste',published:''}));
 return {context,rows};
}
test('coleta salva fila, seleciona dez e reexecução não duplica',()=>{
 const {context,rows}=setup();context.executarColetaManual();context.executarColetaManual();
 assert.equal(rows['Notícias'].length,13);
 assert.equal(rows['Notícias'].slice(1).filter(r=>r[9]==='AGUARDANDO_ANALISE').length,10);
 assert.equal(rows['Notícias'].slice(1).filter(r=>r[9]==='NA_FILA').length,2);
 assert.equal(rows['Execuções'].length,3);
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
