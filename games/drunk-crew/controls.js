import { engineerInput, gunnerInput, pilotInput, rolesAt } from './voyage.js';

const botInputs=[pilotInput,gunnerInput,engineerInput];
const pressed=(pad,key)=>Boolean(pad?.buttons[key]?.pressed);

// Input seats stay fixed. Rotation changes which job is assigned to each seat.
export function crewCommands(s,manual,pads,bots,edges) {
  const order=rolesAt(s);
  const output={};
  order.forEach((seat,job)=>{
    if(bots[seat]) return Object.assign(output,botInputs[job](s));
    if(seat===job) {
      if(job===0) Object.assign(output,{x:manual.x,y:manual.y,heading:manual.heading,boost:manual.boost,tractor:manual.tractor});
      if(job===1) Object.assign(output,{aim:manual.aim,assist:manual.assist,fire:manual.fire,
        missile:manual.missile,flak:manual.flak,charge:manual.charge});
      if(job===2) Object.assign(output,{walkX:manual.walkX,walkY:manual.walkY,select:manual.select,
        repair:manual.repair,emergency:manual.emergency,route:manual.route,wireKey:manual.wireKey,risk:manual.risk,spare:manual.spare});
    } else if(job===0) {
      Object.assign(output,{x:manual.walkX,y:manual.walkY,boost:manual.repair,tractor:manual.tractor,
        heading:manual.walkX||manual.walkY?Math.atan2(manual.walkY,manual.walkX):undefined});
    } else if(job===1) {
      const x=manual.x,y=manual.y;
      Object.assign(output,{aim:manual.heading??(x||y?Math.atan2(y,x):undefined),
        assist:true,fire:pressed(pads[0],0)||manual.pilotFire,missile:pressed(pads[0],1)||manual.pilotMissile,
        flak:pressed(pads[0],2),charge:pressed(pads[0],3)});
    } else {
      const g=pads[1];
      const walk=axis=>Math.abs(g?.axes[axis])>.2?g.axes[axis]:0;
      Object.assign(output,{walkX:walk(0),walkY:walk(1),select:manual.select??edges.station,
        repair:pressed(g,0)||manual.mouseFire,emergency:edges.patch||manual.rightTap||manual.emergency,
        route:edges.power||manual.route,spare:edges.spare||manual.spare});
    }
  });
  if(s.mode==='traitor')output.sabotage=manual.sabotage;
  return output;
}

export function rumble(pad,heavy) {
  const actuator=pad?.vibrationActuator;
  if(!actuator?.playEffect) return;
  try {
    actuator.playEffect('dual-rumble',{duration:heavy?155:65,strongMagnitude:heavy?.65:.14,
      weakMagnitude:heavy?.33:.22,startDelay:0})?.catch(()=>{});
  } catch { /* Some browsers expose a read-only actuator. */ }
}
