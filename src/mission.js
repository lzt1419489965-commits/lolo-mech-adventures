import * as T from 'three';
import {roster} from './roster.js';
import {makeFort, makeCheckpoint, makeFlightRing, makeWarning, releaseMarkers} from './mission-markers.js';
import {makeTerrain} from './mission-landscape.js';

const FORMATIONS = {
  clear:  [[8,8,8], [8,8,8,8]],
  escape: [[8,8,8,8,8,8]],
  defend: [[8,8,8,8], [8,8,8,8,8]]
};
const STORY_NAMES = {9:'青铁兽',10:'紫豹兽',11:'黑豹兽'};

export class Mission {
  constructor(game, {type, place, waves, boss = 6, bossName, flight = false, offsets, followup, training = false}) {
    this.game = game;
    this.type = type;
    this.flight = flight;
    this.place = place;
    this.followup = followup;
    this.training = training;
    this.linked = false;
    this.priorKills = 0;
    this.failure = '';
    this.waypoint = null;
    this.waves = waves ?? FORMATIONS[type];
    this.markers = new T.Group();
    game.scene.add(this.markers);
    this.durability = 100;
    if (place === 'city' && type !== 'defend') {
      this.fort = type === 'escape'
        ? makeFort(this.markers,38,-19,-Math.PI/2)
        : makeFort(this.markers,4,-74,-.04);
    }
    this.terrain = makeTerrain(this.markers,game.field,place,flight);
    if (place === 'arena' || place === 'lava') {
      game.pos.z = -6;
      game.pitch = .39;
      game.zoom = 1.14;
    }

    switch (type) {
      case 'clear':
        this.objective = place === 'arena' ? '守住石桥' : '击破追兵';
        this.victory = '追兵已被击退';
        if (training) {
          this.objective = '合击四条火龙';
          this.victory = '流影电光闪　·　四龙已灭';
          this.reminder = 0;
        }
        break;
      case 'escape':
        this.objective = flight ? '飞越航道' : '变车突围';
        this.waves = this.waves.slice(0, 1);
        this.passed = 0;
        this.reminder = 3;
        game.pos.z = flight ? 53 : 42;
        const route = offsets ?? (flight ? [0,-4,4,0] : [0,5,-4]);
        this.checkpoints = route.map((x,i) => {
          const first = flight ? 1 : -4;
          const z = route.length === 1 ? -120 : first - (126+first)*i/(route.length-1);
          return flight ? makeFlightRing(this.markers,x,13+2*Math.sin(i*2),z,i===0)
                        : makeCheckpoint(this.markers,x,z,i===0);
        });
        this.waypoint = this.checkpoints[0].position;
        break;
      case 'defend':
        this.objective = '守住城门';
        this.victory = '城门守住了';
        game.pitch = .09;
        this.reminder = 0;
        this.fort = makeFort(this.markers);
        this.gate = this.fort.target;
        break;
      case 'duel': {
        this.boss = boss;
        this.bossName = bossName ?? roster[boss]?.name ?? STORY_NAMES[boss] ?? '敌将';
        this.objective = '击退' + this.bossName;
        this.victory = this.bossName + '撤退';
        this.waves = (waves ?? [[8,boss,8]]).map(wave => wave.slice());
        const last = this.waves[this.waves.length-1];
        if (!last.includes(boss)) last.push(boss);
        this.bossIndex = last.indexOf(boss);
        this.warning = makeWarning(this.markers);
        this.nextCounter = 3;
        this.windup = 0;
        break;
      }
    }
    this.total = this.waves.reduce((n,wave) => n + wave.length, 0);
  }

  get progress() {
    const game = this.game;
    if (this.training) {
      if (game.kills >= this.total) return '四龙已灭';
      if (game.special || game.skillCD > 4.9) return '立即按 R';
      if (game.skillCD > 0) return '绝招冷却中';
      return '先 Q 后 R';
    }
    switch (this.type) {
      case 'escape': return (this.flight?'光环 ':'光门 ') + this.passed + ' / ' + this.checkpoints.length;
      case 'defend': return '第 ' + game.round + '/' + this.waves.length + ' 波 · 耐久 ' + this.durability + '%';
      case 'duel':
        if (this.withdrawing) return '敌军撤退';
        if (this.commander) return '敌将 ' + Math.max(0, Math.ceil(100*this.commander.hp/this.commander.maxHP)) + '%';
        return '第 ' + game.round + ' 波';
      default: return '击破 ' + (game.kills-this.priorKills) + ' / ' + this.total;
    }
  }

