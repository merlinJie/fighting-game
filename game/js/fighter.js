const ROSTER = [
  { name: 'RIVET', color: '#89e5d4', speed: 4.15, jump: 17.2,
    light: [4, 3, 11, 187, 7], heavy: [11, 5, 20, 232, 16], special: [22, 1, 24, 8.5, 22] },
  { name: 'EMBER', color: '#ff9b69', speed: 4.85, jump: 18,
    light: [5, 3, 10, 164, 7], heavy: [10, 5, 18, 216, 14], special: [16, 1, 25, 11, 20] },
];
const ART_SCALE = 1.23;

class Fighter {
  constructor(id) { this.id = id; this.spec = ROSTER[id]; this.reset(); }
  reset() {
    this.x = this.id ? 905 : 375; this.y = 0; this.vy = 0; this.slide = 0;
    this.face = this.id ? -1 : 1; this.hp = 100; this.meter = 50;
    this.pose = 'idle'; this.move = ''; this.age = 0; this.spent = false; this.stun = 0;
    this.stride = 0; this.guard = false; this.streak = 0; this.comboTime = 0;
  }
  startMove(move) {
    if (move === 'special' && this.meter < 100) return;
    if (move === 'special') this.meter = 0;
    this.move = this.pose = move; this.age = 0; this.spent = false;
  }
  update(input, opponent) {
    this.x += this.slide; this.slide *= .78;
    this.y = Math.max(0, this.y + this.vy);
    this.vy = this.y ? this.vy - .84 : 0;
    if (this.comboTime > 0) this.comboTime--; else this.streak = 0;
    this.guard = false;
    if (this.stun > 0) { this.stun--; this.guard = this.pose === 'block'; return; }
    if (this.move) {
      const [wind, active, recovery] = this.spec[this.move];
      if (++this.age < wind + active + recovery) return;
      this.move = '';
    }
    this.face = opponent.x >= this.x ? 1 : -1;
    const id = this.id;
    if (input.held(id, 'block') && !this.y) { this.pose = 'block'; this.guard = true; return; }
    if (input.take(id, 'jump') && !this.y) this.vy = this.spec.jump;
    const dir = Number(input.held(id, 'right')) - Number(input.held(id, 'left'));
    this.x += dir * this.spec.speed * (this.y ? .93 : 1);
    this.stride += Math.abs(dir) * .22;
    this.pose = this.y || this.vy ? 'jump' : dir ? 'walk' : 'idle';
    for (const name of ['special', 'heavy', 'light']) {
      if (input.take(id, name)) { this.startMove(name); break; }
    }
  }
  active() {
    if (!this.move || this.spent) return false;
    const [wind, duration] = this.spec[this.move];
    return this.age >= wind && this.age < wind + duration;
  }
  meleeContact(other) {
    const heavy = this.move === 'heavy';
    const distance = (other.x - this.x) * this.face;
    const height = this.y + (heavy ? 107 : 151);
    return distance >= -15 && distance <= this.spec[this.move][3] && height >= other.y + 7 && height <= other.y + 229;
  }
  receive(damage, direction, type, blocked) {
    this.hp = Math.max(0, this.hp - (blocked ? Math.ceil(damage * .12) : damage));
    this.meter = Math.min(100, this.meter + (blocked ? 14 : 10));
    this.move = ''; this.pose = blocked ? 'block' : 'hurt';
    this.stun = blocked ? 6 : type === 'light' ? 12 : 20;
    this.slide = direction * (blocked ? 2.4 : type === 'light' ? 3.8 : 13);
  }
  extension() {
    if (!this.move) return 0;
    const [wind, active, recovery] = this.spec[this.move];
    if (this.age < wind) return -.24 * Math.sin(Math.PI * this.age / wind);
    return this.age < wind + active ? 1 : Math.max(0, 1 - (this.age-wind-active) / (recovery*.72));
  }
  paint(c, frame) {
    const air = this.y, x = this.x;
    const fallen = this.pose === 'down';
    oval(c,x-(fallen?90*this.face:0),FLOOR+3,fallen?141:Math.max(31,82-air*.18),Math.max(5,12-air*.025),'#48445099');
    c.save(); c.translate(x,FLOOR-air); c.scale(this.face * ART_SCALE, ART_SCALE);
    const p = this.pose;
    if (p === 'down') { c.translate(-6, -38); c.rotate(-1.33); c.scale(.93,.93); }
    if (p === 'hurt') { c.transform(1, -.04, .23, .95, -3, 0); }
    if (p === 'block') { c.scale(1,.88); c.transform(1,0,.07,1,0,0); }
    if (p === 'light' || p === 'special') c.transform(1,0,-.075*this.extension(),1,0,0);
    if (p === 'jump') c.rotate(-.06);
    const bob = p === 'walk' ? Math.sin(this.stride)*3 : p === 'idle' ? Math.sin(frame*.075+this.id)*1.8 : 0;
    c.translate(0,bob); c.lineJoin = 'round'; c.lineCap = 'round';
    if (this.id) drawEmber(c, this, frame); else drawRivet(c, this);
    c.restore();
  }
}

