// BAY Mission 2: behavioral regression tests on the actual reviewed scripts.
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const run=(path,ctx)=>vm.runInNewContext(fs.readFileSync(path,'utf8'),ctx);
const baseRecord={id:'reviewed',name:'Reviewed example',country:'Spain',reportedOperator:'Example',verificationStatus:'Source-reported',reportedEquipment:'Unspecified',locationPrecision:'Approximate',description:'Public example',infrastructureType:'Research',source:{url:'https://example.com/report',name:'Example source'},approximateMapPoint:{latitude:39,longitude:-1},reportDateLabel:'2025'};
// Search expansion held after cross-view regressions. Preserve original query scope.
const search={window:{}};
run('src/research-search.js',search);
const match=search.window.MicroportSearch.matches;
assert(match(baseRecord,'spain reviewed'));
assert(match({...baseRecord,name:'École'},'ecole'));
assert(!match({...baseRecord,name:'École',tags:['Medical','Research']},'ecole medical'));
assert(!match(baseRecord,'example.com/report'));
assert(match({...baseRecord,source:'Text source'},'text source'));
assert(!match(baseRecord,'nonexistent-query'));
assert(match(baseRecord,''));
assert(match({name:'Minimal',source:null},'minimal'));
// Data-quality flags retain the established 50-record baseline and do not invent dates.
const quality={window:{},URL};
run('src/research-quality.js',quality);
const inspect=quality.window.MicroportQuality.inspect;
const original=JSON.parse(fs.readFileSync('src/data/projects.json','utf8'));
const baseline=inspect(original);
assert.equal(baseline.length,50);
assert.equal(baseline.filter(x=>x.flags.length).length,28);
assert(baseline.filter(x=>x.flags.length).every(x=>x.flags.length===1&&x.flags[0]==='Report date explicitly marked unverified'));
function flags(label){return inspect({records:[{...baseRecord,reportDateLabel:label}]})[0].flags}
assert(flags('Spring').includes('Report date missing year'));
assert(!flags('Published 2025').includes('Report date missing year'));
assert(flags('Date unverified').includes('Report date explicitly marked unverified'));
assert(!flags('Date unverified').includes('Report date missing year'));
assert(flags('').includes('Missing report-date label'));
assert(!flags('').includes('Report date missing year'));
// Old links retain pagination and filters without redirecting the directory again.
function redirect(href){let target=null;run('src/legacy-browse.js',{URL,location:{href,replace(s){target=s}}});return target}
const redirected=new URL(redirect('https://microportmap.com/?year=2025&region=Europe&page=2&country=Spain&q=drone'));
assert.equal(redirected.pathname,'/directory/');
assert.equal(redirected.searchParams.get('page'),'2');
assert.equal(redirected.searchParams.get('year'),'2025');
assert.equal(redirected.searchParams.get('region'),'Europe');
assert.equal(redirected.searchParams.get('country'),'Spain');
assert.equal(redirected.searchParams.get('q'),'drone');
assert.equal(redirected.hash,'#results');
assert.equal(redirect('https://microportmap.com/directory/?year=2025&page=2'),null);
assert.equal(redirect('https://microportmap.com/?year=2025&project=example'),null);
assert.equal(redirect('https://microportmap.com/?q=test'),null);
// Evidence input: public HTTPS policy remains intact, including no credential URLs or literal IPs.
const listeners={},attrs={};
const help={id:'source-help',textContent:'Use a public source'};
const source={value:'',setAttribute(k,v){attrs[k]=v},addEventListener(k,f){listeners[k]=f},setCustomValidity(v){this.validityMessage=v},closest(){return null}};
run('src/evidence-input.js',{URL,document:{getElementById:id=>id==='source'?source:id==='source-help'?help:null}});
assert.equal(attrs['aria-describedby'],'source-help');
assert.equal(attrs.inputmode,'url');
for(const [url,valid] of [['https://example.com/report',true],['http://example.com',false],['https://localhost',false],['https://192.168.1.1/',false],['https://user:pass@example.com/',false],['https://127.0.0.1/',false],['https://example.local/',false]]){
 source.value=url;listeners.input();assert.equal(!source.validityMessage,valid,url);
}
source.value=' https://example.com/report ';listeners.change();assert.equal(source.value,'https://example.com/report');
assert(help.textContent.includes('not been independently checked'));
// JSON export retains original records, context, disclosures and cleanup.
let button,link,blob,revoked,timer;
const status={textContent:''},csv={insertAdjacentElement(_,b){button=b}};
const records=[baseRecord];
const elements=Object.fromEntries(['search','country','kind','sort','region','year'].map(id=>[id,{value:id==='country'?'Spain':''}]));
elements['export-csv']=csv;elements['share-status']=status;
const fixedDate='2026-01-02T03:04:05.000Z';
const w={mpFilteredRecords:records,addEventListener(){}};
const doc={getElementById:id=>elements[id],createElement(tag){const e={addEventListener(k,f){this[k]=f},click(){this.clicked=true},remove(){this.removed=true}};if(tag==='a')link=e;return e},body:{appendChild(){}}};
run('src/directory-json-export.js',{document:doc,window:w,Date:class{toISOString(){return fixedDate}},Blob:class{constructor(parts,options){blob={parts,options}}},URL:{createObjectURL(){return 'blob:test'},revokeObjectURL(v){revoked=v}},setTimeout(f,ms){timer=ms;f()}});
assert.equal(button.disabled,false);
button.click();
const exported=JSON.parse(blob.parts[0]);
assert.equal(link.download,'microportmap-filtered-projects-20260102.json');
assert.deepEqual(exported.records,records);
assert.equal(exported.count,1);
assert.equal(exported.filters.country,'Spain');
assert.equal(exported.exportedAt,fixedDate);
assert(exported.methodology.includes('not independently verified'));
assert(link.clicked&&link.removed);
assert.equal(timer,30000);
assert.equal(revoked,'blob:test');
assert(status.textContent.includes('download requested'));
console.log('PASS: BAY Mission 2 preserved search scope, date-label baseline, legacy navigation, source URL validation, and exact dated JSON export');
