const canvas = document.querySelector('#arena');
const ctx = canvas.getContext('2d');
const screen = document.querySelector('#options');
const playButton = document.querySelector('#start');
const audioButton = document.querySelector('#audio');

class CircuitMatch {
  constructor() {
    this.stage = new KilnRoof(); this.sound = new FoundryAudio();
    this.fighters = [new Fighter(0),new Fighter(1)];
    this.input = new DuelInput(() => this.openMenu(), () => this.advance());
    this.soundChoice = null; this.last = 0; this.lag = 0;
    const query = new URLSearchParams(location.search);
    this.preview(query.get('shot') || 'cover', query.has('shot'));
    playButton.onclick = () => this.advance();
    document.querySelector('#menu').onclick = () => this.openMenu();
    document.querySelector('#resume').onclick = () => screen.close();
    document.querySelector('#restart').onclick = () => { screen.close(); this.newMatch(); };
    screen.onclose = () => { this.input.clear(); this.lag = 0; document.activeElement.blur(); };
    audioButton.onclick = () => { this.soundChoice = !this.sound.enabled; this.setSound(this.soundChoice); audioButton.blur(); };
    window.addEventListener('blur', () => { if (this.mode === 'fight') this.openMenu(); });
    document.addEventListener('visibilitychange', () => { if (document.hidden && this.mode === 'fight') this.openMenu(); });
    this.render(); requestAnimationFrame(t => this.loop(t));
  }
  setSound(on) {
    this.sound.enable(on); audioButton.setAttribute('aria-pressed', String(on));
    audioButton.setAttribute('aria-label', on ? 'Mute sound' : 'Enable sound');
    document.querySelector('#audio-label').textContent = on ? 'SOUND ON' : 'SOUND OFF';
  }
  status(text) { document.querySelector('#announcement').textContent = text; }
  openMenu() {
    if (screen.open) return;
    document.querySelector('#menu-title').textContent = this.mode === 'fight' || this.mode === 'intro' ? 'Match paused' : 'Match menu';
    this.input.clear(); screen.showModal();
  }
  advance() {
    if (this.mode === 'result' && !this.champion) this.nextRound(!this.winner);
    else if (this.mode === 'preview' || this.mode === 'result') this.newMatch();
  }
  newMatch() {
    this.setSound(this.soundChoice ?? true);
    this.wins = [0,0]; this.round = 0; this.champion = false; this.nextRound();
  }
  nextRound(replay = false) {
    if (!replay) this.round++;
    this.mode = 'intro'; this.still = false; this.intro = 82; this.frame = 0;
    this.clock = 3600; this.freeze = 0; this.shots = []; this.sparks = []; this.call = null;
    this.winner = null; this.reason = ''; this.firstHit = true;
    this.fighters.forEach(f => f.reset()); this.input.clear(); playButton.hidden = true;
    this.status(`Round ${this.round}. Rivet versus Ember.`); this.sound.play('bell');
  }
  preview(preset, still) {
    this.mode = 'preview'; this.still = still; this.round = 1; this.wins = [0,0];
    this.frame = 74; this.clock = 58*60; this.shots = []; this.sparks = []; this.freeze = 0;
    this.winner = null; this.champion = false; this.reason = ''; this.call = null;
    const [r,e] = this.fighters;
    if (preset === 'special') {
      this.clock = 34*60; r.hp=72; e.hp=86; r.meter=94; e.meter=0;
      r.x=361; r.pose='block'; e.x=927; e.pose=e.move='special'; e.age=e.spec.special[0];
      this.shots.push({x:454,y:FLOOR-149,dir:-1,owner:e});
      this.sparks.push({x:429,y:FLOOR-153,dir:1,kind:'block',age:3});
      this.call={id:0,text:'GUARD',life:30};
    } else if (preset === 'ko') {
      this.round = 3; this.wins=[2,1]; this.clock=18*60; this.champion=true; this.winner=r; this.reason='K.O.';
      r.x=478; r.pose='win'; r.hp=28; r.meter=100; e.x=797; e.hp=0; e.meter=66; e.pose='down';
    } else {
      r.x=519; r.pose=r.move='light'; r.age=r.spec.light[0]; e.x=702; e.pose='hurt';
      r.meter=66; e.meter=56;
      this.sparks.push({x:683,y:FLOOR-170,dir:1,kind:'light',age:3});
      this.call={id:0,text:'FIRST STRIKE',life:32};
    }
    playButton.hidden=still;
  }
  loop(time) {
    this.lag += Math.min(80, time-(this.last || time)); this.last=time;
    while (this.lag >= 1000/60) {
      if (!screen.open) this.tick();
      this.lag -= 1000/60;
    }
    this.render(); requestAnimationFrame(t=>this.loop(t));
  }
  tick() {
    if (this.mode==='preview') { if (!this.still) this.frame++; return; }
    if (this.mode==='result') { this.frame++; return; }
    if (this.mode==='finish') {
      this.finishAge++;
      if (this.finishAge%4===0) {
        this.frame++; this.ageEffects();
        for(const f of this.fighters) {
          f.y=Math.max(0,f.y-7); f.x=Math.max(76,Math.min(1204,f.x+f.slide)); f.slide*=.87;
        }
      }
      if (this.finishAge===31) this.settle();
      if (this.finishAge>=110) {
        this.mode='result'; playButton.textContent=this.champion?'REMATCH  ▶':this.winner?'NEXT ROUND  ▶':'REPLAY ROUND  ▶'; playButton.hidden=false;
      }
      return;
    }
    this.sound.music();
    if (this.mode==='intro') {
      this.frame++; this.intro--;
      if (!this.intro) { this.mode='fight'; this.status('Fight!'); this.input.clear(); }
      return;
    }
    if (this.freeze>0) { this.freeze--; return; }
    this.frame++; this.clock--; this.ageEffects();
    const [a,b]=this.fighters;
    a.update(this.input,b); b.update(this.input,a);
    this.separate();
    // Collect both contacts before applying stun so simultaneous strikes trade fairly.
    const contacts=[];
    for (const f of this.fighters) {
      const target=this.fighters[1-f.id];
      if (!f.active()) continue;
      if (f.move==='special') {
        this.shots.push({owner:f,dir:f.face,x:f.x+f.face*98,y:FLOOR-f.y-149});
        f.spent=true; this.sound.play('special');
      } else if (f.meleeContact(target)) {
        contacts.push([f,target,f.move,f.face,target.guard]); f.spent=true;
      }
    }
    this.shots = this.shots.filter(s => {
      s.x += s.dir*s.owner.spec.special[3];
      const target=this.fighters[1-s.owner.id], height=FLOOR-s.y-target.y;
      if (Math.abs(target.x-s.x)<51 && height>-4 && height<230) {
        contacts.push([s.owner,target,'special',s.dir,target.guard,s]); return false;
      }
      return s.x>-100 && s.x<1380;
    });
    for (const hit of contacts) this.impact(...hit);
    this.input.tick();
    if (!a.hp || !b.hp || !this.clock) this.endRound();
  }
  separate() {
    const [a,b]=this.fighters, limit=x=>Math.max(75,Math.min(1205,x));
    a.x=limit(a.x); b.x=limit(b.x);
    const dx=b.x-a.x, gap=78-Math.abs(dx);
    if (gap<=0 || Math.abs(a.y-b.y)>100) return;
    const sign=dx>=0?1:-1;
    a.x=limit(a.x-sign*gap/2); b.x=limit(a.x+sign*78); a.x=b.x-sign*78;
  }
  ageEffects() {
    this.sparks=this.sparks.filter(s=>++s.age<16);
    if (this.call && --this.call.life<=0) this.call=null;
  }
  impact(source,target,type,dir,blocked,projectile) {
    const counter=!!target.move && target.age<target.spec[target.move][0];
    target.receive(source.spec[type][4]+(counter&&!blocked?3:0),dir,type,blocked);
    source.meter=Math.min(100,source.meter+(type==='special'?0:blocked?5:12));
    this.freeze=Math.max(this.freeze,type==='light'?2:3);
    this.sparks.push({x:target.x-dir*(blocked?49:27),y:projectile?.y ?? FLOOR-source.y-(type==='heavy'?106:153),dir:blocked?-dir:dir,kind:blocked?'block':type,age:0,projectile});
    if (!blocked) { source.streak++; source.comboTime=37; }
    let label=blocked?'GUARD':counter?'COUNTER':this.firstHit?'FIRST STRIKE':source.streak>1?`${source.streak} HIT` : '';
    if (!blocked) this.firstHit=false;
    if (label) this.call={id:blocked?target.id:source.id,text:label,life:42};
    this.sound.play(blocked?'block':type==='special'?'heavy':type);
  }
  endRound() {
    const [a,b]=this.fighters; this.mode='finish'; this.finishAge=0;
    this.winner=a.hp===b.hp?null:a.hp>b.hp?a:b;
    this.reason=!this.winner?'DRAW':!a.hp||!b.hp?'K.O.':'TIME UP';
    if (this.winner) this.wins[this.winner.id]++;
    this.champion=this.wins.includes(2); this.sound.play('ko'); this.call=null;
    this.status(this.winner?`${this.winner.spec.name} wins the ${this.champion?'match':'round'}.`:'Draw. Replay this round.');
  }
  settle() {
    for (const f of this.fighters) {
      f.pose=!this.winner?'idle':f===this.winner?'win':f.hp?'hurt':'down';
      f.move=''; f.slide=0; f.y=0;
      if (f.pose==='down') f.x=Math.max(285,Math.min(995,f.x));
    }
    this.shots=[];
  }
  render() {
    const c=ctx; c.save(); c.fillStyle=INK; c.fillRect(0,0,1280,800);
    this.stage.paint(c,this.frame);
    c.save(); c.beginPath(); c.rect(0,65,1280,624); c.clip();
    const [r,e]=this.fighters;
    const paintOrder=r.move && !e.move?[e,r]:this.fighters;
    paintOrder.forEach(f=>f.paint(c,this.frame));
    this.shots.forEach(s=>drawProjectile(c,s,this.frame));
    this.sparks.forEach(s=>{
      if (s.projectile && s.age<3) drawProjectile(c,s.projectile,this.frame);
      drawSpark(c,s);
    });
    c.restore();
    drawHud(c,this); drawFooter(c,this);
    if (this.call) drawCall(c,this.call);
    if (this.reason && (this.mode!=='finish'||this.finishAge>10)) drawVerdict(c,this);
    if (this.mode==='intro') drawBanner(c,this.intro>28?`ROUND ${this.round}`:'FIGHT!',640,318,58);
    c.restore();
  }
}

