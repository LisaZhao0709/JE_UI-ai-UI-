import {spawnSync} from 'node:child_process'
import {readFileSync,writeFileSync,mkdtempSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
const cwd=fileURLToPath(new URL('../skills/design-ensemble/',import.meta.url))
const dir=mkdtempSync(join(tmpdir(),'ensemble-test-'))
const run=(args,status=0)=>{
 const r=spawnSync(process.execPath,args,{cwd,encoding:'utf8'})
 console.log(r.stdout.trim())
 assert.equal(r.status,status,r.stderr||r.stdout)
 return JSON.parse(r.stdout)
}
const count=['scripts/rates.mjs','examples/counts.json']
assert.equal(run(count).delta,'+30')
assert.equal(run([...count,'南方慢车']).points,'+11.7 pp')
const broken=join(dir,'bad.html')
writeFileSync(broken,`<!doctype html><meta charset=utf-8><style>body{min-width:910px}button{width:350px;height:60px}</style>
<button class="row" onclick="if(event.offsetX>10||!event.detail){document.querySelector('dialog').showModal()}"><span class="flag">多余标签</span>测试</button>
<dialog>甲<button id="next" onclick="document.getElementById('second').showModal()">下一场</button></dialog>
<dialog id="second">乙</dialog>`)
const config=join(dir,'bad.json')
writeFileSync(config,JSON.stringify({rows:'.row',expected:['甲'],next:'#next',badge:'.flag',exceptions:[],text:{'.row':'不匹配'}}))
// Force the first click to open, right padding to fail.
writeFileSync(broken,readFileSync(broken,'utf8').replace('offsetX>10','offsetX<325'))
const a=run(['scripts/audit.mjs',broken,'--widths','390','--flow',config,'--out',join(dir,'bad')],1)
const codes=JSON.parse(readFileSync(a.report)).issues.map(x=>x.code)
for(const issue of ['overflow','badge','text','stacked'])assert(codes.includes(issue),codes.join())
writeFileSync(broken,readFileSync(broken,'utf8').replace('id="next"','id="other"'))
const noNext=JSON.parse(readFileSync(config));delete noNext.next
writeFileSync(config,JSON.stringify(noNext))
const b=run(['scripts/audit.mjs',broken,'--widths','390','--flow',config,'--out',join(dir,'partial')],1)
assert(JSON.parse(readFileSync(b.report)).issues.some(x=>x.code==='no-dialog'&&x.where.includes('right')))
const good=['scripts/audit.mjs','../../demo/index.html','--flow','examples/cinema.json','--out']
const after=run([...good,join(dir,'good'),'--before',join(dir,'bad')])
assert(JSON.parse(readFileSync(after.report)).changes.some(x=>x.pixels>0))
console.log('PASS',dir)
