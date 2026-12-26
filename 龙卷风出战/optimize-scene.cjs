// Only the playable build uses these transforms. The landscape viewer keeps
// its own moving reflection plane, underground camera and independent controls.
module.exports = source => {
 function edit(a,b){
   const next=source.replace(a,()=>b)
   if(next===source)throw Error('Scene shader changed: '+a)
   source=next
 }
 edit('if(pass>.5&&w.y<plane+.095)discard;','')
 edit(/if\(pass<\.5&&abs\(w\.y-plane\)[\s\S]+?if\(inside>\.3\)/,'if(inside>.3)')
 edit('lava(-21,1350);lava(-209.8,84);',`lava(-21,1350);
 sky.material.side=T.BackSide
 sky.material.depthWrite=false
 sky.renderOrder=1000
 const molten=s.children[s.children.length-1]
 molten.renderOrder=900
 molten.material.side=T.FrontSide`)
 // Native filtered depth compares, four bilinear taps in place of a 3x3 loop.
 edit('shadow.depthTexture=new T.DepthTexture(2048,2048);',`shadow.depthTexture=new T.DepthTexture(2048,2048);
 shadow.depthTexture.compareFunction=T.LessEqualCompare
 shadow.depthTexture.magFilter=shadow.depthTexture.minFilter=T.LinearFilter;`)
 edit('uniform sampler2D depthSun;', 'uniform highp sampler2DShadow depthSun;')
 edit(/float v=0\.;\s*for\(int i=-1;[\s\S]*?\.74\*v\/9\.;}/,`q.z-=.00032;
 if(dot(w-cameraPosition,w-cameraPosition)>3600.)return .26+.74*texture(depthSun,q);
 const vec2 d=vec2(.67,-.67)/2048.;
 float v=texture(depthSun,q+vec3(d.xx,0.))+texture(depthSun,q+vec3(d.xy,0.))
        +texture(depthSun,q+vec3(d.yx,0.))+texture(depthSun,q+vec3(d.yy,0.));
 return .26+.185*v;}`)
 // Retain the dominant terrain frequencies, with the expected mean of
 // the three finer octaves. Keep full frequency detail for the cached sky.
 edit('const surfaceFrag=noise+', "const surfaceFrag=noise.replace('i<6','i<3').replace('return v;', 'return v+.05797;')+")
 return "import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';\n"+source+'\n'+require('fs').readFileSync('world-culling.js','utf8')
}