function drawProjectile(c,s,frame) {
  c.save(); c.translate(s.x,s.y); c.scale(s.dir,1);
  const robot=s.owner.id===0, hot=robot?'#8af3df':'#ffbd5b', dark=robot?'#438a90':'#c44a49';
  shape(c,[-164,2,-103,-7,-136,-15,-63,-13,-91,-28,-30,-19,-6,-25,17,-16,30,-1,17,15,-13,21,-70,15,-113,23,-89,9],dark,INK,2.8);
  shape(c,[-116,-3,-62,-4,-83,-15,-31,-10,-11,-19,9,-13,24,-1,9,12,-17,13,-56,6,-82,12,-65,3],hot);
  shape(c,[-64,0,-30,-4,-38,-8,-8,-8,13,-2,8,6,-17,8,-9,3],PAPER);
  if(robot) { c.lineWidth=3; c.strokeStyle='#31535b'; for(let i=0;i<3;i++) { c.beginPath(); c.ellipse(-12-i*16,0,4,15-i*2,0,0,Math.PI*2); c.stroke(); } }
  for(let i=0;i<6;i++) { const dx=92+(i*31+frame*2)%112, y=Math.sin(i*18+frame*.2)*18; line(c,[-dx,y,-dx-11-i*2,y+2],hot,2); }
  c.restore();
}
function drawSpark(c,s) {
  const guard=s.kind==='block', t=s.age/16;
  c.save(); c.translate(s.x,s.y); c.scale(s.dir,1); c.globalAlpha=1-t*.82;
  const spread=.72+t*.65; c.scale(spread,spread);
  if (guard) {
    c.save(); c.rotate(-.06); c.beginPath(); c.moveTo(-21,-72); c.quadraticCurveTo(45,-29,28,32); c.quadraticCurveTo(16,58,-16,73); c.quadraticCurveTo(30,18,-3,-42); c.closePath(); c.fillStyle='#9ff9ea'; c.fill(); c.strokeStyle='#385d69'; c.lineWidth=3; c.stroke(); c.restore();
  }
  const n=12, pts=[];
  for(let i=0;i<n*2;i++) {
    const angle=i*Math.PI/n+.21, radius=i%2?11+(i%3)*3:32+((i*43)%44);
    pts.push(Math.cos(angle)*radius*(guard?.63:1.05),Math.sin(angle)*radius);
  }
  shape(c,pts,guard?'#8debe4':'#ffbd51',INK,2.5);
  c.save(); c.scale(.60,.63); shape(c,pts,'#fff6cd'); c.restore();
  for(let i=0;i<14;i++) {
    const a=i*2.4, distance=47+i%4*9+t*69, len=9+(i*13)%20;
    c.save(); c.rotate(a); shape(c,[distance,0,distance+len,-2,distance+len+6,0,distance+4,3],i%3===0?INK:guard?'#d6fff0':'#ffdc82'); c.restore();
  }
  c.restore();
}

