import { hazardAt } from './logic.js';
import { banner, drawHazard } from './hazards.js';
import { replayCamera } from './replay.js';
import { at, gradient, ink, oval, path, poly, star } from './art.js';
import { layout, scenery, phoneZoom } from './scenery.js';
import { knight } from './knight.js';

function heading(c, text, y, size, width, gold) {
  c.font = '1000 ' + size + 'px "Arial Black", "Arial", sans-serif';
  c.textAlign='center';
  c.textBaseline='alphabetic';
  const letters = Array.from(text);
  const gap = size * .055;
  const total = c.measureText(text).width + gap * letters.length;
  at(c,0,y);
  c.scale(width / total,1);
  const color = gradient(c,-size*.72,0,...(gold
    ? ['#fff79e','#ffd12e','#ff9818'] : ['#ffffff','#fffbe4','#ffdf9e']));
  for(const [offset, stroke, fill, thickness] of [
    [9,ink,ink,.174], [0,ink,ink,.164], [5,gold?'#b84213':'#b77a51',null,.066],
    [0,color,color,.046]
  ]) {
    let x=-total/2;
    for(const ch of letters) {
      const w = c.measureText(ch).width;
      const u = (x+w/2)/total;
      at(c,x+w/2,offset+u*u*54,1,u*.205);
      c.strokeStyle=stroke;
      c.lineWidth=size*thickness;
      c.strokeText(ch,0,0);
      if(fill) {
        c.fillStyle=fill;
        c.fillText(ch,0,0);
      }
      c.restore();
      x+=w+gap;
    }
  }
  c.restore();
}

function logo(c,w,h,narrow,en) {
  const s = Math.min(w/(narrow ? 715 : 1170),h/(narrow ? 920 : 724));
  at(c,w/2,narrow ? h*.19 : h*.245,s);
  for(const side of [-1,1]) {
    at(c,0,0,1,0,side);
    path(c,'M-267 40 L-321 20 L-315 41 L-348 52 L-286 68 L-289 85 L-228 73Z','#fc4d3d',ink,6);
    path(c,'M-314 44 L-289 53 L-289 65 L-336 53Z','#be2940',null);
    path(c,'M-315 28 L-277 43',null,'#ffbc62',4);
    star(c,-315,-30,17,'#ffce34',.24);
    star(c,-287,-71,8,'#fffed4',.1);
    star(c,-238,-89,12,'#fffed4',.3);
    c.restore();
  }
  at(c,0,-92,.95,-.08);
  path(c,'M-37 -36 L-13 -20 L1 -48 L19 -20 L40 -36 L32 0 L-30 0Z','#ffba14',ink,6);
  path(c,'M-30 -29 L-14 -14 L2 -41 L14 -19 L3 -26 L-5 -9 L-25 -9Z','#fff68a',null);
  path(c,'M-32 -9 L34 -9 L33 3 L-31 3Z','#ffe263',ink,4);
  for(const [x,y] of [[-37,-36],[1,-48],[40,-36]]) oval(c,x,y,5,5,'#ffda35',ink,3.5);
  poly(c,[-6,-16,1,-25,9,-16,2,-9],'#fa413c',ink,2);
  c.restore();
  heading(c,en?'RAGDOLL':'ТРЯПИЧНЫЕ',-5,104,567,false);
  heading(c,en?'KNIGHTS':'РЫЦАРИ',94,131,479,true);
  c.restore();
}

