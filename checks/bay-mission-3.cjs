'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const read=p=>fs.readFileSync(p,'utf8');
const cluster=read('src/cluster-access.css'),marker=read('src/marker-clusters.css'),passport=read('src/passport-refresh.css'),research=read('src/research-tools.css');
assert.match(cluster,/\.mp-cluster-menu a:focus-visible\{[^}]*outline:3px solid #087967/);
assert.match(cluster,/\.mp-cluster-menu li\{[^}]*line-height:1\.4/);
assert.match(marker,/\.mp-cluster-marker:focus-visible \.mp-cluster-count,[^}]+outline:3px solid #084e50/);
assert.match(marker,/\.mp-single-pin\{display:block;width:22px;height:22px/);
assert.match(passport,/--passport-header-bg:#0b2833/);
assert.match(passport,/header\.top\{background:var\(--passport-header-bg\)/);
assert.match(passport,/--passport-card-bg:#fff/);
assert.match(passport,/\.card\{border:1px solid var\(--passport-line\)!important;background:var\(--passport-card-bg\)!important/);
assert.match(research,/\.research-toolbar button\{font-weight:700;cursor:pointer\}/);
assert.match(research,/\.research-toolbar :focus-visible,[^}]*outline:3px solid #68b57d/);
for(const source of [cluster,marker,passport,research]){
 let depth=0;for(const c of source.replace(/\/\*[\s\S]*?\*\//g,'')){if(c==='{')depth++;if(c==='}')assert(--depth>=0)}assert.equal(depth,0);
}
console.log('PASS: BAY Mission 3 reviewed presentation invariants');
