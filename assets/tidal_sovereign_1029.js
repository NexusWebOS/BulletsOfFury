'use strict';
/* TS58: immediate water Sovereign; actual sockets, liquid charge, finite water turns. */
const TS58={events:[],owners:new Set(),serial:0,jetGlow:null,base:{bossSpawn:spawnBoss,init:s9FusionBossInit,tick:s9FusionBossTick,draw:shipBossDraw,mount:shipBossMount,hit:hitBoss,test:bossHitTest,clamp:er26DamageClamp,targets:retinaBossTargets,load:stageLoadBegin,update:updatePlay,projectile:drawCombatFinalProjectile,intercept:enemyOrdnanceCanIntercept,element:enemyOrdnanceElement,rules:s3kOrdnanceRules,spawn:spawnEnemy,enemy:s8MegaTick,enemyDraw:drawEnemy,ready:target17Ready,bg:drawBG}};
for(const[n,a]of Object.entries(TS58_ART)){ER28_ART['ts58_'+n]=a;XART._src[a.key]=a.path;}
// The Stage 9 miniboss uses two nacelles, a pressure keel, and an aft jet pump.
const TIDAL_JET_MUZZLE_ART={key:'ts58_jet_muzzle',path:'assets/game/levels/stage_09/boss/tidal_jet_1202/turret_muzzle_flash.png',cw:64,ch:80,cols:4,frames:4,pivot:[32,6]};
for(const art of [TIDAL_JET_ART.hull,TIDAL_JET_ART.rupture,TIDAL_JET_MUZZLE_ART]){
 ER28_ART[art.key]=art;
 XART._src[art.key]=art.path;
}
const TIDAL_JET_DRAW_ORDER=[1,0,2,3];
const TIDAL_JET_SOCKETS={L:[86,224],R:[232,224],C:[160,236],circleL:[86,66],circleR:[232,66]};
const TIDAL_JET_DIFFICULTY={
 easy:{fan:[-.24,0,.24],cadence:.44,extraTell:.35,speed:245},
 normal:{fan:[-.36,-.18,0,.18,.36],cadence:.32,extraTell:.18,speed:275},
 hard:{fan:[-.42,-.21,0,.21,.42],cadence:.26,extraTell:.08,speed:295},
 furious:{fan:[-.48,-.32,-.16,0,.16,.32,.48],cadence:.24,extraTell:0,speed:315},
 insanity:{fan:[-.54,-.36,-.18,0,.18,.36,.54],cadence:.22,extraTell:0,speed:330}
};
function tidalJet(b){return !!(b?.mini&&b._ts58&&b===subBoss);}
function tidalJetParts(b){
 // Spawn finalizes difficulty and co-op HP after the encounter initializer.
 const T=b._ts58;
 if(!T.parts){
  const pod=b.maxhp/4;
  const pump=Math.round(b.maxhp*.175);
  T.parts=[pod,b.maxhp-2*pod-pump,pod,pump].map((hp,i)=>({hp,maxhp:hp,index:i,flash:0,dead:false}));
 }
 return T.parts;
}
function tidalJetSlots(b,slots){
 if(!tidalJet(b))return slots;
 const parts=tidalJetParts(b);
 return slots.filter(slot=>!parts[slot.endsWith('L')?0:slot.endsWith('R')?2:slot==='C'?3:1].dead);
}
function tidalJetPartAt(b,x,y){
 if(b.dead||b.enter||b._ts58.protected)return null;
 return tidalJetHullPixel(b,x,y);
}
function tidalJetHullPixel(b,x,y){
 let px=x-Math.round(b.x),py=y-Math.round(b._drawY??b.y);
 const ang=b._ts58?.angle||0;
 if(Math.abs(ang)>.005){
  const c=Math.cos(-ang),s=Math.sin(-ang);
  const rx=px*c-py*s,ry=px*s+py*c;
  px=Math.round(rx);py=Math.round(ry);
 }
 const [ox,oy]=TIDAL_JET_ART.hull.pivot,parts=tidalJetParts(b);
 for(let i=TIDAL_JET_DRAW_ORDER.length-1;i>=0;i--){
  const index=TIDAL_JET_DRAW_ORDER[i],part=parts[index],bounds=TIDAL_JET_ART.bounds[index];
  if(part.dead||px+ox<bounds[0]||px+ox>=bounds[2]||py+oy<bounds[1]||py+oy>=bounds[3])continue;
  if(er28AlphaAt('ts58_jet_hull',index,px,py))return part;
 }
 return null;
}
function tidalJetBreak(b,p){
 const T=b._ts58,[mx,my]=TIDAL_JET_ART.mounts[p.index],[ox,oy]=TIDAL_JET_ART.hull.pivot;
 const float=SG26.context?.b===b?SG26.context.q.next:0;
 p.dead=true;
 p.rupture={time:T.clock,x:Math.round(b.x)+mx-ox,y:Math.round((b._drawY??b.y)+float)+my-oy};
 if(p.index===1){
  // The last piece owns the visible break. Native dying time and rewards still run.
  b._deathFxStarted=true;
  combatAudio0927(p,'combatModule0927',.18);
  ts58Log('pressure-core-lost',{hp:b.hp});
  return;
 }
 const slot=p.index===0?'L':p.index===2?'R':'C';
 const fromSlot=s=>s?.endsWith(slot);
 T.flashes=T.flashes.filter(f=>!fromSlot(f.slot));
 for(const q of eBullets)if(q._ts58Owner===b&&fromSlot(q._tidalSlot))q.dead=true;
 for(const g of T.grenades||[])if(fromSlot(g.slot)){g.dead=true;g.target.cancelled=true;}
 T.pendingRain=(T.pendingRain||[]).filter(r=>!fromSlot(r.slot));
 T.markers=T.markers.filter(m=>!m.cancelled&&!fromSlot(m.slot));
 combatAudio0927(b,'cfComboWater',.12);
 combatAudio0927(p,'combatModule0927',.18);
 shake=Math.max(shake,p.index===3?3:4);
 // Water-Pressure Surge: rupturing a pressurized nacelle/pump vents water lances + water splash bursts (pure water, no purple/ice).
 const surgeCount=(diffKey==='easy'?8:diffKey==='normal'?10:12);
 const sx=p.rupture.x,sy=p.rupture.y;
 T.bursts??=[];T.bursts.push({x:sx,y:sy,t:0,life:.65});
 for(let i=0;i<surgeCount;i++){
  const a=i*TAU/surgeCount+(p.index*.22);
  if(i%2===0)ts58Shot(b,'C',a,240,'native',{_worldOrigin:{x:sx,y:sy},_proj:'s9needle'});
  else ts58Shot(b,'C',a,205,'spray',{_worldOrigin:{x:sx,y:sy}});
 }
 if(typeof groundTargetingSpawn==='function'&&player&&!player.dead){
  const offsets=p.index===3?[-68,0,68]:[-56,56];
  for(const ox2 of offsets){
   groundTargetingSpawn({kind:'water',x:clamp(player.x+ox2,camLeftX()+46,camRightX()-46),y:clamp(player.y,viewTopY()+150,VH-42),warn:1.05,track:false,lane:false,radius:34,owner:b});
  }
 }
 if(Audio?.SFX?.waterSplash)Audio.SFX.waterSplash();
 T.surgeFlash=.45;
 ts58Log(p.index===3?'aft-pump-lost':'pressure-pod-lost',{slot,hp:b.hp,surgeCount});
}
function tidalJetTargets(b){
 if(b.dead||b.enter||b._ts58.protected)return [];
 const parts=tidalJetParts(b),podsAlive=!(parts[0].dead&&parts[2].dead);
 return parts.filter(p=>!p.dead&&((p.index===0||p.index===2)||!podsAlive&&(p.index===3||parts[3].dead))).map(p=>{
  if(p.target)return p.target;
  const x=[86,160,232,160][p.index],id=['port nacelle','pressure core','starboard nacelle','aft jet pump'][p.index];
  const state=()=>({hp:p.hp,dead:p.dead||b.dead||b.enter||b._ts58.protected,x:b.x+x-160,y:(b._drawY??b.y)+(p.index===3?85:-4)});
  const target=retinaImpactTarget(b,id,'pressure module',state,p.index===1||p.index===3?86:154,p.index===3?64:256);
  target._spaceContact=shot=>{
   const w=(shot.w||8)/2,h=(shot.h||12)/2;
   return [[0,0],[0,-h],[0,h],[-w,0],[w,0]].some(([dx,dy])=>tidalJetPartAt(b,shot.x+dx,shot.y+dy)===p);
  };
  p.target=target;return target;
 });
}
const TIDAL_JET_HIT=hitSubBoss;
hitSubBoss=function(dmg,hx,hy){
 const b=subBoss;
 if(!tidalJet(b))return TIDAL_JET_HIT.apply(this,arguments);
 if(b.dead||b.enter||b._ts58.protected)return;
 const parts=tidalJetParts(b);
 const p=Number.isFinite(hx)&&Number.isFinite(hy)?tidalJetPartAt(b,hx,hy):[parts[0],parts[2],parts[3],parts[1]].find(q=>!q.dead);
 if(!p||p.dead)return;
 if((p.index===1||p.index===3)&&(!parts[0].dead||!parts[2].dead||p.index===1&&!parts[3].dead)){
  weaponHitSfx('shield');b._ts58.deflect=.13;return;
 }
 const before=b.hp;b._ts58.hitPart=p;
 try{TIDAL_JET_HIT.apply(this,arguments);}finally{b._ts58.hitPart=null;}
 const damage=before-b.hp;
 if(damage<=0)return;
 p.hp=Math.max(0,p.hp-damage);markHit(p,.16);
 if(p.hp<1e-6){p.hp=0;tidalJetBreak(b,p);}
 if(b.dead)ts58Clear(b);
};
const TIDAL_JET_PART=subBossHitPart;
subBossHitPart=function(x,y){
 if(tidalJet(subBoss))return tidalJetPartAt(subBoss,x,y);
 return TIDAL_JET_PART.apply(this,arguments);
};
// Separate countdown gate: the global .90s alertDanger gate skips the .75s middle warning.
for(const [key,uri,g,min]of [
 ['tidalWaterWave','assets/game/levels/stage_09/boss/tidal_sovereign_1029/audio/tidal_wave_rush_1029.mp3',.76,.8],
 ['tidalWallAlert',BOFA.sfx.alertDanger,.48,.4]]){
 const slots=[],list=[];BOFA.sfx[key]=uri;
 for(let i=0;i<2;i++)Object.defineProperty(list,i,{enumerable:true,get(){
  if(!slots[i])slots[i]={el:new window.Audio(),uri,attached:false,used:0};return Snd._touchVoice(slots[i]);}});
 Snd.pools[key]={list,slots,i:0};Snd.TAME[key]={g,native:true,min};Audio.SFX[key]=()=>Snd.play(key);
}
function ts58Own(b){return run.stage===9&&(b===boss||b===subBoss)&&b?._ts58&&b._ship==='tidalsovereign';}
function ts58Log(event,data={}){TS58.events.push({event,time:efxClock,...data});if(TS58.events.length>1800)TS58.events.shift();}
function ts58Blit(n,f,x,y){return er28Blit('ts58_'+n,f,x,y);}
function ts58Move(b,x,y){b.x=x;b.y=b._drawY=y;}
function ts58Point(b,slot){
 const p=(tidalJet(b)?TIDAL_JET_SOCKETS:WT25_ART.sockets)[slot]||[160,128];
 let dx=p[0]-160,dy=p[1]-128;
 const ang=tidalJet(b)?(b._ts58?.angle||0):0;
 if(Math.abs(ang)>.005){const c=Math.cos(ang),s=Math.sin(ang);const rx=dx*c-dy*s,ry=dx*s+dy*c;dx=rx;dy=ry;}
 return{x:b.x+dx,y:(b._drawY??b.y)+dy};
}
shipBossMount=function(b,s){return ts58Own(b)?ts58Point(b,s):TS58.base.mount.apply(this,arguments);};
target17Ready=function(b){return ts58Own(b)?false:TS58.base.ready.apply(this,arguments);};
stageLoadBegin=function(n,keys){if(n===9)Snd.prepare(['bossfireTidalfusion','bossWeaponCharge','cfComboWater','combatModule0927','combatOrb0927','jetDash','tidalWaterWave','tidalWallAlert']);
 const names=Object.keys(TS58_ART).filter(k=>n===9?!k.startsWith('sentinel'):n===8?k.startsWith('sentinel'):false);
 return TS58.base.load.call(this,n,[...(keys||[]),...names.map(k=>TS58_ART[k].key),...(n===9?['ts58_jet_hull','ts58_jet_break','ts58_jet_muzzle',HH52_ART.star.key,...['field','symbol'].flatMap(r=>['green','yellow','red'].map(c=>'rk50_'+r+'_'+c))]:[])]);};
