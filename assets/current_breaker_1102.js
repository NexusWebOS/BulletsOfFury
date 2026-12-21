"use strict";
/* CB112: Current Breaker's authored liquid arsenal. Native HP, damage,
   shared cues, defensive clears, hit flashes and death remain the owners. */
const CB112={base:{spawn:spawnEnemy,tick:s911Tick,visual:s911Visual,guns:s911Guns,draw:s911Draw,shot:s911Projectile,
 play:updatePlay,targets:_lockTargets,cancel:s911Cancel,bg:drawBG,load:stageLoadBegin,begin:beginStage,
 intercept:enemyOrdnanceCanIntercept,break:ordnanceBreak1002},balls:[],fx:[],events:[],serial:0};
for(const B of Object.values(CB112_ART.banks))XART._src[B.key]=B.path;
function cb112Own(e){return e?._s911?.model==='current';}
function cb112Live(e){return cb112Own(e)&&s911Live(e);}
function cb112Log(e,event,data={}){CB112.events.push({id:e?._s911?.id,event,t:efxClock,...data});if(CB112.events.length>1800)CB112.events.shift();}
function cb112Set(e,phase){const q=e._cb112;Object.assign(q,{phase,t:0,beat:0,round:0,flightNext:null,from:{x:e.x,y:e.y}});e._s911.phase=phase;e._s911.t=0;e._s911.attack=phase;cb112Log(e,'phase',{phase,tier:q.tier||1});}
function cb112Tier(e){
 if(!e?._cb112Boss||!e.maxhp)return 1;
 const r=e.hp/e.maxhp;
 return r<=.30?3:r<=.65?2:1;
}
function cb112WaterBurst(e,x,y,count=8,spd=225,offset=0){
 for(let i=0;i<count;i++){
  const a=offset+i*TAU/count;
  const q=eShootT(x,y,a,spd/60,'s9needle',{owner:e,noMuzzle:true,silent:true});
  if(q)Object.assign(q,{_s911Owner:e,_weaponProof:true,_shootable:false,_noArsenal:true,homing:false});
 }
}
function cb112HydroOrb(e,x,y,a,spd=125){
 const hp=diffKey==='easy'?16:diffKey==='normal'?20:26;
 const q=eShootT(x,y,a,spd/60,'s9pair',{owner:e,noMuzzle:true,silent:true,w:42,h:42});
 if(!q)return null;
 Object.assign(q,{_s911Owner:e,_cb112HydroOrb:true,_weaponProof:false,_shootable:true,hp,maxhp:hp,_wbFlash:0,_born:efxClock,homing:false});
 return q;
}
function cb112HydroRupture(e,x,y){
 cb112Splash(e,x,y,140);
 for(const seat of seatList())withSeat(seat,()=>{if(!player.dead&&!player.out&&player.invuln<=0&&Math.hypot(player.x-x,player.y-y)<46)playerHit('Mini Hydro Geyser');});
 cb112WaterBurst(e,x,y,8,235,efxClock);
 if(Audio?.SFX?.waterSplash)Audio.SFX.waterSplash();
 shake=Math.max(shake,4);
 cb112Log(e,'hydro-orb-rupture',{x,y});
}
function cb112MegaWave(e,x,y,width){
 const b=s911Shot(e,{x,y,angle:Math.PI/2},'wave',3.25,true);
 if(!b)return null;
 b._cb112Wave={born:efxClock,side:false,mega:true,drawW:width,w:width*.88,h:Math.round(width*.22)};
 b.w=b._cb112Wave.w*.5;b.h=b._cb112Wave.h*.5;
 b._weaponProof=true;b._shootable=false;
 if(Audio?.SFX?.tidalWaterWave)Audio.SFX.tidalWaterWave();
 cb112Splash(e,x,y,130);
 cb112Log(e,'mega-tidal-wave',{x,y,width});
 return b;
}
function cb112ChooseNext(e,last){
 const q=e._cb112;
 if(last)q.lastAttack=last;
 if(!e._cb112Boss)return null;
 const tier=cb112Tier(e);
 const all=['mega-tidal','grenades','flight','tidal','marble','depth'];
 const choices=all.filter(k=>k!==q.lastAttack);
 const T=targetShip(e.x,e.y);
 const pxRatio=clamp((T.x-camLeftX())/Math.max(1,viewW()),0,1);
 const pyRatio=clamp((T.y-viewTopY())/Math.max(1,VH-viewTopY()),0,1);
 const corner=pxRatio<.26||pxRatio>.74,center=pxRatio>=.35&&pxRatio<=.65,high=pyRatio<.62;
 const weights=choices.map(k=>{
  let w=k==='mega-tidal'?1.5:1.0;
  if(corner&&(k==='flight'||k==='grenades'||k==='mega-tidal'))w+=1.3;
  if(center&&(k==='mega-tidal'||k==='tidal'||k==='depth'))w+=1.35;
  if(high&&(k==='marble'||k==='flight'))w+=1.1;
  if(tier>=2&&(k==='mega-tidal'||k==='tidal'||k==='marble'||k==='depth'))w+=.65;
  if(tier===3&&(k==='mega-tidal'||k==='marble'||k==='depth'))w+=.6;
  return w;
 });
 let r=Math.random()*weights.reduce((a,c)=>a+c,0),pick=choices[0];
 for(let i=0;i<choices.length;i++){r-=weights[i];if(r<=0){pick=choices[i];break;}}
 q.lastAttack=pick;
 if(pick==='mega-tidal')return 'mega-tidal-charge';
 if(pick==='grenades')return 'grenade-charge';
 if(pick==='flight')return 'flight-launch';
 if(pick==='tidal')return 'tidal-charge';
 if(pick==='marble'){q.human=e._s911.human=false;return 'marble';}
 return 'depth-launch';
}
function cb112Init(e){if(e._cb112)return e._cb112;const q=e._cb112={age:0,t:0,phase:'entry',scale:1,dark:0,human:false,cycleDone:false,tier:1,tierFlash:0,riptideAlpha:0,riptideDir:1,whirlAlpha:0,lastAttack:null,home:clamp(e.x,camLeftX()+100,camRightX()-100),baseW:e.w,baseH:e.h,entryY:e.y};
 e._noBodyContact=true;cb112Set(e,'entry');return q;}
