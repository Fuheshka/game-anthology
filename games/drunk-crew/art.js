// Static scenery is painted once per mount. All coordinates use the 1280×720 stage.
export const cyan = '#52e9ec', coral = '#ff7066', gold = '#ffcd54';
export const white = '#f5f6ff', muted = '#a2b4d9', ink = '#0b1128';

export function box(c, x, y, w, h, color, r = 0) {
  c.fillStyle = color;
  if (!r) return c.fillRect(x,y,w,h);
  c.beginPath();
  c.roundRect(x,y,w,h,r);
  c.fill();
}

export function circle(c,x,y,r,color) {
  c.fillStyle = color;
  c.beginPath();
  c.arc(x,y,r,0,Math.PI*2);
  c.fill();
}

export function poly(c, color, ...coords) {
  c.beginPath();
  for (let i = 0; i < coords.length; i+=2) c.lineTo(coords[i],coords[i+1]);
  c.closePath();
  c.fillStyle = color;
  c.fill();
}

export function label(c, str, x, y, size, color = white, align = 'left', weight = 700) {
  c.font = weight+' '+size+'px system-ui, sans-serif';
  c.fillStyle = color;
  c.textAlign = align;
  c.textBaseline = 'middle';
  c.fillText(str,x,y);
}

export function glow(c,x,y,r,color) {
  const light = c.createRadialGradient(x,y,0,x,y,r);
  light.addColorStop(0,color);
  light.addColorStop(1,color.slice(0,7)+'00');
  circle(c,x,y,r,light);
}

function planet(c) {
  c.save();
  c.translate(1048,92);
  c.rotate(-.29);
  glow(c,0,0,315,'#ff6e6955');
  function ring(front) {
    for (const [radius,w,color] of [[334,2,'#fd96a6'],[308,14,'#c16d93'],[280,22,'#ffa486'],[260,5,'#ffe0a6'],[243,4,'#b5749d']]) {
      c.beginPath();
      c.ellipse(0,0,radius,radius*.205,0,front?0:Math.PI,front?Math.PI:Math.PI*2);
      c.strokeStyle = color;
      c.lineWidth = w;
      c.stroke();
    }
  }
  ring(false);
  const shade = c.createLinearGradient(-80,-150,60,150);
  shade.addColorStop(0,'#ffda9a');
  shade.addColorStop(.36,'#fa836c');
  shade.addColorStop(.7,'#be4f73');
  shade.addColorStop(1,'#422f69');
  circle(c,0,0,151,shade);
  c.save();
  c.clip();
  for (let i = 0; i < 22; i++) {
    const y = i*13-150;
    c.beginPath();
    c.moveTo(-165,y-8);
    c.quadraticCurveTo(-40,y+45,165,y);
    c.strokeStyle = ['#ffdda532','#8b2c5829','#ffcda537'][i%3];
    c.lineWidth = 3+(i*7)%13;
    c.stroke();
  }
  const shadow = c.createRadialGradient(-112,-91,40,-100,-120,290);
  shadow.addColorStop(0,'#fa968500');
  shadow.addColorStop(.65,'#75225311');
  shadow.addColorStop(1,'#22184ab0');
  circle(c,0,0,151,shadow);
  c.restore();
  ring(true);
  c.restore();
}

export function rock(c,x,y,k,angle) {
  c.save();
  c.translate(x,y);
  c.rotate(angle);
  c.scale(k,k);
  poly(c,'#232644',-41,-7,-26,-33,9,-42,36,-23,45,8,14,38,-22,33,-41,17);
  poly(c,'#62628c',-41,-7,-26,-33,9,-42,36,-23,10,-14,-7,9,-36,13);
  poly(c,'#9080a2',-41,-7,-26,-33,9,-42,25,-31,-18,-25);
  poly(c,'#424468',10,-14,36,-23,45,8,23,15,-7,9);
  circle(c,-11,-12,9,'#424467');
  circle(c,17,2,5,'#2e3356');
  circle(c,-22,17,4,'#131c3b');
  c.restore();
}