s9FusionBossInit=function(b,baseHp){if(run.stage!==9)return TS58.base.init.apply(this,arguments);
 shipBossInit(b,'tidalsovereign');b.kind='tidalsovereign';b._s9fusion={phase:'tidal',t:0,baseHp};late27Init(b,'tidal');b._late27.suspended=true;
 b._ts58={nativeHP:b.maxhp,clock:0,t:0,seq:0,half:false,mode:'entry',phase:'entry',protected:true,dark:0,angle:0,vx:0,vy:0,jukeT:0,jukeTarget:null,from:{x:worldWidth()/2,y:-180},home:{x:worldWidth()/2,y:158},markers:[],geysers:[],waves:[],flashes:[],charge:0,hit:new Map()};
 b.enter=true;ts58Move(b,worldWidth()/2,-180);b.fireCd=999;b._sba=null;b._s9Beam=null;b._s9Cascade=null;TS58.owners.add(b);ts58Log('immediate-water-entry',{hp:b.hp,maxhp:b.maxhp});return true;};
spawnBoss=function(){const r=TS58.base.bossSpawn.apply(this,arguments);if(ts58Own(boss)&&boss._ts58.mode==='entry')boss.hp=boss.maxhp=boss._ts58.nativeHP;return r;};
function ts58ClearShots(b){for(const q of eBullets)if(q._ts58Owner===b)q.dead=true;const T=b._ts58;T.markers=[];T.geysers=[];T.waves=[];T.flashes=[];T.grenades=[];T.bursts=[];T.pendingRain=[];if(typeof groundTargetingCancel==='function')groundTargetingCancel(b);}
function ts58Clear(b){if(!b?._ts58)return;ts58ClearShots(b);TS58.owners.delete(b);}
function ts58Set(b,kind){if(kind==='rollers')kind='grenades';const T=b._ts58;T.lastMode=T.mode;T.mode=kind;T.phase='charge';T.t=0;T.next=0;T.shots=0;T.charge=0;T.protected=false;T.from={x:b.x,y:b.y};T.aim={x:player.x,y:player.y};T.locked=false;T.jukeT=0;T.jukeTarget=null;
 T.warm=kind==='grenades'?1.75:kind==='tidal'?FIRE_ALERT_STEP*3+FIRE_ALERT_HOLD:kind==='rain'?1.45:kind==='slide'?1.35:kind==='lamp'?2.0:kind==='mistlaser'?1.15:kind==='waterballs'?1.25:kind==='flyby'?0.95:kind==='crossjet'?1.05:1.05;
 T.live=kind==='bullets'?2.6:kind==='crossjet'?2.5:kind==='mistlaser'?3.0:kind==='waterballs'?3.4:kind==='flyby'?4.4:kind==='mortars'?3.2:kind==='grenades'?2.4:kind==='tidal'?4.2:kind==='rain'?3.0:kind==='lamp'?5.8:5.1;if(diffKey==='hard'){if(kind!=='tidal')T.warm+=.12;T.live=kind==='bullets'?2.4:kind==='crossjet'?2.3:kind==='mistlaser'?2.8:kind==='waterballs'?3.1:kind==='mortars'?2.7:kind==='rain'?2.7:kind==='lamp'?4.6:T.live;}T.tail=0;T.home.x=(camLeftX()+camRightX())/2;
 if(tidalJet(b)&&kind!=='tidal')T.warm+=(TIDAL_JET_DIFFICULTY[diffKey]||TIDAL_JET_DIFFICULTY.normal).extraTell-(diffKey==='hard'?.12:0);
 if(kind==='tidal'){
  T.laneBounds={left:camLeftX(),width:viewW()};
  const presets=tidalJet(b)?[[.22,.50,.78],[.18,.44,.76],[.24,.56,.82],[.18,.50,.82]]:[[.22,.5,.78]];
  const chosen=presets[Math.floor(Math.random()*presets.length)].slice();
  if(tidalJet(b)){
   const order=Math.floor(Math.random()*3);
   if(order===1)chosen.reverse();
   else if(order===2){const mid=chosen[1];chosen[1]=chosen[2];chosen[2]=mid;}
  }
  T.lanes=chosen.map(p=>T.laneBounds.left+T.laneBounds.width*p);T.waveShown=0;
 }
 if(kind==='flyby'){
  const side=Math.random()<.5?-1:1;
  T.fly={side,startX:side<0?camLeftX()+125:camRightX()-125,endX:side<0?camRightX()-125:camLeftX()+125,y:viewTopY()+155+Math.random()*65};
 }
 if(kind==='slide')T.slideX=clamp(player.x,camLeftX()+95,camRightX()-95);
 combatAudio0927(b,'bossWeaponCharge',.2);ts58Log('water-attack-start',{kind,half:T.half,warm:T.warm});}