function cb112BossInit(b){
 const M=S911_ART.models.current;
 b.x=worldWidth()/2;b.y=viewTopY()-M.span*.68;
 b.w=M.extent[0]*M.span/256+10;b.h=M.extent[1]*M.span/256+10;
 b._s911={id:++S911.serial,model:'current',head:Math.PI/2,fired:[],beams:[],lanes:[]};
 b._noHit=true;
 b._spaceContact=shot=>cb112BossContact(b,shot.x,shot.y,Math.min(12,Math.max(shot.w||0,shot.h||0)/2));
 cb112Init(b);
}
function cb112BossContact(b,x,y,radius=0){
 return !b.dead&&!b._noHit&&s911OpaqueAt(b,x,y,radius);
}
function cb112BossTick(b,dt){
 cb112Tick(b,dt);
 b.enter=b._cb112.phase==='entry'||b._cb112.phase==='transform';
 b._noHit=cbgLiquid(b)||cbgDepth(b)||!s9fOnScreen(b);
}
function cb112Scale(e){return s911M(e).span/256*(e._cb112?.scale??1);}
function cb112Point(e,p){const k=cb112Scale(e);return{x:e.x+(p[0]-192)*k,y:e.y+(p[1]-192)*k,angle:Math.PI/2};}
function cb112Action(e){const q=e._cb112,t=q.t;if(q.phase==='grenade-charge')return Math.min(3,Math.floor(t/.24));
 if(q.phase==='grenades'){const n=Math.floor(t/q.interval),u=t/q.interval-n;return(n%2?4:0)+(u<.24?0:u<.54?1:u<.78?2:3);}
 if(q.phase==='tidal-charge'||q.phase==='mega-tidal-charge')return 8+Math.min(3,Math.floor(t/.24)%4);
 if(q.phase==='tidal'||q.phase==='mega-tidal'){const u=t/.78%1;return 8+Math.min(7,Math.floor(u*8));}
 return 8+Math.floor(q.age*8)%4;
}
function cb112Visual(e){const q=e._cb112,A=e._s911,M=s911M(e),k=cb112Scale(e);let B,f=0,flow=null,view='front';
 if(!q)return CB112.base.visual(e);
 if(q.phase==='entry'||q.phase==='marble'||q.phase==='marble-settle'){B=CB112_ART.banks.orb;f=Math.floor(q.age*(q.phase==='entry'?95:140))%32;flow=CB112_ART.banks.orb_flow;view='orb';}
 else if(q.phase==='transform'||q.phase==='reform'){B=M.morph;f=Math.min(B.frames-1,Math.floor(q.t/(q.phase==='transform'?1.75:1.15)*B.frames));flow=CB112_ART.banks.morph_flow;view='transform';}
 else if(q.phase==='flight-launch'||q.phase==='depth-launch'){B=M.flightLaunch;f=Math.min(7,Math.floor(q.t/.36*8));view='tilt';}
 else if(['flight-exit','flight-warn-n','flight-n','flight-warn-s','flight-s','depth-exit','depth-return-exit','depth-arrive','front-arrive','flight-turn','depth-turn'].includes(q.phase)){B=M.flight;view='overhead';}
 else if(q.phase==='flight-return'||q.phase==='depth-settle'){B=M.flightReturn;f=Math.min(7,Math.floor(q.t/.32*8));view='tilt';}
 else if(q.phase==='depth-spin'||q.phase==='depth-charge'||q.phase==='depth-linger'){B=CB112_ART.banks.yaw;f=q.phase==='depth-charge'?Math.floor(q.t*18)%32:Math.floor(q.t*(44+Math.min(34,q.t*12)))%32;flow=CB112_ART.banks.yaw_flow;view='yaw';}
 else{B=CB112_ART.banks.actions;f=cb112Action(e);flow=CB112_ART.banks.actions_flow;}
 return[{B,f,p:e,angle:view==='overhead'?A.head:Math.PI/2,scale:k,flow,view}];
}
s911Visual=function(e){return cb112Own(e)?cb112Visual(e):CB112.base.visual.apply(this,arguments);};
s911Guns=function(e){if(!e?._cb112)return CB112.base.guns.apply(this,arguments);const q=e._cb112,v=cb112Visual(e)[0],M=s911M(e);let p;
 if(v.view==='yaw')p=CB112_ART.yawHands[v.f];
 else if(v.view==='front')p=CB112_ART.hands[v.f];
 else if(v.view==='overhead')p=M.flightPalms[v31Dir(e._s911.head,8)].map(p=>p.map(n=>n+64));
 else if(v.view==='tilt')p=(q.phase==='flight-return'||q.phase==='depth-settle'?M.returnPalms:M.launchPalms)[v.f].map(p=>p.map(n=>n+64));
 else p=[[146,210],[238,210]];
 return p.map((p,i)=>({...cb112Point(e,p),index:i}));};
