'use strict';
/* HC79: Dracodia's modular assault helicopter.
   - 2x realistic 16-bit top-layer spinning rotor (96 fps across 16 authored cells)
   - Fixed armored stub-wings (never twist); only outer wingtip Gatling turrets swivel +-45 deg
   - Two-stage wing destruction: turrets must be destroyed first, THEN wings become shootable;
     destroying both wings triggers a 5s out-of-control 360-deg spin + bullet retina lock + accelerating heavy chin autocannons
   - Stage 1 Overlord-style gun/dash/missile patterns (NO sonic waves) + signature Sky Ram -> Large North Pass (with shadow)
     -> South Descend -> 360->1080-deg 4-turret unison spin -> Retina lock + 6-missile salvo & reload! */
const HC79={base:{enter:v18Enter,start:v18StartAttack,tick:r30Tick,draw:r30DrawBoss,body:v19Body,rig:v18Rig,at:v19AtRect,clear:v18Clear,rupture:v18Rupture,donor:v19Rupture,contact:target17BossContact,warnings:v18Warnings,scene:ad20Scene,plate:rd30Plate,projectile:drawCombatFinalProjectile,sonic:ovSonicProjectileDraw,intercept:enemyOrdnanceCanIntercept,rules:s3kOrdnanceRules,load:stageLoadBegin,keys:v18Keys,warm:v18Warm,targetTick:target17Tick,targetDraw:target17Draw},events:[],draws:{},whiteCache:new Map(),serial:0};
for(const [key,a]of Object.entries(HC79_ART.pages)){XART._src[key]=a.path;XART._src[a.hitKey]=a.hitPath;}
for(const a of Object.values(HC79_ART.arena))XART._src[a.key]=a.path;
XART._src.hc79_rack_missile='assets/game/levels/stage_08/boss/helicopter_1030/rack_missile.png';
XART._src.hc79_chin_cannon='assets/game/levels/stage_08/boss/helicopter_1030/chin_cannon.png';
XART._src.hc79_wing_turret='assets/game/levels/stage_08/boss/helicopter_1030/wing_turret.png';
XART._src.hc79_rotor_16bit='assets/game/levels/stage_08/boss/helicopter_1030/rotor_16bit.png';
function hc79Keys(){return[...Object.entries(HC79_ART.pages).flatMap(([k,a])=>[k,a.hitKey]),...Object.values(HC79_ART.arena).map(a=>a.key),'hc79_rack_missile','hc79_chin_cannon','hc79_wing_turret','hc79_rotor_16bit','archon_lock_1212','archon_spin'];}
v18Keys=function(){return[...HC79.base.keys(),...hc79Keys()];};
v18Warm=function(){const prior=HC79.base.warm();return hc79Keys().map(k=>XART.rdy(k)).every(Boolean)&&prior;};
stageLoadBegin=function(n,keys){if(n===8)Snd.prepare(['overlordRotor','overlordWind','overlordGun','overlordRocket','bossWeaponCharge','retinaLockBeep']);return HC79.base.load.call(this,n,n===8?[...(keys||[]),...hc79Keys()]:keys);};
function hc79Own(b){return hc22Own(b);}
function hc79Live(b){return hc79Own(b)&&!b.dead&&b._r30.mode==='fight';}
function hc79Log(b,event,data={}){HC79.events.push({event,clock:b._r30.clock,...data});if(HC79.events.length>700)HC79.events.shift();}
function hc79State(b){
 return b._r30.v18.hc79??={
  age:0,seq:0,bank:6,bankAngle:0,rotor:0,scale:1,shadow:0,spinRad:0,
  turn:{left:0,right:0},kick:{left:0,right:0},flash:{left:-99,right:-99},
  chinKick:{left:0,right:0},chinFlash:{left:-99,right:-99},chinSide:0,
  racks:{left:[1,1,1],right:[1,1,1]},reload:{left:[0,0,0],right:[0,0,0]},
  turretDead:{left:false,right:false},frenzyDone:false,
  lockMark:null,sources:{},action:null,rig:null,smoke:0
 };
}
function hc79Part(b,id){return b.parts.find(p=>p.id===id)||null;}
function hc79Alive(b,id){const p=hc79Part(b,id);return !!(p&&!p.destroyed&&p.hp>0);}
function hc79TurretAlive(b,id){const Q=hc79State(b),p=hc79Part(b,id);return !!(p&&!p.destroyed&&p.hp>0&&!Q.turretDead[id]);}
function hc79Cancel(b){const Q=b?._r30?.v18?.hc79;if(!Q)return;for(const src of Object.values(Q.sources)){src.dead=true;for(const L of playerLocks)if(L.src===src)for(const sh of L.launches)sh.done=true;}Q.action=null;Q.rig=null;Q.lockMark=null;Q.scale=1;Q.shadow=0;Q.spinRad=0;}
v18Enter=function(b,n,form){hc79Cancel(b);const out=HC79.base.enter.apply(this,arguments);if(n===2&&form===1){delete b._r30.v18.hc79;b._r30.v18.arenaPhase=2;hc79State(b);b.w=254;b.h=254;}return out;};
function hc79Dir(a){return((Math.round((a-Math.PI/2)/TAU*64)%64)+64)%64;}
function hc79Angle(d){return Math.PI/2+d*TAU/64;}
function hc79BodyRad(b){const Q=hc79State(b);return (Q.bankAngle||0)*Math.PI/180+(Q.spinRad||0);}
function hc79Joint(b,id){const Q=hc79State(b),q=HC79_ART.mounts[Q.bank|0][id];return{x:b.x+q[0],y:b.y+q[1]};}
function hc79Pod(b,id){const Q=hc79State(b),bankRad=(Q.bankAngle||0)*Math.PI/180;return HC79_ART.banks['pod_'+id][hc79Dir(bankRad+Math.PI/2)];}
function hc79TurretJoint(b,id){
 const Q=hc79State(b),rad=hc79BodyRad(b),c=Math.cos(rad),s=Math.sin(rad),sc=Q.scale||1;
 const lx=(id==='left'?-112:112)*sc,ly=6*sc;
 return{x:b.x+lx*c-ly*s,y:b.y+lx*s+ly*c};
}
function hc79Socket(b,id,name='gun'){
 if(name==='missile'){return hc79MissileSlotPos(b,id,1);}
 const Q=hc79State(b),p=hc79TurretJoint(b,id),a=Math.PI/2+hc79BodyRad(b)+Q.turn[id],len=(58-(Q.kick[id]>.09?5:Q.kick[id]>0?2:0))*(Q.scale||1);
 return{x:p.x+Math.cos(a)*len,y:p.y+Math.sin(a)*len};
}
function hc79Aim(b,id,tx,ty,dt,locked=false){
 const Q=hc79State(b),p=hc79TurretJoint(b,id),rad=hc79BodyRad(b);
 const raw=Math.atan2(ty-p.y,tx-p.x)-Math.PI/2-rad,goal=clamp(Math.atan2(Math.sin(raw),Math.cos(raw)),-Math.PI/4,Math.PI/4),d=goal-Q.turn[id];
 Q.turn[id]=clamp(Q.turn[id]+(locked?d:clamp(d,-dt*3.8,dt*3.8)),-Math.PI/4,Math.PI/4);
}
function hc79Start(b,kind){
 const Q=hc79State(b),rank=target17Rank();
 for(const src of Object.values(Q.sources))src.dead=true;
 Q.lockMark=null;Q.scale=1;Q.shadow=0;Q.spinRad=0;
 const armed=hc79Alive(b,'left')||hc79Alive(b,'right');
 // Stage 1 Overlord-inspired patterns (NO sonic waves) + heavy rifle + signature skyRam1080
 const books=armed?['skyRam1080','guns','missiles','dash','heavy','skyRam1080','guns']:['heavy','skyRam1080','dash'];
 if(!kind)kind=books[Q.seq++%books.length];
 else if(!armed&&['guns','missiles'].includes(kind))kind='heavy';
 const P={_hc79:true,type:'hc79-'+kind,kind,serial:++HC79.serial,t:0,
  tell:kind==='guns'?(rank>=3?1.05:rank>=2?1.2:1.35):kind==='heavy'?1.05:kind==='missiles'?1.15:kind==='skyRam1080'?1.05:kind==='spinLock'?0.75:1.35,
  active:kind==='guns'?1.35:kind==='heavy'?2.0:kind==='missiles'?1.6:kind==='spinLock'?5.0:kind==='skyRam1080'?8.6:1.15,
  recover:kind==='spinLock'?.95:1.0,next:0,sent:0,origin:{x:b.x,y:b.y},
  target:{x:clamp(player.x,camLeftX()+90,camRightX()-90),y:clamp(player.y,b.y+180,VH-45)},rank,locked:false};
 Q.action=P;b._r30.v18.attack=b._r30.attack=P;
 if(kind==='dash'){
  P.side=player.x>=(camLeftX()+camRightX())/2?1:-1;
  P.launchX=P.side>0?camLeftX()+118:camRightX()-118;
  P.startBank=Q.bankAngle;P.heading=Math.PI/2+P.startBank*Math.PI/180;
  P.tune=ovAttackTune();P.next=.86;P.waves=rank>=3?3:2;
 }
 if(kind==='guns'){
  P.safeX=clamp(P.target.x+(Q.seq%2?88:-88),camLeftX()+100,camRightX()-100);P.safeY=P.target.y;P.safeHalf=48;P.laneOffset=70;
  P.side=P.safeX>b.x?1:-1;P.span=Math.min(240,ovAttackTune().speed*P.active);
  P.mid=clamp(b.x,camLeftX()+P.span/2+110,camRightX()-P.span/2-110);
 }
 if(kind==='missiles'){
  for(const id of ['left','right'])if(hc79Alive(b,id)){
   const q=hc79Joint(b,id),src=Q.sources[id]={x:q.x,y:q.y,w:30,h:50,dead:false,_hc79Host:b,_hc79Part:id};
   for(let i=0;i<3;i++)enemyLockOn(src,P.tell+i*.18,{fire:()=>{if(hc79Live(b)&&Q.action===P&&!src.dead&&hc79Alive(b,id))hc79Missile(b,id,P);}});
  }
 }
 if(kind==='skyRam1080'){
  P.ramX=clamp(player.x,camLeftX()+115,camRightX()-115);
  P.northX=clamp(worldWidth()/2+(P.ramX<worldWidth()/2?90:-90),camLeftX()+140,camRightX()-140);
  P.salvoFired=false;P.spinDone=false;
 }
 if(kind==='spinLock'){
  Q.frenzyDone=true;
  Q.lockMark={x:player.x,y:player.y,locked:false,t:0};
  Snd.play('retinaLockBeep',.85);
 }
 combatWarningTick(b,'hc79-'+P.serial,0,P.tell,true);Snd.play('bossWeaponCharge',.65);hc79Log(b,'attack-tell',{kind,tell:P.tell,target:P.target});return P;
}
v18StartAttack=function(b){return hc79Live(b)?hc79Start(b):HC79.base.start.apply(this,arguments);};
function hc79Round(b,id,P,forceAng=null){
 if(!hc79TurretAlive(b,id))return;
 const Q=hc79State(b);Q.kick[id]=.14;
 const m=hc79Socket(b,id,'gun'),a=forceAng!=null?forceAng:(Math.PI/2+hc79BodyRad(b)+Q.turn[id]),speed=5.8;
 eBullets.push({kind:'mg',x:m.x,y:m.y,vx:Math.cos(a)*speed,vy:Math.sin(a)*speed,w:5,h:12,t:0,_ph:0,_v18Owner:b,_hc79Owner:b,_hc79Type:'gun',_weaponProof:true,_shootable:false,_s3kOriginalProof:false,_noArsenal:true});
 Q.flash[id]=b._r30.clock;hc79Log(b,'gun-shot',{part:id,x:m.x,y:m.y,angle:a});
}
function hc79MissileSlotPos(b,id,slot){
 const Q=hc79State(b),rad=hc79BodyRad(b),c=Math.cos(rad),s=Math.sin(rad),sc=Q.scale||1;
 const lx=(id==='left'?[-95,-84,-73]:[73,84,95])[slot]*sc,ly=34*sc;
 return {x:b.x+lx*c-ly*s,y:b.y+lx*s+ly*c};
}
function hc79Missile(b,id,P,forceSlot=null){
 if(!hc79Alive(b,id))return;
 const Q=hc79State(b),rack=Q.racks[id];
 let slot=forceSlot!=null?forceSlot:rack.findIndex(v=>v>=.95);if(slot<0)slot=Q.seq%3;
 rack[slot]=0;Q.reload[id][slot]=1.25+slot*.32;
 const m=hc79MissileSlotPos(b,id,slot),a=Math.PI/2+hc79BodyRad(b);
 eBullets.push({kind:'s1jungleMissile',x:m.x,y:m.y,vx:Math.cos(a)*2.4,vy:Math.sin(a)*2.4,ang:a,w:14,h:26,t:0,hp:1,homing:true,turn:.038,spd:2.4,_accel:.048,_maxspd:4.8,_shootable:true,_v18Owner:b,_hc79Owner:b,_hc79Type:'missile',_hc79Born:efxClock});
 Q.flash[id]=b._r30.clock;Snd.play('overlordRocket',.6);hc79Log(b,'missile-launch',{part:id,slot,x:m.x,y:m.y,angle:a});
}
function hc79ChinSocket(b,side){
 const Q=hc79State(b),rad=hc79BodyRad(b),c=Math.cos(rad),s=Math.sin(rad),sc=Q.scale||1;
 const lx=(side==='left'?-25:25)*sc,ly=(132-(Q.chinKick[side]||0)*11)*sc;
 return {x:b.x+lx*c-ly*s,y:b.y+lx*s+ly*c,ang:Math.PI/2+rad};
}
function hc79HeavySlug(b,side,aimTarget=null,forceAng=null){
 const Q=hc79State(b),m=hc79ChinSocket(b,side);
 let a;
 if(forceAng!=null){a=forceAng;}
 else if(aimTarget){a=Math.atan2(aimTarget.y-m.y,aimTarget.x-m.x);}
 else{
  const aim=Math.atan2(player.y-m.y,player.x-m.x),base=m.ang;
  a=base+clamp(Math.atan2(Math.sin(aim-base),Math.cos(aim-base)),-Math.PI/6,Math.PI/6);
 }
 const speed=7.8;
 eBullets.push({kind:'mg',x:m.x,y:m.y,vx:Math.cos(a)*speed,vy:Math.sin(a)*speed,ang:a,w:18,h:44,t:0,_ph:0,_v18Owner:b,_hc79Owner:b,_hc79Type:'heavySlug',_weaponProof:true,_shootable:false,_s3kOriginalProof:false,_noArsenal:true});
 Q.chinKick[side]=1.0;Q.chinFlash[side]=b._r30.clock;
 shake=Math.max(shake,3);Snd.play('overlordGun',.85);
 hc79Log(b,'heavy-chin-slug',{side,x:m.x,y:m.y,angle:a});
}
function hc79Finish(b,P){
 const Q=hc79State(b);
 for(const src of Object.values(Q.sources))src.dead=true;
 Q.action=null;Q.lockMark=null;Q.scale=1;Q.shadow=0;Q.spinRad=0;
 b._r30.v18.attack=b._r30.attack=null;b._r30.v18.home={x:b.x,y:b.y};b._r30.cd=.45;
 j3State(b).attacks++;hc79Log(b,'recovery',{kind:P.kind});
}
function hc79Move(b,Q,P,dt){
 const before=b.x,clock=Q.age;
 if(!P){const tx=worldWidth()/2+Math.sin(clock*.65)*112;b.x+=clamp(tx-b.x,-105*dt,105*dt);b.y+=clamp(174+Math.sin(clock*1.6)*10-b.y,-65*dt,65*dt);}
 else if(P.kind==='guns'){
  const u=clamp(P.t/(P.tell*.55),0,1),travel=clamp((P.t-P.tell)/P.active,0,1);
  b.x=lerp(P.origin.x,P.mid-P.side*P.span/2,u*u*(3-2*u))+P.side*P.span*travel;
  b.y=lerp(P.origin.y,174,u);
 }else if(P.kind==='missiles'||P.kind==='heavy'){
  b.x+=clamp((P.kind==='heavy'?clamp(player.x,camLeftX()+130,camRightX()-130):P.origin.x+Math.sin(P.t*1.7)*18)-b.x,-(P.kind==='heavy'?95:40)*dt,(P.kind==='heavy'?95:40)*dt);
  b.y+=clamp(174+Math.sin(clock*1.3)*8-b.y,-55*dt,55*dt);
 }
 const target=P?.kind==='guns'&&P.t<P.tell+P.active?-P.side*25:P?0:clamp((b.x-before)/Math.max(.001,dt)*.10,-30,30);
 Q.bankAngle=lerp(Q.bankAngle,target,Math.min(1,dt*7));Q.bank=Math.round(clamp(Q.bankAngle/5+6,0,12));
 b._drawY=b.y;b.enter=false;b._noHit=b.y<-90||b.y>VH+90;
}
function hc79Face(Q,deg){Q.bank=Math.round(clamp(deg/5+6,0,12));Q.bankAngle=(Q.bank-6)*5;return Math.PI/2+Q.bankAngle*Math.PI/180;}
function hc79FirePair(b,P){
 let fired=false;
 for(const id of ['left','right'])if(hc79TurretAlive(b,id)){hc79Round(b,id,P);fired=true;}
 if(fired)Snd.play('overlordGun',.42);
}
// Signature Sky Ram -> Large North Pass w/ shadow -> South Descend -> 360->1080 4-turret unison spin -> 6-missile retina salvo & reload
function hc79SkyRam(b,Q,P,dt){
 const t=P.t,u=t-P.tell;
 Q.bank=6;Q.bankAngle=0;
 if(u<0){
  // Phase 0: Lock ram lane & telegraph
  const k=clamp(t/P.tell,0,1);
  if(k<.55)P.ramX=clamp(lerp(P.ramX,player.x,Math.min(1,dt*8)),camLeftX()+110,camRightX()-110);
  b.x=lerp(P.origin.x,P.ramX,k*k*(3-2*k));
  b.y=lerp(P.origin.y,150,k)-Math.sin(k*Math.PI)*18;
  Q.scale=1;Q.shadow=0;Q.spinRad=0;
  combatWarningTick(b,'hc79-ram-'+P.serial,t,P.tell);
 }else if(u<1.05){
  // Phase 1: High-speed RAM attempt flying off bottom of screen
  if(!P.ramCue){P.ramCue=true;Snd.play('overlordWind',.8);hc79Log(b,'skyram-dive',{x:P.ramX});}
  const k=clamp(u/1.05,0,1),ease=k*k;
  b.x=P.ramX;b.y=lerp(150,VH+280,ease);
  Q.scale=1;Q.shadow=0;Q.spinRad=0;
 }else if(u<2.65){
  // Phase 2: Return flying NORTH scaled LARGE (1.65x) with dark ground shadow underneath, flying off top!
  if(!P.northCue){P.northCue=true;Snd.play('overlordWind',.85);hc79Log(b,'skyram-north-large',{x:P.northX});}
  const k=clamp((u-1.05)/1.60,0,1);
  b.x=P.northX+Math.sin(k*Math.PI)*36;
  b.y=lerp(VH+280,viewTopY()-290,k);
  Q.scale=1.65;Q.shadow=.52;Q.spinRad=Math.PI; // facing North as he flies up!
 }else if(u<3.85){
  // Phase 3: Return flying SOUTH scaling down 1.65x -> 1.0x as shadow tightens
  if(!P.southCue){P.southCue=true;hc79Log(b,'skyram-south-descend');}
  const k=clamp((u-2.65)/1.20,0,1),ease=1-(1-k)*(1-k);
  b.x=lerp(P.northX,worldWidth()/2,ease);
  b.y=lerp(viewTopY()-250,178,ease);
  Q.scale=lerp(1.65,1.0,ease);Q.shadow=lerp(.48,0,ease);Q.spinRad=0;
 }else if(u<6.25){
  // Phase 4: 360 -> 1080-degree spin (3 full rotations!) firing ALL 4 turrets (2 chainguns + 2 heavy chin cannons) in unison!
  const k=clamp((u-3.85)/2.40,0,1);
  // Smooth ease-in-out acceleration into 3 full rotations (6*PI = 1080 deg), correcting cleanly to 0 at k=1
  const rotProg=k<.75?(k/.75)*(k/.75)*0.78:0.78+0.22*(1-Math.pow(1-(k-.75)/.25,2));
  Q.spinRad=rotProg*TAU*3;
  Q.scale=1;Q.shadow=0;
  b.x=worldWidth()/2+Math.sin(k*TAU*2)*26;
  b.y=178+Math.cos(k*TAU*2)*14;
  Q.turn.left=0;Q.turn.right=0;
  if(u>=P.next){
   const a=Math.PI/2+Q.spinRad;
   // Fire all 4 turrets in unison!
   hc79Round(b,'left',P,a);hc79Round(b,'right',P,a);
   hc79HeavySlug(b,'left',null,a);hc79HeavySlug(b,'right',null,a);
   Snd.play('overlordGun',.55);
   P.next=u+(k<.4?.16:.11);
  }
 }else if(u<8.6){
  // Phase 5: Corrects to 0, locks onto player with retinas, launches ALL 6 missiles, then they reload!
  Q.spinRad=0;Q.scale=1;Q.shadow=0;
  b.x=lerp(b.x,worldWidth()/2,Math.min(1,dt*6));b.y=lerp(b.y,174,Math.min(1,dt*6));
  const su=u-6.25;
  if(!P.salvoLocked){
   P.salvoLocked=true;
   Q.lockMark={x:player.x,y:player.y,locked:false,t:0};
   Snd.play('retinaLockBeep',.85);
   // Ensure all 6 racks are loaded right before the 6-missile salvo so all 6 visibly launch & reload
   for(const id of ['left','right'])if(hc79Alive(b,id))for(let s=0;s<3;s++)Q.racks[id][s]=1;
   hc79Log(b,'skyram-6missile-lock');
  }
  if(Q.lockMark){
   Q.lockMark.t+=dt;
   if(su<.55){Q.lockMark.x=lerp(Q.lockMark.x,player.x,Math.min(1,dt*10));Q.lockMark.y=lerp(Q.lockMark.y,player.y,Math.min(1,dt*10));}
   else if(!Q.lockMark.locked){Q.lockMark.locked=true;Snd.play('retinaLockBeep',.95);}
  }
  if(su>=.58&&!P.salvoFired){
   P.salvoFired=true;P.next=su;P.sent=0;
  }
  if(P.salvoFired&&P.sent<3&&su>=P.next){
   const slot=P.sent++;
   if(hc79Alive(b,'left'))hc79Missile(b,'left',P,slot);
   if(hc79Alive(b,'right'))hc79Missile(b,'right',P,slot);
   P.next=su+.16;
  }
  if(su>1.65)Q.lockMark=null;
 }else{
  hc79Finish(b,P);return;
 }
 b._drawY=b.y;b.enter=false;
 b._noHit=(u>=1.05&&u<3.55)||b.y<viewTopY()-90||b.y>VH+90;
}
// Wingless 5-second constant 360-deg spin frenzy + bullet retina lock + accelerating heavy chin autocannons
function hc79SpinLock(b,Q,P,dt){
 const t=P.t,u=t-P.tell;
 Q.scale=1;Q.shadow=0;Q.bank=6;Q.bankAngle=0;
 b.x=lerp(b.x,worldWidth()/2+Math.sin(t*3.2)*58,Math.min(1,dt*4));
 b.y=lerp(b.y,182+Math.cos(t*4.1)*24,Math.min(1,dt*4));
 // Spins 360 degrees constantly while jerking to try to correct himself!
 const spinSpd=u<0?4.5:(7.2+clamp(u/P.active,0,1)*6.5);
 Q.spinRad=(Q.spinRad+dt*spinSpd+Math.sin(t*14)*dt*2.4)%TAU;
 if(Q.lockMark){
  Q.lockMark.t+=dt;
  Q.lockMark.x=lerp(Q.lockMark.x,player.x,Math.min(1,dt*11));
  Q.lockMark.y=lerp(Q.lockMark.y,player.y,Math.min(1,dt*11));
  if(u>=0&&!Q.lockMark.locked){Q.lockMark.locked=true;Snd.play('retinaLockBeep',.95);}
 }
 if(u<0){
  combatWarningTick(b,'hc79-spinlock-'+P.serial,t,P.tell);
 }else if(u<P.active){
  // Fires twin heavy chin cannons locked onto the retina target, accelerating faster and faster over 5s!
  const prog=clamp(u/P.active,0,1);
  const gap=lerp(.34,.095,prog*prog);
  if(u>=P.next){
   const tgt=Q.lockMark||{x:player.x,y:player.y};
   hc79HeavySlug(b,Q.chinSide++%2?'right':'left',tgt);
   P.next=u+gap;
  }
 }else{
  // Smoothly correct heading back to 0 during recovery
  const r=clamp((u-P.active)/P.recover,0,1);
  Q.spinRad=lerp(Q.spinRad,Q.spinRad>Math.PI?TAU:0,Math.min(1,dt*9));
  Q.lockMark=null;
  if(r>=1){Q.spinRad=0;hc79Finish(b,P);return;}
 }
 b._drawY=b.y;b.enter=false;b._noHit=false;
}
function hc79Run(b,Q,P,dt){
 const t=P.t,run=t-P.tell,side=P.side;
 if(run<0){
  const u=clamp(t/.52,0,1),ease=u*u*(3-2*u);
  b.x=lerp(P.origin.x,P.launchX,ease);b.y=lerp(P.origin.y,145,ease);
  if(!P.locked){
   const angle=Math.atan2(b.x-player.x,Math.max(120,player.y-b.y))*180/Math.PI;
   P.heading=hc79Face(Q,lerp(P.startBank,angle,ease));
   P.target={x:player.x,y:player.y};
   if(u===1){P.locked=true;P.launch={x:b.x,y:b.y};P.dx=(VH+230-b.y)*Math.cos(P.heading)/Math.sin(P.heading);hc79Log(b,'run-lock',{...P.launch,angle:P.heading});}
  }
  for(const id of ['left','right'])if(hc79TurretAlive(b,id))hc79Aim(b,id,P.target.x,Math.max(P.target.y,b.y+120),dt,P.locked);
  combatWarningTick(b,'hc79-'+P.serial,t,P.tell);
  if(t>=P.next&&t<P.tell-.08){hc79FirePair(b,P);P.next+=P.tune.gap;}
 }else if(run<.72){
  if(!P.dashCue){P.dashCue=true;Snd.play('overlordWind',.7);hc79Log(b,'attack-release',{kind:P.kind});}
  const u=clamp(run/.60,0,1),travel=u*(.45+.55*u);
  b.x=P.launch.x+P.dx*travel;b.y=lerp(P.launch.y,VH+230,travel);
 }else{
  const r=run-.72,u=clamp(r/2.18,0,1);
  if(!P.returned){P.returned=true;P.entryX=clamp(player.x,camLeftX()+150,camRightX()-150);P.next=1.02;P.sent=0;hc79Log(b,'dash-return');}
  b.x=lerp(P.entryX,worldWidth()/2,u)+side*65*Math.sin(Math.PI*u);
  b.y=lerp(viewTopY()-210,174,1-(1-u)*(1-u));
  hc79Face(Q,-side*20*Math.sin(2*Math.PI*u));
  if(r>=.32&&r<1.02)combatWarningTick(b,'hc79-in-'+P.serial,r-.32,.70);
  if(r>=P.next&&P.sent<P.waves*5){
   const i=P.sent%5,reverse=Math.floor(P.sent/5)%2;
   for(const id of ['left','right'])Q.turn[id]=hc79Fan(id,reverse?4-i:i);
   hc79FirePair(b,P);P.sent++;P.next+=i===4?.21:.067;
  }else if(r<1.02){
   for(const id of ['left','right'])Q.turn[id]=hc79Fan(id,0);
  }
 }
 b._drawY=b.y;b.enter=false;b._noHit=b.y<viewTopY()-90||b.y>VH+90;
 if(run>=.72+2.18+.35)hc79Finish(b,P);
}
function hc79Fan(id,i){return (id==='left'?1:-1)*(i-2)*(Math.PI/8);}
function hc79Cone(b,p,a,progress,width){
 combatWarningDraw(b,{x:p.x,y:p.y,ex:p.x+Math.cos(a)*800,ey:p.y+Math.sin(a)*800,width,progress,fieldOnly:true});
}
function hc79RunWarnings(b,Q,P){
 const r=P.t-P.tell-.72;
 if(P.t<P.tell){
  if(P.t<.86)for(const id of ['left','right'])if(hc79TurretAlive(b,id))
   hc79Cone(b,hc79Socket(b,id,'gun'),Math.PI/2+hc79BodyRad(b)+Q.turn[id],P.t/.86,32);
  hc79Cone(b,{x:b.x+Math.cos(P.heading)*80,y:b.y+Math.sin(P.heading)*80},P.heading,P.t/P.tell,120);
 }else if(r>=.32&&r<1.02){
  for(const id of ['left','right'])if(hc79TurretAlive(b,id)){
   const at=hc79Socket(b,id,'gun');
   hc79Cone(b,at,Math.PI/2+hc79BodyRad(b),(r-.32)/.70,68);
  }
 }else return;
 rd72Blit('asterisk',Math.floor(P.t*10)%8,b.x,Math.max(viewTopY()+32,b.y-126));
}
function hc79CheckWingStages(b,Q){
 // Two-stage destruction: turret breaks at 50% wing HP, exposing the wing; destroying both wings triggers 5s spinLock!
 for(const id of ['left','right']){
  const p=hc79Part(b,id);
  if(p&&!Q.turretDead[id]&&(p.destroyed||p.hp<=p.maxhp*.5)){
   Q.turretDead[id]=true;
   const tPos=hc79TurretJoint(b,id);
   explode(tPos.x,tPos.y,34,'orange');shake=Math.max(shake,5);
   Snd.play('overlordRocket',.75);hc79Log(b,'turret-destroyed',{part:id});
  }
 }
 if(!Q.frenzyDone&&!hc79Alive(b,'left')&&!hc79Alive(b,'right')&&Q.action?.kind!=='spinLock'){
  hc79Start(b,'spinLock');
 }
}
function hc79Tick(b,Q,P,dt){
 Q.age+=dt;
 // 2x faster realistic helicopter blade spin (96 fps across 16 cells)
 Q.rotor=Math.floor(b._r30.clock*(HC79_ART.rotorFps*2))%16;
 for(const id of ['left','right']){
  Q.kick[id]=Math.max(0,Q.kick[id]-dt);
  Q.chinKick[id]=Math.max(0,(Q.chinKick[id]||0)-dt*5.5);
  for(let s=0;s<3;s++){
   if(Q.racks[id][s]<1){
    if(Q.reload[id][s]>0)Q.reload[id][s]=Math.max(0,Q.reload[id][s]-dt);
    else Q.racks[id][s]=Math.min(1,Q.racks[id][s]+dt*2.4);
   }
  }
  const src=Q.sources[id];if(src){Object.assign(src,hc79Joint(b,id));src.dead=!hc79Alive(b,id)||!P||P.kind!=='missiles';}
 }
 hc79CheckWingStages(b,Q);
 P=Q.action;
 if(P?.kind==='skyRam1080'){P.t+=dt;hc79SkyRam(b,Q,P,dt);return;}
 if(P?.kind==='spinLock'){P.t+=dt;hc79SpinLock(b,Q,P,dt);return;}
 if(P?.kind==='dash'){P.t+=dt;hc79Run(b,Q,P,dt);return;}
 hc79Move(b,Q,P,dt);
 if(!P){b._r30.cd-=dt;if(Q.age>46&&V18.forms.filter(i=>j3State(b).hp[i]>0).length>1){j3Save(b);j3Morph(b,'home');return;}if(b._r30.cd<=0)hc79Start(b);return;}
 P.t+=dt;const active=P.t-P.tell;
 if(P.t<P.tell)combatWarningTick(b,'hc79-'+P.serial,P.t,P.tell);
 for(const id of ['left','right'])if(hc79TurretAlive(b,id)){
  if(P.kind==='guns'){if(P.t<P.tell*.7)hc79Aim(b,id,P.safeX+(id==='left'?-1:1)*P.laneOffset,P.safeY,dt);else hc79Aim(b,id,P.safeX+(id==='left'?-1:1)*P.laneOffset,P.safeY,dt,true);}
  else if(P.kind==='missiles'){if(P.t<P.tell*.72)hc79Aim(b,id,player.x,player.y,dt);}
  else hc79Aim(b,id,b.x+(id==='left'?-104:104),VH+300,dt);
 }
 if(P.kind==='guns'&&P.t>=P.tell*.7&&!P.locked){P.locked=true;hc79Log(b,'guns-committed',{safeX:P.safeX,safeY:P.safeY});}
 if(active>=0&&!P.fired){P.fired=true;hc79Log(b,'attack-release',{kind:P.kind});}
 if(active>=0&&active<P.active){
  if(P.kind==='guns'&&active>=P.next){hc79FirePair(b,P);if(P.sent%3===0)hc79HeavySlug(b,Q.chinSide++%2?'right':'left');P.sent++;P.next+=P.rank>=3?.10:P.rank>=2?.12:.145;}
  if(P.kind==='heavy'&&active>=P.next){hc79HeavySlug(b,Q.chinSide++%2?'right':'left');P.sent++;P.next+=P.rank>=3?.22:P.rank>=2?.26:.32;}
 }
 if(active>=P.active+P.recover)hc79Finish(b,P);
}
r30Tick=function(b,dt){if(!hc79Live(b)||rd30State(b).transition)return HC79.base.tick.apply(this,arguments);dt=clamp(dt||0,0,.05);j3Timers(b,dt);dr5TalkTick(b,dt);const N=b._r30.v18,Q=v17Clock(b);N.age+=dt;N.formClock+=dt;Q.t+=dt;Q.combat+=dt;Q.transition+=dt;weaponFeedbackLoop('overlordRotor',.32);hc79Tick(b,hc79State(b),N.attack?._hc79?N.attack:null,dt);};
target17Tick=function(b){if(hc79Own(b))return;return HC79.base.targetTick.apply(this,arguments);};
target17Draw=function(b){if(hc79Own(b))return;return HC79.base.targetDraw.apply(this,arguments);};
function hc79Geometry(b){
 const Q=hc79State(b),stamp=[b._r30.clock,b.x,b.y,Q.bank,Q.rotor,Q.turretDead.left,Q.turretDead.right,...b.parts.map(p=>+p.destroyed)].join(':');
 if(Q.rig?.stamp===stamp&&Q.rig.parts===b.parts)return Q.rig.rows;
 const rows=b.parts.filter(p=>!p.destroyed).map(p=>{
  const isWing=p.id==='left'||p.id==='right',tAlive=isWing&&!Q.turretDead[p.id];
  const a=p.id==='core'?HC79_ART.banks['core_'+Q.bank][Q.rotor]:hc79Pod(b,p.id);
  const pos=p.id==='core'?b:hc79Joint(b,p.id);
  const tPos=tAlive?hc79TurretJoint(b,p.id):null;
  return{_hc79:true,p,a,key:a.key,ax:pos.x,ay:pos.y,
   // While turret is alive, Retina & hitbox target ONLY the outer turret (wing is unshootable until turret dies!)
   turretOnly:tAlive,tx:tPos?tPos.x:pos.x+a.target[0],ty:tPos?tPos.y+18:pos.y+a.target[1],
   x:tPos?tPos.x:pos.x+a.target[0],y:tPos?tPos.y+18:pos.y+a.target[1],
   w:tAlive?36:a.w,h:tAlive?78:a.h,k:1,rot:0,alpha:1,anchor:[-a.offset[0],-a.offset[1]],spec:{role:p.id==='core'?'core':'weapon'},layer:p.id};
 });
 Q.rig={stamp,parts:b.parts,rows};return rows;
}
v18Rig=function(b){return hc79Own(b)?hc79Geometry(b):HC79.base.rig.apply(this,arguments);};
v19AtRect=function(v,x,y){
 if(!v._hc79)return HC79.base.at.apply(this,arguments);
 const b=boss,Q=b&&hc79Own(b)?hc79State(b):null;
 // Inverse-transform hit coordinates during spin or scale so hits always register accurately
 if(Q&&(Q.spinRad||Q.scale!==1)){
  const dx=(x-b.x)/(Q.scale||1),dy=(y-b.y)/(Q.scale||1),c=Math.cos(-Q.spinRad),s=Math.sin(-Q.spinRad);
  x=b.x+dx*c-dy*s;y=b.y+dx*s+dy*c;
 }
 // Wings are NOT shootable while their turret is alive — only the turret hitbox accepts hits!
 if(v.turretOnly)return Math.abs(x-v.tx)<=22&&Math.abs(y-v.ty)<=42;
 const a=v.a,xx=Math.floor(x-v.ax-a.offset[0]),yy=Math.floor(y-v.ay-a.offset[1]),row=a.spans[yy];
 if(!row)return false;for(let i=0;i<row.length;i+=2)if(xx>=row[i]&&xx<row[i+1])return true;return false;
};
function hc79White(key){
 let w=HC79.whiteCache.get(key);
 if(w)return w;
 if(!XART.rdy(key))return null;
 const src=XART.get(key),c=document.createElement('canvas');
 c.width=src.naturalWidth||src.width;c.height=src.naturalHeight||src.height;
 const g=c.getContext('2d');g.drawImage(src,0,0);
 g.globalCompositeOperation='source-in';g.fillStyle='#ffffff';g.fillRect(0,0,c.width,c.height);
 HC79.whiteCache.set(key,c);return c;
}
function hc79PartFlash(b,id){
 const p=hc79Part(b,id);
 return Math.max(b.flash||0,p?.flash||0)>.025&&Math.floor(efxClock*30)%2===0;
}
function hc79Blit(a,x,y,hit=false,g=ctx){const key=hit?HC79_ART.pages[a.key].hitKey:a.key;if(!XART.rdy(key))return false;g.drawImage(XART.get(key),...a.rect,Math.round(x+a.offset[0]),Math.round(y+a.offset[1]),a.w,a.h);return true;}
function hc79Bank(name,f,x,y,g=ctx){const rows=HC79_ART.banks[name];return hc79Blit(rows[((f|0)%rows.length+rows.length)%rows.length],x,y,false,g);}
function hc79DrawRacks(b,g=ctx){
 if(!XART.rdy('hc79_rack_missile'))return;
 const baseIm=XART.get('hc79_rack_missile'),Q=hc79State(b);
 for(const id of ['left','right']){
  if(!hc79Alive(b,id))continue;
  const hit=hc79PartFlash(b,id),im=hit?(hc79White('hc79_rack_missile')||baseIm):baseIm;
  const xs=id==='left'?[-95,-84,-73]:[73,84,95];
  for(let s=0;s<3;s++){
   const v=Q.racks[id][s];
   if(v<=0.02)continue;
   const ease=v*v*(3-2*v),slideY=lerp(-8,16,ease);
   g.save();g.globalAlpha=Math.min(1,v*1.4);
   g.drawImage(im,Math.round(xs[s]-im.width/2),Math.round(slideY));
   if(!hit&&v>.88&&v<1){g.globalCompositeOperation='lighter';g.globalAlpha=.45;g.drawImage(im,Math.round(xs[s]-im.width/2),Math.round(slideY));}
   g.restore();
  }
 }
}
function hc79DrawTurrets(b,g=ctx){
 if(!XART.rdy('hc79_wing_turret'))return;
 const baseIm=XART.get('hc79_wing_turret'),Q=hc79State(b);
 for(const id of ['left','right']){
  if(!hc79TurretAlive(b,id))continue;
  const im=hc79PartFlash(b,id)?(hc79White('hc79_wing_turret')||baseIm):baseIm;
  const lx=id==='left'?-112:112,ly=6,recoil=Q.kick[id]>.09?-5:Q.kick[id]>0?-2:0;
  g.save();g.imageSmoothingEnabled=false;g.translate(lx,ly);g.rotate(Q.turn[id]);
  if(id==='right')g.scale(-1,1);
  g.drawImage(im,Math.round(-im.width/2),Math.round(-16+recoil));
  g.restore();
 }
}
function hc79DrawChin(b,g=ctx){
 if(!XART.rdy('hc79_chin_cannon'))return;
 const baseIm=XART.get('hc79_chin_cannon'),im=hc79PartFlash(b,'core')?(hc79White('hc79_chin_cannon')||baseIm):baseIm,Q=hc79State(b);
 for(const side of ['left','right']){
  const kick=(Q.chinKick[side]||0)*11,lx=side==='left'?-25:25,ly=92-kick;
  g.drawImage(im,Math.round(lx-im.width/2),Math.round(ly));
  const fAge=b._r30.clock-(Q.chinFlash[side]||-99);
  if(fAge>=0&&fAge<.11){
   const k=1-fAge/.11;
   g.save();g.globalCompositeOperation='lighter';
   g.fillStyle=`rgba(255,140,36,${(.65*k).toFixed(2)})`;
   g.fillRect(Math.round(lx-8),Math.round(ly+im.height-2),16,Math.round(22*k));
   g.fillStyle=`rgba(255,245,190,${(.9*k).toFixed(2)})`;
   g.fillRect(Math.round(lx-4),Math.round(ly+im.height-1),8,Math.round(13*k));
   g.restore();
  }
 }
}
function hc79DrawEyes(b,g=ctx){
 if(hc79PartFlash(b,'core'))return;
 const Q=hc79State(b),steps=[.28,.48,.74,1,.74,.48],base=steps[Math.floor(Q.age*9)%steps.length];
 const boost=Q.action&&Q.action.t<Q.action.tell+Q.action.active?.35:0,power=clamp(base+boost,0,1);
 g.save();g.globalCompositeOperation='lighter';
 for(const ex of [-10,9]){
  const ey=85;
  g.fillStyle=`rgba(255,32,48,${(.45*power).toFixed(2)})`;g.fillRect(ex-5,ey-4,10,8);
  g.fillStyle=`rgba(255,120,60,${(.65*power).toFixed(2)})`;g.fillRect(ex-3,ey-2,6,5);
  g.fillStyle=`rgba(255,245,220,${(.85*power).toFixed(2)})`;g.fillRect(ex-2,ey-1,4,2);
 }
 g.restore();
}
function hc79DrawRotor(b,g=ctx){
 if(!XART.rdy('hc79_rotor_16bit'))return;
 const baseIm=XART.get('hc79_rotor_16bit'),im=hc79PartFlash(b,'core')?(hc79White('hc79_rotor_16bit')||baseIm):baseIm,Q=hc79State(b);
 const f=Q.rotor%16,sx=(f%4)*256,sy=Math.floor(f/4)*256;
 g.drawImage(im,sx,sy,256,256,-128,-143,256,256);
}
function hc79Body(b,g=ctx){
 const Q=hc79State(b),sc=Q.scale||1,spin=Q.spinRad||0,bankRad=(Q.bankAngle||0)*Math.PI/180;
 // Dark ground shadow underneath during Large North Pass & South Descend
 if(Q.shadow>0.01){
  g.save();g.translate(Math.round(b.x+32*sc),Math.round(b.y+58*sc));g.rotate(spin+bankRad);g.scale(sc*.92,sc*.92);
  g.globalAlpha=Q.shadow;g.fillStyle='#04060a';
  g.beginPath();g.ellipse(0,8,58,125,0,0,TAU);g.fill();
  g.beginPath();g.ellipse(0,6,118,34,0,0,TAU);g.fill();
  g.restore();
 }
 g.save();g.imageSmoothingEnabled=false;
 g.translate(Math.round(b.x),Math.round(b.y));
 if(spin)g.rotate(spin);
 if(sc!==1)g.scale(sc,sc);
 // Local-space layers (with bankAngle applied to modular pieces)
 g.save();g.rotate(bankRad);
 hc79DrawRacks(b,g);
 hc79DrawChin(b,g);
 g.restore();
 // Core & fixed stub-wings (already bank-baked in atlas, drawn centered at 0,0)
 for(const v of hc79Geometry(b))hc79Blit(v.a,v.ax-b.x,v.ay-b.y,Math.max(b.flash||0,v.p.flash||0)>.025&&Math.floor(efxClock*30)%2===0,g);
 g.save();g.rotate(bankRad);
 hc79DrawTurrets(b,g);
 hc79DrawEyes(b,g);
 hc79DrawRotor(b,g); // Always ON TOP of fuselage, fixed wings, missiles, and rotating turrets!
 g.restore();
 g.restore();
 HC79.draws.body=(HC79.draws.body||0)+1;
}
v19Body=function(b){return hc79Own(b)?hc79Body(b):HC79.base.body.apply(this,arguments);};
rd30Plate=function(b){if(!hc79Own(b))return HC79.base.plate.apply(this,arguments);const c=document.createElement('canvas');c.width=c.height=768;const g=c.getContext('2d');for(const v of hc79Geometry(b))hc79Blit(v.a,384+v.ax-b.x,384+v.ay-b.y,false,g);return c;};
function hc79SpinWarn360(b,progress){
 const base=progress*.65;
 for(let i=0;i<8;i++){
  const a=base+i*TAU/8;
  combatWarningDraw(b,{x:b.x,y:b.y,ex:b.x+Math.cos(a)*640,ey:b.y+Math.sin(a)*640,width:28,progress,fieldOnly:true});
 }
 if(typeof archonSpinIconDraw==='function'){
  archonSpinIconDraw(clamp(Math.round(b.x)-152,camLeftX()+10,camRightX()-66),Math.round(b.y)+92,progress,56);
 }
}
function hc79Warnings(b){
 const Q=hc79State(b),P=Q.action;
 if(Q.lockMark&&XART.rdy('archon_lock_1212')){
  const m=Q.lockMark,w=m.locked?54:Math.round(78-clamp(m.t/.55,0,1)*24);
  ctx.save();ctx.imageSmoothingEnabled=false;
  ctx.shadowColor=m.locked?'#ff173e':'#ffaa22';ctx.shadowBlur=m.locked?12:6;
  ctx.drawImage(XART.get('archon_lock_1212'),Math.round(m.x-w/2),Math.round(m.y-w/2),w,w);
  ctx.restore();
 }
 if(P?.kind==='dash')return hc79RunWarnings(b,Q,P);
 // 360-deg spin FOV + spin icon right before skyRam1080's 360->1080 spin!
 if(P?.kind==='skyRam1080'){
  const u=P.t-P.tell;
  if(u>=3.10&&u<3.85){
   const k=clamp((u-3.10)/.75,0,1);
   hc79SpinWarn360(b,k);
   rd72Blit('asterisk',Math.floor(P.t*10)%8,b.x,Math.max(viewTopY()+32,b.y-126));
   return;
  }
 }
 if(!P||P.t>=P.tell)return;
 const u=P.t/P.tell;
 if(P.kind==='guns'){
  for(const id of ['left','right'])if(hc79TurretAlive(b,id)){
   const m=hc79Socket(b,id,'gun');
   hc79Cone(b,m,Math.PI/2+hc79BodyRad(b)+Q.turn[id],u,32);
  }
 }else if(P.kind==='missiles'){
  for(const id of ['left','right'])if(hc79Alive(b,id)){
   const m=hc79MissileSlotPos(b,id,1);
   hc79Cone(b,m,Math.PI/2+hc79BodyRad(b),u,38);
  }
 }else if(P.kind==='heavy'){
  for(const side of ['left','right']){
   const m=hc79ChinSocket(b,side);
   hc79Cone(b,m,m.ang,u,26);
  }
 }else if(P.kind==='spinLock'){
  hc79SpinWarn360(b,u);
  for(const side of ['left','right']){
   const m=hc79ChinSocket(b,side);
   hc79Cone(b,m,Q.lockMark?Math.atan2(Q.lockMark.y-m.y,Q.lockMark.x-m.x):m.ang,u,24);
  }
 }else if(P.kind==='skyRam1080'){
  hc79Cone(b,{x:P.ramX,y:b.y},Math.PI/2,u,140);
 }
 rd72Blit('asterisk',Math.floor(P.t*10)%8,b.x,Math.max(viewTopY()+32,b.y-126));
}
v18Warnings=function(b){if(hc79Own(b))return hc79Warnings(b);return HC79.base.warnings.apply(this,arguments);};
r30DrawBoss=function(b){
 if(!hc79Live(b))return HC79.base.draw.apply(this,arguments);
 hc79Warnings(b);
 hc79Body(b);
 const Q=hc79State(b);
 for(const id of ['left','right'])if(hc79TurretAlive(b,id)&&b._r30.clock-Q.flash[id]<.14){
  const missile=Q.action?.kind==='missiles',m=hc79Socket(b,id,missile?'missile':'gun'),a=Math.PI/2+hc79BodyRad(b)+Q.turn[id],d=hc79Dir(a),f=Math.min(3,Math.floor((b._r30.clock-Q.flash[id])/.14*4));
  if(missile)rd72Blit('missile_muzzle',f*64+rd72Dir(a),m.x,m.y);else hc79Bank('muzzle',f*64+d,m.x,m.y);
 }
};
target17BossContact=function(b,x,y){if(!hc79Own(b))return HC79.base.contact.apply(this,arguments);return hc79Live(b)&&!b._noHit&&hc79Geometry(b).some(v=>v19AtRect(v,x,y));};
function hc79Rupture(b,p,base,args){
 if(!hc79Own(b))return base.apply(null,args);
 const v=hc79Geometry(b).find(v=>v.p===p);
 if(!v||p._hc79Broken)return;p._hc79Broken=true;
 const Q=hc79State(b);Q.turretDead[p.id]=true;
 for(const dx of [-v.w*.25,0,v.w*.25])explode(v.x+dx,v.y,36,'orange');
 const src=Q.sources[p.id];if(src){src.dead=true;for(const L of playerLocks)if(L.src===src)for(const sh of L.launches)sh.done=true;}
 hc79Log(b,'wing-destroyed',{part:p.id,x:v.x,y:v.y});
}
v18Rupture=function(b,p){return hc79Rupture(b,p,HC79.base.rupture,arguments);};
v19Rupture=function(b,p){return hc79Rupture(b,p,HC79.base.donor,arguments);};
v18Clear=function(b){hc79Cancel(b);return HC79.base.clear.apply(this,arguments);};
function hc79Projectile(q){
 if(q?._hc79Type==='heavySlug'){
  const a=Math.atan2(q.vy,q.vx);
  ctx.save();ctx.imageSmoothingEnabled=false;ctx.translate(Math.round(q.x),Math.round(q.y));ctx.rotate(a-Math.PI/2);
  ctx.fillStyle='rgba(255,64,28,0.55)';ctx.fillRect(-7,-28,14,22);
  ctx.fillStyle='#cc1f26';ctx.fillRect(-6,-14,12,28);
  ctx.fillStyle='#ff9a2e';ctx.fillRect(-4,-10,8,24);
  ctx.fillStyle='#fff6cc';ctx.fillRect(-2,-4,4,16);
  ctx.restore();return true;
 }
 if(q?._hc79Type==='gun'){hc79Bank('round',Math.min(5,Math.floor((q.t||0)/.024))*64+hc79Dir(Math.atan2(q.vy,q.vx)),q.x,q.y);return true;}
 if(q?._hc79Type==='missile'){rd72Blit('missile',(Math.floor((efxClock-q._hc79Born)*24)%4)*64+rd72Dir(Math.atan2(q.vy,q.vx)),q.x,q.y);return true;}
 return false;
}
drawCombatFinalProjectile=function(q){return hc79Projectile(q)||HC79.base.projectile.apply(this,arguments);};
ovSonicProjectileDraw=function(q){return hc79Projectile(q)||HC79.base.sonic.apply(this,arguments);};
enemyOrdnanceCanIntercept=function(q){return q?._hc79Owner?(q._hc79Type==='missile'):HC79.base.intercept.apply(this,arguments);};
s3kOrdnanceRules=function(q){if(q?._hc79Owner&&q._hc79Type!=='missile'){q._weaponProof=true;q._shootable=false;delete q.hp;return;}return HC79.base.rules.apply(this,arguments);};
ad20Scene=function(b,theme,wire=false){if(theme!=='jungle')return HC79.base.scene.apply(this,arguments);const t=b._r30.clock||0,draw=(name,rate)=>{const a=HC79_ART.arena[name];if(!XART.rdy(a.key))return;const y=Math.floor(t*rate)%a.h;for(let n=-1;n<2;n++)ctx.drawImage(XART.get(a.key),0,y+n*a.h);HC79.draws[name]=(HC79.draws[name]||0)+1;};draw(wire?'wire':'ground',12);if(!wire)draw('canopy',28);return true;};
globalThis.BOF_DRACODIA_HELICOPTER_1030=HC79;
