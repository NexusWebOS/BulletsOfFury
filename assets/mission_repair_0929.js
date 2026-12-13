"use strict";
/* Mike's Stage 6/7 pass. Simulation-owned lanes, authored portals/beam reels.
   Loaded after the September 28 combat/HAMA owners. No separate cinematic screen. */
const MISSION29_BASE={opening:s6OpeningTick,openingDraw:s6OpeningDraw,strike:s6StrikeTick,
 fleet:furyFleetDraw,stage:beginStage,s7:s7mTick,portal:drawS7FinalPortalWorld,
 bg:drawBG,radar:drawCampaignRadar,radio:s7WardenRadioDraw,exit:fr27Exit,wingSay:s6WingSay};
for(const A of Object.values(MISSION29_ART))XART._src[A.key]=A.path;
function missionWarm(){for(const A of Object.values(MISSION29_ART))XART.rdy(A.key);
 if(run.stage===6)XART.rdy('lz_bomb');l23FovWarm();s7mWarm();}
function missionCell(name,frame,x,y,w,h){const A=MISSION29_ART[name];if(!A||!XART.rdy(A.key))return false;
 const r=A.frames[((frame|0)%A.frames.length+A.frames.length)%A.frames.length];
 ctx.save();ctx.imageSmoothingEnabled=false;ctx.drawImage(XART.get(A.key),...r,x,y,w,h);ctx.restore();return true;}
function missionBeamDraw(b){
 const A=MISSION29_ART['beam_'+b._inf];if(!A||!XART.rdy(A.key))return false;
 const top=b.top??PLAY.y,bot=b.bot??player.y-14;if(bot<=top)return true;
 const r=A.frames[Math.floor(efxClock*A.fps)%A.frames.length],ink=A.ink;
 const w=Math.max(12,b.w||18),h=bot-top;
 // One fixed origin and column; animation never widens the collision volume.
 ctx.save();ctx.imageSmoothingEnabled=false;ctx.beginPath();ctx.rect(b.x-w/2,top,w,h);ctx.clip();
 ctx.drawImage(XART.get(A.key),r[0]+ink[0],r[1]+ink[1],ink[2],ink[3],b.x-w/2,top,w,h);ctx.restore();
 wm26Draw(ctx,wm26Family(b._inf),b.x,bot,-Math.PI/2,(efxClock*18)%1,clamp(w*1.2,20,42),INFUSIONS[b._inf]?.glow);
 return true;
}
s6WingSay=function(who,text){return MISSION29_BASE.wingSay(missionRadioWho(who),text);};

/* Opening assaults occupy the existing live-opening slot, so the normal director
   and stage timer wait while controls, missiles, maneuvers, sky and collision stay live. */