  isBoss(i) {
    return this.type === 'duel' && this.game.round === this.waves.length && i === this.bossIndex;
  }

  health(kind, big) {
    if (big) return kind === 4 ? 780 : kind === 6 ? 640 : 530;
    if (this.type === 'escape') return 76;
    return kind === 8 || kind === 11 ? 94 + 10 * (this.game.round - 1) : 168;
  }

  placeEnemy(pos, i, count) {
    if (this.training) {
      const x = (i-(count-1)/2)*5;
      pos.set(x,.8+Math.abs(x)*.1,this.game.pos.z-13.5-Math.abs(x)*.32);
    } else if (this.type === 'escape') {
      // A pair of pursuers near each checkpoint. Later pairs close in as the car approaches.
      const row = Math.floor(i / 2);
      const mark = this.checkpoints[row % this.checkpoints.length].position;
      pos.set(mark.x + (i%2 ? 5 : -5), 0, mark.z + 12 + 6 * Math.floor(row/this.checkpoints.length));
    } else if (this.type === 'defend') {
      // The city is on the right. The assault arrives across the player's field of view.
      const x = (this.game.round % 2 ? -14 : -20) + (i%2 ? 7 : 0);
      pos.set(x,0,-13 - i*4);
    } else if (this.place === 'arena') {
      const depth = 15 + i*6.4;
      const z = this.game.pos.z < -44 ? this.game.pos.z+depth : this.game.pos.z-depth;
      pos.set(0,0,T.MathUtils.clamp(z,-67,4));
    } else if (this.place === 'lava') {
      // Attack from the far end of the causeway instead of materialising over the ravine.
      const lane = i%3 - (Math.min(3,count)-1)/2;
      const depth = 22 + Math.floor(i/3)*6;
      const z = this.game.pos.z < -45 ? this.game.pos.z+depth : this.game.pos.z-depth;
      pos.set(lane*3,0,T.MathUtils.clamp(z,-65,0));
    } else if (this.place === 'mine' && this.type === 'clear' && this.game.round > 1) {
      // Reinforcements use the clear apron. A camera-relative spawn could lie inside the mine.
      const center = this.game.pos.z < -24 ? -6 : -32;
      pos.set((i-(count-1)/2)*5.6,0,center+(i%2)*3);
    } else if (this.isBoss(i)) {
      pos.set(0,0,-17);
    } else if (this.type === 'duel' && this.game.round === this.waves.length) {
      const wing = i < this.bossIndex ? i : i - 1;
      pos.set((wing%2 ? 1 : -1) * (7 + 4 * Math.floor(wing/2)),0,-24);
    } else if (this.game.round === 1 && count <= 3) {
      pos.set((i-(count-1)/2)*6,0,-17 - Math.abs(i-(count-1)/2)*3);
    }
  }

  announce() {
    const game = this.game;
    let prompt = this.objective;
    if (this.training) {
      prompt = '合击四条火龙　·　先按 Q，紧接着按 R';
    } else if (this.type === 'duel') {
      this.commander = game.foes.find(f => f.big);
      if (!this.commander) prompt = '击破前锋';
    } else if (this.type === 'escape') {
      prompt = this.flight ? '按 Tab 起飞，穿越空中光环' : '按 Tab 变形，按住 W 穿过蓝色光门';
    } else if (this.type === 'defend') {
      prompt = '第 ' + game.round + ' 波　·　拦截攻城铁兽';
    } else if (this.waves.length > 1) {
      prompt += '　·　第 ' + game.round + ' 波';
    }
    game.notice(prompt, 2.35, true);
  }

