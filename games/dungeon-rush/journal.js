import { guardians, eventCosts } from './campaign.js';
import { colors } from './sprites.js';

const glyphs = {
  pack:'M2 7L7 9L12 4L17 9L22 7L20 15L15 20H9L4 15Z M6 12L9 14M18 12L15 14',
  marksmen:'M4 3Q25 4 21 20L4 3M4 20L19 5M4 15V20H9',
  hive:'M12 2L21 7V17L12 22L3 17V7Z M12 7L16 10V14L12 17L8 14V10Z',
  elite:'M4 3L20 19M20 3L4 19M3 15L9 21M15 21L21 15M4 8V3H9M15 3H20V8',
  swarm:'M2 6L9 11L12 7L15 11L22 6L20 17L16 15L12 20L8 15L4 17Z',
  eruption:'M13 2Q19 8 15 12L20 8Q25 19 12 22Q0 21 4 10L8 13Z',
  camp:'M3 21L20 17M21 21L4 17M12 15Q3 14 9 6L11 9L14 2Q22 13 12 15Z',
  forge:'M2 6H22L18 11H14V16L18 20H6L10 16V11H6Z',
  shop:'M4 10V21H20V10M2 10L5 3H19L22 10L17 12L12 10L7 12Z M10 21V15H14V21',
  well:'M2 11Q12 24 22 11H2M12 3V8M5 5L8 8M19 5L16 8M12 18V21M8 21H16',
  tomb:'M6 21V9C6 1 18 1 18 9V21M3 21H21M12 8V16M9 11H15',
  altar:'M12 2L18 10L12 17L6 10Z M3 15L6 21H18L21 15',
  boss:'M3 6L8 11L12 3L16 11L21 6L19 18H5Z M6 21H18',
  done:'M3 12L9 18L21 5'
};
function glyph(kind) {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${glyphs[kind]||glyphs.boss}"/></svg>`;
}

