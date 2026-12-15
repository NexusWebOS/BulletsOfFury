"use strict";
/* Mike's Stage1 five-enemy pass. Actual source-frame headings, physical muzzle
   sockets and finite sorties. Native HP, damage flashes, death, ground traffic,
   missile locks/interception, ground Retina and shared mixer remain owners. */
const S1A={fx:[],events:[],approaches:[],draws:{},actor:null,shotSide:0,base:{spawn:spawnEnemy,
 naval:navalTick,flash:navalFlash,boatDraw:furyBoatModuleDraw,boatTick:furyBoatModuleTick,
 jet:jetTick,exhaust:s1mExhaust,draw:drawEnemy,tank:tankTick,tankDraw:drawModularTank,
 shot:eShootT,projectile:drawCombatFinalProjectile,effects:updateEffects,
 flashes:drawNavalFlashes,bomb:fb9BomberTick,ground:groundTargetingDraw,begin:beginStage,load:stageLoadBegin,aiEnd:ai27End,route:eb11OwnsRoute}};
for(const a of Object.values(S1A_ART)){XART._src[a.key]=a.path;XART.rdy(a.key);}
function s1aLog(event,e,extra={}){S1A.events.push({event,type:e?.type,at:efxClock,x:e?.x,y:e?.y,...extra});if(S1A.events.length>400)S1A.events.shift();}
function s1aLive(e){return(run.stage===1||e?._s1bTurret)&&e&&!e.dead&&e._dyingT==null;}
function s1aHeavy(e){return s1aLive(e)&&/^s1tankheavy(?:_b)?$/.test(rosterKey(e.type));}
function s1aJet(e){return s1aLive(e)&&/^s1jetdelta(?:_b)?$/.test(rosterKey(e.type));}
function s1aAngle(a){return Math.atan2(Math.sin(a),Math.cos(a));}
function s1aDir(angle,n=32){return ((Math.round(s1aAngle(angle-Math.PI/2)/TAU*n)%n)+n)%n;}
function s1aPoseAngle(angle,n=32){return Math.PI/2+s1aDir(angle,n)*TAU/n;}
function s1aBlit(name,frame,angle,x,y,size,tint){
 const a=S1A_ART[name];if(!a||!XART.rdy(a.key))return false;
 const f=clamp(frame|0,0,a.frames-1),d=s1aDir(angle,a.dirs),im=tint?xartTint(a.key,tint,tint==='#ffffff'?1:.55):XART.get(a.key),s=size||a.cell;
 /* perf (1211): only smoothing changes here - set/reset it instead of a save/restore per blit */
 const sm=ctx.imageSmoothingEnabled;ctx.imageSmoothingEnabled=false;try{ctx.drawImage(im,d*a.cell,f*a.cell,a.cell,a.cell,x-s/2,y-s/2,s,s);}finally{ctx.imageSmoothingEnabled=sm;}S1A.draws[name]=(S1A.draws[name]||0)+1;return true;
}
function s1aPlaneHead(e){return e._s1aFlight?.head??e._fb9Swoop?.head??e._s1aNativeHead??Math.PI/2;}
function s1aPlanePoint(e,x,y){
 const sc=e._s1aFlight?.scale||1,angle=s1aPoseAngle(s1aPlaneHead(e))-Math.PI/2,c=Math.cos(angle),s=Math.sin(angle),k=Math.max(e.w,e.h)*1.10*sc/128;
 return{x:e.x+((x-64)*c-(y-64)*s)*k,y:e.y+((x-64)*s+(y-64)*c)*k,angle:angle+Math.PI/2};
}
function s1aPlaneMuzzle(e,side){
 const p=S1A_ART.black_camo_heading.gunSockets[side<0?0:1];
 return s1aPlanePoint(e,p[0],p[1]);
}
function s1aBoatMuzzle(e,m){const p=furyBoatPoint(e,m);return{x:p.x,y:p.y+(e.type==='s1boatgun'?6.6:14),angle:Math.PI/2};}
function s1aTankHead(e){return s1aPoseAngle(Number.isFinite(e._modAngle)?e._modAngle:Math.PI/2,64);}
function s1aTankMuzzle(e,side){
 const angle=s1aTankHead(e)-Math.PI/2,c=Math.cos(angle),s=Math.sin(angle),k=e.w*1.05/384;
 const x=(side<0?186:215)-192,y=365-192;
 return{x:e.x+(x*c-y*s)*k,y:e.y+(x*s+y*c)*k,angle:angle+Math.PI/2};
}
function s1aFlash(e,point,name='muzzle',size=48,follow=null){
 if(!s1aLive(e))return;S1A.fx.push({owner:e,point,follow,name,size,t:0,life:.13});if(S1A.fx.length>100)S1A.fx.shift();
}
function s1aRound(e,p,speed,kind,options={}){
 const b=S1A.base.shot(p.x,p.y,p.angle,speed,kind,{...options,noMuzzle:true,owner:e});
 if(!b||b.dead||b._ai27Held)return b;
 b._s1aOwner=e;b._s1aSlug=kind==='s1bullet';b._s1aMissile=kind==='s1jungleMissile';
 s1aLog('shot',e,{kind,x:p.x,y:p.y,angle:p.angle});return b;
}
spawnEnemy=function(){const e=S1A.base.spawn.apply(this,arguments);
 if(run.stage===1&&e&&['s1boatgun','s1corvette','s1jetdelta','s1jetbomber','s1tankheavy','s1tankheavy_b'].includes(e.type))e.t=0;
 if(run.stage===1&&e?.type==='s1boatgun'){e._naval='gun';e._atk='mg';e.fk=null;navalInit(e,'gun');}
 // Scale Stage 1 big bomber jets down by 25% visually and hitbox-wise, and keep them crisp to kill.
 if(run.stage===1&&e&&/^s1jetbomber(?:_b)?$/i.test(rosterKey(e.type))){
  e.w=Math.round((e.w||76)*0.75);e.h=Math.round((e.h||67)*0.75);
  const capHp=diffKey==='furious'?8:diffKey==='hard'?7:5;
  if(e.hp>capHp){e.hp=e.maxhp=capHp;}
 }
 // Stage 1 jungle tanks are missile-only (no machine guns).
 if(run.stage===1&&e&&/^s1tank(?:heavy|light|apc)(?:_b)?$/.test(rosterKey(e.type))){e.shoots=false;e.fk=null;}
 return e;
};
// Preserve each boat's existing two destructible module pools; the Gunboat now
// carries the authored small machine-gun turrets instead of rocket-rack poses.
furyBoatModuleTick=function(e,dt){const r=S1A.base.boatTick.apply(this,arguments);if(s1aLive(e)&&e.type==='s1boatgun')for(const m of furyBoatModules(e))m.aim=2;return r;};
furyBoatModuleDraw=function(e){
 if(!s1aLive(e)||e.type!=='s1boatgun')return S1A.base.boatDraw.apply(this,arguments);
 for(const m of furyBoatModules(e)){const p=furyBoatPoint(e,m),key='furyboat_turret_'+(m.hp>0?0:1)+'_2';if(!XART.rdy(key))continue;
  const tint=tintColor(e),im=tint?xartTint(key,tint,tint==='#ffffff'?1:.55):XART.get(key);ctx.drawImage(im,p.x-9,p.y-9,18,18);}
};
navalTick=function(e,dt){const old=S1A.actor;if(s1aLive(e)&&['s1boatgun','s1boatpatrol','s1corvette'].includes(e.type))S1A.actor=e;
 try{const r=S1A.base.naval.apply(this,arguments);if(e.type==='s1boatgun'&&e._s1rTell){e._s1rTell.x=e.x;e._s1rTell.y=targetShip(e.x,e.y).y;}return r;}finally{S1A.actor=old;}
};
eShootT=function(x,y,angle,speed,kind,opts){
 const own=opts?.owner||S1A.actor;
 if(run.stage===1&&kind==='s1bullet'&&own&&/^s1tank(?:heavy|light|apc)(?:_b)?$/.test(rosterKey(own.type)))return null;
 const e=S1A.actor;if(!s1aLive(e))return S1A.base.shot.apply(this,arguments);
 if(kind!=='s1bullet')return S1A.base.shot.apply(this,arguments);
 let p={x,y,angle};
 if(s1aJet(e)){const side=S1A.shotSide++%2?-1:1;p=s1aPlaneMuzzle(e,side);const b=s1aRound(e,p,speed,kind,opts);if(b&&!b.dead)s1aFlash(e,p,'muzzle',40,()=>s1aLive(e)?s1aPlaneMuzzle(e,side):null);return b;}
 if(e.type==='s1boatgun'){
  const m=furyBoatModules(e).filter(m=>m.hp>0).sort((a,b)=>Math.hypot(furyBoatPoint(e,a).x-x,furyBoatPoint(e,a).y-y)-Math.hypot(furyBoatPoint(e,b).x-x,furyBoatPoint(e,b).y-y))[0];
  if(m)p=s1aBoatMuzzle(e,m);
 }
 return s1aRound(e,p,speed,kind,opts);
};
navalFlash=function(e,mz,scale,fam,opts={}){
 if(!e&&s1aJet(S1A.actor))return; // eShootT already emitted this barrel's attached frame reel.
 if(!s1aLive(e)||!['s1boatgun','s1boatpatrol','s1corvette'].includes(e.type))return S1A.base.flash.apply(this,arguments);
 if(e.type==='s1corvette'){
  const point=()=>s1aLive(e)?{...navalHardpoint(e,opts.ox,opts.oy),angle:Math.PI/2}:null;
  return s1aFlash(e,point(),'muzzle',48,point);
 }
 const m=furyBoatModules(e).filter(m=>m.hp>0).sort((a,b)=>Math.hypot(furyBoatPoint(e,a).x-mz.x,furyBoatPoint(e,a).y-mz.y)-Math.hypot(furyBoatPoint(e,b).x-mz.x,furyBoatPoint(e,b).y-mz.y))[0];
 if(!m)return;const point=()=>s1aLive(e)&&m.hp>0?s1aBoatMuzzle(e,m):null;return s1aFlash(e,point(),'muzzle',e.type==='s1boatgun'?42:48,point);
};
const S1A_PASS_PACE={
 easy:{speed:230,delay:10,arm:.28,interval:.28,volleys:1},
 normal:{speed:260,delay:8,arm:.24,interval:.24,volleys:2},
 hard:{speed:295,delay:6,arm:.20,interval:.21,volleys:2},
 furious:{speed:330,delay:5,arm:.18,interval:.16,volleys:3},
 insanity:{speed:350,delay:4,arm:.16,interval:.15,volleys:4}
};
function s1aPassStart(e){
 const L=camLeftX(),R=camRightX(),top=viewTopY(),width=R-L;
 const isMgVariant=rosterKey(e.type)==='s1jetdelta_b';
 const side=e._fb9Swoop?.side??(e.x<(L+R)/2?-1:1);
 const laneX=clamp(e.x,L+68,R-68);
 // Fly in from below facing NORTH (high overhead scale 1.48x), curve 180 deg with 32-dir frames
 // while scaling down to 1.0x, then dive south firing missiles (or twin MG on palette variant) and peel off!
 const startX=clamp(laneX-side*32,L+56,R-56);
 const apexY=top+72;
 const curveX=clamp(laneX+side*76,L+64,R-64);
 const fireY=top+158;
 const peelY=top+296;
 const track=gf113Track([
  {x:startX, y:VH+72},
  {x:startX, y:VH*0.58},
  {x:startX+side*18, y:apexY+36},
  {x:(startX+curveX)*0.5, y:apexY},
  {x:curveX, y:apexY+44},
  {x:curveX, y:fireY},
  {x:curveX-side*14, y:peelY},
  {x:curveX+side*125, y:VH+95}
 ]);
 const pace=S1A_PASS_PACE[diffKey]||S1A_PASS_PACE.normal;
 if(e._jet==null&&!e._s1Rush){
  const elite=S1_JET_ELITE[diffKey];
  if(elite){e.hp=Math.ceil(e.hp*elite.hp);e.maxhp=e.hp;}
  e._s1aEliteApplied=true;
 }
 const delay=e._s1Rush?Math.max(e._s1DelayFrames||0,(e._s1LeadRank||0)*pace.delay):e._s1DelayFrames||0;
 const speed=(pace.speed+(isMgVariant?16:0))*1.08;
 const arrival=efxClock+delay/60;
 let clearedAt=arrival;
 S1A.approaches=S1A.approaches.filter(pass=>pass.at>efxClock-.6);
 for(const pass of S1A.approaches){
  if(Math.abs(curveX-pass.x)<68&&Math.abs(clearedAt-pass.at)<.45)clearedAt=pass.at+.45;
 }
 S1A.approaches.push({x:curveX,at:clearedAt});
 S1A.approaches.sort((a,b)=>a.at-b.at);
 e._s1DelayFrames=0;e._jet=1;e._s1Elite=null;e._noSep=true;e.fk=null;e.shoots=false;e._atk=isMgVariant?'mg':'missile';
 e.x=startX;e.y=VH+72;
 const head=-Math.PI/2;
 return e._s1aFlight={head,track,pace,delay:delay/60+clearedAt-arrival,distance:0,visible:0,
  cd:0,volleys:0,peelY,phase:'north_in',speed,scale:1.48,isMgVariant,
  curveDist:track.length*0.46,mgBurstLeft:0,mgBeat:0};
}
function s1aFlight(e,dt){
 const A=e._s1aFlight??s1aPassStart(e);
 if(dt<=0||e._frozen||e._mercuryLock>0)return;
 if(A.delay>0){A.delay=Math.max(0,A.delay-dt);e._noHit=true;return;}
 if(e._stagger>0){e._stagger=Math.max(0,e._stagger-dt);return;}
 const spdMul=A.phase==='peel'?1.42:(A.phase==='north_in'?1.24:1.0);
 A.distance=Math.min(A.track.length,A.distance+A.speed*spdMul*dt);
 const p=gf113Sample(A.track,A.distance);
 e.vx=(p.x-e.x)/dt/60;e.vy=(p.y-e.y)/dt/60;
 e.x=p.x;e.y=p.y;e.spin=0;A.head=p.head;

 // Scale smoothly from 1.48x (overhead north fly-in) -> 1.0x as it finishes curving south into combat!
 const uCurve=clamp((A.distance-A.curveDist*0.35)/Math.max(1,A.curveDist*0.65),0,1);
 A.scale=lerp(1.48,1.0,uCurve*uCurve*(3-2*uCurve));
 const overhead=uCurve<0.85;
 e._noHit=overhead;

 if(overhead){
  A.phase='north_in';
 }else if(e.y>=A.peelY||(A.volleys>=A.pace.volleys&&A.mgBurstLeft<=0)){
  A.phase='peel';
 }else{
  A.phase='attack';
 }

 A.cd-=dt;A.mgBeat-=dt;
 if(A.phase==='attack'&&!overhead&&eb11Ready(e)){
  const target=targetShip(e.x,e.y);
  const facingSouth=Math.abs(s1aAngle(A.head-Math.PI/2))<.78;
  if(A.isMgVariant){
   // Palette-swapped variant: rapid twin machine gun bursts along exact facing heading!
   if(A.mgBurstLeft>0&&A.mgBeat<=0){
    const ports=[-1,1].map(side=>[side,s1aPlaneMuzzle(e,side)]);
    for(const [side,q] of ports){
     const b=s1aRound(e,q,5.1,'s1bullet',{silent:true});
     if(b&&!b.dead){b._shootable=false;b._weaponProof=true;s1aFlash(e,q,'muzzle',34,()=>s1aLive(e)?s1aPlaneMuzzle(e,side):null);}
    }
    if(A.mgBurstLeft%2===0)Audio.SFX.enemyMachineGunHeavy?.();
    A.mgBurstLeft--;A.mgBeat=0.095;
    if(A.mgBurstLeft<=0){A.volleys++;A.cd=A.pace.interval+0.12;if(A.volleys>=A.pace.volleys)A.phase='peel';}
   }else if(A.mgBurstLeft<=0&&A.cd<=0&&A.volleys<A.pace.volleys&&e.y<target.y-74&&facingSouth){
    A.mgBurstLeft=diffKey==='furious'?6:diffKey==='hard'?5:4;A.mgBeat=0;
   }
  }else if(A.cd<=0&&A.volleys<A.pace.volleys&&e.y<target.y-80&&facingSouth){
   // Standard camo jet: twin shootable missiles then boost to peel off-screen!
   const ports=[-1,1].map(side=>[side,s1aPlaneMuzzle(e,side)]);
   if(ports.every(([,q])=>q.x>=camLeftX()+4&&q.x<=camRightX()-4&&q.y>=viewTopY()+4&&q.y<=VH-55)){
    let fired=false;
    for(const [side,q] of ports){
     const b=s1aRound(e,q,3.45,'s1jungleMissile',{silent:true,szMul:1.0,w:8,h:22});
     if(b&&!b.dead){
      b.homing=true;b.turn=0.018;b._shootable=true;b._weaponProof=false;
      fired=true;
      s1aFlash(e,q,'rocket_muzzle',42,()=>s1aLive(e)?s1aPlaneMuzzle(e,side):null);
     }
    }
    if(fired){
     A.volleys++;A.cd=A.pace.interval+0.14;
     (Audio.SFX.enemyMissile||Audio.SFX.missile)?.();
     if(A.volleys>=A.pace.volleys)A.phase='peel';
    }
   }
  }
 }
 if(A.distance>=A.track.length)e.dead=true;
}

