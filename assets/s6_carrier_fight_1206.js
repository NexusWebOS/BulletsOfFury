'use strict';
/* BC1206 - Stage 6 strategic carrier fight rework, December 6, 2026 (Claude Code).
   Supersedes SB1206 (s6_bomber_1206.js, no longer loaded). Mike, after the SB1206 video: "that whole
   sequence needs so much gameplay improvement". What the video showed: the carrier parked at
   VH*.47 at 470 px on a 480x512 view (the pilot was always over its deck), a thin warned attack every
   1.5-2.5 s, one health bar and a white flash. Plan Mike approved:
   1. MOVEMENT - drawn at 360 px; enters on a diagonal crossing pass, then drifts side to side in the
      upper part of the view, dips low on a warned ram and its hull alpha hits the pilot on contact.
   2. PARTS - two wing guns and two engine pods are native actors (hp, flash, Retina, player rounds)
      over measured hull regions. A dead wing gun stops that wing's attacks; dead engines slow the
      carrier, smoke and (both) end its rams. The core (the carrier actor) takes no damage until two
      parts are down; then the bay glows and the SHOOT prompt shows.
   3. ATTACKS - fewer, bigger, readable. Nuclear: fire-wall sweep, bomb fan with one gap, aimed
      fireball chain, mine drop. Laser: sweeping beam, tracer lattice with one gap, twin aimed gun
      bursts. Both: CA111's own warhead launch (door, lock, ca111Launch) is one attack of the book.
   4. STAGES - at 66% and 33% of the whole pool the rest shortens, the drift speeds up, sweeps and
      beams fire from both wings (centre stays open) and carpets add a row.
   5. DEATH - native kill (score/drops/assault completion) at the start, then a 3.4 s wreck: blasts
      walk the hull, surviving parts break off as cut pieces of the hull art, the hull darkens and
      sinks, one final blast.
   Native everywhere: eShootT rounds, s6mine actors, combatWarningDraw/Tick lanes, ep13BeamTouches,
   CA111 laser_ray/exhaust/door banks, combatAudio0927, explode/unitDeathFX/killEnemy. CA111 keeps the
   assault queue, hold, warheads and completion. window.BC1206_OFF=1 (before the stage) restores CA111. */
const BC1206_SIZE=360;
// Part regions in hull cell px (512 cell, pivot 256), measured on the hull art (grid render).
const BC1206_PARTS={
 nuclear:[{id:'gunL',role:'gun',side:-1,c:[70,410],r:[46,46]},{id:'gunR',role:'gun',side:1,c:[442,410],r:[46,46]},
  {id:'engL',role:'engine',side:-1,c:[209,452],r:[56,52],eng:[0,1]},{id:'engR',role:'engine',side:1,c:[302,452],r:[56,52],eng:[2,3]}],
 laser:[{id:'gunL',role:'gun',side:-1,c:[108,404],r:[42,46]},{id:'gunR',role:'gun',side:1,c:[404,404],r:[42,46]},
  {id:'engL',role:'engine',side:-1,c:[188,452],r:[58,50],eng:[0,1]},{id:'engR',role:'engine',side:1,c:[298,452],r:[58,50],eng:[2,3]}]
};
const BC1206_MUZZLE={nuclear:[[40,436],[472,436]],laser:[[112,442],[400,442]]};
const BC1206_TUNE={                 // Normal, Hard, Furious
 rest:[2.1,1.7,1.35],warn:[.95,.85,.75],drift:[.42,.5,.58],
 sweepN:[13,16,20],sweepDur:[.9,.85,.8],sweepSpd:[2.0,2.25,2.5],sweepIn:[1.0,1.08,1.15],
 carpetCols:[17,17,17],carpetRows:[2,2,3],carpetGap:[96,88,80],carpetSpd:[1.9,2.15,2.4],
 chainN:[5,6,8],chainGap:[.09,.08,.07],chainSpd:[2.8,3.1,3.4],
 beamDur:[1.9,1.55,1.2],burstN:[3,3,4],burstRounds:[3,4,4],burstSpd:[3.1,3.4,3.7],
 mineCap:[2,3,4],ramHold:[.55,.65,.75],coreMul:[1.7,2.0,2.2],partMul:[.8,.9,1.0]
};
const BC1206_BOOK={nuclear:['sweep','carpet','ram','warhead','chain','mines','carpet','ram','sweep','chain','warhead','mines'],
 laser:['beam','lattice','ram','warhead','burst','beam','ram','lattice','burst','warhead']};
const BC1206={base:{spawn:ca111Spawn,tick:ca111Carrier,draw:ca111Draw,kill:killEnemy,hit:hitEnemy,targets:_lockTargets,
 flashes:drawNavalFlashes,play:updatePlay,begin:beginStage},events:[],wrecks:[],debris:[],cache:new Map(),pts:new Map(),mines:new Set(),parts:[]};
