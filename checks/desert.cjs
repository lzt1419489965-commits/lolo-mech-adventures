const esbuild=require('esbuild'), {chromium}=require('playwright-core'), path=require('path');
async function run(){
  const js=esbuild.buildSync({
    stdin:{contents:`
      import * as T from 'three';
      import {createDesert} from './src/desert.js';
      import {createJet} from './src/jet.js';
      import {createDozer} from './src/dozer.js';
      import {beast} from './src/armor.js';
      import {createFX} from './src/fx.js';
      const scene=new T.Scene(), renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
      renderer.setSize(1280,720);
      document.body.style.margin='0';
      document.body.appendChild(renderer.domElement);
      renderer.shadowMap.enabled=true;
      renderer.shadowMap.type=T.PCFSoftShadowMap;
      const camera=new T.PerspectiveCamera(52,1280/720,.1,1400);
      const start=performance.now();
      const desert=createDesert(scene,renderer);
      const fx=createFX(scene);
      console.log('time',performance.now()-start);
      const p={time:1,phase:0,run:0,morph:0,boost:0,air:0,attack:0,combo:0,skill:0,hurt:0,bank:0,aim:0,block:0};
      const jet=createJet(),dozer=createDozer(),enemies=[];
      scene.add(jet.root);scene.add(dozer.root);
      for(let i=-2;i<=2;i++){
        const u=beast();
        u.pose(p);
        u.root.rotation.y=Math.PI;
        u.root.position.set(i*4,0,-32-Math.abs(i)*1.3);
        scene.add(u.root);
        enemies.push(u.root);
      }
      window.renderScene=(x,y,z,a,b,c,mode='desert',t=0)=>{
        jet.root.visible=x<=0;
        dozer.root.visible=x>0;
        for(const u of enemies)u.visible=z>0;
        jet.root.rotation.y=dozer.root.rotation.y=b===3?Math.PI-.52:0;
        jet.pose({...p,morph:c===-15?1:0,boost:1});
        dozer.pose({...p,morph:c===-15?1:0,boost:1,skill:mode==='quake'?Math.min(.55+t*.43,1):0});
        fx.clear();
        if(mode==='quake')fx.quake(dozer.root.position,0xffb340,14);
        if(mode==='slash')fx.slash(new T.Vector3(0,2.2,0),0,0x48bdff,5,1);
        if(mode==='blast'){
          fx.blast(new T.Vector3(-3.8,1.72,-2),0xff943b,1);
          fx.dust(new T.Vector3(3.8,.1,-2),1);
          fx.sparks(new T.Vector3(3.8,2,-2),0x55caff,18);
        }
        fx.update(t);
        camera.position.set(x,y,z);
        camera.lookAt(a,b,c);
        desert.update(0,0,0,c===-15?1:0,enemies.filter(u=>u.visible).map(u=>u.position));
        renderer.render(scene,camera);
        console.log(JSON.stringify(renderer.info.render));
        return renderer.domElement.toDataURL('image/jpeg',.96);
      };
    `,resolveDir:process.cwd(),loader:'js'},write:false,bundle:true,minify:true
  }).outputFiles[0].text;
  const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
  try {
    const page=await browser.newPage({viewport:{width:1280,height:720}});
    page.on('console',e=>console.log(e.text()));
    page.on('pageerror',e=>console.log(e));
    await page.setContent('<body></body>');
    await page.addScriptTag({content:js});
    let i=0;
    const frames=process.argv[2]==='fx'?
      [...[.13,.23,.61,1.7].map(t=>[.1,6.4,11,0,1.3,0,'quake',t]),
       [-6,7,9,0,1,0,'slash',.12],[0,6,11,0,2,0,'blast',.18],[0,6,11,0,2,0,'blast',.4]]:
      [[0,6,13,0,3.2,0],[1,6,13,0,3.2,0],[-.1,5,13,2,0,-15],[.01,4,-8,0,2,0],[0,4,-8,0,2,0],[5,64,-148,5,49,-180],[154,6,0,176,2,-4],[-126,61,99,0,25,0],[3,7,163,3,4,195]].slice(0,Number(process.argv[2]||9));
    for(const camera of frames){
      const result=await page.evaluate(cam=>window.renderScene(...cam),camera);
      require('fs').writeFileSync(path.resolve('checks/desert'+(camera[6]?'fx':'')+i+'.jpg'),Buffer.from(result.split(',')[1],'base64'));
      i++;
    }
  } finally {await browser.close()}
}
run().catch(err=>{console.log(err);process.exitCode=1});
