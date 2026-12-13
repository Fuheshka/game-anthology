import { createSpace } from './space.js';
import { mishaps,sectors,rolesAt,modeNames } from './voyage.js';
import { spaceWeather, adversary, burst, flightEffects } from './scenery.js';
import { FIELD, STATIONS, DURATION, nearby, wave } from './logic.js';
import { cyan, coral, gold, white, muted, ink, box, circle, poly, glow, label, astronaut, ship, makeSky } from './art.js';

const green = '#66efaf';
const clock = sec => Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0');

function meter(c,x,y,w,h,value,color) {
  box(c,x,y,w,h,'#303d5d',3);
  if (value > 0) box(c,x,y,w*value,h,color,3);
}

function title(c,word,x,y,width,color,shadow) {
  c.save();
  c.translate(x,y);
  c.transform(1,-.04,-.17,1,0,0);
  c.font='1000 123px system-ui, sans-serif';
  c.textAlign='left';
  c.textBaseline='alphabetic';
  c.lineJoin='round';
  c.scale(width/c.measureText(word).width,1);
  c.strokeStyle=ink;
  c.lineWidth=13;
  c.strokeText(word,0,10);
  c.strokeText(word,0,0);
  c.fillStyle=shadow;
  c.fillText(word,0,10);
  c.fillStyle=color;
  c.fillText(word,0,0);
  c.restore();
}

function roles(c,ru,pads,settings,menu,s) {
  const names = ru ? ['Пилот','Стрелок','Инженер'] : ['Pilot','Gunner','Engineer'];
  const lines = ru ? [
    ['Стики · полёт и поворот','Триггеры · ускорение','Или стрелки + Shift'],
    ['Правый стик · прицел','A / B · огонь / ракета','Или мышь + ЛКМ / ПКМ'],
    ['WASD · ходьба    1–4 · к станции','E · сервис    Q · мощность','Пробел · аварийный ремонт']
  ] : [
    ['Sticks · move and turn','Triggers · boost','Or arrows + Shift'],
    ['Right stick · aim','A / B · fire / missile','Or mouse + left / right click'],
    ['WASD · walk    1–4 · go to station','E · service    Q · divert power','Space · emergency repair']
  ];
  for (let i=0;i<3;i++) {
    const x=40+i*407, color=[cyan,coral,gold][i];
    box(c,x,486,386,207,'#0f1934f7',16);
    box(c,x+26,486,76,4,color);
    circle(c,x+51,535,32,'#263452');
    astronaut(c,x+51,535,color,.88);
    label(c,names[i],x+97,534,28,white,'left',850);
    const slot=rolesAt(s)[i];
    if(!menu)label(c,settings.bots[slot]?(ru?'Бот':'Bot'):'P'+(slot+1),x+358,535,22,color,'right',900);
    for (let n=0;n<3;n++) {
      const pad = slot<2 && pads[slot]!=null && n===2;
      if(s.mode==='rotation' && s.time>=60 && !menu) {
        const hints=ru?[['WASD · полёт','E · форсаж'],['Стики или стрелки','A / Shift · огонь, B / C · ракета'],['Стик или 1–4 · идти','A / ЛКМ · сервис, B / ПКМ · ремонт']]:
          [['WASD · fly','E · boost'],['Sticks or arrows','A / Shift · fire, B / C · missile'],['Stick or 1–4 · move','A / LMB · service, B / RMB · patch']];
        lines[i]=[...hints[i],ru?'Смена ролей':'Seats swapped'];
      }
      const connected = ru ? 'Геймпад подключён' : 'Controller connected';
      label(c,pad?'●  '+connected:lines[i][n],x+26,591+34*n,20,pad?green:n===2?muted:white,'left',550);
    }
  }
}

function briefing(c,ru,image,t,three) {
  if (!three && image.naturalWidth) c.drawImage(image,557,44+Math.sin(t*1.8)*6,707,424);
  c.save();c.translate(9,-8);c.scale(.92,.9);
  for (let i=0;i<3;i++) {
    const x=74+i*15;
    poly(c,cyan,x,53,x+10,53,x+3,69,x-7,69);
  }
  label(c,ru?'1–3 ИГРОКА    /    ЛОКАЛЬНЫЙ КООП':'1–3 PLAYERS    /    LOCAL CO-OP',136,62,20,cyan,'left',850);
  title(c,ru?'ПЬЯНЫЙ':'DRUNK',65,199,523,white,'#819aca');
  title(c,ru?'ЭКИПАЖ':'CREW',49,305,535,gold,'#df6539');
  c.restore();
}