function bcOn(){return !window.BC1206_OFF;}
function bcT(k){return BC1206_TUNE[k][v31Rank()];}
function bcLog(e,event,data={}){BC1206.events.push({id:e?._ca111?.id||0,event,t:+CA111.clock.toFixed(2),...data});if(BC1206.events.length>800)BC1206.events.shift();}
function bcK(e){return e._ca111.size/512;}
function bcPt(e,c){const k=bcK(e);return{x:e.x+(c[0]-256)*k,y:e.y+(c[1]-256)*k};}
function bcStationY(){return viewTopY()+150;}
function bcCenterX(){return (camLeftX()+camRightX())/2;}
function bcPartsOf(e){return e._ca111.bc?.parts||[];}
function bcPartAlive(p){return p&&!p.dead&&p.hp>0;}
function bcGun(e,side){return bcPartsOf(e).find(p=>p._bc.part.role==='gun'&&p._bc.part.side===side);}
function bcGunAlive(e,side){return bcPartAlive(bcGun(e,side));}
function bcEngines(e){return bcPartsOf(e).filter(p=>p._bc.part.role==='engine'&&bcPartAlive(p)).length;}
function bcDown(e){return bcPartsOf(e).filter(p=>!bcPartAlive(p)).length;}
function bcLocked(e){return bcDown(e)<2;}
function bcPool(e){return Math.max(0,e.hp)+bcPartsOf(e).reduce((n,p)=>n+Math.max(0,p.hp),0);}
function bcStage(e){const B=e._ca111.bc,f=bcPool(e)/B.pool0;return f<.33?3:f<.66?2:1;}
function bcMuzzle(e,side){return bcPt(e,BC1206_MUZZLE[e._ca111.kind][side<0?0:1]);}
function bcCarrier(){return CA111.actors.find(e=>e._ca111?.role==='carrier'&&e._ca111.bc&&sc12Alive(e));}

/* ---------------------------------------------------------------- spawn: size, pools, parts */
function bcPartNew(e,part,hp){
 const a=CA111.base.spawn('s6turbine',e.x,e.y,{dropOk:false});if(!a)return null;
 for(const k of Object.keys(a))if(k.startsWith('_'))delete a[k];
 const k=bcK(e);
 Object.assign(a,{type:'strategiccarrier'+part.role,pattern:'s6storm',x:e.x,y:e.y,w:part.r[0]*2*k*.9,h:part.r[1]*2*k*.9,hp,maxhp:hp,
  score:2500,dropOk:false,art:e.art,shoots:false,armed:false,fireCd:999,fk:null,vx:0,vy:0,spin:0,flash:0,dead:false,
  _noSep:true,_noBodyContact:true,_ca111:{role:'part',kind:e._ca111.kind,id:e._ca111.id},_bc:{owner:e,part}});
 return a;
}
ca111Spawn=function(kind){
 const e=BC1206.base.spawn.apply(this,arguments);if(!e||!bcOn())return e;
 const q=e._ca111,r=v31Rank(),side=Math.random()<.5?-1:1;
 q.size=BC1206_SIZE;e.w=BC1206_SIZE*.24;e.h=BC1206_SIZE*.42;
 e.maxhp=e.hp=Math.round(e.hp*BC1206_TUNE.coreMul[r]);
 const partHp=Math.round(e.maxhp*BC1206_TUNE.partMul[r]/BC1206_TUNE.coreMul[r]);
 q.bc={parts:[],n:0,act:null,rest:1.6,phi:0,side,entryT:0,from:{x:bcCenterX()+side*150,y:viewTopY()-BC1206_SIZE*.55},
  dive:0,lastStage:1,unlockedAt:null,smoke:0,announce:0};
 e.x=q.bc.from.x;e.y=q.bc.from.y;q.lane=e.x;
 for(const part of BC1206_PARTS[kind]){const a=bcPartNew(e,part,partHp);if(a){q.bc.parts.push(a);BC1206.parts.push(a);}}
 q.bc.pool0=bcPool(e);
 bcPlace(e);bcLog(e,'spawn',{kind,core:e.maxhp,part:partHp,pool:q.bc.pool0});
 return e;
};
function bcPlace(e){for(const p of bcPartsOf(e)){if(p.dead)continue;const c=bcPt(e,p._bc.part.c);p.x=c.x;p.y=c.y;}}

/* ---------------------------------------------------------------- movement */
function bcMove(e,dt){
 const q=e._ca111,B=q.bc,stage=bcStage(e),eng=bcEngines(e);
 if(q.phase==='entry'){
  // a crossing pass: from one upper side, over the top of the view, to the station on the other side
  B.entryT+=dt;const u=clamp(B.entryT/3.4,0,1),s=u*u*(3-2*u);
  const tx=bcCenterX()-B.side*70,ty=bcStationY();
  e.x=lerp(B.from.x,tx,s)+Math.sin(u*Math.PI)*-B.side*60;e.y=lerp(B.from.y,ty,Math.min(1,s*1.15));
  if(u>=1){q.phase='idle';q.t=0;q.frame=0;B.phi=B.side>0?Math.PI:0;bcLog(e,'station');}
  return;
 }
 const speed=(eng===2?1:eng===1?.72:.42)*(stage===3?1.35:stage===2?1.15:1)*bcT('drift');
 const charging=q.phase==='charge'||q.phase==='open';
 B.phi+=dt*speed*(charging?.45:1);
 const A=Math.min(88,(camRightX()-camLeftX())/2-BC1206_SIZE*.32);
 const sag=eng===0?26:0;
 let y=bcStationY()+Math.sin(B.phi*2)*10+sag;
 // ram dive (B.dive 0..1 set by the ram attack)
 y+=B.dive*Math.min(128,VH-110-(bcStationY()+BC1206_SIZE*.34));
 e.x=bcCenterX()+Math.sin(B.phi)*A;e.y=y;q.lane=e.x;
}

