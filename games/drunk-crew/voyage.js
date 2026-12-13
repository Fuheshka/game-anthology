import { distance, toward, clamp } from './encounter.js';

export const MODES=['quick','expedition','endless','rush','chaos','traitor','rotation'];
export const modeNames={
  quick:['Быстрый рейс','Quick flight'], expedition:['Экспедиция','Expedition'],
  endless:['Бесконечность','Endless'], rush:['Босс-раш','Boss rush'],
  chaos:['Полный хаос','Chaos'], traitor:['Предатель','Traitor'], rotation:['Смена ролей','Rotation']
};
export const objectives={
  quick:['Сбейте двух боссов и продержитесь 2 минуты.','Survive two minutes and defeat both bosses.'],
  expedition:['5 секторов по 2 минуты. Улучшайте корабль.','Five 2-minute sectors. Upgrade between jumps.'],
  endless:['Отбивайте волны, пока цел корпус.','Survive escalating waves as long as you can.'],
  rush:['Победите трёх боссов за 2 минуты.','Defeat three bosses in two minutes.'],
  chaos:['Новая неприятность каждые 10 секунд.','A fresh mishap every ten seconds.'],
  traitor:['3 человека. Один тайно мешает прыжку.','3 humans. One secretly sabotages the jump.'],
  rotation:['Через минуту все меняются местами.','All three players swap roles after one minute.']
};
export const sectors=[
  ['Пояс обломков','Debris belt'],['Брошенный порт','Abandoned port'],
  ['Пиратский кордон','Pirate blockade'],['Разлом','The rift'],['Ядро ИИ','AI core']
];
export const upgrades={
  boost:['Турбина','Turbine','Форсаж тратит вдвое меньше топлива','Half boost fuel cost'],
  drone:['Ремонтный дрон','Repair drone','Автопочинка систем','Passively repair damaged systems'],
  shield:['Конденсатор','Capacitor','Вдвое быстрее заряд щита','Double shield regeneration'],
  magnet:['Магнит','Magnet','Сбор капсул с расстояния 180','Collect pods within 180 units'],
  ice:['Радиатор','Radiator','Нагрев пушки снижен на 40%','40% less cannon heat'],
  extra:['Спасательная капсула','Escape pod','Один раз вернёт 50 корпуса','Revive once with 50 hull'],
  reflect:['Зеркало','Mirror','Щит отражает вражеские снаряды','Shield reflects hostile projectiles'],
  warp:['Скачок','Blink','Пробел уводит в безопасную точку','Space also jumps away from danger'],
  twin:['Спаренная пушка','Twin cannon','Два импульса за выстрел','Fire a pair of bolts'],
  reserve:['Дублёр','Backup','Минимум 50% мощности реактора','At least 50% reactor output']
};
export const mishaps={
  coffee:['Кофе в щитке! Замыкание','Coffee spill! Short circuit'],
  hiccup:['Икота! Корабль дёргается','Hiccups! Brace for turbulence'],
  lights:['Темно! Ищите пульты с фонарём','Blackout! Follow the flashlight'],
  cargo:['Ящик срывается с креплений','Loose cargo on deck'],
  cat:['Кот переключил питание','Cat on the power console'],
  float:['Невесомость на палубе','Zero gravity on deck'],
  bug:['Таракан грызёт провода','Roach chewing on wiring'],
  auto:['Автопилот тянет влево','Autopilot pulling left'],
  button:['Красная кнопка · F на свой риск','Red button · try F at your own risk']
};

export function mission(seed,mode,sector) {
  const lineup=mode==='rush'?[[3,'warden'],[40,'kraken'],[79,'ai']]:
    mode==='expedition'?[
      [[68,'warden']],[[75,'kraken']],[[28,'warden'],[85,'warden']],
      [[39,'kraken'],[90,'ai']],[[12,'warden'],[47,'kraken'],[86,'ai']]
    ][sector]:[[30,'warden'],[84,'kraken']];
  return {
    mode,sector,mods:[],choices:[],schedule:lineup.map(([time,kind])=>({time,kind})),
    spy:seed%3,sabotageDelay:0,mishap:null,nextMishap:mode==='chaos'?10:mode==='expedition'?24:Infinity,
    port:null,dock:0,docks:0,visited:false,oxygen:100,boarder:null,wire:null,
    travel:0,fired:0,hits:0,chain:0,bestChain:0,chainTime:0,intercepts:0,pickups:0,
    charge:0,extraUsed:false,drift:0,ankle:0,jammed:0
  };
}

export function choicesFor(s) {
  const pool=Object.keys(upgrades).filter(id=>!s.mods.includes(id));
  let seed=s.seed;
  return Array.from({length:3},()=>{
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    return pool.splice(seed%pool.length,1)[0];
  });
}

export function rolesAt(s) {
  return s.mode==='rotation' && s.time>=60 ? [2,0,1] : [0,1,2];
}

export function medals(s) {
  const list=[];
  if (s.result==='won') list.push('jump');
  if (s.bestChain>=8) list.push('combo');
  if (s.docks>0) list.push('dock');
  if (s.repairs>=10) list.push('fix');
  if (s.result==='won' && s.mode==='expedition') list.push('expedition');
  if (s.result==='won' && s.mode==='rush') list.push('rush');
  return list;
}

