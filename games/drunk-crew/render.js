import { FIELD, STATIONS, DURATION, nearby, wave } from './logic.js';
import { cyan, coral, gold, white, muted, ink, box, circle, poly, glow, label, astronaut, ship, enemy, makeSky } from './art.js';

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

function roles(c,ru,pads) {
  const names = ru ? ['Пилот','Стрелок','Инженер'] : ['Pilot','Gunner','Engineer'];
  const lines = ru ? [
    ['Стики · полёт и поворот','Триггеры · ускорение','Или стрелки + Shift'],
    ['Правый стик · прицел','A / B · огонь / ракета','Или мышь + ЛКМ / ПКМ'],
    ['WASD · ходьба    1–4 · к станции','E · чинить и заряжать','Пробел · аварийный ремонт']
  ] : [
    ['Sticks · move and turn','Triggers · boost','Or arrows + Shift'],
    ['Right stick · aim','A / B · fire / missile','Or mouse + left / right click'],
    ['WASD · walk    1–4 · go to station','E · repair and recharge','Space · emergency repair']
  ];
  for (let i=0;i<3;i++) {
    const x=40+i*407, color=[cyan,coral,gold][i];
    box(c,x,486,386,207,'#0f1934f7',16);
    box(c,x+26,486,76,4,color);
    circle(c,x+51,535,32,'#263452');
    astronaut(c,x+51,535,color,.88);
    label(c,names[i],x+97,534,28,white,'left',850);
    label(c,'P'+(i+1),x+358,535,22,color,'right',900);
    for (let n=0;n<3;n++) {
      const pad = i<2 && pads[i]!=null && n===2;
      const connected = ru ? 'Геймпад подключён' : 'Controller connected';
      label(c,pad?'●  '+connected:lines[i][n],x+26,591+34*n,20,pad?green:n===2?muted:white,'left',550);
    }
  }
}

function briefing(c,ru,image,t) {
  if (image.naturalWidth) c.drawImage(image,557,44+Math.sin(t*1.8)*6,707,424);
  for (let i=0;i<3;i++) {
    const x=74+i*15;
    poly(c,cyan,x,53,x+10,53,x+3,69,x-7,69);
  }
  label(c,ru?'КООПЕРАТИВ НА ТРОИХ':'3 PLAYER CO-OP',136,62,20,cyan,'left',850);
  title(c,ru?'ПЬЯНЫЙ':'DRUNK',65,199,523,white,'#819aca');
  title(c,ru?'ЭКИПАЖ':'CREW',49,305,535,gold,'#df6539');
  label(c,ru?'Выживите две минуты до гиперпрыжка.':'Survive two minutes until the jump.',63,351,24,white,'left',600);
}

function deck(c,s,ru,t) {
  const x=FIELD.w;
  box(c,x,0,368,720,'#0c152c');
  box(c,x,0,2,720,'#34436a');
  astronaut(c,956,44,gold,.74);
  label(c,ru?'Инженер':'Engineer',994,44,25,white,'left',850);
  box(c,936,87,320,238,'#273859',20);
  box(c,939,90,314,232,'#182641',18);
  for(let y=108;y<321;y+=24) box(c,944,y,304,1,'#253451');
  for(let a=952;a<1253;a+=24) box(c,a,96,1,216,'#253451');
  const px=1096, py=206, close=nearby(s);
  const names = ru ? ['Реактор','Щиты','Двигатели','Ракеты'] : ['Reactor','Shields','Engines','Missiles'];
  const actions = ru ? ['Охлаждать','Заряжать щиты','Заправлять','Грузить ракеты'] : ['Cool cannon','Charge shields','Refuel','Load missiles'];
  for (let i=0;i<4;i++) {
    const a=px+STATIONS[i].x, b=py+Math.sign(STATIONS[i].y)*78;
    const hp=s.health[i], active=close===i || s.destination===i;
    const color=hp===100?green:hp===0?coral:gold;
    box(c,a-63,b-32,126,64,active?gold:hp===100?'#41547a':coral,10);
    box(c,a-60,b-29,120,58,hp===100?'#101d34':'#381f38',8);
    label(c,(i+1)+' '+names[i],a,b-13,17,white,'center');
    meter(c,a-48,b-1,96,5,hp/100,color);
    label(c,hp===0?(ru?'СБОЙ':'OFFLINE'):Math.floor(hp)+'%',a,b+17,14,color,'center',850);
    if (hp < 100) glow(c,a+52,b-27,18+5*Math.sin(t*7),'#ff5447cf');
  }
  const e=s.engineer;
  astronaut(c,px+e.x,py+e.y,gold,.59);
  if (s.servicing) {
    for(let n=0;n<4;n++) {
      const a=n*1.57+t*6;
      circle(c,px+e.x+Math.cos(a)*21,py+e.y+Math.sin(a)*21,2.5,white);
    }
  }
  const action=close < 0 ? (ru?'WASD · ходьба    1–4 · к станции':'WASD · walk    1–4 · station')
    : 'E  ·  '+(s.health[close]<100?(ru?'Чинить':'Repair'):actions[close]);
  label(c,action,1096,354,19,close<0?muted:gold,'center');
  box(c,936,383,320,57,'#233252',10);
  label(c,ru?'Пробел · ремонт':'Space · patch',951,411,19,white);
  label(c,s.cooldown?Math.ceil(s.cooldown)+(ru?' с':'s'):(ru?'Готов':'Ready'),1239,411,18,s.cooldown?muted:green,'right');
  const rows = [
    [ru?'Форсаж':'Boost',s.fuel,cyan],
    [s.hot?(ru?'Перегрев':'Overheat'):(ru?'Нагрев':'Heat'),s.heat,s.hot?coral:gold],
    [ru?'Ракеты':'Missiles',s.missiles,coral]
  ];
  rows.forEach(([name,value,color],i)=>{
    const y=480+i*73;
    label(c,name,939,y,20);
    label(c,i===2?value+' / 3':Math.floor(value)+'%',1253,y,20,color,'right');
    meter(c,939,y+20,314,10,i===2?(value+s.reload)/3:value/100,color);
    if (i===2) for (const x of [1043,1148]) box(c,x,y+20,3,10,ink);
  });
  label(c,ru?'Держите E у станции':'Hold E at a station',1096,685,18,muted,'center');
}

