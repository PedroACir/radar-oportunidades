const test=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
function element(name,value='',children=[],attrs={}) {
 return {getName:()=>name,getValue:()=>value,getChildren:()=>children,
 getAttribute:key=>key in attrs?{getValue:()=>attrs[key]}:null};
}
function parse(root) {
 const context=vm.createContext({XmlService:{parse:()=>({getRootElement:()=>root})}});
 vm.runInContext(fs.readFileSync('src/Feeds.js','utf8'),context);
 return context.parseFeedXml('fixture','Fonte');
}
test('extrai RSS e prefere conteúdo completo',()=>{
 const item=element('item','',[element('title','Título'),element('link','https://example.com'),element('description','trecho'),element('encoded','texto completo'),element('pubDate','data')]);
 const rows=parse(element('rss','',[element('channel','',[item])]));
 assert.equal(rows[0].summary,'texto completo');assert.equal(rows[0].source,'Fonte');
});
test('Atom usa alternate e ignora link self',()=>{
 const entry=element('entry','',[element('title','Título'),element('link','',[],{rel:'self',href:'feed'}),element('link','',[],{rel:'alternate',href:'https://example.com/a'}),element('summary','resumo')]);
 assert.equal(parse(element('feed','',[entry]))[0].url,'https://example.com/a');
});
test('HTML e RSS incompleto falham',()=>{
 assert.throws(()=>parse(element('html')));assert.throws(()=>parse(element('rss')));
});