  update(dt) {
    this.terrain?.update?.(this.game.elapsed);
    if (this.type === 'escape') this.checkRoute();
    if (this.fort) this.fort.update(this.game.elapsed, this.durability);
    if (this.commander && !this.withdrawing) this.counter(dt);
  }

  stagger(foe) {
    const game = this.game;
    foe.stun = .36;
    foe.hurt = .19;
    game.fx.sparks(foe.pos.clone().setY(foe.pos.y+1.8),0xffc14a,8);
    game.sound.play('hit');
    if (game.elapsed >= this.reminder && !game.special && game.skillCD <= 4.9) {
      game.notice('普通攻击只能震住火龙，按 Q 后迅速按 R 合击',2.2);
      this.reminder = game.elapsed+3;
    }
  }

  hover(foe) {
    const {pos,p,model} = foe;
    p.time = this.game.elapsed + foe.k*.63;
    p.hurt = foe.hurt/.19;
    pos.y = .8 + Math.abs(pos.x)*.1 + .24*Math.sin(2.3*p.time);
    model.root.position.copy(pos);
    model.root.rotation.set(foe.stun > 0 ? -.15 : 0,foe.yaw,0);
    model.pose(p);
  }

  checkRoute() {
    const game = this.game;
    const marker = this.checkpoints[this.passed];
    marker.pulse(game.elapsed);
    const previous = this.checkpoints[this.passed-1];
    if (previous && game.elapsed >= previous.hideAt) previous.visible = false;
    if (!game.vehicle) {
      if (!game.alt && game.elapsed > this.reminder) {
        game.notice(this.flight?'按 Tab 自动爬升到航道':'Tab 变车后才可通过光门', 1.65);
        this.reminder = game.elapsed + 4;
      }
      return;
    }
    const remaining = game.pos.z-this.waypoint.z;
    if (remaining < -3 && game.elapsed > this.reminder) {
      game.notice(this.flight?'按 C 校准航向和高度':'错过光门，按 C 重新对准',2);
      this.reminder = game.elapsed + 4;
    }
    const height = this.flight ? game.pos.y-this.waypoint.y : 0;
    if (Math.abs(remaining) > .75 || Math.hypot(game.pos.x-this.waypoint.x,height) > 8.4) return;
    game.fx.sparks(this.waypoint.clone().setY(this.waypoint.y+1.4), 0x6affff, 24);
    game.sound.play('select');
    marker.hideAt = game.elapsed + .75;
    this.passed++;
    if (this.passed === this.checkpoints.length) {
      this.waypoint = null;
      if (this.followup) this.beginChange();
      else game.resolve(true);
      return;
    }
    const next = this.checkpoints[this.passed];
    next.activate();
    this.waypoint = next.position;
    game.notice('已通过第 ' + this.passed + (this.flight?' 道光环':' 道光门'), 1.15);
  }