export function makeSky(menu) {
  const canvas = document.createElement('canvas');
  canvas.width = 1280;
  canvas.height = 720;
  const c = canvas.getContext('2d');
  let seed = 587;
  const rand = () => ((seed = Math.imul(seed,16807) >>> 0) / 4294967296);
  box(c,0,0,1280,720,'#080e25');
  glow(c,810,210,600,'#4c3473aa');
  glow(c,205,540,500,'#12559961');
  for (let n=0;n<160;n++) {
    const x = rand()*1280;
    glow(c,x,555-x*.38+rand()*200-100,rand()*130+25,n%2?'#4056c312':'#9c419310');
  }
  for (let n=0;n<740;n++) {
    const x=rand()*1280, y=rand()*720, r=.45+rand()**4*1.65;
    c.globalAlpha = .25+rand()*.72;
    circle(c,x,y,r,n%2?'#badeff':'#fff3f9');
    if (n%29 === 0) {
      glow(c,x,y,16,'#66bcff66');
      poly(c,white,x-6,y,x-1,y-1,x,y-9,x+1,y-1,x+6,y,x+1,y+1,x,y+9,x-1,y+1);
    }
  }
  c.globalAlpha = 1;
  if (menu==='stars') return canvas;
  if (menu) {
    planet(c);
    for (const args of [[1234,425,1.4,.32],[1138,453,.4,-.2],[676,114,.48,-.35],[646,145,.2,.6],[-22,401,1.35,.1],[42,445,.29,.1]]) rock(c,...args);
    for (const [x,y,w] of [[518,349,162],[694,392,170],[1015,423,93],[539,105,108],[1195,278,140],[810,423,80]]) {
      const streak=c.createLinearGradient(x-w,y+50,x,y);
      streak.addColorStop(0,'#738ad500');
      streak.addColorStop(1,'#9ab8f6');
      poly(c,streak,x-w,y+w*.3,x,y-2,x,y+1);
    }
  } else {
    c.save();
    c.translate(215,57);
    c.scale(.58,.58);
    c.globalAlpha=.29;
    planet(c);
    c.restore();
    rock(c,12,510,1.6,.7);
    rock(c,86,534,.4,.3);
    box(c,0,0,1280,720,'#040d2552');
  }
  return canvas;
}

export function astronaut(c,x,y,color,k=1) {
  c.save();
  c.translate(x,y);
  c.scale(k,k);
  box(c,-24,-2,48,31,ink,10);
  box(c,-19,1,38,25,color,7);
  box(c,-7,10,14,9,ink,2);
  box(c,-5,12,6,3,cyan);
  box(c,-24,-27,48,38,ink,17);
  box(c,-21,-24,42,32,color,15);
  box(c,-13,-21,18,3,'#ffffffa0',2);
  box(c,-16,-15,36,20,ink,9);
  box(c,-10,-12,14,3,'#47658a',2);
  box(c,-2,-7,3,7,white,2);
  box(c,9,-7,3,7,white,2);
  box(c,-25,-11,8,14,white,3);
  c.restore();
}

export function ship(c,p,time,boost) {
  c.save();
  c.translate(p.x,p.y);
  c.rotate(p.heading);
  const flame = (boost ? 60 : 20) + Math.sin(time*46)*6;
  for (const y of [-13,13]) {
    glow(c,-28,y,boost?44:20,'#48c9ffaf');
    poly(c,cyan,-20,y-5,-24-flame,y,-20,y+5);
    poly(c,white,-20,y-3,-19-flame*.65,y,-20,y+3);
  }
  poly(c,ink,-29,-25,38,0,-29,25,-18,0);
  poly(c,coral,-26,-23,22,0,-26,23,-17,0);
  poly(c,'#91a5cc',-25,-15,11,-11,36,0,11,11,-25,15,-16,0);
  poly(c,white,-24,-12,10,-10,36,0,5,6,-22,6,-16,0);
  poly(c,ink,4,-7,17,-5,24,0,17,5,4,7);
  poly(c,cyan,8,-5,16,-3,21,0,8,2);
  for (const y of [-13,13]) {
    box(c,-25,y-4,19,8,'#344263',3);
    box(c,-25,y-3,4,6,cyan);
  }
  c.rotate(p.aim-p.heading);
  box(c,0,-4,32,8,ink);
  box(c,0,-2,32,4,gold);
  circle(c,0,0,10,ink);
  circle(c,0,0,6,gold);
  c.restore();
}

export function enemy(c,e,p,t) {
  c.save();
  c.translate(e.x,e.y);
  c.rotate(Math.atan2(p.y-e.y,p.x-e.x));
  const sentry=e.kind==='sentry';
  const color=sentry?'#e48bff':coral;
  glow(c,0,0,32,color+'66');
  for (const side of [-1,1]) {
    c.scale(1,side);
    poly(c,color,-17,0,-14,-17,15,-21,1,-12,9,0);
    poly(c,'#7a2951',-15,0,-11,-14,6,-18,-4,-11,3,0);
    if (sentry) box(c,-3,-15,25,6,'#efbaff',3);
    c.scale(1,side);
  }
  circle(c,0,0,13,color);
  circle(c,0,0,10,ink);
  circle(c,4,0,6,color);
  circle(c,6,0,3,white);
  if (sentry && e.fire < .45) glow(c,18,0,15+Math.sin(t*23)*4,'#ff4569');
  c.restore();
}