function deck(c,s,ru,t) {
  box(c,912,0,368,720,'#0c152c');
  box(c,912,0,2,720,'#34436a');
  astronaut(c,956,41,gold,.74);
  label(c,ru?'Инженер':'Engineer',994,41,25,white,'left',850);
  const names=ru?['Реактор','Щиты','Двигатели','Ракеты']:['Reactor','Shields','Engines','Missiles'];
  const actions=ru?['Охлаждать','Заряжать щиты','Заправлять','Грузить ракеты']:['Cool cannon','Charge shields','Refuel','Load missiles'];
  const close=nearby(s), px=1096, py=232;
  box(c,927,78,338,308,'#475678',20);
  box(c,931,82,330,300,'#182542',16);
  for(let x=942;x<1240;x+=28) {
    for(let y=95;y<370;y+=28) box(c,x,y,26,26,'#293958',4);
  }
  for(let x=953;x<1244;x+=24) box(c,x,py-1,14,3,'#7186a8');
  for(let i=0;i<4;i++) {
    const x=px+STATIONS[i].x, side=i<2?-1:1, y=py+side*93;
    const hp=s.health[i], incident=s.incidents[i], active=close===i||s.destination===i;
    const color=incident||!hp?coral:hp<100?gold:green;
    const wall=active?gold:incident?coral:'#4c6389';
    const boosted=s.power[i]===40;
    // Each room has a console against the outer wall and an open door inboard.
    box(c,x-76,y-54,152,108,wall,12);
    box(c,x-72,y-50,144,100,boosted?'#145367':'#1d3050',9);
    box(c,x-68,y-46,136,92,'#101c36',7);
    const door=y-side*48;
    box(c,x-35,door-14,70,28,'#2a3f5e');
    for(const sign of [-1,1]) {
      box(c,x+sign*36-3,door-6,6,13,active?gold:cyan,2);
      for(let j=0;j<3;j++) box(c,x+sign*(47+j*8)-2,door-4,4,8,'#8598b6',1);
    }
    const cy=y+side*12;
    label(c,(i+1)+' '+names[i],x,cy-20,17,white,'center');
    meter(c,x-57,cy-5,114,5,hp/100,color);
    label(c,Math.ceil(hp)+'%',x-56,cy+15,15,color);
    label(c,'ϟ '+s.power[i],x+56,cy+15,16,boosted?gold:cyan,'right');
    if (incident) {
      const fire=incident==='fire', ox=x+50, oy=y-side*34;
      glow(c,ox,oy,28+6*Math.sin(t*9),fire?'#ff6337b0':'#58e4ff91');
      if (fire) {
        for(let j=-1;j<=1;j++) {
          const h=16+Math.cos(j*10+t*12)*6;
          poly(c,j===0?gold:coral,ox+j*6-6,oy+6,ox+j*6+2,oy-h,ox+j*6+6,oy+6);
        }
      } else {
        circle(c,ox,oy,11,cyan);
        circle(c,ox,oy,8,ink);
        for(let j=0;j<3;j++) circle(c,ox+Math.sin(t*5+j)*8,oy-22+(t*35+j*7)%20,2,white);
      }
      meter(c,x-63,oy-2,26,5,s.progress[i],gold);
    }
  }
  const e=s.engineer, ex=px+e.x, ey=py+e.y*2.19;
  circle(c,ex,ey+12,13,'#07122aaa');
  astronaut(c,ex,ey,gold,.6);
  if (s.servicing) {
    for(let n=0;n<4;n++) {
      const a=n*1.57+t*6;
      circle(c,ex+Math.cos(a)*21,ey+Math.sin(a)*21,2.5,white);
    }
  }
  if (s.mishap?.kind==='cargo') box(c,px+116*Math.sin(s.mishap.life*3)-14,py-14,28,28,'#c78543',4);
  if (s.mishap?.kind==='lights'){
    const light=c.createRadialGradient(ex,ey,24,ex,ey,151);
    light.addColorStop(0,'#080c2000');light.addColorStop(1,'#040815ee');
    box(c,927,78,338,308,light,20);
  }
  if (s.boarder!=null) astronaut(c,px+STATIONS[s.boarder].x+35,py+STATIONS[s.boarder].y*2.19,coral,.57);
  const danger=s.incidents[close];
  const service=danger==='fire'?(ru?'Тушить пожар':'Extinguish fire'):
    danger==='breach'?(ru?'Заделать пробоину':'Seal breach'):
    s.health[close]<100?(ru?'Чинить':'Repair'):actions[close];
  const action=close===s.boarder?(ru?'E · выгнать захватчика':'E · repel intruder'):
    close===s.wire?.room?(ru?'Провода · ':'Wiring · ')+s.wire.code.map((v,i)=>i<s.wire.index?'✓':'ZXV'[v-1]).join('  '):close<0?(ru?'WASD · ходьба    1–4 · к станции':'WASD · walk    1–4 · station'):'E  ·  '+service;
  const swapped=s.mode==='rotation' && s.time>=60;
  const prompt=swapped ? action.replace(/^E /,ru?'ЛКМ / A ':'LMB / A ').replace('WASD',ru?'Стик':'Stick') : action;
  label(c,prompt,px,410,swapped?16:19,close<0?muted:gold,'center');
  const reset=s.power[close]===40;
  const routeHelp=close<0?(ru?'Q у пульта · усилить отсек':'Q at console · divert power'):
    reset?(ru?'Q · поровну':'Q · reset power'):(ru?'Q · усилить отсек за счёт других':'Q · divert power to this room');
  const fuseHelp=s.spare?(ru?'G · заменить предохранитель':'G · install fuse'):
    close===0&&s.health[0]>=50?(ru?'G · взять запасной   Q · питание':'G · take fuse   Q · power'):routeHelp;
  label(c,s.oxygen<100?'O₂   '+Math.floor(s.oxygen)+'%':fuseHelp,px,439,17,cyan,'center');
  box(c,933,461,326,43,'#233252',9);
  label(c,swapped?(ru?'ПКМ / B · ремонт':'RMB / B · patch'):ru?'Пробел · ремонт':'Space · patch',947,482,18,white);
  label(c,s.cooldown?Math.ceil(s.cooldown)+(ru?' с':'s'):(ru?'Готов':'Ready'),1244,482,18,s.cooldown?muted:green,'right');
  const rows = [
    [ru?'Форсаж':'Boost',s.fuel,cyan],
    [s.hot?(ru?'Перегрев':'Overheat'):(ru?'Нагрев':'Heat'),s.heat,s.hot?coral:gold],
    [ru?'Ракеты':'Missiles',s.missiles,coral]
  ];
  rows.forEach(([name,value,color],i)=>{
    const y=533+i*64;
    label(c,name,939,y,19);
    label(c,i===2?value+' / 3':Math.floor(value)+'%',1253,y,19,color,'right');
    meter(c,939,y+18,314,9,i===2?(value+s.reload)/3:value/100,color);
    if (i===2) for (const x of [1043,1148]) box(c,x,y+18,3,9,ink);
  });
}