  beginChange() {
    const game = this.game;
    game.alt = game.lock = false;
    game.target = null;
    game.sound.engine('off',0);
    game.sound.play('morph');
    game.notice('抵达将军台　·　切换机甲',1.15,true);
    const fade = new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
      transparent:true,depthTest:false,depthWrite:false,
      uniforms:{opacity:{value:0}},
      vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader:'uniform float opacity; void main(){gl_FragColor=vec4(.06,.045,.04,opacity);}'
    }));
    fade.renderOrder = 10000;
    fade.frustumCulled = false;
    this.markers.add(fade);
    this.changing = {age:0,switched:false,fade};
  }

  changeStep(dt,keys) {
    const game = this.game;
    const change = this.changing;
    const t = change.age += dt;
    const opacity = change.fade.material.uniforms.opacity;
    if (t < 1.1) {
      game.vel.multiplyScalar(Math.exp(-6.5*dt));
      game.pos.addScaledVector(game.vel,dt);
      game.root.position.copy(game.pos);
      game.pose.morph = Math.max(0,game.pose.morph-dt/.92);
      game.pose.run *= Math.exp(-8*dt);
      game.pose.time = game.elapsed;
      game.model.pose(game.pose);
      game.cam(dt);
      opacity.value = T.MathUtils.smoothstep(t,.63,1.1);
      return;
    }
    if (!change.switched) {
      const {elapsed,kills,hp,best} = game;
      change.fade.removeFromParent();
      game.start(game.model,game.spec,this.followup,game.growth);
      Object.assign(game,{elapsed,kills,hp,best});
      game.mission.priorKills = kills;
      game.mission.markers.add(change.fade);
      game.mission.changing = change;
      change.switched = true;
      game.notice('任务更新　·　守住石桥，击退追兵',3,true);
      game.notice('按住 J 连击　·　E 射击',3);
    }
    opacity.value = 1-T.MathUtils.smoothstep(t,1.1,1.65);
    if (t >= 1.85) {
      this.changing = null;
      change.fade.visible = false;
      // A held accelerator must not carry the player forward onto the narrow causeway.
      game.heldOnArrival = new Set([...keys].filter(k=>['KeyW','KeyS','KeyA','KeyD','ShiftLeft','ShiftRight'].includes(k)));
    }
  }

  hitGate(foe) {
    const game = this.game;
    this.durability = Math.max(0, this.durability - 6);
    const point = this.gate.clone().setY(2.6);
    game.trace(foe.pos.clone().setY(2.2), point, true);
    game.fx.sparks(point,0xff5e27,15);
    game.sound.play('hit');
    this.fort.flashUntil = game.elapsed + .28;
    if (game.elapsed >= this.reminder) {
      game.notice('城门遭到攻击　·　耐久 ' + this.durability + '%', 1.7, true);
      this.reminder = game.elapsed + 2.1;
    }
    if (this.durability === 0) {
      this.fort.update(game.elapsed,0);
      game.fx.blast(point,0xff693a,1.8);
      game.resolve(false,'城门失守');
    }
  }

  counter(dt) {
    const game = this.game;
    const foe = this.commander;
    const distance = game.pos.distanceTo(foe.pos);
    if (this.windup === 0) {
      if (game.elapsed < this.nextCounter || distance > 8) return;
      this.windup = 1.45;
      this.warning.visible = true;
      game.notice(this.bossName + '蓄力　·　按住 F 格挡或 Shift 闪避',1.45,true);
      game.sound.play('charge');
    }
    foe.stun = Math.max(foe.stun,.06);
    foe.attack = 0;
    this.windup = Math.max(0, this.windup - dt);
    this.warning.position.copy(foe.pos).setY(.055);
    this.warning.material.opacity = .62 + .35 * Math.sin(this.windup * 20);
    if (this.windup > 0) return;
    const origin = foe.pos.clone().setY(2);
    for (let i=0; i<4; i++) game.fx.slash(origin,i*Math.PI/2,0xff572c,8,1);
    game.sound.play('boom');
    if (distance < 8) game.damage(42*foe.rank.attack,foe.pos);
    this.warning.visible = false;
    this.nextCounter = game.elapsed + 5;
  }

  withdraw() {
    this.withdrawing = true;
    this.warning.visible = false;
    const game = this.game;
    game.notice(this.victory,1.4,true);
    for (const foe of game.foes) {
      if (foe.hp <= 0 && !foe.big) continue;
      foe.retreating = true;
      foe.hp = 0;
      foe.dying = 1.45;
      foe.p.attack = foe.p.hurt = foe.p.aim = 0;
      foe.p.run = 1;
      foe.yaw = Math.atan2(game.pos.x - foe.pos.x,game.pos.z - foe.pos.z);
    }
  }

  retreatStep(foe,dt) {
    foe.dying -= dt;
    foe.pos.x -= Math.sin(foe.yaw)*dt*16;
    foe.pos.z -= Math.cos(foe.yaw)*dt*16;
    this.terrain?.collide?.(foe.pos,1.42);
    foe.p.phase += dt*18;
    const root = foe.model.root;
    root.position.copy(foe.pos);
    root.rotation.set(0,foe.yaw,0);
    foe.model.pose(foe.p);
    if (foe.dying <= 0) root.visible = false;
  }

  dispose() {
    this.terrain?.restore();
    releaseMarkers(this.markers);
  }
}
