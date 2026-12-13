import { pose } from './pose.js';
// The same ink, highlights and path cache as Ragdoll Knights.
import { at, gradient, ink, oval, path, poly, star } from '../../games/rag-knights/art.js';

export function box(c, x, y, w, h, r, fill, stroke = ink, width = 2) {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fillStyle = fill;
  c.fill();
  if (stroke) {
    c.strokeStyle = stroke;
    c.lineWidth = width;
    c.stroke();
  }
}

// Load only the active game's scenery. The draw loop can run before decoding ends.
export function landscape(moduleUrl) {
  const image = new Image();
  image.src = new URL('vista.webp', moduleUrl).href;
  return (c, scroll = 0, tint = '#202944', opacity = 0.24) => {
    const { width, height } = c.canvas;
    c.save();
    c.fillStyle = tint;
    c.fillRect(-10, -10, width + 20, height + 20);
    if (image.naturalWidth) {
      const w = Math.max(width + 80, height * image.width / image.height);
      const offset = (w - width - 20) * Math.sin(scroll / 1200) / 2;
      c.globalAlpha = 1 - opacity;
      c.drawImage(image, (width - w) / 2 - offset, -10, w, height + 20);
    }
    c.restore();
  };
}

const materials = {
  grass: ['#99ed31','#359432','#985131','#552e39'],
  snow: ['#ffffff','#a1dafa','#536897','#283354'],
  alloy: ['#b8eefc','#5c89c4','#544789','#252046'],
  ice: ['#bdfaff','#16cdf6','#2775c1','#143d7a'],
  bounce: ['#a2ff8a','#10ca84','#127570','#142b4c'],
  crumble: ['#e4a2ff','#a754eb','#64388f','#302147'],
  moving: ['#fff280','#ffaa23','#b45028','#50273b']
};

export function ledge(c, p, surface) {
  const {x,y,w,h} = p;
  const type = p.kind === 'bumper' ? 'bounce' : p.type;
  const [light, cap, body, shade] = materials[type] || materials[surface];
  c.save();
  box(c,x,y,w,h,5,gradient(c,y,y+h,body,shade),ink,3);
  c.clip();
  for (let row = 0; row * 20 + 10 < h; row++) {
    const top = y + 10 + row * 20;
    for (let left = x - (row % 2) * 22; left < x+w; left += 44) {
      box(c,left,top,44,20,4,'#fff1','#14143166',1.6);
      c.fillStyle = '#fff3';
      c.fillRect(left+4,top+2,25,2);
    }
  }
  const lip = Math.min(10,h*0.55);
  box(c,x,y,w,lip,3,cap,ink,1.5);
  c.fillStyle = light;
  c.fillRect(x+2,y+1,w-4,3);
  if (surface !== 'alloy' && !materials[type]) {
    for (let i=8; i<w-8; i+=23) {
      oval(c,x+i,y+lip-2,6,3+(i%5),cap,null);
    }
  }
  if (type === 'moving') {
    for (let i=4; i<w-6; i+=16) poly(c,[x+i,y+lip,x+i+6,y+4,x+i+11,y+4,x+i+5,y+lip],'#4e3329');
  }
  c.restore();
}

export function tagText(c, text, x, y) {
  c.save();
  c.lineJoin = 'round';
  c.textAlign = 'center';
  c.font = '900 13px system-ui';
  c.lineWidth = 4;
  c.strokeStyle = ink;
  c.strokeText(text,x,y);
  c.fillStyle = 'white';
  c.fillText(text,x,y);
  c.restore();
}

const blue = ['#1776f5','#123f9d','#64e7ff'];
const red = ['#ef344e','#9a1a49','#ff9475'];
const snow = ['#ff861b','#aa3f22','#ffe072'];
const pink = ['#fb3baa','#982063','#ffa7de'];

const poses = new WeakMap();

function boots(c, stride, lift, color) {
  for (const side of [-1,1]) {
    const step = stride*side;
    const x = side*7 + step*5 + side*lift*3;
    const y = 15 - Math.max(0,step)*5 - lift*(side>0?5:2);
    poly(c,[side*6,7,x,y],null,ink,10);
    poly(c,[side*6,7,x,y],null,color,6);
    at(c,x,y,1,step*.42+lift*side*.42);
    box(c,-6,-6,13,10,4,color);
    box(c,-6,-1,15,6,3,'#334775');
    c.fillStyle = '#b4d8fd';
    c.fillRect(-4,2,11,2);
    box(c,-4,-4,7,3,1,'#ffbf47',ink,1);
    path(c,'M-2 3 V5 M2 3 V5',null,ink,1.2);
    c.restore();
  }
}