/* ---------------------------------------------------------------- attacks */
function bcAvailable(e,kind){
 const q=e._ca111,guns=[-1,1].filter(s=>bcGunAlive(e,s));
 if(kind==='sweep'||kind==='beam'||kind==='chain'||kind==='burst')return guns.length>0;
 if(kind==='mines')return guns.length>0&&[...BC1206.mines].filter(m=>!m.dead&&m.hp>0).length<bcT('mineCap');
 if(kind==='ram')return bcEngines(e)>0;
 if(kind==='warhead')return CA111.actors.filter(a=>sc12Alive(a)&&a._ca111.role==='warhead'&&a._ca111.kind===q.kind).length<2;
 return true;
}
function bcSideFor(e){const want=player.x<e.x?-1:1;return bcGunAlive(e,want)?want:-want;}
function bcStart(e){
 const q=e._ca111,B=q.bc,book=BC1206_BOOK[q.kind],stage=bcStage(e);
 let kind=null;for(let i=0;i<book.length&&!kind;i++){const k=book[(B.n+i)%book.length];if(bcAvailable(e,k)){kind=k;B.n+=i;}}
 B.n++;if(!kind)kind=q.kind==='nuclear'?'carpet':'lattice';
 if(kind==='warhead'){q.phase='open';q.t=0;B.act={kind,t:0};combatAudio0927(e,'combatServo0927',.7);bcLog(e,'warn',{kind});ca111Log(e,'door-opening');return;}
 const A={kind,t:0,warn:bcT('warn'),fired:0,stage};
 if(kind==='sweep'||kind==='beam'){
  A.side=bcSideFor(e);A.both=stage>=2&&bcGunAlive(e,-A.side);
  // one wing: swings from outward to inward (the pocket under the hull on the far side stays open);
  // both wings: start near vertical and swing OUTWARD, so the centre column between them is the escape
  if(A.both){A.from=.12;A.to=kind==='beam'?-.85:-.95;}else{A.from=-.32;A.to=kind==='beam'?.75:bcT('sweepIn');}
  A.n=bcT('sweepN');A.dur=kind==='beam'?bcT('beamDur'):bcT('sweepDur');
 }else if(kind==='carpet'||kind==='lattice'){
  A.rows=bcT('carpetRows')+(stage===3?1:0);A.cols=bcT('carpetCols');
  // first gap near the pilot, each later row shifts it so the pilot has to move
  const L=camLeftX()+40,R=camRightX()-40;A.gaps=[];let g=clamp(player.x+(Math.random()-.5)*90,L+30,R-30);
  for(let i=0;i<A.rows;i++){A.gaps.push(g);g=clamp(g+(g>(L+R)/2?-1:1)*(110+Math.random()*50),L+30,R-30);}
  A.rowGap=.55;
 }else if(kind==='chain'){A.side=bcSideFor(e);const p=bcMuzzle(e,A.side);A.aim=clamp(Math.atan2(player.y-p.y,player.x-p.x),Math.PI*.1,Math.PI*.9);A.n=bcT('chainN');}
 else if(kind==='burst'){A.sides=[-1,1].filter(s=>bcGunAlive(e,s));A.n=bcT('burstN');A.next=0;A.done=0;}
 else if(kind==='mines'){A.warn=.5;A.sides=[-1,1].filter(s=>bcGunAlive(e,s));}
 else if(kind==='ram'){A.warn=bcT('warn')+.2;A.hold=bcT('ramHold');A.x=e.x;}
 B.act=A;bcLog(e,'warn',{kind,stage,both:!!A.both});
 combatAudio0927(e,kind==='mines'?'combatServo0927':kind==='ram'?'tlvJetEngine':'bossWeaponCharge',.5);
}
// Walls are geometry: the DA13 fire budget would hold part of a row for up to 0.6 s and open holes
// the warning never showed, so wall rounds bypass the hold (DA13's speed caps still apply).
function bcWall(fn){const o=window.DA13_OFF;window.DA13_OFF=1;try{fn();}finally{window.DA13_OFF=o;}}
function bcCarpetTargets(A,row){
 const L=camLeftX()+18,R=camRightX()-18,g=A.gaps[row],half=bcT('carpetGap')/2,out=[];
 for(let i=0;i<A.cols;i++){const x=lerp(L,R,i/(A.cols-1));if(Math.abs(x-g)<half)continue;out.push(x);}
 // close the edges of the gap exactly, so the hole is the width the warning shows
 out.push(g-half-6,g+half+6);return out.filter(x=>x>=L-1&&x<=R+1).sort((a,b)=>a-b);
}
function bcCarpetSource(e,tx){const k=bcK(e),x=clamp(tx,e.x-150*k,e.x+150*k);return{x,y:e.y+150*k};}
function bcEnd(e,data={}){const B=e._ca111.bc,A=B.act;bcLog(e,'release',{kind:A.kind,...data});B.act=null;
 const st=bcStage(e);B.rest=bcT('rest')*(st===3?.65:st===2?.8:1);}
