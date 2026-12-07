'use strict';
/* PS1206 - Stage 6 pacing/holds (P1) and Stages 6 & 8 stalling enemies (Contra rule),
   December 6, 2026. Audit: docs/STAGES_6_9_AUDIT_1206.md.
   Late-loaded layer; game.js is untouched. window.PS1206_OFF=1 disables everything cleanly.

   What it fixes:
   1. Stage 6 opening hold (s6OpeningActive, ~45 s at clock 0):
      - Keeps every radio line, decloak, missile intercept, carrier flyover and assault wave,
        but speeds flyover (1.45x), depart (1.5x), caps post-launch intercept wait (4.2 s),
        and tightens dead gaps in missionAssaultStart while keeping every lane warning intact.
   2. Stage 6 Cloud Carrier holds (pair-top, pair-bottom) & silent cloudcarrierbay modules:
      - Caps CC111.nextFire queue slack and closed bay rest so visible bays fire briskly instead
        of sitting closed for 30+ s.
      - Caps Cloud Carrier station time at 20 s (28 s if exposed hull is actively being burned
        down), then withdraws cleanly via CC111's native exit path so CA111 releases stageTimer.
      - BC1206 strategic carriers (nuclear / laser) are real fights and are NEVER cut short.
   3. Stage 6 dead air & Normal/Hard wave fire:
      - Feeds light fighter escorts during overflight/pair-top/pair-bottom holds and fills >2.2 s
        empty-sky gaps during regular waves.
      - Raises Normal (1.45x) and Hard (1.30x) storm-fighter fire cadence (still below Furious).
      - Caps hovering Stage 6 storm units (s6lancer/s6mine/s6buoy/s6thunder/s6turbine) at 16 s.
   4. Stalling enemies (Stages 6 & 8):
      - xelite_* aces (excl. Warhive hivewing): stay in camera view and exit smoothly after 14 s
        on screen (fixes xelite_glacierlance lingering 50-251 s).
      - Stage 8 S811 units (s8interceptor, s8voidjet, s8scout, s8gunship, etc.): keep A.home
        inside the live viewport, unblock waiting heavies when S811.heavy is idle/recovering,
        nudge stalled entry/recover units into attack room, and enforce a finite fire-or-exit cap
        via S811's own native cancel + withdrawal (14 s light / 20 s heavy; 7.5-8.5 s if silent).
      - Stage 8 transferred Sentinels (_ts58Sentinel, typed s8gunship): withdraw cleanly after
        20 s or on miniboss/boss arrival (fixes 106 s linger). */

const PS1206={
 base:{
  opening:s6OpeningTick,
  assaultStart:missionAssaultStart,
  storm:s6StormTick,
  elitex:elitexTick,
  s8mega:s8MegaTick,
  play:updatePlay,
  begin:beginStage
 },
 escortT:0,quietT:0,seq:0,events:[]
};

function ps1206On(){return !window.PS1206_OFF&&!run?._gp4StageX;}
function ps1206Log(event,data={}){
 PS1206.events.push({event,stage:run?.stage|0,t:+(typeof stageTimer==='number'?stageTimer:0).toFixed(1),...data});
 if(PS1206.events.length>400)PS1206.events.shift();
}
function ps1206Live(e){return !!e&&!e.dead&&e._dyingT==null&&!e.prop&&!e._prop;}
function ps1206OnScreen(e,pad=0){return e.x>=camLeftX()-pad&&e.x<=camRightX()+pad&&e.y>=viewTopY()-pad&&e.y<=VH+pad;}

/* ---- 1. STAGE 6 OPENING TIGHTENING ---- */
s6OpeningTick=function(dt){
 if(!ps1206On()||run.stage!==6||!s6Opening)return PS1206.base.opening.apply(this,arguments);
 const O=s6Opening,ph=O.phase;
 let mul=1;
 if(ph==='flyover')mul=1.45;
 else if(ph==='depart')mul=1.5;
 const out=PS1206.base.opening.call(this,dt*mul);
 if(s6Opening&&s6Opening.phase==='intercept'&&s6Opening.launched>=2&&s6Opening.t>4.2){
  ps1206Log('opening-intercept-trim',{t:+s6Opening.t.toFixed(1)});
  s6OpeningEnd(false);
 }
 return out;
};

