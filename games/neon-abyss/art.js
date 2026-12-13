import { at, gradient, ink, oval, path, star } from '../rag-knights/art.js';

export function fighter(c, color, tilt, focus) {
  const t = performance.now()*.001;
  c.save();
  c.lineJoin = 'round';
  for (const side of [-1, 1]) {
    at(c,0,0,1,0,side);
    c.rotate((focus ? .24 : 0)+side*tilt*.35);
    path(c,'M3 -5 L12 4 L14 12 L4 8Z',color,ink,1.6);
    path(c,'M4 0 L11 7 L6 6Z','#e8fbff',null);
    at(c,7,9,1,-tilt*side);
    c.scale(1,(focus ? .5 : 1.2)+.19*Math.sin(41*t+side));
    path(c,'M-3 0 L0 12 L3 0Z',color,null);
    path(c,'M-1.5 0 L0 7 L1.5 0Z','white',null);
    c.restore();
    path(c,'M9 5 L11 -3 L12 7Z','#d4faff',ink,1);
    path(c,'M4 10 L5 3 H8 L10 10Z','#5885b3',ink,1.4);
    c.restore();
  }
  path(c,'M0 -18 Q8 -6 5 10 H-5 Q-8 -6 0 -18Z',
    gradient(c,-13,10,'#fff','#bfe9ff','#465990'),ink,1.8);
  oval(c,0,-3,3.6,6,color,ink,1.5);
  path(c,'M-2 -3 L0 -7',null,'white',1.6);
  path(c,'M-4 7 L0 5 L4 7',null,ink,1.6);
  c.translate(0,Math.sin(t*48));
  path(c,'M-3 10 L0 17 L3 10Z','#fff7a0',null);
  c.restore();
}

export function sentinel(c,b,color) {
  at(c,0,0,b.r/55);
  c.lineJoin = 'round';
  const light = b.flash > 0 ? 'white' : color;
  for (const side of [-1,1]) {
    for (let i=0;i<3;i++) {
      at(c,side*22,6,1,-.85+i*.7+Math.sin(b.t*3+i)*.15,side);
      for (let j=0;j<6;j++) {
        c.rotate(.22*Math.sin(b.t*4+i+j*.64));
        oval(c,5,0,8-j*.7,8-j*.7,'#474575',ink,2);
        oval(c,5,-3,4-j*.45,2,light,null);
        c.translate(8-j*.55,0);
      }
      path(c,'M-1 -5 L12 3 L-1 5Z',light,ink,1.8);
      c.restore();
    }
  }
  path(c,'M0 -54 Q42 -43 47 -5 L31 24 L0 38 L-31 24 L-47 -5 Q-42 -43 0 -54Z',
    gradient(c,-54,37,'#ea93ff','#633090','#181838'),ink,4);
  path(c,'M-43 -9 L0 -35 L43 -9 L0 -45Z',light,null);
  oval(c,0,1,33,28,ink,light,3);
  oval(c,0,1,23,21,gradient(c,-17,22,light,'#9130ab',light),null);
  const blink = Math.pow(Math.max(0,Math.cos(b.t*2)),48);
  oval(c,Math.sin(b.t*2)*5,1,7,18-16*blink,'#12082c',null);
  for (let i=0;i<4+b.phase*2;i++) {
    at(c,0,0,1,b.t*(b.id+1)*.45+i*Math.PI/(2+b.phase));
    path(c,'M-4 -49 L0 -43 L4 -49Z',light,ink,1.4);
    c.restore();
  }
  star(c,-8,-8,6,'white');
  c.restore();
}

// The silhouette keeps the original movement cue. Each hull has a recessed lens.
export function hull(c, type, color, t) {
  const big = type === 'tank';
  const winged = type === 'drone' || type === 'weaver' || type === 'minelayer';
  c.save();
  c.globalAlpha = 1;
  if (winged) {
    for (const side of [-1,1]) {
      at(c,0,0,1,Math.sin(t*5)*.12,side);
      path(c,'M4 -3 L12 -8 L10 4 L5 7Z','#3c416f',color,1.5);
      path(c,'M7 -1 L10 -4 L9 2Z','#fff',null);
      c.restore();
    }
  }
  if (big) {
    for (let i=0;i<6;i++) {
      at(c,0,0,1,i*Math.PI/3);
      path(c,'M-10 -20 L0 -25 L10 -20 L6 -14 H-6Z','#394176',ink,1.5);
      path(c,'M-5 -19 H5',null,'#fff4b2',2);
      c.restore();
    }
  }
  const r = big ? 12 : type === 'mini' || type === 'darter' ? 3.6 : 6;
  oval(c,0,0,r,r,ink,color,1.5);
  oval(c,0,0,r*.55,r*.67,color,null);
  oval(c,-1,-1,r*.26,r*.28,'white',null);
  c.restore();
}