function field(c,s,ru,t,effects,three) {
  c.save();
  c.translate(0,88);
  c.beginPath();
  c.rect(0,0,FIELD.w,FIELD.h);
  c.clip();
  const p=s.ship;
  const shake=Math.max(0,s.hitDelay-.3)*18;
  c.translate(shake*Math.sin(t*87),shake*Math.cos(t*113));
  spaceWeather(c,s,t,three);
  if(s.port) {
    const {x,y}=s.port;
    circle(c,x,y,65,'#5affb829');
    c.strokeStyle=green;c.lineWidth=3;c.stroke();
    for(let j=0;j<8;j++) {
      const a=t*.5+j*Math.PI/4;
      box(c,x+65*Math.cos(a)-5,y+65*Math.sin(a)-5,10,10,green,2);
    }
    label(c,ru?'Стоп':'Stop',x,y-12,17,white,'center');
    meter(c,x-39,y+7,78,6,s.dock/1.4,green);
  }
  flightEffects(c,s,t);
  for(const b of s.shots) if(b.lock?.hp>0) {
    c.beginPath();
    c.arc(b.lock.x,b.lock.y,b.lock.boss?60:28,0,Math.PI*2);
    c.strokeStyle=gold;
    c.lineWidth=2;
    c.stroke();
  }
  if (s.shield>0) {
    circle(c,p.x,p.y,39,'#69dfff12');
    c.strokeStyle=s.hitDelay>.3?white:'#65dbff80';
    c.lineWidth=2;
    c.stroke();
  }
  if(!three) ship(c,p,t,s.boosting);
  if(s.charge>0) meter(c,p.x-30,p.y+42,60,6,s.charge,cyan);
  c.save();
  c.translate(p.x,p.y);
  c.rotate(p.aim);
  if(!s.jammed)for(let i=0;i<4;i++) box(c,46+i*13,-1,6,2,gold);
  c.strokeStyle=gold;
  c.lineWidth=2;
  c.beginPath();
  c.arc(108,0,s.jammed?0:10,0,2*Math.PI);
  c.stroke();
  if(!s.jammed)circle(c,108,0,2,gold);
  c.restore();
  for (const e of s.enemies) adversary(c,e,p,t,three);
  for (const b of s.shots) {
    c.save();
    c.translate(b.x,b.y);
    c.rotate(b.angle);
    const color=b.kind==='enemy'?coral:b.kind==='missile'?gold:cyan;
    if(b.kind==='plasma') {glow(c,0,0,46,'#d84cff');circle(c,0,0,12,white);}
    glow(c,0,0,18,color+'a0');
    if (b.kind==='enemy') circle(c,0,0,7,coral);
    else box(c,-17,-3,20,6,color,3);
    circle(c,0,0,b.kind==='missile'?6:3,white);
    c.restore();
  }
  for (const fx of effects) {
    c.globalAlpha=1-fx.age;
    burst(c,fx);
    c.globalAlpha=1;
  }
  if (s.hitDelay>.28) {
    c.strokeStyle='#ff7365aa';
    c.lineWidth=16;
    c.strokeRect(0,0,FIELD.w,FIELD.h);
  }
  const bosses=s.enemies.filter(e=>e.boss);
  const fault=s.health.indexOf(Math.min(...s.health));
  const leak=s.incidents.indexOf('breach');
  const fire=s.incidents.indexOf('fire');
  const warning = bosses.some(e=>e.fire<=1.35) ? (ru?'Уйдите с линии луча · урон ×2':'Dodge the beam · double damage')
    : s.rocks.length ? (ru?'Астероид! Выйдите из круга':'Asteroid! Clear the circle')
    : s.wire ? (ru?'Замыкание · отсек ':'Rewire room ')+(s.wire.room+1)
    : s.boarder!=null ? (ru?'Захватчик в отсеке ':'Intruder in room ')+(s.boarder+1)
    : s.mishap ? mishaps[s.mishap.kind][ru?0:1]
    : s.jammed ? (ru?'Радар заглушён':'Radar jammed')
    : s.port ? (ru?'Стоп в кольце · стыковка':'Stop in the ring to dock')
    : leak>=0 ? (ru?'Пробоина в отсеке ':'Breach in room ')+(leak+1)
    : fire>=0 ? (ru?'Пожар в отсеке ':'Fire in room ')+(fire+1)
    : s.health[fault]===0 ? (ru?'Система отключена · отсек ':'System offline · room ')+(fault+1)
    : s.hot ? (ru?'Перегрев · охладите реактор':'Overheat · cool the reactor')
    : s.pods.length ? (ru?'T / LB · притянуть капсулу за топливо':'T / LB · tow pod using fuel') : '';
  if (warning) {
    const width=Math.min(480,warning.length*11+48);
    const y=p.y>530 ? 82 : 593;
    box(c,456-width/2,y-19,width,38,'#081124e6',9);
    label(c,warning,456,y,18,gold,'center',800);
  }
  bosses.forEach((boss,i)=>{
    c.save();
    if(bosses.length===3) { c.translate(i*300-177,0);c.scale(.73,.85); }
    else c.translate(bosses.length===1?0:i===0?-200:200,0);
    const title=boss.kind==='ai'?(ru?'Искра':'Spark'):boss.kind==='warden'?(ru?'Страж':'Warden'):(ru?'Кракен':'Kraken');
    box(c,264,10,384,43,'#091229e8',9);
    label(c,title,279,31,18,gold);
    meter(c,371,26,214,10,boss.hp/boss.maxHp,coral);
    label(c,boss.hp,631,31,18,white,'right');
    c.restore();
  });
  if (!bosses.length && s.time%40<2.3 && !warning) {
    const message=s.mode==='expedition'?sectors[s.sector][ru?0:1]:s.mode==='endless'?modeNames.endless[ru?0:1]:(ru?'Волна ':'Wave ')+wave(s)+' / 3';
    box(c,302,36,308,52,'#0e1939df',12);
    label(c,message,456,62,26,gold,'center');
  }
  c.restore();
  box(c,0,0,912,88,'#0e1832');
  for (const [i,name,n,max,color] of [[0,ru?'Корпус':'Hull',s.hull,100,coral],[1,ru?'Щит':'Shield',s.shield,60,cyan]]) {
    const x=28+205*i;
    label(c,name,x,30,20);
    label(c,Math.ceil(n),x+176,30,22,color,'right');
    meter(c,x,53,176,10,n/max,color);
  }
  const stage=s.mode==='expedition'?(ru?'Сектор ':'Sector ')+(s.sector+1)+'/5':
    s.mode==='endless'?(ru?'Волна ':'Wave ')+(1+Math.floor(t/40)):(ru?'Волна ':'Wave ')+wave(s)+'/3';
  label(c,stage,449,29,18,muted);
  label(c,(ru?'Боссы ':'Bosses ')+s.bosses+'/'+s.schedule.length,449,57,18,s.bosses===s.schedule.length?green:white);
  label(c,clock(s.mode==='endless'?Math.floor(t):Math.ceil(DURATION-s.time)),656,43,36,gold,'center',900);
  label(c,String(s.score).padStart(5,'0'),874,35,28,white,'right',850);
  if(s.chain>1) label(c,(ru?'Серия ×':'Combo ×')+s.chain,874,64,16,gold,'right');
  else if(s.mode==='rotation')label(c,t<60?(ru?'Смена через ':'Swap in ')+Math.ceil(60-t):(ru?'Роли сменились':'Swapped'),874,64,15,gold,'right');
}