function item(c,p,t) {
  if(p.kind==='bomb') {
    oval(c,0,0,162,89,'#ef3e362b','#ff4636',4);
    oval(c,0,0,p.age/2.4*162,p.age/2.4*89,null,'#ff6049',3);
  }
  oval(c,0,0,28,9,'#132a4959');
  at(c,0,-31+Math.sin(t*5)*4,1,.1*Math.sin(t*4));
  switch(p.kind) {
    case 'pan':
      path(c,'M-5 5 L22 -27 L28 -21 L1 10Z','#834732',ink,4);
      oval(c,-7,5,21,20,'#8997ba',ink,4);
      oval(c,-7,5,15,14,'#38435c',ink);
      break;
    case 'magnet':
      path(c,'M-23 -16 L-23 6 A23 23 0 0 0 23 6 L23 -16 H8 V6 A8 8 0 0 1 -8 6 V-16Z','#fc3640',ink,4);
      path(c,'M-23 -6 V-18 H-8 V-6Z M8 -6 V-18 H23 V-6Z','#eefaff');
      break;
    case 'banana':
      path(c,'M-5 -21 L5 -22 Q4 14 32 11 Q14 31 1 8 L-9 24 L-15 19 L-11 10 Q-22 21 -32 12 Q-5 11 -5 -21Z','#ffe229',ink,4);
      path(c,'M0 -12 Q-1 5 -9 8',null,'#fff9a1',4);
      break;
    case 'bomb':
      path(c,'M0 -15 Q-1 -39 16 -30',null,ink,5);
      oval(c,0,2,22,22,Math.sin(p.age*23)>0?'#e74643':'#394163',ink,4);
      oval(c,-8,-7,5,5,'white');
      star(c,18,-31,14,'#ffdd3b',t*11);
      break;
  }
  c.restore();
}

const teamColors = ['#36aeff','#ff5451','#bf70ff'];
const impactWords = {
  pan:['ДЗЫНЬ!','CLANG!'], strike:['СТРАЙК!','STRIKE!'],
  banana:['ОЙ!','OOPS!'], blast:['БУМ!','BOOM!'],
  save:['УФ!','PHEW!'], escape:['УШЁЛ!','FREE!']
};

function stamp(c, value, x, y, color, size) {
  c.font='1000 '+size+'px "Arial Black",Arial,sans-serif';
  c.textAlign='center';
  c.textBaseline='middle';
  c.lineWidth=size*.24;
  c.strokeStyle=ink;
  c.strokeText(value,x,y+2);
  c.strokeText(value,x,y);
  c.fillStyle=color;
  c.fillText(value,x,y);
}

function marker(c,p,t,held,scale,en,width,replaying) {
  if(p.lostAt!=null) return;
  const y=p.y*.55-p.z;
  const color=teamColors[p.id];
  const prompt = !replaying && p.jumpLabel && (p.ledge || (held && !p.escapeCd));
  if(prompt) {
    const text=p.ledge ? (en?'Climb':'Спастись') : (en?'Escape':'Вырваться');
    const zoom=Math.min(1.8,Math.max(1, .68/scale));
    const limit=Math.max(0,width/2/scale-119*zoom);
    at(c,Math.min(limit,Math.max(-limit,p.x)),y-183,zoom);
    c.fillStyle=ink;
    c.beginPath();
    c.roundRect(-107,-22,214,44,13);
    c.fill();
    stamp(c,p.jumpLabel+' · '+text,0,-2,'#fff6bd',18);
    c.fillStyle=color;
    c.fillRect(-94,14,188*(p.ledge ? p.ledge/.9 : held.holding/1.05),4);
    c.restore();
  } else {
    const h=y-170+Math.sin(t*5+p.id)*3;
    poly(c,[p.x-10,h,p.x+10,h,p.x,h+11],color,ink,2.7);
  }
  if(p.ledge) return;
  if(p.dashCd>0 || p.holding) {
    const progress = p.holding ? Math.min(1,(1.05-p.holding)/.42) : 1-p.dashCd/1.25;
    poly(c,[p.x-26,p.y*.55+13,p.x+26,p.y*.55+13],null,ink,8);
    poly(c,[p.x-25,p.y*.55+13,p.x-25+50*progress,p.y*.55+13],null,p.holding?'#ffdb39':color,4);
  }
}