function ts58Next(b){
 const T=b._ts58,jet=tidalJet(b),book=T.half?(jet?['mistlaser','waterballs','flyby','crossjet','bullets','tidal','slide']:['lamp','grenades','rain','slide','tidal','mortars','bullets']):(jet?['mistlaser','waterballs','bullets','crossjet','flyby','tidal']:['bullets','mortars','grenades','tidal','rain','slide']);
 const usable=jet&&!tidalJetSlots(b,['L','R']).length?['tidal','slide']:book;
 T.seq++;
 if(!jet||usable.length<=1){ts58Set(b,usable[(T.seq-1)%usable.length]);return;}
 const pool=usable.filter(k=>k!==T.mode);
 const choices=pool.length?pool:usable;
 const pxRatio=clamp((player.x-camLeftX())/Math.max(1,viewW()),0,1);
 const pyRatio=clamp((player.y-viewTopY())/Math.max(1,VH-viewTopY()),0,1);
 const corner=pxRatio<.26||pxRatio>.74,center=pxRatio>=.35&&pxRatio<=.65,high=pyRatio<.62;
 const weights=choices.map(k=>{
  let w=1.0;
  if(corner&&(k==='flyby'||k==='waterballs'||k==='slide'))w+=1.4;
  if(center&&(k==='mistlaser'||k==='crossjet'||k==='bullets'||k==='tidal'))w+=1.25;
  if(high&&(k==='flyby'||k==='waterballs'||k==='mistlaser'))w+=1.1;
  if(T.half&&(k==='mistlaser'||k==='waterballs'||k==='flyby'))w+=.75;
  return w;
 });
 let r=Math.random()*weights.reduce((a,c)=>a+c,0),pick=choices[0];
 for(let i=0;i<choices.length;i++){r-=weights[i];if(r<=0){pick=choices[i];break;}}
 ts58Set(b,pick);
}
function ts58Half(b){const T=b._ts58;ts58ClearShots(b);T.half=true;T.mode='half';T.phase='fill-centre';T.t=0;T.charge=0;T.protected=true;T.from={x:b.x,y:b.y};T.seq=0;
 combatAudio0927(b,'bossWeaponCharge',.2);ts58Log('half-health-fill',{hp:b.hp,maxhp:b.maxhp});}
er26DamageClamp=function(b,d){const v=TS58.base.clamp.apply(this,arguments);if(!ts58Own(b))return v;const T=b._ts58;if(T.protected||b.enter)return 0;const available=T.hitPart?Math.min(T.hitPart.hp,v):v;return !T.half?Math.min(available,Math.max(0,b.hp-b.maxhp*.5)):available;};
hitBoss=function(){const b=boss,r=TS58.base.hit.apply(this,arguments);if(ts58Own(b)&&!b.dead&&!b._ts58.half&&b.hp<=b.maxhp*.5+.001)ts58Half(b);if(b?.dead&&b._ts58)ts58Clear(b);return r;};
function ts58HullAt(b,x,y){
 if(tidalJet(b))return !!tidalJetPartAt(b,x,y);
 return ts58Own(b)&&!b.dead&&!b.enter&&!b._ts58.protected&&
  er28AlphaAt('ts58_body_hit',0,x-b.x,y-(b._drawY??b.y));
}
bossHitTest=function(x,y){if(!ts58Own(boss))return TS58.base.test.apply(this,arguments);
 const yes=ts58HullAt(boss,x,y);if(yes){_lastHitX=x;_lastHitY=y;}return yes;};
retinaBossTargets=function(b){if(tidalJet(b))return tidalJetTargets(b);return ts58Own(b)&&(b._ts58.protected||b.enter||b.y<-100||b.y>VH+100)?[]:TS58.base.targets.apply(this,arguments);};
function ts58Flash(b,slot){b._ts58.flashes.push({slot,t:0});}
function ts58Shot(b,slot,a,speed,kind='slug',extra={}){if(tidalJet(b)&&!extra._worldOrigin&&!tidalJetSlots(b,[slot]).length)return null;if(eBullets.filter(q=>q._ts58Owner===b&&!q.dead).length>=110)return null;const dy=SG26.context?.b===b?SG26.context.q.next:0,p=extra._worldOrigin?{x:extra._worldOrigin.x,y:extra._worldOrigin.y-dy}:ts58Point(b,slot),projType=extra._proj||'s9pair',q=eShootT(p.x,p.y,a,speed/60,projType,{owner:b,noMuzzle:true,silent:true,w:kind==='lamp'?30:12,h:kind==='lamp'?30:12});if(!q)return null;
 Object.assign(q,{_ts58Owner:b,_tidalSlot:slot,_ts58Born:b._ts58.clock,_ts58:kind,_weaponProof:true,_shootable:false,_s3kOriginalProof:false,_noArsenal:true,homing:false,_ts60Dir:clamp(Math.round((a-Math.PI/2)/.12)+2,0,4),_ts60Birth:{x:p.x,y:p.y+dy},...extra});q.vx=Math.cos(a)*speed/60;q.vy=Math.sin(a)*speed/60;delete q.hp;if(!extra._worldOrigin)ts58Flash(b,slot);if(kind==='slug'||kind==='jet')ts58Log('water-muzzle-release',{kind,slot,a,x:p.x,y:p.y+dy});return q;}
function ts58Mark(b,x,y,delay=1.5,source='mortar',q=null){const T=b._ts58;if(T.markers.length>=12)return;
 const M={id:++TS58.serial,x:clamp(x,camLeftX()+42,camRightX()-42),y:clamp(y,viewTopY()+100,VH-42),t:0,warm:delay,source,q};T.markers.push(M);ts58Log('ground-water-mark',{x:M.x,y:M.y,warm:delay,source});return M;}
function ts58Mortar(b,slot,x,y,from=null,source='mortar'){const p=from||ts58Point(b,slot),dy=SG26.context?.b===b?SG26.context.q.next:0,q=ts58Shot(b,slot,Math.PI/2,0,'mortar');if(!q)return;if(from){q.x=p.x;q.y=p.y-dy;b._ts58.flashes.pop();}else p.y+=dy;const M=ts58Mark(b,x,y,1.5,source,q);if(!M){q.dead=true;return;}q._ts58Flight={start:p,target:M,t:0,dur:1.5};combatAudio0927(b,'bossfireTidalfusion',.15);}
function ts58Wave(b,x,y,speed=165,small=false){const T=b._ts58;if(T.waves.length>=14)return;T.waves.push({x,y,t:0,speed:small?speed:(VH+300)/FIRE_CROSS,small});combatAudio0927(b,small?'cfComboWater':'tidalWaterWave',.2);ts58Log('tidal-wave',{x,y,small});}
function ts58WaveFrame(W){const phase=Math.floor(W.t*13)%8;if(W.small)return phase;const width=210*(.9+clamp(W.t/FIRE_CROSS,0,1)*1.25),size=clamp(Math.round((width-190)/262*5),0,5);return size*8+phase;}
function ts58Impact(b,M){if(M.source==='fan-grenade'){if(M.grenade)M.grenade.dead=true;ts60Burst(b,M.x,M.y);return;}const T=b._ts58;T.geysers.push({x:M.x,y:M.y,t:0,life:1.35});combatAudio0927(b,'cfComboWater',.12);
 if(tidalJet(b)){
  T.geyserCount=(T.geyserCount||0)+1;
  const shards=T.half?8:6;
  for(let i=0;i<shards;i++)ts58Shot(b,'C',i*TAU/shards+T.clock*.7,195,'native',{_worldOrigin:{x:M.x,y:M.y},_proj:'s9needle'});
  if(diffKey!=='easy'&&diffKey!=='normal'&&T.geyserCount%2===0&&typeof groundTargetingSpawn==='function'){
   groundTargetingSpawn({kind:'water',x:M.x,y:M.y,warn:.95,track:false,lane:false,radius:30,owner:b});
  }
 }
 ts58Log('geyser-impact',{x:M.x,y:M.y,source:M.source});}
