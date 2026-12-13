'use strict';
/* D124: source-fitted optic collars, authored fire/cloud animation and a
   pulse-laser / committed lightning-volley brain book. Native life pools,
   part ownership, hit flashes, shields, copy return and rewards stay native. */
const D124={base:{keys:v18Keys,warm:v18Warm,load:stageLoadBegin,start:nb23Start,tick:nb23AttackTick,draw:r30DrawBoss,phBody:ph82Body,phInside:ph82Inside,beam:nb80Beam,float:nb23Float,rTick:r30Tick,enter:v18Enter,clear:v18Clear},draws:{},events:[],book:['eyeExpansion','depthLock','halfMoon','opticBlitz','omega','codeGeysers','cloudAegis'],reduced:typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches};
for(const[k,a]of Object.entries(D124_ART.pages))XART._src[k]=a.path;
function d124Log(event,b,data={}){D124.events.push({event,t:b._r30.clock,form:b._r30.v18.form,...data});if(D124.events.length>800)D124.events.shift();}
function d124Keys(){return [...Object.keys(D124_ART.pages),'archon_lock_1212','archon_spin','warn_escape_arrow_0916'];}
v18Keys=function(){return[...D124.base.keys(),...d124Keys()];};
v18Warm=function(){const prior=D124.base.warm();return d124Keys().map(k=>XART.rdy(k)).every(Boolean)&&prior;};
stageLoadBegin=function(n,keys){if(n===8)Snd.prepare(['combatBeam0927','bossWeaponCharge','retinaLockBeep','overlordWind',CF48.key,'shieldHitHeavy','shieldBreakCombat']);return D124.base.load.call(this,n,n===8?[...(keys||[]),...d124Keys()]:keys);};
function d124Blit(name,f,x,y){const rows=D124_ART.banks[name];if(!rows)return false;const a=rows[clamp(f|0,0,rows.length-1)],im=XART.get(a.key);if(!im)return false;ctx.drawImage(im,...a.rect,Math.round(x+a.offset[0]),Math.round(y+a.offset[1]),a.w,a.h);D124.draws[name]=(D124.draws[name]||0)+1;return true;}
function d124Inside(a,at,x,y){const row=a.spans?.[Math.floor(y-at.y-a.offset[1])],xx=Math.floor(x-at.x-a.offset[0]);if(!row)return false;for(let i=0;i<row.length;i+=2)if(xx>=row[i]&&xx<row[i+1])return true;return false;}
function d124Blocked(info,at,x,y){const row=info?.block[Math.floor(y-at.y-info.blockOffset[1])],xx=Math.floor(x-at.x-info.blockOffset[0]);if(!row)return false;for(let i=0;i<row.length;i+=2)if(xx>=row[i]&&xx<row[i+1])return true;return false;}
function d124EyeInfo(b){return D124_ART.eyes[nb23Actor(b).key];}
function d124EyeFill(b,level){const a=d124EyeInfo(b);if(!a)return;const hit=Math.max(b.flash||0,b.parts[0]?.flash||0)>0;d124Blit(a.bank+'-'+clamp(level|0,0,3)+(hit?'-hit':''),D124.reduced?2:Math.floor(b._r30.clock*24)%8,b.x,b.y);}
ph82Body=function(b){if(!ph82Full(b)||ph21State(b)?.action?.kind==='ring')return D124.base.phBody.apply(this,arguments);const q=ph82Pose(b),hit=Math.max(b.flash||0,...b.parts.map(p=>p.flash||0))>0;ph82Blit('body_'+q.phase+'_'+ph82Dead(b),q.f,b.x,b.y,hit);};
function d124PhoenixFill(b){const P=ph21State(b)?.action;if(!P?._ph82||P.kind!=='core')return;const q=ph82Pose(b),a=D124_ART.phoenix[q.phase+'_'+q.f],at=ph82Socket(b,'core'),u=P.t-P.tell,level=u<0?clamp(Math.floor(P.t/P.tell*4),0,3):u<P.active?3:clamp(3-Math.floor((u-P.active)/P.recover*4),0,3),hit=Math.max(b.flash||0,...b.parts.map(p=>p.flash||0))>0;d124Blit(a.bank+'-'+level+(hit?'-hit':''),D124.reduced?2:Math.floor(P.t*24)%8,at.x,at.y);}
ph82Inside=function(a,at,x,y){if(!D124.base.phInside.apply(this,arguments))return false;if(!ph82Full(boss))return true;const q=ph82Pose(boss);return !d124Blocked(D124_ART.phoenix[q.phase+'_'+q.f],at,x,y);};
// Replace the previous thin concentric rings while retaining the native PH83
// charge/copy/return director and its finite cleanup.
const d124WindBank=ph83Bank;ph83Bank=function(name,f,x,y){const m=/^wind_(rear|front)_([0-4])$/.exec(name);if(m){const phase=ph83Own(boss)?Math.floor(ph21State(boss).action?.wind||0):f;return d124Blit('wind-'+m[2]+'-'+m[1],D124.reduced?2:phase%8,x,y);}if(name==='wind_out')return d124Blit('wind-out',f,x,y);return d124WindBank.apply(this,arguments);};
function d124Pulse(P){const u=P.t-P.tell;if(u<0)return{phase:'charge',progress:P.t/P.tell,index:0,local:0};if(u>=P.active)return{phase:'recover',progress:clamp((u-P.active)/P.recover,0,1),index:P.pulses-1,local:u-P.active};const period=P.burst+P.gap,index=Math.min(P.pulses-1,Math.floor(u/period)),local=u-index*period;return local<P.burst?{phase:'fire',index,local}:{phase:'gap',index,local:local-P.burst,progress:(local-P.burst)/P.gap};}
nb80Beam=function(P){if(!P?._d124Eye)return D124.base.beam.apply(this,arguments);const q=d124Pulse(P);return D124.base.beam({...P,t:P.tell+q.local,widthStep:Math.min(5,Math.floor(q.local/.055))});};
function d124Finish(b,P){const N=b._r30.v18;N.attack=null;b._r30.attack=null;b._r30.cd=.40;N._d124Completed=(N._d124Completed||0)+1;j3State(b).attacks++;N._d124Goal={x:clamp(player.x+(N._d124Completed%2?78:-78),camLeftX()+130,camRightX()-130),y:viewTopY()+208+Math.sin(N._d124Completed)*12};j3Save(b);d124Log('attack-complete',b,{type:P.type});}
function d124StormPlan(b,P,d){const N=b._r30.v18,count=d===0?2:3,volleys=d===0?2:3,L=camLeftX(),width=viewW()/4;let safe=clamp(Math.floor((player.x-L)/width),0,3),dir=(N._d124Completed||0)%2?1:-1;P._d124Storm=true;P.tell=[1.5,1.4,1.3][d];P.stride=1.45;P.recover=.55;P.active=(volleys-1)*P.stride+.64;P.volleys=[];P.targets=[];
 for(let v=0;v<volleys;v++){if(v){if(safe+dir<0||safe+dir>3)dir=-dir;safe+=dir;}const group={index:v,safe,safeX:L+(safe+.5)*width,warn:v*P.stride,strike:v*P.stride+P.tell,fired:false};P.volleys.push(group);const cells=[0,1,2,3].filter(i=>i!==safe);for(const i of cells.slice(0,count))P.targets.push({x:L+(i+.5)*width,y:VH-8,volley:v,at:group.strike-P.tell,released:false});}
 d124Log('storm-committed',b,{volleys:P.volleys.map(q=>({...q})),targets:P.targets.map(q=>({...q}))});}