function incident(s) {
  const keys=Object.keys(mishaps);
  const kind=keys[(s.seed+Math.floor(s.time))%keys.length];
  const room=s.seed%4;
  s.mishap={kind,room,life:7};
  if (kind==='coffee') s.health[room]=0;
  if (kind==='cat') s.power=s.power.map((_,j)=>j===room?40:20);
  s.events.push({type:'fault'});
}

export function updateMission(s,input,dt) {
  const p=s.ship;
  s.sabotageDelay=Math.max(0,s.sabotageDelay-dt);
  if (s.mode==='traitor' && input.sabotage===s.spy && !s.sabotageDelay) {
    s.health[s.seed%4]=0;
    s.shield=Math.max(0,s.shield-25);
    s.sabotageDelay=22;
    s.events.push({type:'fault'});
  }
  if (s.time>=s.nextMishap) {
    incident(s);
    s.nextMishap+=s.mode==='chaos'?10:25;
  }
  if (s.mishap) {
    const m=s.mishap;
    if(m.kind==='hiccup') p.vy+=Math.sin(m.life*7)*1450*dt;
    if(m.kind==='auto') p.vx-=860*dt;
    if(m.kind==='bug') s.health[m.room]=Math.max(0,s.health[m.room]-12*dt);
    if(m.kind==='cargo' && Math.abs(s.engineer.y)<10 && Math.abs(s.engineer.x-116*Math.sin(m.life*3))<15) {
      s.engineer.x=clamp(s.engineer.x-180*dt,-125,125);
    }
    if(m.kind==='button' && input.risk) {
      if(s.seed%2) { s.hull=Math.min(100,s.hull+30); s.missiles=3; }
      else s.health[m.room]=0;
      m.life=0;
    }
    if((m.life-=dt)<=0) s.mishap=null;
  }
  if (s.mode==='expedition' && !s.visited && s.time>=42) {
    s.visited=true;
    s.port={x:s.sector%2?220:690,y:320,life:23};
  }
  if (s.port) {
    const settled=distance(p,s.port)<65 && Math.hypot(p.vx,p.vy)<70;
    s.dock=settled?s.dock+dt:0;
    if(s.dock>=1.4) {
      s.docks++;
      s.hull=Math.min(100,s.hull+35);
      s.missiles=3;
      s.reload=0;
      s.score+=350;
      s.events.push({type:'supply',x:p.x,y:p.y});
      s.port=null;
    } else if ((s.port.life-=dt)<=0) s.port=null;
  }
  if(s.mods.includes('drone')) {
    const i=s.health.indexOf(Math.min(...s.health));
    if(!s.incidents[i]) s.health[i]=Math.min(100,s.health[i]+7*dt);
  }
  if(s.mode==='expedition'||s.mode==='chaos') {
    const leaks=s.incidents.filter(v=>v==='breach').length;
    s.oxygen=clamp(s.oxygen+dt*(leaks?-6*leaks:3),0,100);
    if(!s.oxygen) s.hull=Math.max(0,s.hull-4*dt);
  }
  if(s.boarder!=null) s.health[s.boarder]=Math.max(0,s.health[s.boarder]-dt*14);
  s.jammed=Math.max(0,s.jammed-dt);
  s.chainTime=Math.max(0,s.chainTime-dt);
  if(!s.chainTime) s.chain=0;
}

// Bots supply the same commands as humans. They cannot change simulation state.
export function pilotInput(s) {
  const p=s.ship, t=s.time;
  let target=s.port || s.pods.find(item=>distance(item,p)<290);
  if(!target) target={x:456+295*Math.cos(t*.84),y:316+215*Math.sin(t*1.27)};
  let x=(target.x-p.x)/103, y=(target.y-p.y)/103;
  for(const a of [...s.enemies,...s.rocks,...s.shots.filter(b=>b.kind==='enemy')]) {
    const d=distance(a,p);
    const r=a.boss?155:a.delay?140:95;
    if(d<r) {
      x+=(p.x-a.x)/Math.max(d,1)*2;
      y+=(p.y-a.y)/Math.max(d,1)*2;
    }
  }
  const len=Math.max(1,Math.hypot(x,y));
  return {x:x/len,y:y/len,heading:Math.atan2(y,x),boost:s.rocks.some(r=>r.delay<.7 && distance(r,p)<110)};
}

export function gunnerInput(s) {
  const p=s.ship;
  let best=Infinity, target;
  for(const e of s.enemies) {
    const cost=distance(p,e)*(e.boss?.48:1);
    if(cost<best) { best=cost;target=e; }
  }
  if(!target) return {fire:false,missile:false,charge:false,flak:false,aim:undefined};
  return {aim:toward(p,target),fire:true,missile:target.boss||s.enemies.length>5,charge:false,flak:false};
}

export function engineerInput(s) {
  const lowest=Math.min(...s.health);
  let select=s.incidents.findIndex(Boolean);
  if(s.boarder!=null) select=s.boarder;
  if(select<0) select=lowest<100?s.health.indexOf(lowest):s.shield<51?1:s.missiles<2?3:s.heat>60?0:1;
  return {walkX:0,walkY:0,select,repair:true,route:false,risk:false,
    wireKey:s.wire?.code[s.wire.index],emergency:s.hull<66||s.health.filter(h=>h<40).length>=2};
}
