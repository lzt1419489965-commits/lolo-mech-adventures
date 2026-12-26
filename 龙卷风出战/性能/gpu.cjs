const {chromium}=require('playwright-core')
;(async()=>{for(const args of [[],['--enable-gpu','--use-angle=d3d11'],['--enable-gpu','--use-angle=gl']]){
 const b=await chromium.launch({channel:'chrome',headless:true,args})
 try{
 const page=await b.newPage({viewport:{width:1920,height:1080}})
 const r=await page.evaluate(async()=>{
 const gl=document.createElement('canvas').getContext('webgl2',{powerPreference:'high-performance'})
 if(!gl)return 'webgl2 unavailable'
 const info=gl.getExtension('WEBGL_debug_renderer_info')
 let t=[];for(let i=0;i<=30;i++)t.push(await new Promise(requestAnimationFrame))
 return [gl.getParameter(info.UNMASKED_RENDERER_WEBGL),gl.getParameter(info.UNMASKED_VENDOR_WEBGL),30000/(t[30]-t[0]),(gl.getExtension('EXT_disjoint_timer_query_webgl2')!==null)]
 })
 console.log(args,r)
 }finally{await b.close()}
}})()