function bcCancel(e){const B=e._ca111.bc;if(!B)return;if(B.act?.kind==='warhead'){ca111CancelLauncher(e);}B.act=null;B.dive=0;B.beam=null;}
function bcAttack(e,dt){
 const q=e._ca111,B=q.bc,A=B.act;
 if(!A){if(q.phase==='idle'){q.frame=0;B.rest-=dt;if(B.rest<=0)bcStart(e);}return;}
 if(A.kind==='warhead'){
  // CA111's own launch cycle, driven from the attack book
  if(q.phase==='open'){q.frame=Math.min(5,Math.floor(q.t/1.05*6));
   if(q.t>=1.05){q.phase='charge';q.t=0;q.frame=6;const warm=[2.1,1.85,1.6][v31Rank()];
    enemyLockOn(e,warm,{fire:L=>ca111Launch(e,L)});combatAudio0927(e,'bossWeaponCharge',.7);ca111Log(e,'launch-lock',{warm});}}
  else if(q.phase==='charge'){q.frame=6;if(player.dead||q.t>6){ca111CancelLauncher(e);q.phase='close';q.t=0;}}
  else if(q.phase==='release'){q.frame=7;if(q.t>.45){q.phase='close';q.t=0;}}
  else if(q.phase==='close'){q.frame=Math.max(0,5-Math.floor(q.t/.8*6));if(q.t>=.8){q.phase='idle';q.t=0;bcEnd(e,{launch:q.launches});}}
  return;
 }
 A.t+=dt;
 if(A.t<A.warn){
  if(A.kind!=='mines')combatWarningTick(e,'bc1206',A.t,A.warn);
  if(A.kind==='ram')B.dive=-.08*Math.sin(A.t/A.warn*Math.PI);   // wind-up: pulls back before it drops
  return;
 }
 const r=A.t-A.warn;A.release=true;
 if(A.kind==='sweep'||A.kind==='beam'){
  const sides=A.both?[A.side,-A.side]:[A.side];
  if(A.kind==='sweep'){
   const due=Math.min(A.n,Math.floor(r/A.dur*A.n)+1);
   while(A.fired<due){const f=A.fired/(A.n-1);
    for(const s of sides){if(!bcGunAlive(e,s))continue;const p=bcMuzzle(e,s),a=Math.PI/2+s*lerp(A.from,A.to,f);
     bcWall(()=>eShootT(p.x,p.y,a,bcT('sweepSpd'),'flare',{szMul:1.55,w:12,h:12,silent:A.fired%3!==0,owner:e}));}
    A.fired++;}
   if(A.fired>=A.n)bcEnd(e,{rounds:A.n*sides.length});
  }else{
   const f=clamp(r/A.dur,0,1),ease=f*f*(3-2*f);
   B.beam={sides:sides.filter(s=>bcGunAlive(e,s)),a:A.from+(A.to-A.from)*ease,len:430,on:true};
   if(!A.cue){A.cue=1;combatAudio0927(e,'enemyHeavyLaser',.55);}
   if(f>=1){B.beam=null;bcEnd(e,{beams:sides.length});}
  }
 }else if(A.kind==='carpet'||A.kind==='lattice'){
  const row=Math.floor(r/A.rowGap);
  while(A.fired<=row&&A.fired<A.rows){const spd=bcT('carpetSpd');
   for(const tx of bcCarpetTargets(A,A.fired)){const s=bcCarpetSource(e,tx),a=Math.atan2(VH+40-s.y,tx-s.x);
    bcWall(()=>{if(A.kind==='carpet')eShootT(s.x,s.y,a,spd,'flare',{szMul:1.7,w:14,h:14,silent:true,owner:e});
    else eShootT(s.x,s.y,a,spd*1.2,'s6tracer',{w:10,h:16,silent:true,owner:e});});}
   combatAudio0927(e,A.kind==='carpet'?'atomicLaunch':'enemyHeavyLaser',.3);A.fired++;}
  if(A.fired>=A.rows)bcEnd(e,{rows:A.rows});
 }else if(A.kind==='chain'){
  const due=Math.min(A.n,Math.floor(r/bcT('chainGap'))+1);
  while(A.fired<due){if(bcGunAlive(e,A.side)){const p=bcMuzzle(e,A.side);eShootT(p.x,p.y,A.aim,bcT('chainSpd'),'flare',{szMul:1.9,w:14,h:14,silent:A.fired>0,owner:e});}A.fired++;}
  if(A.fired>=A.n)bcEnd(e,{rounds:A.n});
 }else if(A.kind==='burst'){
  A.next-=dt;if(A.next<=0&&A.done<A.n){A.next=.42;A.done++;
   for(const s of A.sides){if(!bcGunAlive(e,s))continue;const p=bcMuzzle(e,s),aim=Math.atan2(player.y-p.y,player.x-p.x);
    for(let i=0;i<bcT('burstRounds');i++)eShootT(p.x,p.y,aim+(i-(bcT('burstRounds')-1)/2)*.07,bcT('burstSpd'),'s6tracer',{w:7,h:16,silent:i>0,owner:e});}}
  if(A.done>=A.n&&A.next<=0)bcEnd(e,{bursts:A.n});
 }else if(A.kind==='mines'){
  for(const s of A.sides){const p=bcMuzzle(e,s),m=spawnEnemy('s6mine',p.x,p.y+10,{});if(m){m._noEntrySweep=true;BC1206.mines.add(m);}}
  combatAudio0927(e,'launch',.4);bcEnd(e,{mines:A.sides.length});
 }else if(A.kind==='ram'){
  const down=.45,hold=A.hold,up=.9;
  if(r<down)B.dive=(r/down)**2;else if(r<down+hold)B.dive=1;else if(r<down+hold+up)B.dive=1-((r-down-hold)/up);
  else{B.dive=0;bcEnd(e,{});}
  if(r<.05&&!A.cue){A.cue=1;combatAudio0927(e,'tlvJetEngine',.9);shake=Math.max(shake,2);}
 }
}
function bcWarnDraw(e){
 const B=e._ca111.bc,A=B?.act;if(!A||A.release||A.kind==='mines'||A.kind==='warhead')return;
 const k=clamp(A.t/A.warn,0,1);
 if(A.kind==='sweep'||A.kind==='beam'){
  for(const s of (A.both?[A.side,-A.side]:[A.side])){if(!bcGunAlive(e,s))continue;const p=bcMuzzle(e,s);
   for(const f of [0,.5,1]){const a=Math.PI/2+s*lerp(A.from,A.to,f);
    combatWarningDraw(e,{x:p.x,y:p.y,ex:p.x+Math.cos(a)*420,ey:p.y+Math.sin(a)*420,len:420,width:A.kind==='beam'?22:16,progress:k,fieldOnly:true});}}
 }else if(A.kind==='carpet'||A.kind==='lattice'){
  // every third column plus both edges of the gap, so the open lane reads at a glance
  const T=bcCarpetTargets(A,0),g=A.gaps[0],edges=[T.filter(x=>x<g).pop(),T.find(x=>x>g)];
  T.forEach((tx,i)=>{if(i%3&&!edges.includes(tx))return;const s=bcCarpetSource(e,tx);combatWarningDraw(e,{x:s.x,y:s.y,ex:tx,ey:VH,len:VH-s.y,width:12,progress:k,fieldOnly:true});});
 }else if(A.kind==='chain'){const p=bcMuzzle(e,A.side);combatWarningDraw(e,{x:p.x,y:p.y,ex:p.x+Math.cos(A.aim)*520,ey:p.y+Math.sin(A.aim)*520,len:520,width:26,progress:k,fieldOnly:true});}
 else if(A.kind==='burst'){for(const s of A.sides){const p=bcMuzzle(e,s),a=Math.atan2(player.y-p.y,player.x-p.x);combatWarningDraw(e,{x:p.x,y:p.y,ex:p.x+Math.cos(a)*300,ey:p.y+Math.sin(a)*300,len:300,width:14,progress:k,fieldOnly:true});}}
 else if(A.kind==='ram'){
  // the strip the hull will cover when it drops
  const w=BC1206_SIZE*.86,y0=e.y+BC1206_SIZE*.3,y1=Math.min(VH,y0+130);
  for(const f of [-.42,-.14,.14,.42])combatWarningDraw(e,{x:e.x+f*w,y:y0,ex:e.x+f*w,ey:y1,len:y1-y0,width:BC1206_SIZE*.2,progress:k,fieldOnly:true});
 }
}
function bcBeamRays(e){const B=e._ca111.bc;if(!B?.beam)return[];
 return B.beam.sides.map(s=>{const p=bcMuzzle(e,s);return{x:p.x,y:p.y,a:Math.PI/2+s*B.beam.a,len:B.beam.len,width:18,active:true};});}
