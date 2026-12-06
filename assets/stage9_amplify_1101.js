"use strict";
/* Stage 9 regular aircraft use continuous world-space sorties, with authored
   headings, measured weapon sockets and the shared combat mixer. */
const S911_ORB_FRAME=2;
const S911_SOLID_JETS=new Set(['kami','jumper','comet','skimmer','echo']);
const S911={base:{spawn:spawnEnemy,draw:drawEnemy,model:r46Model,shield:drawEnemyShieldLayer,
 entry:enemyEntrySweep,frenzy:enemyFrenzyTick,route:eb11OwnsRoute,beginAI:ai27Begin,endAI:ai27End,
 shotPass:carrierAssaultShotPass111,early:ovSonicProjectileDraw,final:drawCombatFinalProjectile,
 element:enemyOrdnanceElement,break:ordnanceBreak1002,effects:updateEffects,flashes:drawNavalFlashes,intercept:enemyOrdnanceCanIntercept,kill:killEnemy,load:stageLoadBegin,begin:beginStage},
 serial:0,events:[],fx:[],hazards:new Set(),splashes:[],heavy:null,
 defs:{kami:{},comet:{pink:true},beacon:{shield:38},spinner:{},jumper:{},
 beamship:{shield:42},skimmer:{},ringlaser:{},gate:{},gleech:{},prismbeam:{shield:42},
 echo:{},singularity:{},prismorb:{shield:32},minelayer:{},harrier:{hp:260},
 manta:{pink:true},tidal:{},current:{hp:210}},
 aliases:{s9comet:'comet',s9beacon:'beacon',s9gateturret:'gate',wskim:'skimmer',gleech:'gleech',echof:'echo',pmine:'minelayer',vmanta:'manta',tsplit:'tidal',cbreak:'current',s9singularity:'singularity'}};
for(const B of Object.values(S911_ART.banks))XART._src[B.key]=B.path;
function s911Model(type,opt){return S911.aliases[type]||(type==='s9interceptor'?(opt._s9Role==='jumper'?'jumper':'kami'):type==='s9ring'?(opt._s9Role==='laser'?'ringlaser':'spinner'):type==='s9gunship'?(opt._s9Role==='laser'?'harrier':'beamship'):type==='s9prism'?(opt._s9Role==='orb'?'prismorb':'prismbeam'):null);}
function s911Keys(){return [...new Set(Object.values(S911_ART.banks).map(b=>b.key))];}
function s911M(e){return S911_ART.models[e?._s911?.model];}
function s911Live(e){return !!e&&!e.dead&&e.hp>0&&e._dyingT==null;}
function s911Rank(){return ['furious','insanity'].includes(diffKey)?2:diffKey==='hard'?1:0;}
function s911Log(e,event,data={}){S911.events.push({id:e?._s911?.id,type:e?.type,event,t:efxClock,...data});if(S911.events.length>2000)S911.events.shift();}
function s911Angle(a){return Math.PI/2+v31Dir(a,32)*TAU/32;}
function s911Phase(e,phase){Object.assign(e._s911,{phase,t:0,beat:0,round:0});s911Log(e,phase,{attack:e._s911.attack});}
function s911Point(e,p,a=null){const A=e._s911,M=s911M(e),k=M.span/256,r=s911Angle(a??A.head)-Math.PI/2,x=(p[0]-128)*k,y=(p[1]-128)*k;return{x:e.x+x*Math.cos(r)-y*Math.sin(r),y:e.y+x*Math.sin(r)+y*Math.cos(r),angle:s911Angle(a??A.head)};}
function s911PartFrame(e,m){const A=e._s911;if(!m.bores)return 0;if(A.phase==='tell')return A.t<.45?Math.min(7,Math.floor(A.t/.45*8)):8;if(A.phase==='beam'||efxClock-(A.fired[m.index]??-99)<.12)return 9;return A.phase==='leave'&&A.t<.25?10:0;}
function s911Part(e,i){
 const A=e._s911,M=s911M(e),m=M.modules[i],mount=s911Point(e,m.mount);
 const base=m.baseAngle??Math.PI/2,aim=s911Angle(A.angles[i]??A.head+base-Math.PI/2);
 const fixed=S911_SOLID_JETS.has(A.model);
 const pose=s911Angle(fixed?A.head:aim-base+Math.PI/2),r=pose-Math.PI/2;
 const k=M.span/256,f=fixed?0:s911PartFrame(e,m),v=m.bores?.[f]||m.muzzle;
 const barrel=base+r,recoil=!fixed&&efxClock-(A.fired[i]??-99)<.09?1.6:0;
 const c=Math.cos(r),s=Math.sin(r),x=mount.x-Math.cos(barrel)*recoil,y=mount.y-Math.sin(barrel)*recoil;
 return{x,y,angle:barrel,pose,f,tip:{x:x+(v[0]*c-v[1]*s)*k,y:y+(v[0]*s+v[1]*c)*k,
  angle:fixed?aim:barrel,index:i}};
}
function s911Pose(e){const A=e._s911;if(A.model!=='current')return 0;if(A.phase==='recover'&&efxClock<(A.holdUntil||0))return A.holdPose;if(A.phase==='flight')return A.t<.22?5:6;if(A.phase==='tell')return A.attack==='tidal-waves'?1:A.attack==='grenades'?2:4;if(A.phase==='fire')return A.attack==='grenades'?3:1;return 0;}
function s911Guns(e){const M=s911M(e),A=e._s911;if(A.model==='current'){const f=s911Pose(e);return M.poseGuns[f].map((p,i)=>({...s911Point(e,p,Math.PI/2),angle:A.head,index:i}));}return M.modules.length?M.modules.map((_,i)=>s911Part(e,i).tip):(M.guns.length?M.guns:[M.core]).map((p,i)=>({...s911Point(e,p),index:i}));}
spawnEnemy=function(type,x,y,opt={}){if(run.stage!==9||run._gp4StageX)return S911.base.spawn.apply(this,arguments);const name=s911Model(type,opt);if(!name)return S911.base.spawn.apply(this,arguments);const e=S911.base.spawn.apply(this,arguments);if(!e)return e;const M=S911_ART.models[name],D=S911.defs[name];for(const k of Object.keys(e))if(k.startsWith('_'))delete e[k];
 Object.assign(e,{type,art:M.bank.key,pattern:'s9refit',ground:false,shoots:false,armed:false,fk:null,fireCd:999,_fcd:999,vx:0,vy:0,spin:0,_noSep:true,w:M.span*.90,h:M.span*.94,_drawW:M.span,_drawH:M.span,_stagger:opt._stagger||0});
 if(D.hp)e.hp=Math.ceil(difficultyHealthBaseline15(D.hp,D.hp*[1,1.24,1.5][s911Rank()])*(coopActive()?1.5:1));e.maxhp=e._maxhp=e.hp;
 e._s911={id:++S911.serial,model:name,phase:'entry',head:Math.PI/2,t:0,age:0,beat:0,round:0,cycle:0,angles:[],fired:[],beams:[],lanes:[],
 approachX:x};
 if(name==='current'){e._noBodyContact=true;e.w=M.extent[0]*M.span/256+10;e.h=M.extent[1]*M.span/256+10;}
 if(D.shield)enemyShieldEquip(e,'bubble_ice',Math.ceil(D.shield*DIFF.eHp),{once:true,regen:.025});s911Log(e,'spawn',{model:name,hp:e.hp,shield:e._esh?.max||0});return e;};