function ts60Grenade(b,slot,x,y){if(tidalJet(b)&&!tidalJetSlots(b,[slot]).length)return;const T=b._ts58;T.grenades??=[];if(T.grenades.length>=6)return;const p=ts58Point(b,slot);if(SG26.context?.b===b)p.y+=SG26.context.q.next;const M=ts58Mark(b,x,y,1.8,'fan-grenade');if(!M)return;const G={slot,from:{...p},x:p.x,y:p.y,t:0,life:1.8,target:M,dead:false};M.grenade=G;T.grenades.push(G);ts58Flash(b,slot);combatAudio0927(b,'combatOrb0927',.15);ts58Log('fan-grenade-launch',{slot,x:p.x,y:p.y,target:{x:M.x,y:M.y},fuse:1.8});}
function ts60LaunchRain(b,slot,x,y,source='fan-rain'){if(tidalJet(b)&&!tidalJetSlots(b,[slot]).length)return;const T=b._ts58,q=ts58Shot(b,slot,-Math.PI/2,410,'jet');if(q)(T.pendingRain??=[]).push({q,slot,x,y,source});combatAudio0927(b,'cfComboWater',.2);ts58Log('fan-geyser-launch',{slot,source,x:q?._ts60Birth.x,y:q?._ts60Birth.y});}
function ts60Burst(b,x,y){const T=b._ts58;T.bursts??=[];T.bursts.push({x,y,t:0,life:.65});if(T.bursts.length>16)T.bursts.shift();ts58Damage(b,x,y,48,'Tidal water grenade splash');for(let i=0;i<10;i++)ts58Shot(b,'C',i*TAU/10,175,'spray',{_worldOrigin:{x,y}});combatAudio0927(b,'cfComboWater',.12);ts58Log('water-grenade-explode',{x,y,radius:48,shards:10});}
function ts60Ballistics(b,dt){const T=b._ts58;T.pendingRain??=[];T.grenades??=[];T.bursts??=[];
 for(const P of T.pendingRain){if(P.q.y<viewTopY()-4){const M=ts58Mark(b,P.x,P.y,1.6,P.source);if(M){M.rain=true;M.slot=P.slot;}P.done=true;P.q.dead=true;ts58Log('fan-jet-offscreen',{slot:P.slot,x:P.q.x,y:P.q.y,target:{x:P.x,y:P.y}});}else if(P.q.dead)P.done=true;}
 T.pendingRain=T.pendingRain.filter(P=>!P.done);
 for(const G of T.grenades){if(G.dead)continue;G.t+=dt;const u=clamp(G.t/G.life,0,1);G.x=lerp(G.from.x,G.target.x,u);G.y=lerp(G.from.y,G.target.y,u)-Math.sin(u*Math.PI)*115;
  if(u<1)for(const seat of seatList())withSeat(seat,()=>{if(!G.dead&&!player.dead&&player.invuln<=0&&Math.hypot(player.x-G.x,player.y-G.y)<24){G.dead=true;G.target.cancelled=true;ts60Burst(b,G.x,G.y);}});
 }
 T.grenades=T.grenades.filter(G=>!G.dead);T.markers=T.markers.filter(M=>!M.cancelled);for(const B of T.bursts)B.t+=dt;T.bursts=T.bursts.filter(B=>B.t<B.life);
}
function ts58Damage(b,x,y,r,label){const T=b._ts58;for(const seat of seatList())withSeat(seat,()=>{if(!player.dead&&!player.out&&player.invuln<=0&&Math.hypot(player.x-x,player.y-y)<r+4&&(T.hit.get(seat)||0)<=T.clock){T.hit.set(seat,T.clock+.25);playerHit(label);}});}
function ts58HydroRupture(b,x,y){
 const T=b._ts58;T.bursts??=[];T.bursts.push({x,y,t:0,life:.65});if(T.bursts.length>18)T.bursts.shift();
 ts58Damage(b,x,y,46,'Mini Hydro Geyser');
 ts58Wave(b,x,y-48,165,true);
 const n=T.half?10:8;
 for(let i=0;i<n;i++)ts58Shot(b,'C',i*TAU/n+T.clock*.6,230,i%2?'spray':'native',{_worldOrigin:{x,y},_proj:'s9needle'});
 for(let i=0;i<4;i++)ts58Shot(b,'C',i*TAU/4+Math.PI/4,175,'spray',{_worldOrigin:{x,y}});
 combatAudio0927(b,'cfComboWater',.1);
 if(Audio?.SFX?.waterSplash)Audio.SFX.waterSplash();
 shake=Math.max(shake,3.5);
 ts58Log('waterball-hydro-rupture',{x,y,shards:n});
}
function ts58WaterBall(b,slot,a,spd=125){
 const hp=diffKey==='easy'?14:diffKey==='normal'?18:24;
 const q=ts58Shot(b,slot,a,spd,'waterball',{_weaponProof:false,_shootable:true,hp,maxhp:hp,w:42,h:42,_wbFlash:0,_wbSeed:Math.random()*10});
 if(q){q.hp=hp;q.maxhp=hp;combatAudio0927(b,'combatOrb0927',.15);}
 return q;
}
function ts58WaterBallHits(b,dt){
 const balls=eBullets.filter(q=>q._ts58Owner===b&&q._ts58==='waterball'&&!q.dead);
 if(!balls.length)return;
 for(const q of balls){
  q._wbFlash=Math.max(0,(q._wbFlash||0)-dt);
  for(const p of pBullets){
   if(p.dead)continue;
   let hit=false;
   if(p.kind==='beam')hit=Math.abs(p.x-q.x)<24+(p.w||12)/2&&q.y+24>=(p.top??PLAY.y)&&q.y-24<=(p.bot??player.y);
   else if(p.kind==='flame')hit=flameHit(p,q.x,q.y,44,44);
   else if(p.kind==='firewhip'&&p.reach&&p.duration)hit=fireWhipTouches(p,q,(p.t||0)/p.duration,(p.t||0)/p.duration);
   else hit=Math.hypot(p.x-q.x,p.y-q.y)<24+Math.max(p.w||6,p.h||8)*.45;
   if(hit){
    const dmg=Math.max(3,p.dmg||6);
    q.hp=(q.hp||18)-dmg;q._wbFlash=.12;
    if(!p.pierce&&p.kind!=='beam')p.dead=true;
    if(q.hp<=0){q.dead=true;ts58HydroRupture(b,q.x,q.y);break;}
   }
  }
 }
}
function ts58Danger(b,dt){const T=b._ts58;
 ts60Ballistics(b,dt);
 ts58WaterBallHits(b,dt);
 for(const F of T.flashes)F.t+=dt;T.flashes=T.flashes.filter(F=>F.t<.32);
 for(const M of T.markers){M.t+=dt;if(M.q?.dead){M.cancelled=true;continue;}combatWarningTick(M,'ts58-ground-'+M.id,Math.min(M.t,M.warm),M.warm);if(M.t>=M.warm){if(M.q)M.q.dead=true;M.done=true;ts58Impact(b,M);}}
 T.markers=T.markers.filter(M=>!M.done&&!M.cancelled);
 for(const G of T.geysers){G.t+=dt;if(G.t>.13&&G.t<.75)ts58Damage(b,G.x,G.y,32,'Tidal geyser splash');if(!G.fall&&G.t>.66){G.fall=true;ts58Wave(b,G.x,G.y-135,155,true);}}
 T.geysers=T.geysers.filter(G=>G.t<G.life);
 for(const W of T.waves){W.t+=dt;W.y+=W.speed*dt;const bank=W.small?'ts58_fall_wave':'ts58_wave',frame=ts58WaveFrame(W);for(const seat of seatList())withSeat(seat,()=>{if(!player.dead&&[[0,0],[-4,0],[4,0],[0,-4],[0,4]].some(([x,y])=>er28AlphaAt(bank,frame,player.x+x-W.x,player.y+y-W.y)))playerHit('Tidal falling water wave');});}
 T.waves=T.waves.filter(W=>W.t<5&&W.y<VH+(W.small?110:180));
 const Q=eBullets.filter(q=>q._ts58Owner===b&&!q.dead);
 for(const q of Q){const age=T.clock-q._ts58Born;if(age>11){q.dead=true;continue;}
  if(q._ts58Flight){const F=q._ts58Flight;F.t+=dt;const u=clamp(F.t/F.dur,0,1);q.x=lerp(F.start.x,F.target.x,u);q.y=lerp(F.start.y,F.target.y,u)-Math.sin(u*Math.PI)*125;q.vx=q.vy=0;}
  if(q._ts58==='waterball'){
   q.vx+=Math.sin(age*3.1+(q._wbSeed||0))*.055*dt*60;
   q.vx=clamp(q.vx,-2.2,2.2);
   if(q.x<camLeftX()+26){q.x=camLeftX()+26;q.vx=Math.abs(q.vx);}else if(q.x>camRightX()-26){q.x=camRightX()-26;q.vx=-Math.abs(q.vx);}
   if(q.y>VH-48){q.dead=true;ts58HydroRupture(b,q.x,q.y);continue;}
  }
  if(q._ts58==='lamp'){
   const r=ts58BubbleSize(q)*.32;
   q.vy=clamp(q.vy+(Math.sin(age*1.65+q._ts58Seed)*.055-.001)*dt*60,-1.8,1.8);q.vx=clamp(q.vx+Math.sin(age*.7+q._ts58Seed)*.008*dt*60,-1.2,1.2);q.w=q.h=r*1.6;
   if(q.x<camLeftX()+r){q.x=camLeftX()+r;q.vx=Math.abs(q.vx);}else if(q.x>camRightX()-r){q.x=camRightX()-r;q.vx=-Math.abs(q.vx);}
   if(q.y<viewTopY()+r+30){q.y=viewTopY()+r+30;q.vy=Math.abs(q.vy);}else if(q.y>VH-r){q.y=VH-r;q.vy=-Math.abs(q.vy);}
  }
 }
 const lamps=Q.filter(q=>q._ts58==='lamp'&&!q.dead);
 for(let i=0;i<lamps.length;i++)for(let j=i+1;j<lamps.length;j++){const a=lamps[i],c=lamps[j];if(a.dead||c.dead||a._ts58Mass+c._ts58Mass>7)continue;const d=Math.hypot(a.x-c.x,a.y-c.y);if(d<(ts58BubbleSize(a)+ts58BubbleSize(c))*.21){const m=a._ts58Mass+c._ts58Mass;a.x=(a.x*a._ts58Mass+c.x*c._ts58Mass)/m;a.y=(a.y*a._ts58Mass+c.y*c._ts58Mass)/m;a.vx=(a.vx+c.vx)/2;a.vy=(a.vy+c.vy)/2;a._ts58Mass=m;c.dead=true;if(tidalJet(b)&&m>=4){for(let k=0;k<6;k++)ts58Shot(b,'C',k*TAU/6+T.clock,190,'native',{_worldOrigin:{x:a.x,y:a.y},_proj:'s9needle'});if(Audio?.SFX?.iceBreathStart)Audio.SFX.iceBreathStart();}ts58Log('bubble-merge',{mass:m,x:a.x,y:a.y});}}
}
function ts58BubbleIndex(q){return Math.min(5,Math.max(0,Math.round(Math.sqrt(q._ts58Mass||1)*1.8)-1));}
function ts58BubbleSize(q){return[28,40,56,72,96,120][ts58BubbleIndex(q)];}
function ts62MortarMove(b,T,dt){const u=clamp(T.t/.8,0,1),ease=u*u*(3-2*u),amp=Math.min(78,Math.max(0,(viewW()-336)/2)),c=(camLeftX()+camRightX())/2,tx=clamp(lerp(T.from.x,c,ease)+Math.sin(T.t*2.1)*amp*ease,camLeftX()+168,camRightX()-168);ts58Move(b,b.x+clamp(tx-b.x,-180*dt,180*dt),T.from.y+Math.sin(T.t*3.1)*5*ease);}
// Submarine-jet unpredictable flight with sharp jukes & banking rotation.
function ts58SubJetFlight(b,T,dt,fast=false){
 T.jukeT=(T.jukeT||0)-dt;
 const left=camLeftX()+138,right=camRightX()-138,top=viewTopY()+115,bot=viewTopY()+(T.half?285:235);
 if(!T.jukeTarget||T.jukeT<=0||Math.hypot(T.jukeTarget.x-b.x,T.jukeTarget.y-b.y)<26){
  const away=b.x<(left+right)/2?lerp((left+right)/2,right,Math.random()):lerp(left,(left+right)/2,Math.random());
  const tx=clamp(Math.random()<.65?away:lerp(left,right,Math.random()),left,right);
  const ty=lerp(top,bot,Math.random());
  T.jukeTarget={x:tx,y:ty};
  T.jukeT=(fast?.48:.72)+Math.random()*.42;
 }
 const dx=T.jukeTarget.x-b.x,dy=T.jukeTarget.y-b.y,d=Math.max(1,Math.hypot(dx,dy));
 const maxSpd=(fast?380:290)*(T.half?1.15:1);
 const wantVx=dx/d*Math.min(maxSpd,d*4.6),wantVy=dy/d*Math.min(maxSpd*.85,d*4.2);
 T.vx=lerp(T.vx||0,wantVx,Math.min(1,dt*7.5));
 T.vy=lerp(T.vy||0,wantVy,Math.min(1,dt*7.5));
 ts58Move(b,clamp(b.x+T.vx*dt,left-25,right+25),clamp(b.y+T.vy*dt,top-20,bot+25));
 const targetBank=clamp(-T.vx/550*.08,-.08,.08);
 T.angle=lerp(T.angle||0,targetBank,Math.min(1,dt*10));
}
function ts58JetGlowCanvas(){
 if(TS58.jetGlow)return TS58.jetGlow;
 const im=typeof XART!=='undefined'?XART.get('ts58_jet_hull'):null;
 if(!im||!im.complete||!im.naturalWidth)return null;
 const c=document.createElement('canvas');c.width=im.naturalWidth;c.height=im.naturalHeight;
 const g=c.getContext('2d');g.drawImage(im,0,0);
 try{
  const img=g.getImageData(0,0,c.width,c.height),d=img.data;
  for(let i=0;i<d.length;i+=4){
   const a=d[i+3];if(a<40){d[i+3]=0;continue;}
   const r=d[i],gr=d[i+1],bl=d[i+2];
   // Extract only bright cyan/azure water & swirling hydro-turbine pixels for pixel-art glow!
   if(bl>125&&(bl-r>38||(gr>145&&bl>145))){
    d[i]=Math.min(255,Math.round(r*1.1+10));
    d[i+1]=Math.min(255,Math.round(gr*1.32+28));
    d[i+2]=Math.min(255,Math.round(bl*1.38+40));
    d[i+3]=a;
   }else d[i+3]=0;
  }
  g.putImageData(img,0,0);TS58.jetGlow=c;return c;
 }catch(_e){return null;}
}
function ts58Tick(b,dt){const T=b._ts58;dt=Math.min(.05,Math.max(0,dt));T.clock+=dt;T.t+=dt;
 if(tidalJet(b)){T.deflect=Math.max(0,(T.deflect||0)-dt);T.surgeFlash=Math.max(0,(T.surgeFlash||0)-dt);for(const part of tidalJetParts(b))part.flash=Math.max(0,part.flash-dt);}
 const wantDark=tidalJet(b)&&['mistlaser','waterballs','flyby','tidal','half'].includes(T.mode)&&(T.phase==='charge'||T.phase==='fire'||T.mode==='half')?(T.mode==='half'?.62:.52):0;
 T.dark=clamp((T.dark||0)+clamp(wantDark-(T.dark||0),-dt*1.6,dt*1.6),0,.7);
 ts61WaveTell(b,T);b.fireCd=999;b._sba=null;b._s9Beam=null;b._s9Cascade=null;b._hm=999;b._s4MiniSafe=true;ts58Danger(b,dt);
 if(!T.half&&b.hp<=b.maxhp*.5+.001)ts58Half(b);
 if(T.mode==='entry'){const u=clamp(T.t/1.6,0,1),k=u*u*(3-2*u);T.angle=0;ts58Move(b,T.home.x,lerp(-180,T.home.y,k));b.enter=u<1;if(u>=1){T.protected=false;ts58Next(b);}return true;}
 if(T.mode==='half'){const u=clamp(T.t/1.5,0,1),k=u*u*(3-2*u);T.charge=clamp(T.t/3,0,1);T.angle=Math.sin(T.t*12)*.08;ts58Move(b,lerp(T.from.x,(camLeftX()+camRightX())/2,k)+Math.sin(T.t*80)*T.charge*3,lerp(T.from.y,VH*.36,k));shake=Math.max(shake,T.charge*2);if(T.t>=3){T.protected=false;T.angle=0;T.home={x:(camLeftX()+camRightX())/2,y:viewTopY()+165};ts58Next(b);}return true;}
 const u=T.t-T.warm;
 if(u<0){T.phase='charge';T.charge=clamp(T.t/T.warm,0,1);if(!T.locked&&T.charge>=.45){T.locked=true;T.aim={x:player.x,y:player.y};ts58Log('aim-locked',{kind:T.mode,target:{...T.aim}});}
  let x=T.from.x;if(T.mode==='slide')x=lerp(T.from.x,T.slideX,Math.min(1,T.t/.7));if(T.mode==='lamp')x=(camLeftX()+camRightX())/2;
  if(tidalJet(b)&&['bullets','crossjet','mistlaser','waterballs'].includes(T.mode))ts58SubJetFlight(b,T,dt,false);
  else if(tidalJet(b)&&T.mode==='flyby'&&T.fly){
   const u0=clamp(T.t/T.warm,0,1),k0=u0*u0*(3-2*u0);
   T.angle=lerp(T.angle||0,0,Math.min(1,dt*10));
   ts58Move(b,lerp(T.from.x,T.fly.startX,k0),lerp(T.from.y,T.fly.y,k0));
  }
  else if(T.mode==='mortars')ts62MortarMove(b,T,dt);
  else{T.angle=lerp(T.angle||0,0,Math.min(1,dt*8));ts58Move(b,x+(T.mode==='tidal'||T.mode==='lamp'?Math.sin(T.t*90)*T.charge*2.5:0),T.from.y+Math.sin(T.t*4)*2);}
  combatWarningTick(b,'ts58-'+T.mode,T.t,T.warm);return true;}
 T.charge=.45;
 if(u<T.live){if(T.phase!=='fire'){T.phase='fire';ts58Log('water-release',{kind:T.mode});}
  if(T.mode==='flyby'&&T.fly){
   const F=T.fly;
   // Curved strafe-and-turn pass: carves an S-arc across the arena and banks/turns into the curve!
   if(u<1.7){
    const p=clamp(u/1.7,0,1),nx=lerp(F.startX,F.endX,p),ny=F.y+Math.sin(p*Math.PI)*62;
    T.vx=(F.endX-F.startX)/1.7;T.vy=Math.cos(p*Math.PI)*Math.PI*62/1.7;
    T.angle=lerp(T.angle||0,clamp(-T.vx/480*.18,-.18,.18),Math.min(1,dt*10));
    T.protected=false;ts58Move(b,nx,ny);
    if(u>=T.next){
     T.next=u+.28;
     for(const slot of tidalJetSlots(b,['L','R'])){
      ts58Shot(b,slot,Math.PI/2+T.angle*.6,295,'slug');
      ts58Shot(b,slot,Math.PI/2+T.angle*.6+(F.side>0?-.18:.18),270,'native',{_proj:'s9needle'});
     }
     combatAudio0927(b,'bossfireTidalfusion',.18);
    }
   }else if(u<3.4){
    // Curved snap-turn back across the arena in the opposite direction!
    const p=clamp((u-1.7)/1.7,0,1),nx=lerp(F.endX,F.startX,p),ny=F.y+Math.sin(p*Math.PI)*74;
    T.vx=(F.startX-F.endX)/1.7;T.vy=Math.cos(p*Math.PI)*Math.PI*74/1.7;
    T.angle=lerp(T.angle||0,clamp(-T.vx/480*.18,-.18,.18),Math.min(1,dt*10));
    T.protected=false;ts58Move(b,nx,ny);
    if(u>=T.next){
     T.next=u+.28;
     for(const slot of tidalJetSlots(b,['L','R'])){
      ts58Shot(b,slot,Math.PI/2+T.angle*.6,305,'slug');
      ts58Shot(b,slot,Math.PI/2+T.angle*.6+(F.side>0?.18:-.18),280,'native',{_proj:'s9needle'});
     }
     if(Math.abs(p-.5)<.12){const pods=tidalJetSlots(b,['circleL','circleR']);if(pods.length){const s=pods[0],sp=ts58Point(b,s);ts58WaterBall(b,s,Math.atan2(player.y-sp.y,player.x-sp.x),120);}}
     combatAudio0927(b,'bossfireTidalfusion',.18);
    }
   }else{
    const r=clamp((u-3.4)/1.0,0,1),k=r*r*(3-2*r);
    T.angle=lerp(T.angle||0,0,Math.min(1,dt*10));
    ts58Move(b,lerp(F.startX,T.home.x,k),lerp(F.y,T.home.y,k));
   }
   return true;
  }
  if(T.mode==='slide'){
   const d=clamp(u/1.3,0,1);T.angle=0;if(u<1.3){T.protected=false;ts58Move(b,T.slideX,lerp(T.from.y,VH+240,d));if(u>=T.next){T.next=u+.23;for(const s of[-1,1])ts58Wave(b,b.x+s*65,b.y+30,190,true);for(const slot of tidalJetSlots(b,['L','R']))ts58Flash(b,slot);combatAudio0927(b,'jetDash',.3);}if(b.y<VH+80)for(const seat of seatList())withSeat(seat,()=>{const dy=SG26.context?.b===b?SG26.context.q.next:0;if(!player.dead&&(tidalJet(b)?tidalJetHullPixel(b,player.x,player.y-dy):er28AlphaAt('ts58_body_hit',0,player.x-b.x,player.y-b.y-dy)))playerHit('Tidal Slip N Slide hull');});}
   else if(u<2.3){T.protected=true;ts58Move(b,T.slideX,VH+240);}else{const r=clamp((u-2.3)/1.5,0,1),k=r*r*(3-2*r);T.protected=r<1;ts58Move(b,T.home.x,lerp(-180,T.home.y,k));}return true;
  }
  if(tidalJet(b)&&['bullets','crossjet','mistlaser','waterballs'].includes(T.mode))ts58SubJetFlight(b,T,dt,T.mode==='mistlaser'||T.mode==='bullets');
  else if(T.mode==='mortars')ts62MortarMove(b,T,dt);
  if(T.mode==='tidal'){if(T.shots<3&&!T.waves.some(w=>!w.small)){ts58Wave(b,T.lanes[T.shots],-140,0,false);T.shots++;}return true;}
  if(u>=T.next){const index=T.shots++;const jd=TIDAL_JET_DIFFICULTY[diffKey]||TIDAL_JET_DIFFICULTY.normal;T.next=u+(T.mode==='bullets'?(tidalJet(b)?jd.cadence:diffKey==='hard'?.28:.23):T.mode==='mistlaser'?.16:T.mode==='waterballs'?.62:T.mode==='crossjet'?.24:T.mode==='mortars'?(diffKey==='hard'?1.0:.8):T.mode==='grenades'?.85:T.mode==='rain'?.8:.6);
   if(T.mode==='bullets'){
    // True wide arcade spread fire fanning outward from the left & right turrets (never from the nose!)
    const spd=tidalJet(b)?jd.speed:205;
    for(const slot of tidalJetSlots(b,['L','R'])){
     for(const off of(tidalJet(b)?jd.fan:diffKey==='hard'?[-.12,0,.12]:[-.24,-.12,0,.12,.24]))ts58Shot(b,slot,Math.PI/2+off,spd,'slug');
    }
    combatAudio0927(b,'bossfireTidalfusion',.18);
   }else if(T.mode==='mistlaser'){
    // Wide alternating arcade spread fans (7-way / 6-way) of crisp cyan hydro-lances + water slugs from L & R turrets!
    const spd=jd.speed+55;
    const fan=index%2===0?[-.54,-.36,-.18,0,.18,.36,.54]:[-.45,-.27,-.09,.09,.27,.45];
    for(const slot of tidalJetSlots(b,['L','R'])){
     for(let fi=0;fi<fan.length;fi++){
      const a=Math.PI/2+fan[fi];
      ts58Shot(b,slot,a,spd,fi%2===0?'native':'slug',{_proj:'s9needle'});
     }
    }
    combatAudio0927(b,'bossfireTidalfusion',.14);
   }else if(T.mode==='waterballs'){
    // Shootable Water Balls from left & right turbine bays only (never from the nose!)
    if(index<(T.half?6:4)){
     const pods=tidalJetSlots(b,['circleL','circleR']);
     if(pods.length){
      const slot=pods[index%pods.length];
      const sp=ts58Point(b,slot),aimA=Math.atan2(player.y-sp.y,player.x-sp.x)+(Math.random()-.5)*.28;
      ts58WaterBall(b,slot,aimA,115+Math.random()*25);
     }
     if(index%2===0){for(const s of tidalJetSlots(b,['L','R']))for(const off of[-.26,0,.26])ts58Shot(b,s,Math.PI/2+off,jd.speed,'slug');}
    }
   }else if(T.mode==='crossjet'){
    const spd=jd.speed+20;
    for(const slot of tidalJetSlots(b,['L','R'])){
     const sp=ts58Point(b,slot),ang=Math.atan2(T.aim.y-sp.y,T.aim.x-sp.x);
     for(const off of[-.22,0,.22])ts58Shot(b,slot,ang+off,spd,off===0?'slug':'native',{_proj:'s9needle'});
    }
    if(index===2){const pods=tidalJetSlots(b,['circleL','circleR']);if(pods.length){const s=pods[0],sp=ts58Point(b,s);ts58WaterBall(b,s,Math.atan2(player.y-sp.y,player.x-sp.x),120);}}
    combatAudio0927(b,'bossfireTidalfusion',.16);
   }
   else if(T.mode==='mortars'&&index<(diffKey==='hard'?3:4)){const x=clamp(T.aim.x+(index%2?1:-1)*(38+index*18),camLeftX()+55,camRightX()-55),y=clamp(T.aim.y-(index%3)*86,viewTopY()+210,VH-50);ts60LaunchRain(b,index%2?'circleR':'circleL',x,y,'fan-mortar');}
   else if(T.mode==='grenades'&&index<2){const slot=index?'circleR':'circleL';ts60Grenade(b,slot,T.aim.x+(index?55:-55),clamp(T.aim.y-index*65,viewTopY()+220,VH-48));}
   else if(T.mode==='rain'&&index<(diffKey==='hard'?2:3)){for(const slot of['circleL','circleR']){const x=clamp(T.aim.x+(slot==='circleL'?-1:1)*(45+index*32),camLeftX()+48,camRightX()-48),y=clamp(T.aim.y-index*75,viewTopY()+170,VH-48);ts60LaunchRain(b,slot,x,y);}}
   else if(T.mode==='lamp'&&index<(diffKey==='hard'?3:5)){T.next=u+1.2;const pods=tidalJetSlots(b,['circleL','circleR']);for(const slot of(pods.length?pods:['C'])){const q=ts58Shot(b,slot,Math.PI/2+(slot==='C'?Math.sin(index)*.45:slot==='circleL'?-.35:.35),65,'lamp',{_ts58Mass:1.6,_ts58Seed:index*1.7});if(q){q._ts58Born=T.clock;ts58Log('lamp-bubble',{slot,index});}}combatAudio0927(b,'combatOrb0927',.18);}
  }return true;
 }
 T.phase='recover';T.charge=0;T.tail+=dt;T.angle=lerp(T.angle||0,0,Math.min(1,dt*7));const x=T.home.x+Math.sin(T.clock*.8)*55,y=T.home.y+Math.sin(T.clock*1.2)*12;ts58Move(b,b.x+clamp(x-b.x,-120*dt,120*dt),b.y+clamp(y-b.y,-90*dt,90*dt));
 const hazards=T.markers.length||T.geysers.length||T.waves.length||T.pendingRain?.length||T.grenades?.length||T.bursts?.length||eBullets.some(q=>q._ts58Owner===b&&!q.dead);const minTail=tidalJet(b)?(diffKey==='hard'?.75:.55):(diffKey==='hard'?1.65:1.15),maxWait=tidalJet(b)?2.8:5.0;if(T.tail>=minTail&&(!hazards||T.tail>maxWait)){ts58Log('water-recover-complete',{kind:T.mode});ts58ClearShots(b);ts58Next(b);}return true;
}
s9FusionBossTick=function(b,dt){if(ts58Own(b)){if(b.dead){ts58Clear(b);return false;}return ts58Tick(b,dt);}return TS58.base.tick.apply(this,arguments);};
function ts61WaveTell(b,T){
 if(T.mode!=='tidal'||T.phase==='recover')return;
 const shown=Math.min(3,1+Math.floor(T.t/FIRE_ALERT_STEP));
 while((T.waveShown||0)<shown){const i=T.waveShown||0;T.waveShown=i+1;combatAudio0927(b,'tidalWallAlert',.12);ts58Log('water-wall-warning',{index:i,x:T.lanes[i]});}
}
function ts61WaveWarnings(b,T){
 if(T.mode!=='tidal'||!['charge','fire'].includes(T.phase))return;
 const shown=Math.min(3,1+Math.floor(T.t/FIRE_ALERT_STEP));
 for(let i=T.shots;i<shown;i++)ts58Blit('wall_warning',i===T.shots?1:0,T.lanes[i],viewTopY()+96+Math.sin(T.t*2.2+i*.7)*7);
}
function ts58Warn(b,T){const charge=T.phase==='charge'||T.mode==='half',p=clamp(T.t/(T.mode==='half'?3:T.warm),0,1);
 if(T.mode==='tidal')return; // Water-wall asterisks render last, above the hull and water art.
 if(!charge||T.mode==='entry')return;
 if(T.mode!=='tidal')hh52Blit('star',0,b.x,Math.max(viewTopY()+40,b.y-140));
 if(T.mode==='lamp'||T.mode==='half'){const colour=p<.45?'green':p<.8?'yellow':'red';rk50Blit('field',colour,b.x,b.y);rk50Blit('symbol',colour,b.x,b.y-145);}
 else if(T.mode==='slide'){combatWarningDraw(b,{x:T.slideX,y:b.y,ex:T.slideX,ey:VH+80,width:320,progress:p,fieldOnly:true});for(let y=b.y+150;y<VH;y+=100)ts58Blit('arrow',Math.floor(T.clock*12)%8,T.slideX,y);for(let y=b.y+130;y<VH;y+=110)ts58Blit('trail',Math.floor(T.clock*12)%16,T.slideX,y);}
 else if(T.mode==='bullets'||T.mode==='mistlaser'){const fan=(tidalJet(b)?(TIDAL_JET_DIFFICULTY[diffKey]||TIDAL_JET_DIFFICULTY.normal).fan:diffKey==='hard'?[-.12,0,.12]:[-.24,-.12,0,.12,.24]),spread=Math.max(0,...fan.map(Math.abs));for(const slot of tidalJetSlots(b,['L','R'])){const P=ts58Point(b,slot);combatWarningDraw(b,{...P,ex:P.x,ey:P.y+800,width:Math.round(24+spread*(T.mode==='mistlaser'?210:150)),progress:p,fieldOnly:true});}}
 else if(T.mode==='crossjet'){for(const slot of tidalJetSlots(b,['L','R'])){const P=ts58Point(b,slot),a=Math.atan2(T.aim.y-P.y,T.aim.x-P.x);combatWarningDraw(b,{...P,ex:P.x+Math.cos(a)*800,ey:P.y+Math.sin(a)*800,width:28,progress:p,fieldOnly:true});}}
 else if(T.mode==='flyby'&&T.fly){for(const slot of tidalJetSlots(b,['L','R'])){const P=ts58Point(b,slot);combatWarningDraw(b,{...P,ex:P.x,ey:P.y+800,width:42,progress:p,fieldOnly:true});}}
}
function tidalJetDraw(b){
 const T=b._ts58,y=b._drawY??b.y,parts=tidalJetParts(b),durations=TIDAL_JET_ART.durations;
 const sub=T.clock*(T.phase==='charge'||T.mode==='half'?26:16);
 const rotor=Math.floor(sub)%8,rotorNext=(rotor+1)%8,blend=sub-Math.floor(sub);
 const ang=T.angle||0;
 ctx.save();
 ctx.translate(Math.round(b.x),Math.round(y));
 if(Math.abs(ang)>.005)ctx.rotate(ang);
 for(const index of TIDAL_JET_DRAW_ORDER){
  const p=parts[index];
  if(!p.dead)ts58Blit('jet_hull',(p.flash>0?8:rotor)*4+index,0,0);
 }
 // Doubled-frame glowing water/swirl pixel layer extracted directly from the submarine-jet art!
 const glow=ts58JetGlowCanvas();
 if(glow&&!b.dead){
  const cw=TIDAL_JET_ART.hull.cw,ch=TIDAL_JET_ART.hull.ch,cols=TIDAL_JET_ART.hull.cols,[ox,oy]=TIDAL_JET_ART.hull.pivot;
  const pulse=.52+.36*Math.sin(T.clock*9.5)+(T.charge||0)*.38;
  ctx.save();ctx.globalCompositeOperation='lighter';
  for(const index of TIDAL_JET_DRAW_ORDER){
   const p=parts[index];if(p.dead||p.flash>0)continue;
   const f0=rotor*4+index,f1=rotorNext*4+index;
   ctx.globalAlpha=clamp(pulse*(1-blend*.45),0,1);
   ctx.drawImage(glow,(f0%cols)*cw,Math.floor(f0/cols)*ch,cw,ch,-ox,-oy,cw,ch);
   ctx.globalAlpha=clamp(pulse*(.35+blend*.55),0,1);
   ctx.drawImage(glow,(f1%cols)*cw,Math.floor(f1/cols)*ch,cw,ch,-ox,-oy,cw,ch);
  }
  ctx.restore();
 }
 ctx.restore();
 for(const p of parts){
  const effect=p.rupture;
  if(!effect)continue;
  let age=T.clock+(b.dead?b.dying:0)-effect.time,frame=0;
  while(frame<durations.length&&age>=durations[frame])age-=durations[frame++];
  if(frame<durations.length)ts58Blit('jet_break',frame*4+p.index,effect.x,effect.y);
 }
 if(!b.dead&&T.deflect>0)ts58Blit('muzzle',Math.floor((.13-T.deflect)*90),b.x,y);
}
shipBossDraw=function(b){if(!ts58Own(b))return TS58.base.draw.apply(this,arguments);const T=b._ts58;
 if(b.dead&&tidalJet(b)){tidalJetDraw(b);return true;}
 if(b.dead)return TS58.base.draw.apply(this,arguments);
 ts58Warn(b,T);for(const M of T.markers)groundTargetReticleDraw(M.x,M.y,78,clamp(M.t/M.warm,0,1),1);
 for(const W of T.waves)ts58Blit(W.small?'fall_wave':'wave',ts58WaveFrame(W),W.x,W.y);
 for(const G of T.geysers)ts58Blit('geyser',Math.min(15,Math.floor(G.t/G.life*16)),G.x,G.y);
 const state=b.hp/b.maxhp>.62?'intact':b.hp/b.maxhp>.3?'damaged':'critical',level=clamp(Math.floor(T.charge*3.99),0,3),f=Math.floor(T.clock*16)%16;
 if(!tidalJet(b)&&T.charge>.25)ts58Blit('outer',Math.floor(T.clock*(12+T.charge*12))%8,b.x,b._drawY??b.y);
 if(tidalJet(b))tidalJetDraw(b);
 else ts58Blit(b.flash>0?'body_hit':'body_'+state,b.flash>0?0:level*16+f,b.x,b._drawY??b.y);
 if(T.charge>.15){
  ctx.save();ctx.globalCompositeOperation='lighter';
  if(tidalJet(b)){
   // Crisp 16-bit ignition spark on L/R turrets (no confusing water splash blobs!)
   const chargeSlots=T.mode==='waterballs'?['circleL','circleR']:['L','R'];
   ctx.globalAlpha=clamp(.45+T.charge*.55,0,1);
   for(const slot of tidalJetSlots(b,chargeSlots)){
    const p=ts58Point(b,slot);
    ts58Blit('jet_muzzle',Math.floor(T.clock*16)%2===0?0:3,p.x,p.y);
   }
  }else{
   const chargeSlots=T.mode==='rain'||T.mode==='mortars'||T.mode==='grenades'?['circleL','circleR']:T.mode==='lamp'||T.mode==='half'?['circleL','circleR','C']:['L','R'];
   for(const slot of tidalJetSlots(b,chargeSlots)){
    const p=ts58Point(b,slot);
    const sprite=(T.mode==='grenades')?'grenade_charge':(slot==='L'||slot==='R')?'forward_muzzle':'muzzle';
    const fr=(sprite==='grenade_charge')?Math.min(15,Math.floor(T.charge*15)):Math.floor(T.clock*22)%16;
    ts58Blit(sprite,fr,p.x,p.y);
   }
  }
  ctx.restore();
 }
 ctx.save();ctx.globalCompositeOperation='lighter';
 for(const F of T.flashes){
  const p=ts58Point(b,F.slot);
  if(tidalJet(b)){
   // Dedicated 4-frame 16-bit cyan plasma cannon muzzle flash on L/R turrets!
   if(F.t<.18)ts58Blit('jet_muzzle',Math.min(3,Math.floor(F.t/.18*4)),p.x,p.y);
  }else{
   ts58Blit(F.slot==='L'||F.slot==='R'?'forward_muzzle':T.mode==='rain'||T.mode==='mortars'?'fan_muzzle':'muzzle',Math.min(15,Math.floor(F.t/.32*16)),p.x,p.y);
  }
 }
 ctx.restore();
 for(const G of T.grenades||[])if(!G.dead)ts58Blit('roller',Math.floor(G.t*22)%16,G.x,G.y);
 for(const B of T.bursts||[])ts58Blit('grenade_burst',Math.min(15,Math.floor(B.t/B.life*16)),B.x,B.y);
 for(const q of eBullets)if(q._ts58Owner===b&&q._ts58==='jet'&&!q.dead)ts58Blit('jet',Math.floor((T.clock-q._ts58Born)*22)%16,q.x,q.y);
 for(const M of T.markers)if(M.rain&&M.t>M.warm-.55){const u=(M.t-M.warm+.55)/.55;ts58Blit('rain',Math.floor(T.clock*20)%8,M.x,lerp(viewTopY()-180,M.y,u));}
 ts61WaveWarnings(b,T);return true;};
