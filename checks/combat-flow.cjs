// Launch only in an isolated, offline, headless profile. Run after building
// the test HTML with node build.cjs --check --combat.
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright-core');

async function exercise(){
  const browser=await chromium.launch({
    executablePath:process.env.MECH_BROWSER||'C:/Program Files/Google/Chrome/Application/chrome.exe',
    headless:true,timeout:180000,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--mute-audio','--disable-background-networking']
  });
  try {
    const page=await browser.newPage({viewport:{width:1280,height:720},offline:true});
    const errors=[];
    page.setDefaultTimeout(180000);
    page.on('pageerror',e=>errors.push(e.stack));
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
    page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
    await page.addInitScript(()=>{
      const $=q=>document.querySelector(q);
      const key=(event,code)=>window.dispatchEvent(new KeyboardEvent(event,{code,bubbles:true,cancelable:true}));
      const click=q=>$(q).click();
      const tap=code=>{key('keydown',code);key('keyup',code)};
      const hold=(seconds,...codes)=>{
        for(const c of codes)key('keydown',c);
        gameTest.draw(seconds);
        for(const c of codes)key('keyup',c);
      };
      const select=id=>click('[data-id="'+id+'"]');
      const launch=id=>{select(id);click('#start')};
      const state=()=>gameTest.state();
      const snapshot=()=>{
        const {game:g}=gameTest;
        return {state:state(),lvl:g.growth.rank.level,exp:g.growth.rank.xp,earned:g.growth.earned,at:g.growth.rank.points,
          killed:g.kills,hp:g.hp,cap:g.maxHP,regen:g.growth.rank.regen,power:g.growth.rank.power,
          name:g.spec.name,dynamic:g.dynamic,mode:$('#mode').textContent,levelText:$('#heroLevel').textContent,
          expText:$('#xpValue').textContent,stored:localStorage.getItem('luoluo.growth.v1.'+g.spec.name),
          levelNotice:$('#rankNotice').innerText,report:$('#growthReport').innerText};
      };
      window.run={click,tap,hold,select,launch,state,snapshot};
    });
    const entry=pathToFileURL(path.join(__dirname,'combat-test.html')).href;
    await page.goto(entry,{waitUntil:'load'});
    assert.equal(await page.evaluate(()=>!!window.gameTest),true,errors.join('\n'));
    const result=await page.evaluate(()=>{
      const {launch,tap,hold,click,snapshot}=run;
      launch(2);
      const g=gameTest.game,atStart=snapshot();
      hold(.98,'KeyW');tap('KeyQ');hold(.86);
      const impact=snapshot();hold(.81);
      const after=snapshot();
      tap('Escape');click('#cameraMode');
      const pause=snapshot();
      click('#retry');const retry=snapshot();tap('KeyM');
      launch(0);const untouched=snapshot();tap('KeyM');
      return {atStart,impact,after,pause,retry,untouched};
    });
    const {atStart,impact,after,pause,retry,untouched}=result;
    assert.equal(atStart.lvl,2);assert.equal(atStart.exp,87);
    assert.ok(impact.killed>=2);
    assert.equal(impact.lvl,3);assert.equal(impact.cap-atStart.cap,7);
    assert.ok(impact.power>atStart.power&&impact.regen>atStart.regen);
    assert.ok(impact.levelNotice.includes('等级提升'),JSON.stringify(impact));
    assert.equal(impact.exp,atStart.exp+impact.earned-100);
    assert.equal(impact.earned,impact.killed*8);
    assert.equal(impact.earned,after.earned);
    assert.equal(pause.state,'modal');assert.ok(pause.report.includes('本场经验 +'+after.earned));
    assert.equal(retry.at,impact.at);assert.equal(retry.earned,0);assert.equal(retry.killed,0);
    assert.equal(untouched.exp,57);assert.equal(untouched.lvl,2);
    console.log('upgrade, multi-kill, pause and retry',impact.lvl,impact.exp,impact.killed);
    await page.reload({waitUntil:'load'});
    const storage=await page.evaluate(()=>{
      const {launch,click,tap,hold,snapshot}=run;
      launch(2);const previous=snapshot();
      tap('Escape');click('#cameraMode');click('#resume');tap('KeyM');
      launch(4);const max=snapshot();
      hold(.98,'KeyW');tap('KeyQ');hold(.9);const post=snapshot();
      tap('KeyM');launch(0);
      hold(.96,'KeyW');tap('KeyQ');hold(1.02);const before=snapshot();tap('KeyM');
      click('#campaign');click('#storyStart');click('#storySkip');hold(.16);
      const story=snapshot();tap('KeyQ');
      const special=!!gameTest.game.special;
      tap('KeyM');
      return {previous,max,post,before,story,special};
    });
    assert.equal(storage.previous.at,retry.at);
    assert.equal(storage.previous.dynamic,pause.dynamic);
    assert.equal(storage.max.levelText,'SUPER');
    assert.equal(storage.post.lvl,20);assert.equal(storage.post.earned,0);assert.equal(storage.post.expText,'MAX');
    assert.equal(storage.story.state,'battle');assert.equal(storage.story.at,storage.before.at);
    assert.equal(storage.special,false);
    console.log('reload, MAX and story rank',storage.previous.at,storage.post.levelText,storage.story.at);

    await page.reload({waitUntil:'load'});
    const movement=await page.evaluate(()=>{
      const {game:g}=gameTest;
      const {launch,click,tap,hold,snapshot}=run;
      launch(0);
      const hp=g.hp;
      hold(1.35);const armed=g.incoming.length;
      hold(.6);const hit=g.hp;
      tap('Escape');click('#retry');tap('KeyC');hold(1.35);
      const target=g.target?.k,tracked=g.tracking?.k;
      hold(.65,'KeyD','ShiftLeft');const evaded=g.hp,side=g.pos.x;
      hold(.79,'Space','KeyW','KeyE');
      const lifted=g.pos.y,energy=g.energy,level=g.growth.rank.level;
      const targetAfter=g.tracking?.k,lockAfter=g.target?.k;
      hold(.84,'KeyX');const landed=g.pos.y;
      tap('KeyH');hold(.02);const hidden=document.getElementById('battle').hidden;
      tap('KeyH');hold(.02);const visible=!document.getElementById('battle').hidden;
      tap('KeyM');launch(1);tap('Tab');hold(1.45,'Space','KeyW');const jet=g.flight;
      hold(.45,'Space','ShiftLeft','KeyE');
      const altitude=g.pos.y,flight=snapshot();
      tap('KeyM');return {hp,armed,hit,target,tracked,evaded,side,lifted,energy,level,targetAfter,
        lockAfter,landed,hidden,visible,jet,altitude,mode:flight.mode};
    });
    assert.ok(movement.armed>0);assert.ok(movement.hit<movement.hp);
    assert.equal(movement.target,movement.tracked);assert.equal(movement.targetAfter,movement.lockAfter);
    assert.equal(movement.evaded,movement.hp);assert.ok(movement.side>6);
    assert.ok(movement.lifted>5&&movement.energy<95);
    assert.ok(movement.landed<.05);assert.ok(movement.hidden&&movement.visible);
    assert.ok(movement.jet&&movement.altitude>4);assert.match(movement.mode,/战斗机/);
    console.log('tracking, volley, dodge, lift, descent, HUD and jet',movement);

    const completed=await page.evaluate(()=>{
      const {game:g}=gameTest;
      const {launch,tap,snapshot}=run;
      launch(2);
      const start=snapshot();
      const keys=new Set(['KeyJ']);
      for(let n=0;n<7500&&!g.done;n++){
        if(!g.skillCD&&g.nearest(12))tap('KeyQ');
        g.update(1/60,keys);g.fx.update(g.frameStep);
      }
      const end=snapshot(),credit=g.growth.victoryXP,fromEnemies=g.growth.defeatedXP;
      const first=g.growth.earned;
      g.resolve(true);
      return {start,end,credit,fromEnemies,first,second:g.growth.earned};
    });
    assert.equal(completed.end.state,'modal');assert.equal(completed.end.killed,27);
    assert.equal(completed.credit,50);assert.equal(completed.first,completed.second);
    assert.equal(completed.end.at-completed.start.at,completed.credit+completed.fromEnemies);
    assert.ok(completed.end.report.includes('胜利 +50'));
    console.log('three waves, victory counted once',completed.end.report);
    assert.deepEqual(errors,[]);
  }finally{await browser.close()}
}
exercise().catch(e=>{console.error(e);process.exitCode=1});
