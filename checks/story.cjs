// Run after "node build.cjs --check". This uses an isolated browser profile,
// real input events and the normal 60 Hz update loop, never writing game state.
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const {pathToFileURL} = require('node:url');
const {chromium} = require('playwright-core');

async function exercise() {
  const executablePath = process.env.CHROME_PATH ||
    ['C:/Program Files/Google/Chrome/Application/chrome.exe',
     'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(f=>fs.existsSync(f));
  const browser = await chromium.launch({executablePath, headless:true,
    args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--mute-audio']});
  const target = pathToFileURL(path.join(__dirname,process.env.STORY_BUILD || 'test.html')).href;
  try {
    const page = await browser.newPage({offline:true, viewport:{width:1280,height:720}});
    page.setDefaultTimeout(60000);
    const errors = [];
    page.on('pageerror', error=>{errors.push(error.message); console.error(error.message)});
    page.on('console', entry=>{
      if(entry.type()==='error'){errors.push(entry.text()); console.error(entry.text().slice(0,400))}
    });
    page.on('request', request=>{
      if(/^https?:/i.test(request.url())) errors.push('联网 '+request.url());
    });
    const shot = async label=>{
      if (!process.env.STORY_SHOTS) return;
      await page.screenshot({path:path.join(process.env.STORY_SHOTS,'stage-'+label+'.jpg'),quality:90});
    };
    const click = id => page.locator('#'+id).click();
    const text = id => page.locator('#'+id).textContent();
    const key = code => page.keyboard.press(code);
    const state = ()=>page.evaluate(()=>gameTest.state());
    const tick = dt => page.evaluate(t=>gameTest.draw(t),dt);
    const boot = async()=>{
      await page.goto(target);
      await page.waitForSelector('#hangar:visible');
      assert.equal(await page.title(),'洛洛历险记机战王');
      assert.equal(await state(),'select');
      await page.evaluate(()=>{
        const {renderer,draw,game:g,state} = gameTest;
        window.playInputs = (function(){
          const held = new Set();
          function emit(code,pressed) {
            if (held.has(code) === pressed) return;
            if(pressed) held.add(code); else held.delete(code);
            window.dispatchEvent(new KeyboardEvent(pressed?'keydown':'keyup',{code,bubbles:true,cancelable:true}));
          }
          function tap(code){emit(code,true);emit(code,false)}
          // Avoid drawing hundreds of identical software-rendered frames when
          // fast-forwarding. Each chapter's first and last frames are rendered.
          return function({chapter,wait,limit=150}){
            const render = renderer.render;
            let prev,changes=0;
            const started = g.elapsed;
            try {
              renderer.render = ()=>{};
              for (let n=0;n<limit*10 && state()==='battle';n++) {
                const m = g.mission;
                if(m!==prev) {
                  for(const code of [...held]) emit(code,false);
                  if(prev)changes++;
                  prev=m;
                }
                if(!wait && !m?.changing) {
                  if(m?.waypoint){
                    if(!g.alt)tap('Tab');
                    if(n%10===0 && g.alt)tap('KeyC');
                    emit('KeyW', !m.flight);
                  } else {
                    if(!g.lock)tap('KeyC');
                    emit('KeyW',!m?.training && !g.nearest(5.3));
                    emit('KeyJ',!m?.training);
                    if((m?.training||g.nearest(11)) && !g.special && g.skillCD<=0 && chapter>2)tap('KeyQ');
                    if(g.special && !document.getElementById('assist').hidden)tap('KeyR');
                  }
                }
                draw(.1);
              }
            } finally {
              renderer.render=render;
              for(const k of [...held])emit(k,false);
              draw(0);
            }
            return {state:state(), elapsed:Math.round(g.elapsed-started), hp:Math.ceil(g.hp),
              round:g.round,kills:g.kills,changes,linked:g.mission?.linked,durability:g.mission?.durability,
              progress:g.mission?.progress,status:document.getElementById('status').textContent,
              position:g.pos.toArray().map(Math.round),distance:g.nearest()?.pos.distanceTo(g.pos)};
          }
        })();
      });
    };
    const advance = params => page.evaluate(p=>playInputs(p),params);
    const selection = async n=>{
      assert.equal(await state(),'story');
      assert.equal(await text('storyCount'),String(n));
      assert.equal(await page.locator('.story-chapter[aria-pressed="true"]').getAttribute('data-index'), String(Math.min(n,15)));
    };
    await boot();
    const original = await text('name');
    await key('g');
    await selection(0);
    assert.equal(await page.locator('.story-chapter').count(),16);
    await key('ArrowRight');
    assert.ok(await page.isDisabled('#storyStart'));
    await key('ArrowLeft');
    await click('storyStart');
    await page.waitForFunction(()=>storyClip.currentTime>.05 && storyClip.videoWidth>0);
    assert.equal(await text('storySource'),'第 1 集 · 原声');
    assert.ok(await page.evaluate(()=>!storyClip.muted&&theme.paused));
    await click('storyVoice');
    assert.ok(await page.evaluate(()=>storyClip.muted));
    await click('storyVoice');
    await click('storyNext');await click('storyPrevious');
    await click('storySkip');
    await tick(.3);
    await key('q');
    assert.ok(await page.evaluate(()=>!gameTest.game.special && storyClip.paused));
    await key('Escape');assert.equal(await state(),'modal');
    await key('Escape');assert.equal(await state(),'battle');
    const lost=await advance({chapter:1,wait:true,limit:200});
    console.log('待机失败与重试',lost.status,lost.elapsed);
    assert.equal(lost.state,'modal');
    assert.ok(lost.hp<=0);
    await click('resume');assert.equal(await state(),'battle');
    await key('m');await selection(0);
    for(let chapter=1;chapter<=15;chapter++){
      const title=await text('storyTitle');
      await click('storyStart');await click('storySkip');
      assert.equal(await state(),'battle');
      await tick(.34);
      if([1,2,3,4,6,7,10,14,15].includes(chapter))await shot(chapter);
      if(chapter===10){
        await key('r');await tick(1.6);
        await key('q');await tick(2.3);
        assert.ok(await page.evaluate(()=>gameTest.game.kills===0&&!gameTest.game.mission.linked));
      }
      const report=await advance({chapter});
      console.log(chapter,title,report.status,report.progress,'用时',report.elapsed,'剩余',report.hp,'击破',report.kills);
      if(report.status!=='本章完成'||report.state!=='modal'){
        await shot(chapter+'-issue');
        throw new Error(JSON.stringify(report));
      }
      if(chapter===2)assert.equal(report.changes,1);
      if(chapter===10)assert.equal(report.linked,true);
      if(chapter===4||chapter===15)assert.ok(report.durability>0);
      if(chapter===1)await shot('won');
      await click('resume');
      assert.equal(await state(),'story');
      await click('storySkip');
      await selection(chapter);
      if(chapter===1){
        await key('ArrowLeft');await click('storyReview');
        assert.equal(await text('storySpeaker'),'洛洛');
        await click('storySkip');
        assert.match(await text('storyText'),/等级/);
        await click('storySkip');await key('ArrowRight');
        await selection(1);
      }
      if(chapter===3) {
        await click('storyBack');
        assert.equal(await text('name'),original);
        await page.goto('about:blank');
        await boot();
        await click('campaign');
        await selection(chapter);
      }
    }
    await click('storyStart');await click('storySkip');
    assert.equal(await state(),'promise');
    await key('1');assert.equal(await text('promiseSpeaker'),'洛洛');
    await shot('talk');
    await key('2');await key('1');await key('2');
    assert.equal(await text('promiseProgress'),'令牌 0 / 7');
    await shot('tokens');
    for(const digit of '1357246')await key(digit);
    assert.equal(await text('promiseProgress'),'令牌 7 / 7');
    await shot('complete');
    await key('Enter');
    assert.equal(await state(),'story');
    await click('storySkip');
    await selection(16);
    assert.equal(await text('storyAchievement'),'全章通关');
    await shot('ending');
    await click('storyBack');
    assert.equal(await text('storyProgress'),'全章通关');
    await page.goto('about:blank');
    await boot();await key('g');await selection(16);
    await key('Escape');
    await click('start');await tick(.35);
    assert.equal(await state(),'battle');
    assert.ok(await page.evaluate(()=>!gameTest.game.mission && document.getElementById('assist').hidden));
    await key('m');assert.equal(await state(),'select');
    assert.deepEqual(errors,[]);
    console.log('16 章全部通关，存档、返回机库及自由战斗已验证');
  } finally {await browser.close()}
}
exercise().catch(error=>{console.error(error);process.exitCode=1});
