'use strict';
/* stage8_chaos_1210 (S8C10): Stage 8 demonic Chronos palette, purple rage, Neural Archon sweeping
   eye passes, morph pulse and orbiting Dracodia clouds. window.S8C10_OFF=1 disables. */
(function(){
if(typeof RD74_ART==='undefined'||typeof NB23_ART==='undefined')return;
const OFF=()=>!!window.S8C10_OFF;
const DIR='assets/game/shared/combat/dracodia_chronos_1210/';
// 1. demonic palette: repoint every non-hit Chronos copy bank/effect (hit silhouettes stay authored)
const S8C={passes:0,morphs:0,clouds:0};window.S8C10=S8C;
const orig={};
for(const a of [...Object.values(RD74_ART.banks),...Object.values(RD74_ART.effects)]){const path=a&&(a.path||XART._src[a.key]);if(typeof path!=='string'||!a.key||!path.includes('dracodia_chronos_1030/'))continue;if(path.endsWith('wave_purple.webp'))continue;orig[a.key]=path;}
// 1211: the rage also draws through later owners' banks/effects in three other folders (the purple copies are
// built offline by the same builder). Those folders are shared with other stages, so they swap ONLY on Stage 8.
const SHARED={draconus_cinematic_rage_1113:f=>!/_(regular|chrome|hit)\.webp$/.test(f),boss_animation_1109:f=>/_red\.webp$/.test(f),dracodia_ball_1109:f=>/_red\.webp$/.test(f)};
const origShared={};
for(const k in XART._src){const path=XART._src[k];if(typeof path!=='string')continue;const m=path.match(/combat\/(draconus_cinematic_rage_1113|boss_animation_1109|dracodia_ball_1109)\/([^/?]+)$/);if(m&&SHARED[m[1]](m[2]))origShared[k]={path,want:DIR+m[1]+'/'+m[2]};}
function s8cSet(k,want){if(XART._src[k]!==want){XART._src[k]=want;if(XART.img)delete XART.img[k];if(XART._cells)delete XART._cells[k];}}
function s8cApplyArt(stage){if(stage===undefined)stage=typeof run!=='undefined'&&run?run.stage:0;const on8=!OFF()&&stage===8;
 for(const k in orig)s8cSet(k,OFF()?orig[k]:DIR+String(orig[k]).split('/').pop());
 for(const k in origShared)s8cSet(k,on8?origShared[k].want:origShared[k].path);S8C.applied=on8;}
s8cApplyArt();
if(typeof stageLoadBegin==='function'){const base=stageLoadBegin;stageLoadBegin=function(n){s8cApplyArt(n);return base.apply(this,arguments);};}
if(typeof drawBG==='function'){const base=drawBG;drawBG=function(){const on8=!OFF()&&run&&run.stage===8;if(on8!==S8C.applied)s8cApplyArt();return base.apply(this,arguments);};}
// rage is purple: impact explosions and the red wave pick the purple family

if(typeof rd74Impact==='function'){const base=rd74Impact;rd74Impact=function(b,A,i){const ex=explode;if(!OFF())explode=(x,y,r,c)=>ex(x,y,r,c==='red'?'purple':c);try{return base.apply(this,arguments);}finally{explode=ex;}};}
// 2. Neural Archon: sweeping eye pass during eyeExpansion
const DIFFK=()=>Math.min(2,typeof v18Diff==='function'?v18Diff():1);
if(typeof nb23AttackTick==='function'){const base=nb23AttackTick;nb23AttackTick=function(b,dt){const N=b._r30&&b._r30.v18,P=N&&N.attack;
 if(!OFF()&&P&&P.type==='eyeExpansion'&&P.origin){if(!P._s8){P._s8=true;const L=camLeftX()+110,R=camRightX()-110,left=player.x>(L+R)/2;const reach=[.32,.42,.52][DIFFK()];P._s8a=left?L:R;P._s8b=left?L+(R-L)*reach:R-(R-L)*reach;P._s8o=P.origin.x;S8C.passes++;}
  const u=P.t-P.tell,k=u<0?0:clamp(u/Math.max(.1,P.active),0,1);P.origin.x=lerp(P._s8a,P._s8b,k*k*(3-2*k));}
 return base.apply(this,arguments);};}
// warning: draw the far end of the committed sweep too, so the full burned band is telegraphed
if(typeof nb23Warnings==='function'){const base=nb23Warnings;nb23Warnings=function(b,P){base.apply(this,arguments);if(OFF()||P.type!=='eyeExpansion'||!P._s8||P.t>=P.tell)return;const c=P.t/P.tell<.4?'green':P.t/P.tell<.74?'yellow':'red',dx=P._s8b-b.x;for(const e of nb23Eyes(b))nb23Blit(nb23Cell('warn_laser_'+c),e.x+dx,e.y);};}
// 3. morph pulse (frame-stepped scale-up) and orbiting clouds
if(typeof nb23Body==='function'){const base=nb23Body;nb23Body=function(b){if(OFF())return base.apply(this,arguments);const N=b._r30&&b._r30.v18,age=N?N.brainAge||0:0;
 const P=N&&N.attack,cyc=age%9,step=(!P&&cyc>7)?Math.floor((cyc-7)/2*6)/6:0,s=1+Math.sin(step*Math.PI)*.22;
 const back=[],front=[];if(NB23_ART.banks.cloud){const n=5;for(let i=0;i<n;i++){const a=age*1.4+i*TAU/n,y=Math.sin(a)*34;(y<0?back:front).push({x:b.x+Math.cos(a)*165,y:b.y+y*1.3,f:(Math.floor(age*12)+i*2)%NB23_ART.banks.cloud.length});}}
 // the cloud cells are dark violet: on the dark stage-8 void they vanished at .5 scale (measured on a live frame),
 // so draw them larger and add a second additive pass of the same cell so they read as charged storm clouds
 const cloud=(q,front)=>{ctx.save();ctx.translate(q.x,q.y);ctx.scale(.62,.62);ctx.globalAlpha=front?.72:1;nb23Blit(NB23_ART.banks.cloud[q.f],0,0);ctx.globalCompositeOperation='lighter';ctx.globalAlpha=front?.32:.55;nb23Blit(NB23_ART.banks.cloud[q.f],0,0);ctx.restore();S8C.clouds++;};
 back.forEach(q=>cloud(q,false));let r;if(s!==1){S8C.morphs++;ctx.save();ctx.translate(b.x,b.y);ctx.scale(s,s);ctx.translate(-b.x,-b.y);r=base.apply(this,arguments);ctx.restore();}else r=base.apply(this,arguments);front.forEach(q=>cloud(q,true));return r;};}
// float: livelier floating bob between attacks
if(typeof nb23Float==='function'){const base=nb23Float;nb23Float=function(b){base.apply(this,arguments);if(OFF())return;const t=b._r30.v18.brainAge;const N=b._r30.v18,ox=Math.sin(t*2.3)*22,oy=Math.sin(t*3.1)*7;
 // the base float (D124) eases b toward a goal incrementally, so a per-frame += of a sine INTEGRATES and drifts the brain
 // down the screen; apply only the change in offset, and keep it in the upper part of the field
 b.x=clamp(b.x+ox-(N._s8ox||0),camLeftX()+125,camRightX()-125);b.y=clamp(b.y+oy-(N._s8oy||0),viewTopY()+150,viewTopY()+250);N._s8ox=ox;N._s8oy=oy;};}

// the rage is purple now, so its lines and nameplate say so
if(typeof rd74Say==='function'){const base=rd74Say;rd74Say=function(b,text){if(!OFF()&&typeof text==='string')arguments[1]=text.replace('CRIMSON RAGE','VIOLET RAGE');return base.apply(this,arguments);};}
// 4. furious purple rage: the crimson-code rage recovers between attacks faster (Normal<Hard<Furious)
if(typeof v19NativeTick==='function'&&typeof rd74Own==='function'){const base=v19NativeTick;v19NativeTick=function(b,dt){const r=base.apply(this,arguments);
 if(!OFF()&&rd74Own(b)&&!b.dead){const Q=hb20State(b);if(Q&&Q.rage&&typeof b.name==='string'&&b.name.includes('CRIMSON CODE RAGE'))b.name=b.name.replace('CRIMSON','VIOLET');if(Q&&Q.speech&&typeof Q.speech.text==='string'&&Q.speech.text.includes('CRIMSON'))Q.speech.text=Q.speech.text.replace(/CRIMSON/g,'VIOLET');S8C.rageTicks=(S8C.rageTicks||0)+(Q&&Q.rage?1:0);if(Q&&Q.rage&&Q.rf1110&&run.stage===8)s8cRageFury(b,Q.rf1110,clamp(dt,0,.05));if(Q&&Q.rage&&!Q.action&&Q.cool>0){Q.cool=Math.max(0,Q.cool-clamp(dt,0,.05)*[.5,.9,1.4][DIFFK()]);S8C.rageFast=(S8C.rageFast||0)+1;}}
 if(!OFF()&&typeof ph83Own==='function'&&ph83Own(b))s8cPhoenix(b,clamp(dt,0,.05));return r;};}
// 4b. why 4 never fired: the rage is driven by rage_palm_1110's own cycle (Q.rf1110, action 'rf1110_rage', duration 999),
// so Q.cool>0 with no action never happens while raging. Push that cycle instead: recoveries and repositioning run
// faster, and Hard/Furious add one extra fully re-warned palm group per volley. Warning phases are never shortened.
function s8cRageFury(b,R,dt){const k=[.6,1.1,1.7][DIFFK()];
 if(['kame_recover','volley_recover','recover'].includes(R.phase)){R.t+=dt*k;S8C.rageFast=(S8C.rageFast||0)+1;}
 else if(['kame_strafe'].includes(R.phase))R.t+=dt*k*.6;
 const V=R.volley;if(R.phase==='volley_fire'&&V&&DIFFK()>0){const iv=diffKey==='furious'?.13:.16;
  if(V.group===2&&!V._s8x&&R.t>=iv*6+.17){V._s8x=true;V.group=1;S8C.rageExtra=(S8C.rageExtra||0)+1;}}}
// 5. fierce phoenix: between corner rushes, a warned TALON DIVE down the player's column, then a warned FIRE WING SWEEP
function s8cPhoenix(b,dt){const Q=ph21State(b),P=Q&&Q.action;if(!P||!P._ph83)return;
 if(P.phase!=='idle'){if(P.phase==='recede')P._s8=null;return;}
 const R=DIFFK(),tell=[1.15,.95,.8][R];let A=P._s8;
 if(A===undefined||A===null&&P.t<.05){A=P._s8={step:'dive',t:0,x:clamp(player.x,camLeftX()+60,camRightX()-60),from:{x:b.x,y:b.y},hit:false,fired:false};S8C.dives=(S8C.dives||0)+1;}
 if(!A||A.step==='done')return;
 P.t=0;A.t+=dt;const top=viewTopY();
 if(A.step==='dive'){const lane=A.x;
  if(A.t<tell){b.x=lerp(A.from.x,lane,clamp(A.t/tell,0,1));b.y=lerp(A.from.y,top+110,clamp(A.t/tell,0,1));ph83Pose(P,'charge_'+(1+Math.min(4,Math.floor(A.t/tell*4))),Math.floor(A.t*16)%16);combatWarningTick(b,'s8c-dive-'+P.serial,A.t,tell);}
  else{const u=A.t-tell,D=[.55,.48,.42][R];if(u<D){const k=u/D;b.x=lane;b.y=lerp(top+110,VH-70,k*k);ph83Pose(P,'cruise',4);b._noHit=false;
     if(!A.hit&&player&&!player.dead&&Math.abs(player.x-lane)<34&&Math.abs(player.y-b.y)<44){A.hit=true;if(typeof playerHit==='function')playerHit();}
     if(!A.snd){A.snd=true;Snd.play('hammerLeap',.7);}}
   else if(u<D+.75){const k=(u-D)/.75;b.x=lane;b.y=lerp(VH-70,top+150,k*k*(3-2*k));ph83Pose(P,'cruise',12);}
   else{A.step='sweep';A.t=0;A.side=player.x<b.x?1:-1;}}}
 else if(A.step==='sweep'){const T=[1.0,.85,.72][R],n=[5,7,9][R],gap=A.gapI??(A.gapI=1+Math.floor(Math.random()*(n-2)));
  ph83Pose(P,'charge_'+(1+Math.min(4,Math.floor(A.t/T*4))),Math.floor(A.t*20)%16);combatWarningTick(b,'s8c-sweep-'+P.serial,Math.min(A.t,T),T);
  if(A.t>=T&&!A.fired){A.fired=true;S8C.sweeps=(S8C.sweeps||0)+1;Snd.play('combatEnergy0927',.55);for(const s of [-1,1])for(let i=0;i<n;i++){if(i===gap)continue;const a=s8cSweepAngle(i,n,s);fztShot(b,b.x+s*70,b.y+10,a,[270,310,350][R],24);const q=eBullets.at(-1);if(q){q._ph20Feather=true;q._ph20Owner=b;q._ph21Owner=b;}}}
  if(A.t>=T+.5)A.step='done';}}
function s8cSweepAngle(i,n,s){return s*(.08+i/(n-1)*1.05);} // a=0 is straight down, wings fan outward
function s8cLanes(b){const Q=ph21State(b),P=Q&&Q.action,A=P&&P._s8;if(!A||A.step==='done')return;const R=DIFFK(),tell=[1.15,.95,.8][R],top=viewTopY();
 if(A.step==='dive'&&A.t<tell)combatWarningDraw(b,{x:A.x,y:top+110,ex:A.x,ey:VH,width:62,progress:A.t/tell,fieldOnly:true});
 if(A.step==='sweep'&&!A.fired){const T=[1.0,.85,.72][R],n=[5,7,9][R];for(const s of [-1,1])for(let i=0;i<n;i++){if(i===A.gapI)continue;const a=s8cSweepAngle(i,n,s)+Math.PI/2,x=b.x+s*70,y=b.y+10;combatWarningDraw(b,{x,y,ex:x+Math.cos(a)*700,ey:y+Math.sin(a)*700,width:16,progress:A.t/T,fieldOnly:true});}}}
// drawn from the phoenix's own warning pass, so the lanes sit behind its body
if(typeof ph83Warnings==='function'){const base=ph83Warnings;ph83Warnings=function(b,P){base.apply(this,arguments);if(!OFF())s8cLanes(b);};}
})();