missionAssaultStart=function(){
 const O=PS1206.base.assaultStart.apply(this,arguments);
 if(!ps1206On()||run.stage!==6||!O?.events?.length)return O;
 let prev=O.events[0].at,at=Math.min(prev,.45);
 for(const ev of O.events){
  const gap=ev.at-prev;prev=ev.at;
  at+=gap>1.05?Math.max(.85,gap*.55):gap;
  ev.at=at;
 }
 O.finish=at+1.8;
 ps1206Log('opening-assault-trimmed',{events:O.events.length,finish:+O.finish.toFixed(1)});
 return O;
};

/* ---- 2. STAGE 6 CLOUD CARRIERS, ESCORTS & DEAD-AIR FILL ---- */
function ps1206CloudCarriers(dt){
 if(typeof CC111==='undefined'||!CC111.carriers.length||sc12DialogueHold())return;
 const rank=typeof v31Rank==='function'?v31Rank():0;
 // Keep global fire serialization tight so visible bays don't queue 5-6 s behind each other.
 if(CC111.nextFire>CC111.clock+.45)CC111.nextFire=CC111.clock+.45;
 const restCap=[.70,.58,.48][rank];
 for(const C of CC111.carriers){
  if(C.done||C.phase==='dying')continue;
  if(C.phase==='exit'){C.y-=95*dt;continue;}
  if(C.phase!=='battery')continue;
  C._ps1206Hold=(C._ps1206Hold||0)+dt;
  let activeBay=false,firstVisClosed=null;
  for(const e of C.parts){
   if(!sc12Alive(e))continue;
   if(e._sc12Phase==='opening'||e._sc12Phase==='warning'||e._sc12Phase==='fire'||e._sc12Phase==='venting')activeBay=true;
   else if(e._sc12Phase==='closed'){
    if(e._sc12Ready>CC111.clock+restCap)e._sc12Ready=CC111.clock+restCap;
    if(!firstVisClosed&&typeof sc12BayInView==='function'&&sc12BayInView(e))firstVisClosed=e;
   }
  }
  if(!activeBay&&firstVisClosed&&C._ps1206Hold>.8){firstVisClosed._sc12Ready=CC111.clock;}
  const burningCore=C.hullOpen&&C.core&&C.core.hp<C.core.maxhp*.6;
  const maxHold=burningCore?28:20;
  if(C._ps1206Hold>=maxHold){
   C.phase='exit';sc12Cancel(C);
   ps1206Log('cloud-carrier-exit',{id:C.id,hold:+C._ps1206Hold.toFixed(1),hullOpen:!!C.hullOpen});
  }
 }
}

function ps1206SpawnS6Pair(reason){
 const L=camLeftX(),R=camRightX(),W=R-L;
 const pick=(PS1206.seq++)%2;
 if(pick===0){
  const e1=spawnEnemy('s6dart',L+W*.24,-70,{_side:1});
  const e2=spawnEnemy('s6dart',L+W*.76,-96,{_side:-1,_stagger:.24});
  for(const e of [e1,e2])if(e)e._ps1206Extra=1;
 }else{
  const e1=spawnEnemy('s6skimmer',L-55,VH*.20,{_side:1});
  const e2=spawnEnemy('s6skimmer',R+55,VH*.30,{_side:-1,_stagger:.26});
  for(const e of [e1,e2])if(e)e._ps1206Extra=1;
 }
 ps1206Log('s6-reinforce',{reason,kind:pick?'s6skimmer':'s6dart'});
}