r46Model=function(e){return e?._s911?null:S911.base.model.apply(this,arguments);};
enemyEntrySweep=function(e){if(!e?._s911)return S911.base.entry.apply(this,arguments);};
enemyFrenzyTick=function(e){if(!e?._s911)return S911.base.frenzy.apply(this,arguments);};
eb11OwnsRoute=function(e){return !!e?._s911||S911.base.route.apply(this,arguments);};
ai27Begin=function(e){if(!e?._s911)return S911.base.beginAI.apply(this,arguments);const old=ai27Context;ai27Context=null;return old;};
ai27End=function(e,old){if(!e?._s911)return S911.base.endAI.apply(this,arguments);ai27Context=old;};
drawEnemyShieldLayer=function(e){if(!e?._s911)return S911.base.shield.apply(this,arguments);};
function s911Mounts(e,dt){
 const A=e._s911,M=s911M(e),P=S911_SORTIES[A.model];
 for(let i=0;i<M.modules.length;i++){
  const m=M.modules[i],rest=A.head+(m.baseAngle??Math.PI/2)-Math.PI/2;
  m.index=i;
  if(P.rays||S911_SOLID_JETS.has(A.model)){A.angles[i]=rest;continue;}
  const p=s911Point(e,m.mount),want=Math.atan2(A.target.y-p.y,A.target.x-p.x)+(P.beams?.[i]||0);
  const now=A.angles[i]??rest;
  A.angles[i]=now+clamp(s1aAngle(want-now),-dt*4,dt*4);
 }
}
function s911Shot(e,p,kind='slug',speed=4.5,silent=false){
 if(!s911Live(e))return null;
 const pursuit=S911_SORTIES[e._s911.model]?.pursuit;
 if(!(pursuit?s9fMuzzleInView(p):s9fOnScreen(e)))return null;
 const physical=kind==='grenade'||kind==='mine',orb=/orb/.test(kind),b=eShootT(p.x,p.y,p.angle,speed,physical?'s9rift':'s9needle',{owner:e,noMuzzle:true,silent:true,w:orb?30:physical?22:7,h:orb?34:physical?22:21});if(!b||b.dead||b._ai27Held)return null;
 Object.assign(b,{_s911Kind:kind,_s911Owner:e,_s911Pink:!!S911.defs[e._s911.model].pink,_noArsenal:true,_weaponProof:!physical,_shootable:physical,_energyOrdnance:true,homing:false});if(physical){b.hp=3;b.life=10;}const emitter=p.index??0;
 if(efxClock-(e._s911.fired[emitter]??-99)>.045)S911.fx.push({e,p:{...p},index:p.index,t:0,life:.10});
 e._s911.fired[emitter]=efxClock;
 if(!silent)combatAudio0927(e,physical||orb?'cfComboWater':'enemyHeavyLaser',.08);s911Log(e,'shot',{kind,index:p.index,x:p.x,y:p.y,angle:p.angle,attack:e._s911.attack});return b;}