function impact(c,fx,age,en,reduced) {
  const word=impactWords[fx.type];
  const burst=['hit','push','throw','strike','pan','blast'].includes(fx.type);
  if(burst && age<.43) {
    const r=(fx.type==='blast'?155:75)*(.5+age);
    at(c,0,0,1,.2);
    for(let i=0;i<9;i++) {
      c.rotate(Math.PI*2/9);
      poly(c,[r*.45,-5,r*(1.4+i%3*.24),0,r*.45,5],i%2?'#fff8bc':'#ffc22d');
    }
    c.restore();
  }
  if(!word) return;
  const rise=fx.type==='strike' ? 155 : 99;
  at(c,0,-rise-(reduced?0:age*52),reduced?1:1+.22*Math.sin(age*6),-.12);
  stamp(c,word[en?1:0],0,0,'#ffdf43',fx.type==='strike'?41:31);
  c.restore();
}

export function createRenderer(canvas,en) {
  const ctx=canvas.getContext('2d');
  const bg=document.createElement('canvas');
  let key='', L, camera, liveZoom;
  return function draw(g,menu,t,effects,reduced=false,replaying=false) {
    const w=canvas.clientWidth, h=canvas.clientHeight;
    if (!w || !h) return;
    const ratio=Math.min(window.devicePixelRatio || 1,2);
    const id=[w,h,ratio,menu,g.stage].join('-');
    if (id!==key) {
      key=id;
      camera=null;
      liveZoom=null;
      canvas.width=bg.width=Math.round(w*ratio);
      canvas.height=bg.height=Math.round(h*ratio);
      L=layout(w,h,menu,g);
      const c=bg.getContext('2d');
      for(const pen of [ctx,c]) {
        pen.scale(ratio,ratio);
        pen.lineJoin=pen.lineCap='round';
      }
      scenery(c,w,h,L,menu,g);
      if(menu) logo(c,w,h,L.narrow,en);
    }
    const s=L.s;
    ctx.save();
    const shock=effects.findLast(fx=>['hit','pan','blast','throw','strike','crash'].includes(fx.type) && g.tick-fx.tick<14);
    if(!reduced && shock && !replaying) {
      const force=(14-g.tick+shock.tick)/14 * (shock.type==='hit'?3:6)*s;
      ctx.translate(Math.sin(g.tick*1.4)*force-force,Math.cos(g.tick*1.8)*force-force);
      ctx.scale(1+2*force/w,1+2*force/h);
    }
    if(replaying && !reduced) {
      const goal=replayCamera(g,L,w,h);
      if (!camera) camera=goal;
      for (const k of ['x','y','zoom']) camera[k]+=(goal[k]-camera[k])*.16;
      ctx.translate(camera.x,camera.y);
      ctx.scale(camera.zoom,camera.zoom);
    } else {
      camera=null;
      if(!menu && !reduced && L.narrow) {
        const target=phoneZoom(g,L,w,h);
        // Pull back immediately for dashes and portal exits. Ease in after a ring-out.
        liveZoom=liveZoom==null ? target : Math.min(target,liveZoom+(target-liveZoom)*.09);
        ctx.translate(L.x*(1-liveZoom),L.y*(1-liveZoom));
        ctx.scale(liveZoom,liveZoom);
      }
    }
    ctx.drawImage(bg,0,0,w,h);
    for(let i=0;i<18;i++) {
      const x=(i*239+t*(14+i%6))%(w+60)-30;
      const y=h*(.2+.79*(i*.732%1)) + Math.sin(t+i)*15;
      at(ctx,x,y,s,t*.8+i);
      oval(ctx,0,0,5,2,i%2?'#fff8bf':'#f8bc32');
      ctx.restore();
    }
    if(menu) {
      const size = L.narrow ? Math.min(w/485,h/890) : Math.min(w/789,h/497);
      for(const p of g.players.slice(0,2)) {
        const x=w*(p.id ? .79 : .21);
        const y=L.y+L.ry*.26;
        at(ctx,x,y,size);
        oval(ctx,0,0,80,12,'#31513359');
        oval(ctx,0,0,51,8,'#21334540');
        knight(ctx,p,t,1);
        const glow = Math.max(0,Math.sin(t*2+p.id*3))**8;
        star(ctx,p.face*102,-133+Math.sin(t*3.5)*4,glow*15,'#fff',t);
        ctx.restore();
      }
      ctx.restore();
      return;
    }
    at(ctx,L.x,L.y,s);
    const phase=hazardAt(g);
    if(phase) drawHazard(ctx,g,phase,reduced);
    const players=g.players.filter(p=>p.lostAt==null || g.tick-p.lostAt<40).sort((a,b)=>a.y-b.y);
    for(const p of players) {
      if(p.lostAt==null && !p.ledge) {
        oval(ctx,p.x,p.y*.55,55,12,'#1823384a');
        oval(ctx,p.x,p.y*.55,50,11,null,teamColors[p.id],3);
      }
      if(p.magnet) oval(ctx,p.x,p.y*.55,85+Math.sin(t*9)*9,49,null,'#ff57bb',4);
    }
    if(g.item) {
      at(ctx,g.item.x,g.item.y*.55);
      if(g.item.kind!=='bomb') {
        const pulse=35+5*Math.sin(t*6);
        oval(ctx,0,0,pulse,pulse*.39,'#fff19c80','#fffbd7',3);
        star(ctx,27,-52,7+4*Math.sin(t*6),'#fffdea',t);
      }
      item(ctx,g.item,t);
      ctx.restore();
    }
    for(const p of players) {
      const fading = p.lostAt==null ? 0 : (g.tick-p.lostAt)/40;
      at(ctx,p.x,p.y*.55-p.z+fading*fading*100,1,fading*2*p.face);
      ctx.globalAlpha=(1-fading)*(p.out ? Math.max(0,1+p.z/105) : 1);
      if(p.dash) for(let i=0;i<4;i++) {
        const x=-p.vx*.17, y=-p.vy*.09;
        poly(ctx,[x,y-30-i*20,0,-30-i*20],null,'#fff9bc',6);
      }
      if(p.swing) {
        at(ctx,0,-50,1,(.29-p.swing)*4,p.face);
        path(ctx,'M48 -91 Q171 -76 124 37 Q151 -61 48 -91','#fff7bcbf',null);
        ctx.restore();
      }
      if(p.guard && !p.ledge && p.lostAt==null) {
        const glow=teamColors[p.id];
        oval(ctx,0,-70,71,79,glow+'26','#fffdda',3);
        oval(ctx,0,-70,75,83,null,glow+'c9',3);
      }
      knight(ctx,p,t,.81);
      ctx.restore();
    }
    for(const fx of effects) {
      const age = (g.tick-fx.tick)/48;
      const dust = ['land','jump','dash'].includes(fx.type);
      at(ctx,fx.x,fx.y*.55-fx.z-(dust?0:60));
      ctx.globalAlpha=1-age;
      for(let i=0;i<9;i++) {
        const a=i*2.4;
        const r=age*(fx.type==='blast'||fx.type==='crash'?220:100)+17;
        if(dust) oval(ctx,Math.cos(a)*r,-age*33,13,9,'#fffacd');
        else star(ctx,Math.cos(a)*r,Math.sin(a)*r,15*(1-age),i%2?'#ffffcf':'#ffac21',a+age);
      }
      impact(ctx,fx,age,en,reduced);
      ctx.restore();
    }
    for(const p of players) {
      const holder=g.players.find(q=>q.heldId===p.id);
      marker(ctx,p,t,holder,s,en,w,replaying);
    }
    ctx.restore();
    ctx.restore();
    if(phase && !replaying) banner(ctx,phase,w,h,en);
  };
}
