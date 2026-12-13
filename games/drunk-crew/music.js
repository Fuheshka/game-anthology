// Two synchronized layers. The bass line stays quiet until a flagship arrives.
export function soundtrack(audio) {
  let lastBeat=-1;
  const notes=[0,7,12,15,10,7,3,7,0,7,14,15,10,7,5,3];
  return (s,enabled)=>{
    const beat=Math.floor(s.time*4);
    if(lastBeat===beat) return;
    lastBeat=beat;
    if(!enabled||audio.isMuted())return;
    const intense=s.enemies.some(e=>e.boss);
    const root=[110,98,130.81,82.41,123.47][s.sector];
    if(beat%2===0||intense) audio.playTone(root*2**(notes[beat%16]/12),
      {type:'triangle',gain:.033,duration:.28});
    if(beat%4===0) audio.playTone(root*.5,{type:'sine',duration:.56,gain:.065});
    if(intense&&beat%2===0) audio.playTone(140,{slideTo:38,type:'sine',duration:.15,gain:.085});
  };
}