function missionAssaultStart(){
 const n=fr27Difficulty(),O=s6Opening={phase:'assault',t:0,allT:0,shots:[],jets:[],radio:null,
  lanes:[],events:[],index:0,serial:0,flight:0,n,finish:0,history:[],beeps:0};
 const L=camLeftX()+44,R=camRightX()-44,cols=n===0?4:5;
 const laneX=(i,count)=>lerp(L,R,(i+.5)/count);
 let at=.65;
 // Sweep the top lanes from opposite ends and leave one column open on each pass.
 for(const bank of [1,-1]){
  for(let i=0;i<cols-1;i++){
   const col=bank>0?cols-1-i:i;
   O.events.push({at,kind:'lane',direction:'south',bank,fast:true,x:laneX(col,cols)});at+=.50;
  }
  at+=4.1;
 }
 const bombSets=[2,3,4][n],concurrent=[1,2,3][n];
 for(const bank of [-1,1]){
  for(let wave=0;wave<bombSets;wave++){
   for(let j=0;j<concurrent;j++){
    const col=(wave+j)%cols;
    O.events.push({at:at+j*.14,kind:'bomb',direction:'south',bank,fast:true,x:laneX(bank<0?col:cols-1-col,cols),targetOffset:(j-(concurrent-1)/2)*66});
   }
   at+=1.6;
  }
  at+=3.1;
 }
 // Descending gates always leave a full lane open; Furious sends three at once.
 const batches=[3,4,5][n],count=[1,2,3][n];
 for(let wave=0;wave<batches;wave++){
  for(let j=0;j<count;j++){const col=(wave*2+j)%5;
   O.events.push({at:at+j*.28,kind:'lane',direction:'south',x:laneX(col,5),
    flight:wave%3});}
  at+=2.35;
 }
 O.finish=at+4.2;missionWarm();return O;
}
function missionJetSpawn(event,O){
 const x=event.x,y=viewTopY()-85;
 const e=spawnEnemy('s1jetbomber_b',x,y,{route:'straight'});if(!e)return null;
 e.x=x;e.y=y;e.t=0;e.w=54;e.h=65;e._polishBomberCD=999;
 e._mission29=s6FlightStart(e,event.flight??(O.flight++%3),O.n,event);
 // Standard hittable engine units: Retina/missiles/interception need no special path.
 e.hp=e.maxhp=[20,26,32][O.n];return e;
}
function s6FlightStart(e,profile,n,{kind='fighter',targetOffset=0,fast=false,bank=0}={}){
 e.pattern='s6strike';e.shoots=false;e.fk=null;e._atk='none';e._esw=null;e._noSep=true;
 e._frFlight=false;e._frArrival=false;e._s6Strike={direction:'south',t:0,racks:0,cd:999};
 const heading=Math.PI/2,flank=e.x<(camLeftX()+camRightX())/2?1:-1;
 return {kind,n,direction:'south',targetOffset,profile,fast,bank,flank,turn:-flank,
  heading,startHeading:heading,phase:'approach',age:0,t:0,visible:0,speed:0};
}
function missionLane(event,O){
 const n=O.n,q={...event,t:0,warn:[1.7,1.5,1.35][n],released:false,id:'opening-'+O.serial++};
 O.lanes.push(q);combatWarningTick(q,q.id,0,q.warn);return q;
}
function missionAssaultTick(O,dt){
 O.t+=dt;O.allT+=dt;
 while(O.index<O.events.length&&O.t>=O.events[O.index].at){const e=O.events[O.index++];O.history.push(e.kind+':'+e.direction);
  if(e.kind==='lane')missionLane(e,O);else missionJetSpawn(e,O);}
 for(const q of O.lanes){q.t+=dt;combatWarningTick(q,q.id,q.t,q.warn);
  if(!q.released&&q.t>=q.warn){q.released=true;missionJetSpawn(q,O);(Audio.SFX.tlvJetEngine||Audio.SFX.enemyShoot||function(){})();}}
 O.lanes=O.lanes.filter(q=>q.t<q.warn+.12);
 if(O.t>=O.finish&&!enemies.some(e=>e._mission29&&!e.dead)&&!groundTargetingFx.some(q=>q._mission29&&!q.dead)){
  s6Opening=null;run._mission29OpeningDone=true;Input.clearTaps();}
}
s6OpeningTick=function(dt){const O=s6Opening;if(O?.phase==='assault')return missionAssaultTick(O,dt);
 const end=O?.phase==='flyover';MISSION29_BASE.opening(dt);
 if(end&&!s6Opening&&!run._mission29OpeningDone)missionAssaultStart();};