drawCombatFinalProjectile=function(q){if(q?._ts58Owner&&q._ts58!=='native'){const b=q._ts58Owner,T=b._ts58,f=Math.floor((T.clock-q._ts58Born)*22)%16;
 if(q._ts58==='waterball'){
  ts58Blit('bubble',2*16+f,q.x,q.y);
  ctx.save();ctx.globalCompositeOperation='lighter';ctx.globalAlpha=q._wbFlash>0?1:.78;
  ts58Blit('roller',f,q.x,q.y);
  ctx.restore();
  return true;
 }
 if(q._ts58==='lamp')return ts58Blit('bubble',ts58BubbleIndex(q)*16+f,q.x,q.y);
 if(q._ts58==='jet')return true;
 if(q._ts58==='slug'){
  const ang=Math.atan2(q.vy||1,q.vx||0)-Math.PI/2;
  if(Math.abs(ang)>.06){
   ctx.save();ctx.translate(Math.round(q.x),Math.round(q.y));ctx.rotate(ang);
   ts58Blit('forward_slug',2*16+f,0,0);
   ctx.restore();
   return true;
  }
  return ts58Blit('forward_slug',(q._ts60Dir??2)*16+f,q.x,q.y);
 }
 return ts58Blit(q._ts58==='mortar'?'bomb':'slug',f,q.x,q.y);
 }return TS58.base.projectile.apply(this,arguments);};
