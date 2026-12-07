'use strict';
/* SB1206 - Stage 6 strategic carriers fight like a Contra-style bomber, December 6, 2026 (Claude Code).
   Mike's reference: a giant side-on bomber that never stops attacking - a sweeping flame arc,
   mines dropped in pairs, a chain of big fireballs down a committed lane - between the missiles
   it launches. Our nuclear/laser strategic carriers (carrier_assault_1101.js, CA111) only launched
   one warhead every few seconds and were otherwise silent (audit: 14-23 s on screen, 0 rounds).
   The carrier parks with its engines near the bottom edge, so the pilot fights in the band under
   and beside the lower hull. While a carrier is on station and NOT locking a warhead launch, it
   cycles three warned attacks from its lower wing tips (measured from the hull alpha), across that band:
     sweep - the wing tip on the pilot's side swings a wall of flare rounds from straight down to
             down-and-inward; the far side stays open. 3 warning lanes (start, middle, end).
     chain - the same wing tip locks an aimed lane (warning), then fires a tight chain of big flares.
     mines - native s6mine actors drop from the wing tips (own art, HP, death, rewards).
   Everything is native: eShootT rounds (collision, DA13 budgets, interception rules), native mines,
   combatWarningDraw/Tick lanes and shared audio. Draw/attack only - carrier HP, phases, warhead
   launches, assault hold and rewards stay CA111's. window.SB1206_OFF=1 disables it. */
// Lower wing-tip sockets in hull cell pixels (512 cell, pivot 256): hull alpha rows 432/440.
const SB1206_SOCKETS={nuclear:[[40,432],[472,432]],laser:[[112,440],[400,440]]};
const SB1206={base:{tick:ca111Carrier,flashes:drawNavalFlashes,begin:beginStage},events:[],mines:new Set()};
function sb1206Log(e,event,data={}){SB1206.events.push({id:e?._ca111?.id||0,event,t:+CA111.clock.toFixed(2),...data});if(SB1206.events.length>400)SB1206.events.shift();}
// Per difficulty (Normal, Hard, Furious).
const SB1206_TUNE={
 rest:[2.4,1.9,1.5],          // seconds between attacks
 warn:[.85,.75,.65],          // warning before any release
 sweepN:[11,14,18],sweepDur:[.95,.9,.85],sweepSpd:[2.2,2.45,2.7],
 chainN:[5,6,8],chainGap:[.085,.075,.065],chainSpd:[2.9,3.2,3.5],
 mineDrop:[1,2,2],mineCap:[1,2,3],sweepIn:[1.0,1.08,1.15]
};
function sb1206T(k){return SB1206_TUNE[k][v31Rank()];}
function sb1206Live(e){const q=e?._ca111;
 return !window.SB1206_OFF&&q?.role==='carrier'&&sc12Alive(e)&&e._dyingT==null&&!sc12Blocked()&&!player.dead&&
  ['idle','open','close'].includes(q.phase)&&state===GS.PLAY;}