function eyes(c, x, y, color, blink=false) {
  for (const side of [-1,1]) {
    if (blink) {
      oval(c,x+side*5,y,3,1,color,null);
      continue;
    }
    oval(c,x+side*5,y,2.2,4,color,null);
    oval(c,x+side*5-.5,y-1.6,.9,1.1,'white',null);
  }
}

// Local origin is the collision centre, soles at +r. Foot phase follows travel.
export function adventurer(c, p, second, kind) {
  const space = kind === 'space';
  const cold = kind === 'climb' || kind === 'winter';
  const [base,low,hi] = second ? (space ? pink : kind === 'climb' ? snow : red) : blue;
  const now = performance.now()/1000;
  const t = now + (second ? 1.7 : 0);
  const pair = poses.get(c) ?? [];
  poses.set(c,pair);
  const slot = Number(second);
  const motion = pose(pair[slot],p,now,second ? -1 : 1);
  pair[slot] = motion;
  const { swing, face, air, impact } = motion;
  const crouch = p.anchored ? 4 : impact*5;
  const grip = (second ? -1 : 1)*face;
  const bob = crouch + Math.abs(swing)*1.8 + Math.sin(t*3.6)*.65;
  const blink = t%3.35 < .11 || impact>.67;
  const carrying = kind==='porter' || kind==='winter';
  at(c,0,0,p.r/20,0,face);
  c.lineJoin = 'round';
  c.lineCap = 'round';
  boots(c,swing,p.grounded ? 0 : .62-air*.32,low);
  c.translate(0,bob);
  c.rotate(Math.min(.22,Math.abs(p.vx)/1200) + (p.anchored ? .2 : 0));
  if (!space) {
    at(c,-9,0,1,.15+air*.43+.12*Math.sin(t*9));
    path(c,'M0 -3 Q-12 -7 -24 -3 L-20 0 L-25 4 Q-15 1 -2 4Z',second?'#ffe680':'#ff5447',ink,1.8);
    path(c,'M-6 -1 Q-14 -4 -19 -2',null,'#fff4ae',1.3);
    c.restore();
  }
  if (cold || space) {
    box(c,-20,-8,13,19,4,low);
    box(c,-19,-7,9,6,2,space ? hi : '#ffbd44');
    if (space) {
      box(c,-19,1,6,8,1,'#a8d4ee');
      if (air<0 || p.pulseAnim>0) {
        at(c,-16,10,1,0);
        c.scale(1,.85+.24*Math.sin(t*41));
        path(c,'M-4 0 Q-5 7 0 13 Q5 7 4 0Z',hi,ink,1.4);
        path(c,'M-2 0 L0 8 L2 0Z','white',null);
        c.restore();
      }
    } else {
      oval(c,-16,-6,5,5,'#ffb63c',ink,1.6);
      path(c,'M-16 -6 q2 -2 2 1 q-3 4 -5 -1',null,'#914727',1.3);
    }
  }
  box(c,-12,-5,25,19,7,gradient(c,2,13,base,low));
  box(c,-9,7,19,5,2,ink,null);
  box(c,0,7,6,5,1,'#ffcd41',ink,1);
  for (const side of [-1,1]) {
    if (carrying && side === grip) continue;
    const reach = carrying ? 0 : p.pulseAnim>0 ? 1.7 : p.anchored ? .35 : .42-air*.55;
    at(c,side*10,2,1,-side*reach+swing*.6);
    box(c,-5,-2,10,12,4,base);
    box(c,-5,5,10,4,1,hi,ink,1);
    oval(c,1,10,5,4,'#e0f6ff',ink,2);
    c.restore();
  }
  at(c,1,-9+Math.abs(swing),1,air*.19);
  oval(c,0,0,17,15,space?'#f6fcff':base,ink,2.6);
  if (space) {
    oval(c,3,0,13,12,base,ink,2);
    oval(c,4,1,11,10,gradient(c,-10,8,hi,low,ink),ink,1.5);
    eyes(c,6,1,'#ffed80',blink);
    path(c,'M-9 -9 Q0 -17 9 -10',null,'#fff',2);
    path(c,'M-15 -3 L-20 -14',null,ink,2);
    oval(c,-20,-14,2.6,2.6,hi,ink,1.3);
    oval(c,-14,0,5,6,'#ffb638',ink,2);
    star(c,-4,-7,4,'white');
  } else {
    oval(c,2,1,14,12,cold?'#ffefd9':'#6c3428',ink,1.8);
    oval(c,3,2,12,10,'#ffce95',ink,1.7);
    eyes(c,5,2,ink,blink);
    oval(c,-5,5,3,1.6,'#fa8762',null);
    path(c,'M-10 0 L-7 -5 L-4 -2 L-2 -6',null,'#68322b',2);
    path(c,'M3 8 Q6 10 8 7',null,ink,1.4);
    if (cold) {
      box(c,-11,-13,26,10,4,'#effaff');
      box(c,-9,-12,22,7,3,gradient(c,-12,-5,'#73edff','#0784e6'),ink,1.4);
      path(c,'M-7 -6 L-2 -11 M2 -6 L7 -11',null,'#edffff',2.5);
    } else {
      path(c,'M-17 -3 Q-16 -18 1 -17 Q12 -17 15 -7 L21 -6 Q24 -1 9 -2 L-8 -3Z',base,ink,2);
      path(c,'M-11 -9 Q-6 -15 4 -14',null,hi,2);
      box(c,2,-11,7,6,1,'#ffd850',ink,1);
    }
  }
  c.restore();
  if (carrying) {
    // The board passes behind the head. The near hand hooks over its inner edge.
    at(c,0,0,1,0,grip);
    path(c,'M8 5 Q19 11 19 -5',null,ink,10);
    path(c,'M8 5 Q19 11 19 -5',null,base,6);
    box(c,14,-12-bob,11,10,4,'#fff6db');
    path(c,'M18 -8 V-6 M21 -8 V-6',null,'#967f78',1);
    c.restore();
  }
  c.restore();
}

