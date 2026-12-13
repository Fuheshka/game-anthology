import { at, gradient, ink, oval, path } from '../rag-knights/art.js';
import { box, tagText } from '../../src/ui/arcadeArt.js';

export function nurse(c,p) {
  const t = performance.now()/1000;
  const carrying = p.carrying!==null || p.assisting!==null;
  const step = Math.min(1,Math.hypot(p.vx,p.vy)/60)*Math.sin(t*(p.sneak?9:16));
  at(c,p.x,p.y,p.r/15,0,Math.cos(p.facing)<0?-1:1);
  if (p.sneak) oval(c,0,0,16,16,null,'#b6fbff',1.5);
  for (const side of [-1,1]) {
    at(c,side*5,9,1,side*step*.65);
    box(c,-4,-1,8,7,2,p.color);
    oval(c,1,5,5,3.4,'#fff',ink,2);
    c.restore();
    at(c,side*9,3,1,carrying?-1.4:-side*step*.8);
    box(c,-4,-2,8,10,3,p.color);
    oval(c,0,7,4,3,'#ffdcac',ink,1.6);
    c.restore();
  }
  box(c,-10,-2,20,14,5,p.color);
  path(c,'M-4 3 L0 8 L4 3','white',null);
  box(c,-7,6,5,4,1,'#eefaff',ink,1);
  c.translate(0,(p.sneak?3:0)+Math.abs(step)*1.6+Math.sin(t*3)*.55);
  c.rotate(.09*step+(carrying ? .14 : 0));
  oval(c,-11,-5,6,7,'#70345b',ink,2);
  oval(c,0,-4,13,12,'#71354a',ink,2);
  oval(c,2,-3,11,9,'#ffdaac',ink,1.7);
  path(c,'M-11 -4 L-7 -14 L11 -12 L13 -5 L3 -10 L4 -6 L-3 -9Z','#aa4e38',null);
  for (const x of [-1,8]) oval(c,x,-3,1.6,p.sneak || (t+p.x*.001)%3.6<.12?1:3,ink,null);
  path(c,'M-8 -11 L-11 -18 Q0 -23 11 -18 L9 -11Z','white',ink,1.6);
  path(c,'M-4 -15 H4 M0 -19 V-12',null,'#b52b52',2.6);
  box(c,-8,-12,17,3,1,p.color,null);
  c.restore();
  at(c,p.x,p.y,1,p.facing);
  box(c,9,-3,15,6,2,'#617697');
  box(c,20,-5,5,10,2,'#ffec99',ink,1.5);
  c.restore();
  tagText(c,p.name,p.x,p.y+p.r+17);
}

export function stretcher(c,p,x,y,wakeColor) {
  at(c,x,y,p.r/15);
  const awake = p.state === 'awake';
  const blanket = { normal:'#61dcc9', heavy:'#ffb439', light:'#83ceff', wanderer:'#c988ff' };
  for (const side of [-1,1]) oval(c,side*13,10,4,4,'#96adcc',ink,2);
  box(c,-21,-10,42,19,4,'#e7f6ff',p.assistedBy!==null?'#93c5fd':ink,2.5);
  oval(c,-10,-5,10,10,'#f8fcff',ink,1.5);
  oval(c,-9,-4,8,8,'#ffcf9e',ink,1.5);
  path(c,'M-18 -5 Q-18 -17 -6 -13 L-1 -9 L-10 -10 L-13 -5Z','white',ink,1.2);
  for (const xx of [-12,-6]) oval(c,xx,-5,1.7,awake?2.6:.8,ink,null);
  const breath = awake?0:Math.sin(p.anim*2.7)*1.5;
  oval(c,-9,0,1.5,1.4+breath*.45,'#813142',null);
  box(c,-2,-10-breath,21,15+breath,5,gradient(c,-10,6,'white',blanket[p.type] || blanket.normal,'#247796'));
  path(c,'M2 -6 Q5 -1 3 3 M14 -5 L12 0',null,'#fff9',1.6);
  box(c,-22,5,44,5,2,wakeColor,ink,1.6);
  c.restore();
}
