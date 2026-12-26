const esbuild=require('esbuild'), {chromium}=require('playwright-core'),fs=require('fs')
async function run(){
const code=esbuild.buildSync({stdin:{contents:`
 import {createSounds} from './src/sounds.js'
 const NativeContext=window.AudioContext
 const names=['select','deploy','morph','slash','hit','boom','quake','jump','fire','hurt','win','fail','dash','guard','charge','jet','car','tank']
 window.verify=async()=>{
  const theme=document.querySelector('audio')
  const sounds=createSounds()
  sounds.unlock()
  names.forEach(sounds.play)
  for (const name of ['jet','car','tank','off']) {
   for(let i=0;i<60;i++) sounds.engine(name,i/60)
  }
  sounds.toggleMusic();sounds.toggleEffects();sounds.toggleEffects()
  sounds.pause(true);sounds.pause(false)
  console.log('muted',theme.paused,'music',sounds.music,'effects',sounds.effects,'volume',theme.volume)
  sounds.toggleMusic()
  await new Promise(res=>setTimeout(res,400))
  console.log('music',sounds.music,'theme',theme.currentTime,theme.paused)
  sounds.pause(true)
  for(const name of names){
   let buf
   window.AudioContext=class { constructor(){buf=new OfflineAudioContext(1,48000,24000);return buf} }
   const sc=createSounds();sc.toggleMusic();sc.unlock()
   if(['jet','car','tank'].includes(name))sc.engine(name,1)
   else sc.play(name)
   const out=await buf.startRendering()
   let peak=0,sum=0
   for(const v of out.getChannelData(0)){peak=Math.max(peak,Math.abs(v));sum+=v*v}
   console.log(name,peak.toFixed(3),Math.sqrt(sum/48000).toFixed(4))
   if (!(peak>0 && peak<=1)) throw Error('Invalid peak '+name)
  }
  window.AudioContext=NativeContext
 }
`,resolveDir:process.cwd(),loader:'js'},write:false,bundle:true,minify:true}).outputFiles[0].text
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--autoplay-policy=no-user-gesture-required','--mute-audio']})
try{
 const page=await browser.newPage()
 page.on('console',x=>console.log(x.text()));page.on('pageerror',x=>console.log(x))
 await page.setContent('<audio id="theme" loop preload="none" src="data:audio/mpeg;base64,'+fs.readFileSync('src/theme.mp3').toString('base64')+'"></audio>')
 await page.addScriptTag({content:code})
 await page.evaluate(()=>window.verify())
}finally{await browser.close()}}
run()