function missionBomb(e){const n=e._mission29.n,T=targetShip(e.x,e.y);
 // Committed spots, limited pressure. No hostile FOV/zone overlay on this wave.
 const limit=[3,5,7][n];if(groundTargetingFx.filter(q=>q._mission29&&!q.dead).length>=limit)return;
 const offset=e._mission29.targetOffset;
 const q=groundTargetingSpawn({kind:'missile',x:clamp(T.x+offset,camLeftX()+42,camRightX()-42),
  y:clamp(T.y+offset*.55,viewTopY()+85,VH-48),owner:e,track:false,lane:false,warn:[1.65,1.5,1.35][n],
  radius:[25,27,29][n],size:76,active:.5,sound:'expBig',shake:5,
  onImpact:g=>{explode(g.x,g.y,90,'red');explode(g.x-19,g.y+8,38,'orange',null,null,null,null,true);}});
 q._mission29=true;q._jetBomb={x:e.x,y:e.y};
 (Audio.SFX.missile||Audio.SFX.enemyShoot||function(){})();
}
function missionJetNose(e){
 if(typeof s611FlightNose==='function'&&s611M(e))return s611FlightNose(e);
 if(typeof r46Model==='function'&&r46Model(e))return r46Point(e,'centre');
 const a=e._mission29.heading,size=e._drawH||Math.max(e.w,e.h);
 return{x:e.x+Math.cos(a)*size*.41,y:e.y+Math.sin(a)*size*.41,angle:a};
}
const S6_OPENING_GUN_LEAD=[.52,.46,.40];
const S6_FLEET_SORTIE={
 easy:{entry:362,attack:226,lead:.53,bank:.22,anticipation:0},
 normal:{entry:420,attack:250,lead:.48,bank:.30,anticipation:0},
 hard:{entry:483,attack:273,lead:.44,bank:.41,anticipation:.11},
 furious:{entry:548,attack:298,lead:.40,bank:.50,anticipation:.16},
 insanity:{entry:597,attack:320,lead:.38,bank:.54,anticipation:.19}
};
function s6FleetGunLead(j,rank){return j._s611Run?.pace?.lead??S6_OPENING_GUN_LEAD[rank];}
function s6OpeningGunPoint(j){return j._mission29||j._s611Run?missionJetNose(j):p2OpeningNose(j);}
function s6OpeningGunTick(j,dt,rank){
 if(j.dead||j._dyingT!=null)return;
 const flight=j._mission29||j._s611Run;
 const lead=s6FleetGunLead(j,rank),G=j._openingGun||(j._openingGun={age:0,next:0,remaining:rank===2?3:2,flash:0});
 G.flash=Math.max(0,G.flash-dt);
 if(!G.remaining)return;
 const p=s6OpeningGunPoint(j);
 if(p.x<camLeftX()-6||p.x>camRightX()+6||p.y<viewTopY()+8||p.y>VH-9)return;
 G.age+=dt;
 if(G.age<lead){if(!G.fired)combatWarningTick(j,'opening-nose-gun',G.age,lead);return;}
 if(G.age<G.next)return;
 G.next=G.age+(flight?[.14,.12,.105][rank]:.11);
 const shot=eShootT(p.x,p.y,p.angle,flight?[5.8,6.6,7.4][rank]:4.5,'mg',{owner:j,silent:true,noMuzzle:true});
 if(!shot||shot.dead||shot._ai27Held)return;
 G.flash=.11;G.fired=true;G.remaining--;
 combatAudio0927(j,'enemyMachineGunLight',.10);
}
function s6OpeningGunDraw(j,rank){
 const G=j._openingGun;if(!G||j.dead||j._dyingT!=null)return;
 const p=s6OpeningGunPoint(j),a=p.angle;
 if(G.flash>0&&typeof R46_FEEDBACK!=='undefined'){
  const B=R46_FEEDBACK.banks.sky_muzzle,frame=Math.min(B.frames-1,Math.floor((1-G.flash/.11)*B.frames));
  r46Blit(B,frame,a,p.x,p.y,27);
 }else if(G.remaining>0&&G.age>0&&!G.fired){
  const len=480;
  combatWarningDraw(j,{x:p.x,y:p.y,ex:p.x+Math.cos(a)*len,ey:p.y+Math.sin(a)*len,len,
   progress:G.age/s6FleetGunLead(j,rank),width:17,fieldOnly:true});
 }
}
function s6FlightEase(x){const u=clamp(x,0,1);return u*u*(3-2*u);}
s6StrikeTick=function(e,dt){const A=e._mission29||e._s611Run;if(!A)return MISSION29_BASE.strike(e,dt);
 A.t+=dt;A.age+=dt;e._s6Strike.t=A.t;
 const L=camLeftX(),R=camRightX(),T=viewTopY(),n=A.n;
 const visible=e.x>L+22&&e.x<R-22&&e.y>T+26&&e.y<VH-38;
 const fleet=e._s611Run;
 if(fleet&&!A.pace){
  A.pace=S6_FLEET_SORTIE[diffKey]||S6_FLEET_SORTIE.normal;
  A.entryLane=e.x;
 }
 const speedIn=A.pace?.entry??(A.fast?[510,630,740]:[350,455,570])[n],speedFire=A.pace?.attack??[235,275,315][n],speedOut=[480,560,670][n];
 let speed=speedIn;
 if(A.phase==='approach'){
  if(visible)A.visible+=dt;
  const p=targetShip(e.x,e.y);
  if(!A.read&&visible)A.read={x:p.x,y:p.y};
  if(A.kind==='bomb'&&visible&&A.visible>=.07&&!A.dropped){A.dropped=true;missionBomb(e);}
  const u=s6FlightEase((A.visible-.025)/.235),v=s6FlightEase(A.visible/.26);
  const bank=A.profile===1?-.44*Math.sin(Math.PI*u)+.42*v:A.profile===2?.21*u+.20*v:.57*u;
  A.heading=A.startHeading+A.turn*bank;
  if(A.read&&fleet){
   if(A.runAim==null){
    const anticipation=A.pace.anticipation,lead=clamp((p._vx||0)*anticipation,-44,44);
    const lane=clamp(A.entryLane,L+47,R-47);
    const reach=A.stormTurn?145:38;
    const tx=clamp(lerp(A.read.x,lane,.30)+lead-(A.profile===2?A.turn*32:0),
      Math.max(L+35,lane-reach),Math.min(R-35,lane+reach));
    const ty=Math.max(e.y+148,A.read.y),bank=A.profile===0?A.pace.bank*.60:A.pace.bank;
    const limit=A.stormTurn?.52:bank;
    A.runAim=clamp(s1aAngle(Math.atan2(ty-e.y,tx-e.x)-A.startHeading),-limit,limit);
   }
   A.heading=A.startHeading+A.runAim*s6FlightEase(A.visible/.25);
  }else if(A.read){
   const leadX=n?clamp((p.x-A.read.x)*.85,-62,62):0,leadY=n?clamp((p.y-A.read.y)*.55,-35,35):0;
   const bracket=A.profile===2?-A.flank*58:0;
   const x=clamp(p.x+leadX+bracket,L+50,R-50);
   const y=clamp(p.y+leadY,T+60,VH-38);
   const angle=Math.atan2(y-e.y,x-e.x)-A.startHeading;
   const offset=Math.atan2(Math.sin(angle),Math.cos(angle));
   A.heading=lerp(A.heading,A.startHeading+clamp(offset,-.78,.78),s6FlightEase((A.visible-.04)/.24));
  }
  speed=lerp(speedIn,speedFire,v);
  if(A.visible>=.28){A.phase='attack';A.age=0;A.committed=A.heading;}
 }else if(A.phase==='attack'){
  speed=speedFire;s6OpeningGunTick(e,dt,n);
  const G=e._openingGun;
  if((G&&!G.remaining&&G.flash<=0)||A.age>s6FleetGunLead(e,n)+.47){
   A.phase='exit';A.age=0;e._openingGun=null;
   A.depart=Math.PI/2-A.turn*(fleet ? .12 : .64);
   if(A.stormTurn){
    // Cross the centre in pairs or peel back toward the entry flank.
    const sign=A.profile===0?A.turn:-A.turn;
    A.depart=Math.PI/2+sign*(A.profile===0?2.92:2.36);
   }
  }
 }else{
  const u=s6FlightEase(A.age/(A.stormTurn?.62:.42));
  A.heading=lerp(A.committed,A.depart,u);speed=lerp(speedFire,speedOut,u);
 }
 A.speed=speed;e.x+=Math.cos(A.heading)*speed*dt;e.y+=Math.sin(A.heading)*speed*dt;e.spin=0;
 if(A.t>4.8||e.x<L-170||e.x>R+170||e.y>VH+110||A.phase==='exit'&&e.y<T-110)e.dead=true;
};
furyFleetDraw=function(e){const A=e._mission29;if(!A)return MISSION29_BASE.fleet(e);if(e.dead||e._dyingT!=null)return true;
 const f={east:0,west:1,south:2}[A.direction],h=72,w=72;
 if(!missionCell('bluejets',f,e.x-w/2,e.y-h/2,w,h))return MISSION29_BASE.fleet(e);
 e._drawW=w;e._drawH=h;return true;
};
s6OpeningDraw=function(){const O=s6Opening;if(O?.phase!=='assault')return MISSION29_BASE.openingDraw();
 for(const q of O.lanes){if(q.released)continue;const side=q.direction!=='south',p=clamp(q.t/q.warn,0,1);
  const L=camLeftX(),R=camRightX(),top=viewTopY(),col=l23FovPhase(p),key='bmfx_fov_'+col+'_tall';
  const x=side?L:q.x-34,y=side?q.y-29:top,w=side?viewW():68,h=side?58:viewH();
  // The authored shared field plate fills the actual swept strip, leaving visible safe lanes.
  ctx.save();ctx.globalAlpha=.18+.14*p;ctx.fillStyle=col==='green'?'#32e891':col==='yellow'?'#ffd74b':'#ff4840';ctx.fillRect(x,y,w,h);
  if(XART.rdy(key)){ctx.globalAlpha=.30;ctx.drawImage(XART.get(key),x,y,w,h);}ctx.restore();
  const alert='bmfx_alert_'+col+'_danger',ax=side?(q.direction==='west'?R-27:L+27):q.x,ay=side?q.y:top+33;
  if(XART.rdy(alert)){const im=XART.get(alert),s=32;ctx.save();ctx.globalAlpha=p<.5?1:.6+.4*Math.abs(Math.sin(q.t*(8+p*20)));ctx.drawImage(im,ax-s/2,ay-s/2,s,s);ctx.restore();}
 }};