nb23Start=function(b,type){if(!nb23Own(b))return D124.base.start.apply(this,arguments);const N=b._r30.v18;if(!type){type=D124.book[(N._d124Seq||0)%D124.book.length];N._d124Seq=(N._d124Seq||0)+1;}const out=D124.base.start.call(this,b,type),P=N.attack,d=Math.min(2,v18Diff());if(!P)return out;
 if(type==='eyeExpansion'){P._d124Eye=true;P.tell=[.95,.85,.75][d];P.pulses=d===0?2:3;P.burst=[.39,.36,.33][d];P.gap=[.24,.22,.20][d];P.active=P.pulses*P.burst+(P.pulses-1)*P.gap;P.recover=.38;P._lastPulse=-1;d124Log('eye-volley',b,{pulses:P.pulses,tell:P.tell});}
 if(type==='depthLock'||type==='halfMoon'||type==='opticBlitz'||type==='omega')archonStart(b,P,d);
 if(type==='codeGeysers')d124StormPlan(b,P,d);
 if(type==='cloudAegis')d124Log('shield-charge',b,{shield:P.maxShield});return out;};
nb23Float=function(b){if(!nb23Own(b))return D124.base.float.apply(this,arguments);const N=b._r30.v18,dt=N._d124Dt||1/60,goal=N._d124Goal||N.home;b.x+=clamp(goal.x-b.x,-175*dt,175*dt);b.y+=clamp((goal.y+Math.sin(N.brainAge*2)*9)-b.y,-70*dt,70*dt);};
nb23AttackTick=function(b,dt){const N=b._r30.v18,P=N.attack;if(P?._archon)return archonTick(b,P,dt);if(!P?._d124Eye&&!P?._d124Storm){const old=N.attack,out=D124.base.tick.apply(this,arguments);if(old&&!N.attack)N._d124Completed=(N._d124Completed||0)+1;return out;}P.t+=dt;
 if(P._d124Eye){const q=d124Pulse(P);b.x=P.origin.x;b.y=P.origin.y;P.eyes=nb23Eyes(b);P.warningEyes=P.eyes.map(v=>({...v}));if(q.phase==='charge'||q.phase==='gap')combatWarningTick(b,'d124-eye-'+N.seq+'-'+q.index,q.phase==='charge'?P.t:q.local,q.phase==='charge'?P.tell:P.gap);
  if(q.phase==='fire'){if(P._lastPulse!==q.index){P._lastPulse=q.index;r30Sound('combatBeam0927');d124Log('eye-pulse',b,{pulse:q.index,eyes:P.eyes});}const beam=nb80Beam(P).a;for(const eye of P.eyes)for(const seat of seatList())withSeat(seat,()=>{if(player.dead||player.out||player.invuln>0)return;if([[0,0],[-4,0],[4,0],[0,-4],[0,4]].some(([x,y])=>nb80Inside(beam,eye,player.x+x,player.y+y)))playerHit('Neural Archon pulsed eye laser');});}
 }else{nb23Float(b);for(const group of P.volleys){const age=P.t-group.strike;if(P.t>=group.warn&&age<0)combatWarningTick(b,'d124-storm-'+N.seq+'-'+group.index,P.t-group.warn,P.tell);if(age>=0&&!group.fired){group.fired=true;NB81.audioOwner=b;combatAudio0927(b,CF48.key,.15);d124Log('lightning-volley',b,{volley:group.index,safeX:group.safeX});}
   if(age>=.16&&age<.50){const f=D124.reduced?3:Math.min(7,Math.floor(age/.08)),a=D124_ART.banks.bolt[f];for(const target of P.targets.filter(q=>q.volley===group.index))for(const seat of seatList())withSeat(seat,()=>{if(player.dead||player.out||player.invuln>0)return;if([[0,0],[-4,0],[4,0],[0,-4],[0,4]].some(([x,y])=>d124Inside(a,target,player.x+x,player.y+y)))playerHit('Neural Archon lightning volley');});}}
 }
 if(P.t>=P.tell+P.active+P.recover)d124Finish(b,P);};
