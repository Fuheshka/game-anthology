import { at, gradient, ink, oval, path, poly, star } from './art.js';
import { arena, warningTicks } from './logic.js';

const messages = {
  meteors: [['Метеориты','Выйди из круга'],['Meteors','Leave the circle']],
  portals: [['Порталы','Смени сторону арены'],['Portals','Warp across the arena']],
  vortex: [['Воронка','Прыгай, чтобы вырваться'],['Vortex','Jump to break free']],
  springs: [['Грибы','Наступи и взлети'],['Mushrooms','Step on one to bounce']],
  lightning: [['Молнии','Перепрыгни разряд'],['Lightning','Jump over the bolts']],
  moon: [['Лунный бой','Прыгай выше'],['Moon fight','Jump higher']]
};

export function banner(c,phase,w,h,en) {
  const [name,hint]=messages[phase.kind][en?1:0];
  const soon=phase.age<0;
  const scale=Math.min(w/505,h/550,1.38);
  const y=w/h<1.08?h*.26:h<540?h*.208:h-34*scale;
  at(c,w/2,y,scale);
  c.font='900 20px Arial, sans-serif';
  c.textBaseline='middle';
  const a=c.measureText(name).width;
  c.font='700 18px Arial, sans-serif';
  const half=(a+c.measureText(hint).width+76)/2;
  const accent=soon?'#ffce38':'#77f8ee';
  const progress=soon?1+phase.age/warningTicks:1-phase.age/phase.duration;
  c.fillStyle=gradient(c,-22,22,'#354e79','#18253e');
  c.strokeStyle=ink;
  c.lineWidth=4;
  c.beginPath();
  c.roundRect(-half,-22,2*half,44,13);
  c.fill();
  c.stroke();
  poly(c,[15-half,17,half-15,17],null,'#111b32',4);
  poly(c,[15-half,17,15-half+(2*half-30)*progress,17],null,accent,3);
  c.fillStyle=accent;
  c.textAlign='left';
  if(soon) {
    poly(c,[12-half,8,23-half,-12,34-half,8],accent);
    poly(c,[23-half,-5,23-half,0],null,ink,3);
    oval(c,23-half,4,1.6,1.6,ink);
  } else star(c,23-half,-2,12,accent);
  c.fillStyle='#fff';
  c.fillText(hint,half-c.measureText(hint).width-19,-1);
  c.fillStyle=accent;
  c.font='900 20px Arial, sans-serif';
  c.fillText(name,42-half,-1);
  c.restore();
}

function meteor(c,age,reduced) {
  if(age>80 || age < -170) return;
  if(age>=0) {
    c.globalAlpha=1-age/80;
    oval(c,0,0,124,67,'#742d32a1','#ffdd6b',6);
    oval(c,0,0,103,53,'#482539','#f66532',7);
    for(let i=0;i<12;i++) {
      const angle=i*Math.PI/6;
      const d=42+i%4*11;
      const x=Math.cos(angle), y=Math.sin(angle)*.55;
      poly(c,[0,0,d*x,d*y,(d+19)*x+9,(d+19)*y-9,115*x,115*y],null,'#ff9f38',4);
    }
    const r=118+age*.9;
    oval(c,0,0,r,r*.55,null,'#fff7bb',5);
    return;
  }
  const progress=Math.min(1,-age/150);
  oval(c,0,0,126,69,'#fb313599','#a73329',6);
  oval(c,0,0,118,65,null,'#ffef96',4);
  oval(c,0,0,113*progress,62*progress,'#ffb13c45','#fff8c7',4);
  for(let i=0;i<4;i++) {
    at(c,Math.cos(i*Math.PI/2)*123,Math.sin(i*Math.PI/2)*68,1,i*Math.PI/2);
    poly(c,[19,0,-6,-12,-6,12],'#ffeb6a','#a32b23',4);
    c.restore();
  }
  if(age < -93 || reduced) return;
  at(c,-age*.72,age*4.7,1,.2);
  path(c,'M-31 5 Q-49 -45 -13 -92 L-6 -63 L5 -151 Q23 -99 19 -69 L32 -85 Q55 -30 29 16Z','#ff6829','#9d372b',4);
  path(c,'M-22 8 Q-27 -19 -13 -54 L-5 -32 L6 -95 Q30 -37 20 11Z','#ffdf3e',null);
  poly(c,[-33,-9,-14,-32,14,-31,34,-9,28,18,6,32,-21,25],'#893e39',ink,5);
  poly(c,[-24,-6,-12,-24,10,-23,23,-6,8,1,-2,-9,-16,6],'#e67a48');
  poly(c,[-19,17,-4,5,20,11,9,23],'#522c3b');
  c.restore();
}

