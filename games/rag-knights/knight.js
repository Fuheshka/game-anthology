import { at, gradient, ink, oval, path, poly, star } from './art.js';

const gold = '#ffbf37', light = '#fff0a2';
const steel = '#c5def0', shadow = '#7187aa', dark = '#405476';
const teams = [
  ['#1674f5','#0d3eaa','#5ee4ff','#092971'],
  ['#fc3c45','#b61738','#ff9371','#77173e'],
  ['#a542ff','#6025b9','#f7a5ff','#481477']
];

function plume(c, colors, t, tilt) {
  const [base, low, hi, deep] = colors;
  at(c, -5, -38, 1, Math.sin(t * 4) * .047 - tilt * .14);
  path(c,'M6 2 Q16 -35 -17 -44 Q-50 -55 -70 -20 L-65 -22 Q-67 -9 -85 -4 Q-71 4 -59 -1 L-67 6 Q-37 10 -24 -14 Q-10 -24 -7 3 Z',base,ink,4.6);
  path(c,'M4 -8 Q-8 -34 -32 -17 Q-41 -5 -55 -3 L-49 -9 Q-60 -4 -72 -5 Q-47 -9 -40 -21 Q-28 -38 -12 -28 Q4 -20 4 -8',low,null);
  path(c,'M-53 -33 Q-19 -55 1 -26 Q-19 -42 -35 -29 L-33 -35 Q-40 -35 -53 -27Z',hi,null);
  path(c,'M-60 4 Q-38 3 -24 -17 Q-7 -29 -4 0 L-9 0 Q-10 -21 -22 -12 Q-36 7 -60 4',deep,null);
  path(c,'M-17 0 L-17 -10 Q-3 -17 12 -9 L10 3Z',gold);
  path(c,'M-12 -8 L-5 -10 L-5 -3 L-12 -2Z',light,null);
  c.restore();
}

function helm(c, colors, t, tilt, hurt) {
  plume(c, colors, t, tilt);
  path(c,'M-45 3 Q-47 -43 -4 -44 Q37 -46 44 -8 L45 20 Q42 43 -1 43 Q-43 40 -45 15Z',steel,ink,5);
  path(c,'M-36 -23 Q-48 16 -10 25 L12 39 Q-60 44 -36 -23',shadow,null);
  path(c,'M-31 -24 Q-17 -44 9 -38 L18 -34 Q-7 -36 -22 -21Z','#fff',null);
  path(c,'M-7 -43 Q5 -46 12 -43 Q26 -35 26 -14 L14 -13 Q15 -34 -7 -43Z',gold,ink,2.7);
  path(c,'M4 -42 Q17 -38 19 -21',null,light,3.4);
  path(c,'M-17 -12 L35 -18 Q51 -16 50 -4 L46 15 L-9 23Z','#111a31',ink,4);
  if (hurt) {
    path(c,'M4 -5 L13 4 M13 -5 L4 4 M34 -8 L41 0 M41 -8 L34 0',null,light,3);
  } else {
    oval(c, 10, -1, 3.4, 7.5, '#fff6ac');
    oval(c, 37, -4, 3.1, 6.6, '#fff6ac');
  }
  path(c,'M-24 -11 Q-7 7 25 6 L51 0 L49 27 Q44 38 25 44 Q-8 42 -25 23Z',steel,ink,4.2);
  path(c,'M-21 2 Q-5 24 25 25 L25 41 Q-6 37 -21 22Z',shadow,null);
  path(c,'M26 9 L48 4 L46 23 L39 32 L26 39Z','#92aed0',null);
  path(c,'M-16 0 Q3 12 25 10 L47 5',null,'#fff',3);
  path(c,'M25 8 L25 40',null,dark,2.3);
  path(c,'M-7 13 L-7 22 M3 17 L3 27 M13 18 L13 30 M34 15 L33 27 M42 12 L41 22',null,ink,4.3);
  oval(c,-25,1,10,10,dark,ink);
  oval(c,-25,0,6,6,gold,ink,2);
  oval(c,-27,-2,2,2,light);
  oval(c,-36,15,2,2,'#e8faff');
  path(c,'M-18 -12 L35 -19 L48 -16',null,ink,4);
}

function boot(c, x, y, angle) {
  at(c,x,y,1,angle);
  path(c,'M-13 -23 L11 -22 L10 -10 Q27 -8 23 4 Q4 9 -15 5Z',dark,ink,4.5);
  path(c,'M-13 -20 L14 -22 L12 -9 L-12 -6Z',shadow,ink,3);
  path(c,'M-9 -17 L9 -19 L7 -15 L-9 -13Z',steel,null);
  path(c,'M4 -7 Q17 -11 21 0 L0 1Z',steel,ink,2.5);
  c.restore();
}