beginStage=function(num){const r=MISSION29_BASE.stage.apply(this,arguments);run._mission29OpeningDone=false;
 if(num===6||num===7||num===8)missionWarm();return r;};

/* One upright toxic doorway everywhere; never the old ground seal or circular warp. */
function missionToxicPortal(frame,x,y,h,w){return s7mBlit('portal',clamp(frame|0,0,15),x,y,w||h*.87,h,0,1);}
fr27ToxicPortal=function(frame,x,y,size){const f=frame<4?frame:frame===4?4+Math.floor(efxClock*10)%8:12+Math.min(3,(frame-5)*2);
 return missionToxicPortal(f,x,y,size*1.8,size*1.55);};
function missionIntro(b){const M=b?._s7mod;return M&&!M.tank&&M.mode==='portal'&&!M._mission29IntroDone;}
s7mTick=function(b,dt){const M=b?._s7mod||(s7mOwns(b)?s7mInit(b):null);
 if(missionIntro(b)){
  const I=M._mission29Intro||(M._mission29Intro={t:0,fx:.3,serial:0,said:false});I.t+=dt;M.clock+=dt;M.t=0;
  const F=b._s7warden.final;F.phase='portalClose';b._s7FinalNoBar=true;b._s7warden.noHit=true;player.invuln=Math.max(player.invuln,3);
  eBullets.length=0;pBullets.length=0;storySkip();
  if(!I.said&&I.t>=1){I.said=true;F.radio={who:missionRadioWho('DECKER'),full:'RADAR RELAY IS JAMMED. I AM READING AN ANOMALY... SOMETHING IS COMING THROUGH!',t:0,typed:0,dur:6.6};Audio.SFX.lockAlert?.();}
  if(F.radio){F.radio.t+=dt;F.radio.typed+=dt*38;}
  I.fx-=dt;if(I.fx<=0&&I.t<6.8){I.fx=.42;const L=camLeftX(),R=camRightX(),i=I.serial++;
   const x=i%2?R-35:L+35,y=viewTopY()+65+(i*73)%(viewH()-115);fr27ToxicExplosion(x,y,90+i%3*22,i);s7mSound(i%4?'expSmall':'expBig');shake=Math.max(shake,2.5);}
  if(I.t>=7){M._mission29IntroDone=true;M.t=0;F.radio=null;(Audio.SFX.warpGate||Audio.SFX.teleportIn||function(){})();}
  return true;
 }
 return MISSION29_BASE.s7(b,dt);
};
const MISSION29_S7DRAW=s7mDraw;
s7mDraw=function(b){const M=b?._s7mod,E=M?.frExit;if(!E)return MISSION29_S7DRAW(b);
 if(b.y-(b.h||260)>VH+40)return true;
 // Frozen wreck pose shares the terrain's source position. No chase/recover animation.
 if(!E.pose){E.pose=s7mPose(b).map(p=>({...p}));E.x=b.x;}
 b.x=E.x;b.y=E.groundY+E.travel;M.height=0;M.drop=0;M.lean=0;
 for(const p of E.pose){const part=M.parts.find(q=>q.id===p.id);if(part&&part.hp<=0)continue;
  s7mBlit(p.id==='body'?'body':'warden',p.cell,b.x+p.x,b.y+p.y,p.w,p.h,p.a||0,1,.10+.07*Math.sin(E.t*16));}
 return true;
};
fr27Exit=function(b,dt){const r=MISSION29_BASE.exit(b,dt),E=b._s7mod.frExit;if(E){b.y=E.groundY+E.travel;b.x=E.x??b.x;
 b._s7warden.final.bossHidden=b.y-(b.h||260)>VH+40;}return r;};
