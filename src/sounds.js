// The provided video supplies the music track. Gameplay sounds are synthesized
// on the audio clock, independently of the rendering frame rate.
export function createSounds() {
  const theme = document.getElementById('theme')
  if (theme) {
    theme.loop = true
    theme.volume = .23
  }
  let music = true, effects = true, paused = false, unlocked = false, cinematic = false
  let ctx, output, noise, motor
  const last = new Map()
  const vary = amount => 1 + amount * (Math.random() * 2 - 1)

  function syncTheme() {
    if (!theme) return
    if (!unlocked || !music || paused || cinematic) {
      if (!theme.paused) theme.pause()
    } else if (theme.paused) {
      theme.play().catch(() => {})
    }
  }
  function unlock() {
    unlocked = true
    syncTheme()
    if (paused || !effects) return
    if (!ctx) {
      const Audio = window.AudioContext || window.webkitAudioContext
      if (!Audio) return
      try { ctx = new Audio({latencyHint:'interactive'}) } catch { return }
      const compressor = ctx.createDynamicsCompressor()
      compressor.threshold.value = -12
      compressor.ratio.value = 5
      compressor.knee.value = 6
      compressor.attack.value = .003
      compressor.release.value = .14
      output = ctx.createGain()
      output.gain.value = .75
      output.connect(compressor).connect(ctx.destination)
      noise = ctx.createBuffer(1, Math.floor(2.6 * ctx.sampleRate), ctx.sampleRate)
      const samples = noise.getChannelData(0)
      for (let i=0; i<samples.length; ++i) samples[i] = Math.random() * 2 - 1
    }
    if (ctx.state === 'suspended' || ctx.state === 'interrupted') ctx.resume().catch(() => {})
  }
  function noiseSource() {
    const src = ctx.createBufferSource()
    src.buffer = noise
    src.loop = true
    return src
  }
  function oscillator(wave) {
    const osc = ctx.createOscillator()
    osc.type = wave
    return osc
  }
  function amplitude(source, t, duration, peak, attack) {
    const g = ctx.createGain()
    const a = g.gain
    a.setValueAtTime(0, t)
    a.linearRampToValueAtTime(peak, t+attack)
    a.exponentialRampToValueAtTime(.0001, t+duration)
    source.connect(g).connect(output)
  }
  function play(name) {
    if (!ctx || !effects || paused) return
    const now = ctx.currentTime
    // A single strike may hit an entire formation on the same tick.
    const gap = name==='hit' || name==='boom' || name==='hurt' ? .065 : .028
    if (now - (last.get(name) ?? -1) < gap) return
    last.set(name, now)
    const tune = vary(.047)
    function tone(wave, f0, f1, dt, volume, delay=0, attack=.004) {
      const t=now+delay, o=oscillator(wave)
      o.frequency.setValueAtTime(f0,t)
      o.frequency.exponentialRampToValueAtTime(f1, t+dt)
      amplitude(o,t,dt,volume,attack)
      o.start(t)
      o.stop(t+dt+.005)
    }
    function hiss(f0, f1, dt, volume, delay=0, attack=.006, q=.79, type='bandpass') {
      const t=now+delay, n=noiseSource(), filter=ctx.createBiquadFilter()
      filter.type=type
      filter.Q.value=q
      filter.frequency.setValueAtTime(f0,t)
      filter.frequency.exponentialRampToValueAtTime(f1,t+dt)
      n.connect(filter)
      amplitude(filter,t,dt,volume,attack)
      n.start(t,Math.random())
      n.stop(t+dt+.005)
    }
    function clang(root, volume, delay=0) {
      // The upper partials of a ringing metal plate are inharmonic.
      for (const [ratio,amp,dt] of [[1,.78,.35],[1.435,.65,.21],[2.436,.46,.29],[3.218,.27,.135],[4.85,.19,.13]]) {
        const f=root*ratio*tune
        tone('sine',f*1.025,f,dt,amp*volume,delay,.002)
      }
    }
    function slam(weight, delay=0) {
      tone('sine',211*tune,38,.198,.42*weight,delay,.002)
      hiss(3170,344,.18,.52*weight,delay,.001,.86)
      hiss(522,86,.26,.56*weight,delay+.015,.004,.62,'lowpass')
    }
    function fuel(volume, delay=0) {
      hiss(174,1100,.61,volume,delay,.109,.55,'lowpass')
      hiss(1310,450,.48,volume*.54,delay+.031,.075)
      tone('triangle',92,268,.56,volume*.22,delay,.114)
    }
    switch (name) {
      case 'upgrade':
        hiss(430,4750,.36,.23,0,.11,1.2)
        tone('sine',360,1560,.39,.092,.025,.06)
        clang(1136,.064,.19)
        break
      case 'select':
        tone('sine',715,836,.073,.111)
        tone('sine',1440,1240,.093,.057,.033)
        hiss(5400,2360,.055,.123)
        break
      case 'deploy':
        slam(.7)
        fuel(.59,.034)
        for (const [i,p] of [220,329.63,440,659.25].entries()) {
          tone('triangle',p*.973,p,.59,.126,i*.074,.016)
          tone('sine',p*2,p*2,.38,.038,i*.074,.023)
        }
        break
      case 'morph':
        for (let i=0;i<5;i++) {
          const t=[0,.147,.332,.505,.777][i], up=i%2===0
          const a=(up?325:912)*tune, b=up?1425:310
          tone('triangle',a,b,.184,.119,t,.032)
          hiss(a*2,b*2,.25,.275,t,.052,1.59)
          clang(310+55*i,.073,t+.119)
          slam(.41,t+.12)
        }
        slam(.91,.957)
        break
      case 'slash':
        hiss(571*tune,4420,.283,.65,0,.074,.83)
        hiss(4038*tune,211,.28,.495,.068,.014,.7)
        tone('sine',312*tune,51,.203,.144,.049,.018)
        clang(1440,.041,.093)
        break
      case 'hit':
        slam(.88)
        clang(584*vary(.18),.177)
        hiss(6072,1634,.138,.26)
        break
      case 'guard':
        clang(856,.21)
        hiss(5127,530,.22,.522)
        tone('triangle',182,91,.184,.232)
        break
      case 'boom':
      case 'quake': {
        const heavy = name==='quake'
        slam(1)
        tone('sine',124*tune,29,heavy?1.29:.753,.532,0,.012)
        hiss(1337,81,heavy?1.45:.882,.814,.016,.035,.8,'lowpass')
        for (let i=0;i<(heavy?8:4);i++) {
          const t=.067+i*.065+Math.random()*.053
          hiss(1703*vary(.68),152,.35,.321,t,.007,.7,'lowpass')
          if (i%2===0) clang(194*vary(.35),.056,t)
        }
        if (heavy) {
          slam(.62,.238)
          slam(.45,.502)
          hiss(302,101,1.52,.66,.34,.072,.91,'lowpass')
        }
        break
      }
      case 'jump':
        tone('triangle',120,408,.313,.131)
        hiss(306,986,.432,.463,0,.052)
        break
      case 'fire':
        tone('triangle',1104*tune,99,.171,.218)
        tone('sine',236*tune,54,.151,.18)
        hiss(4303,380,.168,.418,0,.002)
        break
      case 'hurt':
        slam(.973)
        tone('sawtooth',183,48,.246,.079)
        clang(291,.124)
        break
      case 'dash':
        fuel(.84)
        hiss(3419,130,.392,.475,.048,.031,.89)
        break
      case 'charge':
        for (const r of [1,1.006,1.5]) tone('sine',179*r,1132*r,.75,.092,0,.49)
        hiss(119,3028,.82,.41,0,.537,2.2)
        clang(784,.12,.621)
        break
      case 'win':
      case 'fail': {
        const win=name==='win'
        const notes=win?[293.66,369.99,440,587.33,880]:[293.66,246.94,220,164.81]
        if (win) clang(880,.1,.58)
        for (let i=0;i<notes.length;i++) {
          const f=notes[i],t=(win?.131:.238)*i
          tone('triangle',f,f*(win?1:.949),.861,.181,t,.013)
          tone('sine',f*2,f*2,.633,.048,t,.021)
          if (i===notes.length-1) tone('sine',f*.5,f*.5,1.341,.152,t,.035)
        }
        break
      }
    }
  }

  // Create the motor graph on entry, then glide its parameters as speed
  // changes. Stop its sources after the fade when returning to biped form.
  function stopMotor() {
    if (!motor) return
    const t=ctx.currentTime
    motor.bus.gain.setTargetAtTime(0,t,.034)
    for (const node of motor.sources) node.stop(t+.22)
    motor=null
  }
  function engine(type,level=0) {
    if (!ctx || !effects || paused) return
    if (motor && motor.type!==type) stopMotor()
    if (type==='off') return
    const jet=type==='jet', tank=type==='tank', t=ctx.currentTime
    if (!motor) {
      const bus=ctx.createGain(), lo=oscillator(jet?'triangle':'sawtooth')
      const hi=oscillator(jet?'sine':'triangle'), rumble=noiseSource()
      const exhaust=ctx.createBiquadFilter(), body=ctx.createBiquadFilter()
      exhaust.type=jet?'bandpass':'lowpass'
      exhaust.Q.value=jet?.75:.8
      body.type='lowpass'
      body.Q.value=.8
      const route=(src,dest,v)=>{
        const g=ctx.createGain()
        g.gain.value=v
        src.connect(g).connect(dest)
      }
      bus.gain.value=0
      bus.connect(output)
      route(lo,body,jet?.22:.44)
      route(hi,body,jet?.051:.269)
      body.connect(bus)
      rumble.connect(exhaust).connect(bus)
      const sources=[lo,hi,rumble]
      // Tread movement adds a slower repeating clatter to the heavy motor.
      const pulse=oscillator('sine'), mod=ctx.createGain()
      mod.gain.value=jet?4:tank?94:32
      pulse.connect(mod).connect(exhaust.frequency)
      sources.push(pulse)
      for (const src of sources) src.start()
      motor={type,bus,lo,hi,pulse,exhaust,body,sources,level:-1}
    }
    const v=Math.max(0,Math.min(1,level||0))
    if (Math.abs(v-motor.level)<.006) return
    motor.level=v
    const base=jet?76+72*v:tank?40+38*v:51+105*v
    const glide=(p,n)=>p.setTargetAtTime(n,t,jet?.127:.082)
    glide(motor.lo.frequency,base)
    glide(motor.hi.frequency,jet?542+581*v:base*(tank?1.529:2.026))
    glide(motor.pulse.frequency,tank?8+16*v:15+27*v)
    glide(motor.exhaust.frequency,jet?414+637*v:tank?241+560*v:283+438*v)
    glide(motor.body.frequency,jet?1360:162+361*v)
    glide(motor.bus.gain,jet?.052+.077*v:.038+.059*v)
  }
  function toggleMusic() {
    music=!music
    syncTheme()
    return music
  }
  function toggleEffects() {
    effects=!effects
    if (!effects) stopMotor()
    if (ctx) output.gain.setTargetAtTime(effects?.75:0,ctx.currentTime,.009)
    else if (effects && unlocked) unlock()
    return effects
  }
  function pause(flag) {
    paused=!!flag
    syncTheme()
    if (!ctx || !unlocked) return
    if (paused) ctx.suspend().catch(() => {})
    else ctx.resume().catch(() => {})
  }
  function setCinematic(active) {
    cinematic = active
    syncTheme()
  }
  return {unlock,play,engine,toggleMusic,toggleEffects,pause,setCinematic,
    get music(){return music},get effects(){return effects}}
}