function sword(c, pan) {
  path(c,'M-4 17 L-5 -27 L5 -27 L4 17Z','#87492d',ink,3);
  oval(c,0,18,6,6,gold,ink);
  if (pan) {
    path(c,'M-5 -15 L-5 -47 L6 -47 L5 -15Z',dark,ink);
    oval(c,0,-70,30,33,shadow,ink,4);
    oval(c,3,-71,26,30,dark,ink);
    oval(c,5,-71,20,24,ink);
    path(c,'M-18 -89 Q-12 -101 5 -100',null,'white',3);
  } else {
    path(c,'M-10 -19 L-12 -85 L0 -107 L12 -85 L10 -19Z','#f5ffff',ink,4.2);
    path(c,'M0 -101 L10 -84 L8 -22 L0 -22Z','#85c4e7',null);
    path(c,'M-9 -55 L10 -71 L10 -60 L-9 -44 M-9 -38 L9 -54 L9 -51 L-9 -34','#ffffffa8',null);
    path(c,'M-20 -26 L-10 -22 L10 -22 L20 -26 L21 -16 L0 -12 L-21 -16Z',gold,ink,3.5);
    oval(c,0,-18,6.3,6.3,light,ink,2.2);
  }
}

function shield(c, colors) {
  const [base, low, hi] = colors;
  path(c,'M-29 -21 L-2 -32 L28 -22 Q31 17 3 34 Q-27 21 -29 -21Z',gold,ink,4.4);
  path(c,'M-22 -16 L-2 -25 L21 -17 Q23 10 3 26 Q-19 12 -22 -16Z',base,ink,2.6);
  path(c,'M-19 -8 Q-7 5 18 -9 Q18 11 3 23 Q-16 10 -19 -8',low,null);
  path(c,'M-19 -15 L-3 -21 L9 -17 L-3 -17 L-18 -10Z',hi,null);
  path(c,'M-10 -6 L-4 -2 L1 -11 L6 -2 L13 -7 L10 5 L-7 5Z M-6 7 L9 7 L8 10 L-5 10Z',light,null);
  for (const [x,y] of [[-23,-18],[23,-19],[3,29]]) oval(c,x,y,2,2,light);
}

export function knight(c, p, t, scale) {
  const colors = teams[p.id];
  const [base, low, hi, deep] = colors;
  const walk = Math.min(1, Math.hypot(p.vx, p.vy) / 185);
  const kick = Math.sin(p.stride) * walk;
  const bob = Math.sin(t * 3 + p.id) * 2 - Math.abs(kick * 4);
  const swing = p.swing ? Math.sin((1 - p.swing / .29) * Math.PI) : 0;
  const flying = p.z > 3 || p.out || p.ledge;
  at(c,0,-6*scale,scale,0,p.face);
  for (const side of [-1, 1]) {
    boot(c,side * (19 + 9 * kick), flying ? -6 : Math.min(0, kick * side * 14),
      side * (flying ? .6 + Math.sin(t * 15) * .34 : kick * .25));
  }
  c.translate(0, -23 + bob);
  c.rotate(p.tilt * p.face + Math.sin(t * 3) * .025);
  at(c, -17, -37, 1, .03 * Math.sin(t * 5) + walk * .17);
  path(c,'M4 -7 Q-20 -18 -43 0 Q-55 8 -74 0 L-63 14 L-78 24 Q-59 34 -41 24 L-21 13 L-40 39 Q-25 43 2 20Z',base,ink,4);
  path(c,'M-71 22 Q-56 27 -34 10 L1 1 L-8 21 L-32 36 L-15 9 Q-49 34 -71 22',low,null);
  path(c,'M-62 7 Q-45 11 -30 -3',null,hi,3);
  c.restore();
  path(c,'M-29 -38 L25 -38 L29 1 Q1 10 -27 2Z',dark,ink,4);
  path(c,'M-25 -29 L24 -28 L24 -9 L-25 -8Z',steel,ink);
  path(c,'M-25 -11 L25 -11 L26 -1 L-27 0Z','#6e3b2a',ink);
  path(c,'M1 -12 L15 -12 L15 -1 L1 -1Z',gold,ink,2);
  const handX = p.ledge ? 37 : p.holding ? 53 : 45 + swing * 15;
  const handY = p.ledge ? -59 + 4*Math.sin(t*14) : p.holding ? -45 : -22 - 7 * swing + Math.sin(t * 3.5) * 3;
  poly(c,[20,-28,handX,handY],null,ink,23);
  poly(c,[20,-28,handX,handY],null,shadow,15);
  at(c,handX,handY,1,.61 + swing * 1.85 + .06*Math.sin(t*3.5) - (p.dash ? -.75 : 0));
  if (!p.holding && !p.ledge) sword(c,p.pan);
  oval(c,0,0,13,12,shadow,ink,4);
  path(c,'M-7 -5 L6 -5 L7 2 L-6 2Z',steel,null);
  c.restore();
  path(c,'M-32 -48 Q0 -37 33 -43 L30 -30 Q7 -18 -32 -32Z',deep,ink,4);
  path(c,'M-27 -39 Q5 -29 28 -38 L26 -33 Q8 -24 -27 -34Z',base,null);
  at(c,0,-79,1,-p.spin*.013 + .035*Math.sin(t*3+p.id));
  helm(c,colors,t,p.tilt,p.stun > 0);
  c.restore();
  at(c,-31 + swing * 9, p.ledge ? -47 : -19 - kick * 4, 1, -.19 + .08*Math.sin(t*3));
  shield(c,colors);
  c.restore();
  c.restore();
  if (p.stun) for (let i=0;i<3;i++) {
    const angle = t*8 + i*2.09;
    star(c,Math.cos(angle)*49*scale,(-185+Math.sin(angle)*11)*scale,10*scale,'#fff23c',angle);
  }
}