function circuitMark(c,x,y,size,color) {
  c.save(); c.translate(x,y); c.scale(size/32,size/32);
  shape(c,[0,23,14,2,25,2,11,23,18,23,32,2,40,2,22,30,0,30],color); c.restore();
}
function portrait(c,id,x,y) {
  c.save(); c.translate(x,y);
  shape(c,[0,0,86,0,78,71,0,71],id?'#7c444c':'#477775',INK,3);
  c.save(); c.clip();
  for(let i=-64;i<100;i+=9) line(c,[i,71,i+65,0],id?'#96535a':'#568a83',3);
  if(!id) { c.translate(44,221); c.scale(1.02,1.02); robotFace(c); }
  else { c.translate(36,229); c.scale(-1.14,1.14); drawEmber(c,{pose:'idle',extension:()=>0},3); }
  c.restore(); c.restore();
}
function drawHud(c,m) {
  box(c,0,0,1280,61,'#1b2029'); box(c,0,60,1280,4,'#edc584');
  circuitMark(c,31,15,34,'#f5c769'); print(c,'CINDER CIRCUIT',86,43,31,PAPER,'left',true);
  line(c,[342,18,342,45],'#6a6669',1); print(c,'LOCAL VERSUS',361,37,14,'#bbb6aa');
  for(const f of m.fighters) {
    const right=!!f.id, q=x=>right?1280-x:x, align=right?'right':'left';
    const color=f.spec.color;
    shape(c,[q(30),83,q(523),83,q(553),110,q(541),156,q(30),156],'#222831',INK,2);
    portrait(c,f.id,right?1164:31,84);
    print(c,`P${f.id+1}`,q(130),110,15,color,align);
    print(c,f.spec.name,q(165),114,34,PAPER,align,true);
    for(let i=0;i<2;i++) { const x=q(502-i*20); shape(c,[x,94,x+6,100,x,106,x-6,100],m.wins[f.id]>i?'#ffce73':'#4a4e55','#999184',1); }
    shape(c,[q(125),124,q(533),124,q(526),145,q(120),145],'#50424a');
    if (f.hp>0) {
      c.save(); c.clip(); const x=q(124), end=q(124+409*f.hp/100);
      box(c,Math.min(x,end)-2,124,Math.abs(end-x)+4,22,color);
      box(c,Math.min(x,end)-2,124,Math.abs(end-x)+4,4,right?'#ffd1a3':'#d4f6d5');
      for(let i=1;i<10;i++) line(c,[q(124+i*41),124,q(119+i*41),145],'#343c442e',2);
      c.restore();
    }
  }
  shape(c,[566,77,714,77,707,133,693,158,587,158,573,133],'#20252f',INK,3);
  line(c,[578,81,701,81],'#f3c572',3);
  print(c,String(Math.ceil(m.clock/60)).padStart(2,'0'),640,133,57,PAPER,'center',true);
  print(c,`ROUND ${String(Math.max(1,m.round)).padStart(2,'0')}`,640,151,13,'#f2c779','center');
  print(c,'FIRST TO 2',640,177,13,INK,'center');
}
function drawFooter(c,m) {
  box(c,0,689,1280,111,'#20252e'); box(c,0,750,1280,2,'#464a52');
  for(const f of m.fighters) {
    const right=!!f.id, q=x=>right?1280-x:x, align=right?'right':'left';
    print(c,right?'CINDER WAVE':'COIL DRIVER',q(32),711,15,PAPER,align);
    print(c,f.meter>=100?'READY':`${Math.floor(f.meter)}%`,q(372),711,14,f.spec.color,right?'left':'right');
    for(let i=0;i<10;i++) {
      const x=32+i*34.5;
      shape(c,[q(x+6),719,q(x+34),719,q(x+28),735,q(x),735],'#46505a');
      const fraction=Math.min(1,Math.max(0,(f.meter-i*10)/10));
      if(fraction>0) { c.save(); c.clip(); const end=q(x+34*fraction); box(c,Math.min(q(x),end),719,Math.abs(end-q(x)),17,f.spec.color); c.restore(); }
    }
  }
  print(c,'KILN ROOFTOP',640,716,21,'#e0d4bb','center',true);
  print(c,'FOUNDRY DISTRICT',640,736,12,'#9da0a3','center');
  const footer = (x,id,name,keys) => {
    box(c,x,768,31,19,ROSTER[id].color); print(c,`P${id+1}`,x+15,782,13,INK,'center');
    print(c,name,x+41,782,14,PAPER); print(c,keys,x+111,782,13,'#bfc2c1');
  };
  footer(32,0,'RIVET','WASD  /  F G H'); footer(931,1,'EMBER','ARROWS  /  NUM 1 2 3');
}
function drawCall(c,call) {
  const right=!!call.id,x=right?1249:31, side=right?-1:1, align=right?'right':'left';
  c.save(); c.translate(x,184);
  const w=34+call.text.length*12;
  shape(c,[0,0,side*w,0,side*(w-12),29,0,29],INK);
  box(c,right?-4:0,0,4,29,ROSTER[call.id].color); print(c,call.text,side*14,21,19,PAPER,align,true); c.restore();
}
function drawBanner(c,text,x,y,size) {
  c.save(); c.translate(x,y); c.transform(1,0,-.17,1,0,0);
  c.font=`900 ${size}px Impact, 'Arial Black', sans-serif`; c.textAlign='center'; c.lineJoin='round';
  c.lineWidth=9; c.strokeStyle=INK; c.strokeText(text,4,5); c.strokeText(text,0,0);
  c.fillStyle='#ffd375'; c.fillText(text,0,0); c.restore();
}
function drawVerdict(c,m) {
  drawBanner(c,m.reason,640,287,107);
  shape(c,[486,306,805,306,793,338,474,338],INK);
  const label=m.winner?`${m.winner.spec.name} WINS ${m.champion?'THE MATCH':'THE ROUND'}`:'ROUND REPLAY';
  print(c,label,640,329,20,PAPER,'center',true);
}

const match = new CircuitMatch();
