import { MODES, modeNames, objectives, sectors, upgrades, medals, rolesAt } from './voyage.js';

export function createPanel(root,ru,settings,actions) {
  const l=ru?0:1;
  const text=(a,b)=>ru?a:b;
  const ui=document.createElement('div');
  ui.className='crew-panel';
  root.append(ui);
  const names=ru?['Пилот','Стрелок','Инженер']:['Pilot','Gunner','Engineer'];
  const awards=ru?{jump:'Первый прыжок',fix:'Мастер на все руки',combo:'Серия ×8',dock:'Стыковка',expedition:'Дальний рейс',rush:'Охотник'}:
    {jump:'First jump',fix:'Mechanic',combo:'Combo ×8',dock:'Docked',expedition:'Long haul',rush:'Hunter'};
  const outfits=ru?['Коралл','Мята','Аметист']:['Coral','Mint','Amethyst'];
  const btn=(id,label,cls='')=>`<button type="button" class="${cls}" data-do="${id}">${label}</button>`;
  const menu=()=>btn('menu',text('В меню','Menu'),'home');
  const sheet=body=>'<div class="sheet">'+body+'</div>';
  const help=()=>btn('help',text('Управление','Controls'),'help');
  function show(mode,s) {
    const type=settings.mode;
    const humans=settings.bots.filter(v=>!v).length;
    const paint=outfits[settings.paint];
    const head=modeNames[type][l];
    const summary=objectives[type][l];
    let body='';
    if(mode==='menu') {
      body=`
      <div class="top-actions">
      ${btn('paint',paint+' · '+text('корпус','hull'))}
      ${btn('music',settings.music?text('Музыка вкл','Music on'):text('Музыка выкл','Music off'))}
      ${help()}</div>
      <div class="mission">
        ${btn('prev','‹','arrow')}
        ${btn('next',head+'<small>'+(MODES.indexOf(type)+1)+' / 7</small>','mode')}
        ${btn('next','›','arrow')}
      </div>
      <div class="goal">${summary}</div>
      <div class="manifest">${humans} ${text('из 3 за пультами','of 3 human crew')}<br>${type==='traitor'?text('Для тайных ролей нужны трое','Secret roles require three players'):text('Нажми на роль, чтобы включить бота','Click a role to enable its bot')}</div>
      <div class="slots">${settings.bots.map((bot,i)=>btn('bot'+i,'<span>'+(bot?text('Бот','Bot'):'P'+(i+1))+' ⇄</span>',bot?'bot':'')).join('')}</div>`;
    } else if(mode==='help') {
      const progress=Object.entries(awards).map(([k,v])=>'<span class="'+(settings.awards.includes(k)?'earned':'')+'">'+v+'</span>').join('');
      body=sheet(`<h2>${text('Памятка экипажа','Flight manual')}</h2>
        <div class="manual">
        <p><b>${names[0]}</b>${text('Стрелки или левый стик для полёта. Правый стик поворачивает нос. Shift или триггер включает форсаж. T или LB притягивает капсулы за топливо. Для стыковки остановись в зелёном кольце.','Arrows or left stick to fly. Right stick turns the nose. Shift or a trigger boosts. T or LB tows pods using fuel. Stop inside the green ring to dock.')}</p>
        <p><b>${names[1]}</b>${text('Мышь или правый стик. ЛКМ / A стреляет, ПКМ / B запускает ракеты. Удерживай колесо / X для дроби. Зажми и отпусти C / Y при 40 энергии в отсеке 4. Тогда же доступен залп по трём целям.','Mouse or right stick. Left click / A fires, right click / B launches missiles. Hold middle click / X for flak. Hold then release C / Y with 40 power in room 4. This also unlocks triple missile lock.')}</p>
        <p><b>${names[2]}</b>${text('WASD или 1–4 к пульту. Держи E для ремонта, Q перераспределяет энергию. Пробел для аварийной починки. При замыкании введи код клавишами Z X V. G у реактора берёт предохранитель, G у поломки меняет его.','WASD or 1–4 to a console. Hold E for service, Q reroutes power. Space patches the hull. Match wiring with Z X V. G takes a fuse at the reactor or installs it at a broken console.')}</p>
        </div><div class="awards">${progress}</div>
        <p>${text('Победа открывает мятный корпус, экспедиция открывает аметист.','Win for mint paint. Complete an expedition for amethyst.')}</p>
        <p>${text('P · пауза     R · меню     M · музыка     Роли на старте · 1–3','P · pause     R · menu     M · music     Crew in lobby · 1–3')}</p>
        ${btn('back',text('Назад','Back'),'bright')}`);
    } else if(mode==='upgrade') {
      body=sheet(`<h3>${text('Сектор пройден','Sector cleared')} · ${s.sector+1} / 5</h3>
        <h2>${text('Выберите улучшение','Choose an upgrade')}</h2>
        <p>${text('Дальше','Next')} · ${sectors[s.sector+1][l]}</p>
        <div class="upgrades">${s.choices.map((id,i)=>btn('pick'+i,`<small>0${i+1}</small><b>${upgrades[id][l]}</b>${upgrades[id][2+l]}`)).join('')}</div>`);
    } else if(mode==='reveal') {
      const i=settings.card;
      const hidden=!settings.visible;
      const spy=i===s.spy;
      const sabotage=['B','RB','F'][i];
      body=sheet(`<h3>P${i+1} · ${names[i]}</h3>
        <h2>${hidden?text('Остальные отвернитесь','Everyone else look away'):spy?text('Ты предатель','You are the traitor'):text('Ты в команде','You are loyal')}</h2>
        <p>${hidden?text('Открой карту, запомни роль и скрой её.','Reveal, remember your role and hide it.'):spy?
          text('Сорви прыжок. Тайный сбой каждые 22 с · ','Prevent the jump. Sabotage every 22s · ')+sabotage+[' / U',' / I',''][i]:
          text('Уничтожьте обоих боссов и сохраните корабль.','Eliminate both bosses and survive.')}</p>
        ${btn('reveal',hidden?text('Открыть карту','Reveal card'):text('Скрыть карту','Hide card'),'bright')}`);
    } else if(mode==='paused') {
      const lineup=rolesAt(s).map((slot,i)=>names[i]+' · '+(settings.bots[slot]?text('Бот','Bot'):'P'+(slot+1))).join('   /   ');
      body=menu()+help()+'<div class="paused-info">'+lineup+'<br>'+summary+'</div>';
    } else if(mode==='won'||mode==='lost') {
      const result=medals(s).map(k=>awards[k]).join('  ·  ');
      const stats=[
        [text('Мастер манёвра','Ace pilot'),Math.round(s.travel/100)+text(' км',' km'),s.dodges+text(' уклонений',' dodges'),s.pickups+text(' капсул',' pods')+' · '+s.docks+text(' стыковок',' docks')],
        [text('Гроза дронов','Drone hunter'),s.kills+text(' сбито',' down'),Math.round(100*s.hits/Math.max(1,s.fired))+text('% точность','% accuracy'),'×'+s.bestChain+' · '+s.intercepts+text(' перехватов',' intercepts')],
        [text('Мастер изоленты','Tape wizard'),s.repairs+text(' ремонтов',' repairs'),s.seals+text(' аварий устранено',' hazards cleared'),s.loads+text(' ракет загружено',' missiles loaded')]
      ];
      body=menu()+'<div class="ribbons">'+(type==='traitor'?text('Предатель','Traitor')+' · P'+(s.spy+1):result)+'</div>'+
        '<div class="report">'+stats.map(([title,...rows])=>'<div><b>'+title+'</b>'+rows.join('<br>')+'</div>').join('')+'</div>';
    }
    ui.innerHTML=body;
    ui.querySelectorAll('[data-do^=bot]').forEach((b,i)=>{
      b.setAttribute('aria-label',names[i]+' · '+(settings.bots[i]?text('Бот','Bot'):text('Игрок','Player')));
      b.disabled=type==='traitor'||(humans===1&&!settings.bots[i]);
    });
  }
  ui.onclick=e=>{
    const b=e.target.closest('[data-do]');
    if(b) {b.blur();actions(b.dataset.do);}
  };
  return show;
}