function sb1206Socket(e,side){return ca111Deck(e,SB1206_SOCKETS[e._ca111.kind][side<0?0:1]);}
function sb1206Side(e){return player.x<e.x?-1:1;}
function sb1206Start(e,S){
 const order=['sweep','chain','mines','chain'],kind=order[S.n++%order.length];
 const live=[...SB1206.mines].filter(m=>!m.dead&&m.hp>0).length;
 const pick=kind==='mines'&&live+sb1206T('mineDrop')>sb1206T('mineCap')?'chain':kind;
 const A={kind:pick,t:0,warn:sb1206T('warn'),fired:0};
 A.side=sb1206Side(e);
 if(pick==='sweep'){
  // from straight down, swinging inward (left tip toward +x, right tip toward -x) across the band
  A.from=Math.PI/2;A.to=Math.PI/2+A.side*sb1206T('sweepIn');A.n=sb1206T('sweepN');A.dur=sb1206T('sweepDur');}
 else if(pick==='chain'){const p=sb1206Socket(e,A.side);A.aim=clamp(Math.atan2(player.y-p.y,player.x-p.x),Math.PI*.08,Math.PI*.92);A.n=sb1206T('chainN');}
 else{A.warn=.45;}
 S.act=A;sb1206Log(e,'warn',{kind:pick});
 combatAudio0927(e,pick==='mines'?'combatServo0927':'bossWeaponCharge',.45);
}
function sb1206Tick(e,dt){
 const q=e._ca111,S=q.sb||(q.sb={rest:1.2,n:0,act:null});
 if(!sb1206Live(e)){if(S.act&&!S.act.release){S.act=null;}return;}
 const A=S.act;
 if(!A){S.rest-=dt;if(S.rest<=0)sb1206Start(e,S);return;}
 A.t+=dt;
 if(A.t<A.warn){if(A.kind!=='mines')combatWarningTick(e,'sb1206',A.t,A.warn);return;}
 const r=A.t-A.warn;A.release=true;
 if(A.kind==='sweep'){
  // follow the engine as the carrier bobs; emit along the swinging angle
  const due=Math.min(A.n,Math.floor(r/A.dur*A.n)+1);
  while(A.fired<due){const k=A.fired/(A.n-1),ang=lerp(A.from,A.to,k),p=sb1206Socket(e,A.side);
   eShootT(p.x,p.y,ang,sb1206T('sweepSpd'),'flare',{szMul:1.35,w:10,h:10});A.fired++;}
  if(A.fired===1&&!A.cue){A.cue=1;combatAudio0927(e,'combatEnergy0927',.35);}
  if(A.fired>=A.n)sb1206End(e,S,{rounds:A.n});
 }else if(A.kind==='chain'){
  const gap=sb1206T('chainGap'),due=Math.min(A.n,Math.floor(r/gap)+1);
  while(A.fired<due){const p=sb1206Socket(e,A.side);eShootT(p.x,p.y,A.aim,sb1206T('chainSpd'),'flare',{szMul:1.8,w:13,h:13});A.fired++;}
  if(A.fired===1&&!A.cue){A.cue=1;combatAudio0927(e,'enemyHeavyLaser',.3);}
  if(A.fired>=A.n)sb1206End(e,S,{rounds:A.n,aim:+A.aim.toFixed(2)});
 }else{
  const sides=sb1206T('mineDrop')>1?[-1,1]:[A.side];
  for(const side of sides){const p=sb1206Socket(e,side),m=spawnEnemy('s6mine',p.x,p.y+12,{});
   if(m){m._sb1206=true;m._noEntrySweep=true;SB1206.mines.add(m);}}
  combatAudio0927(e,'launch',.35);sb1206End(e,S,{mines:sides.length});
 }
}
function sb1206End(e,S,data){sb1206Log(e,'release',{kind:S.act.kind,...data});S.act=null;S.rest=sb1206T('rest');}
// Warning lanes are drawn over the deck, under the warheads (same pass CA111 uses).
function sb1206Draw(){
 for(const e of CA111.actors){const A=e._ca111?.sb?.act;if(!A||A.release||A.kind==='mines'||!sb1206Live(e))continue;
  const k=clamp(A.t/A.warn,0,1);
  const p=sb1206Socket(e,A.side);
  if(A.kind==='sweep'){
   for(const f of [0,.5,1]){const a=lerp(A.from,A.to,f);combatWarningDraw(e,{x:p.x,y:p.y,ex:p.x+Math.cos(a)*420,ey:p.y+Math.sin(a)*420,len:420,width:16,progress:k,fieldOnly:true});}}
  else combatWarningDraw(e,{x:p.x,y:p.y,ex:p.x+Math.cos(A.aim)*520,ey:p.y+Math.sin(A.aim)*520,len:520,width:26,progress:k,fieldOnly:true});
 }
}
ca111Carrier=function(e,dt){const out=SB1206.base.tick.apply(this,arguments);try{sb1206Tick(e,dt);}catch(err){sb1206Log(e,'error',{msg:String(err).slice(0,120)});}return out;};
drawNavalFlashes=function(){if(run.stage===6&&!run._gp4StageX&&CA111.actors.length)sb1206Draw();return SB1206.base.flashes.apply(this,arguments);};
beginStage=function(){SB1206.mines.clear();SB1206.events.length=0;return SB1206.base.begin.apply(this,arguments);};
globalThis.BOF_S6_BOMBER_1206=SB1206;