function cb112Cue(e,key,gap=.16){combatAudio0927(e,key,gap);}
function cb112Grenade(e,p,angle=null){const q=e._cb112,T=targetShip(e.x,e.y),aim=angle==null?{x:clamp(T.x+(p.index?30:-30),camLeftX()+35,camRightX()-35),y:clamp(T.y,PLAY.y+100,VH-40)}:{x:p.x+Math.cos(angle)*190,y:p.y+Math.sin(angle)*190},b=s911Shot(e,{...p,angle:Math.atan2(aim.y-p.y,aim.x-p.x)},'grenade',1,true);
 if(!b)return;const flight=1.4;b._cb112Grenade=true;b._s911Hazard={kind:'grenade',target:aim,age:0,flight};b.vx=(aim.x-p.x)/flight/60;b.vy=(aim.y-p.y)/flight/60;S911.hazards.add(b);cb112Log(e,'grenade',{hand:p.index,x:p.x,y:p.y,radial:angle!=null});}
function cb112Wave(e,p,angle,side=false){const b=s911Shot(e,{...p,angle},'wave',side?3.7:2.6,true);if(!b)return;
 b._cb112Wave={born:efxClock,side,w:side?32:145,h:side?82:40};b.w=b._cb112Wave.w*.25;b.h=b._cb112Wave.h*.25;b._weaponProof=true;b._shootable=false;cb112Log(e,'wave',{side,index:p.index,x:p.x,y:p.y,angle,phase:e._cb112.phase,pose:cb112Visual(e)[0].f});}
function cb112Roller(e,p){const T=targetShip(e.x,e.y),a=Math.atan2(T.y-p.y,T.x-p.x),b=s911Shot(e,{...p,angle:a},'laser-orb',2.9,true);if(!b)return;
 const F={id:++CB112.serial,e,q:b,t:0,size:12,done:false,returning:null};b._cb112Roller=F;b._weaponProof=true;b._shootable=false;b.homing=false;CB112.balls.push(F);cb112Log(e,'roller',{id:F.id,hand:p.index});}
function cb112Splash(e,x,y,size=100){CB112.fx.push({e,x,y,t:0,life:.65,size});if(CB112.fx.length>64)CB112.fx.shift();cb112Cue(e,'cfComboWater',.12);}
function cb112Weapon(F,shot){if(F.done||F.returning||!F.q||F.q.dead||!shot||shot.dead)return false;const missile=['gmiss','missile','nukem','retinaMissile'].includes(shot.kind)||/missile|rocket|warhead/i.test(shot.kind||'');
 const b=F.q;b.dead=true;F.q=null;if(missile){F.returning={x:b.x,y:b.y,size:F.size,t:0,seat:shot.seat||1};cb112Cue(F.e,'missileHit',.1);cb112Log(F.e,'roller-reflected',{id:F.id});}
 else{F.done=true;cb112Splash(F.e,b.x,b.y,120);cb112Log(F.e,'roller-safe-splash',{id:F.id});}
 if(!shot.pierce&&shot.kind!=='beam')shot.dead=true;return true;}
function cb112Segment(px,py,x1,y1,x2,y2,r){const dx=x2-x1,dy=y2-y1,d=dx*dx+dy*dy,u=d?clamp(((px-x1)*dx+(py-y1)*dy)/d,0,1):0;return Math.hypot(px-x1-u*dx,py-y1-u*dy)<=r;}
function cb112Intercept(dt){for(const b of eBullets)if(!b.dead&&b._cb112Wave){const q=b._cb112Wave,g=Math.min(1,.25+Math.max(0,efxClock-q.born)*2.5);b.w=q.w*g;b.h=q.h*g;}
 for(const b of eBullets){
  if(b.dead||!b._cb112HydroOrb)continue;
  b._wbFlash=Math.max(0,(b._wbFlash||0)-dt);
  if(b.y>VH-48){b.dead=true;cb112HydroRupture(b._s911Owner,b.x,b.y);continue;}
  for(const p of pBullets){
   if(p.dead)continue;
   let hit=false;
   if(p.kind==='beam')hit=Math.abs(p.x-b.x)<24+(p.w||12)/2&&b.y+24>=(p.top??PLAY.y)&&b.y-24<=(p.bot??player.y);
   else if(p.kind==='flame')hit=flameHit(p,b.x,b.y,44,44);
   else if(p.kind==='firewhip'&&p.reach&&p.duration)hit=fireWhipTouches(p,b,(p.t||0)/p.duration,(p.t||0)/p.duration);
   else hit=Math.hypot(p.x-b.x,p.y-b.y)<24+Math.max(p.w||6,p.h||8)*.45;
   if(hit){
    b.hp=(b.hp||20)-Math.max(3,p.dmg||6);b._wbFlash=.12;
    if(!p.pierce&&p.kind!=='beam')p.dead=true;
    if(b.hp<=0){b.dead=true;cb112HydroRupture(b._s911Owner,b.x,b.y);break;}
   }
  }
 }
 for(const F of CB112.balls){if(F.done||F.returning||!F.q||F.q.dead)continue;const b=F.q,r=F.size*.36;
 for(const p of pBullets){if(p.dead)continue;let hit=false;if(p.kind==='beam')hit=Math.abs(p.x-b.x)<r+(p.w||12)/2&&b.y+r>=(p.top??PLAY.y)&&b.y-r<=(p.bot??player.y);
 else if(p.kind==='flame')hit=flameHit(p,b.x,b.y,r*2,r*2);
 else if(p.kind==='firewhip'&&p.reach&&p.duration)hit=fireWhipTouches(p,b,(p.t||0)/p.duration,(p.t||0)/p.duration);
 else hit=cb112Segment(b.x,b.y,p.x,p.y,p.x+(p.vx||0)*dt*60-b.vx*dt*60,p.y+(p.vy??-(p.spd||0))*dt*60-b.vy*dt*60,r+Math.max(p.w||4,p.h||8)*.4);
 if(hit&&cb112Weapon(F,p))break;
 }}}
