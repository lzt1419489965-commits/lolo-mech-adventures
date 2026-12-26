import {Vector3} from 'three';
import {makeModel, rest, roster} from './roster.js';

// Companions use independent joints and pose state, even when the same pilot
// was the player's last selection in the hangar.
export function createWingman(game) {
  const models = new Map();
  const origin = new Vector3(), impact = new Vector3(), side = new Vector3();
  let partner, model, pose, time, linked, spent, readyAt;

  function clear() {
    if (model) model.root.visible = false;
    partner = model = null;
    readyAt = 0;
  }

  function start(id) {
    clear();
    if (id == null) return;
    partner = roster[id];
    if (!models.has(id)) {
      const companion = makeModel(id);
      game.scene.add(companion.root);
      models.set(id, companion);
    }
    model = models.get(id);
    model.root.visible = false;
  }

  function call() {
    if (!partner || game.done || game.elapsed < readyAt) return;
    const target = game.target?.hp > 0 ? game.target : game.nearest(50);
    if (!target || target.pos.distanceTo(game.pos) > 50) {
      game.notice('靠近敌军后呼叫援护');
      return;
    }
    linked = !!game.special || game.skillCD > 4.9;
    if (game.mission.training && !linked) {
      game.notice('先按 Q 出刀，刀光亮起时再按 R',2);
      return;
    }
    readyAt = game.elapsed + 10;
    spent = false;
    time = 0;
    pose = rest();
    side.set(Math.cos(game.view), 0, -Math.sin(game.view));
    origin.copy(game.pos).addScaledVector(side, 7).setY(0);
    impact.copy(target.pos).addScaledVector(side, 2.8);
    game.collide(impact, 1.5);
    model.root.position.copy(origin);
    model.root.visible = true;
    model.root.rotation.y = Math.atan2(origin.x - impact.x, origin.z - impact.z);
    const skill = partner.id === 3 && game.id === 0 ? '流影电光闪' : '连环绝技';
    game.notice(linked ? skill : partner.name + ' · ' + partner.skill, 1.55, true);
    game.sound.play('charge');
  }

  function strike() {
    spent = true;
    const radius = linked ? 15 : 10;
    const color = partner.tint;
    game.sound.play(partner.id === 2 ? 'quake' : 'slash');
    game.shake = .26;
    game.fx.dust(impact, 2);
    if (partner.id === 2) game.fx.quake(impact, color, radius);
    const center = impact.clone().setY(2);
    if (linked) game.mission.linked = true;
    for (const direction of [-1, 1]) {
      game.fx.slash(center, model.root.rotation.y + direction * .8, color, radius, direction);
      if (linked) {
        const from = game.pos.clone().setY(2.2).addScaledVector(side, direction * 1.6);
        game.trace(from, center, false);
        game.fx.slash(center, game.yaw + direction * 1.7, game.spec.tint, radius * .8, -direction);
      }
    }
    for (const foe of game.foes) {
      if (foe.hp > 0 && (game.mission.training || foe.pos.distanceTo(impact) < radius)) {
        if (game.mission.training) {
          game.trace(center,foe.pos.clone().setY(3),false);
          game.fx.sparks(foe.pos,0x91efff,18);
        }
        game.hitEnemy(foe, linked ? 260 : 108, 16, impact);
      }
    }
  }

  function update(dt) {
    if (!model?.root.visible) return;
    time += dt;
    const land = .64;
    const approach = Math.min(1, time / land);
    const leave = Math.max(0, (time - 1.2) / .7);
    const root = model.root;
    if (leave >= 1) {
      root.visible = false;
      return;
    }
    root.position.lerpVectors(origin, impact, approach);
    root.position.y = 19 * approach * (1 - approach);
    root.position.addScaledVector(side, leave * 19);
    root.position.y += 10 * leave * leave;
    if (time >= land && !spent) strike();
    pose.time = game.elapsed;
    pose.air = Math.min(1, root.position.y / 2);
    pose.skill = Math.min(1, time / (2 * land));
    model.pose(pose);
  }

  return {start, clear, call, update, get cooldown() { return Math.max(0, readyAt - game.elapsed); }};
}
