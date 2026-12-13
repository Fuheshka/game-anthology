import { fallen, REVIVE, ROOMS } from './logic.js';
import { colors, sprite } from './sprites.js';
import { box, glow, oval, scenery } from './scenery.js';

export function clock(time) {
  return [Math.floor(time/60), Math.floor(time%60)].map(n => String(n).padStart(2,'0')).join(':');
}
function bar(c,x,y,w,h,ratio,color) {
  box(c,x-1,y-1,w+2,h+2,'#080b1c');
  box(c,x,y,w,h,'#40283e');
  box(c,x,y,w*Math.max(0,ratio),h,color);
  box(c,x,y,w*Math.max(0,ratio),1,'#ffffff61');
}
function ring(c,x,y,r,color,width=1) {
  c.beginPath();
  c.arc(x,y,r,0,Math.PI*2);
  c.strokeStyle=color;
  c.lineWidth=width;
  c.stroke();
}
function actor(c,a,t) {
  const {x,y,role,kind,id,hp} = a;
  const boss = kind === 'boss';
  const color = colors[id];
  const r = boss ? 20 : role ? 11 : 8;
  const bob = Math.sin(t*(a.moving || kind ? 13 : 4)+x*.2);
  oval(c,x,y+6,r,3,'#05071499');
  if (role && !hp) {
    sprite(c,'grave',x,y+5,1.5);
    box(c,x-1,y-20,3,9,color);
    box(c,x-4,y-17,9,3,color);
    return;
  }
  if (role) {
    glow(c,x,y,20,color+'40');
    oval(c,x,y+6,r,3,color);
    oval(c,x,y+6,r-2,2,'#141326');
    if (a.guard) ring(c,x,y-4,16,'#99f6ff',2);
    if (a.haste) ring(c,x,y-4,14,'#fab6ff');
    if (a.dodge) for(let i=1;i<=3;i++) {
      oval(c,x-a.dx*i*6,y-a.dy*i*6,9-i,9-i,color+'55');
    }
  }
  if (a.cast) {
    oval(c,x,y,60,60,'#ff33485c');
    ring(c,x,y,60,'#ff5264');
    ring(c,x,y,60*(1-a.cast/.86),'#ffbf94',2);
  }
  const skin=boss ? ['queen','golem','boss'][a.act] || kind : role || kind;
  if (a.elite) {glow(c,x,y,20,'#ffae4855');ring(c,x,y-4,13,'#ffb536');}
  if (a.poison>0 || a.frost>0) ring(c,x,y-4,r+1,a.frost>0?'#9bf1ff':'#a4fc60');
  sprite(c,skin,x,y+6+bob*(kind==='bat' ? 3 : 1),boss ? 2 : a.elite?1.4:1,a.dx < 0,a.hit>.44 || kind && a.hit>.055);
  if (role) {
    bar(c,x-11,y-21,22,2,hp/a.max,color);
    for(let i=0;i<=id;i++) box(c,x-id*2+i*4-1,y-26,3,3,color);
  } else if (!boss && hp<a.max) bar(c,x-8,y-14,16,2,hp/a.max,'#ff6468');
}
function effect(c,e) {
  const p=e.age/.36;
  c.globalAlpha=1-p;
  const color = e.kind==='slam' || e.kind==='hurt' ? '#ff5143' : e.kind==='resonance' ? '#e884ff' : e.kind==='coin' ? '#ffcf54' : colors[e.id] || '#ffffff';
  if (['resonance','thorns','blast','heal','revive','buff','slam','dash'].includes(e.kind)) {
    ring(c,e.x,e.y,e.size*(.5+.5*p),color,2);
    glow(c,e.x,e.y,e.size,color+'6f');
  }
  if (e.kind==='coin') {
    oval(c,e.x,e.y-12-p*18,3,4,'#ffb224');
    box(c,e.x-1,e.y-15-p*18,2,4,'#fff695');
  }
  for(let i=0;i<9;i++) {
    const a=i*2.4;
    const r=(8+4*(i%4))*p;
    box(c,e.x+Math.cos(a)*r,e.y+Math.sin(a)*r-4,2,2,color);
  }
  c.globalAlpha=1;
}

