import { createCrewSounds } from './sounds.js';
import { panelStyle } from './panel-style.js';
import { createPanel } from './panel.js';
import { crewCommands, rumble } from './controls.js';
import { MODES, modeNames, medals, rolesAt } from './voyage.js';
import { soundtrack } from './music.js';
import { createRun, continueFlight, step, wave } from './logic.js';
import { assignPads, readPads, seatPads, menuInput } from './input.js';
import { createRenderer } from './render.js';

const keys = new Set(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','ShiftLeft','ShiftRight',
  'KeyT','KeyG','KeyZ','KeyX','KeyV','KeyU','KeyI','KeyC','KeyF','KeyM','KeyH','KeyW','KeyA','KeyS','KeyD','KeyE','KeyQ','Space','Digit1','Digit2','Digit3','Digit4','Enter','KeyP','KeyR']);
const tick = 1/60;

export function mount(container, api) {
  const ru = api.lang === 'ru';
  const root = document.createElement('div');
  root.className = 'drunk-crew';
  root.innerHTML = `
    <style>
      .drunk-crew {
        position:relative; align-self:center; width:min(100%, 177.77778vh);
        aspect-ratio:16 / 9; container-type:inline-size; overflow:hidden;
        background:#080e25; user-select:none; border-radius:12px;
      }
      .drunk-crew canvas { width:100%; height:100%; display:block; touch-action:none; }
      .console-well.is-fullscreen .drunk-crew { width:min(100%,calc((100vh - 24px)*16/9)) }
      .drunk-crew button {
        position:absolute; border:0; border-radius:1cqw; font:850 2cqw system-ui,sans-serif;
        background:#ffce50; color:#10182c; padding:0 2.1cqw; cursor:pointer;
        height:9%; left:4.9%; top:56.1%; display:flex; align-items:center;
        gap:1.5cqw; box-shadow:0 .45cqw #cc663d; white-space:nowrap;
      }
      .drunk-crew button:hover { filter:brightness(1.12) }
      .drunk-crew button:focus-visible { outline:.25cqw solid white; outline-offset:.4cqw }
      .drunk-crew button:active { margin-top:.25cqw }
      .drunk-crew kbd { font:750 1.15cqw system-ui; border:1.5px solid #8a6629; border-radius:.4cqw; padding:.22cqw .52cqw }
      .drunk-crew .centered { top:47%; left:50%; transform:translateX(-50%) }
      .drunk-crew .pause {
        left:93.5%; top:3%; height:6%; width:4.4%; padding:0; font-size:1.7cqw;
        justify-content:center; color:white; background:#283858; box-shadow:none; border-radius:.7cqw;
      }
      ${panelStyle}
    </style>
    <canvas class="world" aria-hidden="true"></canvas>
    <canvas class="flight-hud" width="1920" height="1080"></canvas>
    <button type="button"></button>`;
  container.appendChild(root);
  const canvas = root.querySelector('.flight-hud');
  const button = root.querySelector('button');
  const world=root.querySelector('.world');
  const render=createRenderer(canvas,ru,world);
  const music=soundtrack(api.audio);
  let saved={};
  try { saved=JSON.parse(localStorage.getItem('ga:crew:profile'))||{}; } catch { /* Storage may be disabled for a standalone file. */ }
  const settings={mode:'quick',bots:[false,false,false],card:0,visible:false,music:!!saved.music,
    awards:Array.isArray(saved.awards)?saved.awards:[],paint:[1,2].includes(saved.paint)?saved.paint:0};
  const panel=createPanel(root,ru,settings,action);
  function save() {
    try { localStorage.setItem('ga:crew:profile',JSON.stringify({music:settings.music,awards:settings.awards,paint:settings.paint})); } catch { /* Storage may be disabled for a standalone file. */ }
  }
  const sounds = createCrewSounds(api.audio);
  let muted = api.audio.isMuted();
  const held = new Set();
  const listeners = new AbortController();
  const on = (target,event,fn) => target.addEventListener(event,fn,{signal:listeners.signal});
  const status = ru
    ? { menu:'1–3 игрока · 1 экран', running:'Волна', paused:'Пауза', won:'Прыжок удался', lost:'Корабль потерян' }
    : { menu:'1–3 players · local', running:'Wave', paused:'Paused', won:'Jump complete', lost:'Ship lost' };
  const buttons = ru
    ? { menu:'Взлетаем', running:'Пауза', paused:'Продолжить', won:'Ещё рейс', lost:'Ещё рейс' }
    : { menu:'Launch', running:'Pause', paused:'Resume', won:'Fly again', lost:'Try again' };
  let mode, s, pads=[], physical=[], startHeld=false, effects=[], lastScore, lastWave;
  let helpFrom='menu',wireKey,sabotage,risk=false,spare=false,previousPad=[],connected=[],edges={};
  let mouse, buttonsDown=0, taps=0, select, route=false, emergency=false;
  let frame, previous=performance.now(), accumulator=0;

  function clearInput() {
    held.clear();
    wireKey=sabotage=undefined;
    edges={};
    risk=spare=false;
    mouse = select = undefined;
    buttonsDown = taps = 0;
    route = emergency = false;
  }

  function setMode(next) {
    clearInput();
    sounds.stop();
    mode = next;
    accumulator = 0;
    previous = performance.now();
    const playing = mode==='running';
    canvas.style.cursor = playing ? 'crosshair' : 'default';
    canvas.setAttribute('aria-label', (ru?'Пьяный экипаж. ':'Drunk Crew. ')+(status[mode]??modeNames[settings.mode][ru?0:1]));
    button.hidden=!buttons[mode];
    button.className = playing ? 'pause' : mode==='menu' ? '' : 'centered';
    button.setAttribute('aria-label',buttons[mode]);
    button.innerHTML = playing ? 'Ⅱ' : '<span>▶</span>'+buttons[mode]+'<kbd>Enter</kbd>';
    panel(mode,s);
    lastScore = s.score;
    lastWave = wave(s);
    api.setHud({ scoreValue:lastScore, statusText:playing?flightLabel():(status[mode]??modeNames[settings.mode][ru?0:1]) });
  }

  function flightLabel() {
    if(s.mode==='quick') return status.running+' '+lastWave+'/3';
    return modeNames[s.mode][ru?0:1]+(s.mode==='expedition'?' '+(s.sector+1)+'/5':'');
  }

  function restart() {
    s = createRun(Math.floor(Math.random()*4294967296));
    effects = [];
    setMode('menu');
  }

  function action(id) {
    if(id==='menu') return restart();
    if(id==='help') { helpFrom=mode;setMode('help');return; }
    if(id==='back') return setMode(helpFrom);
    if(id==='music') {settings.music=!settings.music;save();}
    if(id==='paint') {
      const max=settings.awards.includes('expedition')?3:settings.awards.includes('jump')?2:1;
      if(max===1) return action('help');
      settings.paint=(settings.paint+1)%max;
      save();
    }
    if(id==='next'||id==='prev'){
      settings.mode=MODES[(MODES.indexOf(settings.mode)+(id==='next'?1:-1)+MODES.length)%MODES.length];
      if(settings.mode==='traitor') settings.bots.fill(false);
    }
    if(id.startsWith('bot') && settings.mode!=='traitor') {
      const i=Number(id.at(-1));
      if(settings.bots[i] || settings.bots.filter(Boolean).length<2) settings.bots[i]=!settings.bots[i];

    }
    if(id==='reveal'){
      settings.visible=!settings.visible;
      if(!settings.visible && ++settings.card===3) return setMode('running');
    }
    if(id.startsWith('pick') && mode==='upgrade') {
      s=continueFlight(s,Number(id.at(-1)));
      effects=[];
      setMode('running');
    }
    sounds.play('click');
    panel(mode,s);
  }

  function toggle() {
    if(mode==='help') return action('back');
    if(mode==='reveal') return action('reveal');
    if(mode==='upgrade') return;
    if(mode==='running') setMode('paused');
    else if(mode==='paused') setMode('running');
    else {
      s=createRun(Math.floor(Math.random()*4294967296),settings.mode);
      effects=[];
      settings.card=0;
      settings.visible=false;
      setMode(settings.mode==='traitor'?'reveal':'running');
    }
    sounds.play('click');
  }

  on(button,'click',() => { button.blur(); toggle(); });
  on(window,'keydown',e=>{
    if (!keys.has(e.code) || e.altKey || e.ctrlKey || e.metaKey ||
        e.target.closest?.('input,textarea,select,[contenteditable=true]')) return;
    if (e.target.closest?.('button,a') && e.code==='Enter') return;
    if (e.code==='Space' && mode!=='running') return;
    e.preventDefault();
    if (e.repeat) return;
    if (e.code==='KeyR') return restart();
    if (e.code==='KeyM') return action('music');
    if (e.code==='KeyH' && ['menu','paused','help'].includes(mode)) return action(mode==='help'?'back':'help');
    if (mode==='menu' && e.code==='ArrowRight') return action('next');
    if (mode==='menu' && e.code==='ArrowLeft') return action('prev');
    if (e.code.match(/^Digit[123]$/)) {
      const n=Number(e.code.at(-1))-1;
      if (mode==='menu') return action('bot'+n);
      if (mode==='upgrade') return action('pick'+n);
    }
    if (e.code==='Enter' && mode!=='running') return toggle();
    if (e.code==='KeyP' && (mode==='running'||mode==='paused')) return toggle();
    if (mode!=='running') return;
    held.add(e.code);
    if (e.code.startsWith('Digit')) select=Number(e.code.at(-1))-1;
    if (e.code==='Space') emergency=true;
    if (e.code==='KeyQ') route=true;
    if (e.code==='KeyG') spare=true;
    if (e.code==='KeyF') risk=true;
    if (['KeyU','KeyI','KeyF'].includes(e.code)) sabotage=['KeyU','KeyI','KeyF'].indexOf(e.code);
    if (['KeyZ','KeyX','KeyV'].includes(e.code)) wireKey=['KeyZ','KeyX','KeyV'].indexOf(e.code)+1;
  });
  on(window,'keyup',e=>held.delete(e.code));
  function pause() {
    if (mode==='running') setMode('paused');
    clearInput();
  }
  on(window,'blur',pause);
  on(document,'visibilitychange',()=>{ if (document.hidden) pause(); });
  function point(e) {
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX-rect.left)*1280/rect.width, y=(e.clientY-rect.top)*720/rect.height-88;
    if (x<912 && y>=0) mouse={x,y};
  }
  on(canvas,'mousemove',point);
  on(canvas,'mousedown',e=>{
    if (mode!=='running') return;
    point(e);
    buttonsDown=e.buttons;
    taps|=e.buttons;
  });
  on(window,'mouseup',e=>{ buttonsDown=e.buttons; });
  on(window,'pointercancel',()=>{ buttonsDown=taps=0; });
  on(canvas,'contextmenu',e=>e.preventDefault());

  function inputs(pad) {
    const axis = (a,b) => Number(held.has(a))-Number(held.has(b));
    const x = axis('ArrowRight','ArrowLeft'), y = axis('ArrowDown','ArrowUp');
    const aim = mouse && Math.atan2(mouse.y-s.ship.y,mouse.x-s.ship.x);
    const fire = Boolean((buttonsDown|taps)&1), missile = Boolean((buttonsDown|taps)&2);
    return {
      x:x||pad.x, y:y||pad.y,
      heading:pad.heading ?? (x||y?Math.atan2(y,x):undefined),
      boost:pad.boost || held.has('ShiftRight') || held.has('ShiftLeft'),
      tractor:held.has('KeyT')||connected[0]?.buttons[4]?.pressed,
      assist:pad.aim!=null,
      aim:pad.aim ?? (pads[1]==null || fire || missile ? aim : undefined),
      fire:fire||pad.fire, missile:missile||pad.missile,
      walkX:axis('KeyD','KeyA'), walkY:axis('KeyS','KeyW'),
      repair:held.has('KeyE'), select, route, emergency,wireKey,sabotage,risk,spare,
      charge:held.has('KeyC')||connected[1]?.buttons[3]?.pressed,
      flak:Boolean((buttonsDown|taps)&4)||connected[1]?.buttons[2]?.pressed,
      pilotFire:held.has('ShiftRight')||held.has('ShiftLeft'),pilotMissile:held.has('KeyC'),
      mouseFire:fire,rightTap:Boolean(taps&2)
    };
  }

  function feedback() {
    for (const fx of effects) fx.age+=tick*3;
    effects=effects.filter(fx=>fx.age<1);
    for (const event of s.events) {
      if (event.x!=null) effects.push({...event,age:0});
      sounds.play(event.type);
      if(event.type==='hit') rumble(connected[rolesAt(s)[0]],true);
      if(event.type==='missile') rumble(connected[rolesAt(s)[1]],false);
    }
    if (s.result) {
      if(s.result==='upgrade') {
        setMode('upgrade');
        sounds.play('won');
        return;
      }
      settings.awards=[...new Set([...settings.awards,...medals(s)])];
      save();
      api.submitScore(s.score);
      setMode(s.result);
      if (s.blocked) api.setHud({ statusText:ru?'Прыжок заблокирован':'Jump blocked' });
      sounds.play(s.result);
    } else if (lastScore!==s.score || lastWave!==wave(s)) {
      lastScore=s.score;
      lastWave=wave(s);
      api.setHud({scoreValue:s.score,statusText:flightLabel()});
    }
  }

  function draw(now) {
    if (!muted && api.audio.isMuted()) sounds.stop();
    muted = api.audio.isMuted();
    let devices;
    try { devices = Array.from(navigator.getGamepads?.() ?? []); }
    catch { devices = []; } // Some embedding policies disable the Gamepad API.
    const slots = assignPads(physical,devices);
    if (physical.some((id,i)=>id!=null && id!==slots[i])) pause();
    physical=slots;
    pads=seatPads(slots,settings.bots);
    connected=pads.map(id=>devices.find(p=>p?.index===id));
    const pad=readPads(...connected);
    const down=connected.map(p=>Array.from(p?.buttons??[],b=>b?.pressed));
    const pressed=(seat,i)=>down[seat][i]&&!previousPad[seat]?.[i];
    if(mode==='running') {
      if(pressed(0,1))sabotage=0;
      if(pressed(1,5))sabotage=1;
      if(pressed(1,1))edges.patch=true;
      if(pressed(1,2))edges.power=true;
      if(pressed(1,3))edges.spare=true;
      for(let i=0;i<4;i++) if(pressed(1,12+i))edges.station=i;
    } else {
      const command=menuInput(mode,pads,pressed);
      if(command==='launch') toggle();
      else if(command) action(command);
    }
    previousPad=down;
    if (pad.start && !startHeld && document.hasFocus()) toggle();
    startHeld=pad.start;
    accumulator+=Math.max(0,Math.min(.1,(now-previous)/1000));
    previous=now;
    while (mode==='running' && accumulator>=tick) {
      accumulator-=tick;
      const wasBoosting = s.boosting;
      const rotating=s.mode==='rotation' && s.time<60;
      step(s,crewCommands(s,inputs(pad),connected,settings.bots,edges),tick);
      edges={};wireKey=sabotage=undefined;risk=spare=false;
      if(rotating && s.time>=60) setMode('paused');
      music(s,settings.music);
      if (!wasBoosting && s.boosting) sounds.play('boost');
      taps=0;
      route=emergency=false;
      select=undefined;
      feedback();
    }
    render(mode,s,mode==='menu'?now/1000:s.time,pads,effects,settings);
    frame=requestAnimationFrame(draw);
  }
  restart();
  frame=requestAnimationFrame(draw);
  return {
    restart,
    unmount() {
      cancelAnimationFrame(frame);
      sounds.stop();
      render.dispose();
      listeners.abort();
      root.remove();
    }
  };
}
