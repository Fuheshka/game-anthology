import { ROLES, ROOMS, PRICE, REVIVE, DT, expedition, travel, train, visit, createRun, step, botInput, choose } from './logic.js';
import { journal } from './journal.js';
import { dungeonSound } from './sound.js';
import { colors } from './sprites.js';
import { renderer, clock } from './render.js';

const keyCodes = ['KeyW','KeyA','KeyS','KeyD','KeyJ','KeyK','KeyL','Space','Enter','KeyP','KeyR','KeyQ','KeyT',
  'Escape','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Digit1','Digit2','Digit3'];

export function mount(container, api) {
  const tr = (ru,en) => api.lang === 'en' ? en : ru;
  const sound = dungeonSound(api.audio);
  const roles = ['warrior','mage','healer'];
  const names = {
    warrior: [tr('Воин','Warrior'), tr('Меч и щит','Sword and shield')],
    mage: [tr('Маг','Mage'), tr('Посох и взрыв','Staff and nova')],
    thief: [tr('Вор','Thief'), tr('Кинжалы и ускорение','Daggers and haste')],
    engineer: [tr('Инженер','Engineer'), tr('Арбалет и мины','Crossbow and mines')],
    healer: [tr('Целитель','Healer'), tr('Свет и лечение','Light and healing')]
  };
  const book=journal(tr,names);
  const modes=[tr('Поход','Expedition'),tr('Бездна','Abyss'),tr('Спринт','Sprint')];
  let mode=0, picks=[0,0,0], personalBest=0;
  const keepsakes=[
    tr('Без талисмана','No keepsake'),
    tr('Кокон · откат −25%, здоровье −15','Cocoon · cooldown −25%, HP −15'),
    tr('Латы · броня +5, скорость −15%','Plate · armor +5, speed −15%'),
    tr('Корона · +12 монет и 4 духа в первом бою','Crown · +12 coins and 4 extra wisps')
  ];
  let unlocked=0, keepsake=0, reward='';
  try { unlocked=Math.max(0,Math.min(3,Number(localStorage.getItem('dr:trophies'))|0)); }
  catch { /* Storage is optional. */ }
  function award(){
    if (!game.map || game.trophies<=unlocked) return;
    unlocked=game.trophies;
    reward=tr('Открыто · ','Unlocked · ')+keepsakes[unlocked];
    try {localStorage.setItem('dr:trophies',String(unlocked));}
    catch { /* Keep unlocked items available in memory. */ }
  }
  const inBook=()=>['map','event','train'].includes(game?.phase);
  const recordKey=()=>mode===2?'ga:best:dungeon-rush':'ga:best:dungeon-rush:act:'+mode;
  function saveBest(){
    try {localStorage.setItem(recordKey(),String(personalBest));}
    catch { /* Session-only record when storage is unavailable. */ }
  }
  function loadBest(){
    try {personalBest=Number(localStorage.getItem(recordKey()))||0;}
    catch {personalBest=0;}
  }
  loadBest();
  const items = {
    power:[tr('Клык','Fang'),tr('+25% к урону','+25% damage')],
    quick:[tr('Коготь','Claw'),tr('Атаки на 25% чаще','25% faster attacks')],
    magic:[tr('Руна','Rune'),tr('Откат навыка −30%','Skill cooldown −30%')],
    boots:[tr('Сапоги','Boots'),tr('+20% к скорости','+20% move speed')],
    heart:[tr('Сердце','Heart'),tr('+35 к здоровью','+35 health')]
  };
  const root=document.createElement('div');
  root.className='dr-game';
  root.innerHTML='<canvas width="960" height="540"></canvas><div class="dr-menu"></div>';
  const style=document.createElement('link');
  style.rel='stylesheet';
  style.href=new URL('./style.css',import.meta.url).href;
  container.append(style,root);
  const menu=root.querySelector('.dr-menu');
  const draw=renderer(root.querySelector('canvas'),tr);
  const keys=new Set(), pressed=new Set();
  const pads=[null,null];
  let game=null, paused=false, selection=0, time=0, previous=0, lag=0, frame, hud, record=false;
  let effects=[];
  let buying=false;
  const relics = {
    fountain:[tr('Жатва','Reaping'),tr('Убийство возвращает герою 8 здоровья','Recover 8 HP per kill')],
    embers:[tr('Угли','Embers'),tr('Навык поджигает область у врага на 24 урона','Skills burn nearby foes for 24 damage')],
    pulse: [tr('Импульс','Pulse'),tr('Рывок наносит 40 урона вокруг героя','Dash deals 40 damage around you')],
    ward: [tr('Оберег','Ward'),tr('Любой навык защищает всех на 0,65 с','Skills shield everyone for 0.65 s')],
    resonance: [tr('Резонанс','Resonance'),tr('Ударьте одну цель втроём за 1,5 с для +60 урона','All three hit one target in 1.5 s for +60 damage')],
    thorns: [tr('Шипы','Thorns'),tr('Враг получает 20 урона за удар вблизи','Melee attackers take 20 damage')]
  };
  const roomTime = (time,i) => (time - (game.splits[i-1] || 0)).toFixed(2);

  function updateHud() {
    const phase = paused ? 'paused' : game?.phase || 'menu';
    const scoreValue=clock(game?.time || 0);
    const next=phase+scoreValue+game?.room+mode;
    if (next===hud) return;
    hud=next;
    const statusText={
      menu:tr('Выберите героев','Choose heroes'),
      map:tr('Карта похода','Expedition map'),train:tr('Таланты','Talents'),event:tr('Событие','Event'),
      fight:game?.node ? book.nodes[game.node][0] : tr('Зал ','Hall ')+game?.room+' / '+ROOMS,
      clear:tr('Откройте сундук','Open the chest'),
      loot:tr('Выберите добычу','Pick your loot'),
      paused:tr('Пауза','Paused'), lost:tr('Отряд пал','Party fallen'), won:tr('Победа','Victory')
    }[phase];
    api.setHud({ bestValue:personalBest ? personalBest+tr(' с',' s') : '—',scoreLabel:tr('Время','Time'),scoreValue,statusText });
  }
  function slotMarkup(role,i) {
    const source = i===2 ? tr('Клавиатура','Keyboard') : pads[i] ? tr('Геймпад','Gamepad') : tr('Бот','Bot');
    const arrow = (d,label) => `<button class="dr-arrow" data-action="role" data-slot="${i}"
      data-delta="${d}" aria-label="P${i+1} ${label}">${d<0?'‹':'›'}</button>`;
    return `<div class="dr-slot" style="--left:${(100+i*140)/4.8}%;--tone:${colors[i]}">
      <span class="dr-device">P${i+1} · ${source}</span>
      ${arrow(-1,tr('Предыдущий герой','Previous hero'))}
      ${arrow(1,tr('Следующий герой','Next hero'))}
      <div class="dr-role">${names[role][0]}</div>
      <div class="dr-skill">${names[role][1]}</div>
    </div>`;
  }

  function show() {
    updateHud();
    const back='<button class="dr-return" data-action="back">'+tr('Сменить героев','Change heroes')+'</button>';
    if (!game) {
      menu.innerHTML=`
        <div class="dr-title">${tr('Подземелье на скорость','Dungeon Rush')}</div>
        <div class="dr-sub">${unlocked && mode!==2?
          `<button data-action="keep">R / Y · ${keepsakes[keepsake]} ›</button>`:tr('Выберите героев','Choose your heroes')}</div>
        ${roles.map(slotMarkup).join('')}
        <div class="dr-go">
          <button class="dr-mode" data-action="mode"><b>Q / X · ${modes[mode]} ›</b>
          <small>${[tr('3 главы · 15 остановок','3 acts · 15 stops'),tr('Тяжёлый поход','Hard expedition'),tr('5 залов на время','5 timed halls')][mode]}</small></button>
          <button class="dr-action" data-action="start">${tr('Начать забег','Start run')} <small>Enter</small></button></div>
        <div class="dr-hint">${tr('1 / 2 / 3 сменить героя   ·   Нажмите кнопку на геймпаде, чтобы занять место бота',
          '1 / 2 / 3 change hero   ·   Press a gamepad button to join in place of a bot')}</div>`;
      return;
    }
    if (inBook()) {
      menu.innerHTML=book.screen(game,selection,picks);
      return;
    }
    const panel = (title,details,content) => {
      menu.innerHTML=`<div class="dr-overlay"><strong>${title}</strong><p>${details}</p>${content}</div>`;
    };
    if (paused) {
      const build=game.build.map(item=>items[item][0]).join(' · ')+'\n'+game.relics.map(r=>relics[r][0]).join(' · ');
      const talents=game.map ? game.heroes.map(h=>'P'+(h.id+1)+' · '+h.talents.map(t=>book.talents[t].split(' · ')[0]).join(', ')).join('   ') : '';
      panel(tr('Пауза','Paused'),tr('J / X атака   ·   K / Y навык   ·   Пробел / B рывок\nL / A открыть сундук или воскресить союзника за 6 монет',
        'J / X attack   ·   K / Y skill   ·   Space / B dash\nL / A open the chest or revive an ally for 6 coins')+'\n'+build+'\n'+talents,
        '<button class="dr-action" data-action="pause">'+tr('Продолжить','Resume')+'</button>'+back);
    } else if (game.phase==='loot') {
      const [name,description]=relics[game.relic];
      const remaining=game.coins-(buying ? PRICE : 0);
      const cost=game.coins<PRICE ? tr('Не хватает монет','Not enough coins')
        : buying ? tr('Убрать','Remove') : tr('Добавить','Add');
      const warning=remaining<REVIVE ? tr('На воскрешение не хватит','Cannot afford a revive') :
        tr('Воскрешение за 6 монет','Revival costs 6 coins');
      panel(tr('Добыча','Loot'),tr('Зал ','Hall ')+game.room+'  ·  '+roomTime(game.time,game.room-1)+
        tr(' с   /   Выберите усиление для отряда',' s   /   Pick one party upgrade'),
        `<div class="dr-choices">${game.offers.map((item,i)=>`<button data-action="choose" data-slot="${i}"
          class="dr-choice ${i===selection?'dr-selected':''}"><b>${items[item][0]}</b>${items[item][1]}</button>`).join('')}</div>
          <button class="dr-relic" data-action="relic" aria-pressed="${buying}" ${game.coins<PRICE?'disabled':''}>
          <span><b>${name}</b> · ${PRICE} ${tr('монет','coins')}<br>${description}</span>
          <strong>${cost} · R / Y</strong>
          </button>
          <div class="dr-balance">${tr('Останется ','Gold left ')}${remaining} · ${warning}</div>
          <span>${tr('← → выбор   ·   Enter / A взять','← → select   ·   Enter / A take')}</span>`);
    } else if (['won','lost'].includes(game.phase)) {
      const won=game.phase==='won';
      panel(won?tr('Король повержен','King defeated'):tr('Отряд пал','Party fallen'),
        (record?tr('Новый рекорд! ','New best! '):'')+game.time.toFixed(2)+tr(' с   ·   Зал ',' s   ·   Hall ')+game.room+
        tr('   ·   Убито ','   ·   Kills ')+game.kills+
        (reward?'\n'+reward:'')+
        (game.splits.length ? '\n'+tr('Время по залам   ','Hall times   ')+game.splits.map(roomTime).map((s,i)=>i>0&&i%4===0?'\n'+s:s).join('  ') : ''),
        '<button class="dr-action" data-action="start">'+tr('Ещё забег','Run again')+' <small>Enter</small></button>'+
        (game.map?'<button data-action="retry" class="dr-return">'+tr('Повторить поход','Retry expedition')+' #'+game.code+' · T / X</button>':'')+back);
    } else {
      menu.innerHTML='<button class="dr-pause" data-action="pause" aria-label="'+tr('Пауза','Pause')+'">Ⅱ</button>';
    }
  }

  const playing=()=>game && ['fight','clear'].includes(game.phase);
  function resetInput() {
    keys.clear();
    pressed.clear();
    for (const pad of pads) if (pad) pad.interact=pad.evade=false;
    lag=0;
  }
  function restart() {
    game=null;
    effects=[];
    paused=record=false;
    resetInput();
    show();
  }
  function action(cmd,i=0,d=1) {
    if (cmd==='back') return restart();
    if (cmd==='keep' && !game && mode!==2) {
      keepsake=(keepsake+1)%(unlocked+1);
    } else if (cmd==='mode' && !game) {
      mode=(mode+1)%modes.length;
      loadBest();
    } else if (cmd==='start' || cmd==='retry') {
      const seed=cmd==='retry' ? game.code : Math.floor(Math.random()*999999);
      game=mode===2 ? createRun(seed,roles) : expedition(seed,roles,mode,keepsake);
      reward='';
      selection=0;
      picks=[0,0,0];
      record=paused=false;
      effects=[];
    } else if (cmd==='pick' && game?.phase==='train') {
      picks[i]=d;
    } else if (cmd==='proceed' && inBook()) {
      if (game.phase==='map') travel(game,i);
      else if (game.phase==='event') visit(game,i);
      else train(game,picks);
      selection=0;
      picks=[0,0,0];
      effects=[];
    } else if (cmd==='role' && !game) {
      roles[i]=ROLES[(ROLES.indexOf(roles[i])+d+ROLES.length)%ROLES.length];
    } else if (cmd==='pause' && playing()) {
      paused=!paused;
    } else if (cmd==='select' && (inBook() || game?.phase==='loot')) {
      const count=game.phase==='map'?game.map[game.path.length].length:3;
      selection=(selection+d+count)%count;
    } else if (cmd==='relic' && game?.phase==='loot' && game.coins>=PRICE) {
      buying=!buying;
    } else if (cmd==='choose' && game?.phase==='loot') {
      choose(game,i,buying);
      selection=0;
      buying=false;
      effects=[];
    } else return;
    resetInput();
    sound.enable();
    api.audio.playClick();
    show();
  }
  function navigate(i,dir,confirm,back,start) {
    if (!game) {
      if (dir) action('role',i,dir);
      else if (confirm || start) action('start');
    } else if (inBook()) {
      if (confirm) action('proceed',selection);
      else if (dir && game.phase==='train') action('pick',i,dir>0?1:0);
      else if (dir) action('select',0,dir);
    } else if (playing()) {
      if (paused && back) action('back');
      else if (start || (paused && confirm)) action('pause');
    } else if (game.phase==='loot') {
      if (dir) action('select',0,dir);
      else if (confirm) action('choose',selection);
    } else if (back) action('back');
    else if (confirm || start) action('start');
  }
  function keydown(e) {
    if (!keyCodes.includes(e.code) || e.ctrlKey || e.metaKey || e.altKey) return;
    if (['Space','Enter'].includes(e.code) && e.target.closest?.('button') &&
        !(playing() && !paused && e.code==='Space')) return;
    e.preventDefault();
    if (e.repeat) return;
    sound.enable();
    keys.add(e.code);
    pressed.add(e.code);
    const digit=Number(e.code.slice(-1));
    if (!game && e.code==='KeyR') return action('keep');
    if (!game && e.code==='KeyQ') return action('mode');
    if (game?.map && ['won','lost'].includes(game.phase) && e.code==='KeyT') return action('retry');
    if (inBook() && digit) {
      if (game.phase==='train') return action('pick',digit-1,1-picks[digit-1]);
      return action('proceed',digit-1);
    }
    if (!game && digit) return action('role',digit-1);
    if (game?.phase==='loot' && e.code==='KeyR') return action('relic');
    if (game?.phase==='loot' && digit) return action('choose',digit-1);
    const dir=['ArrowLeft','KeyA'].includes(e.code)?-1:['ArrowRight','KeyD'].includes(e.code)?1:0;
    navigate(2,dir,e.code==='Enter',e.code==='Escape',e.code==='KeyP' && !!playing());
  }
  function keyup(e) { keys.delete(e.code); }
  function blur() {
    resetInput();
    if (playing() && !paused) action('pause');
  }
  function click(e) {
    const b=e.target.closest('button');
    if (!b) return;
    const {action:cmd,slot,delta}=b.dataset;
    action(cmd,Number(slot),Number(delta));
    if (cmd==='role' && !e.detail) menu.querySelectorAll('.dr-arrow')[Number(slot)*2+(delta==='1'?1:0)].focus();
  }

  function readPads() {
    const devices=Array.from(navigator.getGamepads?.() ?? []).filter(p=>p?.connected);
    let changed=false;
    pads.forEach((pad,i) => {
      if (pad && !devices.some(p=>p.index===pad.index)) {
        pads[i]=null;
        changed=true;
      }
    });
    for(const device of devices) {
      let i=pads.findIndex(p=>p?.index===device.index);
      const down=n=>!!device.buttons[n]?.pressed;
      const axis=n=>Math.abs(device.axes[n])>.22 ? device.axes[n] : 0;
      const x=Number(down(15))-Number(down(14)) || axis(0);
      const y=Number(down(13))-Number(down(12)) || axis(1);
      const dir=Math.abs(x)>.55 ? Math.sign(x) : 0;
      const current={index:device.index,x,y,dir,attack:down(2),skill:down(3),use:down(0),dash:down(1),start:down(9)};
      if (i<0) {
        i=pads.indexOf(null);
        if (i<0) continue;
        changed=true;
      }
      const old=pads[i];
      current.interact=!!old && (old.interact || (current.use && !old.use));
      current.evade=!!old && (old.evade || (current.dash && !old.dash));
      pads[i]=current;
      if (!playing() || paused) current.interact=current.evade=false;
      if (old && !game && current.skill && !old.skill) action('keep');
      else if (old && !game && current.attack && !old.attack) action('mode');
      else if (old && game?.map && ['won','lost'].includes(game.phase) && current.attack && !old.attack) action('retry');
      else if (old && game?.phase==='loot' && current.skill && !old.skill) action('relic');
      else if (old) {
        navigate(i,dir!==old.dir?dir:0,current.use&&!old.use,current.dash&&!old.dash,current.start&&!old.start);
      }
    }
    if (changed && !game) show();
  }

  function tick() {
    const humanAlive=game.heroes.some(h=>h.hp && (h.id===2 || pads[h.id]));
    const down=k=>keys.has(k) || pressed.has(k);
    const keyboard={ x:Number(down('KeyD'))-Number(down('KeyA')), y:Number(down('KeyS'))-Number(down('KeyW')),
      attack:down('KeyJ'),skill:down('KeyK'),use:pressed.has('KeyL'),dash:pressed.has('Space') };
    const inputs=game.heroes.map(h=>{
      if (h.id===2) return keyboard;
      const pad=pads[h.id];
      if (pad) {
        const input={...pad,use:pad.interact,dash:pad.evade};
        pad.interact=pad.evade=false;
        return input;
      }
      if (humanAlive && game.phase==='clear') return {};
      return botInput(game,h,!humanAlive,a=>a.id!==2 && !pads[a.id]);
    });
    pressed.clear();
    const before=game.phase;
    step(game,inputs);
    for(const e of game.events) {
      if (e.kind==='resonance') api.audio.playTone(950,{duration:.15,gain:.04,slideTo:400});
      if (e.kind!=='attack') effects.push({...e,age:0});
      if (e.kind==='attack' && e.id!==2 && !pads[e.id]) continue;
      const melee = e.kind==='attack' && ['thief','warrior'].includes(game.heroes[e.id].role);
      if (sound.play(melee ? 'swing' : e.kind)) continue;
      if (e.kind==='attack') {
        api.audio.playTone(310,{duration:.07,gain:.023,slideTo:105});
      }
      if (e.kind==='coin') api.audio.playTone(760,{duration:.09,gain:.03,slideTo:1120});
      if (e.kind==='hurt') api.audio.playTone(130,{duration:.13,gain:.045,slideTo:52});
      if (e.kind==='loot') api.audio.playBonus();
      if (e.kind==='dash') api.audio.playTone(320,{duration:.08,gain:.03,slideTo:80});
    }
    if (game.phase!==before) {
      award();
      if (game.phase==='won') {
        const result=Number(game.time.toFixed(2));
        record=game.map ? !personalBest || result<personalBest : api.submitScore(result);
        if (record) {
          personalBest=result;
          if (game.map) saveBest();
        }
        api.audio.playWin();
      } else if (game.phase==='lost') api.audio.playLose();
      else if (game.phase==='clear') api.audio.playScore();
      buying=false;
      selection=0;
      show();
    }
  }
  function loop(now) {
    const delta=Math.min(.1,(now-previous)/1000);
    previous=now;
    readPads();
    sound.sync(paused);
    if (!paused) {
      time+=delta;
      lag+=delta;
      while (lag>=DT) {
        if (playing()) tick();
        lag-=DT;
      }
      effects=effects.filter(e=>(e.age+=delta)<.36);
    }
    draw(game,roles,pads,time,effects);
    updateHud();
    frame=requestAnimationFrame(loop);
  }
  menu.addEventListener('click',click);
  window.addEventListener('pointerdown',sound.enable);
  window.addEventListener('keydown',keydown);
  window.addEventListener('keyup',keyup);
  window.addEventListener('blur',blur);
  restart();
  frame=requestAnimationFrame(loop);
  return {
    restart,
    unmount() {
      cancelAnimationFrame(frame);
      sound.close();
      window.removeEventListener('pointerdown',sound.enable);
      window.removeEventListener('keydown',keydown);
      window.removeEventListener('keyup',keyup);
      window.removeEventListener('blur',blur);
      menu.removeEventListener('click',click);
      root.remove();
      style.remove();
    }
  };
}
