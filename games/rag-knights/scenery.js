import { at, gradient, oval, path, poly, randomSequence } from './art.js';
import { arena } from './logic.js';

const palettes = [
  ['#2586e5','#68d5ff','#fff4b3','#86cbd1','#5daaa1','#297965','#b5e651','#83c83e','#459340'],
  ['#6261ca','#91cffd','#ffe3f8','#9eabdf','#7388bc','#416496','#e7fcff','#a4e3ff','#549bc8'],
  ['#9c4280','#ff9462','#ffdd8d','#dc807a','#ad5b6d','#683e61','#ffd361','#ed9439','#bd542c']
];

function cloud(c,x,y,s) {
  at(c,x,y,s);
  path(c,'M-130 1 Q-127 -17 -86 -18 Q-95 -44 -52 -46 C-34 -106 53 -99 58 -43 Q97 -48 101 -20 Q137 -21 147 1 Q50 17 -130 1','#d7f5ff',null);
  path(c,'M-130 1 Q-126 -17 -85 -18 Q-89 -45 -52 -46 C-34 -106 53 -99 58 -43 Q96 -47 101 -20 Q137 -21 147 1 Q119 -13 83 -8 Q69 -30 41 -26 Q-2 -57 -34 -30 Q-65 -33 -70 -9Z','#fffef0',null);
  oval(c,-120,10,36,3,'#fffef0');
  oval(c,89,17,61,3,'#fffef0');
  c.restore();
}

function turret(c,x,y,s,red) {
  at(c,x,y,s,0,red ? -1 : 1);
  const edge = '#405578', roof = red ? '#df4252' : '#2373ce';
  path(c,'M-29 3 L-34 163 L33 163 L27 3Z','#ffe9b5',edge);
  path(c,'M-28 6 L-30 160 L-7 160 L-11 0Z','#b89b96',null);
  path(c,'M-12 8 L-7 160 L1 160 L2 0Z','#e4bc99',null);
  for(let i=0;i<4;i++) {
    const y = 39+i*29;
    poly(c,[13,y,25,y,25,y+5,12,y+5],'#dfb696');
    poly(c,[-19,y+7,-7,y+7,-7,y+13,-19,y+13],'#cda796');
  }
  path(c,'M2 34 Q3 20 13 28 L14 44 L2 44Z M3 87 Q4 74 13 81 L13 97 L3 97Z',edge,null);
  path(c,'M-35 -5 L36 -5 L33 11 L-34 11Z','#f5cea0',edge);
  path(c,'M-1 -69 L-1 -111',null,edge,3);
  path(c,'M0 -108 Q18 -116 47 -102 L34 -97 L42 -91 Q20 -100 0 -91Z',roof,edge,2);
  oval(c,-1,-111,3,3,'#ffd95e',edge,1);
  path(c,'M-40 -4 Q-18 -29 -1 -79 Q11 -34 40 -4Z',roof,edge);
  path(c,'M-36 -6 Q-14 -32 -2 -71 L-7 -6Z','#23376365',null);
  path(c,'M3 -58 L12 -28 L21 -15 L9 -17Z','#ffffff68',null);
  path(c,'M-27 -18 L26 -18 M-15 -38 L14 -38',null,'#33487780',2);
  c.restore();
}

function castle(c,x,y,s,red) {
  at(c,x,y,s,0,red ? -1 : 1);
  turret(c,-43,-63,.95,red);
  turret(c,29,-24,.68,red);
  path(c,'M-119 100 L-111 -4 H-94 V8 H-77 V-4 H-60 V8 H-43 V-4 H-26 V8 H-9 V-4 H8 V8 H25 V-4 H42 V8 H59 V-4 H76 L83 100Z','#e6be94','#526285',3);
  path(c,'M-38 77 L-37 39 Q-16 11 1 39 L2 77Z','#755b69',null);
  turret(c,-109,3,.72,red);
  turret(c,76,22,.52,red);
  c.restore();
}

