import { colors, sprite } from './sprites.js';

export function box(c,x,y,w,h,color) {
  c.fillStyle = color;
  c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));
}
export function glow(c,x,y,r,color) {
  const fill = c.createRadialGradient(x,y,0,x,y,r);
  fill.addColorStop(0,color);
  fill.addColorStop(1,color.slice(0,7)+'00');
  box(c,x-r,y-r,r*2,r*2,fill);
}
export function oval(c,x,y,w,h,color) {
  c.fillStyle = color;
  c.beginPath();
  c.ellipse(x,y,w,h,0,0,Math.PI*2);
  c.fill();
}
function gradient(c,y,h,from,to) {
  const g = c.createLinearGradient(0,y,0,y+h);
  g.addColorStop(0,from);
  g.addColorStop(1,to);
  box(c,0,y,480,h,g);
}
function brick(c,x,y,w,h,face='#28304b',top='#475373') {
  box(c,x,y,w,h,'#0d1121');
  box(c,x+1,y,w-2,h-2,face);
  box(c,x+1,y,w-2,1,top);
  box(c,x+1,y+1,1,h-4,'#a2daff18');
  box(c,x+2,y+h-3,w-3,1,'#00000039');
}
function pillar(c,x,y) {
  for (let j=0;j<8;j++) brick(c,x-10,y-j*16,20,16);
  for (const off of [-8,-4,4,8]) box(c,x+off,y-106,2,107,'#0d122563');
  for (const off of [0,6,-91,-98]) brick(c,x-14,y+off,28,7,'#353f60','#627499');
  brick(c,x-18,y+12,36,8);
}
function torch(c,x,y,time) {
  box(c,x-2,y,4,12,'#0d1020');
  box(c,x-1,y,2,10,'#a45938');
  box(c,x-5,y,10,4,'#47253a');
  box(c,x-5,y,10,1,'#ef9952');
  const a = Math.sin(time*9+x);
  glow(c,x,y-4,39+a*3,'#ff672794');
  glow(c,x,y-4,17,'#ff9935bf');
  for(let j=0;j<13+a*2;j++) {
    const w = j<3 ? 3 : j<8 ? 4 : 2;
    const t = Math.round(Math.sin(j*.36+time*8+x)*j*.17);
    box(c,x-w+t,y-j-1,w*2,1,j>7?'#ff7722':'#ffc033');
    if (j<8) box(c,x-1+t,y-j-1,3,1,'#fff7ad');
  }
  for (let i=0;i<4;i++) {
    const p=(time*15+i*7+x)%24;
    box(c,x+Math.sin(p+i)*4,y-6-p,1,2,'#ffbc55');
  }
}
function dice(seed) {
  return () => ((seed = (Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
}
function hall(c) {
  const rand = dice(192);
  gradient(c,0,158,'#162044','#51c4c1');
  for (let i=0;i<110;i++) box(c,rand()*480,rand()*118,1,1,'#b6ffffbb');
  for (let k=0;k<3;k++) {
    const x=100+k*140;
    glow(c,x,118,81,'#8dfbe19e');
    for(let j=0;j<6;j++) {
      const tx=x-59+24*j, y=75+rand()*40;
      box(c,tx-6,y,12,75,'#306885');
      for(let i=0;i<15;i++) box(c,tx-i/2,y-14+i,i+1,1,'#306885');
      box(c,tx,y-21,1,9,'#306885');
      for(let i=0;i<3;i++) box(c,tx-2,y+4+i*7,2,3,'#6dcac1');
    }
  }
  for(let layer=0;layer<3;layer++) {
    const color = ['#245073','#1a3857','#152638'][layer];
    for(let x=-5;x<490;x+=3) {
      const y=109+layer*13+Math.sin(x*.04+layer)*8+rand()*6;
      box(c,x,y,4,60,color);
      if (rand()<.36) for(let i=0;i<10;i++) {
        const w = (i%4)*1.2+i*.44;
        box(c,x-w,y-21+i*2,w*2+1,3,color);
      }
    }
  }
  for (const x of [100,240,380]) {
    for (let i=0;i<140;i++) {
      const d = Math.abs(i-70);
      const h = 91-Math.sqrt(Math.max(0,61**2-d*d));
      box(c,x+i-70,0,1,h,'#101329');
    }
    for(let i=0;i<15;i++) {
      c.save();
      c.translate(x,91);
      c.rotate((i-7)*Math.PI/15);
      brick(c,-7,-71,14,12,i%2?'#363e5c':'#2c334f');
      c.restore();
    }
    for(const side of [-1,1]) {
      for (let i=0;i<13;i++) {
        const xx=x+side*(43+rand()*16);
        const yy=65+rand()*36;
        box(c,xx,47,1,yy-47,'#101c26');
        for(let j=52;j<yy;j+=5) box(c,xx+rand()*4-2,j,3,3,rand()>.5?'#17514f':'#237367');
      }
    }
  }
  gradient(c,0,76,'#0b1022','#0b102200');
  gradient(c,128,52,'#0b102200','#090d1d');
  for(const x of [30,170,310,450]) {
    pillar(c,x,137);
    box(c,x-7,54,14,73,'#551d3c');
    box(c,x-5,54,10,68,'#9e2c46');
    box(c,x-1,59,2,17,'#e59054');
    for (let j=0;j<7;j++) box(c,x-j,80-Math.abs(3-j),2*j+1,2,'#f3b860');
  }
  gradient(c,0,66,'#090b1dfc','#090b1d00');
  for(let j=0;j<13;j++) for(let i=-1;i<22;i++)
    brick(c,i*24+(j%2)*12,149+j*10,24,10,'#20283e','#38415b');
  for(const x of [100,240,380]) {
    const id = (x-100)/140;
    glow(c,x,131,49,colors[id]+'88');
    for(let j=0;j<3;j++) {
      const w=42+j*4;
      brick(c,x-w,144+j*5,w*2,6,'#333b59','#737f91');
    }
    box(c,x-39,144,78,1,colors[id]);
    oval(c,x,144,23,3,'#091021bc');
  }
  gradient(c,154,46,'#080b1c33','#080b19ef');
  gradient(c,200,70,'#080b19ef','#070b16b5');
}
function dungeon(c,g) {
  const rand=dice(g.seed);
  box(c,0,0,480,270,'#0d1120');
  const faces = [['#24344a','#26394d','#29384a'],['#352b48','#332943','#2f2943'],
    ['#213f45','#1c373e','#223944'],['#3f303e','#392c3e','#382c39'],['#312439','#332639','#36283d']][g.map?[2,3,4][g.act]:g.room-1];
  for(let y=52;y<249;y+=16) for(let x=16;x<464;x+=16) {
    box(c,x,y,16,16,'#131e3080');
    box(c,x,y,15,15,faces[Math.floor(rand()*3)]);
    box(c,x,y,14,1,'#ffffff0b');
    for(let i=0;i<4;i++) box(c,x+rand()*12,y+rand()*13,1+rand()*2,1,'#090d202e');
  }
  c.strokeStyle='#9fc6c125';
  c.lineWidth=1;
  for(const r of [44,49,66]) {
    c.beginPath();
    c.arc(240,149,r,0,Math.PI*2);
    c.stroke();
  }
  for(let i=0;i<16;i++) {
    c.save();
    c.translate(240,149);
    c.rotate(i*Math.PI/8);
    c.strokeRect(-3,54,6,6);
    c.restore();
  }
  for(let j=0;j<3;j++) for(let x=-12;x<480;x+=24) {
    brick(c,x+(j%2)*12,24+j*10,24,10);
    brick(c,x+(j%2)*12,248+j*10,24,10);
  }
  for(let y=40;y<252;y+=16) {
    brick(c,0,y,16,16);
    brick(c,464,y,16,16);
  }
  for(let i=0;i<4;i++) {
    for(let j=0;j<4;j++) for(let k=0;k<g.corners[i];k+=16)
      brick(c,i%2 ? 448-k : 16+k,(i<2 ? 42 : 186)+16*j,16,16);
  }
  for (let x=0;x<480;x+=96) {
    brick(c,x+8,29,24,27,'#353d5c','#586280');
    brick(c,x+8,243,24,14);
  }
  if (g.map) {
    for (let i=0;i<60;i++) {
      const x=Math.floor(rand()*466),y=rand()<.5 ? 52 : 247;
      if (g.act===0) {
        const length=6+rand()*19;
        box(c,x,y===52?y:y-length,1,length,'#165549');
        for(let j=0;j<length;j+=4) box(c,x-2+rand()*3,y===52?y+j:y-j,3,3,j%8?'#318360':'#1e634e');
      } else if(g.act===1){
        glow(c,x,y,16,'#fc480944');
        box(c,x,y,6,2,'#ef6028');
        box(c,x+2,y+2,3,1,'#ffbf55');
      } else {
        const h=rand()*11;
        box(c,x,y-h,4,h,'#7952ad');
        box(c,x,y-h,1,h,'#ceb1ff');
        glow(c,x,y,9,'#bb71ff57');
      }
    }
  }
  gradient(c,53,20,'#07091689','#07091600');
  gradient(c,227,23,'#07091600','#07091677');
}
export function scenery() {
  const buffer = document.createElement('canvas');
  buffer.width=480;
  buffer.height=270;
  let last;
  return (c,g,time,roles) => {
    if (last !== (g?.seed ?? null)) {
      const b=buffer.getContext('2d');
      if (g) dungeon(b,g);
      else hall(b);
      last=g?.seed ?? null;
    }
    c.drawImage(buffer,0,0);
    if (g) {
      if (g.map) for(let i=0;i<34;i++) {
        const y=244-(time*(6+i%7)+i*31)%184;
        box(c,25+(i*67)%430+Math.sin(time+i)*5,y,1,1,['#8cfa99','#ff9a4c','#d4a2ff'][g.act]);
      }
      for(let x=20;x<480;x+=96) {
        torch(c,x,48,time);
        torch(c,x,255,time);
      }
    } else {
      for(const x of [30,170,310,450]) torch(c,x,109,time);
      for(let i=0;i<72;i++) {
        const x=(i*79+Math.sin(i+time)*3)%480;
        const y=148-(time*(5+i%5)+i*47)%94;
        box(c,x,y,1,1,i%2?'#ffd88e':'#94eceb');
      }
      roles.forEach((role,i) => sprite(c,role,100+i*140,145+Math.sin(time*3+i)*1.1,2.75,i===2));
    }
  };
}
