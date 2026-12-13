// Preserve an occupied slot if the other controller disappears mid-flight.
export function assignPads(previous, pads) {
  const ids = pads.filter(p => p && p.connected !== false).map(p => p.index);
  const slots = [0, 1].map(i => ids.includes(previous[i]) ? previous[i] : null);
  const available = ids.filter(id => !slots.includes(id));
  return slots.map(id => id ?? available.shift() ?? null);
}

export function seatPads(slots,bots) {
  if(bots[0] && !bots[1] && slots[1]==null) return [null,slots[0]];
  return slots;
}

function stick(pad, axis) {
  const x = pad?.axes[axis] || 0, y = pad?.axes[axis + 1] || 0;
  const length = Math.hypot(x, y);
  if (length <= .18) return { x: 0, y: 0 };
  const k = Math.min(1, (length - .18) / .82) / length;
  return { x: x*k, y: y*k, angle: Math.atan2(y, x) };
}

function down(pad, index) {
  const b = pad?.buttons[index];
  return Boolean(b?.pressed || b?.value > .18);
}

export function readPads(pilot, gunner) {
  const { x, y } = stick(pilot, 0);
  return {
    x, y, heading: stick(pilot, 2).angle,
    boost: down(pilot, 6) || down(pilot, 7),
    aim: stick(gunner, 2).angle,
    fire: down(gunner, 0) || down(gunner, 7),
    missile: down(gunner, 1) || down(gunner, 6),
    start: down(pilot, 9) || down(gunner, 9)
  };
}

export function menuInput(mode, slots, pressed) {
  const seat=slots.findIndex(id=>id!=null);
  if(seat<0) return;
  if(mode==='menu') {
    if(pressed(seat,14)) return 'prev';
    if(pressed(seat,15)) return 'next';
    if(pressed(seat,0)) return 'launch';
  } else if(mode==='upgrade') {
    for(let i=0;i<3;i++) if(pressed(seat,i)) return 'pick'+i;
  }
}
