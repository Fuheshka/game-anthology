import { createReplay } from './replay.js';
import { createMatch, step, nextRound, botInput, STEP } from './logic.js';
import { createRenderer } from './render.js';
import { icon } from './icons.js';

const bindings = [
  ['KeyA','KeyD','KeyW','KeyS','KeyF','KeyG','KeyH','Space'],
  ['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyJ','KeyK','KeyL','Enter'],
  ['Numpad4','Numpad6','Numpad8','Numpad5','Numpad1','Numpad2','Numpad3','Numpad0']
];
const compact = ['KeyU','KeyO','Digit8','KeyI','KeyN','KeyM','Comma','Period'];
const axis = n => Math.abs(n) > .22 ? n : 0;
const pressed = (pad,i) => !!pad?.buttons[i]?.pressed;

export function mount(container, api) {
  const host = document.createElement('div');
  const root = host.attachShadow({mode:'open'});
  const en = api.lang === 'en';
  const tr = (ru,eng) => en ? eng : ru;
  const $ = s => root.querySelector(s);
  const audio = api.audio;
  const muted = audio.isMuted();
  const actions = ['hit','grab','dash','jump'];
  const words = [tr('Удар','Hit'),tr('Захват','Grab'),tr('Рывок','Dash'),tr('Прыжок','Jump')];
  const names = [tr('Синий','Blue'),tr('Красный','Red'),tr('Фиолетовый','Purple')];
  const stages = [tr('Замковый луг','Castle Green'),tr('Ледяная крепость','Ice Fort'),tr('Осенний утёс','Autumn Bluff')];
  const replayLabel = tr('Повтор','Replay');
  const title = tr('Тряпичные рыцари','Ragdoll Knights');
  const help = tr('Управление','Controls');
  const pause = tr('Пауза','Pause');
  const play = tr('В БОЙ!','FIGHT!');
  const tile = (id,label) => `<button class="tile" id="${id}" title="${label}" aria-label="${label}">${icon(id)}</button>`;
  const life = i => `<section class="life"><div class="name"><b>${names[i]}</b><span>${icon('crown')}<strong>0</strong></span></div><div class="bar"><i></i></div></section>`;
  const pad = i => `<div class="pad" data-id="${i}"><div class="stick"><i></i></div><div class="actions">${actions.map((action,k)=>`<button aria-label="${words[k]}" data-key="${action}">${icon(k?action:'fight')}</button>`).join('')}</div></div>`;
  root.innerHTML = `
    <link rel="stylesheet" href="${new URL('./style.css', import.meta.url)}">
    <canvas aria-label="${title}"></canvas>
    <nav class="left"><a class="tile" href="${api.recordMatchWin ? '#/' : '../../#/'}" aria-label="${tr('К играм','Games')}">${icon('back')}</a>${tile('pause',pause)}</nav>
    <nav class="right">${tile('sound',tr('Звук','Sound'))}${tile('expand',tr('Полный экран','Fullscreen'))}</nav>
    <div class="menu">
      <div class="modes">
        <button id="solo">${icon('bot')}${tr('С ботом','Vs bot')}</button>
        <button id="duo">${icon('duo')}${tr('Вдвоём','2 players')}</button>
        <button id="trio">${icon('trio')}${tr('Втроём','3 players')}</button>
      </div>
      <button id="play" class="play">${icon('fight')}${play}</button>
      <button id="help" class="help">${icon('keys')}${help}</button>
    </div>
    <div class="hud">${life(0)}<div class="clock"><span></span><strong></strong></div>${life(1)}${life(2)}</div>
    <div class="ready"></div>
    <div class="touch">${pad(0)}${pad(1)}${pad(2)}</div>
    <div class="replaying" hidden>
      <b>${icon('replay')}${replayLabel} · ½×</b>
      <progress max="1" value="0"></progress>
      <button class="help" id="skip">${tr('К итогу','Results')}</button>
    </div>
    <div class="overlay" hidden><section class="panel" role="dialog" aria-modal="true"></section></div>`;
  container.append(host);
  const draw = createRenderer($('canvas'),en);
  const tape = createReplay();
  let cursor = 0;
  const jumpLabels = ['Space','Enter','0 / .'];
  const abort = new AbortController();
  const on = (target,type,fn) => target.addEventListener(type,fn,{signal:abort.signal});
  const keys = new Set(), taps = new Set();
  const touch = [{},{},{}];
  let mode = 'menu', humans = 1, g = createMatch(), frame, last = 0, elapsed = 0;
  let countdown = 0, time = 0, effects = [], previous = {}, lastHud = '', fallTime = 0;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const touchScreen = matchMedia('(any-pointer: coarse)').matches || navigator.maxTouchPoints > 0;
  const visibleButtons = () => [...root.querySelectorAll($('.overlay').hidden?'button,a':'.panel button')].filter(b=>b.getClientRects().length);

  function clearInput() {
    keys.clear();
    taps.clear();
    touch.forEach((_,i)=>{touch[i]={};});
    root.querySelectorAll('.stick i').forEach(i=>i.style.transform='');
  }

  function sync() {
    const home = mode==='menu' || mode==='help';
    $('.menu').hidden = !home;
    $('.hud').hidden = home;
    $('#pause').hidden = home || mode==='replay';
    $('.replaying').hidden = mode!=='replay';
    $('.left a').hidden = !home;
    $('.ready').hidden = mode!=='countdown';
    $('.touch').hidden = !touchScreen || !['fight','countdown'].includes(mode);
    $('.hud').classList.toggle('trio',humans===3);
    $('.touch').classList.toggle('dual',humans===2);
    $('.touch').classList.toggle('trio',humans===3);
    root.querySelectorAll('.pad').forEach((el,i)=>{el.hidden=i>=humans;});
    root.querySelectorAll('.modes button').forEach((el,i)=>el.setAttribute('aria-pressed',humans===i+1));
    $('#sound').innerHTML=icon(audio.isMuted()?'mute':'sound');
    $('#sound').setAttribute('aria-pressed',!audio.isMuted());
    $('#expand').hidden = !host.requestFullscreen;
    $('#expand').innerHTML=icon(document.fullscreenElement?'shrink':'expand');
    const modal = ['help','paused','result'].includes(mode);
    $('.overlay').hidden = !modal;
    for (const el of root.querySelectorAll('nav,.menu,.touch')) el.inert=modal;
    if(!modal) $('.panel').replaceChildren();
  }

  function hud(state = g) {
    const sec=Math.ceil(state.time);
    const key=[sec,state.round,...state.wins,...state.players.map(p=>p.out?0:p.hp),humans].join();
    if (lastHud===key) return;
    lastHud=key;
    $('.clock span').textContent=tr('Раунд ','Round ')+state.round;
    $('.clock strong').textContent=sec;
    root.querySelectorAll('.life').forEach((el,i)=>{
      const p = state.players[i];
      el.hidden = !p;
      if (!p) return;
      el.classList.toggle('lost',p.out || !p.hp);
      el.querySelector('b').textContent=i && humans===1 ? tr('Бот','Bot') : names[i];
      el.querySelector('strong').textContent=state.wins[i];
      el.querySelector('i').style.width=(p.out?0:p.hp)+'%';
    });
  }

  function dialog(state,heading,body,buttons) {
    clearInput();
    mode=state;
    sync();
    const panel=$('.panel');
    panel.classList.toggle('results',state==='result');
    panel.innerHTML=`<h2>${heading}</h2>${body}`;
    buttons.forEach(([label,action],i)=>{
      const button=document.createElement('button');
      button.className=i?'help':'play';
      button.textContent=label;
      button.onclick=action;
      panel.append(button);
    });
    panel.querySelector('button').focus({preventScroll:true});
    panel.scrollTop=0;
  }

  function controls() {
    const rows = [tr('Движение','Move'),...words];
    const codes = [['WASD','← ↑ ↓ →','8456',tr('Стик','Stick')],['F','J','1','X'],['G','K','2','Y'],['H','L','3','B'],['Space','Enter','0','A']];
    dialog('help',help,`
      <table><tr><th></th><th>${names[0]}</th><th>${names[1]}</th><th>${names[2]}</th><th>${tr('Геймпад','Pad')}</th></tr>
      ${rows.map((label,i)=>`<tr><td>${label}</td>${codes[i].map(k=>`<td>${k}</td>`).join('')}</tr>`).join('')}</table>
      <p>${tr('Третий игрок использует цифровой блок. Без него двигайся клавишами 8, U, I, O. Удар, захват, рывок и прыжок на N, M, запятой и точке.', 'Player 3 uses the number pad. On compact keyboards move with 8, U, I, O. Use N, M, comma and period to hit, grab, dash and jump.')}</p>
      <p>${tr('Толкай рывком. Зажми захват, выбери направление и отпусти. Чем дольше держишь, тем сильнее бросок. Попади рыцарем в третьего, чтобы сбить обоих.', 'Dash to shove. Hold grab, aim and release. Hold longer to throw farther. Bowl over a third knight with your throw.')}</p>
      <p><strong>${tr('Прыжок спасает!', 'Jump to escape!')}</strong> ${tr('Нажми прыжок, когда тебя схватили. Если повис на краю, прыгни за 0,9 секунды. Зацепиться можно раз за раунд.', 'Press jump to break free from a grab. When hanging, jump within 0.9 seconds to climb back. One ledge save per round.')}</p>
      <p>${tr('Сковорода усиливает удар. Магнит притягивает соперника. Перепрыгивай бананы и взрыв бомбы.','A pan boosts hits. A magnet pulls your rival closer. Jump over bananas and bomb blasts.')}</p>
      <p>${tr('Следи за метками на арене. Уходи от метеоритов, перепрыгивай молнии и вырывайся из воронки прыжком. Грибы и порталы срабатывают один раз для каждого рыцаря за событие.','Watch the arena markings. Dodge meteors and jump over lightning or out of the vortex. Each knight can use a mushroom or portal once per event.')}</p>
      <p>${tr('Выбей соперников за край или выруби их. Побеждает последний на арене. Через 60 секунд выигрывает тот, у кого осталось больше здоровья. Каждые три раунда арена меняется.','Knock out your rivals or push them off. Last knight standing wins. Most health wins after 60 seconds. The arena changes every three rounds.')}</p>
      <p>${tr('Один геймпад управляет последним игроком. Втроём с двумя геймпадами они достаются красному и фиолетовому.', 'A single pad controls the last human player. With three players and two pads, Red and Purple use the pads.')}</p>
      <p>Esc / Start · ${pause}</p>`,[[tr('Назад','Back'),closeHelp]]);
  }
  function closeHelp() {
    mode='menu';
    sync();
    $('#help').focus({preventScroll:true});
  }
  function restart() {
    clearInput();
    g=createMatch(1,Math.max(2,humans));
    effects=[];
    tape.reset();
    mode='menu';
    sync();
  }
  function start() {
    clearInput();
    effects=[];
    tape.reset();
    countdown=2.1;
    mode='countdown';
    $('.ready').textContent=stages[g.stage];
    sync();
    hud();
    audio.playClick();
  }
  function resume() {
    mode=countdown>0?'countdown':'fight';
    sync();
  }
  function pauseGame() {
    if(mode!=='fight' && mode!=='countdown') return;
    dialog('paused',pause,`<p>${stages[g.stage]}</p>`,[
      [tr('Продолжить','Resume'),resume],
      [tr('Начать заново','Restart'),()=>{g=createMatch(1,Math.max(2,humans));start();}],
      [tr('В меню','Menu'),restart]
    ]);
  }
  function endRound() {
    // Score and play the fanfare once, never on a return from replay.
    if(humans!==3) api.recordMatchWin?.(g.winner);
    audio.playWin();
    result();
  }
  function result() {
    hud();
    const name = id => id===1 && humans===1 ? tr('Бот','Bot') : names[id];
    const msg = g.winner==='draw' ? tr('Ничья','Draw') :
      name(Number(g.winner.slice(1))-1) + tr(' победил!',' wins!');
    const last = g.players.filter(p=>p.lostAt===g.tick);
    const reason = last.some(p=>p.out) ? tr('Вылет с арены','Ring-out') :
      last.length ? tr('Нокаут','Knockout') : g.time ? tr('Спасение на краю','Ledge save') : tr('Время вышло','Time up');
    const board = g.players.map(p=>`
      <div class="standing">
        <b>${name(p.id)}</b>
        <span>${icon('fight')}${p.impacts}</span>
        <strong>${icon('crown')}${g.wins[p.id]}</strong>
      </div>`).join('');
    dialog('result',msg,`
      <p>${reason} · ${(60-g.time).toFixed(1)} ${tr('с','s')}</p>
      <div class="standings" aria-label="${tr('Попадания за раунд и победы','Hits this round and wins')}">
        <div class="standing caption"><span>${tr('Рыцарь','Knight')}</span><span>${tr('Попадания','Hits')}</span><span>${tr('Победы','Wins')}</span></div>
        ${board}
      </div>`,[
      [g.round%3===0 ? tr('Сменить арену','Next arena') : tr('Следующий раунд','Next round'),()=>{nextRound(g);start();}],
      [replayLabel,playReplay],
      [tr('В меню','Menu'),restart]
    ]);
    const replayButton=$('.panel button:nth-last-child(2)');
    replayButton.prepend($('.replaying svg').cloneNode(true));
  }
  function playReplay() {
    if (!tape.length) return;
    clearInput();
    mode='replay';
    cursor=0;
    sync();
    $('#skip').focus({preventScroll:true});
  }
  $('#skip').onclick=result;
  root.querySelectorAll('.modes button').forEach((button,i)=>{
    button.onclick=()=>{
      humans=i+1;
      restart();
      audio.playClick();
    };
  });
  $('#play').onclick=start;
  $('#help').onclick=controls;
  $('#pause').onclick=pauseGame;
  $('#sound').onclick=()=>{audio.setMuted(!audio.isMuted());sync();audio.playClick();};
  $('#expand').onclick=async()=>{
    if(document.fullscreenElement) await document.exitFullscreen();
    else await host.requestFullscreen().catch(()=>{});
  };
  on(document,'fullscreenchange',sync);
  on(window,'blur',pauseGame);
  on(window,'gamepaddisconnected',pauseGame);
  on(document,'visibilitychange',()=>{if(document.hidden) pauseGame();});
  function back() {
    if(mode==='replay') result();
    else if(mode==='paused') resume();
    else if(mode==='help') closeHelp();
    else if(mode==='result') restart();
    else pauseGame();
  }
  on(window,'keydown',e=>{
    if(e.metaKey || e.ctrlKey || e.altKey) return;
    if(e.code==='Tab') {
      const list=visibleButtons();
      if (!list.length) return;
      e.preventDefault();
      const index=list.indexOf(root.activeElement);
      list[(index+(e.shiftKey?-1:1)+list.length)%list.length].focus({preventScroll:true});
      return;
    }
    if(e.repeat && e.code==='Enter' && mode==='result') {
      e.preventDefault();
      return;
    }
    if(e.code==='Escape' || e.code==='KeyP') {
      if(!e.repeat) back();
      return;
    }
    if(mode==='menu' && (e.code==='Enter'||e.code==='Space') && !root.activeElement) {
      e.preventDefault();
      if(!e.repeat) start();
      return;
    }
    if(!['countdown','fight'].includes(mode) || !(bindings.slice(0,humans).some(set=>set.includes(e.code)) || (humans===3 && compact.includes(e.code)))) return;
    e.preventDefault();
    keys.add(e.code);
    if(!e.repeat) taps.add(e.code);
  });
  on(window,'keyup',e=>keys.delete(e.code));
  for(const el of root.querySelectorAll('.stick,[data-key]')) {
    const id=Number(el.closest('.pad').dataset.id), key=el.dataset.key;
    function move(e) {
      if(!el.hasPointerCapture(e.pointerId) || key) return;
      const box=el.getBoundingClientRect(), r=box.width/2;
      const dx=(e.clientX-box.left-r)/r, dy=(e.clientY-box.top-r)/r;
      const d=Math.max(1,Math.hypot(dx,dy));
      touch[id].x=dx/d;
      touch[id].y=dy/d;
      el.firstChild.style.transform=`translate(${dx/d*r*.6}px,${dy/d*r*.6}px)`;
    }
    el.onpointerdown=e=>{
      el.setPointerCapture(e.pointerId);
      if(key) {
        touch[id][key]=true;
        taps.add(bindings[id][4+actions.indexOf(key)]);
      }
      else move(e);
    };
    el.onpointermove=move;
    el.onlostpointercapture=()=>{
      if(key) touch[id][key]=false;
      else { touch[id].x=touch[id].y=0; el.firstChild.style.transform=''; }
    };
  }

  function read(id,pad) {
    const active=code=>keys.has(code)||taps.has(code);
    const down=i=>active(bindings[id][i]) || (id===2 && active(compact[i]));
    const btn=i=>pressed(pad,i);
    return {
      x:touch[id].x || axis(pad?.axes[0]) || Number(down(1)||btn(15))-Number(down(0)||btn(14)),
      y:touch[id].y || axis(pad?.axes[1]) || Number(down(3)||btn(13))-Number(down(2)||btn(12)),
      ...Object.fromEntries(actions.map((a,i)=>[a, touch[id][a] || down(i+4) || btn([2,3,1,0][i])]))
    };
  }
  function navigate(pad) {
    if(!pad) { previous={}; return; }
    const state={
      start:pressed(pad,9), cancel:pressed(pad,1), ok:pressed(pad,0),
      next:pressed(pad,13)||pressed(pad,15)||pad.axes[1]>.6||pad.axes[0]>.6,
      prev:pressed(pad,12)||pressed(pad,14)||pad.axes[1]<-.6||pad.axes[0]<-.6
    };
    const edge=k=>state[k]&&!previous[k];
    const playing=mode==='fight'||mode==='countdown'||mode==='fall';
    if(mode==='replay') {
      if(edge('ok') || edge('cancel') || edge('start')) result();
    } else if(edge('start')) mode==='menu'?start():back();
    else if(!playing) {
      const list=visibleButtons();
      const focused=list.findIndex(b=>b.classList.contains('selected'));
      const active=focused<0?Math.max(0,list.indexOf($('#play'))):focused;
      if(edge('cancel')) back();
      else if(edge('ok')) list[active]?.click();
      else if(edge('next')||edge('prev')) {
        list.forEach(b=>b.classList.remove('selected'));
        const b=list[(active+(edge('next')?1:-1)+list.length)%list.length];
        b?.classList.add('selected');
        b?.focus({preventScroll:true});
      }
    }
    previous=state;
  }
  function update(pads) {
    if(mode==='replay') {
      cursor+=STEP*30;
      if(cursor>=tape.length) result();
    } else if(mode==='countdown') {
      countdown-=STEP;
      const label=countdown>1.3?stages[g.stage]:countdown>.68?'2':countdown>.15?'1':play;
      if($('.ready').textContent!==label) $('.ready').textContent=label;
      if(countdown<=0) {mode='fight';sync();audio.playScore();}
    } else if(mode==='fight') {
      const firstPad = Math.max(0,humans-pads.length);
      const inputs = g.players.map(p=>p.id>=humans ? botInput(g) : read(p.id,pads[p.id-firstPad]));
      for(const p of g.players) {
        p.jumpLabel=p.id>=humans ? '' : pads[p.id-firstPad] ? 'A' :
          touchScreen ? '↑' : jumpLabels[p.id];
      }
      step(g,inputs);
      taps.clear();
      for(const fx of g.events) {
        const freq={swing:250,hit:138,pan:1000,blast:83,jump:320,dash:210,grab:430,throw:154,push:125,banana:525,land:90,out:170};
        if(fx.type==='warning') {
          audio.playTone(562,{duration:.1,slideTo:730});
          audio.playTone(750,{duration:.13,slideTo:960,delay:.12});
          continue;
        }
        if(fx.type==='crash') audio.playTone(115,{duration:.28,slideTo:32,type:'sawtooth',gain:.05});
        else if(fx.type==='warp') audio.playTone(720,{duration:.24,slideTo:210});
        else if(fx.type==='bounce') audio.playTone(185,{duration:.25,slideTo:900});
        else if(fx.type==='pickup'||fx.type==='drop'||fx.type==='save') audio.playBonus();
        else if(fx.type==='escape') audio.playTone(285,{duration:.19,slideTo:900});
        else if(fx.type==='ledge') audio.playTone(540,{duration:.32,slideTo:200});
        else if(fx.type==='strike') {
          audio.playTone(112,{duration:.26,slideTo:36,gain:.1,type:'sawtooth'});
          audio.playTone(840,{duration:.19,slideTo:420,delay:.05});
        }
        else audio.playTone(freq[fx.type],{duration:.15,slideTo:fx.type==='jump'?620:48,gain:.055});
        if(!['swing','drop'].includes(fx.type)) effects.push({...fx,tick:g.tick});
      }
      effects=effects.filter(fx=>g.tick-fx.tick<48);
      hud();
      if(g.tick%2===0 || g.winner) tape.record(g,time,effects);
      if(g.winner && g.players.some(p=>p.out && p.lostAt===g.tick)) {
        // The outcome is final. Animate only the falling knight.
        mode='fall';
        fallTime=.35;
        clearInput();
        sync();
      } else if(g.winner) endRound();
    } else if(mode==='fall') {
      fallTime-=STEP;
      for(const p of g.players) if(p.out && p.lostAt===g.tick) {
        p.z+=(p.vz-=1520*STEP)*STEP;
        p.tilt+=STEP*p.face*6;
      }
      if(Math.round(fallTime/STEP)%2===0) tape.record(g,time,effects);
      if(fallTime<=0) endRound();
    }
  }
  function loop(now) {
    const dt=Math.min(.1,(now-last)/1000);
    last=now;
    const pads=Array.from(navigator.getGamepads?.() || []).filter(Boolean);
    if (!document.hidden) navigate(pads[0]);
    elapsed+=dt;
    while(elapsed>=STEP) {update(pads);elapsed-=STEP;}
    const menu=mode==='menu'||mode==='help';
    if((menu&&!reduced)||mode==='fight'||mode==='countdown') time+=dt;
    if(mode==='replay') {
      const frame=tape.at(Math.floor(cursor));
      $('.replaying progress').value=cursor/tape.length;
      hud(frame.game);
      draw(frame.game,false,frame.time,frame.effects,reduced,true);
    } else draw(g,menu,time,effects,reduced,false);
    frame=requestAnimationFrame(loop);
  }
  restart();
  frame=requestAnimationFrame(loop);
  return { restart, unmount() {
    cancelAnimationFrame(frame);
    abort.abort();
    audio.setMuted(muted);
    host.remove();
  }};
}
