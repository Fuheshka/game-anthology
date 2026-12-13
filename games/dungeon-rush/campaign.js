// Each route is generated up front. Detours never reroll the next junction.
export const guardians = ['queen','golem','king'];
export const stops = ['camp','shop','altar','forge','well','tomb'];
export const specialties = {
  warrior:['quake','bastion'],
  mage:['fork','frost'],
  thief:['execute','venom'],
  engineer:['turret','cluster'],
  healer:['sun','spring']
};
const common = ['drain','comet','fury','blink','rebirth','nova','mirror','storm'];
export const eventCosts = {shop:[10,15], forge:[8,12], tomb:[0,6]};

export function plan(g,roll) {
  const pick = pool => pool.splice(Math.floor(roll()*pool.length),1)[0];
  const events = [...stops];
  g.map=[];
  for (const guardian of guardians) {
    const safe=['pack','marksmen','hive'];
    const danger=['elite','swarm','eruption'];
    const battle=()=>[pick(safe),pick(danger)];
    g.map.push(battle(),battle(),[pick(events),pick(events)],battle(),[guardian]);
  }
  for (const h of g.heroes) {
    const pool=[...common];
    h.choices=[specialties[h.role],[pick(pool),pick(pool)],[pick(pool),pick(pool)]];
    h.talents=[];
    if (g.keepsake===1) {
      h.max-=15;
      h.hp=h.max;
      h.cooldown*=.75;
    }
    if (g.keepsake===2) {
      h.speed*=.85;
      h.armor=5;
    }
    h.hits=0;
  }
  if (g.keepsake===3) {
    g.coins+=12;
    g.haunted=true;
  }
  g.path=[];
  g.act=0;
  g.phase='map';
  g.zones=[];
}

export function train(g,choices) {
  if (g.phase!=='train' || !g.heroes.every(h=>h.choices[h.talents.length]?.[choices[h.id]])) return;
  for (const h of g.heroes) {
    const talent=h.choices[h.talents.length][choices[h.id]];
    h.talents.push(talent);
    if (talent==='blink') h.speed*=1.25;
    if (talent==='bastion') { h.max+=45; if(h.hp) h.hp+=45; }
    if (talent==='spring') h.cooldown*=.72;
    if (talent==='rebirth') h.life=true;
  }
  g.phase='map';
}

export function visit(g,index) {
  if (g.phase!=='event' || ![0,1,2].includes(index)) return;
  const price=eventCosts[g.node]?.[index] ?? 0;
  if (g.coins<price) return;
  g.coins-=price;
  const first=index===0;
  if (index!==2) {
    if (g.node==='tomb' && first) { g.coins+=18; g.haunted=true; }
    if (g.node==='well' && !first) g.coins+=10;
    for(const h of g.heroes) {
      switch(g.node) {
        case 'camp':
          if(first) h.hp=Math.min(h.max,h.hp+Math.ceil(h.max*.65));
          else h.cooldown*=.83;
          break;
        case 'shop':
          if(first) h.damage*=1.22;
          else {h.max+=40; h.hp=h.max;}
          break;
        case 'altar':
          if(first) { h.hp=Math.ceil(h.hp*.6); h.damage*=1.32; }
          else { h.max+=30; if(h.hp) h.hp+=30; h.speed*=.88; }
          break;
        case 'forge':
          if(first) h.delay*=.82;
          else h.armor=(h.armor||0)+4;
          break;
        case 'well':
          if(first) { h.speed*=1.18; if(h.hp) h.hp=h.max; }
          break;
        case 'tomb':
          if(!first) h.life=true;
          break;
      }
    }
  }
  g.phase='map';
}

export function populate(g,roll) {
  const act=g.act;
  const guardian=guardians.includes(g.node);
  const extra=g.haunted ? 4 : 0;
  g.haunted=false;
  const base=guardian ? 2+act : g.node==='swarm' ? 14+act*3 : 7+act*2;
  g.zones=[];
  g.hazard=1.5;
  g.shrine={x:g.seed%2?102:378,y:116+g.seed%61};
  g.chest={x:240,y:132};
  const traps=g.node==='eruption'?6:2+act;
  g.traps=Array.from({length:traps},(_,i)=>({
    x:72+i*65,y:80+Math.floor(roll()*9)*16,cycle:roll()*3
  }));
  const kinds=['slime','bat','skull','brute','wisp','brood'];
  const list=[];
  for(let i=0;i<base+extra;i++) {
    const angle=(i+roll()*.32)*Math.PI/(base+extra);
    let kind=kinds[Math.floor(roll()*(4+act))];
    if (g.node==='swarm') kind=i%3?'bat':'slime';
    if (g.node==='marksmen') kind=i%2?'skull':'wisp';
    if (g.node==='hive') kind=i%3?'slime':'brood';
    if (i>=base) kind='wisp';
    const elite=g.node==='elite' && i<2;
    list.push({kind,elite,x:240+164*Math.cos(angle),y:150-76*Math.sin(angle),
      scale:(1+act*.48+g.room*.038)*(elite?3.2:g.node==='swarm'?.94:g.node==='eruption'?1.35:1)});
  }
  if (guardian) list.unshift({kind:'boss',x:240,y:96,health:[1250,2350,4400][act]});
  return list;
}

// Mark a ground strike at a fixed position. Moving out before it lands avoids it.
export function zone(g,a,r,delay,damage) {
  g.zones.push({x:a.x,y:a.y,r,time:delay,delay,damage});
}
export function hazards(g,dt,hurt,emit) {
  if (g.node==='eruption') {
    g.hazard-=dt;
    if (g.hazard<=0) {
      g.hazard=2.5;
      for(const h of g.heroes) if(h.hp) zone(g,h,26,1,18);
    }
  }
  for (const z of g.zones) {
    z.time-=dt;
    if (z.time>0) continue;
    emit(g,'slam',z,z.r);
    for (const h of g.heroes) if (Math.hypot(h.x-z.x,h.y-z.y)<z.r) hurt(g,h,z.damage);
  }
  g.zones=g.zones.filter(z=>z.time>0);
}