enemyOrdnanceCanIntercept=function(b){return b?._s911Kind?['grenade','mine'].includes(b._s911Kind):S911.base.intercept.apply(this,arguments);};
function s911Mine(e){const p=s911Point(e,s911M(e).bay||[128,170]),b=s911Shot(e,p,'mine',0);if(b){b.vx=b.vy=0;b._s911Hazard={kind:'mine',age:0,fuse:6.5,armed:false};S911.hazards.add(b);}return b;}
/* Speeds are world pixels per second. Each profile commits one attack book
   during a continuous flight, with its own cadence and projectile silhouette. */
const S911_SORTIES={
 kami:       {route:'dive',  speed:242, weapon:'burst',      pursuit:59, beat:.21, spread:.10},
 comet:      {route:'slash', speed:236, weapon:'rake',       pursuit:75, beat:.19, spread:.16},
 beacon:     {route:'orbit', speed:144, weapon:'spokes',    warm:.78, beats:4, beat:.41, rays:10, twist:.09, spin:1.45},
 spinner:    {route:'orbit', speed:154, weapon:'spiral',    warm:.72, beats:6, beat:.28, rays:14, twist:.24, spin:2.65},
 jumper:     {route:'hook',  speed:210, weapon:'pincer',     pursuit:36, beat:.25, spread:.22},
 beamship:   {route:'sweep', speed:154, weapon:'twin-beam', warm:.92, beams:[-.15,.15], width:26, live:.86},
 skimmer:    {route:'hook',  speed:232, weapon:'fan',        pursuit:41, beat:.23, spread:.19},
 ringlaser:  {route:'orbit', speed:159, weapon:'laser-ring',warm:.76, beats:5, beat:.33, rays:10, twist:-.19, spin:2.2},
 gate:       {route:'sweep', speed:167, weapon:'crossfire', warm:.68, beats:5, beat:.30, spread:.31},
 gleech:     {route:'orbit', speed:156, weapon:'gravity',   warm:.66, beats:5, beat:.31, spread:.21},
 prismbeam:  {route:'sweep', speed:167, weapon:'split-beam',warm:.88, beams:[-.33,.33], width:20, live:.74},
 echo:       {route:'hook',  speed:245, weapon:'echo',       pursuit:43, beat:.18, spread:.15},
 singularity:{route:'orbit', speed:148, weapon:'vortex',    warm:.78, beats:6, beat:.30, rays:16, twist:-.24, spin:-2.9},
 prismorb:   {route:'sweep', speed:171, weapon:'petals',    warm:.66, beats:4, beat:.31, rays:9, twist:.13, spin:1.25},
 minelayer:  {route:'drop',  speed:184, weapon:'lay-mines',  pursuit:30, beat:.31, nose:[128,226]},
 harrier:    {route:'sweep', speed:145, weapon:'iris-beams',warm:1.1, beams:[-.48,-.22,.22,.48], width:19, live:.72},
 manta:      {route:'hook',  speed:218, weapon:'swoop-fan',  pursuit:87, beat:.25, spread:.25},
 tidal:      {route:'drop',  speed:172, weapon:'tidal-waves',pursuit:35, beat:.31, spread:.15},
};
const S911_ROUTE_STEP=.16;

