import { at, gradient, ink, oval, path, poly } from '../rag-knights/art.js';

export function bumper(c,p) {
  at(c,p.x,p.y,p.r/24,p.angle);
  const t = performance.now()/1000;
  const speed = Math.min(1,Math.hypot(p.vx,p.vy)/330);
  const hot = p.dashActiveTimer > 0;
  if (hot || Math.hypot(p.vx,p.vy)>45) {
    at(c,-18,0,hot?1.4:.65);
    c.scale(.8+speed*.35+.16*Math.sin(t*53),1);
    for (const side of [-1,1]) {
      at(c,-6,side*10,1,-side*.16);
      path(c,'M1 -3 L-17 0 L1 3Z',p.color,null);
      c.restore();
    }
    path(c,'M0 -10 L-34 0 L0 10Z',p.color,null);
    path(c,'M0 -5 L-24 0 L0 5Z','#fff6a1',null);
    c.restore();
  }
  oval(c,0,0,24,24,gradient(c,-24,24,'#eefaff','#4e73a2','#1e2750'),hot?'white':ink,3);
  for (let i=0;i<8;i++) {
    at(c,0,0,1,i*Math.PI/4);
    c.translate(hot?2:0,0);
    path(c,'M16 -7 L22 -6 L22 6 L16 7Z',i%2?p.color:'#ffbd44',ink,1.5);
    c.restore();
  }
  oval(c,0,0,17,17,gradient(c,-15,16,'#fff',p.color,p.color),ink,2.5);
  for (let i=0;i<3;i++) {
    const angle = t*2 + i*2*Math.PI/3;
    c.beginPath();
    c.arc(0,0,15,angle,angle+.62);
    c.strokeStyle = hot?'#fffb9c':'#ffffffcc';
    c.lineWidth = 2;
    c.stroke();
  }
  path(c,'M14 -6 L23 0 L14 6Z','white',ink,1.5);
  c.restore();
}

export function football(c,b) {
  at(c,0,0,b.r/14,b.angle);
  oval(c,0,0,14,14,gradient(c,-14,14,'white','#edf5ff','#8ca2db'),b.powerTimer>0?'#ffb431':ink,2.6);
  const points = [];
  for (let i=0;i<5;i++) {
    const a = i*2*Math.PI/5;
    points.push(5.5*Math.cos(a),5.5*Math.sin(a));
    at(c,0,0,1,a);
    path(c,'M5 0 H11',null,ink,1.3);
    path(c,'M10 0 L13 -5 Q15 0 13 5Z',ink,null);
    c.restore();
  }
  poly(c,points,ink);
  c.restore();
}