function portal(c,age,side,t) {
  const color=side>0?'#ff72da':'#58edff';
  const shade=side>0?'#9d226b':'#155eb4';
  oval(c,0,0,82,45,age<0?'#17244387':'#262143',ink,6);
  oval(c,0,0,78,43,null,color,8);
  oval(c,0,0,65,34,null,shade,6);
  for(let i=0;i<8;i++) {
    const a=i*Math.PI/4+t*side*2;
    star(c,Math.cos(a)*77,Math.sin(a)*43,7,'#fffad9',a);
    if(age>=0) {
      const f=(t*1.5+i*.37)%1;
      oval(c,Math.cos(a)*60,Math.sin(a)*28-70*f,3,7,color);
    }
  }
  at(c,0,0,1,0,-side);
  path(c,'M-24 -8 H0 V-18 L26 0 L0 18 V8 H-24Z',color,null);
  c.restore();
}

function mushroom(c,t) {
  const y=4*Math.sin(t*6);
  oval(c,0,0,81,44,'#312a496f','#ffe972',4);
  at(c,0,y,.92);
  path(c,'M-34 -30 L-43 1 Q-46 31 0 31 Q48 31 42 0 L32 -34Z','#ffe8b4',ink,5);
  oval(c,-15,11,3,7,ink);
  oval(c,15,11,3,7,ink);
  path(c,'M-75 -24 C-75 -102 75 -102 75 -24 C75 10 -75 10 -75 -24Z','#e94749',ink,6);
  path(c,'M-68 -22 Q0 4 68 -22 Q59 -3 0 -3 Q-55 -3 -68 -22','#b22240',null);
  for (const x of [-48,48]) oval(c,x,-38,12,10,'#fff2b7');
  path(c,'M-24 -45 L0 -66 L24 -45 H11 V-26 H-11 V-45Z','#fff9d4',null);
  c.restore();
}

function vortex(c,t) {
  c.save();
  c.scale(1,.55);
  const swirl=c.createRadialGradient(0,0,5,0,0,385);
  swirl.addColorStop(0,'#191444');
  swirl.addColorStop(.36,'#7829bcd9');
  swirl.addColorStop(1,'#9750da00');
  oval(c,0,0,385,385,swirl);
  c.rotate(t*2);
  for(let i=0;i<6;i++) {
    c.rotate(Math.PI/3);
    path(c,'M45 0 Q128 -106 334 18 Q145 -68 45 0','#ddaeff',null);
    star(c,268,-13,12,'#fff8b6',t);
  }
  oval(c,0,0,76,76,'#1d1945','#f1a3ff',8);
  c.restore();
}

function lightning(c,front,rx,ry,t) {
  const x=Math.min(rx-14,front);
  if(x<0) return;
  const extent=Math.sqrt(1-(x/rx)**2)*ry*.55;
  for(const side of [-1,1]) {
    at(c,x*side,0,1,0,side);
    const line=[];
    for(let i=0;i<=16;i++) line.push(15*Math.sin(i*13.7+t*22),extent*(i/8-1));
    poly(c,line,null,'#4044d367',42);
    poly(c,line,null,'#3d56cf',13);
    poly(c,line,null,'#9dfcff',8);
    poly(c,line,null,'#fffcd8',4);
    path(c,'M24 -55 L-10 -47 L-33 3 L-8 2 L-27 44 L32 -14 L9 -14Z','#ffdb27',ink,5);
    c.restore();
  }
}

export function drawHazard(c,g,phase,reduced) {
  const {rx,ry}=arena(g);
  const {kind,age,zones,front}=phase;
  const t=reduced?0:(age+warningTicks)/120;
  c.save();
  if(kind!=='meteors' && age<0) c.globalAlpha=.53;
  if(zones) for(const zone of zones) {
    at(c,zone.x,zone.y*.55,kind==='meteors'?zone.r/126:zone.r/80);
    if(kind==='meteors') meteor(c,age-zone.delay,reduced);
    if(kind==='portals') portal(c,age,Math.sign(zone.x),t);
    if(kind==='springs') mushroom(c,t);
    c.restore();
  }
  if(kind==='vortex') vortex(c,t);
  if(kind==='lightning') lightning(c,front,rx,ry,t);
  if(kind==='moon') {
    oval(c,0,0,rx,ry*.55,'#493ac26b','#fff1a0',5);
    for(let i=0;i<35;i++) {
      const a=i*2.4,d=.99*Math.sqrt(i/35);
      star(c,Math.cos(a)*rx*d,Math.sin(a)*ry*d*.55,5+4*Math.sin(t*5+i),'#fffbd6',a);
    }
    path(c,'M-5 -83 A84 84 0 1 0 84 20 Q-28 48 -5 -83','#fff5a9','#efb742',5);
    star(c,44,-42,29,'#fffcd6',.12);
  }
  c.restore();
}