function s911ReserveSortie(e,P){
 const A=e._s911,L=camLeftX(),R=camRightX(),span=s911M(e).span;
 const pad=Math.min(99,span*.51),home=clamp(A.approachX,L+pad,R-pad);
 const lanes=[...new Set([home,L+pad,(L+R)/2,R-pad])];
 lanes.sort((a,b)=>Math.abs(a-home)-Math.abs(b-home));
 const others=[];
 for(const o of enemies){
  const B=o._s911,T=B?.sortie;
  if(o===e||!T||!s911Live(o))continue;
  const speed=T.speed*(B.cancelled?1.4:1),slots=[];
  for(let t=0;t<8;t+=S911_ROUTE_STEP){
   const distance=T.distance+(t-T.delay)*speed;
   if(distance<0||distance>=T.path.length){slots.push(null);continue;}
   const at=gf113Sample(T.path,distance);
   at.x+=T.trackOffset*Math.max(0,1-t*.65);
   slots.push(at);
  }
  others.push({slots,clearance:(span+s911M(o).span)*.36});
 }
 if(!others.length)return s911SortiePath(e,P,lanes[0]);
 const candidates=[false,true].flatMap(reverse=>lanes.map(lane=>s911SortiePath(e,P,lane,reverse)));
 let best=null,lowest=Infinity;
 const top=viewTopY()-20,bottom=VH+38;
 for(const [index,C] of candidates.entries()){
  if(index*.12>=lowest)break;
  const samples=[];
  for(let t=0;t<C.path.length/C.speed;t+=S911_ROUTE_STEP)
   samples.push(gf113Sample(C.path,t*C.speed));
  for(let delay=0;delay<=14;delay+=2){
   // Compare swept world routes before either ship appears. Start closest
   // to the authored slot and trade a short offscreen stagger for clearance.
   let score=index*.12+delay*.16;
   for(const [i,pos] of samples.entries()){
    if(pos.y<top||pos.y>bottom)continue;
    for(const o of others){
     const q=o.slots[i+delay];
     if(!q||q.y<top||q.y>bottom)continue;
     const crowd=o.clearance-Math.hypot(pos.x-q.x,pos.y-q.y);
     if(crowd>0)score+=crowd*.6;
    }
    if(score>=lowest)break;
   }
   if(score<lowest){best={...C,delay:delay*S911_ROUTE_STEP};lowest=score;}
   if(score===0)return best;
  }
 }
 return best;
}
function s911SortiePath(e,P,lane,reverse=false){
 const A=e._s911,L=camLeftX(),R=camRightX(),W=R-L,top=viewTopY(),span=s911M(e).span;
 const target=targetShip(e.x,e.y);
 const towardCenter=lane<(L+R)*.5?1:-1;
 const side=towardCenter*(reverse?-1:1);
 const safe=(x)=>clamp(x,L+span*.40,R-span*.40);
 const chase=safe(target.x+clamp((target._vx||0)*.16,-40,40));
 const cross=side>0?R:L,edge=side>0?worldWidth()+span*.72:-span*.72;
 const start={x:lane,y:Math.min(e.y,top-span*.59)};
 let points;
 if(P.route==='slash'){
  points=[start,{x:safe(lerp(lane,chase,.28)),y:top+59},
          {x:safe(lerp(lane,chase,.80)),y:top+192},
          {x:safe(chase+side*44),y:VH-89},{x:safe(chase+side*89),y:VH+span*.70}];
 }else if(P.route==='sweep'||P.route==='orbit'){
  // A high diagonal pass that bends toward the flank and clears it at speed.
  const turn=safe(lerp(lane,chase,.60)+side*W*.15);
  const y=top+(P.route==='orbit'?111:124)+(A.id%3)*18;
  points=[start,{x:lane+side*18,y:top+49},{x:turn,y},
          {x:safe(turn-side*21),y:y+74},{x:cross-side*24,y:y+142},{x:edge,y:y+180}];
 }else{
  const x=safe(lerp(lane,chase,P.route==='dive'?.78:.43));
  const dip=P.route==='hook'?side*65:side*19;
  const out=P.route==='hook'?edge:safe(x-dip);
  const attackX=P.route==='dive'?safe(chase):safe(x-dip*.56);
  points=[start,{x:lerp(lane,x,.28),y:top+69},{x:safe(x+dip),y:top+189},
          {x:attackX,y:VH-99},{x:out,y:VH+span*.70}];
 }
 const path=gf113Track(points);
 const pace=P.speed*({easy:.92,normal:1,hard:1.05,furious:1.12,insanity:1.17}[diffKey]||1);
 return {path,speed:pace,distance:0,delay:0,side,aimX:chase,trackOffset:0};
}
function s911PursuitOffset(e,P,pose,dt){
 const A=e._s911,S=A.sortie,target=targetShip(e.x,e.y);
 const end=clamp((S.path.length-S.distance)/150,0,1);
 const begin=clamp((pose.y-viewTopY()+78)/140,0,1);
 const lead=clamp((target._vx||0)*11,-36,36);
 const goal=clamp(target.x+lead-S.aimX,-P.pursuit,P.pursuit)*begin*end;
 let offset=goal;
 // Pursuit can shift a reserved pass, but cannot cut through a wingman.
 // If the reserved route itself passes close by, keep its original clearance.
 const span=s911M(e).span;
 for(const o of enemies){
  if(o===e||!o._s911?.sortie||!s911Live(o))continue;
  const gap=(span+s911M(o).span)*.35,dy=Math.abs(pose.y-o.y),dx=pose.x-o.x;
  if(dy>=gap||Math.abs(dx)>gap+P.pursuit)continue;
  const room=Math.max(0,Math.abs(dx)-Math.sqrt(gap*gap-dy*dy));
  if(dx<0)offset=Math.min(offset,room);
  else offset=Math.max(offset,-room);
 }
 const steer=(96+P.pursuit*.46)*dt;
 S.trackOffset+=clamp(offset-S.trackOffset,-steer,steer);
}
function s911MoveSortie(e,P,dt){
 const A=e._s911,S=A.sortie,x=e.x,y=e.y;
 S.distance=Math.min(S.path.length,S.distance+S.speed*(A.cancelled?1.4:1)*dt);
 const pose=gf113Sample(S.path,S.distance);
 if(P.pursuit){
  if(!A.cancelled)s911PursuitOffset(e,P,pose,dt);
  else S.trackOffset*=Math.max(0,1-3*dt);
 }
 e.x=pose.x+S.trackOffset;e.y=pose.y;
 const dx=e.x-x,dy=e.y-y,frame=Math.max(.001,dt*60);
 e.vx=dx/frame;e.vy=dy/frame;
 A.head=P.spin?(A.head+P.spin*dt)%TAU:P.pursuit&&Math.hypot(dx,dy)>.001?Math.atan2(dy,dx):pose.head;
 return S.distance>=S.path.length;
}
function s911Start(e,P){
 const A=e._s911;
 if(P.beams&&s911Live(S911.heavy)&&S911.heavy!==e)return false;
 if(P.beams)S911.heavy=e;
 const target=targetShip(e.x,e.y);
 const lead=clamp((target._vx||0)*.13,-34,34);
 A.target={x:target.x+lead,y:Math.max(target.y,e.y+146)};
 A.safeAngle=Math.atan2(A.target.y-e.y,A.target.x-e.x)+A.sortie.side*.45;
 A.attack=P.weapon;A.warm=P.warm;
 s911Phase(e,'tell');
 combatAudio0927(e,'bossWeaponCharge',.55);
 return true;
}
function s911Finish(e){
 const A=e._s911;
 if(S911.heavy===e)S911.heavy=null;
 A.cycle++;A.beams=[];A.lanes=[];
 s911Phase(e,'leave');
}
function s911Spokes(e,P){
 const A=e._s911,p=s911Point(e,s911M(e).core),step=TAU/P.rays;
 const start=A.safeAngle+(A.id%3-1)*.19+A.round*P.twist;
 const lanes=[];
 for(let i=0;i<P.rays;i++){
  const angle=start+i*step;
  // Stagger the spokes around a persistent corridor. Each pulse twists,
  // while two neighboring spokes leave a continuous way through.
  if(Math.abs(s1aAngle(angle-A.safeAngle))<step*.80)continue;
  lanes.push({...p,angle,width:11,len:166});
 }
 return lanes;
}
function s911SortieLanes(e,P){
 if(P.rays)return s911Spokes(e,P);
 const A=e._s911,ports=s911Guns(e),lanes=[];
 for(let i=0;i<ports.length;i++){
  const p=ports[i];
  if(P.beams&&i>=P.beams.length)break;
  if(P.weapon==='crossfire'&&i%2!==A.round%2)continue;
  if(P.weapon==='echo'&&ports.length>1&&i!==A.round%ports.length)continue;
  const offset=P.spread||0;
  const offsets=P.beams||offset===0?[0]:P.weapon==='pincer'?[-offset,offset]:[-offset,0,offset];
  for(const d of offsets){
   const sweep=P.weapon==='swoop-fan'?(A.round-2)*.085:0;
   lanes.push({...p,angle:p.angle+d+sweep,warningAngle:p.angle+sweep,spread:offset,
    width:P.width||15,len:P.beams?650:390});
  }
 }
 return lanes;
}
function s911BeamTick(e,P,lanes){
 const A=e._s911,live=P.live;
 A.beams=lanes.map(p=>({p,t:A.t,life:live}));
 for(const seat of seatList())withSeat(seat,()=>{
  if(player.dead||player.out||player.invuln>0)return;
  if(A.beams.some(({p,t})=>ep13BeamTouches({x:p.x,y:p.y,a:p.angle,width:p.width,len:p.len,
    active:t>.09&&t<live-.07},player)))playerHit('water laser');
 });
 if(A.t>=live)s911Finish(e);
}
function s911Volley(e,P,lanes){
 const kind=P.weapon==='laser-ring'?'mist':P.rays||P.weapon==='gravity'?'laser-orb':'slug';
 let sounded=false;
 for(let i=0;i<lanes.length;i++){
  const p=lanes[i];
  const speed=kind==='laser-orb'?2.45+(i%3)*.25:kind==='mist'?3.45:4.8;
  if(s911Shot(e,p,kind,speed,sounded))sounded=true;
 }
}
function s911PursuitTick(e,P,dt){
 const A=e._s911,target=targetShip(e.x,e.y);
 if(target.dead||target.out){A.lanes=[];return;}
 const baseSpeed=A.model==='kami'||A.model==='comet'?5.45:4.9;
 const pressure=DIFF.ebSpeed*enemyBulletPressure();
 const intercept=clamp(Math.hypot(target.x-e.x,target.y-e.y)/(baseSpeed*pressure),0,36)*.82;
 A.target={x:target.x+(target._vx||0)*intercept,y:target.y+(target._vy||0)*intercept};
 s911Mounts(e,dt);
 const fixed=S911_SOLID_JETS.has(A.model)||P.nose;
 const water=P.weapon==='tidal-waves';
 const wave=water&&A.waveAt!=null&&A.age+.42>=A.waveAt;
 const speed=wave&&A.age>=A.waveAt?3.1:baseSpeed;
 const ports=P.nose?[{...s911Point(e,P.nose),index:0}]:s911Guns(e);
 const lanes=[],warning=[];
 const cone=fixed?1.03:.48,bore=fixed?.66:.23;
 for(const p of ports){
  if(!s9fMuzzleInView(p))continue;
  const seat=coopActive()?targetShip(p.x,p.y):target;
  if(Math.hypot(seat.x-p.x,seat.y-p.y)<73)continue;
  const delta=s1aAngle(aimPlayer(p.x,p.y,speed*pressure,.82)-p.angle);
  if(Math.abs(delta)<=cone)lanes.push({...p,angle:p.angle+clamp(delta,-bore,bore)});
  if(wave){
   const waterAim=s1aAngle(aimPlayer(p.x,p.y,3.1*pressure,.82)-p.angle);
   if(Math.abs(waterAim)<=cone)warning.push({...p,angle:p.angle+clamp(waterAim,-bore,bore),width:54,len:345});
  }
 }
 A.lanes=warning;
 if(!lanes.length)return;
 if(A.phase==='entry'){
  A.attack=P.weapon;
  s911Phase(e,'fire');
  if(water)A.waveAt=A.age+.70;
  if(P.nose)A.mineAt=A.age+.55;
 }
 if(P.nose&&A.age>=A.mineAt&&e.y<VH-78&&s911Mine(e))A.mineAt=A.age+turretInterval15(.89);
 if(A.beat>0)return;
 const waveReady=water&&A.age>=A.waveAt;
 let sounded=false;
 for(const p of lanes){
  if(P.weapon==='echo'&&p.index!==lanes[A.round%lanes.length].index)continue;
  const fan=waveReady||!A.round||!P.spread||A.round%3===1?[0]:[-P.spread,0,P.spread];
  for(const d of fan){
   const b=s911Shot(e,{...p,angle:p.angle+d},waveReady?'wave':'slug',speed,sounded);
   if(!b)continue;
   sounded=true;
   if(waveReady){b.w=104;b.h=22;b._s911Wave=true;}
  }
 }
 if(sounded){
  A.round++;
  A.beat=turretInterval15(P.beat);
  if(waveReady){A.waveAt=A.age+.98;A.lanes=[];}
 }
}
function s911Tick(e,dt){
 if(!s911Live(e))return;
 const A=e._s911,P=S911_SORTIES[A.model];
 if(!P)return;
 e.shoots=e.armed=false;
 if(e._stagger>0){e._stagger=Math.max(0,e._stagger-dt);return;}
 A.age+=dt;A.t+=dt;A.beat-=dt;
 if(!A.sortie){
  A.sortie=s911ReserveSortie(e,P);
  const first=gf113Sample(A.sortie.path,0);
  e.x=first.x;e.y=first.y;A.head=first.head;
 }
 if(A.sortie.delay>0){A.sortie.delay=Math.max(0,A.sortie.delay-dt);return;}
 if(!A.cancelled&&(bossActive||subBossActive||bossDefeated)){
  s911Cancel(e);A.cancelled=true;s911Phase(e,'leave');
 }
 if(s911MoveSortie(e,P,dt)){
  e.dead=true;s911Cancel(e);s911Log(e,'depart');return;
 }
 if(A.phase==='leave')return;
 if(P.pursuit){s911PursuitTick(e,P,dt);return;}
 const visible=s9fOnScreen(e);
 if(A.phase==='entry'){
  if(visible&&e.y<VH-151)s911Start(e,P);
  if(!A.target)return;
 }
 if(!visible){
  if(A.phase==='tell'){
   // A camera pan can hide a charging ship. If its route brings it back
   // into view, it has to show a fresh warning before firing.
   s911Cancel(e);A.target=null;s911Phase(e,'entry');
  }else if(A.phase==='beam'||A.phase==='fire'){
   s911Cancel(e);s911Phase(e,'leave');
  }
  return;
 }
 s911Mounts(e,dt);
 const lanes=s911SortieLanes(e,P);
 if(A.phase==='tell'){
  A.lanes=lanes;
  combatWarningTick(e,'s911-'+A.id,A.t,P.warm);
  if(A.t<P.warm)return;
  s911Phase(e,P.beams?'beam':'fire');
  if(P.beams){
   combatAudio0927(e,'enemyHeavyLaser',.45);
   s911Log(e,'beam-release',{lanes:lanes.length});
  }
 }
 if(A.phase==='beam'){s911BeamTick(e,P,lanes);return;}
 if(A.phase!=='fire')return;
 A.lanes=lanes;
 if(A.beat<=0){
  s911Volley(e,P,lanes);
  if(++A.round>=P.beats)s911Finish(e);
  else A.beat=turretInterval15(P.beat);
 }
}
function s911Cancel(e){playerLocks=playerLocks.filter(L=>L.src!==e);S911.fx=S911.fx.filter(f=>f.e!==e);if(e._s911){e._s911.beams=[];e._s911.lanes=[];}if(S911.heavy===e)S911.heavy=null;for(const b of S911.hazards)if(b._s911Owner===e&&b._s911Hazard.kind==='grenade'){b.dead=true;S911.hazards.delete(b);}e._combatWarnings={};s911Log(e,'cancel');}
function s911Visual(e){const A=e._s911,M=s911M(e),k=M.span/256,list=[],add=(B,f,p,a=A.head,glow=null,shield=null)=>list.push({B,f,p,angle:a,scale:k,glow,shield});
 if(A.model==='current'&&!A.human){add(A.phase==='transform'?M.morph:M.orb,A.phase==='transform'?Math.min(M.morph.frames-1,Math.floor(A.t/2.8*M.morph.frames)):0,e,Math.PI/2);return list;}
 const pose=s911Pose(e),angle=A.model==='current'?Math.PI/2:A.head;add(M.bank,pose,e,angle,M.glow,M.shield);M.modules.forEach((m,i)=>{const p=s911Part(e,i);add(m.bank,p.f,p,p.pose,m.glow,m.shield);});return list;}