function bcBeamDraw(e){
 const b=CA111_ART.banks.laser_ray;if(!XART.rdy(b.key))return;
 for(const ray of bcBeamRays(e)){const size=18*b.cell/b.alphaWidth;
  for(let z=size*.4;z<ray.len;z+=size*b.segmentStep)v31Blit(b,Math.floor(CA111.clock*28)%b.frames,ray.a,ray.x+Math.cos(ray.a)*z,ray.y+Math.sin(ray.a)*z,size);}
}

/* ---------------------------------------------------------------- contact */
function bcTouches(e,px,py){
 const B=CA111_ART.banks[CA111_ART.models[e._ca111.kind].hull],m=ca111Mask(B);if(!m)return false;const k=bcK(e);
 for(const [dx,dy] of [[0,0],[-6,0],[6,0],[0,-7],[0,7]]){const x=Math.round(256+(px+dx-e.x)/k),y=Math.round(256+(py+dy-e.y)/k);
  if(x<0||y<0||x>=512||y>=512)continue;if(m.data[(y*512+x)*4+3]>150)return true;}
 return false;
}
function bcContacts(){
 for(const e of CA111.actors){const q=e._ca111;if(q?.role!=='carrier'||!q.bc||!sc12Alive(e)||q.phase==='entry')continue;
  for(const s of seatList())withSeat(s,()=>{if(player.dead||player.out)return;
   if(bcTouches(e,player.x,player.y)){bcLog(e,'contact',{dive:+q.bc.dive.toFixed(2)});playerHit();}
   for(const ray of bcBeamRays(e))if(ep13BeamTouches(ray,player)){bcLog(e,'beam-hit');playerHit();}});}
}

/* ---------------------------------------------------------------- tick */
ca111Carrier=function(e,dt){
 const q=e._ca111;if(!q?.bc||!bcOn())return BC1206.base.tick.apply(this,arguments);
 q.age+=dt;q.t+=dt;const B=q.bc;
 bcMove(e,dt);bcPlace(e);
 if(q.phase==='entry')return;
 const st=bcStage(e);
 if(st>B.lastStage){B.lastStage=st;bcLog(e,'stage',{stage:st});combatAudio0927(e,'bossWeaponCharge',.8);shake=Math.max(shake,3);B.announce=1.6;B.announceText=st===3?'CARRIER CRITICAL':'CARRIER ENRAGED';}
 if(!bcLocked(e)&&B.unlockedAt==null){B.unlockedAt=CA111.clock;bcLog(e,'core-exposed');combatAudio0927(e,'shieldBreakCombat',.7);B.announce=1.6;B.announceText='CORE EXPOSED';}
 B.announce=Math.max(0,B.announce-dt);
 // damaged engines and wrecked parts smoke
 B.smoke-=dt;if(B.smoke<=0){B.smoke=.09;for(const p of bcPartsOf(e)){if(bcPartAlive(p)&&p.hp>p.maxhp*.5)continue;
  const c=bcPt(e,p._bc.part.c);particles.push({x:c.x+rnd(-8,8),y:c.y+rnd(-6,6),vx:rnd(-.3,.3),vy:rnd(.6,1.3),life:.9,t:0,r:rnd(4,8),color:p.dead?'#2a2a2e':'#55585e'});
  if(p.dead&&Math.random()<.35)particles.push({x:c.x+rnd(-6,6),y:c.y+rnd(-4,4),vx:rnd(-.4,.4),vy:rnd(.2,.8),life:.35,t:0,r:rnd(2,4),color:Math.random()<.5?'#ffb040':'#ff5a20'});}}
 const ok=!sc12Blocked()&&!player.dead&&state===GS.PLAY;
 if(!ok){if(B.act&&B.act.kind!=='warhead'){B.act=null;B.beam=null;B.dive=Math.max(0,B.dive-dt*2);}if(B.act?.kind==='warhead')bcAttack(e,dt);return;}
 bcAttack(e,dt);
};