jetTick=function(e,dt){
 const old=S1A.actor,x=e?.x,y=e?.y,wasLocked=e?._kmLocked;if(s1aJet(e)){S1A.actor=e;S1A.shotSide=0;}
 try{if(s1aJet(e)&&!e._s1Kamikaze)return s1aFlight(e,dt);const r=S1A.base.jet.apply(this,arguments);if(s1aJet(e)&&Math.hypot(e.x-x,e.y-y)>.01)e._s1aNativeHead=Math.atan2(e.y-y,e.x-x);if(s1aJet(e)&&e._s1Kamikaze&&!wasLocked&&e._kmLocked)Audio.SFX.jetDash?.();return r;}finally{S1A.actor=old;}
};
// The sortie's registered flight path owns movement from entry through its exit.
ai27End=function(e,previous){if(s1aJet(e)&&e._s1aFlight&&e._ai27)e._ai27.dx=0;return S1A.base.aiEnd.apply(this,arguments);};
s1mExhaust=function(e){if(s1aJet(e))return;return S1A.base.exhaust.apply(this,arguments);};
const S1A_JET_PAL_CACHE=new Map();
function s1aJetVariantSheet(key){
 if(S1A_JET_PAL_CACHE.has(key))return S1A_JET_PAL_CACHE.get(key);
 if(!XART.rdy(key))return null;
 const im=XART.get(key),c=document.createElement('canvas');c.width=im.naturalWidth||im.width;c.height=im.naturalHeight||im.height;
 const g=c.getContext('2d');g.drawImage(im,0,0);
 try{
  const px=g.getImageData(0,0,c.width,c.height),d=px.data;
  for(let i=0;i<d.length;i+=4){
   if(d[i+3]<12)continue;
   const r=d[i],v=d[i+1],b=d[i+2];
   // Bold Crimson-Red / Gunmetal Ace palette swap so the Twin-MG gunship stands out clearly from the green camo missile jet!
   const lum=0.299*r+0.587*v+0.114*b;
   if(lum<28)continue; // preserve crisp black pixel outlines
   if(v>=r-6 && v>=b-6){
    d[i]=Math.min(255,Math.round(lum*1.65+26));
    d[i+1]=Math.min(255,Math.round(lum*0.42+6));
    d[i+2]=Math.min(255,Math.round(lum*0.42+10));
   }else{
    d[i]=Math.min(255,Math.round(lum*1.12+12));
    d[i+1]=Math.min(255,Math.round(lum*0.86+6));
    d[i+2]=Math.min(255,Math.round(lum*0.88+8));
   }
  }
  g.putImageData(px,0,0);
 }catch(_e){}
 S1A_JET_PAL_CACHE.set(key,c);return c;
}
function s1aJetDraw(e){
 const sc=e._s1aFlight?.scale||1;
 const head=s1aPlaneHead(e),size=Math.max(e.w,e.h)*1.10*sc,pose=0,bank='black_camo_heading';
 const isMgVar=rosterKey(e.type)==='s1jetdelta_b';
 const shOff=sc>1.05?Math.round(10+26*(sc-1)):10;
 const shOffY=sc>1.05?Math.round(18+40*(sc-1)):18;
 ctx.save();ctx.globalAlpha=sc>1.05?.18:.24;s1aBlit(bank,pose,head,e.x+shOff,e.y+shOffY,size,'#000000');ctx.restore();
 for(const [x,y]of S1A_ART[bank].tailSockets[pose]){const m=s1aPlanePoint(e,x,y);s1aBlit('thruster',Math.floor((e.t||0)*22)%8,m.angle,m.x,m.y,Math.round(42*sc));}
 const tint=tintColor(e);
 if(isMgVar&&!tint){
  const a=S1A_ART[bank],im=s1aJetVariantSheet(a.key);
  if(im){
   const d=s1aDir(head,a.dirs),sm=ctx.imageSmoothingEnabled;ctx.imageSmoothingEnabled=false;
   try{ctx.drawImage(im,d*a.cell,pose*a.cell,a.cell,a.cell,e.x-size/2,e.y-size/2,size,size);}finally{ctx.imageSmoothingEnabled=sm;}
  }else s1aBlit(bank,pose,head,e.x,e.y,size,tint);
 }else{
  s1aBlit(bank,pose,head,e.x,e.y,size,tint);
 }
 e._air13RenderedKey=S1A_ART[bank].key;e._air13Frame=s1aDir(head);e._s1aPose=pose;e._drawW=e._drawH=size;
}
drawEnemy=function(e){if(s1aJet(e))return s1aJetDraw(e);return S1A.base.draw.apply(this,arguments);};
eb11OwnsRoute=function(e){return s1aHeavy(e)||s1aJet(e)||s1aLive(e)&&e.type==='s1jetbomber'||S1A.base.route.apply(this,arguments);};
fb9BomberTick=function(e,dt){
 if(!s1aLive(e)||e.type!=='s1jetbomber')return S1A.base.bomb.apply(this,arguments);
 const B=e._fb9Bomber;if(!B)return;B.cd-=dt;
 if(e.y>viewTopY()+12&&e.y<VH+e.h*.2&&e.x>camLeftX()+18&&e.x<camRightX()-18&&B.cd<=0){
  B.cd=diffKey==='easy'?.56:diffKey==='normal'?.48:diffKey==='hard'?.40:.34;B.n++;
  const side=B.n%2?1:-1,x=e.x+side*e.w*.18,y=e.y+e.h*.14;
  const warn=diffKey==='easy'?.72:diffKey==='normal'?.62:diffKey==='hard'?.54:.48;
  const q=groundTargetingSpawn({kind:'missile',x,y:Math.min(VH-24,y+112),owner:e,track:false,lane:false,warn,active:.36,radius:22,size:38,sound:'expBig',shake:3,onImpact:g=>{explode(g.x,g.y,42,'red');}});
  q._s1aBomb={x,y};q._fb9Bomb=true;s1aLog('bomb-drop',e,{x,y,landX:q.x,landY:q.y,index:B.n});Audio.SFX.bombDrop?.();
 }
};
groundTargetingDraw=function(){const r=S1A.base.ground.apply(this,arguments);for(const q of groundTargetingFx)if(q._s1aBomb&&!q.dead&&!q.impact&&q.delay<=0){const u=clamp(q.t/q.warn,0,1),p=q._s1aBomb,x=lerp(p.x,q.x,u),y=lerp(p.y,q.y,u*u);s1aBlit('bomb',0,Math.PI/2,x,y,36);}return r;};
const S1A_BG_CACHE=new Map();
function s1aBlackGray(key){
 if(S1A_BG_CACHE.has(key))return S1A_BG_CACHE.get(key);
 if(!XART.rdy(key))return null;
 const im=XART.get(key),c=document.createElement('canvas');c.width=im.naturalWidth||im.width;c.height=im.naturalHeight||im.height;
 const g=c.getContext('2d');g.drawImage(im,0,0);
 try{
  const px=g.getImageData(0,0,c.width,c.height),d=px.data;
  for(let i=0;i<d.length;i+=4){
   if(d[i+3]<12)continue;
   const r=d[i],v=d[i+1],b=d[i+2];
   // Keep hot amber/red lamps glowing; remap green/olive hull armor to crisp black/gunmetal gray.
   if(r>155&&v<140&&b<95)continue;
   const lum=0.299*r+0.587*v+0.114*b;
   const shade=Math.round(lum*0.62);
   d[i]=Math.min(255,shade+4);d[i+1]=Math.min(255,shade+6);d[i+2]=Math.min(255,shade+11);
  }
  g.putImageData(px,0,0);
 }catch(_e){}
 S1A_BG_CACHE.set(key,c);return c;
}
function s1aStage1Tank(e){return s1aLive(e)&&/^s1tank(?:heavy|light|apc)(?:_b)?$/.test(rosterKey(e.type));}
function s1aRapidTank(e){return s1aLive(e)&&rosterKey(e.type)==='s1tankheavy_b';}
if(typeof modularTankTick==='function'){
 const _s1aBaseModTick=modularTankTick;
 modularTankTick=function(e,dt){
  // Stage 1 jungle tanks are missile-only (dual missile / rapid missile) — no machine guns!
  if(s1aStage1Tank(e)){
   if(e._modAngle==null)e._modAngle=Math.PI/2;
   const T=typeof targetShip==='function'?targetShip(e.x,e.y):null;
   if(T){const want=Math.atan2(T.y-e.y,T.x-e.x);e._modAngle+=clamp(s1aAngle(want-e._modAngle),-dt*3.2,dt*3.2);}
   e._recoil=Math.max(0,(e._recoil||0)-dt);
   return;
  }
  return _s1aBaseModTick.apply(this,arguments);
 };
}
tankTick=function(e,dt){
 if(!s1aStage1Tank(e))return S1A.base.tank.apply(this,arguments);
 const isRapid=s1aRapidTank(e);
 const A=e._s1aTank||(e._s1aTank={cd:.8,pending:false,burstLeft:0,burstCd:0,side:1});
 e._atk=isRapid?'rapidMissile':'dualMissile';e.fk=null;e.shoots=false;
 if(A.pending||A.burstLeft>0)e._phase='brake';
 tankMotionTick(e,dt,TANK_SPD);A.cd-=dt;A.burstCd-=dt;
 if(A.burstLeft>0){
  if(A.burstCd<=0){
   const side=A.side;A.side*=-1;
   const p=s1aTankMuzzle(e,side),b=s1aRound(e,p,3.25,'s1jungleMissile',{szMul:1.12,silent:true,w:8,h:24});
   if(b&&!b.dead){b.homing=true;b.turn=.024;b._shootable=true;b._weaponProof=false;s1aFlash(e,p,'rocket_muzzle',52,()=>s1aStage1Tank(e)?s1aTankMuzzle(e,side):null);}
   enemyShotSfx('s1jungleMissile');e._recoil=.15;
   A.burstLeft--;A.burstCd=diffKey==='furious'?.12:diffKey==='hard'?.14:.17;
  }
  return;
 }
 if(A.pending)return;
 const T=targetShip(e.x,e.y),ready=e.y>viewTopY()+e.h*.45&&e.y<VH-110&&T.y>e.y+70&&e.x>camLeftX()+12&&e.x<camRightX()-12&&(typeof eb11Ready!=='function'||eb11Ready(e));
 if(A.cd>0||!ready)return;
 if(e._spd>1.8){e._phase='brake';e._phT=.7;return;}
 A.pending=true;
 A.cd=isRapid?(diffKey==='furious'?1.4:diffKey==='hard'?1.9:2.6):(diffKey==='furious'?1.2:diffKey==='hard'?1.9:3.1);
 const L=enemyLockOn(e,diffKey==='easy'?.85:.65,{fire:()=>{
  A.pending=false;if(!s1aStage1Tank(e))return;
  if(isRapid){
   // Black/Gray rapid missile launcher jungle tank!
   A.burstLeft=diffKey==='furious'?6:diffKey==='hard'?5:4;
   A.burstCd=0;A.side=-1;
   s1aLog('tank-rapid-missile',e);
  }else{
   // Regular green jungle tanks: dual missile launchers, zero machine guns!
   let fired=false;
   for(const side of [-1,1]){const p=s1aTankMuzzle(e,side),b=s1aRound(e,p,3.05,'s1jungleMissile',{szMul:1.15,silent:true,w:8,h:24});
    if(b&&!b.dead){b.homing=true;b.turn=.025;b._shootable=true;b._weaponProof=false;fired=true;s1aFlash(e,p,'rocket_muzzle',55,()=>s1aStage1Tank(e)?s1aTankMuzzle(e,side):null);}}
   if(fired){enemyShotSfx('s1jungleMissile');e._recoil=.18;s1aLog('tank-dual',e);}
  }
 }});
 if(!L)A.pending=false;
};
drawModularTank=function(e){
 if(!s1aHeavy(e))return S1A.base.tankDraw.apply(this,arguments);
 const tint=tintColor(e),a=S1M_ART.hull[Math.floor((e._wheelT||0)*2)%8],size=e.w*1.05;
 if(!XART.rdy(a.key)||!XART.rdy(S1A_ART.tank_turret.key))return false;
 const isBG=s1aRapidTank(e);
 const hullIm=tint?xartTint(a.key,tint,tint==='#ffffff'?1:.55):(isBG?s1aBlackGray(a.key):XART.get(a.key));
 if(hullIm)ctx.drawImage(hullIm,e.x-size/2,e.y-size/2,size,size);
 if(isBG&&!tint){
  const ta=S1A_ART.tank_turret,bgT=s1aBlackGray(ta.key);
  if(bgT){
   const d=s1aDir(s1aTankHead(e),ta.dirs);
   const sm=ctx.imageSmoothingEnabled;ctx.imageSmoothingEnabled=false;
   try{ctx.drawImage(bgT,d*ta.cell,0,ta.cell,ta.cell,e.x-size/2,e.y-size/2,size,size);}finally{ctx.imageSmoothingEnabled=sm;}
  }
 }else{
  s1aBlit('tank_turret',0,s1aTankHead(e),e.x,e.y,size,tint);
 }
 e._drawW=e.w;e._drawH=e.h;return true;
};
drawCombatFinalProjectile=function(b){
 if(b?._s1aSlug)return s1aBlit('slug',Math.floor((b.t||0)*24)%4,Math.atan2(b.vy,b.vx),b.x,b.y,64);
 if(b?._s1aMissile)return s1aBlit('missile',Math.min(5,Math.floor((b.t||0)*13)),Math.atan2(b.vy,b.vx),b.x,b.y,54);
 return S1A.base.projectile.apply(this,arguments);
};
updateEffects=function(dt){const r=S1A.base.effects.apply(this,arguments);for(const f of S1A.fx)f.t+=dt;S1A.fx=S1A.fx.filter(f=>s1aLive(f.owner)&&f.t<f.life);return r;};
drawNavalFlashes=function(){const r=S1A.base.flashes.apply(this,arguments);for(const f of S1A.fx){const p=f.follow?f.follow():f.point;if(p)s1aBlit(f.name,Math.min(3,Math.floor(f.t/f.life*4)),p.angle,p.x,p.y,f.size);}return r;};
stageLoadBegin=function(n,keys){return S1A.base.load.call(this,n,n===1?[...(keys||[]),...Object.values(S1A_ART).map(a=>a.key),'furyboat_turret_1_2',...Array.from({length:5},(_,i)=>'furyboat_turret_0_'+i)]:keys);};
beginStage=function(){S1A.fx=[];S1A.events=[];S1A.approaches=[];S1A.draws={};S1A.actor=null;return S1A.base.begin.apply(this,arguments);};
