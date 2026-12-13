import { ROLES, ROOMS, DT, createRun, step, botInput, choose } from './logic.js';
import { dungeonSound } from './sound.js';
import { colors } from './sprites.js';
import { renderer, clock } from './render.js';

const keyCodes = ['KeyW','KeyA','KeyS','KeyD','KeyJ','KeyK','KeyL','Space','Enter','KeyP',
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

  function updateHud() {
    const phase = paused ? 'paused' : game?.phase || 'menu';
    const scoreValue=clock(game?.time || 0);
    const next=phase+scoreValue+game?.room;
    if (next===hud) return;
    hud=next;
    const statusText={
      menu:tr('Выберите героев','Choose heroes'),
      fight:tr('Зал ','Hall ')+game?.room+' / '+ROOMS,
      clear:tr('Откройте сундук','Open the chest'),
      loot:tr('Выберите добычу','Pick your loot'),
      paused:tr('Пауза','Paused'), lost:tr('Отряд пал','Party fallen'), won:tr('Победа','Victory')
    }[phase];
    api.setHud({ scoreLabel:tr('Время','Time'),scoreValue,statusText });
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
        <div class="dr-sub">${tr('Выберите героев','Choose your heroes')}</div>
        ${roles.map(slotMarkup).join('')}
        <div class="dr-go"><button class="dr-action" data-action="start">${tr('Начать забег','Start run')} <small>Enter</small></button></div>
        <div class="dr-hint">${tr('1 / 2 / 3 сменить героя   ·   Нажмите кнопку на геймпаде, чтобы занять место бота',
          '1 / 2 / 3 change hero   ·   Press a gamepad button to join in place of a bot')}</div>`;
      return;
    }
    const panel = (title,details,content) => {
      menu.innerHTML=`<div class="dr-overlay"><strong>${title}</strong><p>${details}</p>${content}</div>`;
    };
    if (paused) {
      const build=game.build.map(item=>items[item][0]).join(' · ');
      panel(tr('Пауза','Paused'),tr('J / X атака   ·   K / Y навык   ·   Пробел / B рывок\nL / A открыть сундук или воскресить союзника за 6 монет',
        'J / X attack   ·   K / Y skill   ·   Space / B dash\nL / A open the chest or revive an ally for 6 coins')+'\n'+build,
        '<button class="dr-action" data-action="pause">'+tr('Продолжить','Resume')+'</button>'+back);
    } else if (game.phase==='loot') {
      panel(tr('Добыча','Loot'),tr('Выберите усиление для всего отряда','Choose an upgrade for the party'),
        `<div class="dr-choices">${game.offers.map((item,i)=>`<button data-action="choose" data-slot="${i}"
          class="dr-choice ${i===selection?'dr-selected':''}"><b>${items[item][0]}</b>${items[item][1]}</button>`).join('')}</div>
          <span>${tr('← → выбор   ·   Enter / A взять','← → select   ·   Enter / A take')}</span>`);
    } else if (['won','lost'].includes(game.phase)) {
      const won=game.phase==='won';
      panel(won?tr('Король повержен','King defeated'):tr('Отряд пал','Party fallen'),
        (record?tr('Новый рекорд! ','New best! '):'')+game.time.toFixed(2)+tr(' с   ·   Зал ',' s   ·   Hall ')+game.room+
        tr('   ·   Убито ','   ·   Kills ')+game.kills,
        '<button class="dr-action" data-action="start">'+tr('Ещё забег','Run again')+' <small>Enter</small></button>'+back);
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
    if (cmd==='start') {
      game=createRun(Math.floor(Math.random()*2**32), roles);
      record=paused=false;
      effects=[];
    } else if (cmd==='role' && !game) {
      roles[i]=ROLES[(ROLES.indexOf(roles[i])+d+ROLES.length)%ROLES.length];
    } else if (cmd==='pause' && playing()) {
      paused=!paused;
    } else if (cmd==='select' && game?.phase==='loot') {
      selection=(selection+d+3)%3;
    } else if (cmd==='choose' && game?.phase==='loot') {
      choose(game,i);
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
    if (!game && digit) return action('role',digit-1);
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
      if (old) {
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
      return botInput(game,h,!humanAlive);
    });
    pressed.clear();
    const before=game.phase;
    step(game,inputs);
    for(const e of game.events) {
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
      if (game.phase==='won') {
        record=api.submitScore(Number(game.time.toFixed(2)));
        api.audio.playWin();
      } else if (game.phase==='lost') api.audio.playLose();
      else if (game.phase==='clear') api.audio.playScore();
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
