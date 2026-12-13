import { at, gradient, ink, oval, path, star } from '../rag-knights/art.js';

export function singer(c,x,y,side,pulse,player) {
  const now = performance.now();
  const beat = Math.sin(now*.004+side);
  const reaction = player?.expression;
  const intensity = reaction ? Math.max(0,1-(now-reaction.at)/350) : 0;
  const miss = reaction?.judge==='miss' ? intensity : 0;
  const hit = intensity-miss;
  const [bright,base,low] = side === 1
    ? ['#88fcff','#0ba6ff','#173cae'] : ['#ffbedb','#ff3589','#9c1367'];
  at(c,x,y,.94,0,side);
  c.lineJoin = 'round';
  c.rotate(.04*beat+.08*hit-.15*miss);
  at(c,-26,32,1,-.5-pulse*.4-hit*.9);
  path(c,'M-6 9 Q-25 -5 -14 -29 H2 L7 6Z',low,ink,4);
  oval(c,-7,-28,11,12,'#ffce92',ink,3);
  path(c,'M-15 -15 H3',null,bright,5);
  c.restore();
  // Hoodie, collar and zipper.
  path(c,'M-37 52 Q-55 15 -20 14 L10 15 Q33 23 28 52Z',base,ink,4);
  path(c,'M-35 20 L-11 39 L18 21 L9 10Z',low,ink,3);
  path(c,'M-10 38 V52',null,bright,3);
  for (const sign of [-1,1]) {
    at(c,-9+sign*8,33,1,beat*.23+sign*.15);
    path(c,'M0 0 V13',null,'#ffeca3',2);
    oval(c,0,13,2,3,'white',ink,1);
    c.restore();
  }
  at(c,hit*4,-pulse*6-hit*6+miss*7,1,-.06+pulse*.1+beat*.055);
  if (side < 0) {
    at(c,-29,-22,1,.25*beat+pulse*.3);
    c.translate(29,22);
    oval(c,-36,-17,22,26,base,ink,4);
    path(c,'M-35 -30 Q-67 -35 -56 16 L-33 -2Z',low,ink,3);
    c.restore();
  }
  oval(c,-3,-8,37,37,low,ink,4);
  oval(c,6,0,30,27,gradient(c,-8,26,'#ffb879','#ffe5b7'),ink,4);
  path(c,'M-33 -5 L-50 -13 L-39 -18 L-52 -35 L-26 -32 L-32 -51 L-2 -42 L12 -56 L12 -44 Q37 -42 43 -15 L28 -22 L34 -9 L9 -19 L-6 -3 L-6 -14 L-24 9Z',
    gradient(c,-51,1,bright,base,low),ink,4);
  path(c,'M-27 -29 Q6 -44 27 -27 L4 -31 L-3 -25 L-8 -28Z',bright,null);
  for (const xx of [4,25]) {
    if (miss>.22 || hit>.5) {
      at(c,xx,0,1);
      path(c,miss>.22?'M-5 -4 L5 4 M-5 4 L5 -4':'M-5 1 Q0 -7 5 1',null,ink,3);
      c.restore();
      continue;
    }
    oval(c,xx,0,4.6,8,ink,null);
    oval(c,xx+1,-3,1.7,2,'white',null);
  }
  oval(c,-5,8,5,2,'#ff977c',null);
  if (miss>.2) path(c,'M10 16 Q16 10 23 16',null,ink,3);
  else if (hit>.25) oval(c,16,13,6,7,'#b52a55',ink,2);
  else path(c,'M10 11 L23 9 Q17 24 10 11Z','#d24360',ink,2);
  path(c,'M-34 0 Q-39 -37 -13 -43',null,ink,9);
  path(c,'M-34 0 Q-39 -37 -13 -43',null,bright,4);
  oval(c,-27,0,16,19,ink,base,4);
  path(c,'M-30 5 V-7 L-21 -9 V-4 L-29 -3',null,bright,3);
  oval(c,-33,6,5,4,bright,null);
  if (side<0) star(c,1,-24,9,'#ffe65c');
  c.restore();
  at(c,32+beat*3,32-hit*15-pulse*4+miss*10,1,.65+beat*.1-hit*.45);
  path(c,'M-2 16 Q-9 36 -24 29',null,ink,16);
  path(c,'M-2 16 Q-9 36 -24 29',null,base,10);
  path(c,'M-5 0 H5 V25 H-5Z','#687bb0',ink,3);
  oval(c,0,-2,11,12,gradient(c,-13,7,'#e4faff','#40557a'),ink,3);
  path(c,'M-10 -2 H10',null,bright,3);
  path(c,'M-6 -6 H6 M-4 -10 H4',null,'#edfaff',1.6);
  oval(c,-3,15,9,7,'#ffce92',ink,3);
  c.restore();
  if (hit>0) {
    c.globalAlpha = hit;
    for (let i=0;i<3;i++) star(c,48+i*9,-20-i*9-(1-hit)*36,7,bright);
  }
  c.restore();
}