enemyOrdnanceCanIntercept=function(q){if(q?._ts58Owner&&q._ts58==='waterball')return true;return q?._ts58Owner||q?._ts58SentinelOwner?false:TS58.base.intercept.apply(this,arguments);};
enemyOrdnanceElement=function(q){return q?._ts58Owner?null:TS58.base.element.apply(this,arguments);};
s3kOrdnanceRules=function(q){if(q?._ts58Owner&&q._ts58==='waterball'){q._weaponProof=false;q._shootable=true;return;}if(q?._ts58Owner||q?._ts58SentinelOwner){q._weaponProof=true;q._shootable=false;delete q.hp;return;}return TS58.base.rules.apply(this,arguments);};
drawBG=function(){const r=TS58.base.bg.apply(this,arguments);const dark=subBossActive&&tidalJet(subBoss)?(subBoss._ts58?.dark||0):0;if(dark>.01){ctx.save();ctx.fillStyle='rgba(0,4,18,'+dark.toFixed(3)+')';ctx.fillRect(camLeftX(),viewTopY(),viewW(),VH-viewTopY());ctx.restore();}return r;};
function ts58Sentinel(side,x,y=-130){const first=enemies.length;TS58.base.spawn.call(this,'s8interceptor',x,y,{});const e=enemies[first];if(!e)return null;
 for(const k of['_mutator1003','_mm1003','_mutatorSlot1003','_alien1003','_orbit1003','_frRealmAI','_dr','_cn','_droid','_furyMove','_esh','_enemyShield','_frFlight','_entrySweep'])delete e[k];
 const saved=diffKey,current=EHP(150);let normal;try{diffKey='normal';normal=EHP(150);}finally{diffKey=saved;}
 e._ts58Sentinel={side,t:0,seq:0,cd:1.3,phase:'hover',born:{x,y}};e.type='s8gunship';e.pattern='s8mega';e._s8mega='s8gunship';e.w=188;e.h=142;e._drawW=188;e._drawH=142;e.hp=e.maxhp=e._maxhp=Math.round(150*current/Math.max(1,normal)*le19PartyFactor());e.score=4000;e.shoots=false;e.spin=0;e._ai27=null;e.name=side<0?'WARP SENTINEL ALPHA':'WARP SENTINEL BETA';ts58Log('stage8-sentinel-spawn',{side,hp:e.hp});return e;}
