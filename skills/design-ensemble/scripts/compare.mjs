import fs from 'node:fs'
import path from 'node:path'

// Compare matching screenshots offline. Changed pixels are magenta.
export async function compare(context,before,out,file,current){
 const old=path.join(before,file)
 if(!fs.existsSync(old))return {file,status:'missing-baseline'}
 const tab=await context.newPage()
 try{
  const {png,...stats}=await tab.evaluate(async sources=>{
   const images=await Promise.all(sources.map(async data=>{
    const img=new Image();img.src='data:image/png;base64,'+data
    await img.decode();return img
   }))
   const w=Math.max(...images.map(i=>i.width)),h=Math.max(...images.map(i=>i.height))
   if(w*h>20000000)throw Error('Use shorter pages for pixel comparison')
   const c=document.createElement('canvas');c.width=w;c.height=h
   const ctx=c.getContext('2d',{willReadFrequently:true})
   const [a,b]=images.map(img=>{ctx.clearRect(0,0,w,h);ctx.drawImage(img,0,0);return ctx.getImageData(0,0,w,h)})
   let pixels=0
   for(let i=0;i<b.data.length;i+=4){
    if([0,1,2,3].some(k=>Math.abs(a.data[i+k]-b.data[i+k])>16)){
     pixels++;b.data.set([210,0,95,255],i)
    }else b.data[i+3]=65
   }
   ctx.putImageData(b,0,0)
   return {pixels,percent:+(pixels*100/(w*h)).toFixed(3),sizeChanged:images[0].height!==images[1].height||images[0].width!==images[1].width,png:c.toDataURL().split(',')[1]}
  },[fs.readFileSync(old).toString('base64'),current.toString('base64')])
  fs.writeFileSync(path.join(out,'diff-'+file),Buffer.from(png,'base64'))
  return {file,...stats}
 }finally{await tab.close()}
}