function plate(c, pts, fill, width = 3.4) { shape(c,pts,fill,INK,width); }
function bolt(c,x,y,r=3) { oval(c,x,y,r,r,'#d7dfbb',INK,1.5); line(c,[x-1,y+1,x+1,y-1],INK,1); }
function joint(c,x,y,r) {
  oval(c,x,y,r,r,'#526774',INK,3); oval(c,x,y,r*.57,r*.57,'#8fa597',INK,1.8);
  line(c,[x-2,y+2,x+2,y-2],INK,1.4);
}
function limb(c, points, width, color) {
  line(c,points,INK,width+6); line(c,points,color,width);
}

function tinBoot(c, x, y, angle, dark) {
  c.save(); c.translate(x,y); c.rotate(angle);
  plate(c,[-16,-29,9,-32,18,-13,31,-8,34,0,-18,0,-22,-9],dark?'#648c8c':'#8ad8c4');
  shape(c,[-17,-9,11,-10,18,-14,31,-8,34,-1,-18,-1],'#47666e');
  line(c,[-17,-4,31,-4],INK,2); line(c,[-11,-24,4,-26,9,-18],'#d2ebcb',3);
  bolt(c,8,-11,2.7); c.restore();
}
function gauntlet(c, x, y, angle, far) {
  c.save(); c.translate(x,y); c.rotate(angle);
  plate(c,[-24,-16,-10,-21,15,-19,28,-10,28,9,17,18,-10,21,-26,11],far?'#599b99':'#86d6be',4);
  shape(c,[-22,6,-6,13,15,10,26,4,27,10,16,17,-10,20,-25,11],'#477a7d');
  plate(c,[-26,-13,-18,-18,-11,-13,-10,14,-18,18,-26,10],'#d1ac61',2.4);
  line(c,[-7,-14,9,-15,16,-13],'#e1f1cb',3);
  for(let i=0;i<3;i++) line(c,[10+i*6,-9,13+i*6,-5,13+i*6,3],INK,1.8);
  bolt(c,-4,7,2.6); c.restore();
}
function robotFace(c) {
  line(c,[-15,-185,-22,-211],INK,4); oval(c,-23,-213,5,5,'#ffc66c',INK,2);
  plate(c,[-34,-176,-28,-193,-13,-201,17,-199,35,-186,37,-167,27,-154,-16,-153,-32,-162],'#79b9ac',4);
  shape(c,[-27,-188,-13,-198,15,-196,26,-188,-3,-191,-23,-180],'#c1e3c5');
  plate(c,[-21,-180,-7,-187,34,-184,38,-178,31,-165,-14,-164,-23,-169],'#263d46',2.5);
  shape(c,[-13,-177,1,-179,1,-170,-13,-169],'#fff097');
  shape(c,[12,-180,28,-179,25,-172,12,-171],'#fff097');
  line(c,[-10,-158,17,-158,24,-162],INK,2.5);
  joint(c,-29,-171,8); bolt(c,22,-191,2);
}
function drawRivet(c,f) {
  const p=f.pose, e=f.extension(), walk=p==='walk'?Math.sin(f.stride)*13:0;
  const kick=p==='heavy'?e:0, air=p==='jump'?13:0;
  const lunge=p==='light'?Math.max(0,e):0;
  const back=[-45-walk-lunge*18,-32-air], front=[40+walk+107*kick+lunge*7,-31-air-61*kick];
  limb(c,[-16,-79,-34,-59,...back],21,'#5a777d'); joint(c,-34,-58,12);
  tinBoot(c,back[0],back[1]+30,-.02,true);
  limb(c,[15,-80,37+kick*48,-58-kick*39,...front],22,'#648f8b');
  joint(c,37+kick*48,-58-kick*39,13);
  tinBoot(c,front[0],front[1]+28,-kick*.68,false);
  plate(c,[-36,-101,-13,-109,25,-104,32,-83,17,-71,-18,-73,-36,-84],'#678b87');
  for(let y=-100;y<-76;y+=6) line(c,[-23,y,22,y+1],INK,2.4);
  const rear=p==='win'?[-77,-206]:[-59-lunge*8,-112+lunge*6];
  limb(c,[-34,-139,-62,-125,...rear],18,'#59777e'); gauntlet(c,...rear,p==='win'?-1.35:-.7,true);
  // A boiler shell, enamel panels and a stamped maker's number.
  plate(c,[-45,-141,-36,-157,-14,-165,22,-160,41,-145,37,-118,19,-98,-16,-96,-37,-112],'#78bcad',4);
  shape(c,[-42,-140,-31,-149,-28,-121,-13,-109,17,-108,36,-130,35,-117,18,-99,-16,-97,-37,-112],'#518b8b');
  plate(c,[-20,-145,7,-151,29,-143,22,-120,-8,-115,-23,-124],'#a3ddbf',2.5);
  print(c,'07',1,-125,17,INK,'center',true);
  for(const [x,y] of [[-28,-146],[27,-143],[-24,-112],[13,-106]]) bolt(c,x,y,2.6);
  plate(c,[-26,-156,-10,-164,27,-159,33,-153,13,-148,-12,-149],'#edac60',2.5);
  robotFace(c);
  const guard=p==='block', win=p==='win', strike=p==='light'||p==='special';
  const ex=guard?32:win?57:strike?37+43*e:33, ey=guard?-122:win?-155:strike?-110-17*e:-112;
  const hand=guard?[39,-161]:win?[61,-193]:strike?[61+64*e,-131-6*e]:[55,-138];
  limb(c,[0,-139,ex,ey,...hand],16,'#9dac93'); joint(c,ex,ey,10);
  plate(c,[-30,-147,-18,-158,-3,-156,12,-144,10,-127,-6,-119,-24,-124,-33,-135],'#8fd5c0');
  shape(c,[-30,-140,-17,-152,-3,-151,4,-145,-15,-147,-27,-134],'#d3e8c2');
  line(c,[-22,-125,-5,-124,9,-134],'#558a87',3); bolt(c,-8,-135,4);
  gauntlet(c,...hand,guard?-1.3:win?-1.6:strike?0:-.47,false);
}