export function journal(tr,names) {
  const titles=[tr('Корни бездны','Roots of the Abyss'),tr('Пепельные кузни','Ashen Forges'),tr('Склеп короля','Royal Crypt')];
  const nodes={
    pack:[tr('Логово','Den'),tr('Смешанный отряд. Уклоняйтесь от громил.','A mixed pack. Dodge the brutes.')],
    marksmen:[tr('Засада','Ambush'),tr('Огонь со всех сторон. Сократите дистанцию.','Ranged enemies. Close the gap.')],
    hive:[tr('Гнездо','Nest'),tr('Из коконов вылетают мыши.','Fallen cocoons release bats.')],
    elite:[tr('Чемпионы','Champions'),tr('Две усиленные цели · +5 монет','Two elite targets · +5 coins')],
    swarm:[tr('Стая','Swarm'),tr('Орда быстрых врагов · +5 монет','A fast horde · +5 coins')],
    eruption:[tr('Разлом','Rift'),tr('Земля горит под ногами · +5 монет','Fire follows you · +5 coins')],
    queen:[tr('Матка роя','Brood Queen'),tr('Уходите от меток и разбивайте коконы.','Dodge the marks and destroy the brood.')],
    golem:[tr('Литейщик','Iron Giant'),tr('Уйдите с линии удара и отступите от босса.','Dodge the fault lines and back away.')],
    king:[tr('Король склепа','Crypt King'),tr('Проскочите сквозь кольцо огня рывком.','Dash through the ring of fire.')],
    camp:[tr('Привал','Camp'),tr('Поднять павших или ускорить навыки','Recover allies or recharge skills faster'),
      tr('Вернуть всем 65% здоровья, включая павших','Heal everyone by 65%, including fallen heroes'),tr('Навыки восстанавливаются на 17% быстрее','Reduce skill cooldowns by 17%')],
    shop:[tr('Караван','Caravan'),tr('Купить снаряжение за монеты','Spend coins on equipment'),
      tr('Купить клинки · +22% урона','Buy blades · +22% damage'),tr('Доспехи · +40 здоровья и полное лечение всех','Armor · +40 health and full party revival')],
    altar:[tr('Алтарь крови','Blood altar'),tr('Сила в обмен на жертву','Trade a sacrifice for power'),
      tr('+32% урона за 40% текущего здоровья','+32% damage for 40% of current HP'),tr('+30 здоровья, −12% скорости','+30 health, −12% speed')],
    forge:[tr('Кузница','Smithy'),tr('Усилить оружие или броню','Improve weapons or armor'),
      tr('Пауза между атаками короче на 18%','18% shorter attack delay'),tr('Снизить входящий урон на 4','Reduce incoming damage by 4')],
    well:[tr('Источник','Spring'),tr('Выбрать воду или золото','Choose water or gold'),
      tr('Вылечить живых и ускорить их на 18%','Heal living allies and gain 18% speed'),tr('Достать 10 монет со дна','Collect 10 coins')],
    tomb:[tr('Могильник','Burial ground'),tr('Потревожить духов или получить защиту','Disturb the dead or seek protection'),
      tr('+18 монет, в следующем бою 4 лишних духа','+18 coins, four extra wisps next fight'),tr('Дать каждому одно самовоскрешение','Give each hero one self-revive')]
  };
  const talents={
    quake:tr('Разлом · щит бьёт по широкой области','Quake · shield deals area damage'),
    bastion:tr('Бастион · +45 здоровья, щит защищает всех','Bastion · +45 HP, guard allies'),
    fork:tr('Трезубец · два добавочных снаряда по соседним целям','Trident · fire at two extra targets'),
    frost:tr('Иней · попадания замедляют врагов на 55%','Frost · hits slow targets by 55%'),
    execute:tr('Казнь · +80% урона по раненым ниже 35%','Execute · +80% damage below 35% HP'),
    venom:tr('Яд · каждый удар отравляет цель на 2 с','Venom · hits poison for 2 s'),
    turret:tr('Турель · вместо мины ставит пушку на 5 с','Turret · replace mine with a 5 s turret'),
    cluster:tr('Кассета · две дополнительные мины у цели','Cluster · two extra mines by target'),
    sun:tr('Солнце · лечение обжигает врагов рядом с союзниками','Sun · healing burns nearby foes'),
    spring:tr('Родник · откат лечения короче на 28%','Spring · 28% shorter heal cooldown'),
    drain:tr('Вампир · +2 здоровья за попадание','Vampire · +2 HP per hit'),
    comet:tr('Комета · рывок наносит 90 урона','Comet · dash deals 90 damage'),
    fury:tr('Ярость · +65% урона ниже половины здоровья','Rage · +65% damage below half health'),
    blink:tr('Ветер · +25% скорости, рывок каждые 0,75 с','Wind · +25% speed, dash every 0.75 s'),
    rebirth:tr('Феникс · один раз восстать после смерти','Phoenix · revive once automatically'),
    nova:tr('Вспышка · навык наносит 55 урона вокруг вас','Nova · skills deal 55 area damage'),
    mirror:tr('Эхо · каждый третий удар повторяется','Echo · every third strike repeats'),
    storm:tr('Гроза · взрыв каждую четвёртую атаку','Storm · burst every fourth attack')
  };
  function header(g,title){
    return `<div class="dr-info"><span>${tr('Поход','Run')} #${g.code} · ${g.path.length}/15</span>
      <b>${g.heroes.map(h=>`<i style="color:${colors[h.id]}">P${h.id+1}  ${h.hp}/${h.max}</i>`).join('')}</b>
      <span>${g.coins} ${tr('монет','coins')}</span></div><h2>${title}</h2>`;
  }
  function chart(g,sel) {
    const n=g.path.length, act=Math.floor(n/5), options=g.map[n];
    let edges='',markers='';
    for(let j=0;j<5;j++){
      const i=act*5+j;
      const y=k=>k===0?24:76;
      g.map[i].forEach((kind,k)=>{
        const x=8+j*21, row=j===4?50:y(k);
        const chosen=i===n && k===sel, passed=g.path[i]===k;
        if(j>0) for(let a=0;a<2;a++){
          const on=g.path[i-1]===a && (passed||chosen);
          edges+=`<line x1="${x-21}%" x2="${x}%" y1="${y(a)}%" y2="${row}%" class="${on?'on':''}"/>`;
        }
        markers+=`<button style="left:${x}%;top:${row}%" class="dr-dot ${chosen?'current':passed?'done':i===n?'available':''}"
          ${i===n?'data-action="proceed" data-slot="'+k+'"':'disabled'} aria-label="${nodes[kind][0]}">
          ${glyph(passed?'done':kind)}<small>${nodes[kind][0]}</small></button>`;
      });
    }
    return header(g,tr('Глава ','Act ')+(act+1)+' · '+titles[act])+
      `<div class="dr-network"><svg width="100%" height="100%">${edges}</svg>${markers}</div>
      <div class="dr-paths">${options.map((kind,k)=>`<button class="${k===sel?'picked':''}" data-action="proceed" data-slot="${k}">
        <b>${k+1} · ${nodes[kind][0]}</b>${nodes[kind][1]}</button>`).join('')}</div>`;
  }
  function screen(g,sel,picks) {
    const act=Math.floor(Math.min(g.path.length,14)/5);
    let body;
    if(g.phase==='map') body=chart(g,sel);
    if(g.phase==='event'){
      const [title,,a,b]=nodes[g.node];
      body=header(g,title)+`<div class="dr-encounter">${glyph(g.node)}<div>${[a,b,tr('Уйти','Leave')].map((option,k)=>{
        const cost=eventCosts[g.node]?.[k];
        return `<button data-action="proceed" data-slot="${k}" class="${k===sel?'picked':''}" ${cost>g.coins?'disabled':''}>
        ${k+1} · ${option} ${cost?' · '+cost+tr(' мон.',' gold'):''}</button>`;
      }).join('')}</div></div>`;
    }
    if(g.phase==='train'){
      body=header(g,tr('Таланты героев','Hero talents'))+`<div class="dr-training">${g.heroes.map(h=>
        `<section style="--tone:${colors[h.id]}"><b>P${h.id+1} · ${names[h.role][0]}</b>
        ${h.choices[h.talents.length].map((t,k)=>`<button class="${picks[h.id]===k?'picked':''}" data-action="pick" data-slot="${h.id}" data-delta="${k}">${talents[t]}</button>`).join('')}</section>`).join('')}</div>
        <button data-action="proceed" class="dr-action">${tr('Изучить','Learn')} <small>Enter / A</small></button>`;
    }
    return `<div class="dr-book act${act}">${body}<div class="dr-instructions">${g.phase==='train'?
      tr('1 / 2 / 3 сменить талант героя · Стик выбирает свой талант','1 / 2 / 3 switch talents · Stick picks your talent'):
      tr('← → выбор · Enter / A подтвердить','← → select · Enter / A confirm')}</div></div>`;
  }
  return {nodes,talents,screen,titles};
}
