import { cyan, coral, gold, white, ink, box, circle, poly, glow, rock, enemy } from './art.js';
import { distance } from './encounter.js';

const violet='#d590ff';
function ring(c,x,y,r,color,width=2,progress=1) {
  c.beginPath();
  c.arc(x,y,r,-Math.PI/2,Math.PI*(2*progress-.5));
  c.strokeStyle=color;
  c.lineWidth=width;
  c.stroke();
}

export function spaceWeather(c,s,t,three) {
  // Parallax is tied to the ship's displacement rather than the render rate.
  for (let i=0;i<115;i++) {
    const depth=(i%3+1)*.09;
    const x=(1024+i*391.41-s.ship.x*depth+t*depth*33)%1024-56;
    const y=(768+i*i*27.83-s.ship.y*depth)%768-68;
    circle(c,x,y,.55+depth*4,i%3?'#7bacff9a':'#fff2cd');
  }
  for (const pod of s.pods) {
    const {x,y}=pod;
    if(s.towing && distance(s.ship,pod)<=260) {
      c.save();
      c.strokeStyle='#68ffc7';
      c.lineWidth=3;
      c.setLineDash([10,6]);
      c.lineDashOffset=t*100;
      c.beginPath();
      c.moveTo(s.ship.x,s.ship.y);
      c.lineTo(x,y);
      c.stroke();
      c.restore();
    }
    glow(c,x,y,40+6*Math.sin(t*6),'#43ffb878');
    ring(c,x,y,23,'#72ffc5',3,pod.life/8);
    box(c,x-15,y-15,30,30,'#10483e',6);
    box(c,x-10,y-3,20,6,'#8fffd2');
    box(c,x-3,y-10,6,20,'#8fffd2');
  }
  if (s.well) {
    const {x,y,life}=s.well;
    c.save();
    c.translate(x,y);
    c.globalAlpha=Math.min(1,life);
    glow(c,0,0,220,'#9565ff90');
    for (let i=0;i<6;i++) {
      c.rotate(Math.PI/3);
      c.save();
      c.rotate(-t*1.7);
      c.beginPath();
      c.moveTo(0,22);
      c.bezierCurveTo(150,22,77,-110,-64,-127);
      c.bezierCurveTo(77,-85,106,5,0,22);
      c.fillStyle=i%2?'#a688ff66':'#7afaff55';
      c.fill();
      c.restore();
    }
    circle(c,0,0,33,'#070620');
    ring(c,0,0,34,violet,4);
    ring(c,0,0,42,white,2,life/8);
    c.restore();
  }
  for (const r of s.rocks) {
    const f=Math.min(1,r.delay/1.65);
    circle(c,r.x,r.y,90,'#ff553e29');
    ring(c,r.x,r.y,90,'#fa715caa');
    ring(c,r.x,r.y,90,coral,6,f);
    ring(c,r.x,r.y,12+74*f,'#ff956b99',2);
    for (let n=0;n<4;n++) {
      const a=Math.PI*n/2;
      box(c,r.x+78*Math.cos(a)-3,r.y+78*Math.sin(a)-3,6,6,white);
    }
    const x=r.x-112*f,y=r.y-146*f;
    poly(c,'#ff9f4466',x-125,y-165,x+24,y-20,x-23,y+21);
    glow(c,x,y,68,'#ff7841da');
    if(!three)rock(c,x,y,1.04-.52*f,t*1.6);
  }
}

function beam(c,x,y,a,w,color) {
  c.save();
  c.translate(x,y);
  c.rotate(a);
  box(c,0,-w/2,1200,w,color);
  c.restore();
}

function flagship(c,e,t) {
  const kraken=e.kind==='kraken';
  const color=kraken?violet:gold;
  const rage=e.hp<=e.maxHp/2;
  if (e.fire<=1.35) {
    beam(c,e.x,e.y,e.angle,96,'#ff493728');
    beam(c,e.x,e.y,e.angle,3+7*(1-e.fire/1.35),coral);
  }
  c.save();
  c.translate(e.x,e.y);
  glow(c,0,0,112,color+'65');
  c.rotate(e.angle);
  if (kraken) {
    for (let i=0;i<8;i++) {
      c.save();
      c.rotate(i*Math.PI/4+t*.28);
      const curl=23*Math.sin(t*3+i*1.3);
      for (let j=0;j<13;j++) {
        const x=38+j*5.2,y=curl*Math.sin(j*.32)+j*j*.18;
        circle(c,x,y,14-j*.82,ink);
        circle(c,x,y,12-j*.82,j%2?'#8252bf':'#ac73e4');
        circle(c,x,y-3,3-j*.19,'#e2c4ff');
      }
      c.restore();
    }
  } else {
    for (const side of [-1,1]) {
      c.save();
      c.scale(1,side);
      poly(c,ink,-66,-20,-58,-78,17,-71,77,-44,39,-26);
      poly(c,'#a24b38',-61,-24,-54,-72,14,-65,69,-44,29,-29);
      poly(c,gold,-50,-69,13,-62,62,-44,-9,-50);
      box(c,-26,-56,71,20,ink,6);
      box(c,0,-52,60,10,'#adbed6',3);
      box(c,49,-52,12,10,coral);
      for (let k=0;k<3;k++) box(c,-51+8*k,-52,4,14,gold);
      c.restore();
    }
  }
  circle(c,0,0,56,ink);
  circle(c,0,0,49,kraken?'#633697':'#794049');
  for (let i=0;i<8;i++) {
    c.save();
    c.rotate(i*Math.PI/4-t*.42);
    poly(c,color,34,-11,47,-16,52,0,47,16,34,11);
    box(c,41,-4,7,8,ink);
    c.restore();
  }
  circle(c,0,0,33,ink);
  circle(c,0,0,25,rage?coral:color);
  circle(c,8,0,16,'#191635');
  circle(c,15,-4,7,white);
  if (e.fire<1.35) glow(c,20,0,70*(1-e.fire/1.35),'#ff7945');
  c.restore();
}