function bush(c,x,y,r,p) {
  oval(c,x,y,r,r*.9,p[5]);
  oval(c,x-r*.15,y-r*.24,r*.86,r*.6,p[4]);
  oval(c,x+r*.25,y-r*.66,r*.43,r*.27,'#ffffff26');
}

function pennants(c,x,w,flip) {
  at(c,x,0,w/1280,0,flip);
  const h = x => -16 + 112 * (1 - (x/438)**2);
  const chain = [];
  for(let i=0;i<=420;i+=7) chain.push(i,h(i));
  poly(c,chain,null,'#584263',4);
  for(let i=0;i<7;i++) {
    const a = i * 60 + 6, b = a + 47;
    const y = h(a), z = h(b);
    const color = ['#ff5359','#ffcb37','#397bf3'][i%3];
    poly(c,[a,y,b,z,b-16,z+54],color,'#34416a',2.8);
    poly(c,[a+2,y+3,b-2,z+3,b-3,z+10,a+8,y+11],'#fff3b3');
    poly(c,[a+6,y+11,b-16,z+50,b-14,z+17],'#46195737');
  }
  c.restore();
}

// The title screen fills the viewport. In combat a uniform scale keeps the ring and hit area aligned.
export function layout(w,h,menu,g) {
  const narrow = w / h < 1.08;
  const s = menu ? Math.min(w/1160,h/715) : Math.min(w/1550,h/828);
  const field = arena(g);
  return menu
    ? { x:w/2, y:h*(narrow ? .522 : .701), rx:w*.613, ry:h*(narrow ? .105 : .164), s, narrow }
    : { x:w/2, y:h*(narrow ? .49 : .605), rx:field.rx*s, ry:field.ry*s*.55, s, narrow };
}

// Zoom around a fixed centre on tall phones. Leave room to see approaching edges.
export function phoneZoom(g,L,w,h) {
  if (w >= h*.8) return 1;
  let zoom=Math.min(1.52,h*.8/w);
  for (const p of g.players) {
    if (p.lostAt!=null && g.tick-p.lostAt>=40) continue;
    zoom=Math.min(zoom,w*.5/(L.s*(Math.abs(p.x)+175)));
  }
  return Math.max(1,zoom);
}