function cb112Effects(dt){for(const f of CB112.fx)f.t+=dt;CB112.fx=CB112.fx.filter(f=>f.t<f.life);
 for(const F of CB112.balls){if(F.done)continue;if(!cb112Live(F.e)){F.done=true;if(F.q)F.q.dead=true;continue;}F.t+=dt;
 if(F.returning){const r=F.returning;r.t+=dt;const u=clamp(r.t/.72,0,1);F.x=lerp(r.x,F.e.x,u);F.y=lerp(r.y,F.e.y,u);F.size=lerp(r.size,12,u);if(u>=1){F.done=true;const before=F.e.hp,save=_dmgBullet,src=_dmgSrc,seat=_shooter;_dmgBullet=null;_dmgSrc='missile';shooterSet(r.seat);try{
  if(F.e===boss){
   const hitX=_lastHitX,hitY=_lastHitY,counterDmg=(boss._cb112Boss&&cb112Tier(boss)>=2)?45:22;
   _lastHitX=boss.x;_lastHitY=boss.y;boss._cb112Counter=true;
   try{hitBoss(counterDmg);}finally{boss._cb112Counter=false;_lastHitX=hitX;_lastHitY=hitY;}
   if(counterDmg>22){boss.flash=Math.max(boss.flash||0,.28);shake=Math.max(shake,5);if(Audio?.SFX?.waterSplash)Audio.SFX.waterSplash();}
  }else hitEnemy(F.e,22);
 }finally{_dmgBullet=save;_dmgSrc=src;shooterSet(seat);}cb112Splash(F.e,F.e.x,F.e.y,(F.e._cb112Boss&&cb112Tier(F.e)>=2)?118:82);cb112Log(F.e,'roller-counter-hit',{id:F.id,damage:before-F.e.hp});}}
 else if(F.q){F.size=Math.min(58,12+F.t*24);F.q.w=F.q.h=F.size*.65;F.x=F.q.x;F.y=F.q.y;if(F.q.dead||!eBullets.includes(F.q)){F.done=true;cb112Splash(F.e,F.x,F.y,85);}}
 }CB112.balls=CB112.balls.filter(F=>!F.done);}