function ps1206Stage6Pacing(dt){
 if(s6OpeningActive()||bossActive||subBossActive||bossWarned||bossDefeated)return;
 if(typeof sc12Blocked==='function'&&sc12Blocked())return;
 if(typeof warnT==='number'&&warnT>0)return;
 if(typeof s6q13Scene==='function'&&s6q13Scene())return;
 if(typeof radio17Live==='function'&&radio17Live())return;
 const ca=typeof CA111!=='undefined'?CA111.active:null;
 const setPiece=ca&&(ca.kind==='overflight'||ca.kind==='pair-top'||ca.kind==='pair-bottom');
 const carrierFight=ca&&(ca.kind==='nuclear'||ca.kind==='laser');
 if(carrierFight){PS1206.escortT=0;PS1206.quietT=0;return;}

 // 2a. Feed light fighter escorts during overflight / cloud-carrier holds so sky stays active.
 if(setPiece){
  PS1206.quietT=0;
  const fighters=enemies.filter(e=>ps1206Live(e)&&!e._sc12&&!e._ca111&&!e._bc).length;
  if(fighters<3){
   PS1206.escortT+=dt;
   if(PS1206.escortT>=4.8){PS1206.escortT=0;ps1206SpawnS6Pair('setpiece-'+ca.kind);}
  }else PS1206.escortT=Math.max(0,PS1206.escortT-dt*.5);
  return;
 }
 PS1206.escortT=0;

 // 2b. Tighten CP22 flyby cadence slightly on Normal/Hard when the screen is light.
 if(typeof CP22!=='undefined'&&CP22.nextFlyby>CP22.age+6.2&&enemies.filter(ps1206Live).length<3){
  CP22.nextFlyby=CP22.age+6.2;
 }

 // 2c. Eliminate >2.2 s empty-sky dead air during regular Stage 6 waves.
 if(stageTimer>2&&stageTimer<curStage.length-3){
  const visE=enemies.some(e=>ps1206Live(e)&&ps1206OnScreen(e,20));
  const visB=eBullets.some(b=>b&&!b.dead&&!b._friendly&&b.y>viewTopY()-10&&b.y<VH+10);
  if(!visE&&!visB){
   PS1206.quietT+=dt;
   const extras=enemies.filter(e=>ps1206Live(e)&&e._ps1206Extra).length;
   if(PS1206.quietT>=2.2&&extras<2){PS1206.quietT=0;ps1206SpawnS6Pair('dead-air');}
  }else PS1206.quietT=0;
 }
}

/* ---- 3. STAGE 6 STORM FIRE CADENCE (NORMAL/HARD) & HOVER EXIT ---- */
const PS1206_S6_HOVER=new Set(['s6lancer','s6mine','s6buoy','s6thunder','s6turbine']);
s6StormTick=function(e,dt){
 if(!ps1206On()||!e||e.dead||e._dyingT!=null||e._sc12||e._ca111||e._cp22Dash||e._bc)
  return PS1206.base.storm.apply(this,arguments);
 if(run.stage===6&&PS1206_S6_HOVER.has(e._s6storm)){
  if(e._ps1206Exit){
   e.y+=210*dt;e.x+=(e.x<(camLeftX()+camRightX())/2?-55:55)*dt;
   if(e.y>VH+90||e.x<camLeftX()-90||e.x>camRightX()+90)e.dead=true;
   return;
  }
  if(ps1206OnScreen(e,0)){
   e._ps1206On=(e._ps1206On||0)+dt;
   if(e._ps1206On>16||bossActive||subBossActive){
    e._ps1206Exit=true;e._s6Act=null;ps1206Log('s6-hover-exit',{type:e._s6storm,on:+e._ps1206On.toFixed(1)});
    return;
   }
  }
 }
 // Boost Normal/Hard Stage 6 wave fire cadence while keeping N < H < F.
 if(run.stage===6&&!bossActive&&!subBossActive&&e._fcd>0&&ps1206OnScreen(e,0)){
  const boost=diffKey==='normal'?.45:diffKey==='hard'?.30:0;
  if(boost>0)e._fcd=Math.max(0,e._fcd-dt*boost);
 }
 return PS1206.base.storm.apply(this,arguments);
};

/* ---- 4. ELITEX STALL FIX (xelite_glacierlance, etc.) ---- */
elitexTick=function(e,dt){
 if(!ps1206On()||!e||e.dead||e._dyingT!=null||e._elx==='hivewing')
  return PS1206.base.elitex.apply(this,arguments);
 if(e._ps1206Exit){
  e._rollT=null;
  e.y+=230*dt;
  e.x+=(e._ps1206Side||1)*85*dt;
  if(e.y>VH+70||e.x<camLeftX()-80||e.x>camRightX()+80)e.dead=true;
  return;
 }
 const out=PS1206.base.elitex.apply(this,arguments);
 if(!e.dead){
  if(ps1206OnScreen(e,10))e._ps1206On=(e._ps1206On||0)+dt;
  // Keep station inside the visible viewport so the ace can't hide off-camera.
  if(e.y>viewTopY()+10){
   const L=camLeftX()+34,R=camRightX()-34;
   if(e.x<L)e.x=Math.min(L,e.x+110*dt);
   else if(e.x>R)e.x=Math.max(R,e.x-110*dt);
  }
  if((e._ps1206On||0)>14||bossActive||subBossActive||bossDefeated){
   e._ps1206Exit=true;
   e._ps1206Side=e.x<(camLeftX()+camRightX())/2?-1:1;
   e._rollT=null;
   ps1206Log('elitex-exit',{type:e.type,on:+(e._ps1206On||0).toFixed(1)});
  }
 }
 return out;
};