drawS7FinalPortalWorld=function(){if(run.stage!==7)return;const M=boss?._s7mod;if(!M||M.tank)return;
 const E=M.frExit;if(E){if(E.t<14.1||E.t>=18.5)return;const age=E.t-14.1,close=clamp((E.t-17.3)/1.2,0,1);
  const f=close?12+Math.min(3,Math.floor(close*4)):age<.8?Math.min(3,Math.floor(age*5)):4+Math.floor(age*10)%8;
  missionToxicPortal(f,E.portalX,E.portalY,274*(1-close),240*(1-close));return;}
 if(missionIntro(boss)){const t=M._mission29Intro?.t||0;if(t>=3.3)missionToxicPortal(Math.min(7,Math.floor((t-3.3)*3)),worldWidth()/2,149,274);return;}
 if(['portal','entry','roar'].includes(M.mode)){
  const f=M.mode==='roar'?12+Math.min(3,Math.floor(M.t/.3)):4+Math.floor(M.clock*10)%8;
  if(M.mode!=='roar'||M.t<1.2)missionToxicPortal(f,worldWidth()/2,149,274);}
};
drawBG=function(dt){const r=MISSION29_BASE.bg(dt);if(run.stage===7&&missionIntro(boss)){
 const t=boss._s7mod._mission29Intro?.t||0,a=Math.min(.55,t/.65*.55)*clamp((7.6-t)/.9,0,1);
 ctx.save();ctx.fillStyle='rgba(0,2,0,'+a+')';ctx.fillRect(camLeftX()-8,viewTopY()-8,viewW()+16,viewH()+16);ctx.restore();}return r;};
drawCampaignRadar=function(){if(run.stage!==7||!missionIntro(boss))return MISSION29_BASE.radar();
 const {x,y,w,h}=bottomHudLayout().radar;MISSION29_BASE.radar();
 missionCell('radar',Math.floor((boss._s7mod._mission29Intro?.t||0)*18),x+8,y+8,w-16,h-16);
 campText('JAM',x+w/2,y+h/2,7,'#c4ffab');};