export function renderer(canvas, tr) {
  const scene=scenery();
  const ctx=canvas.getContext('2d');
  ctx.imageSmoothingEnabled=false;
  ctx.scale(2,2);
  function label(str,x,y,size,color='#fff5df',align='center') {
    ctx.font='bold '+size+'px system-ui, sans-serif';
    ctx.textAlign=align;
    ctx.fillStyle=color;
    ctx.fillText(str,x,y);
  }
  return (g,roles,pads,t,effects) => {
    const c=ctx;
    scene(c,g,t,roles);
    if (!g) return;
    for (const z of g.zones || []) {
      oval(c,z.x,z.y,z.r,z.r,'#ff482440');
      ring(c,z.x,z.y,z.r,'#ff653c');
      ring(c,z.x,z.y,Math.max(0,z.r*(1-z.time/z.delay)),'#ffdb8f',2);
    }
    for(const trap of g.traps) {
      const {x,y,cycle}=trap;
      const hot=g.phase==='fight' && cycle>2.4;
      box(c,x-10,y-7,20,14,hot?'#9e4539':'#14182a');
      if (hot) glow(c,x,y,24,'#ff5428cc');
      for(let i=-1;i<=1;i++) {
        const high = hot && cycle>3.2;
        for(let j=0;j<(high ? 12 : 4);j++) {
          const w=high ? 2-j/6 : 2-j/2;
          box(c,x+i*6-w,y+3-j,w*2+1,1,high?'#fff6da':hot?'#ffa769':'#52576a');
        }
      }
    }
    if(g.shrine) {
      const {x,y}=g.shrine;
      const color=['#7dffd4','#ffa346','#dd9aff'][g.act];
      glow(c,x,y,27,color+'77');
      oval(c,x,y+4,11,4,'#0f1227');
      box(c,x-7,y-3,14,7,'#46506d');
      box(c,x-9,y-4,18,2,color);
      const top=y-13+Math.sin(t*3)*2;
      for(let i=-5;i<=5;i++) box(c,x-5+Math.abs(i),top+i,11-2*Math.abs(i),1,color);
      box(c,x-2,top-2,2,3,'#ffffff');
      label('L / A',x,y+15,7,color);
    }
    for(const m of g.mines) {
      if (m.turret) {
        box(c,m.x-6,m.y+3,12,3,'#704761');
        box(c,m.x-2,m.y-9,4,6,'#a5b9cc');
      }
      ring(c,m.x,m.y,9,colors[m.id]);
      box(c,m.x-4,m.y-4,8,8,'#fec74e');
      box(c,m.x-2,m.y-2,4,4,'#682b30');
    }
    if (g.phase==='clear' || g.phase==='loot') {
      glow(c,240,132,38,'#ffb628b8');
      sprite(c,'chest',240,143,1.7);
    }
    for(const a of [...g.enemies,...g.heroes].sort((a,b) => a.y-b.y)) actor(c,a,t);
    for(const s of g.shots) {
      const color=colors[s.id] ?? '#ff442b';
      glow(c,s.x,s.y,11,color+'da');
      oval(c,s.x,s.y,4,4,color);
      box(c,s.x-1,s.y-1,3,3,'#fff4c4');
    }
    for(const a of g.enemies) if (a.marks?.some(until => until >= g.time)) {
      for(let i=0;i<3;i++) box(c,a.x-6+i*5,a.y-(a.kind==='boss'?42:20),4,3,
        a.marks[i] >= g.time ? colors[i] : '#151129');
    }
    for(const e of effects) {
      effect(c,e);
      if (e.kind==='resonance') label('+60',e.x,e.y-14-e.age*38,11,'#ffd8ff');
    }
    box(c,0,0,480,32,'#0a0d1d');
    for(const h of g.heroes) {
      const x=6+h.id*106, color=colors[h.id];
      sprite(c,h.role,x+11,26);
      const source = h.id===2 ? tr('Клав.','Keys') : pads[h.id] ? tr('Пад','Pad') : tr('Бот','Bot');
      label('P'+(h.id+1)+' · '+source,x+25,12,7.5,color,'left');
      label(h.hp+'/'+h.max,x+98,12,7,'#ebe8ff','right');
      bar(c,x+25,15,73,4,h.hp/h.max,color);
      bar(c,x+25,22,46,2,1-h.cool/h.cooldown,'#ffca59');
      bar(c,x+75,22,23,2,1-h.dash/(h.talents?.includes('blink')?.75:1.6),'#91efff');
    }
    label(tr('Зал ','Hall ')+g.room+' / '+(g.limit||ROOMS),352,20,8);
    oval(c,387,16,4,5,'#f5a324');
    box(c,386,13,2,5,'#fff692');
    label(g.coins,401,20,10,'#ffd367');
    label(clock(g.time),434,20,10);
    const boss=g.enemies.find(e=>e.kind==='boss');
    if (boss) {
      bar(c,153,39,174,6,boss.hp/boss.max,'#e24064');
      label([tr('Матка роя','Brood Queen'),tr('Литейщик','Iron Giant')][g.act] || tr('Король склепа','Crypt King'),240,45,8);
    } else if (g.map && g.phase==='fight') {
      box(c,178,34,124,14,'#080b17df');
      label(tr('Волна ','Wave ')+g.wave+'/'+(g.wave+g.reserve.length)+tr('   Врагов ','   Enemies ')+g.enemies.length,240,44,8);
    }
    const nearby=g.heroes.some(h=>h.hp && fallen(g,h));
    const down=g.heroes.some(h=>!h.hp);
    let hint=tr('J / X   Атака       K / Y   Навык       Пробел / B   Рывок       P   Пауза',
      'J / X   Attack       K / Y   Skill       Space / B   Dash       P   Pause');
    if (down) hint = g.coins<REVIVE ? tr('Для воскрешения нужно 6 монет','Revival costs 6 coins')
      : tr('Подойдите к могиле · L / A   Воскресить за 6 монет','Approach a grave · L / A   Revive for 6 coins');
    if (g.phase==='clear' && !(nearby && g.coins>=REVIVE))
      hint=tr('Зал зачищен · Подойдите к сундуку и нажмите L / A','Hall clear · Approach the chest and press L / A');
    box(c,0,250,480,20,'#090c1bf2');
    label(hint,240,263,8.5,down || g.phase==='clear' ? '#ffda82' : '#d7d8e8');
  };
}