export function plank(c, w) {
  box(c,-w/2,-6,w,12,4,gradient(c,-6,6,'#ffe18b','#d87d2e','#8e371c'));
  for (const side of [-1,1]) {
    box(c,side*(w/2-23)-5,-6,10,12,2,'#7894b5');
    oval(c,side*(w/2-23),0,2,2,'#fff',ink,1);
  }
}

export function aquarium(c, cargo, slosh) {
  c.save();
  const glass = 'M-17 -34 Q-34 -16 -16 0 H16 Q34 -16 17 -34Z';
  path(c,glass,'#b2faff99',ink,3);
  c.save();
  c.clip(new Path2D(glass));
  c.rotate(slosh);
  path(c,'M-30 -23 Q-16 -30 0 -23 T30 -23 V8 H-30Z',gradient(c,-24,0,'#4efaff','#0883de'),'white',1.8);
  at(c,cargo.fishX*.5,-13,1,0,cargo.fishVx>=0?1:-1);
  path(c,'M-6 0 L-14 -6 Q-16 1 -13 6Z','#ff8129',ink,1.6);
  oval(c,1,0,9,6.5,gradient(c,-6,6,'#ffe342','#ff7524','#fff9bb'),ink,1.8);
  oval(c,5,-1,2,2.6,ink,null);
  oval(c,5,-2,.9,.9,'white',null);
  c.restore();
  c.restore();
  path(c,glass,null,cargo.hitCooldown>0?'#ff4555':'#cefbff',1.4);
  box(c,-20,-37,40,5,2,'#b5f8ff');
  path(c,'M-15 -29 Q-21 -20 -19 -14',null,'white',3);
  star(c,17,-26,4,'white');
  c.restore();
}

export function crystal(c,x,y,r) {
  at(c,x,y,r/10);
  path(c,'M0 -13 L10 -2 L0 13 L-10 -2Z','#ff9017',ink,2);
  path(c,'M0 -13 L10 -2 H-10Z','#fff081',null);
  path(c,'M0 -13 L-4 -2 L0 13 L4 -2Z','#ffe32c','#fff8c1',1);
  star(c,-4,-5,4,'white');
  c.restore();
}

export function robot(c, x, y, scale, isRed, dx, dy, travel) {
  const [base,low,hi] = isRed ? red : blue;
  at(c,x,y,scale);
  const t = performance.now()/1000+(isRed?1:0);
  const step = Math.sin(travel*Math.PI*2);
  const push = Math.sin(travel*Math.PI);
  boots(c,step,0,low);
  c.translate(dx*push*2,Math.abs(step)*2);
  c.rotate(dx*push*.13);
  box(c,-11,-2,22,16,4,base);
  box(c,-5,6,10,5,1,'#ffd341');
  for (const side of [-1,1]) {
    at(c,side*13,2,1,-dx*push*1.15+side*step*.4);
    box(c,-4,-2,8,11,3,low);
    box(c,-5,6,10,7,2,'#ccdffd');
    path(c,'M-2 9 V12 M2 9 V12',null,'#496385',1.4);
    c.restore();

  }
  at(c,dx,-5+dy+Math.sin(t*4)*.7,1,dx*.06);
  at(c,0,-11,1,step*.34+.1*Math.sin(t*5));
  c.translate(0,11);
  box(c,-2,-16,4,7,1,ink);
  box(c,-4,-19,8,7,2,hi);
  star(c,0,-16,2+Math.sin(t*6));
  c.restore();
  box(c,-17,-12,34,22,7,gradient(c,-12,10,hi,base,low),ink,2.5);
  box(c,-14,-9,28,18,6,'#edfaff');
  box(c,-11,-6,22,13,4,ink);
  eyes(c,dx*2,dy,'#ffec6e',t%4<.14);
  c.restore();
  c.restore();
}