r30Tick=function(b,dt){if(!nb23Own(b)||b._r30.mode!=='fight')return D124.base.rTick.apply(this,arguments);dt=clamp(dt||0,0,.05);const S=b._r30,N=S.v18,J=j3State(b);N._d124Dt=dt;j3Timers(b,dt);N.age+=dt;N.brainAge+=dt;const Q=v17Clock(b);Q.t+=dt;Q.transition+=dt;Q.combat+=dt;dr5TalkTick(b,dt);b.enter=b._noHit=false;if(N.attack)nb23AttackTick(b,dt);else{nb23Float(b);S.cd-=dt;if(S.cd<=0){if((N._d124Completed||0)>=6&&V18.forms.filter(i=>J.hp[i]>0).length>1){j3Save(b);return j3Morph(b,'home');}nb23Start(b);}}b._drawY=b.y;j3Save(b);};
function d124DrawEye(b,P){const q=d124Pulse(P);if(q.phase==='charge'||q.phase==='gap'){const k=q.progress,col=k<.4?'green':k<.74?'yellow':'red';for(const eye of nb23Eyes(b))nb80Blit('warning_'+col,0,eye.x,eye.y);}nb80Body(b);
 if(q.phase==='fire'){
  d124EyeFill(b,3);const beam=nb80Beam(P);
  for(const eye of nb23Eyes(b))archonPulse(eye,beam);
  return;
 }
 if((q.phase==='gap'||q.phase==='recover')&&q.local<.20)for(const eye of nb23Eyes(b))nb80Blit('recover',Math.min(15,Math.floor(q.local/.20*16)),eye.x,eye.y);
 const level=q.phase==='charge'?clamp(Math.floor(q.progress*4),0,3):q.phase==='recover'?Math.max(0,2-Math.floor(q.progress*3)):1;d124EyeFill(b,level);}
