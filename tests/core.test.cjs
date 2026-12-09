const test = require('node:test');
const assert = require('node:assert/strict');
const core = require('../src/Core.js');
const base = {id:'CAL-1',evento:'Natal',status:'Conferida',regra:'Fixa',data2026:'2026-12-25',data2027:'2027-12-25',antecedenciaSemanas:8};
test('URLs equivalentes ignoram tracking e fragmentos, preservam parâmetros úteis', () => {
 assert.equal(core.canonicalUrl('http://EXAMPLE.com/a?utm_source=x&id=2#top'), 'https://example.com/a?id=2');
 assert.notEqual(core.canonicalUrl('https://example.com/?id=1'),core.canonicalUrl('https://example.com/?id=2'));
 assert.equal(core.canonicalUrl('javascript:alert(1)'), '');
});
test('desembrulha Google Alerts', () => assert.equal(core.canonicalUrl('https://www.google.com/url?url=https%3A%2F%2Fexample.com%2Fa&utm_source=x'), 'https://example.com/a'));
test('filtros sem acentos e exclusão prevalece', () => {
 assert.equal(core.allowed({title:'Crédito para MEI',summary:''}, ['credito'], []), true);
 assert.equal(core.allowed({title:'Crédito e apostas'}, ['credito'], ['apostas']), false);
});
test('deduplicação considera histórico e lote, limite é respeitado', () => {
 const items=Array.from({length:12}, (_,i)=>({url:'https://example.com/'+i,title:'MEI'}));
 const result=core.selectNews([...items,items[1]],['https://example.com/0'],[],[],10);
 assert.equal(result.items.length,10); assert.equal(result.overflow,1);
 assert.equal(core.selectNews(items,[],[],[],0).items.length,0);
});
test('janela inclui limites 0 e 60, exclui 61 e passado', () => {
 assert.equal(core.calendarSelection(base,'2026-10-26').eligible,true);
 assert.equal(core.calendarSelection(base,'2026-10-25').eligible,false);
 assert.equal(core.calendarSelection(base,'2026-12-25').eligible,true);
 assert.equal(core.calendarSelection({...base,data2027:''},'2026-12-26').eligible,false);
});
test('antecedência de 12 semanas amplia para 84 dias', () => {
 const event={...base,antecedenciaSemanas:12};
 assert.equal(core.calendarSelection(event,core.shift('2026-12-25',-84)).eligible,true);
 assert.equal(core.calendarSelection(event,core.shift('2026-12-25',-85)).eligible,false);
});
test('volta às aulas provisória usa 01/01 internamente e janeiro para exibição', () => {
 const event={...base,evento:'Volta às aulas Goiás',status:'Previsão (confirmar)',data2026:'',data2027:'2027-01-18'};
 const r=core.calendarSelection(event,'2026-12-06');
 assert.equal(r.date,'2027-01-01'); assert.equal(r.display,'janeiro'); assert.equal(r.eligible,true);
});
test('volta às aulas confirmada preserva data', () => {
 const r=core.calendarSelection({...base,evento:'Volta às aulas MT',data2026:'',data2027:'2027-02-01',status:'Conferida (rede estadual)'},'2026-12-06');
 assert.equal(r.date,'2027-02-01'); assert.equal(r.referenceOnly,false);
});
test('outros eventos incertos não entram, inclusive status composto', () => {
 for(const status of ['Conferir (1 fonte)','Conferida (2027: conferir)','Calculada pela regra (2027)','Conferida (2027 a definir)',''])
  assert.equal(core.calendarSelection({...base,status},'2026-12-06').eligible,false);
});
test('evento único não se repete, anos sem data não são inventados', () => {
 assert.equal(core.calendarSelection({...base,regra:'Única',data2027:''},'2027-01-01').eligible,false);
 assert.equal(core.calendarSelection(base,'2028-01-01').eligible,false);
});
test('recorrência mensal avança de dezembro para janeiro', () => {
 const event={...base,regra:'Mensal (dia 20)'};
 assert.equal(core.calendarSelection(event,'2026-12-20').date,'2026-12-20');
 assert.equal(core.calendarSelection(event,'2026-12-21').date,'2027-01-20');
});
test('datas inválidas são rejeitadas', () => {
 assert.ok(Number.isNaN(core.dayNumber('2027-02-30')));
 assert.throws(()=>core.calendarSelection(base,'invalida'));
});

test('fila preserva excedentes e respeita limite entre execuções', () => {
 const rows=Array.from({length:15},(_,i)=>({chave:String(i),titulo:'MEI',coleta:String(i).padStart(2,'0'),estado:'NA_FILA',diaSelecao:''}));
 const chosen=core.queueSelection(rows,'2026-12-06',[],[]);
 assert.equal(chosen.length,10); assert.equal(chosen[0],'0');
 for(const row of rows) if(chosen.includes(row.chave)){row.estado='AGUARDANDO_ANALISE';row.diaSelecao='2026-12-06';}
 assert.equal(core.queueSelection(rows,'2026-12-06',[],[]).length,0);
 assert.equal(core.queueSelection(rows,'2026-12-07',[],[]).length,5);
});
test('fila aplica alterações de filtros antes de selecionar', () => {
 assert.deepEqual(core.queueSelection([{chave:'a',titulo:'Apostas',estado:'NA_FILA'}],'2026-12-06',[],['apostas']),[]);
});

const rules = require('../config/filtros.json');
test('cinco grupos preservam AND/OR e exclusões locais', () => {
 const match = title => core.matchesRules({title},rules);
 assert.ok(match('MEI: nova regra para emissão').includes('Mudança e dúvida'));
 assert.deepEqual(match('Nova regra para escolas'),[]);
 assert.ok(match('Fraude no PIX atinge comerciantes').includes('Risco'));
 assert.deepEqual(match('Linha de crédito consignado para MEI'),[]);
 assert.ok(match('MEI: multa por crédito consignado').includes('Risco'));
 assert.ok(match('Serasa apresenta pesquisa').includes('Comportamento'));
 assert.ok(match('Black Friday para pequenos negócios').includes('Momento'));
 assert.ok(match('IA para MEI').includes('Oportunidade'));
 assert.deepEqual(match('Galeria para MEI'),[]);
});

test('Google Alerts exige evidência do filtro no título para excluir trechos de links relacionados',()=>{
 const rules=require('../config/filtros.json');
 const unrelated={title:'Carro capota e atinge casa - G1',summary:'Perdão de dívidas do MEI começa em janeiro',source:'Google Alerts 24'};
 assert.deepEqual(core.matchesRules(unrelated,rules),[]);
 const related={...unrelated,title:'Perdão de dívidas do MEI começa em janeiro'};
 assert.ok(core.matchesRules(related,rules).includes('Risco'));
});
