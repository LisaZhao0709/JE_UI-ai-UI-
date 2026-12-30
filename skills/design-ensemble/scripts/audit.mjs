import fs from 'node:fs'
import path from 'node:path'
import {pathToFileURL} from 'node:url'
import {parseArgs} from 'node:util'
import {compare} from './compare.mjs'

const {positionals:[target],values:opt}=parseArgs({allowPositionals:true,options:{
 out:{type:'string'},flow:{type:'string'},before:{type:'string'},widths:{type:'string',default:'390,800,1280'}
}})
if(!target||!opt.out)throw Error('node audit.mjs PAGE --out NEW_DIR [--flow flow.json] [--before OLD_DIR]')
const widths=opt.widths.split(',').map(Number)
if(widths.length>6||widths.some(n=>!Number.isInteger(n)||n<320||n>2560))throw Error('widths: 320..2560, max 6')
const url=fs.existsSync(target)?pathToFileURL(path.resolve(target)):new URL(target)
const local=u=>['http:','https:'].includes(u.protocol)&&['localhost','127.0.0.1','[::1]'].includes(u.hostname)&&!u.username&&!u.password
if(url.protocol==='file:'?url.host||!fs.statSync(url).isFile():!local(url))throw Error('Only trusted local files or loopback HTTP(S)')
const flow=opt.flow?JSON.parse(fs.readFileSync(opt.flow,'utf8').replace(/^\uFEFF/,'')):null
if(flow&&(!flow.rows||!Array.isArray(flow.expected)||!flow.expected.length||flow.expected.some(s=>typeof s!=='string'||!s.trim())))throw Error('flow needs rows and expected[]')
const out=opt.out
if(fs.existsSync(out))throw Error('Choose a new output directory')
const {chromium}=await import('playwright-core').catch(()=>{throw Error('Run npm ci --ignore-scripts in the skill directory')})
let browser
for(const channel of [undefined,'chrome','msedge']){
 try{browser=await chromium.launch({channel,headless:true});break}catch{}
}
if(!browser)throw Error('Install Chrome, Edge or Playwright Chromium')
const report={widths,interactive:!!flow,checks:0,issues:[],screens:[],changes:[],blocked:0}
const modal='dialog[open]:visible, [role="dialog"]:visible, [role="alertdialog"]:visible'
try{
 fs.mkdirSync(out,{recursive:true})
 for(const width of widths){
  const context=await browser.newContext({viewport:{width,height:850},locale:'zh-CN',timezoneId:'UTC',reducedMotion:'reduce',serviceWorkers:'block',acceptDownloads:false})
  const check=(ok,code,where='')=>{
   report.checks++
   if(!ok&&!report.issues.some(x=>x.width===width&&x.code===code&&x.where===where))report.issues.push({width,code,where})
  }
  await context.route('**/*',route=>{
   const req=route.request(),u=new URL(req.url())
   if((url.protocol==='file:'?u.protocol==='file:'&&!u.host:u.origin===url.origin)&&['GET','HEAD'].includes(req.method()))return route.continue()
   report.blocked++;return route.abort()
  })
  await context.routeWebSocket('**/*',ws=>ws.close())
  const p=await context.newPage()
  p.setDefaultTimeout(1400)
  p.on('pageerror',e=>check(false,'page-error',e.name))
  p.on('dialog',async d=>{check(false,'native-dialog',d.type());await d.dismiss()})
  const dialogs=p.locator(modal)
  const snap=async name=>{
   const file=width+'-'+name+'.png'
   const buf=await p.screenshot({path:path.join(out,file),fullPage:true,animations:'disabled',timeout:10000})
   report.screens.push(file)
   if(opt.before)report.changes.push(await compare(context,opt.before,out,file,buf))
  }
  try{
   const response=await p.goto(url.href,{waitUntil:'load',timeout:15000})
   if(response&&!response.ok())throw Error('HTTP '+response.status())
   if(flow?.ready)await p.locator(flow.ready).first().waitFor({timeout:6000})
   await p.evaluate(()=>document.fonts.ready)
   await snap('page')
   const facts=await p.evaluate(()=>{
    const list=[]
    const visible=e=>e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden'
    const id=e=>e.id?'#'+e.id:e.tagName.toLowerCase()+'.'+[...e.classList].join('.')
    for(const e of document.querySelectorAll('button,a[href],input,select,textarea,[role=button],img')){
     if(!visible(e))continue
     if(e.tagName==='IMG'){
      if(!e.hasAttribute('alt')&&!e.closest('[aria-hidden=true]'))list.push(['missing-alt',id(e)])
      continue
     }
     if(![e.innerText,e.getAttribute('aria-label'),e.title,e.querySelector('img')?.alt,e.getAttribute('aria-labelledby')?.split(/\s+/).map(x=>document.getElementById(x)?.textContent).join(' '),e.labels?.[0]?.innerText,e.matches('input[type=submit],input[type=button]')?e.value:''].some(x=>x?.trim()))list.push(['check-name',id(e)])
     if(e.getAttribute('role')==='button'&&e.tabIndex<0&&!e.disabled)list.push(['keyboard',id(e)])
    }
    return {list,overflow:document.documentElement.scrollWidth-innerWidth}
   })
   check(facts.overflow<=1,'overflow',facts.overflow+'px')
   for(const [code,where] of facts.list)check(false,code,where)
   check(await dialogs.count()<=1,'stacked','initial')
   if(flow){
    for(const [sel,value] of Object.entries(flow.text||{})){
     const el=p.locator(sel)
     check(await el.count()===1&&await el.isVisible()&&(await el.innerText()).trim()===String(value),'text',sel)
    }
    const rows=p.locator(flow.rows),count=await rows.count()
    check(count===flow.expected.length,'row-count',String(count))
    const inspect=async (expected,mark)=>{
     try{await dialogs.first().waitFor({state:'visible',timeout:750})}catch{}
     const n=await dialogs.count()
     check(n===1,n>1?'stacked':'no-dialog',mark)
     if(n!==1)return false
     const dialog=dialogs.first()
     check((await dialog.innerText()).includes(expected),'wrong-record',mark)
     check(await dialog.evaluate(e=>e.contains(document.activeElement)),'modal-focus',mark)
     check(await dialog.evaluate(e=>{const r=e.getBoundingClientRect();return r.left>=-1&&r.right<=innerWidth+1&&e.scrollWidth<=e.clientWidth+1}),'dialog-overflow',mark)
     return true
    }
    const close=async(row,mark)=>{
     await p.keyboard.press('Escape')
     try{await dialogs.first().waitFor({state:'hidden',timeout:750})}catch{}
     const closed=await dialogs.count()===0
     check(closed,'escape',mark)
     check(await row.evaluate(e=>e.contains(document.activeElement)),'restore',mark)
     return closed
    }
    for(let i=0;i<Math.min(count,flow.expected.length);i++){
     const row=rows.nth(i),mark='row '+(i+1),expected=flow.expected[i]
     if(flow.badge){
      const badges=row.locator(flow.badge).filter({visible:true})
      check(await badges.count()===(flow.exceptions?.includes(i)?1:0),'badge',mark)
      check(await badges.evaluateAll(els=>els.every(el=>{
       const r=document.createRange();r.selectNodeContents(el)
       return new Set([...r.getClientRects()].map(b=>Math.round(b.top))).size<=1
      })),'badge-wrap',mark)
     }
     await row.scrollIntoViewIfNeeded()
     const box=await row.boundingBox()
     if(!box){check(false,'hidden-row',mark);continue}
     for(const [x,y,label] of [[3,box.height/2,'left'],[box.width/2,box.height/2,'center'],[box.width-3,box.height/2,'right'],[box.width*.35,3,'padding']]){
      const loc=mark+' '+label
      await row.click({position:{x,y}})
      const opened=await inspect(expected,loc)
      if(opened&&i===0&&label==='left'){
       await snap('detail')
       if(flow.next){
        await dialogs.first().locator(flow.next).click()
        await inspect(flow.expected[1]||expected,'next')
       }
      }
      if(await dialogs.count()&&!await close(row,loc))throw Error('dialog remained open')
     }
     for(const key of ['Enter','Space']){
      await row.focus()
      const ready=await row.evaluate(e=>e===document.activeElement&&e.tabIndex>=0)
      check(ready,'focusable',mark)
      if(!ready)break
      await p.keyboard.press(key)
      const ok=await inspect(expected,mark+' '+key)
      if(ok){
       await p.keyboard.press('Tab')
       check(await dialogs.first().evaluate(e=>e.contains(document.activeElement)),'tab-escape',mark)
      }
      if(await dialogs.count()&&!await close(row,mark))throw Error('dialog remained open')
     }
    }
   }
  }catch(e){check(false,'incomplete',e.message.split('\n')[0].replaceAll(url.href,'PAGE').slice(0,130))}
  finally{await context.close()}
 }
 if(report.blocked)report.issues.push({code:'blocked-requests',count:report.blocked})
 fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2))
 console.log(JSON.stringify({checks:report.checks,interactive:!!flow,issues:report.issues.length,first:report.issues.slice(0,3),screens:report.screens.length,report:path.join(out,'report.json')}))
 if(report.issues.length)process.exitCode=1
}finally{await browser.close()}