function d124DrawStorm(b,P){for(const group of P.volleys){const age=P.t-group.strike;if(P.t>=group.warn&&age<0){const k=clamp((P.t-group.warn)/P.tell,0,1),col=k<.4?0:k<.75?1:2,f=col*8+Math.min(7,Math.floor(k*8));for(const q of P.targets.filter(t=>t.volley===group.index))d124Blit('mark',f,q.x,VH-32);}if(age>=0&&age<.64){const f=D124.reduced?3:Math.min(7,Math.floor(age/.08));for(const q of P.targets.filter(t=>t.volley===group.index))d124Blit('bolt',f,q.x,q.y);}}
 nb81Body(b);if(P.t<P.tell)rd72Blit('asterisk',Math.floor(P.t*9)%2,b.x,Math.min(VH-96,b.y+155));}
function d124ShieldPhase(P){const u=P.t-P.tell;if(u<-.25)return null;if(u<.25)return{bank:'deploy',f:clamp(Math.floor((u+.25)/.5*8),0,7)};if(P.shield>0&&u<P.active)return{bank:'loop',f:D124.reduced?2:Math.floor(u*16)%8};const t=P.shield<=0?P.t-(P.brokenAt||P.t):u-P.active;return t<.5?{bank:'break',f:Math.min(7,Math.floor(t/.5*8))}:null;}
function d124DrawShield(b,P){const q=d124ShieldPhase(P);if(q)d124Blit('shield-'+q.bank+'-rear',q.f,b.x,b.y);nb23Body(b);if(q)d124Blit('shield-'+q.bank+'-front',q.f,b.x,b.y);}
r30DrawBoss=function(b){if(nb23Own(b)&&b._r30.mode==='fight'){const P=b._r30.v18.attack;if(P?._archon)return archonDraw(b,P);if(P?._d124Eye)return d124DrawEye(b,P);if(P?._d124Storm)return d124DrawStorm(b,P);if(P?.type==='cloudAegis')return d124DrawShield(b,P);}const out=D124.base.draw.apply(this,arguments);if(ph82Full(b))d124PhoenixFill(b);return out;};
v18Enter=function(b,n,form){const out=D124.base.enter.apply(this,arguments);if(n===2&&form===6){const N=b._r30.v18;N._d124Seq=0;N._d124Completed=0;N._d124Goal=null;}return out;};
v18Clear=function(b){if(nb23Own(b)){const N=b._r30.v18;if(N.attack?._d124Storm)Snd.stopCue(CF48.key);N._d124Goal=null;}return D124.base.clear.apply(this,arguments);};
globalThis.BOF_DRACODIA_ENERGY_1110=D124;
