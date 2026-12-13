// At 60 samples per second, hold 2.5 seconds of poses, never video or user input.
const capacity = 150;
export function createReplay() {
  let frames = [], head = 0;
  return {
    get length() { return frames.length; },
    reset() { frames = []; head = 0; },
    record(g, time, effects) {
      const game = {
        tick:g.tick, round:g.round, stage:g.stage, time:g.time, wins:[...g.wins],
        item:g.item && {...g.item}, players:g.players.map(p=>({...p}))
      };
      // Effect records are immutable. Only their list changes between ticks.
      frames[head] = {game, time, effects:[...effects]};
      head = (head + 1) % capacity;
    },
    at(i) {
      if (i < 0 || i >= frames.length) return;
      return frames[(head + capacity - frames.length + i) % capacity];
    }
  };
}

// Keep the whole exchange in frame. Clamp the crop to the illustrated backdrop.
export function replayCamera(g, layout, width, height) {
  const shown = g.players.filter(p=>p.lostAt==null || g.tick-p.lostAt<40);
  if(!shown.length) return {zoom:1,x:0,y:0};
  const {x,y,s}=layout;
  const xs=shown.map(p=>x+s*p.x);
  const ys=shown.map(p=>y+s*(p.y*.55-p.z));
  const left=Math.min(...xs)-s*105, right=Math.max(...xs)+s*105;
  const top=Math.min(...ys)-s*212, bottom=Math.max(...ys)+s*43;
  const zoom=Math.max(1,Math.min(1.45,width/(right-left),height*.77/(bottom-top)));
  const offset=(size,min,max)=>Math.min(0,Math.max(size*(1-zoom),(size-(min+max)*zoom)/2));
  return { zoom, x:offset(width,left,right), y:offset(height,top,bottom) };
}
