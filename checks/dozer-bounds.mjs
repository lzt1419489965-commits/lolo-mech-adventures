import {createDozer} from '../src/dozer.js';
import * as T from 'three';
const d=createDozer();
const names=['body','pelvis','head','cab'];
for(let f of ['skill','attack','run','morph','block','aim']){
 let summary=[];
 for(let j=0;j<=10;j++){
   let i=j/10;d.pose({[f]:f==='run'?1:i,phase:i*Math.PI,combo:0});
   d.root.updateMatrixWorld();
   let box=new T.Box3().setFromObject(d.root,true);
   let low=new T.Box3().setFromObject(d.root.children[1],true);
   let arms=new T.Box3().makeEmpty();
   for (let o of d.root.children[0].children)if(o.children[0]?.children[0]?.children[0]?.children[0]?.isMesh){arms.expandByObject(o,true)}
   summary.push([box.min.y.toFixed(2),low.min.y.toFixed(2),arms.min.y.toFixed(2),box.min.z.toFixed(2)].join('/'))
 }
 console.log(f,summary.join(' '));
}