/* ---------------------------------------------------------------- damage routing */
hitEnemy=function(e){
 if(bcOn()&&e?._ca111?.role==='carrier'&&e._ca111.bc&&bcLocked(e)&&!e.dead){
  // armoured core: the hit shows, nothing is taken
  markHit(e,.05);if(typeof pImpacts!=='undefined'&&Math.random()<.5)pImpacts.push({x:e.x+rnd(-14,14),y:e.y+rnd(-30,20),t:0,dur:.2,key:'nwp_kin_metal_impact',size:20,rot:rnd(0,6.28)});
  return true;}
 return BC1206.base.hit.apply(this,arguments);
};
_lockTargets=function(){const t=BC1206.base.targets.apply(this,arguments);
 return t.filter(e=>!(e?._ca111?.role==='carrier'&&e._ca111.bc&&bcLocked(e)));};
killEnemy=function(e){
 const P=e?._bc;
 if(P){if(e.dead)return;const C=P.owner;
  e.dead=true;e.hp=0;e.shoots=false;run.score+=e.score||0;if(typeof killFeedback==='function')killFeedback(e,e.score||0);
  if(typeof stageStats!=='undefined')stageStats.kills++;
  explode(e.x,e.y,P.part.role==='engine'?70:58,'red','fireball');
  combatAudio0927(e,'combatModule0927',.6);shake=Math.max(shake,2.5);
  bcDebris(C,P.part,1);
  if(C?._ca111?.bc){const B=C._ca111.bc;if(B.act&&(B.act.side===P.part.side)&&P.part.role==='gun'&&!B.act.both&&B.act.kind!=='warhead'){B.act=null;B.beam=null;B.rest=.6;}}
  bcLog(C,'part-break',{part:P.part.id,down:bcDown(C)});return;}
 const q=e?._ca111;
 if(bcOn()&&q?.role==='carrier'&&q.bc&&!e.dead&&e._dyingT==null){
  if(bcLocked(e)){e.hp=Math.max(1,e.hp);return;}
  bcCancel(e);ca111CancelLauncher(e);q.burst=null;
  BC1206.wrecks.push(bcWreck(e));
  for(const p of bcPartsOf(e))if(!p.dead){p.dead=true;p.hp=0;bcDebris(e,p._bc.part,1.4);}
  CA111.base.kill(e);e.dead=true;ca111Log(e,'strategic-defeat');bcLog(e,'defeat',{t:+q.age.toFixed(1)});
  return;
 }
 return BC1206.base.kill.apply(this,arguments);
};

/* ---------------------------------------------------------------- art cuts */
function bcHullBank(kind){return CA111_ART.banks[CA111_ART.models[kind].hull];}
function bcCut(kind,part,mode){
 const key=kind+':'+part.id+':'+mode;let c=BC1206.cache.get(key);if(c)return c;
 const B=bcHullBank(kind);if(!XART.rdy(B.key))return null;
 c=document.createElement('canvas');c.width=part.r[0]*2;c.height=part.r[1]*2;const g=c.getContext('2d');g.imageSmoothingEnabled=false;
 g.drawImage(XART.get(B.key),part.c[0]-part.r[0],part.c[1]-part.r[1],c.width,c.height,0,0,c.width,c.height);
 // soften the cut to an ellipse so the region reads as a piece, not a rectangle
 g.globalCompositeOperation='destination-in';g.beginPath();g.ellipse(part.r[0],part.r[1],part.r[0],part.r[1],0,0,TAU);g.fill();
 if(mode!=='plain'){g.globalCompositeOperation='source-atop';g.fillStyle=mode==='white'?'#ffffff':'#120c0a';g.globalAlpha=mode==='white'?.85:.72;g.fillRect(0,0,c.width,c.height);}
 BC1206.cache.set(key,c);return c;
}
function bcHullDark(kind){
 const key=kind+':hull:dark';let c=BC1206.cache.get(key);if(c)return c;const B=bcHullBank(kind);if(!XART.rdy(B.key))return null;
 c=document.createElement('canvas');c.width=c.height=512;const g=c.getContext('2d');g.drawImage(XART.get(B.key),0,0);
 g.globalCompositeOperation='source-atop';g.fillStyle='#160d08';g.globalAlpha=.78;g.fillRect(0,0,512,512);BC1206.cache.set(key,c);return c;
}
function bcHullPoints(kind){let p=BC1206.pts.get(kind);if(p)return p;const B=bcHullBank(kind),m=ca111Mask(B);if(!m)return[];
 p=[];for(let y=24;y<500;y+=18)for(let x=24;x<500;x+=18)if(m.data[(y*512+x)*4+3]>200)p.push([x,y]);BC1206.pts.set(kind,p);return p;}
