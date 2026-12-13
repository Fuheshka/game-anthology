// Presentation only. Network snapshots can replace a player object every frame.
export function pose(previous,p,time,initialFace=1) {
  const continuous = previous && time-previous.time < .25 &&
    Math.hypot(p.x-previous.x,p.y-previous.y)<96;
  const last = continuous ? previous : null;
  const dt = last ? time-last.time : 0;
  const face = Math.abs(p.vx)>12 ? Math.sign(p.vx) : last?.face ?? initialFace;
  const distance = last && p.grounded ? Math.abs(p.x-last.x) : 0;
  const phase = ((last?.phase ?? 0)+distance/7)%(Math.PI*2);
  const swing = Math.sin(phase)*Math.min(1,Math.abs(p.vx)/95);
  const air = p.grounded ? 0 : Math.tanh(p.vy/290);
  const impact = p.grounded && last?.air>0 ? last.air :
    Math.max(0,(last?.impact ?? 0)-dt*6);
  return {x:p.x,y:p.y,time,face,phase,swing,air,impact};
}
