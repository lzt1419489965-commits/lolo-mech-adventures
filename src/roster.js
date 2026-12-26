import {createJet} from './jet.js';
import {createDozer} from './dozer.js';
import {beast} from './armor.js';
import {warrior, leopard} from './support.js';
import {createPilihuo} from './pilihuo.js';
import {createFireDragon} from './fire-dragon.js';
const specs=[
 ['霹雳火','时光之城守将','跑车','雷霆半月斩',91,95,79,'挥刀突进，用弧形刀光横扫前方。切换跑车后可高速穿过敌阵。',0xff6736],
 ['超音速','风雪之城城主','战斗机','破空寒冰砍',88,98,72,'展开双翼低空突袭，锁定目标后连续扫射。切回机甲，用寒冰斩击穿敌阵。',0x65ceff],
 ['力霸天','圣骑森林勇士','推土机','泰山陨石坠',94,64,96,'双铲交替重击，高高跃起后砸裂地面。切换推土机，迎面撞散成群的铁兽。',0xffac3c],
 ['急先锋','月神殿守将','','惊天浪涛杀',86,92,76,'双戟轮流出击，借助冲刺切入包围圈，再用回旋斩震退近身敌人。',0x3e92ff],
 ['猛虎王','雷霆殿霸主','机械猛虎','暴风星云裂',96,94,84,'化身猛虎快速接敌，在近身距离展开双爪，连续撕裂前方目标。',0xd881ff],
 ['狂野猩','狂野之城战王','机械大猩猩','狂雷金刚拳',98,66,98,'用重拳击退正面敌人。跃起后双拳轰地，冲击波能将周围的敌人一同震飞。',0xf34b57],
 ['金铁兽','狂野之城大将','','极光神风爪',89,82,86,'用金属利爪贴身连击，旋转时向四周挥出爪刃，击退围攻的敌人。',0xf3c562],
 ['银铁兽','狂野之城副将','','寒铁旋风斩',78,84,78,'双肩机炮提供远程火力，近战时以快速回旋的钢爪划开包围圈。',0xdce9fb],
 ['黑铁兽','狂野之城先锋','','铁甲旋风',75,79,82,'借冲刺缩短距离，交替挥爪，随后用旋风攻击扫倒身边的敌人。',0xa4abba]
];
export const roster=specs.map(([name,rank,form,skill,atk,spd,def,desc,tint],id)=>({id,name,rank,form,skill,atk,spd,def,desc,tint,faction:id<4?'机车族':'猛兽族'}));
export function makeModel(id) {
  if (id === 12) return createFireDragon();
  if (id === 0) return createPilihuo();
  if (id === 1) return createJet();
  if (id === 2) return createDozer();
  if (id === 10 || id === 11) return leopard(id);
  return id > 5 ? beast(id) : warrior(id);
}
export const rest=()=>({time:0,phase:0,run:0,morph:0,boost:0,air:0,attack:0,combo:0,skill:0,hurt:0,bank:0,aim:0,block:0});