spawnEnemy=function(type,x,y,opt){if(run.stage===8&&type==='pt11frostcarrier'){ts58Sentinel(-1,worldWidth()*.29);ts58Sentinel(1,worldWidth()*.71);return;}return TS58.base.spawn.apply(this,arguments);};
s8MegaTick=function(e,dt){const S=e?._ts58Sentinel;if(!S)return TS58.base.enemy.apply(this,arguments);if(e.dead||e._dyingT!=null)return;S.t+=dt;e._et=(e._et||0)+dt;e._ai27=null;
 const u=clamp(S.t/1.8,0,1),k=u*u*(3-2*u);e.x=S.born.x+Math.sin(S.t*.85+S.side)*27;e.y=lerp(S.born.y,viewTopY()+130,k)+Math.sin(S.t*1.4)*9;
 if(S.t<1.8)return;if(e.x<camLeftX()+15||e.x>camRightX()-15||e.y+38<viewTopY()+8||e.y+38>VH-16){S.phase='hover';S.warn=0;S.cd=Math.max(S.cd,.35);return;}S.cd-=dt;if(S.cd<=0&&S.phase==='hover'){S.phase='charge';S.warn=0;S.aim=Math.atan2(player.y-e.y,player.x-e.x);}
 if(S.phase==='charge'){S.warn+=dt;combatWarningTick(e,'ts58-sentinel-'+S.side,S.warn,.95);if(S.warn>=.95){S.phase='hover';S.cd=1.8;S.seq++;const n=S.seq%3===0?8:5;for(let i=0;i<n;i++){const a=n===8?S.aim+Math.PI/2+i*TAU/10:S.aim+(i-2)*.13,q=eShootT(e.x,e.y+38,a,3.0,n===8?'s9warp':'s9needle',{owner:e,noMuzzle:true});if(q)Object.assign(q,{_ts58SentinelOwner:e,_weaponProof:true,_shootable:false,_noArsenal:true});}ts58Log('stage8-sentinel-fire',{side:S.side,count:n});}}
};
drawEnemy=function(e){const S=e?._ts58Sentinel;if(!S)return TS58.base.enemyDraw.apply(this,arguments);if(S.phase==='charge'&&!e.dead&&e._dyingT==null){for(let i=-2;i<=2;i++){const a=S.aim+i*.13;combatWarningDraw(e,{x:e.x,y:e.y+38,ex:e.x+Math.cos(a)*700,ey:e.y+38+Math.sin(a)*700,width:16,progress:S.warn/.95,fieldOnly:true});}}
 return ts58Blit(e.flash>0?'sentinel_hit':S.side<0?'sentinel_alpha':'sentinel_beta',Math.floor(S.t*12)%16,e.x,e.y);};
updatePlay=function(dt){for(const b of TS58.owners)if(!ts58Own(b)||b.dead)ts58Clear(b);for(const q of eBullets)if(q._ts58Owner&&(!ts58Own(q._ts58Owner)||q._ts58Owner.dead))q.dead=true;return TS58.base.update.apply(this,arguments);};
globalThis.BOF_TIDAL_SOVEREIGN_1029={state:TS58,start:ts58Set,sentinel:ts58Sentinel};