export function adversary(c,e,p,t,three) {
  if (three) {
    if(e.boss && e.fire<=1.35) {
      beam(c,e.x,e.y,e.angle,96,'#ff49372a');
      beam(c,e.x,e.y,e.angle,3+7*(1-e.fire/1.35),coral);
    }
    if(e.kind==='rammer'&&e.fire>0&&e.fire<=.85) beam(c,e.x,e.y,e.angle,4,'#ffc849ae');
    if(e.kind==='mirror'&&e.fire>.75) ring(c,e.x,e.y,26,white,3);
    if(e.kind==='leech'&&distance(e,p)<110) {
      c.beginPath();c.moveTo(e.x,e.y);c.lineTo(p.x,p.y);
      c.strokeStyle='#6dff95aa';c.lineWidth=4;c.stroke();
    }
    return;
  }
  if (e.boss) return flagship(c,e,t);
  if (e.kind==='rammer') {
    if (e.fire>0 && e.fire<=.85) beam(c,e.x,e.y,e.angle,4,'#ffc849ae');
    c.save();
    c.translate(e.x,e.y);
    c.rotate(e.angle);
    poly(c,ink,30,0,-21,-22,-13,0,-21,22);
    poly(c,gold,25,0,-17,-17,-9,0,-17,17);
    poly(c,'#ad323f',10,0,-13,-8,-8,0,-13,8);
    circle(c,3,0,4,white);
    if (e.fire<0) glow(c,-20,0,36,'#ff8430');
    c.restore();
    return;
  }
  if (e.kind==='leech') {
    if (distance(e,p)<110) {
      c.beginPath();
      c.moveTo(e.x,e.y);
      c.lineTo(p.x,p.y);
      c.strokeStyle='#83ff8f99';
      c.lineWidth=5+Math.sin(t*19)*3;
      c.stroke();
    }
    glow(c,e.x,e.y,34,'#64ff8c80');
    for (let j=0;j<6;j++) {
      const a=t*4+j*Math.PI/3;
      circle(c,e.x+Math.cos(a)*14,e.y+Math.sin(a)*14,5,'#8bfd91');
    }
    circle(c,e.x,e.y,12,ink);
    circle(c,e.x,e.y,7,'#8bfd91');
    return;
  }
  enemy(c,e,p,t);
}

export function flightEffects(c,s,t) {
  const p=s.ship;
  const d=Math.hypot(p.vx,p.vy);
  if (d>35) {
    for (let n=1;n<9;n++) {
      const k=n*.016;
      circle(c,p.x-p.vx*k,p.y-p.vy*k,11-n,s.boosting?'#53e7fd61':'#649df024');
    }
  }
  if (s.hull<50) {
    for(let j=0;j<9;j++) {
      const f=(t*1.6+j/9)%1;
      circle(c,p.x-20*Math.cos(p.heading)-p.vx*f*.26+Math.sin(j*13)*6,
        p.y-20*Math.sin(p.heading)-p.vy*f*.26-f*36,4+f*9,'#899abc50');
    }
  }
}

export function burst(c,fx) {
  if (fx.type==='supply') {
    ring(c,fx.x,fx.y,20+fx.age*37,'#6affc9',5);
    return;
  }
  if (fx.type==='beam') {
    beam(c,fx.x,fx.y,fx.angle,76*(1-fx.age),'#ff674aaa');
    beam(c,fx.x,fx.y,fx.angle,30*(1-fx.age),white);
    return;
  }
  const r=fx.type==='collapse'?150:fx.type==='impact'?90:fx.type==='blast'?110:fx.type==='spark'?18:46;
  glow(c,fx.x,fx.y,r*(1-fx.age),fx.type==='hit'?cyan:'#ff963acc');
  if (r>40) ring(c,fx.x,fx.y,r*fx.age,fx.type==='hit'?cyan:gold,4*(1-fx.age));
  for(let i=0;i<13;i++) {
    const d=r*fx.age*(.6+(i%3)*.2);
    circle(c,fx.x+d*Math.cos(i*2.4),fx.y+d*Math.sin(i*2.4),5-4*fx.age,i%2?gold:coral);
  }
}