export function tabby(c, flying) {
  c.save();
  c.lineJoin = 'round';
  const t = performance.now()/1000;
  const flick = Math.sin(t*(flying?18:5));
  at(c,-10,5,1,(flying ? .25 : -.15)+flick*.38);
  path(c,'M5 4 Q-14 6 -13 -6 Q-12 -14 -6 -9 Q-8 -1 5 -3Z','#ff8d1e');
  oval(c,-10,-9,4,3,'#fff3d6',null);
  c.restore();
  oval(c,-4,6,11,8,'#ff9819',ink,2);
  for (const side of [-1,1]) {
    at(c,side*6,6,1,-side*(flying?1.25:.35)+flick*.18);
    box(c,-4,-2,8,flying?14:8,4,'#ffac2a');
    oval(c,0,flying?11:5,5,4,'#fff4d6',ink,1.6);
    c.restore();
  }
  c.translate(0,flying?-2:Math.sin(t*4)*.8);
  c.save();
  c.rotate(flick*.14);
  path(c,'M-3 5 Q-13 -7 -23 0 L-17 1 L-20 5 Q-12 1 -8 7 L8 8 L11 4Z','#fe3143',ink,2);
  c.restore();
  path(c,'M-12 -6 L-11 -18 L-3 -12 Q2 -14 6 -12 L13 -17 L14 -5 Q18 7 1 7 Q-14 7 -12 -6Z',
    gradient(c,-15,5,'#ffbd32','#ff8c25','#fff1c7'),ink,2.4);
  path(c,'M-4 -12 L-2 -7 L0 -12 M3 -12 L5 -8 L6 -12 M-11 -4 L-6 -3 L-11 -1Z','#b54a20',null);
  oval(c,4,2,8,4,'#fff5da',null);
  eyes(c,4,-4,ink,!flying && t%3<.12);
  path(c,'M-8 0 L-16 -2 M-8 2 L-16 3 M11 0 L18 -2 M11 2 L18 3',null,ink,1);
  if (flying) oval(c,4,4,2,2,'#ff6989',ink,1);
  path(c,'M2 0 H6 L4 2Z',ink,null);
  c.restore();
}

export function springBall(c,r) {
  oval(c,0,0,r,r,gradient(c,-r,r,'#76faff','#008aff','#133cbb'),ink,3);
  oval(c,0,0,r*.45,r,null,'#124796',2);
  oval(c,0,0,r,r*.34,null,'#124796',2);
  oval(c,-r*.35,-r*.53,r*.24,r*.13,'#eaffff',null);
  star(c,r*.56,-r*.41,5,'white');
}

export function bullseye(c,r) {
  oval(c,0,0,r,r,'#f3374c',ink,3);
  for (const [size,color] of [[.78,'#fff6dc'],[.57,'#e52739'],[.38,'#fff6dc'],[.19,'#e52739']]) {
    oval(c,0,0,r*size,r*size,color,null);
  }
}

export function pennant(c, x, y, reached, text, height = 38) {
  const size = height > 60 ? 2 : 1;
  at(c,x,y-height,size);
  box(c,-2,0,4,height/size,2,'#d4ebff');
  path(c,'M2 0 Q10 -4 18 1 L30 0 L25 9 L30 17 Q21 21 13 16 L2 16Z',reached?'#10cd95':'#7283ae',ink,2);
  star(c,13,8,6,'#fffae2');
  oval(c,0,-2,3,3,'#ffcd4c',ink,1.5);
  c.restore();
  tagText(c,text,x+13,y-height-9);
}

export function cable(c, a, b, slack, color) {
  c.save();
  c.beginPath();
  c.moveTo(a.x,a.y);
  c.quadraticCurveTo((a.x+b.x)/2, (a.y+b.y)/2+slack, b.x,b.y);
  c.strokeStyle = '#211632';
  c.lineWidth = 7;
  c.stroke();
  c.lineWidth = 4;
  c.strokeStyle = color;
  c.stroke();
  c.lineWidth = 1.5;
  c.strokeStyle = '#fff8cb';
  c.setLineDash([3,6]);
  c.stroke();
  c.restore();
}