function fire(c,x,y,s,phase=0) {
  c.save(); c.translate(x,y); c.scale(s,s); const w=Math.sin(phase)*3;
  plate(c,[-14,2,-21,-10,-13,-28,-11,-17,0,-44,3+w,-58,13,-37,10,-26,20,-36,24,-18,21,-4,7,6],'#ec624d',2.8);
  shape(c,[-10,0,-12,-9,-6,-22,-5,-13,5,-33,9,-22,7,-12,15,-17,13,-4,4,2],'#ffc263');
  shape(c,[-3,0,0,-10,3,-8,6,-18,8,-8,6,-1],'#fff2b8'); c.restore();
}
function mageBoot(c,x,y,angle,back) {
  c.save(); c.translate(x,y); c.rotate(angle);
  plate(c,[-10,-41,10,-44,9,-13,18,-7,24,-4,22,0,-12,0,-16,-8],back?'#45384a':'#544353');
  shape(c,[-7,-39,5,-41,2,-18,-4,-12],'#96606a');
  line(c,[-10,-32,8,-36], '#e6a062',3); line(c,[-10,-25,6,-28],'#d6895b',2);
  line(c,[-10,-4,18,-4],'#c28f72',2); c.restore();
}
function mageHand(c,x,y,angle) {
  c.save(); c.translate(x,y); c.rotate(angle);
  plate(c,[-13,-7,-5,-11,3,-13,12,-12,17,-15,16,-10,7,-5,19,-7,17,-3,7,2,0,6,-9,5], '#f0b48a',2.5);
  line(c,[-2,-6,6,-9], '#aa6c67',1.4); c.restore();
}
function emberHat(c,frame) {
  const flutter=Math.sin(frame*.08)*3;
  // Split flame tip and a broad crescent brim are readable even in silhouette.
  plate(c,[-35,-181,-45,-195,-39,-209,-54,-221,-39,-221,-60,-242+flutter,-30,-234,-18,-220,-13,-233,4,-218,10,-201,25,-186], '#c34549',4);
  shape(c,[-49,-237+flutter,-30,-229,-22,-215,-8,-201,-29,-206,-36,-215,-32,-217],'#ff9859');
  shape(c,[-38,-204,-19,-200,6,-195,17,-186,-29,-182], '#833649');
  plate(c,[-45,-192,-22,-194,12,-189,22,-182,10,-177,-34,-185],'#e3a55c',2);
  plate(c,[-73,-193,-54,-191,-39,-191,-13,-186,12,-184,40,-187,52,-184,38,-175,16,-170,-15,-170,-49,-178,-66,-184], '#e2674f',3.6);
  shape(c,[-61,-187,-35,-186,-8,-178,22,-178,43,-183,35,-177,14,-172,-15,-172,-48,-180],'#823849');
  line(c,[-54,-188,-34,-188,-9,-182,14,-181],'#ffc17a',2.4);
  shape(c,[-11,-184,-3,-191,3,-184,-4,-178],'#ffe09a',INK,1.5);
}
function drawEmber(c,f,frame) {
  const p=f.pose, e=f.extension(), kick=p==='heavy'?e:0, a=p==='jump'?16:0;
  const walk=p==='walk'?Math.sin(f.stride)*12:0, wind=Math.sin(frame*.07)*4;
  const rear=[-40-walk,-a], lead=[36+walk+103*kick,-a-85*kick];
  limb(c,[-7,-82,-28,-53,rear[0],rear[1]-20],16,'#76515b'); mageBoot(c,...rear,-.04,true);
  limb(c,[12,-77,35+kick*40,-52-kick*40,lead[0]-kick*12,lead[1]-18],15,'#a96d69'); mageBoot(c,...lead,-kick*.72,false);
  // The cape and its lining move independently of the planted feet.
  plate(c,[-15,-156,-36,-147,-48,-124,-66,-104,-81,-91+wind,-66,-90,-89,-67+wind,-57,-74,-44,-87,-50,-66,-27,-77,-12,-108,3,-133],'#af3946',3.5);
  shape(c,[-26,-143,-41,-126,-53,-104,-77,-74,-58,-80,-43,-93,-33,-110],'#eb664d');
  line(c,[-32,-136,-46,-110,-64,-89],'#ffae67',2.5);
  const rearHand=p==='win'?[-42,-172]:p==='hurt'?[-63,-126]:[-52,-109];
  limb(c,[-12,-139,-36,-110,...rearHand],11,'#ad494b'); mageHand(c,...rearHand,-1);
  plate(c,[-18,-146,2,-156,23,-143,24,-127,9,-101,26,-74,43,-64,22,-61,19,-51,2,-62,-15,-66,-38,-57,-29,-77,-35,-74,-19,-101,-25,-126],'#dc5b4b',3.6);
  shape(c,[-20,-132,-8,-130,1,-109,-7,-91,-22,-70,-32,-61,-26,-77,-17,-102],'#983c4b');
  shape(c,[11,-96,16,-86,22,-75,34,-66,20,-66,15,-60,6,-68,-4,-70],'#ff9860');
  plate(c,[-23,-101,10,-106,14,-99,-21,-92],'#463947',2); shape(c,[-4,-103,4,-105,6,-98,-2,-96],'#ffcd76',INK,1.4);
  shape(c,[-18,-94,-11,-96,-19,-77,-34,-67],'#f7b65f',INK,1.8);
  plate(c,[-22,-178,-7,-187,15,-180,21,-167,27,-161,22,-157,20,-147,10,-142,-3,-145,-10,-154,-24,-156],'#edb18a',3);
  shape(c,[13,-174,19,-168,17,-163,6,-164], '#aa6e6c');
  line(c,[6,-165,17,-166],INK,2.4); oval(c,14,-164,1.6,1.6,'#fff1b9'); line(c,[14,-152,19,-153],INK,1.6);
  plate(c,[-33,-178,-15,-183,8,-177,16,-174,6,-168,-6,-164,-9,-150,-17,-144,-17,-152,-30,-143,-26,-155,-39,-151,-30,-164,-37,-162],'#73364a',2.8);
  shape(c,[-29,-172,-12,-178,1,-175,-12,-168,-17,-155,-20,-166],'#e46c52');
  oval(c,-6,-153,3.7,5,'#ffce72',INK,1.3);
  emberHat(c,frame);
  plate(c,[-24,-150,-12,-145,2,-146,16,-151,20,-145,8,-134,-7,-130,-23,-140],'#ffc071',2.8);
  const strike=p==='light'||p==='special', guard=p==='block', win=p==='win';
  const elbow=guard?[26,-113]:win?[29,-157]:strike?[35+27*e,-116-6*e]:[27,-114];
  const hand=guard?[38,-157]:win?[39,-193]:strike?[51+53*e,-134-4*e]:[49,-140];
  limb(c,[5,-137,...elbow,...hand],12,'#bd4c48');
  const dx=hand[0]-elbow[0],dy=hand[1]-elbow[1];
  c.save(); c.translate(...elbow); c.rotate(Math.atan2(dy,dx));
  const len=Math.hypot(dx,dy);
  plate(c,[1,-8,len-7,-10,len-2,-7,len-2,8,len-9,10,1,7],'#554253',2.4);
  line(c,[len-14,-8,len-14,8],'#ffbd65',3.4); c.restore();
  mageHand(c,...hand,guard||win?-1:.04);
  if (p==='idle'||p==='win'||p==='special'&&e<.1) fire(c,hand[0]+10,hand[1]-12,.38,frame*.12);
}