/* ---- 5. STAGE 8 STALLING ENEMIES (S811 + _ts58Sentinel) ---- */
s8MegaTick=function(e,dt){
 const S=e?._ts58Sentinel;
 if(!ps1206On()||!S||e.dead||e._dyingT!=null)return PS1206.base.s8mega.apply(this,arguments);
 if(S.t>20||bossActive||subBossActive||bossDefeated){
  if(!S._ps1206Exit){S._ps1206Exit=true;S.phase='hover';S.warn=0;e._combatWarnings={};ps1206Log('s8-sentinel-exit',{side:S.side,t:+S.t.toFixed(1)});}
  e.y-=180*dt;
  if(e.y<viewTopY()-160)e.dead=true;
  return;
 }
 return PS1206.base.s8mega.apply(this,arguments);
};

function ps1206Stage8Units(dt){
 if(typeof S811==='undefined'||bossActive||subBossActive||bossDefeated)return;
 const L=camLeftX(),R=camRightX();
 for(const e of enemies){
  const A=e?._s811;if(!A||!ps1206Live(e)||A.cancelled||A.phase==='alien-exit')continue;
  const D=S811.defs[A.model];if(!D)continue;
  // Keep home lane inside the live camera viewport so entry/recover never orbits off-edge.
  A.home=clamp(A.home,L+72,R-72);
  const on=ps1206OnScreen(e,0);
  const idle=A.phase==='entry'||A.phase==='recover';
  if(on){
   A._ps1206On=(A._ps1206On||0)+dt;
   A._ps1206Quiet=idle?(A._ps1206Quiet||0)+dt:0;
  }
  // Unblock parked entry/recover units and free idle heavy lock.
  if(idle&&e.y>PLAY.y+30){
   if(e.x<L+64)e.x=Math.min(L+64,e.x+120*dt);
   else if(e.x>R-64)e.x=Math.max(R-64,e.x-120*dt);
   if((A._ps1206Quiet||0)>1.2){
    const targetY=clamp(e.y,PLAY.y+85,VH*.46);
    if(Math.abs(e.y-targetY)>2)e.y+=clamp(targetY-e.y,-110*dt,110*dt);
   }
   if(D.heavy&&S811.heavy&&S811.heavy!==e){
    const H=S811.heavy,hp=H._s811?.phase;
    if(!s811Live(H)||hp==='entry'||hp==='recover'||!regularJetAttackRoom(H,30))S811.heavy=null;
   }
   if((A._ps1206Quiet||0)>2.0&&typeof regularJetAttackRoom==='function'&&regularJetAttackRoom(e,42)){
    A.head=Math.PI/2;
    s811Start(e);
   }
  }
  // Contra fire-or-exit cap via S811's own native cancel + upward withdrawal.
  const maxOn=D.heavy?20:14;
  const maxSilent=D.heavy?8.5:7.5;
  const committing=A.phase==='tell'||A.phase==='fire'||A.phase==='beam'||A.phase==='strike'||A.phase==='lock';
  const expired=(A._ps1206On||0)>maxOn&&(!committing||(A._ps1206On||0)>maxOn+3.5);
  const silentStall=idle&&A.cycle===0&&(A._ps1206Quiet||0)>maxSilent;
  if(expired||silentStall){
   A.age=99;
   ps1206Log('s8-exit',{type:e.type,model:A.model,reason:silentStall?'silent':'cap',on:+(A._ps1206On||0).toFixed(1),cycle:A.cycle});
  }
 }
}

/* ---- LIFECYCLE HOOKS ---- */
beginStage=function(){
 PS1206.escortT=0;PS1206.quietT=0;PS1206.seq=0;PS1206.events.length=0;
 return PS1206.base.begin.apply(this,arguments);
};

updatePlay=function(dt){
 const stepDt=Math.min(.05,Math.max(0,dt||0));
 if(ps1206On()&&state===GS.PLAY&&run.stage===6)ps1206CloudCarriers(stepDt);
 const out=PS1206.base.play.apply(this,arguments);
 if(ps1206On()&&state===GS.PLAY){
  if(run.stage===6)ps1206Stage6Pacing(stepDt);
  else if(run.stage===8)ps1206Stage8Units(stepDt);
 }
 return out;
};

globalThis.BOF_PACING_STALLS_1206=PS1206;