function cb112Warn(e,x,y,angle,progress,width=80,len=900){combatWarningDraw(e,{x,y,ex:x+Math.cos(angle)*len,ey:y+Math.sin(angle)*len,width,len,progress:clamp(progress,0,1),fieldOnly:true});}
function cb112ElementalField(e,q,dt,cx){
 const tier=cb112Tier(e);
 const riptideOn=e._cb112Boss&&tier>=2&&q.phase==='tidal';
 const whirlOn=e._cb112Boss&&tier>=3&&q.phase==='marble';
 q.riptideAlpha=clamp((q.riptideAlpha||0)+(riptideOn?dt*2.4:-dt*2.2),0,1);
 q.whirlAlpha=clamp((q.whirlAlpha||0)+(whirlOn?dt*2.4:-dt*2.2),0,1);
 q.tierFlash=Math.max(0,(q.tierFlash||0)-dt);
 if(riptideOn){
  const force=(tier>=3?76:54)*(diffKey==='easy'?.55:diffKey==='normal'?.82:1);
  for(const seat of seatList())withSeat(seat,()=>{if(!player.dead&&!player.out)player.x=clamp(player.x+(q.riptideDir||1)*force*dt,camLeftX()+18,camRightX()-18);});
 }
 if(whirlOn){
  const pull=56*(diffKey==='easy'?.55:diffKey==='normal'?.82:1),wy=VH*.56;
  for(const seat of seatList())withSeat(seat,()=>{
   if(player.dead||player.out)return;
   const dx=cx-player.x,dy=wy-player.y,d=Math.hypot(dx,dy);
   if(d>28){player.x=clamp(player.x+dx/d*pull*dt,camLeftX()+18,camRightX()-18);player.y=clamp(player.y+dy/d*pull*dt,PLAY.y+40,VH-24);}
  });
 }
}
function cb112Tick(e,dt){if(!cb112Live(e))return;const q=cb112Init(e),A=e._s911;q.age+=dt;q.t+=dt;q.beat-=dt;A.age=q.age;A.t=q.t;A.head=A.head??Math.PI/2;e.shoots=e.armed=false;
 const tier=cb112Tier(e);
 if(e._cb112Boss&&tier>(q.tier||1)){
  q.tier=tier;q.tierFlash=tier===3?.95:.8;shake=Math.max(shake,tier===3?6:4);
  if(Audio?.SFX?.waterSplash)Audio.SFX.waterSplash();
  if(s9fOnScreen(e)){cb112Splash(e,e.x,e.y,150);cb112WaterBurst(e,e.x,e.y,tier===3?12:8,tier===3?230:200,q.age);}
  cb112Log(e,'tier-shift',{tier,hp:e.hp,maxhp:e.maxhp});
 }
 const dark=['grenade-charge','grenades','mega-tidal-charge','mega-tidal'].includes(q.phase)?.62:(e._cb112Boss&&tier>=2&&['tidal-charge','tidal'].includes(q.phase))?.52:(e._cb112Boss&&tier>=3&&['marble','depth-charge','depth-spin'].includes(q.phase))?.60:0;q.dark+=clamp(dark-q.dark,-dt*1.9,dt*1.9);
 if(!e._cb112Boss&&(bossActive||subBossActive||bossDefeated||q.age>64)){if(q.phase!=='retreat'){s911Cancel(e);cb112Set(e,'retreat');}}
 const cx=(camLeftX()+camRightX())/2,homeY=PLAY.y+150;
 cb112ElementalField(e,q,dt,cx);
 if(q.phase==='entry'){A.head=Math.PI/2;q.entryY+=170*dt;const taper=clamp((homeY-q.entryY)/65,0,1);e.x=q.home+Math.sin(q.age*8)*22*taper;e.y=q.entryY+Math.cos(q.age*8)*11*taper;if(q.entryY>=homeY){e.y=homeY;if(e._cb112Boss||!s911Live(S911.heavy)||S911.heavy===e){if(!e._cb112Boss)S911.heavy=e;cb112Set(e,'transform');cb112Cue(e,'cfComboWater',.5);}}}
 else if(q.phase==='transform'||q.phase==='reform'){if(q.t>(q.phase==='transform'?1.75:1.15)){q.human=A.human=true;const next=q.phase==='transform'?(e._cb112Boss?'mega-tidal-charge':'grenade-charge'):(e._cb112Boss?cb112ChooseNext(e,'marble'):'tidal-charge');cb112Set(e,next);}}
 else if(q.phase==='mega-tidal-charge'){
  e.x=lerp(e.x,cx,Math.min(1,dt*6));e.y=lerp(e.y,PLAY.y+120,Math.min(1,dt*6));
  combatWarningTick(e,'cb112-mega-c',q.t,1.15);
  if(q.t>1.15){cb112Set(e,'mega-tidal');q.megaStep=0;}
 }
 else if(q.phase==='mega-tidal'){
  e.x=lerp(e.x,cx,Math.min(1,dt*5));e.y=lerp(e.y,PLAY.y+120,Math.min(1,dt*5));
  if(q.megaStep===0&&q.t>=.05){
   // Wave 1: Scaled-up Center Mega Tidal Wave taking up 65% of the screen -> forces player to hug all the way LEFT or RIGHT!
   q.megaStep=1;
   cb112MegaWave(e,cx,PLAY.y+55,viewW()*.65);
   cb112Cue(e,'cfComboWater',.25);
  }else if(q.megaStep===1&&q.t>=.45){
   combatWarningTick(e,'cb112-mega-lr',q.t-.45,.65);
   if(q.t>=1.10){
    // Wave 2: Two overlapping flanking waves launch WHILE Wave 1 is still rolling down -> keeps player on edge!
    q.megaStep=2;
    const flankW=viewW()*.44;
    cb112MegaWave(e,camLeftX()+viewW()*.21,PLAY.y+55,flankW);
    cb112MegaWave(e,camRightX()-viewW()*.21,PLAY.y+55,flankW);
    cb112Cue(e,'cfComboWater',.25);
   }
  }
  if(q.t>3.55)cb112Set(e,cb112ChooseNext(e,'mega-tidal'));
 }
 else if(q.phase==='grenade-charge'){q.interval=turretInterval15(tier>=3?.34:tier>=2?.39:.44);if(q.t>.78){cb112Set(e,'grenades');q.next=q.interval*.55;}}
 else if(q.phase==='grenades'){if(q.t>=q.next){const n=q.round,index=n%2?0:1,p=s911Guns(e)[index];cb112Grenade(e,p);if(e._cb112Boss&&tier>=2&&n%3===2){const T=targetShip(e.x,e.y);cb112WaterBurst(e,p.x,p.y,4,215,Math.atan2(T.y-p.y,T.x-p.x));}cb112Cue(e,'cfComboWater',.15);q.round++;q.next+=q.interval;}if(q.t>(e._cb112Boss?4.2:5.2))cb112Set(e,e._cb112Boss?cb112ChooseNext(e,'grenades'):'flight-launch');}
 else if(q.phase==='flight-launch'){if(q.t>.36){A.head=Math.PI/2;cb112Set(e,'flight-turn');}}
 else if(q.phase==='flight-turn'||q.phase==='depth-turn'){A.head=Math.PI/2+Math.PI*clamp(q.t/.28,0,1);if(q.t>.28){cb112Set(e,q.phase==='flight-turn'?'flight-exit':'depth-exit');cb112Cue(e,'jetDash',.5);}}
 else if(q.phase==='flight-exit'){e.y-=620*dt;if(e.y<viewTopY()-160){const sideOff=(e._cb112Boss&&tier>=2)?(Math.random()<.5?1:-1)*(65+Math.random()*35):85;q.lane=clamp(targetShip(e.x,e.y).x+sideOff,camLeftX()+95,camRightX()-95);e.x=q.lane;e.y=VH+160;A.head=-Math.PI/2;cb112Set(e,'flight-warn-n');cb112Cue(e,'bossWeaponCharge',.6);}}
 else if(q.phase==='flight-warn-n'||q.phase==='flight-warn-s'){combatWarningTick(e,'cb112-flight',q.t,.80);if(q.t>.80){cb112Set(e,q.phase==='flight-warn-n'?'flight-n':'flight-s');cb112Cue(e,'jetDash',.5);}}
 else if(q.phase==='flight-n'||q.phase==='flight-s'){const north=q.phase==='flight-n';A.head=north?-Math.PI/2:Math.PI/2;e.y+=(north?-1:1)*(tier>=2?660:620)*dt;e.x=q.lane+Math.sin(q.t*7)*4;
  if(e.y>PLAY.y+40&&e.y<VH-40){if(q.flightNext==null)q.flightNext=q.t;if(q.t+1e-8>=q.flightNext){s911Guns(e).forEach((p,i)=>{if(p.y>PLAY.y+15&&p.y<VH-15)cb112Wave(e,p,i?0:Math.PI,true);});if(e._cb112Boss&&tier>=2&&q.round%2===0&&typeof groundTargetingSpawn==='function'){groundTargetingSpawn({kind:'water',x:clamp(e.x,camLeftX()+46,camRightX()-46),y:clamp(e.y,PLAY.y+120,VH-54),warn:.95,track:false,lane:false,radius:34,owner:e});}q.round++;q.flightNext+=turretInterval15(tier>=2?.24:.30);cb112Cue(e,'cfComboWater',.18);}}
  if(north&&e.y<viewTopY()-160){const sideOff=(e._cb112Boss&&tier>=2)?(Math.random()<.5?-1:1)*(65+Math.random()*35):-85;q.lane=clamp(targetShip(e.x,e.y).x+sideOff,camLeftX()+95,camRightX()-95);e.x=q.lane;e.y=viewTopY()-160;A.head=Math.PI/2;cb112Set(e,'flight-warn-s');cb112Cue(e,'bossWeaponCharge',.6);}
  else if(!north&&e.y>VH+160){if(e._cb112Boss){e.x=cx;e.y=viewTopY()-180;A.head=Math.PI/2;cb112Set(e,'front-arrive');}else{q.human=A.human=false;cb112Set(e,'marble');}}}
 else if(q.phase==='marble'){const u=clamp(q.t/.55,0,1),ease=u*u*(3-2*u),orbitSpd=tier>=3?.95:.78,a=Math.PI/2+q.t*TAU*orbitSpd; e.x=lerp(q.from.x,cx+Math.cos(a)*(viewW()/2-78),ease);e.y=lerp(q.from.y,VH*.49+Math.sin(a)*(VH*.5-78),ease);
  if(q.t>.60&&q.beat<=0){
   if(e._cb112Boss&&tier>=3&&q.round%2===1){
    cb112WaterBurst(e,e.x,e.y,10,235,q.t*1.2);
    const T=targetShip(e.x,e.y);
    cb112HydroOrb(e,e.x,e.y,Math.atan2(T.y-e.y,T.x-e.x),128);
    cb112Splash(e,e.x,e.y,95);
    if(Audio?.SFX?.waterSplash)Audio.SFX.waterSplash();
   }
   else{for(let i=0;i<9;i++)cb112Grenade(e,{x:e.x,y:e.y,index:i},q.t*.9+i*TAU/9);}
   q.round++;q.beat=tier>=3?.78:.92;cb112Cue(e,'cfComboWater',.22);cb112Log(e,'nine-grenade-pulse',{tier});
  }
  if(q.t>4.25)cb112Set(e,'marble-settle');}
 else if(q.phase==='marble-settle'){const u=clamp(q.t/.55,0,1);e.x=lerp(q.from.x,worldWidth()/2,u);e.y=lerp(q.from.y,homeY,u);if(u>=1)cb112Set(e,'reform');}
 else if(q.phase==='tidal-charge'){if(q.t===dt||!q.riptideDir)q.riptideDir=Math.random()<.5?1:-1;if(q.t>.78){q.riptideDir=Math.random()<.5?1:-1;cb112Set(e,'tidal');q.next=.48;}}
 else if(q.phase==='tidal'){if(q.t>=q.next){const ports=s911Guns(e);ports.forEach((p,i)=>{cb112Wave(e,p,Math.PI/2);cb112Splash(e,p.x,p.y,72);if(e._cb112Boss&&tier>=2)cb112Wave(e,p,Math.PI/2+(i?-.24:.24));});if(e._cb112Boss&&tier>=2){cb112WaterBurst(e,e.x,e.y+28,tier>=3?8:6,220,q.round*.45);if(q.round%2===1){const T=targetShip(e.x,e.y);cb112HydroOrb(e,e.x,e.y+24,Math.atan2(T.y-e.y,T.x-e.x),122);}}q.next+=tier>=3?.95:1.10;q.round++;cb112Cue(e,'cfComboWater',.30);}if(q.t>3.55)cb112Set(e,e._cb112Boss?cb112ChooseNext(e,'tidal'):'depth-launch');}
 else if(q.phase==='depth-launch'){if(q.t>.36){A.head=Math.PI/2;cb112Set(e,'depth-turn');}}
 else if(q.phase==='depth-exit'){e.y-=440*dt;q.scale=Math.max(.34,q.scale-dt*.75);if(e.y<viewTopY()-165){q.scale=.34;e.y=viewTopY()-90;e.x=cx;A.head=Math.PI/2;cb112Set(e,'depth-arrive');}}
 else if(q.phase==='depth-arrive'){e.y+=230*dt;if(e.y>PLAY.y+85){e.y=PLAY.y+85;cb112Set(e,'depth-settle');}}
 else if(q.phase==='depth-settle'){if(q.t>.32)cb112Set(e,'depth-charge');}
 else if(q.phase==='depth-charge'){if(q.t>(e._cb112Boss?.78:1.05)){cb112Set(e,'depth-spin');q.next=.1;cb112Cue(e,'cfComboWater',.4);}}
 else if(q.phase==='depth-spin'){e.x=cx+Math.sin(q.t*(tier>=3?2.1:1.6))*(tier>=3?95:72);e.y=PLAY.y+85+Math.sin(q.t*2.4)*11;
  if(q.t>=q.next){const ports=s911Guns(e),p=ports[q.round%2];cb112Roller(e,p);if(e._cb112Boss&&tier>=3&&q.round%3===2&&typeof groundTargetingSpawn==='function'){const T=targetShip(e.x,e.y);groundTargetingSpawn({kind:'water',x:clamp(T.x,camLeftX()+46,camRightX()-46),y:clamp(T.y,PLAY.y+150,VH-42),warn:1.0,track:false,lane:false,radius:34,owner:e});}q.round++;q.next+=turretInterval15(tier>=3?.36:tier>=2?.44:.52);cb112Cue(e,'cfComboWater',.18);}if(q.t>5.8)cb112Set(e,'depth-linger');}
 else if(q.phase==='depth-linger'){if(q.t>(e._cb112Boss?.55:2.2)){A.head=-Math.PI/2;cb112Set(e,'depth-return-exit');}}
 else if(q.phase==='depth-return-exit'){e.y-=340*dt;if(e.y<viewTopY()-120){e.y=viewTopY()-180;e.x=cx;A.head=Math.PI/2;cb112Set(e,'front-arrive');}}
 else if(q.phase==='front-arrive'){q.scale=Math.min(1,q.scale+dt*.75);e.y+=280*dt;if(e.y>=homeY){e.y=homeY;q.scale=1;cb112Set(e,'flight-return');}}
 else if(q.phase==='flight-return'){if(q.t>.32){q.cycleDone=true;s911Cancel(e);const next=e._cb112Boss?cb112ChooseNext(e,q.lastAttack||'depth'):'retreat';cb112Set(e,next);cb112Log(e,'arsenal-complete',{next});}}
 else if(q.phase==='retreat'){q.dark=Math.max(0,q.dark-dt*2);e.y-=200*dt;if(e.y<viewTopY()-190)e.dead=true;}
 if(!['entry','transform','reform','marble','marble-settle'].includes(q.phase))q.human=A.human=true;
 if(['transform','reform','grenade-charge','grenades','tidal-charge','tidal','depth-charge'].includes(q.phase)){e.x=clamp(e.x+Math.sin(q.age*2.4)*42*dt,camLeftX()+110,camRightX()-110);e.y+=Math.cos(q.age*3.1)*12*dt;}
 e.w=q.baseW*q.scale;e.h=q.baseH*q.scale;A.phase=q.phase;A.t=q.t;
}
s911Tick=function(e,dt){return cb112Own(e)?cb112Tick(e,dt):CB112.base.tick.apply(this,arguments);};
function cb112Flow(B,f,x,y,size,t){if(!B)return;ctx.save();ctx.globalCompositeOperation='lighter';v31Blit(B,f,Math.PI/2+Math.floor(t*36)%4*TAU/4,x,y,size,null,.48+.42*pxgStep(.5+.5*Math.sin(t*12)));ctx.restore();}
function cb112FlightWarnings(e){const q=e._cb112,north=q.phase==='flight-warn-n',M=s911M(e),k=cb112Scale(e),ports=M.flightPalms[north?4:0],origin=north?VH+160:viewTopY()-160,dy=610/60*(north?-1:1),edge=north?VH-40:PLAY.y+40,first=Math.floor((edge-origin)/dy)+1,interval=turretInterval15(.30);q.warnLanes=[];
 cb112Warn(e,q.lane,north?VH:PLAY.y,north?-Math.PI/2:Math.PI/2,q.t/.85,65);
 // Forecast the same fixed60 Hz release ticks, including the offscreen entry
 // distance. This prevents accumulated half-frame errors in the side lanes.
 for(let n=0;n<5;n++){const tick=first+Math.ceil(n*interval*60-1e-7),y=origin+dy*tick,x0=q.lane+Math.sin(tick/60*7)*4;if(y<PLAY.y+40||y>VH-40)continue;ports.forEach((p,i)=>{const x=x0+(p[0]-128)*k,yy=y+(p[1]-128)*k;if(yy<PLAY.y+15||yy>VH-15)return;const angle=i?0:Math.PI,len=i?camRightX()-x+30:x-camLeftX()+30;cb112Warn(e,x,yy,angle,q.t/.85,110,len);q.warnLanes.push({x,y:yy,angle,width:110});});}
}
s911Draw=function(e){if(!cb112Own(e))return CB112.base.draw.apply(this,arguments);const q=e._cb112;if(!q)return CB112.base.draw(e);const v=cb112Visual(e)[0],hit=e.flash>0?hitFlashColor(e):null,dying=e.dead||e._dyingT!=null;
 v31Blit(v.B,v.f,v.angle,e.x,e.y,v.B.cell*v.scale,null);if(!dying)cb112Flow(v.flow,v.f,e.x,e.y,v.B.cell*v.scale,q.age);
 if(hit){ctx.save();ctx.globalAlpha=Math.min(/ff[4-7]|red|orange/i.test(hit)?0.46:0.32,(e.flash||0)*2.8);v31Blit(v.B,v.f,v.angle,e.x,e.y,v.B.cell*v.scale,hit);ctx.restore();}
 const ports=s911Guns(e);if(!dying&&['grenade-charge','grenades','tidal-charge','tidal','mega-tidal-charge','mega-tidal','depth-charge'].includes(q.phase)){
  const both=/tidal|depth/.test(q.phase),n=Math.floor(q.t/(q.interval||.44)),chosen=n%2?0:1;
  ports.forEach((p,i)=>{if(!both&&i!==chosen)return;const cycle=q.t/.78%1,u=q.phase==='grenades'?q.t/q.interval%1:q.phase==='tidal'||q.phase==='mega-tidal'?clamp(cycle/.5,0,1):clamp(q.t/.7,0,1);if(q.phase==='grenades'&&u>.65||(q.phase==='tidal'||q.phase==='mega-tidal')&&cycle>.62)return;const size=(12+26*(q.phase==='mega-tidal-charge'?1.35:q.phase==='grenades'?Math.min(1,u/.55):u))*q.scale;v31Blit(S911_ART.banks.water_grenade,0,Math.PI/2+q.age*TAU*2.2,p.x,p.y,size);});
 }
 if(!dying){if(q.phase==='flight-warn-n'||q.phase==='flight-warn-s')cb112FlightWarnings(e);
  const waveTell=(x,prog,i=0)=>{const f=prog>.62?1:0,by=viewTopY()+96+Math.sin(q.age*5+i*.8)*7;if(typeof er28Blit==='function')er28Blit('ts58_wall_warning',f,x,by);};
  if(q.phase==='tidal-charge'){const prog=clamp(q.t/.78,0,1);ports.forEach((p,i)=>waveTell(p.x,prog,i));}
  if(q.phase==='mega-tidal-charge'){const cx=(camLeftX()+camRightX())/2,prog=clamp(q.t/1.15,0,1),off=viewW()*.20;[cx-off,cx,cx+off].forEach((x,i)=>waveTell(x,prog,i));}
  if(q.phase==='mega-tidal'&&q.megaStep===1&&q.t>=.45){const prog=clamp((q.t-.45)/.65,0,1),w=viewW();[camLeftX()+w*.14,camLeftX()+w*.28,camRightX()-w*.28,camRightX()-w*.14].forEach((x,i)=>waveTell(x,prog,i));}}
 e._s911Rendered={model:'current',phase:q.phase,pose:v.f,view:v.view,dir:v31Dir(v.angle,v.B.dirs),heading:e._s911.head,parts:1,depth:q.scale,key:v.B.key};
};
s911Projectile=function(b){if(b?._cb112Roller){const F=b._cb112Roller;v31Blit(CB112_ART.banks.roller,Math.floor(F.t*32)%16,Math.PI/2,b.x,b.y,F.size,b.flash>0?'#fff':null);cb112Flow(CB112_ART.banks.roller_flow,Math.floor(F.t*32)%16,b.x,b.y,F.size,F.t);return true;}
 if(b?._cb112HydroOrb){const t=efxClock-(b._born||0),f=Math.floor(t*28)%16;v31Blit(CB112_ART.banks.roller,f,Math.PI/2,b.x,b.y,56,b._wbFlash>0?'#fff':null);cb112Flow(CB112_ART.banks.roller_flow,f,b.x,b.y,62,t);return true;}
 if(b?._cb112Wave){const t=efxClock-b._cb112Wave.born,size=b._cb112Wave.mega?b._cb112Wave.drawW:(b._cb112Wave.side?105:180);return v31Blit(CB112_ART.banks.wave,Math.floor(t*36)%32,Math.atan2(b.vy,b.vx),b.x,b.y,size*Math.min(1,b._cb112Wave.mega?(.5+t*2.4):(.25+t*2.5)));}
 return CB112.base.shot.apply(this,arguments);};
