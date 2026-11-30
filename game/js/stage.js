const INK = '#20222c';
const PAPER = '#fff0cb';
const FLOOR = 613;

function shape(c, points, fill, outline = null, width = 3) {
  c.beginPath(); c.moveTo(points[0], points[1]);
  for (let i = 2; i < points.length; i += 2) c.lineTo(points[i], points[i + 1]);
  c.closePath();
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (outline) { c.strokeStyle = outline; c.lineWidth = width; c.stroke(); }
}
function line(c, points, color, width = 2) {
  c.beginPath(); c.moveTo(points[0], points[1]);
  for (let i = 2; i < points.length; i += 2) c.lineTo(points[i], points[i + 1]);
  c.strokeStyle = color; c.lineWidth = width; c.stroke();
}
function oval(c, x, y, rx, ry, color, outline = null, width = 2) {
  c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  if (color) { c.fillStyle = color; c.fill(); }
  if (outline) { c.strokeStyle = outline; c.lineWidth = width; c.stroke(); }
}
function box(c, x, y, w, h, color) { c.fillStyle = color; c.fillRect(x, y, w, h); }
function print(c, text, x, y, size, color, align = 'left', display = false) {
  c.save(); c.translate(x, y);
  c.textAlign = align; c.fillStyle = color;
  if (display) { c.transform(1, 0, -.12, 1, 0, 0); c.font = `900 ${size}px Impact, 'Arial Black', sans-serif`; }
  else c.font = `bold ${size}px 'Courier New', monospace`;
  c.fillText(text, 0, 0); c.restore();
}