function s911OpaqueAt(e,x,y,r=0){return s911Visual(e).some(q=>s811AlphaContact(q,x,y,r));}
carrierAssaultShotPass111=function(e,b){return e?._s911?!s911OpaqueAt(e,b.x,b.y,Math.max(b.w||2,b.h||2)*.5):S911.base.shotPass.apply(this,arguments);};
function s911DrawBeam(b){const p=b.p,B=S911_ART.banks.water_laser,size=p.width*64/18,step=size*.72,n={x:-Math.sin(p.angle)*p.width/2,y:Math.cos(p.angle)*p.width/2},end={x:p.x+Math.cos(p.angle)*p.len,y:p.y+Math.sin(p.angle)*p.len};ctx.save();ctx.beginPath();ctx.moveTo(p.x+n.x,p.y+n.y);ctx.lineTo(end.x+n.x,end.y+n.y);ctx.lineTo(end.x-n.x,end.y-n.y);ctx.lineTo(p.x-n.x,p.y-n.y);ctx.closePath();ctx.clip();for(let d=step*.5;d<p.len+step;d+=step)v31Blit(B,Math.floor(b.t*24)%B.frames,p.angle,p.x+Math.cos(p.angle)*d,p.y+Math.sin(p.angle)*d,size);ctx.restore();}
function s911Draw(e){const A=e._s911,M=s911M(e),dying=e._dyingT!=null,tint=e.flash>0?hitFlashColor(e):null;
 if(!A.sortie&&A.model!=='current'&&!dying)return;
 const solidJet=S911_SOLID_JETS.has(A.model);
 if(!dying)for(const t of M.tails){const p=s911Point(e,t),B=S911_ART.banks[(S911.defs[A.model].pink?'pink':'water')+'_thruster'];v31Blit(B,Math.floor(A.age*26)%B.frames,p.angle,p.x,p.y,40);}
 const list=s911Visual(e);for(const q of list){v31Blit(q.B,q.f,q.angle,q.p.x,q.p.y,q.B.cell*q.scale,tint);if(q.glow&&!solidJet&&!tint&&!dying){ctx.save();ctx.globalCompositeOperation='lighter';v31Blit(q.glow,q.f,q.angle,q.p.x,q.p.y,q.B.cell*q.scale,null,(A.model==='current'?.34:1)*pxgStep(A.phase==='tell'?.45+.55*clamp(A.t/A.warm,0,1):.3+.65*Math.sin(A.age*8)**2));ctx.restore();}if(q.shield&&e._esh&&e._esh.phase!=='broken'&&!dying){ctx.save();ctx.globalCompositeOperation='lighter';v31Blit(q.shield,q.f,q.angle,q.p.x,q.p.y,q.B.cell*q.scale,null,e._esh.hitT>0?1:pxgStep(.5+.5*Math.sin(A.age*7)**2));ctx.restore();}}
 if(A.model==='beacon'&&!dying){ctx.save();ctx.globalCompositeOperation='lighter';const B=M.coreBank;v31Blit(B,0,A.head,e.x,e.y,B.cell*M.span/256,null,(A.model==='current'?.34:1)*pxgStep(A.phase==='fire'?1:.35+.65*Math.sin(A.age*10)**2));if(e._esh&&e._esh.phase!=='broken'){const B=S911_ART.banks.shield_serpent;v31Blit(B,Math.floor(A.age*26)%8,Math.PI/2,e.x,e.y,216,null,e._esh.hitT>0?1:.85);}ctx.restore();}
 if(!dying)s9fDraw(e);
 if(!dying)for(const b of A.beams)s911DrawBeam(b);e._s911Rendered={model:A.model,phase:A.phase,pose:s911Pose(e),dir:v31Dir(A.model==='current'?Math.PI/2:A.head),heading:A.head,parts:list.length};
}
drawEnemy=function(e){return e?._s911&&!e.dead?s911Draw(e):S911.base.draw.apply(this,arguments);};
function s911Projectile(b){const kind=b._s911Kind,B=S911_ART.banks[kind==='wave'?'tidal_wave':kind==='grenade'?'water_grenade':kind==='mine'?'water_mine':kind==='laser-orb'?'water_orb':(b._s911Pink?'pink':'water')+'_'+(kind==='mist'?'laser':'slug')],size=kind==='wave'?200:kind==='grenade'?42:kind==='mine'?50:kind==='laser-orb'?40:kind==='mist'?44:32;const orb=kind==='laser-orb';
 return v31Blit(B,orb?S911_ORB_FRAME:Math.floor(projectileVisualAge(b)*24)%B.frames,
  orb?Math.PI/2:Math.atan2(b.vy,b.vx),b.x,b.y,size,b.flash>0?'#ffffff':null);}