drawNavalFlashes=(()=>{const base=drawNavalFlashes;return function(){const r=base.apply(this,arguments);for(const f of CB112.fx)v31Blit(S911_ART.banks.water_splash,Math.min(7,Math.floor(f.t/f.life*8)),Math.PI/2,f.x,f.y,f.size);
 for(const F of CB112.balls)if(F.returning&&!F.done){v31Blit(CB112_ART.banks.roller,Math.floor(F.t*32)%16,Math.PI/2,F.x,F.y,F.size);cb112Flow(CB112_ART.banks.roller_flow,Math.floor(F.t*32)%16,F.x,F.y,F.size,F.t);}return r;};})();
drawBG=function(){const r=CB112.base.bg.apply(this,arguments);const activeBoss=bossActive&&boss?._cb112Boss?boss._cb112:null;const dark=Math.max(activeBoss?.dark||0,...enemies.filter(cb112Live).map(e=>e._cb112?.dark||0));if(dark>0){ctx.save();ctx.fillStyle='rgba(0,3,13,'+dark.toFixed(3)+')';ctx.fillRect(camLeftX(),viewTopY(),viewW(),VH-viewTopY());ctx.restore();}return r;};
enemyOrdnanceCanIntercept=function(b){if(b?._cb112HydroOrb)return true;return b?._cb112Roller?false:CB112.base.intercept.apply(this,arguments);};
ordnanceBreak1002=function(b){if(b?._cb112Roller){const F=b._cb112Roller;if(!F.done&&!F.returning){F.done=true;cb112Splash(F.e,b.x,b.y,100);}return;}return CB112.base.break.apply(this,arguments);};
_lockTargets=function(){const list=CB112.base.targets.apply(this,arguments);for(const F of CB112.balls)if(!F.done&&!F.returning&&F.q&&!F.q.dead){const b=F.q;F.target=F.target||retinaDynamicPiece(b,'cb112-roller-'+F.id,'Counterable water roller',()=>({x:b.x,y:b.y,hp:1,dead:F.done||!!F.returning||b.dead}),(d,shot)=>cb112Weapon(F,shot),58,58);F.target.w=F.target.h=F.size*.8;list.push(F.target);}return list;};
s911Cancel=function(e){const r=CB112.base.cancel.apply(this,arguments);if(cb112Own(e)){for(const b of eBullets)if(b._s911Owner===e)b.dead=true;for(const F of CB112.balls)if(F.e===e){F.done=true;if(F.q)F.q.dead=true;}if(typeof groundTargetingCancel==='function')groundTargetingCancel(e);}return r;};
updatePlay=function(dt){cb112Intercept(dt);const r=CB112.base.play.apply(this,arguments);cb112Effects(dt);return r;};
stageLoadBegin=function(n,keys){return CB112.base.load.call(this,n,n===9?[...(keys||[]),...Object.values(CB112_ART.banks).map(b=>b.key)]:keys);};
beginStage=function(){CB112.balls=[];CB112.fx=[];CB112.events=[];return CB112.base.begin.apply(this,arguments);};
spawnEnemy=function(){const e=CB112.base.spawn.apply(this,arguments);if(cb112Live(e))cb112Init(e);return e;};
globalThis.BOF_CURRENT_BREAKER_1102={state:CB112,art:CB112_ART,weapon:cb112Weapon};