class KilnRoof {
  constructor() {
    this.layer = document.createElement('canvas');
    this.layer.width = 1280; this.layer.height = 800;
    const c = this.layer.getContext('2d');
    this.drawSky(c); this.drawFoundry(c); this.drawPlatform(c);
  }
  drawSky(c) {
    box(c, 0, 60, 1280, 570, '#e8a38e');
    const sky = c.createLinearGradient(0, 95, 0, 555);
    sky.addColorStop(0, '#be8994'); sky.addColorStop(.55, '#efb098'); sky.addColorStop(1, '#f4ca9c');
    box(c, 0, 64, 1280, 495, sky);
    oval(c, 753, 327, 127, 127, '#ffe0a0');
    c.save(); c.clip();
    for (let y = 351; y < 467; y += 9) box(c, 620, y, 267, (y - 330) / 30, '#eeb49a');
    c.restore();
    // Staggered ink dots and wind-sheared clouds keep the sky print-like at game speed.
    for (let row = 0; row < 18; row++) for (let col = 0; col < 184; col++) {
      const r = Math.max(0, 1.5 - row * .07 + .22 * Math.sin(col * .13));
      oval(c, col * 7 + 3 * (row % 2), 67 + row * 7, r, r, '#aa7886');
    }
    for (const [x,y,w] of [[18,239,215],[232,207,106],[363,290,170],[888,232,234],[1030,310,165],[590,250,64],[151,327,140]]) {
      shape(c,[x,y,x+w*.28,y-4,x+w*.39,y-12,x+w*.66,y-10,x+w*.71,y-6,x+w*.9,y-5,x+w,y,x+w*.68,y+2,x+w*.3,y+2], '#f7c9ad');
      box(c,x+w*.18,y+6,w*.6,2,'#e6ab9b');
    }
    for (let i = 0; i < 5; i++) {
      const x = 523 + 19*i, y = 263 + Math.sin(i * 1.6)*9;
      line(c,[x-5,y-2,x,y+1,x+5,y-3],'#926e77',1.5);
    }
  }
  drawFoundry(c) {
    const far = '#bb8e92', mid = '#9e7e87', near = '#786c7b';
    for (let i = 0; i < 37; i++) {
      const x = i*37-10, y = 372+38*Math.sin(i*3.92)+15*Math.cos(i*2.1);
      box(c,x,y,31+(i%3)*8,510-y,far);
      if (i%3===1) { box(c,x+6,y-9,14,10,far); box(c,x+12,y-23,2,16,far); }
    }
    const chimney = (x,y,w,h,col) => {
      shape(c,[x,y,x+w,y,x+w*1.38,y+h,x-w*.35,y+h],col);
      box(c,x-2,y-2,w+4,5,col);
      for (let i=1;i<=3;i++) box(c,x-1,y+i*11,w+2,4,'#c7928e');
    };
    chimney(259,313,15,161,mid); chimney(296,334,12,145,mid);
    chimney(993,276,23,210,mid); chimney(1032,324,17,162,mid);
    for (const [x,y,s] of [[125,364,1],[885,368,.8],[1128,339,.9]]) {
      c.save(); c.translate(x,y); c.scale(s,s);
      shape(c,[-38,12,-24,0,21,-2,41,12],mid); box(c,-35,12,72,37,mid);
      line(c,[-28,48,-33,113,25,48,32,113,-28,49],mid,5); c.restore();
    }
    for (let i = 0; i < 15; i++) {
      const x = i*94-28, y = 438 + 21*Math.sin(i*5.82);
      shape(c,[x,y+4,x+30,y-10,x+31,y,x+61,y-10,x+61,y,x+96,y-13,x+96,526,x,526],mid);
      for(let j=0;j<5;j++) box(c,x+7+j*17,y+13,9,4,'#d0a09a');
    }
    // The gantries frame the roof and leave the central play area open.
    for (const side of [0,1]) {
      c.save(); if (side) { c.translate(1280,0); c.scale(-1,1); }
      const y = side ? 282 : 243;
      shape(c,[0,y,143,y+20,197,y+17,195,y+26,0,y+13],near);
      line(c,[18,y+8,81,y-18,148,y+20,84,y-5,36,y+10],near,3);
      line(c,[77,y-20,71,488,89,488,84,y-20],near,4);
      for(let h=y+24;h<460;h+=32) line(c,[75,h,86,h+16,74,h+31],near,2);
      line(c,[177,y+24,177,y+90,172,y+97,168,y+94],near,2);
      c.restore();
    }
    box(c,0,494,1280,63,'#635f71');
    for(let x=0;x<1280;x+=76) {
      box(c,x,470+Math.sin(x)*8,42,26,near);
      box(c,x+12,505,36,4,'#ab8c8e');
    }
    c.save(); c.lineWidth=3; c.strokeStyle='#71616c';
    for (let i=0;i<2;i++) { c.beginPath(); c.moveTo(-15,262+i*9); c.quadraticCurveTo(125,339+i*8,292,314+i*9); c.stroke(); }
    c.restore();
  }
  drawPlatform(c) {
    const iron = '#41434f', rim = '#8e7981';
    box(c,0,547,1280,29,iron);
    for(let x=0;x<=1280;x+=98) {
      line(c,[x,549,x,506],iron,5); box(c,x-4,504,8,5,rim);
      line(c,[x,539,x+98,539],rim,2);
    }
    box(c,0,508,1280,4,iron);
    // Foreground machinery has large value groups, with details confined to the edges.
    box(c,-8,419,153,133,iron); box(c,0,414,151,7,rim);
    box(c,12,431,107,76,'#585563');
    for(let y=437;y<495;y+=9) { box(c,19,y,86,5,'#353b49'); box(c,20,y,85,1,'#8c7881'); }
    box(c,1183,415,97,137,iron); box(c,1180,410,100,7,rim);
    oval(c,1226,462,33,33,'#333a49',rim,3);
    for(let i=0;i<6;i++) { c.save(); c.translate(1226,462); c.rotate(i*Math.PI/3); shape(c,[3,-2,12,-23,23,-13,15,-3], '#65616e'); c.restore(); }
    oval(c,1226,462,6,6,rim);
    box(c,0,560,1280,122,'#8a7880'); box(c,0,560,1280,5,'#e1ae96');
    for(let x=-600;x<1900;x+=133) line(c,[640+(x-640)*.62,565,x,685],'#675f6d',2);
    [575,597,633,663].forEach(y => { box(c,0,y,1280,2,'#645e6c'); box(c,0,y+2,1280,1,'#ae8c8a'); });
    for(let x=0;x<1280;x+=50) { box(c,x,650,25,3,'#b1918e'); box(c,x+9,657,5,1,'#574f60'); }
    box(c,0,675,1280,8,'#393e4b');
    box(c,0,683,1280,6,'#b99179');
    for(let x=-10;x<1280;x+=39) shape(c,[x,683,x+20,683,x+13,689,x-7,689],'#53505d');
  }
  paint(c, frame) {
    c.drawImage(this.layer, 0, 0);
    for (let i = 0; i < 20; i++) {
      const x = (i * 187 + frame * (.17 + i%3*.05)) % 1280;
      const y = 553 - ((i * 63 + frame * .32) % 225);
      shape(c,[x,y,x+2,y-5,x+3,y-2,x+1,y+2],i%3 ? '#ffcf93' : '#ffe5aa');
    }
  }
}
