import fs from 'node:fs'
import {checkRates,rates} from './rates-model.mjs'

const [file,...exclude]=process.argv.slice(2)
if(!file||fs.statSync(file).size>65536)throw Error('node rates.mjs counts.json [group to exclude ...] (max 64 KiB)')
const data=checkRates(JSON.parse(fs.readFileSync(file,'utf8').replace(/^\uFEFF/,'')))
for(const name of exclude)if(!data.rows.some(r=>r[0]===name))throw Error('Unknown group')
const included=data.rows.filter(r=>!exclude.includes(r[0]))
if(!included.length)throw Error('No groups remaining')
const model=rates(data)
const result=model.select(data.rows.map(r=>!exclude.includes(r[0])),true)
console.log(JSON.stringify({periods:data.periods,counts:result.periods.map(x=>[x.hits,x.total,x.percent]),delta:result.count,points:result.short,excluded:exclude,sensitivity:exclude.length?null:model.tip||null}))