function field(c,s,ru,t,effects) {
  c.save();
  c.translate(0,88);
  c.beginPath();
  c.rect(0,0,FIELD.w,FIELD.h);
  c.clip();
  const p=s.ship;
  if (s.shield>0) {
    circle(c,p.x,p.y,39,'#69dfff12');
    c.strokeStyle=s.hitDelay>.3?white:'#65dbff80';
    c.lineWidth=2;
    c.stroke();
  }
  ship(c,p,t,s.boosting);
  c.save();
  c.translate(p.x,p.y);
  c.rotate(p.aim);
  for(let i=0;i<4;i++) box(c,46+i*13,-1,6,2,gold);
  c.strokeStyle=gold;
  c.lineWidth=2;
  c.beginPath();
  c.arc(108,0,10,0,2*Math.PI);
  c.stroke();
  circle(c,108,0,2,gold);
  c.restore();
  for (const e of s.enemies) enemy(c,e,p,t);
  for (const b of s.shots) {
    c.save();
    c.translate(b.x,b.y);
    c.rotate(b.angle);
    const color=b.kind==='enemy'?coral:b.kind==='missile'?gold:cyan;
    glow(c,0,0,18,color+'a0');
    if (b.kind==='enemy') circle(c,0,0,7,coral);
    else box(c,-17,-3,20,6,color,3);
    circle(c,0,0,b.kind==='missile'?6:3,white);
    c.restore();
  }
  for (const fx of effects) {
    const r=fx.type==='blast'?110:fx.type==='spark'?18:46;
    c.globalAlpha=1-fx.age;
    for(let i=0;i<13;i++) {
      const d=r*fx.age*(.6+(i%3)*.2);
      circle(c,fx.x+d*Math.cos(i*2.4),fx.y+d*Math.sin(i*2.4),5-4*fx.age,i%2?gold:coral);
    }
    c.globalAlpha=1;
  }
  if (s.hitDelay>.28) {
    c.strokeStyle='#ff7365aa';
    c.lineWidth=16;
    c.strokeRect(0,0,FIELD.w,FIELD.h);
  }
  if (s.time%40<2.3) {
    const message=(ru?'Волна ':'Wave ')+wave(s)+' / 3';
    box(c,342,36,228,52,'#0e1939df',12);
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
  label(c,(ru?'Волна ':'Wave ')+wave(s)+'/3',470,44,20,muted);
  label(c,clock(Math.ceil(DURATION-s.time)),656,43,36,gold,'center',900);
  label(c,String(s.score).padStart(5,'0'),874,44,28,white,'right',850);
}

export function createRenderer(canvas, ru) {
  const c=canvas.getContext('2d');
  c.scale(canvas.width/1280,canvas.height/720);
  const cover=makeSky(true), space=makeSky(false);
  const image=new Image();
  image.src=new URL('./ship.svg',import.meta.url).href;
  return (mode,s,t,pads,effects) => {
    const menu=mode==='menu';
    c.drawImage(menu?cover:space,0,0);
    if (menu) {
      briefing(c,ru,image,t);
      if (pads.some(id=>id!=null)) label(c,ru?'или Start':'or Start',386,427,21,muted);
    }
    else {
      field(c,s,ru,t,effects);
      deck(c,s,ru,t);
      if (mode==='running') return;
      box(c,0,0,1280,720,'#070c22e8');
      const heading={
        paused:ru?'Пауза':'Paused',
        won:ru?'Прыжок удался!':'Jump complete!',
        lost:ru?'Корабль потерян':'Ship lost'
      }[mode];
      label(c,heading,640,158,76,mode==='lost'?coral:gold,'center',950);
      label(c,[clock(Math.floor(s.time)),s.kills+(ru?' сбито':' down'),s.score+(ru?' очк.':' pts')].join('     /     '),640,256,30,white,'center');
    }
    roles(c,ru,pads);
  };
}
