// Three.js r170. World units match the flight simulation. Z points at the camera.
import * as T from './vendor/three.module.min.js';
import { makeSky } from './art.js';

const pearl=0xe3edff, navy=0x203153, steel=0x697fa7, orange=0xff5837;
const aqua=0x21f6ff, amber=0xffbc35, violet=0xa262ff, red=0xff325c;

export function createSpace(canvas) {
  const context=canvas.getContext('webgl2',{alpha:false,antialias:true,powerPreference:'high-performance'});
  if (!context) return null;
  const renderer=new T.WebGLRenderer({canvas,context,antialias:true,alpha:false});
  renderer.setSize(1536,864,false);
  const scene=new T.Scene();
  const camera=new T.OrthographicCamera(0,1280,720,0,1,2200);
  camera.position.z=1100;
  const sky=new T.CanvasTexture(makeSky('stars'));
  sky.colorSpace=T.SRGBColorSpace;
  scene.background=sky;
  const geometries=new Map(), materials=new Map(), textures=[sky];
  const geo=(name,create)=>{
    if(!geometries.has(name)) geometries.set(name,create());
    return geometries.get(name);
  };
  const group=parent=>{const g=new T.Group();parent.add(g);return g;};
  function mesh(parent,shape,color,x,y,z,sx,sy,sz,lit=true) {
    const key=color+':'+lit;
    if(!materials.has(key)) materials.set(key,lit?
      new T.MeshStandardMaterial({color,roughness:.47,metalness:.23}):
      new T.MeshBasicMaterial({color}));
    const m=new T.Mesh(shape,materials.get(key));
    m.position.set(x,y,z); m.scale.set(sx,sy,sz);
    parent.add(m);
    return m;
  }
  const sphere=geo('sphere',()=>new T.SphereGeometry(1,20,14));
  const cube=geo('box',()=>new T.BoxGeometry());
  const torus=geo('ring',()=>new T.TorusGeometry(1,.062,6,44));
  const gem=geo('gem',()=>new T.IcosahedronGeometry(1,0));
  const stone=geo('rock',()=>new T.DodecahedronGeometry(1,0));
  const ball=(g,col,x,y,z,a,b=a,d=a,lit=true)=>mesh(g,sphere,col,x,y,z,a,b,d,lit);
  const block=(g,col,x,y,z,a,b,d,lit=true)=>mesh(g,cube,col,x,y,z,a,b,d,lit);
  const hoop=(g,col,x,y,z,r,lit=true)=>mesh(g,torus,col,x,y,z,r,r,r,lit);
  function tube(g,col,x,y,z,r1,r2,len,lit=true) {
    const cyl=geo('tube'+r1+'/'+r2,()=>new T.CylinderGeometry(r1,r2,1,20));
    const m=mesh(g,cyl,col,x,y,z,1,len,1,lit);
    m.rotation.z=-Math.PI/2;
    return m;
  }
  function fin(g,name,col,pts,z,depth) {
    const shape=geo(name,()=>{
      const path=new T.Shape(pts.map(([x,y])=>new T.Vector2(x,y)));
      return new T.ExtrudeGeometry(path,{depth,bevelSize:.5,bevelThickness:.6,bevelSegments:1});
    });
    return mesh(g,shape,col,0,0,z,1,1,1);
  }
  const glowCanvas=document.createElement('canvas');
  glowCanvas.width=glowCanvas.height=96;
  const gc=glowCanvas.getContext('2d'), gradient=gc.createRadialGradient(48,48,0,48,48,48);
  gradient.addColorStop(0,'#ffffffff');gradient.addColorStop(.24,'#ffffff70');gradient.addColorStop(1,'#ffffff00');
  gc.fillStyle=gradient;gc.fillRect(0,0,96,96);
  const glowMap=new T.CanvasTexture(glowCanvas);
  textures.push(glowMap);
  function halo(g,color,x,y,z,w,h=w) {
    const key='glow'+color;
    if(!materials.has(key)) materials.set(key,new T.SpriteMaterial({map:glowMap,color,transparent:true,
      blending:T.AdditiveBlending,depthWrite:false,opacity:.85}));
    const sprite=new T.Sprite(materials.get(key));
    sprite.position.set(x,y,z);sprite.scale.set(w,h,1);
    g.add(sprite);
    return sprite;
  }

  function courier() {
    const g=group(scene), hull=group(g), engines=[];
    // Paired bent wings, engine bells, inspection covers and running lights.
    for (const sign of [-1,1]) {
      const wing=group(hull);
      wing.scale.y=sign;
      fin(wing,'wing',pearl,[[16,5],[-9,26],[-23,28],[-13,8]],-2,3.6);
      fin(wing,'line',orange,[[4,14],[-10,26],[-16,27],[-3,14]],2,1);
      fin(wing,'edge',navy,[[-9,26],[-24,29],[-21,25],[-6,23]],-.8,3);
      block(wing,aqua,-16,27,3,6,.9,.7,false);
      tube(wing,navy,-14,14,2,5,5.5,22);
      tube(wing,pearl,-10,14,2,4,5.8,16);
      tube(wing,orange,-18,14,2,5.9,5.8,4);
      tube(wing,steel,-22,14,2,5,6,4);
      tube(wing,navy,-25,14,2,5.8,5,3);
      tube(wing,aqua,-27,14,2,4.3,4.3,1,false);
      const flame=group(wing);
      flame.position.set(-27,14,2);
      tube(flame,0x00bcff,-8,0,0,3.5,.1,16,false);
      tube(flame,0xe0ffff,-5,0,.6,3,.1,10,false);
      halo(flame,aqua,-6,0,1,30,17);
      engines.push(flame);
      for(let i=0;i<3;i++) block(wing,navy,-14+i*2.6,14,7.55,1.2,4,.38);
      block(wing,orange,4,9,4,15,2.5,3).rotation.z=-.15;
    }
    ball(hull,navy,-3,0,0,29,12,10);
    tube(hull,steel,-22,0,0,11,9,6);
    tube(hull,orange,-18,0,0,12.3,11.8,3);
    tube(hull,pearl,-6,0,0,12,12,21);
    tube(hull,pearl,15,0,0,5,12,21);
    tube(hull,orange,26,0,0,3,6,6);
    ball(hull,steel,29,0,0,3.8,3.1,3.1);
    fin(hull,'rudder',orange,[[-23,5],[-30,21],[-24,21],[-9,6]],-1,2).rotation.x=Math.PI/2;
    ball(hull,navy,3,0,9,14,8,5.8);
    ball(hull,0x04759e,4,0,10,12.7,7.3,6.5);
    ball(hull,0x49eaff,3,-2,14,9,4,2.9);
    for(const x of [-4,3,10]) {
      ball(hull,navy,x,-10,5,3.1,2.5,3.2);
      ball(hull,aqua,x,-11.4,5.4,2.1,1.6,2.15,false);
    }
    for (const x of [-11,-8,-5]) block(hull,navy,x,1,12,1.4,7,.8);
    block(hull,orange,16,0,8,7,3,1).rotation.y=.31;
    const gun=group(g);
    gun.position.z=17;
    tube(gun,navy,13,0,0,2,2,28);
    tube(gun,amber,25,0,0,2.8,2.8,6);
    ball(gun,steel,0,0,0,6);
    ball(gun,amber,0,0,3,4,4,2,false);
    return {g,hull,gun,engines};
  }

  function tentacle(arm) {
    let joint=arm;
    joint.position.set(32*Math.cos(arm.rotation.z),32*Math.sin(arm.rotation.z),0);
    const chain=[];
    for(let j=0;j<8;j++){
      const next=group(joint);
      next.position.x=10-j*.48;
      const r=11-j*1.12;
      ball(next,j%2?0x603cb4:0xc680ff,0,0,0,r,r*.87,r);
      if(j%2===0)ball(next,0xff9ff8,0,0,r,2.2,2.2,1.2,false);
      chain.push(next);joint=next;
    }
    return chain;
  }

  function adversary(kind) {
    const g=group(scene);
    const boss=['kraken','warden','ai'].includes(kind);
    const color=({kraken:violet,warden:amber,ai:0x4af5d0,leech:0x60ff81,rammer:amber,
      blink:0x60b2ff,carrier:orange,mirror:0x9ee7ff,boarder:0xff7840,jammer:violet,sentry:0xf75dff})[kind]||red;
    const size=boss?43:kind==='carrier'?20:kind==='swarm'?8:13;
    const arms=[];
    if(boss) {
      for(let i=0;i<8;i++) {
        const arm=group(g);arm.rotation.z=i*Math.PI/4;
        if(kind==='kraken') {
          arms.push(tentacle(arm));
        } else {
          const length=kind==='ai'?29:i%2?22:42;
          block(arm,steel,42,0,0,length,15,13).rotation.z=.28;
          block(arm,color,44,0,6,length-6,10,5).rotation.z=.28;
          block(arm,navy,57,0,3,6,14,12);
          block(arm,color,59,0,9,3,10,2,false);
        }
      }
      if(kind==='ai') {
        for(let i=0;i<3;i++)hoop(g,color,0,0,0,64+i*6,false).rotation.x=i*.49;
      }
    } else {
      for(const side of [-1,1]){
        const wing=group(g); wing.scale.y=side;
        fin(wing,'enemyWing',color,[[-13,5],[-16,17],[15,20],[3,10]],-3,5);
        block(wing,navy,-5,14,3,11,3,2);
        if(kind==='sentry'||kind==='carrier') tube(wing,steel,12,12,2,2,3,19);
      }
      if(kind==='rammer')tube(g,amber,18,0,0,0,10,21);
      if(kind==='mirror'||kind==='jammer')hoop(g,color,0,0,5,21,false);
      if(kind==='swarm')g.scale.setScalar(.65);
    }
    mesh(g,boss?sphere:gem,navy,0,0,0,size,size,size*.69);
    hoop(g,color,0,0,size*.37,size*.89);
    ball(g,color,0,0,size*.4,size*.75,size*.75,size*.45);
    ball(g,0x130f2a,size*.12,0,size*.65,size*.52,size*.53,size*.36);
    ball(g,color,size*.28,0,size*.95,size*.29,size*.28,size*.16,false);
    ball(g,0xffffff,size*.33,size*.09,size*1.1,size*.09);
    halo(g,color,0,0,size*1.2,size*2.2);
    return {g,arms};
  }

  scene.add(new T.HemisphereLight(0xcdeaff,0x8671f2,1.75));
  const key=new T.DirectionalLight(0xffefd6,3.2);
  key.position.set(-260,800,690);scene.add(key);
  const rim=new T.DirectionalLight(0x69daff,3.6);
  rim.position.set(370,-540,-270);scene.add(rim);
  const flash=new T.PointLight(0xff935c,0,280,1.5);scene.add(flash);
  const ship=courier();
  const planet=group(scene);
  const globe=ball(planet,0xffffff,0,0,0,1);
  const map=document.createElement('canvas');map.width=512;map.height=256;
  const pen=map.getContext('2d');
  for(let j=0;j<256;j++) {
    pen.fillStyle='hsl('+(7+Math.cos(j*.107)*12)+' 77% '+(51+12*Math.sin(j*.17)+7*Math.cos(j*.64))+'%)';
    pen.fillRect(0,j,512,1);
  }
  const bands=new T.CanvasTexture(map);bands.colorSpace=T.SRGBColorSpace;textures.push(bands);
  const gas=new T.MeshStandardMaterial({map:bands,roughness:.95});materials.set('gas',gas);
  globe.material=gas;
  const rings=group(planet);rings.rotation.x=1.25;
  for(const [r,w,color] of [[1.31,.025,pearl],[1.37,.14,0xfeb586],[1.55,.045,0xff9765],[1.7,.015,pearl]]) {
    const arc=mesh(rings,geo('planet'+r,()=>new T.RingGeometry(r,r+w,128)),color,0,0,0,1,1,1);
    arc.material.side=T.DoubleSide;
  }
  const asteroids=group(scene);
  for(let j=0;j<18;j++) {
    const size=5+(j*29)%32;
    mesh(asteroids,stone,j%2?0x494879:0x35345c,(j*401)%1320,0,-120-j,size,size*.79,size*.84);
  }
  const pool=new Map();
  function item(kind,build) {
    if(!pool.has(kind)) pool.set(kind,{items:[],used:0});
    const bin=pool.get(kind);
    const index=bin.used++;
    if(!bin.items[index])bin.items.push(build());
    const obj=bin.items[index];
    obj.g.visible=true;
    return obj;
  }
  function draw(s,t,menu,effects,paint=0) {
    if(context.isContextLost()) return false;
    for(const bin of pool.values()) bin.used=0;
    const p=s.ship;
    planet.position.set(menu?1100:790,menu?643:567,-490);
    planet.rotation.z=.28+Math.sin(t*.04)*.08;
    planet.scale.setScalar(menu?148:118);
    const tint=[0x776589,0x518298,0x976579,0x695296,0x428884][s.sector]||0x776589;
    gas.color.setHex(menu?0xffe7da:tint);
    asteroids.children.forEach((a,i)=>{
      a.position.y=menu?270+(i*113)%565:((i*271+80+t*(1+i%5))%860)-80;
      a.position.x=(i*401+80+Math.sin(t*.04+i)*30)%1320;
      a.rotation.set(t*.08+i,i+t*.13,i*.43);
      a.visible=menu?a.position.x>570:a.position.x<105||a.position.x>824||a.position.y<47;
    });
    const {g,hull,gun,engines}=ship;
    g.position.set(menu?935:p.x,menu?466+Math.sin(t*1.45)*10:632-p.y,0);
    g.scale.setScalar(menu?6.8:1.05);
    g.rotation.z=menu?.235+.055*Math.sin(t*.7):-p.heading;
    hull.rotation.x=menu?-.86+Math.sin(t*.94)*.15:clampRoll(p);
    hull.rotation.y=menu?-.21+.1*Math.sin(t*.7):.09*Math.sin(t*2);
    gun.visible=!menu;gun.rotation.z=p.heading-p.aim;
    engines.forEach((e,i)=>{
      e.visible=menu||s.health[2]>=50||(s.health[2]>0 && i===s.sector%2);
      e.scale.x=(menu?1.5:s.boosting?2.8:1)+.13*Math.sin(t*21+i);
    });
    if(g.userData.paint!==paint) {
      const accent=[orange,0x16c2ae,0xa963ff][paint];
      hull.traverse(o=>{
        if(o.isMesh && o.material===materials.get(orange+':true')) o.userData.livery=true;
        if(o.userData.livery){
          const id='livery'+paint;
          if(!materials.has(id))materials.set(id,new T.MeshStandardMaterial({color:accent,metalness:.28,roughness:.4}));
          o.material=materials.get(id);
        }
      });
      g.userData.paint=paint;
    }
    flash.intensity=0;
    if(!menu) {
      for(const e of s.enemies) {
        const model=item(e.kind,()=>adversary(e.kind));
        model.g.position.set(e.x,632-e.y,0);
        model.g.rotation.z=-(e.boss||e.kind==='rammer'?e.angle:Math.atan2(p.y-e.y,p.x-e.x));
        model.g.rotation.x=.2*Math.sin(t*3+e.x*.01);
        model.arms.forEach((arm,i)=>arm.forEach((joint,j)=>{
          joint.rotation.z=.27*Math.sin(t*3+i*1.8-j*.61);
          joint.rotation.y=.15*Math.cos(t*2-i+j*.72);
        }));
      }
      for(const r of s.rocks) {
        const rock=item('rock',()=>({g:mesh(scene,stone,0xb46848,0,0,0,1,1,1)})).g;
        const f=Math.min(1,r.delay/1.65);
        rock.position.set(r.x-112*f,632-r.y+146*f,62);
        rock.scale.setScalar(42-22*f);
        rock.rotation.set(t*1.5,t,t*.58);
      }
      const fx=effects.find(f=>['boom','impact','collapse','blast','hit'].includes(f.type));
      if(fx) {
        flash.position.set(fx.x,632-fx.y,70);
        flash.intensity=5200*(1-fx.age);
      }
    }
    for(const bin of pool.values()) {
      for(let i=bin.used;i<bin.items.length;i++)bin.items[i].g.visible=false;
    }
    renderer.render(scene,camera);
    return true;
  }
  function dispose() {
    for(const list of [geometries.values(),materials.values(),textures])for(const resource of list)resource.dispose();
    scene.clear();
    renderer.dispose();
    renderer.forceContextLoss();
  }
  return {draw,dispose};
}

function clampRoll(p) {
  return Math.max(-.56,Math.min(.56,(p.vx*Math.sin(p.heading)-p.vy*Math.cos(p.heading))*.0018));
}