ovSonicProjectileDraw=function(b){return b?._s911Kind?s911Projectile(b):S911.base.early.apply(this,arguments);};
drawCombatFinalProjectile=function(b){return b?._s911Kind?s911Projectile(b):S911.base.final.apply(this,arguments);};
enemyOrdnanceElement=function(b){return b?._s911Kind&&['mine','grenade'].includes(b._s911Kind)?'water':S911.base.element.apply(this,arguments);};
ordnanceBreak1002=function(b){if(b?._s911Kind){if(!b._s911Burst){b._s911Burst=true;s911Splash(b,b,false);}return;}return S911.base.break.apply(this,arguments);};
function s911Splash(b,p,damage=true){S911.splashes.push({x:p.x,y:p.y,t:0,life:.7});combatAudio0927(b._s911Owner,'cfComboWater',.15);for(const seat of seatList())withSeat(seat,()=>{if(damage&&!player.dead&&!player.out&&player.invuln<=0&&Math.hypot(player.x-p.x,player.y-p.y)<58)playerHit('water grenade');});s911Log(b._s911Owner,'water-explosion',{kind:b._s911Kind});b.dead=true;}
updateEffects=function(dt){const v=S911.base.effects.apply(this,arguments);for(const f of S911.fx)f.t+=dt;S911.fx=S911.fx.filter(f=>f.t<f.life&&s911Live(f.e));for(const b of S911.hazards){const h=b._s911Hazard;h.age+=dt;if(!b.dead){if(h.kind==='grenade'&&h.age>=h.flight)s911Splash(b,h.target);if(h.kind==='mine'){h.armed=h.age>.7;if(h.armed&&!h.triggered&&seatList().some(s=>{let close=false;withSeat(s,()=>{close=!player.dead&&!player.out&&Math.hypot(player.x-b.x,player.y-b.y)<86;});return close;})){h.triggered=true;h.fuse=Math.min(h.fuse,h.age+.85);combatAudio0927(b._s911Owner,'bossWeaponCharge',.5);}if(h.age>=h.fuse)s911Splash(b,b);}}if(b.dead||!eBullets.includes(b))S911.hazards.delete(b);}for(const s of S911.splashes)s.t+=dt;S911.splashes=S911.splashes.filter(s=>s.t<s.life);return v;};
drawNavalFlashes=function(){const r=S911.base.flashes.apply(this,arguments);for(const f of S911.fx){let p=f.p;if(f.index!=null)p=s911Guns(f.e)[f.index]||p;const B=S911_ART.banks[(S911.defs[f.e._s911.model].pink?'pink':'water')+'_muzzle'];v31Blit(B,Math.min(B.frames-1,Math.floor(f.t/f.life*B.frames)),S911_SOLID_JETS.has(f.e._s911.model)?f.p.angle:p.angle,p.x,p.y,30);}for(const b of S911.hazards){const h=b._s911Hazard;if(h.kind==='grenade')groundTargetReticleDraw(h.target.x,h.target.y,112,clamp(h.age/h.flight,0,1),.9);else if(h.triggered)groundTargetReticleDraw(b.x,b.y,116,clamp(1-(h.fuse-h.age)/.85,0,1),.9);}for(const s of S911.splashes){const B=S911_ART.banks.water_splash;v31Blit(B,Math.min(B.frames-1,Math.floor(s.t/s.life*B.frames)),Math.PI/2,s.x,s.y,154);}return r;};
killEnemy=function(e){const r=S911.base.kill.apply(this,arguments);if(e?._s911&&!s911Live(e))s911Cancel(e);return r;};
stageLoadBegin=function(n,keys){if(n===9)keys=[...(keys||[]),...s911Keys(),...['green','yellow','red'].map(c=>'bmfx_fov_'+c+'_tall')];return S911.base.load.call(this,n,keys);};
beginStage=function(){S911.events=[];S911.fx=[];S911.hazards.clear();S911.splashes=[];S911.heavy=null;return S911.base.begin.apply(this,arguments);};
globalThis.BOF_STAGE9_REFIT={state:S911,art:S911_ART};
