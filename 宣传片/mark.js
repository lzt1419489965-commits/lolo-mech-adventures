// 龙卷风 · 能源之城　透明片名标志 / 以图形中心及所需宽度定位。
// 主标题均为独立轮廓。进度 0…1 由外部帧时钟指定，函数不读系统时间。
function drawMark(ctx,x,y,width,progress=1) {
  if(!(progress>0) || !(width>0))return
  const c=ctx, lim=z=>Math.max(0,Math.min(1,z)),smooth=z=>(z=lim(z),z*z*(3-2*z))
  const p=lim(progress), u=width/1070
  const cut=[
   [
    'M-92 52 H299 L278 102 H-3 L25 79 H-42Z',
    'M72 3 L133 -3 L126 87 Q118 206 69 262 L-51 328 Q56 226 67 104Z',
    'M163 2 L226 0 L260 41 L196 41Z',
    'M145 93 H201 V235 L209 243 H252 L281 198 L285 261 L258 288 H166 L145 268Z',
    'M248 111 H307 Q259 185 174 232 L188 213 Q141 261 54 282 L94 232 Q194 177 248 111Z'
   ],
   [
    'M18 3 H82 L108 38 H48Z M197 38 L229 2 H291 L250 38Z',
    'M5 46 H295 L280 83 H18Z',
    'M-3 98 H304 L291 138 H10Z',
    'M128 0 L187 -5 Q160 140 4 227 L-4 180 Q94 123 128 0Z',
    'M161 127 L213 123 Q238 161 300 176 L289 222 Q227 199 161 127Z',
    'M63 163 H222 V216 L201 234 H143 L129 207 H178 V194 H111 V245 L119 253 H218 L246 213 L250 269 L229 291 H88 L63 267Z'
   ],
   [
    'M26 17 H270 L261 215 L273 230 L316 178 L298 264 L264 299 L218 258 L210 220 L218 61 H73 L68 172 Q64 234 -13 302 L14 218Z',
    'M84 101 L111 80 L199 224 L191 268 L167 253Z',
    'M180 75 L206 95 Q175 197 47 274 L82 212 Q137 155 169 81Z'
   ]
  ]
  const offsets=[0,320,640], paths=cut.map(shapes=>shapes.map(d=>new Path2D(d)))
  const gradient=(a,b,items)=>{const g=c.createLinearGradient(0,a,0,b);for(const [pos,col] of items)g.addColorStop(pos,col);return g}
  const ink='#190f27'
  c.save()
  c.translate(x,y)
  const impact=1+.05*(1-smooth((p-.43)/.30))
  c.scale(u*impact,u*impact)
  c.rotate(-.041)
  c.transform(1,0,-.217,1,0,0)
  c.translate(-438,-212)
  c.lineJoin='round'
  const face=gradient(-10,320,[[0,'#fff9cc'],[.19,'#fffefa'],[.44,'#f9fafb'],[.52,'#d8dce8'],[.525,'#a29cb8'],[.67,'#f3edec'],[.84,'#fff2e0'],[1,'#ffb257']])
  const metal=gradient(-8,320,[[0,'#fff6da'],[.46,'#fffaf1'],[.56,'#d9d1dd'],[.82,'#927491'],[1,'#fbad52']])
  const gold=gradient(0,294,[[0,'#ffffab'],[.5,'#ffbe3c'],[1,'#e6440c']])
  const depth=gradient(0,325,[[0,'#694660'],[.4,'#44304e'],[.72,'#32233c'],[.73,'#68394d'],[1,'#34162b']])
  function layer(color,line,dy=0,dx=0,front=false){
   for(let k=0;k<3;k++){
    const t=lim((p-k*.087)/.37)
    if(t===0)continue
    c.save()
    c.translate(offsets[k]+dx+(1-t)**3*(k===0?-245:260),dy-(1-t)**3*55)
    c.globalAlpha*=smooth(t*2)
    for(let i=0;i<paths[k].length;i++){
     const z=paths[k][i]
     if(line){c.strokeStyle=color;c.lineWidth=line;c.stroke(z)}
     else {c.fillStyle=front&&((k===0&&i===2)||(k===1&&i===0))?gold:color;c.fill(z)}
    }
    c.restore()
   }
  }
  c.save()
  c.shadowColor='#10071795';c.shadowBlur=18*u;c.shadowOffsetY=11*u
  layer(ink,25,18,-3)
  c.restore()
  layer(ink,27,16,-4)
  layer(ink,23,8,-2)
  layer(ink,20)
  layer(depth,11,14,-3)
  layer(depth,10,7,-1)
  layer('#704756',7,4)
  layer(metal,5,0)
  layer(face,0,0,0,true)
  // The counterstroke has its own edge across the body of 龙.
  if(p>.43){
   c.save()
   c.globalAlpha*=smooth((p-.43)*8)
   c.lineWidth=6;c.strokeStyle='#34223d'
   c.stroke(paths[0][4]);c.fillStyle=gold;c.fill(paths[0][4])
   c.restore()
  }
  const onset=smooth((p-.39)/.44)
  if(onset>0){
    c.save()
    c.translate(450,375+(1-onset)*36)
    c.globalAlpha*=onset
    const foil=gradient(-43,40,[[0,'#ffffdf'],[.43,'#ffdd80'],[.64,'#ffbb35'],[1,'#ff891a']])
    for(const h of [-1,1]){
     c.save();c.scale(h*onset,1)
     const side=new Path2D('M272 -4 H455 L292 10 H267Z M249 -4 H263 L258 10 H244Z')
     c.lineWidth=7;c.strokeStyle=ink;c.stroke(side);c.fillStyle=foil;c.fill(side)
     c.restore()
    }
    c.font='900 87px "Microsoft YaHei","Noto Sans CJK SC",sans-serif'
    c.textBaseline='middle';c.textAlign='center'
    for(let i=0;i<4;i++){
      const ch='能源之城'[i],cx=(i-1.5)*(119+20*(1-onset))
      c.strokeStyle=ink;c.fillStyle=ink;c.lineWidth=14;c.strokeText(ch,cx,6);c.fillText(ch,cx,6)
      c.lineWidth=12;c.strokeText(ch,cx,1)
      c.strokeStyle=foil;c.fillStyle=foil;c.lineWidth=2;c.strokeText(ch,cx,1);c.fillText(ch,cx,1)
    }
    c.restore()
  }
  if(p>.53&&p<1){
    const at=1260*(p-.53)/.47-115
    c.save()
    const g=c.createLinearGradient(at-110,0,at+100,38)
    g.addColorStop(0,'#fffff000');g.addColorStop(.51,'#fffdf5cc');g.addColorStop(1,'#fffcdf00')
    layer(g,0)
    c.restore()
  }
  c.restore()
}
