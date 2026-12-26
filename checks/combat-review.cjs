// Run after node build.cjs --check --combat. Browser and storage are isolated.
const {chromium}=require('playwright-core');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
const fs=require('node:fs');
const assert=require('node:assert/strict');
const dir=path.join(__dirname,'combat');
fs.mkdirSync(dir,{recursive:true});
const entry=path.join(__dirname,'combat-test.html');
const shots=process.argv.slice(2);
const width=Number(process.env.MECH_WIDTH||1280);
const height=Number(process.env.MECH_HEIGHT||720);
const exe=process.env.MECH_BROWSER||'C:/Program Files/Google/Chrome/Application/chrome.exe';
(async()=>{
  const browser=await chromium.launch({executablePath:exe,headless:true,timeout:120000,
    args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--mute-audio','--disable-background-networking']});
  try{
    const page=await browser.newPage({viewport:{width,height},offline:true});
    page.setDefaultTimeout(90000);
    const errors=[];
    page.on('pageerror',e=>{errors.push(e.stack);console.error(e.stack)});
    page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.error(m.text())}});
    page.on('request',r=>{if(r.url().startsWith('http'))errors.push(r.url())});
    await page.goto(pathToFileURL(entry).href,{waitUntil:'load',timeout:180000});
    const boot=await page.evaluate(()=>[!!window.gameTest,document.querySelector('#loadText').textContent,document.title]);
    console.log('boot',boot);assert.ok(boot[0],errors.join('\n'));
    async function run(dt,keys=[],tap=[],clicks=[]){
      const snap=await page.evaluate(({dt,keys,tap,clicks})=>{
        const {game:g,draw,state,renderer}=gameTest;
        const key=(event,code)=>window.dispatchEvent(new KeyboardEvent(event,{code,bubbles:true,cancelable:true}));
        for(const sel of clicks)document.querySelector(sel).click();
        for(const k of keys)key('keydown',k);
        for(const k of tap){key('keydown',k);key('keyup',k)}
        draw(dt);
        const error=renderer.getContext().getError();
        if(error)throw new Error('WebGL '+error);
        for(const k of keys)key('keyup',k);
        return [state(),g.id,g.elapsed?.toFixed(2),g.pose?.skill.toFixed(2),g.kills,g.growth?.rank.level,
          g.growth?.rank.xp,g.hp?.toFixed(1),renderer.info.render.calls];
      },{dt,keys,tap,clicks});
      if(errors.length)throw new Error(errors.join('\n'));
      return snap;
    }
    async function take(name,...args){
      const snap=await run(...args);
      await page.screenshot({path:path.join(dir,name+'.jpg'),quality:94,timeout:120000});
      console.log(name,snap.join(' / '));
    }
    const pick=id=>'[data-id="'+id+'"]';
    for(const mode of (shots.length?shots:['hangar','0','2','3','1','4','5','6','7','8','melee','end'])){
      const state=await page.evaluate(()=>gameTest.state());
      if(state!=='select')await run(.01,[],['KeyM']);
      if(mode==='hangar'){
        await run(.05,[],[],[pick(0)]);
        await page.evaluate(()=>document.getAnimations().filter(a=>Number.isFinite(a.effect?.getComputedTiming().endTime)).forEach(a=>a.finish()));
        await take('hangar',.01);
        console.log('instruments',await page.locator('#stats').innerText());
      }else if(mode==='lens'){
        await run(.1,[],[],[pick(0),'#start']);
        await run(1.27,[],['KeyC']);
        await take('boost',.18,['KeyD','ShiftLeft','KeyE']);
        await take('strafe',.45,['KeyW','Space','ShiftLeft','KeyE']);
        await take('fall',.44,[],['KeyQ']);
        await run(1.01);
        await take('hud-swap',.04,[],['KeyV']);
        await take('menu',.04,[],['KeyV','Escape']);
        await run(.01,[],[],['#cameraMode','#quality','#resume']);
        await take('steady',.21,['KeyD','ShiftLeft']);
        await run(.01,[],['Escape'],[]);
        await run(.01,[],[],['#cameraMode','#quality','#resume']);
      }else if(mode==='narrow'){
        await take('slim',.13,[],[],[pick(1),'#start']);
        await take('slim-flight',1.55,['KeyW','Space','ShiftLeft'],['Tab']);
        await take('slim-pause',.01,[],['Escape']);
      }else if(mode==='flight'){
        await take('jet-start',.02,[],[],[pick(1),'#start']);
        await take('jet',1.37,['Space'],['Tab']);
        await take('jet-fire',.30,['KeyW','Space','ShiftLeft','KeyE'],['KeyC']);
        await take('jet-turn',.49,['KeyD','Space','ShiftLeft','KeyE']);
      }else if(mode==='dash'){
        await take('station',.05,[],[],[pick(0),'#start']);
        await take('warning',.85,[],['KeyC']);
        await take('volley',.54);
        await take('dodge',.17,['KeyD','ShiftLeft','KeyE']);
        await take('pursuit',.54,['KeyW','ShiftLeft','KeyE','Space']);
        await take('aerial',.51,['KeyW','Space','KeyE']);
        await take('dive',.48,[],['KeyQ']);
      }else if(mode==='melee'){
        await take('lineup',.01,[],[],[pick(0),'#start']);
        await run(1.49,['KeyW']);
        await take('contact',.23,['KeyJ']);
        await take('combo',.80,['KeyJ']);
        await take('parry',1.32,['KeyF']);
        await take('pause',.01,[],['Escape']);
      }else if(mode==='end'){
        await run(.01,[],[],[pick(2),'#start']);
        const info=await page.evaluate(()=>{
          const {game:g,draw}=gameTest,keys=new Set(['KeyJ']);
          for(let i=0;i<9000&&!g.done;i++){
            if(g.skillCD===0&&g.nearest(12))g.press('KeyQ');
            g.update(1/60,keys);
            g.fx.update(g.frameStep);
          }
          draw(.01);
          return [g.done,g.kills,g.growth.earned,g.hp,g.elapsed,document.querySelector('#growthReport').innerText];
        });
        console.log('won',info);
        await take('result',.01);
      }else{
        const id=Number(mode);
        await run(.01,[],[],[pick(id),'#start']);
        await run(.98,['KeyW']);
        await take('wind'+mode,.32,[],['KeyQ']);
        const duration=await page.evaluate(()=>gameTest.game.special.duration);
        await take('strike'+mode,duration*.50-.32+.13);
        await take('wave'+mode,.235);
        if(id===0||id===2||id===3||id===1)await take('absorb'+mode,.413);
      }
    }
    assert.deepEqual(errors,[]);
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