export function createRenderer(canvas, ru, world) {
  let space3d=null;
  if(world) {
    try { space3d=createSpace(world); }
    catch(error) { console.warn('WebGL unavailable',error); }
  }
  const c=canvas.getContext('2d');
  c.scale(canvas.width/1280,canvas.height/720);
  const cover=makeSky(true), space=makeSky(false);
  const image=new Image();
  image.src=new URL('./ship.svg',import.meta.url).href;
  function render(mode,s,t,pads,effects,settings={bots:[false,false,false],paint:0}) {
    const menu=mode==='menu';
    const three=space3d?.draw(s,t,menu,effects,settings.paint);
    c.clearRect(0,0,1280,720);
    if(!three)c.drawImage(menu?cover:space,0,0);
    if(world)world.dataset.renderer=three?'three':'canvas';
    if (menu) {
      briefing(c,ru,image,t,three);

    }
    else {
      field(c,s,ru,t,effects,three);
      deck(c,s,ru,t);
      if (mode!=='paused'&&!s.result || mode==='upgrade') return;
      box(c,0,0,1280,720,'#070c22e8');
      const heading={
        paused:ru?'Пауза':'Paused',
        won:ru?'Прыжок удался!':'Jump complete!',
        lost:s.mode==='traitor'?(ru?'Предатель победил':'Traitor wins'):s.mode==='endless'?(ru?'Рейс завершён':'Flight ended'):s.blocked?(ru?'Прыжок заблокирован':'Jump blocked'):(ru?'Корабль потерян':'Ship lost')
      }[mode];
      label(c,heading,640,158,76,mode==='lost'?coral:gold,'center',950);
      label(c,[clock(Math.floor(s.time)),s.kills+(ru?' сбито':' down'),s.score+(ru?' очк.':' pts')].join('     /     '),640,256,30,white,'center');
      const stats = ru ? ['Уклонения','Боссы','Ремонт'] : ['Dodges','Bosses','Repairs'];
      const values=[s.dodges,s.bosses+'/'+s.schedule.length,s.repairs];
      label(c,s.blocked?(ru?'Уничтожьте всех боссов до конца отсчёта':'Defeat all bosses before time runs out'):
        stats.map((name,i)=>name+'  '+values[i]).join('     /     '),640,305,22,muted,'center');
    }
    if(menu||mode==='paused')roles(c,ru,pads,settings,menu,s);
  }
  render.dispose=()=>space3d?.dispose();
  return render;
}