function bcBlitCut(cv,x,y,w,h,rot=0,alpha=1){ctx.save();ctx.imageSmoothingEnabled=false;ctx.globalAlpha*=alpha;ctx.translate(x,y);if(rot)ctx.rotate(rot);ctx.drawImage(cv,-w/2,-h/2,w,h);ctx.restore();}
function bcDebris(e,part,kick){
 if(!e?._ca111)return;const k=bcK(e),c=bcPt(e,part.c);
 BC1206.debris.push({kind:e._ca111.kind,part,x:c.x,y:c.y,w:part.r[0]*2*k,h:part.r[1]*2*k,vx:part.side*rnd(.6,1.6)*kick*60,vy:rnd(-.5,.4)*60,rot:0,vr:part.side*rnd(1.5,3.5),t:0,life:2.2});
}

/* ---------------------------------------------------------------- death: wreck sequence */
function bcWreck(e){const q=e._ca111;shake=Math.max(shake,4);combatAudio0927(e,'nuclearDetonate',.55);
 const pts=bcHullPoints(q.kind).slice().sort((a,b)=>(a[1]-b[1])||(a[0]-b[0]));
 return{kind:q.kind,x:e.x,y:e.y,size:q.size,t:0,dur:3.4,pts,next:0,i:0,final:false,scale:1,owner:{x:e.x,y:e.y}};}
function bcWreckTick(W,dt){
 W.t+=dt;W.y+=(18+W.t*26)*dt;W.next-=dt;
 if(W.t<W.dur-.5&&W.next<=0&&W.pts.length){W.next=.1;
  // blasts walk from the bow to the engines
  const j=Math.min(W.pts.length-1,Math.floor(W.t/(W.dur-.5)*W.pts.length)+Math.floor(rnd(-6,6)));
  const p=W.pts[clamp(j,0,W.pts.length-1)],k=W.size/512*W.scale;
  explode(W.x+(p[0]-256)*k,W.y+(p[1]-256)*k,rnd(34,58),'red','fireball');if(Math.random()<.4)combatAudio0927(W.owner,'combatModule0927',.25);}
 if(!W.final&&W.t>=W.dur-.45){W.final=true;explode(W.x,W.y,170,'red','fireball');shake=Math.max(shake,5);combatAudio0927(W.owner,'nuclearDetonate',.5);}
}
function bcWreckDraw(W){
 const B=bcHullBank(W.kind);if(!XART.rdy(B.key))return;const u=clamp(W.t/W.dur,0,1);W.scale=1-.22*u;
 const s=W.size*W.scale,a=1-clamp((W.t-(W.dur-.5))/.5,0,1);if(a<=0)return;
 const jitter=Math.sin(W.t*61)*2*(1-u);
 ctx.save();ctx.imageSmoothingEnabled=false;ctx.globalAlpha*=a;
 ctx.drawImage(XART.get(B.key),W.x-s/2+jitter,W.y-s/2,s,s);
 const D=bcHullDark(W.kind);if(D){ctx.globalAlpha=a*clamp(.25+u*1.1,0,1);ctx.drawImage(D,W.x-s/2+jitter,W.y-s/2,s,s);}
 ctx.restore();
}
function bcDebrisTick(dt){for(const d of BC1206.debris){d.t+=dt;d.x+=d.vx*dt;d.y+=d.vy*dt;d.vy+=95*dt;d.rot+=d.vr*dt;
  if(Math.random()<.5)particles.push({x:d.x,y:d.y,vx:rnd(-.3,.3),vy:rnd(.3,.8),life:.6,t:0,r:rnd(3,6),color:'#3a3a40'});}
 BC1206.debris=BC1206.debris.filter(d=>d.t<d.life);}
function bcDebrisDraw(){for(const d of BC1206.debris){const cv=bcCut(d.kind,d.part,'dark');if(cv)bcBlitCut(cv,d.x,d.y,d.w*(1-d.t/d.life*.35),d.h*(1-d.t/d.life*.35),d.rot,clamp((d.life-d.t)/.4,0,1));}}

