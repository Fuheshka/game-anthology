import { createCrewSounds } from './sounds.js';
import { createRun, step, wave } from './logic.js';
import { assignPads, readPads } from './input.js';
import { createRenderer } from './render.js';

const keys = new Set(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','ShiftLeft','ShiftRight',
  'KeyW','KeyA','KeyS','KeyD','KeyE','Space','Digit1','Digit2','Digit3','Digit4','Enter','KeyP','KeyR']);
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
        height:9%; left:4.9%; top:54.4%; display:flex; align-items:center;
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
    </style>
    <canvas width="1920" height="1080"></canvas>
    <button type="button"></button>`;
  container.appendChild(root);
  const canvas = root.querySelector('canvas');
  const button = root.querySelector('button');
  const render = createRenderer(canvas,ru);
  const sounds = createCrewSounds(api.audio);
  let muted = api.audio.isMuted();
  const held = new Set();
  const listeners = new AbortController();
  const on = (target,event,fn) => target.addEventListener(event,fn,{signal:listeners.signal});
  const status = ru
    ? { menu:'3 игрока · 1 экран', running:'Волна', paused:'Пауза', won:'Прыжок удался', lost:'Корабль потерян' }
    : { menu:'3 players · local', running:'Wave', paused:'Paused', won:'Jump complete', lost:'Ship lost' };
  const buttons = ru
    ? { menu:'Взлетаем', running:'Пауза', paused:'Продолжить', won:'Ещё рейс', lost:'Ещё рейс' }
    : { menu:'Launch', running:'Pause', paused:'Resume', won:'Fly again', lost:'Try again' };
  let mode, s, pads=[], startHeld=false, effects=[], lastScore, lastWave;
  let mouse, buttonsDown=0, taps=0, select, emergency=false;
  let frame, previous=performance.now(), accumulator=0;

  function clearInput() {
    held.clear();
    mouse = select = undefined;
    buttonsDown = taps = 0;
    emergency = false;
  }

  function setMode(next) {
    clearInput();
    sounds.stop();
    mode = next;
    accumulator = 0;
    previous = performance.now();
    const playing = mode==='running';
    canvas.style.cursor = playing ? 'crosshair' : 'default';
    canvas.setAttribute('aria-label', (ru?'Пьяный экипаж. ':'Drunk Crew. ')+status[mode]);
    button.className = playing ? 'pause' : mode==='menu' ? '' : 'centered';
    button.setAttribute('aria-label',buttons[mode]);
    button.innerHTML = playing ? 'Ⅱ' : '<span>▶</span>'+buttons[mode]+'<kbd>Enter</kbd>';
    lastScore = s.score;
    lastWave = wave(s);
    api.setHud({ scoreValue:lastScore, statusText:status[mode]+(playing?' '+lastWave+'/3':'') });
  }

  function restart() {
    s = createRun(Math.floor(Math.random()*4294967296));
    effects = [];
    setMode('menu');
  }

  function toggle() {
    if (mode==='running') setMode('paused');
    else {
      if (s.result) restart();
      setMode('running');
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
    if (e.code==='Enter' && mode!=='running') return toggle();
    if (e.code==='KeyP' && (mode==='running'||mode==='paused')) return toggle();
    if (mode!=='running') return;
    held.add(e.code);
    if (e.code.startsWith('Digit')) select=Number(e.code.at(-1))-1;
    if (e.code==='Space') emergency=true;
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
      aim:pad.aim ?? (pads[1]==null || fire || missile ? aim : undefined),
      fire:fire||pad.fire, missile:missile||pad.missile,
      walkX:axis('KeyD','KeyA'), walkY:axis('KeyS','KeyW'),
      repair:held.has('KeyE'), select, emergency
    };
  }

  function feedback() {
    for (const fx of effects) fx.age+=tick*3;
    effects=effects.filter(fx=>fx.age<1);
    for (const event of s.events) {
      if (event.x!=null) effects.push({...event,age:0});
      sounds.play(event.type);
    }
    if (s.result) {
      api.submitScore(s.score);
      setMode(s.result);
      sounds.play(s.result);
    } else if (lastScore!==s.score || lastWave!==wave(s)) {
      lastScore=s.score;
      lastWave=wave(s);
      api.setHud({scoreValue:s.score,statusText:status.running+' '+lastWave+'/3'});
    }
  }

  function draw(now) {
    if (!muted && api.audio.isMuted()) sounds.stop();
    muted = api.audio.isMuted();
    let devices;
    try { devices = Array.from(navigator.getGamepads?.() ?? []); }
    catch { devices = []; } // Some embedding policies disable the Gamepad API.
    const slots = assignPads(pads,devices);
    if (pads.some((id,i)=>id!=null && id!==slots[i])) pause();
    pads=slots;
    const pad=readPads(...pads.map(id=>devices.find(p=>p?.index===id)));
    if (pad.start && !startHeld && document.hasFocus()) toggle();
    startHeld=pad.start;
    accumulator+=Math.max(0,Math.min(.1,(now-previous)/1000));
    previous=now;
    while (mode==='running' && accumulator>=tick) {
      accumulator-=tick;
      const wasBoosting = s.boosting;
      step(s,inputs(pad),tick);
      if (!wasBoosting && s.boosting) sounds.play('boost');
      taps=0;
      emergency=false;
      select=undefined;
      feedback();
    }
    render(mode,s,mode==='menu'?now/1000:s.time,pads,effects);
    frame=requestAnimationFrame(draw);
  }
  restart();
  frame=requestAnimationFrame(draw);
  return {
    restart,
    unmount() {
      cancelAnimationFrame(frame);
      sounds.stop();
      listeners.abort();
      root.remove();
    }
  };
}