function ring(c,L,p,rand,menu) {
  const {x,y,rx,ry} = L;
  at(c,x,y);
  c.scale(rx/510, ry/168);
  const edge = '#313850';
  // Staggered blocks follow the curved face of the floating island.
  for(let row=7;row>=0;row--) {
    for(let i=0;i<25;i++) {
      const a = Math.PI*(i-(row%2)*.5)/24, b=a+Math.PI/24;
      const r = 504 - row*(menu ? 0 : 11);
      const x1 = r*Math.cos(a), x2 = r*Math.cos(b);
      const y1 = 166*Math.sin(a)+row*46, y2=166*Math.sin(b)+row*46;
      const color = ['#8b7371','#a28779','#736471','#927875'][Math.floor(rand()*4)];
      poly(c,[x1,y1-13,x2,y2-13,x2-2,y2+37,x2+6,y2+44,x1-2,y1+44],color,edge,3);
      poly(c,[x1,y1+21,x2,y2+26,x2+4,y2+40,x1-4,y1+42],'#392c4a49');
      poly(c,[x1-5,y1+6,x2+6,y2+6,x2+4,y2+10,x1-5,y1+10],'#ffdea853');
      if(rand()<.4) poly(c,[x2+11,y2+21,x2+23,y2+21,x2+18,y2+28,x2+10,y2+28],'#342c4b52');
    }
  }
  oval(c,0,11,511,168,p[8],edge,6);
  for(let i=0;i<55;i++) {
    const a = Math.PI*(i+.5)/55;
    const x=505*Math.cos(a), y=166*Math.sin(a);
    const r = 9+rand()*13;
    oval(c,x,y+9,r,r*.87,p[8]);
    if(i%5===2 || rand()<.09) {
      const n = 4 + rand()*9;
      for(let k=0;k<n;k++) {
        const xx = x+Math.sin(k*.6)*5, yy = y+18+k*10;
        const side=k%2?-1:1;
        poly(c,[xx,yy,xx+side*12,yy-3,xx+side*10,yy+8,xx+side*3,yy+14,xx,yy+8],k%3?p[8]:p[7],p[5],1.5);
      }
    }
  }
  oval(c,0,0,510,168,gradient(c,-165,157,p[6],p[7],p[7]),p[8],4);
  oval(c,0,0,503,163,null,p[6],7);
  for(let i=0;i<530;i++) {
    const a=rand()*Math.PI*2, r=Math.sqrt(rand())*.98;
    const x=Math.cos(a)*500*r, y=Math.sin(a)*164*r;
    oval(c,x,y,rand()*13+2,rand()*2+1,i%2?'#fffba52d':'#226b4921');
    if (r>.7 && i%3===0) {
      poly(c,[x-8,y,x-13,y-9,x-4,y-5,x,y-13,x+1,y-6,x+9,y-9,x+5,y],i%2?p[8]:p[6]);
      if(i%4===0) {
        for(let n=0;n<5;n++) oval(c,x+Math.cos(n*1.257)*4,y-7+Math.sin(n*1.257)*4,3.5,3.5,i%8?'#ffe64e':'#fffdda');
        oval(c,x,y-7,2.4,2.4,'#fa9829');
      }
    }
  }
  if (!menu) {
    oval(c,0,0,431,137,null,'#fffad79c',4);
    oval(c,0,0,106,39,null,'#fffad79c',4);
    poly(c,[-55,-13,-22,1,0,-20,22,1,55,-13,39,12,-39,12],'#fffad79c');
    poly(c,[-38,17,38,17],null,'#fffad79c',5);
  }
  c.restore();
}

export function scenery(c,w,h,L,menu,g) {
  const rand=randomSequence(911);
  const p=palettes[g.stage], horizon=L.y - L.ry*.78;
  c.fillStyle=gradient(c,0,horizon,p[0],p[1],p[2]);
  c.fillRect(0,0,w,h);
  const scale=Math.min(w/1150,h/700);
  const s = Math.max(scale, h/1180);
  for(let i=0;i<12;i++) {
    const x=rand()*w;
    cloud(c,x,horizon*(.29+rand()*.65),(.25+rand()*.63)*s);
  }
  cloud(c,0,horizon*.67,1.64*s);
  cloud(c,w*.95,horizon*.74,1.6*s);
  for(let row=0;row<2;row++) {
    const pts=[-10,h];
    for(let x=-50;x<w+180*s;x+=s*66) {
      const y=horizon - (rand()*123 + 40 - row*71)*s;
      pts.push(x,y);
      if (!row) poly(c,[x-60*s,y+40*s,x,y-40*s,x+90*s,y+75*s],p[3]);
    }
    poly(c,[...pts,w+170*s,h],p[row+3]);
  }
  c.globalAlpha=.88;
  castle(c,w*.1,horizon-76*s, .89*scale,false);
  castle(c,w*.89,horizon-49*s, .82*scale,true);
  c.globalAlpha=1;
  for(let i=0;i<85;i++) {
    const x=rand()*w;
    bush(c,x,horizon+(24+rand()*55)*s, (23+rand()*41)*s,p);
  }
  c.fillStyle=gradient(c,horizon,h,p[3]+'00',p[3],'#47749b');
  c.fillRect(0,horizon,w,h-horizon);
  for(let i=0;i<8;i++) cloud(c,rand()*w,h*(.8+rand()*.24),s*(.7+rand()));
  for(let i=0;i<2;i++) pennants(c,w*i,Math.min(w,h*1.87),i?-1:1);
  ring(c,L,p,rand,menu);
}