/* ---------------------------------------------------------------- draw */
ca111Draw=function(e){
 const q=e?._ca111;
 if(!bcOn()||q?.role!=='carrier'||!q.bc)return BC1206.base.draw.apply(this,arguments);
 if(e.dead||e._dyingT!=null)return;
 const m=CA111_ART.models[q.kind],B=CA111_ART.banks[m.hull],G=CA111_ART.banks[m.glow],D=CA111_ART.banks[m.door],
  k=bcK(e),p=ca111Deck(e,m.bay),dw=m.doorWorld[0]*q.size/m.worldSize,dh=m.doorWorld[1]*q.size/m.worldSize,S=q.size;
 const parts=bcPartsOf(e);
 // engines: a dead pod has no flame; a ram burns hotter
 for(let i=0;i<m.engines.length;i++){const pod=parts.find(a=>a._bc.part.eng?.includes(i));if(pod&&!bcPartAlive(pod))continue;
  ca111Exhaust(ca111Deck(e,m.engines[i]),Math.PI/2,124*S/m.worldSize*(1+q.bc.dive*.35),i,q.kind==='nuclear');}
 sc12Blit(B,0,Math.PI/2,e.x,e.y,S,S);
 if(!(e.flash>0)){ctx.save();ctx.globalCompositeOperation='lighter';sc12Blit(G,0,Math.PI/2,e.x,e.y,S,S,null,pxgStep(.5+.5*Math.sin(efxClock*7)));ctx.restore();}
 // an exposed core keeps its bay open (door frame 5) between launches
 sc12Blit(D,!bcLocked(e)&&q.phase==='idle'?5:q.frame,Math.PI/2,p.x,p.y,dw,dh);
 // parts: wrecked = darkened cut + fire; struck = white cut
 for(const a of parts){const P=a._bc.part,c=bcPt(e,P.c),w=P.r[0]*2*k,h=P.r[1]*2*k;
  if(!bcPartAlive(a)){const cv=bcCut(q.kind,P,'dark');if(cv)bcBlitCut(cv,c.x,c.y,w,h);
   const fl=CA111.clock*14+P.c[0];ctx.save();ctx.globalCompositeOperation='lighter';ctx.fillStyle=`rgba(255,${120+Math.floor(60*Math.sin(fl))},40,.55)`;
   ctx.fillRect(Math.round(c.x-3+Math.sin(fl)*3),Math.round(c.y-4),6,6);ctx.fillStyle='rgba(255,230,140,.7)';ctx.fillRect(Math.round(c.x-1),Math.round(c.y-2),2,2);ctx.restore();continue;}
  if(a.flash>0){const cv=bcCut(q.kind,P,'white');if(cv)bcBlitCut(cv,c.x,c.y,w,h,0,clamp(a.flash/.12,.35,1));}
  // part health pips under each live part
  const f=a.hp/a.maxhp,bw=Math.round(w*.6),bx=Math.round(c.x-bw/2),by=Math.round(c.y+h*.5+2);
  ctx.fillStyle='rgba(10,10,14,.75)';ctx.fillRect(bx-1,by-1,bw+2,4);ctx.fillStyle=f>.5?'#ffd24a':f>.25?'#ff8a2a':'#ff3a2a';ctx.fillRect(bx,by,Math.max(1,Math.round(bw*f)),2);
 }
 // core hit flash: only once the core can be hurt, and light, so the parts and lanes stay readable under sustained fire
 if(e.flash>0&&!bcLocked(e)){const tint=hitFlashColor(e),str=.08+.12*clamp(e.flash/.16,0,1);sc12Blit(B,0,Math.PI/2,e.x,e.y,S,S,tint,str);}
 // exposed core
 if(!bcLocked(e)){const pulse=.5+.5*Math.sin(CA111.clock*9);ctx.save();ctx.globalCompositeOperation='lighter';
  ctx.fillStyle=`rgba(255,70,40,${.06+.1*pulse})`;ctx.beginPath();ctx.ellipse(p.x,p.y,dw*.3,dh*.22,0,0,TAU);ctx.fill();
  ctx.fillStyle=`rgba(255,200,120,${.08+.12*pulse})`;ctx.beginPath();ctx.ellipse(p.x,p.y,dw*.12,dh*.08,0,0,TAU);ctx.fill();ctx.restore();}
 q.rendered={key:B.key,frame:q.frame,size:S};
};
drawNavalFlashes=function(){
 const live=bcOn()&&run.stage===6&&!run._gp4StageX;
 if(live){for(const W of BC1206.wrecks)bcWreckDraw(W);bcDebrisDraw();
  for(const e of CA111.actors)if(e._ca111?.bc&&sc12Alive(e)){bcWarnDraw(e);bcBeamDraw(e);}}
 const out=BC1206.base.flashes.apply(this,arguments);
 if(live)for(const e of CA111.actors){const B=e._ca111?.bc;if(!B||!sc12Alive(e))continue;
  if(!bcLocked(e)&&e._ca111.phase!=='entry'&&Math.floor(CA111.clock*2)%3!==2){const p=ca111Deck(e,CA111_ART.models[e._ca111.kind].bay);bossShootGraphic(p.x,p.y-30);}
  if(B.announce>0&&Math.floor(B.announce*6)%2===0){const y=viewTopY()+64;campText(B.announceText,bcCenterX()+1,y+2,16,'#101523');campText(B.announceText,bcCenterX(),y,16,B.announceText==='CORE EXPOSED'?'#ffdc82':'#ff6a4a');}}
 return out;
};
updatePlay=function(dt){
 const live=bcOn()&&state===GS.PLAY&&run.stage===6&&!run._gp4StageX;
 const out=BC1206.base.play.apply(this,arguments);
 if(live&&state===GS.PLAY){
  for(const W of BC1206.wrecks)bcWreckTick(W,dt);BC1206.wrecks=BC1206.wrecks.filter(W=>W.t<W.dur);bcDebrisTick(dt);
  // parts before the hull in the native collision order (warheads stay first)
  if(BC1206.parts.length){BC1206.parts=BC1206.parts.filter(p=>!p.dead);
   const heads=enemies.filter(e=>e._ca111?.role==='warhead'),parts=enemies.filter(e=>e._bc);
   if(parts.length)enemies=heads.concat(parts,enemies.filter(e=>e._ca111?.role!=='warhead'&&!e._bc));}
  for(const m of BC1206.mines)if(m.dead||m.hp<=0)BC1206.mines.delete(m);
  if(!sc12Blocked())bcContacts();
  // the native withdraw path (boss gate) must take the parts with the hull
  for(const p of BC1206.parts){const C=p._bc.owner;if(!C||C.dead){p.dead=true;p.hp=0;}}
  for(const C of CA111.actors)if(C._ca111?.bc)bcPlace(C);
 }
 return out;
};
beginStage=function(){BC1206.wrecks=[];BC1206.debris=[];BC1206.parts=[];BC1206.mines.clear();BC1206.events.length=0;return BC1206.base.begin.apply(this,arguments);};
globalThis.BOF_S6_CARRIER_1206=BC1206;
