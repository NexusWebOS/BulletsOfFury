'use strict';
/* stage8_chaos_1210 (S8C10): Stage 8 demonic Chronos palette, purple rage, Neural Archon sweeping
   eye passes, morph pulse and orbiting Dracodia clouds. window.S8C10_OFF=1 disables. */
(function(){
if(typeof RD74_ART==='undefined'||typeof NB23_ART==='undefined')return;
const OFF=()=>!!window.S8C10_OFF;
const DIFFK=()=>Math.min(2,typeof v18Diff==='function'?v18Diff():1);
const DIR='assets/game/shared/combat/dracodia_chronos_1210/';
// 1. demonic palette: repoint every non-hit Chronos copy bank/effect (hit silhouettes stay authored)
const S8C={passes:0,morphs:0,clouds:0};window.S8C10=S8C;
const orig={};
for(const a of [...Object.values(RD74_ART.banks),...Object.values(RD74_ART.effects)]){const path=a&&(a.path||XART._src[a.key]);if(typeof path!=='string'||!a.key||!path.includes('dracodia_chronos_1030/'))continue;if(path.endsWith('wave_purple.webp'))continue;orig[a.key]=path;}
// 1211: the Stage 8 copy also draws through later owners' banks in other folders - the regular/chromium body and hammer
// attacks (draconus_cinematic_rage_1113 center_*, three_way/heavy/whole hammers, boss_restore_1112 sides, the corrupt ball),
// the arsenal (boss_ship_forms_1111 draconus-*, draconus_modular_1111), the rage (drac_* palms/charge, fx_red_lightning) and
// the Stage 5 rage rings/HP bar. Demon copies (regular+chrome -> crimson/iron, red/rage -> violet) are built offline by
// _BUILD_SOURCE/build_s8_chaos_palette_1210.py with the SAME folder -> file rules as S8C_FAMILIES (keep them in sync).
// Those folders are shared with other stages (Stage 5 Chronos), so they swap ONLY on Stage 8. Hit/gunhit banks stay authored.
const NOHIT=f=>!/_(hit|gunhit)\.webp$/.test(f);
const S8C_FAMILIES={draconus_cinematic_rage_1113:f=>true,boss_animation_1109:f=>/_red\.webp$/.test(f),dracodia_ball_1109:f=>/^corrupt-/.test(f),
 three_way_hammer_1111:f=>/^corrupt-/.test(f),heavy_hammer_1111:f=>/^corrupt-/.test(f),whole_hammer_1110:f=>/^corrupt-/.test(f),boss_restore_1112:f=>/^corrupt-/.test(f),
 boss_ship_forms_1111:f=>/^(draconus-|icon-)/.test(f),draconus_modular_1111:f=>true,rage_palm_1110:f=>/^(drac_|fx_red_)/.test(f)};
const S8C_STAGE5=/levels\/stage_05\/boss\/chronos_rage_presentation_1026\/(small_rings|large_rings|rage_health_bar)\.png$/;
const origShared={};
for(const k in XART._src){const path=XART._src[k];if(typeof path!=='string')continue;const clean=path.replace(/\?.*$/,'');
 const m=clean.match(/combat\/([^/]+)\/([^/]+\.webp)$/);if(m&&S8C_FAMILIES[m[1]]&&NOHIT(m[2])&&S8C_FAMILIES[m[1]](m[2])){origShared[k]={path,want:DIR+m[1]+'/'+m[2]};continue;}
 const q=clean.match(S8C_STAGE5);if(q)origShared[k]={path,want:DIR+'stage5/'+q[1]+'.png'};}
S8C.sharedKeys=Object.keys(origShared).length;
// 1211 cache fix: the old code deleted XART._cells[k], which does not exist - cut atlas cells live in game.js's private
// _genCells. XART.releaseRoots(keys) is the supported invalidation: it drops the decoded image for that path and every
// cell cut from that root, so the next draw re-cuts from the newly pointed sheet. Called BEFORE the path changes.
const s8cNorm=p=>typeof bofAssetPath==='function'?bofAssetPath(p):p;
function s8cApplyArt(stage){if(stage===undefined)stage=typeof run!=='undefined'&&run?run.stage:0;const on8=!OFF()&&stage===8,stale=[],next={};
 for(const k in orig)next[k]=OFF()?orig[k]:DIR+String(orig[k]).split('/').pop();
 for(const k in origShared)next[k]=on8?origShared[k].want:origShared[k].path;
 for(const k in next)if(XART._src[k]!==s8cNorm(next[k]))stale.push(k);
 if(stale.length){if(typeof XART.releaseRoots==='function')XART.releaseRoots(stale);else for(const k of stale)if(XART.img)delete XART.img[k];
  for(const k of stale)XART._src[k]=next[k];
  // the enemy-HUD frame cache holds canvases cut from the rage bar sheet
  if(typeof EH7!=='undefined'&&EH7.cache)EH7.cache.clear();S8C.swaps=(S8C.swaps||0)+stale.length;}
 S8C.applied=on8;}
s8cApplyArt();
if(typeof stageLoadBegin==='function'){const base=stageLoadBegin;stageLoadBegin=function(n){s8cApplyArt(n);return base.apply(this,arguments);};}
if(typeof drawBG==='function'){const base=drawBG;drawBG=function(){const on8=!OFF()&&run&&run.stage===8;if(on8!==S8C.applied)s8cApplyArt();return base.apply(this,arguments);};}
// rage is purple: impact explosions and the red wave pick the purple family

if(typeof rd74Impact==='function'){const base=rd74Impact;rd74Impact=function(b,A,i){const ex=explode;if(!OFF())explode=(x,y,r,c)=>ex(x,y,r,c==='red'?'purple':c);try{return base.apply(this,arguments);}finally{explode=ex;}};}
// 2. Neural Archon: sweeping eye pass during eyeExpansion.
// 1211 rework (measured in Edge): the brain used to SNAP 133-208 px at tell start, swept only 32-52% of the width from the
// far edge so the player was never crossed, the far-end telegraph sat in nb23Warnings (D124 never calls it), clouds/pulse
// lived only in nb23Body (D124 draws eye volleys with nb80Body and storms with nb81Body), the float offset went stale over
// attacks, the 1.22x morph pulse left the hit mask at 1x, and the clamp (camLeft+110) let the 240 px body clip the edge.
function s8cBrainExt(){if(S8C._ext)return S8C._ext;let hw=0,top=0;for(const n of ['brain','charge','focus'])for(const a of NB23_ART.banks[n]||[]){const q=a.bounds;if(!q)continue;hw=Math.max(hw,a.pivot[0]-q[0],q[2]-a.pivot[0]);top=Math.max(top,a.pivot[1]-q[1]);}
 return S8C._ext={hw:(Math.ceil(hw)||124)+4,top:(Math.ceil(top)||110)+4};}
// centre range that keeps the whole body inside the camera (and the top of the brain below the boss bar band)
function s8cXRange(){const e=s8cBrainExt(),L=camLeftX()+e.hw,R=camRightX()-e.hw;return L<=R?[L,R]:[(L+R)/2,(L+R)/2];}
function s8cYRange(){const e=s8cBrainExt(),t=viewTopY();return[t+Math.max(150,e.top),t+250];}
const s8cSmooth=k=>k*k*(3-2*k);
function s8cBrain(b){return typeof nb23Own==='function'&&nb23Own(b)&&b._r30&&b._r30.mode==='fight';}
function s8cEyeDx(b){const ex=nb23Eyes(b).map(e=>e.x-b.x);return ex.length?[Math.min(...ex),Math.max(...ex)]:[0,0];}
function s8cBeamHalf(){const r=typeof NB80_ART!=='undefined'&&NB80_ART.banks.beam_5;return r&&r[0]?Math.ceil(r[0].w/2):24;}
if(typeof nb23AttackTick==='function'){const base=nb23AttackTick;nb23AttackTick=function(b,dt){const N=b._r30&&b._r30.v18,P=N&&N.attack;
 if(!OFF()&&P&&P.type==='eyeExpansion'&&P.origin&&s8cBrain(b)){
  if(!P._s8){P._s8=true;const[L,R]=s8cXRange(),[T,Bt]=s8cYRange(),px=clamp(player.x,L,R),dir=px>=(L+R)/2?1:-1,[e0,e1]=s8cEyeDx(b),half=s8cBeamHalf();
   // start on the far side from the pilot, sweep THROUGH the pilot's column and on past it by a beam-and-a-half
   const reach=[1.2,1.6,2.0][DIFFK()]*half+(dir>0?-e0:e1);
   P._s8a=dir>0?L:R;P._s8b=clamp(px+dir*reach,L,R);P._s8from={x:b.x,y:b.y};P._s8y=clamp(b.y,T,Bt);P._s8dir=dir;P._s8cam=camLeftX();S8C.passes++;
   S8C.lastPass={from:Math.round(b.x),a:Math.round(P._s8a),b:Math.round(P._s8b),px:Math.round(player.x),L:Math.round(L),R:Math.round(R)};}
  // 1211: the camera pans with the pilot; keep the planned pass in camera space so it still crosses the pilot's column
  {const sh=camLeftX()-P._s8cam;if(sh){P._s8a+=sh;P._s8b+=sh;P._s8from.x+=sh;P._s8cam+=sh;}}
  // the tell EASES the brain from wherever it floats to the sweep start (no snap), then the active window sweeps
  const u=P.t-P.tell;if(u<0){const e=s8cSmooth(clamp(P.t/Math.max(.05,P.tell),0,1));P.origin.x=lerp(P._s8from.x,P._s8a,e);P.origin.y=lerp(P._s8from.y,P._s8y,e);}
  else{P.origin.x=lerp(P._s8a,P._s8b,s8cSmooth(clamp(u/Math.max(.1,P.active),0,1)));P.origin.y=P._s8y;}}
 const r=base.apply(this,arguments);
 // the float offset is not integrated while an eye volley holds the brain; forget it so the next float cannot jump
 if(N&&P&&!N.attack){N._s8ox=N._s8oy=undefined;}
 return r;};}
// full-path telegraph: the whole band the eyes will still burn, in the shared green/yellow/red FOV, under the body
function s8cSweepWarn(b,P){if(typeof d124Pulse!=='function'||!P._d124Eye)return;const q=d124Pulse(P);if(q.phase!=='charge'&&q.phase!=='gap')return;
 const prog=q.phase==='charge'?clamp(P.t/P.tell,0,1):clamp(q.progress,0,1),u=P.t-P.tell,cur=q.phase==='charge'?P._s8a:lerp(P._s8a,P._s8b,s8cSmooth(clamp(u/Math.max(.1,P.active),0,1)));
 // one lane per eye at every beam-width step from the current sweep position to the far end (the l23 cone's base is
 // 2x its lane, so lane=half makes the base one beam wide where the pilot flies); the two ends draw at full strength
 const half=s8cBeamHalf(),eyes=nb23Eyes(b),by=q.phase==='charge'?P._s8y:b.y,n=Math.max(2,Math.ceil(Math.abs(P._s8b-cur)/half)+1);
 for(let i=0;i<n;i++){const cx=lerp(cur,P._s8b,i/(n-1)),end=i===0||i===n-1;for(const e of eyes){const x=cx+(e.x-b.x);combatWarningDraw(b,{x,y:e.y-b.y+by,ex:x,ey:VH,width:half,progress:prog,fieldOnly:true,alpha:end?1:.5});}}
 S8C.sweepWarns=(S8C.sweepWarns||0)+1;}
if(typeof r30DrawBoss==='function'){const base=r30DrawBoss;r30DrawBoss=function(b){if(!OFF()&&s8cBrain(b)){const P=b._r30.v18.attack;if(P&&P._s8)s8cSweepWarn(b,P);}return base.apply(this,arguments);};}
// 3. morph pulse (frame-stepped scale-up) and orbiting clouds, around EVERY brain body draw (nb23/nb80/nb81)
function s8cMorph(b){const N=b._r30&&b._r30.v18;if(!N||N.attack||!s8cBrain(b))return 1;const cyc=(N.brainAge||0)%9;if(cyc<=7)return 1;
 const step=Math.floor((cyc-7)/2*6)/6,s=1+Math.sin(step*Math.PI)*.22,e=s8cBrainExt(),room=Math.min(b.x-camLeftX(),camRightX()-b.x)/e.hw;
 return Math.max(1,Math.min(s,room));} // capped so the scaled art never leaves the view
function s8cBodyWrap(base){return function(b){if(OFF()||S8C._inBody||!s8cBrain(b))return base.apply(this,arguments);S8C._inBody=true;try{
 const N=b._r30.v18,age=N.brainAge||0,s=s8cMorph(b),back=[],front=[],ca=N.attack?.rotation?clamp(N.attack.cloudAlpha??0,0,1):1;
 if(ca>0.01&&NB23_ART.banks.cloud){const n=5;for(let i=0;i<n;i++){const a=age*1.4+i*TAU/n,y=Math.sin(a)*34;(y<0?back:front).push({x:b.x+Math.cos(a)*165,y:b.y+y*1.3,f:(Math.floor(age*12)+i*2)%NB23_ART.banks.cloud.length});}}
 // the cloud cells are dark violet: on the dark stage-8 void they vanished at .5 scale (measured on a live frame),
 // so draw them larger and add a second additive pass of the same cell so they read as charged storm clouds
 const cloud=(q,fr)=>{ctx.save();ctx.translate(q.x,q.y);ctx.scale(.62,.62);ctx.globalAlpha=(fr?.42:.88)*ca;nb23Blit(NB23_ART.banks.cloud[q.f],0,0);ctx.globalCompositeOperation='lighter';ctx.globalAlpha=(fr?.16:.38)*ca;nb23Blit(NB23_ART.banks.cloud[q.f],0,0);ctx.restore();S8C.clouds++;};
 back.forEach(q=>cloud(q,false));archonGlow(b,s);let r;if(s!==1){S8C.morphs++;ctx.save();ctx.translate(b.x,b.y);ctx.scale(s,s);ctx.translate(-b.x,-b.y);r=base.apply(this,arguments);ctx.restore();}else r=base.apply(this,arguments);front.forEach(q=>cloud(q,true));return r;}
 finally{S8C._inBody=false;}};}
if(typeof nb23Body==='function')nb23Body=s8cBodyWrap(nb23Body);
if(typeof nb80Body==='function')nb80Body=s8cBodyWrap(nb80Body);
if(typeof nb81Body==='function')nb81Body=s8cBodyWrap(nb81Body);
// the hit mask follows the morph scale (sample the unscaled mask at the inverse-scaled point)
if(typeof nb23At==='function'){const base=nb23At;nb23At=function(b,x,y){const s=OFF()?1:s8cMorph(b);return s===1?base.apply(this,arguments):base.call(this,b,b.x+(x-b.x)/s,b.y+(y-b.y)/s);};}
// A bounded orbit, approached continuously from the last combat position.
if(typeof nb23Float==='function'){const base=nb23Float;nb23Float=function(b){
 if(OFF()||!s8cBrain(b))return base.apply(this,arguments);
 const N=b._r30.v18,t=N.brainAge*2.45,dt=N._d124Dt||1/60,[L,R]=s8cXRange(),[T,Bt]=s8cYRange();
 const cx=(L+R)/2,cy=(T+Bt)/2;
 b.x=clamp(b.x+clamp(cx+Math.cos(t)*Math.min(84,(R-L)/2)-b.x,-245*dt,245*dt),L,R);
 b.y=clamp(b.y+clamp(cy+Math.sin(t)*40-b.y,-125*dt,125*dt),T,Bt);
};}
Object.assign(S8C,{brainExt:s8cBrainExt,morph:s8cMorph,beamHalf:s8cBeamHalf,xRange:s8cXRange,bodyWrap:s8cBodyWrap}); // QA handles
// a new visit to the brain form starts with a fresh float offset (b._r30.v18 persists across forms)
if(typeof v18Enter==='function'){const base=v18Enter;v18Enter=function(b,n,form){const r=base.apply(this,arguments);if(n===2&&form===6&&b._r30&&b._r30.v18){b._r30.v18._s8ox=b._r30.v18._s8oy=undefined;}return r;};}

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
 if(A===undefined||A===null&&P.t<.05){A=P._s8={step:(ph21Alive(b,'clawL')||ph21Alive(b,'clawR'))?'dive':'sweep',t:0,x:clamp(player.x,camLeftX()+60,camRightX()-60),from:{x:b.x,y:b.y},hit:false,fired:false};S8C.dives=(S8C.dives||0)+1;}
 if(!A||A.step==='done')return;
 P.t=0;A.t+=dt;const top=viewTopY();
 if(A.step==='dive'){const lane=A.x;
  if(A.t<tell){b.x=lerp(A.from.x,lane,clamp(A.t/tell,0,1));b.y=lerp(A.from.y,top+110,clamp(A.t/tell,0,1));ph83Pose(P,'charge_'+(1+Math.min(4,Math.floor(A.t/tell*4))),Math.floor(A.t*16)%16);combatWarningTick(b,'s8c-dive-'+P.serial,A.t,tell);}
  else{const u=A.t-tell,D=[.55,.48,.42][R];if(u<D){const k=u/D;b.x=lane;b.y=lerp(top+110,VH-70,k*k);ph83Pose(P,'cruise',4);b._noHit=false;
     if(!A.hit)for(const seat of seatList())withSeat(seat,()=>{if(!A.hit&&!player.dead&&!player.out&&Math.abs(player.x-lane)<31+(player._hx||8)&&Math.abs(player.y-b.y)<44){A.hit=true;playerHit('Phoenix talon dive');}});
     if(!A.snd){A.snd=true;Snd.play('hammerLeap',.7);}}
   else if(u<D+.75){const k=(u-D)/.75;b.x=lane;b.y=lerp(VH-70,top+150,k*k*(3-2*k));ph83Pose(P,'cruise',12);}
   else{A.step='sweep';A.t=0;A.side=player.x<b.x?1:-1;}}}
 else if(A.step==='sweep'){const T=[1.0,.85,.72][R],n=[5,7,9][R],gap=A.gapI??(A.gapI=1+Math.floor(Math.random()*(n-2)));
  ph83Pose(P,'charge_'+(1+Math.min(4,Math.floor(A.t/T*4))),Math.floor(A.t*20)%16);combatWarningTick(b,'s8c-sweep-'+P.serial,Math.min(A.t,T),T);
  if(A.t>=T&&!A.fired){A.fired=true;S8C.sweeps=(S8C.sweeps||0)+1;Snd.play('combatEnergy0927',.55);for(const s of [-1,1]){if(!s8cWingAlive(b,s))continue;const {x,y}=s8cWingOrigin(b,P,s);for(let i=0;i<n;i++){if(i===gap)continue;const a=s8cSweepAngle(i,n,s);fztShot(b,x,y,a,[270,310,350][R],24);const q=eBullets.at(-1);if(q){q._ph20Feather=true;q._ph20Owner=b;q._ph21Owner=b;}}}}
  if(A.t>=T+.5)A.step='done';}}
/* 1211: a broken wing loses its fan (wingL = s<0, wingR = s>0). */
// (+/-70,-34) stays on the inner wing across all 16 wing beats.
function s8cWingOrigin(b,P,s){return{x:Math.round(b.x)+s*Math.round(70*P.depth),y:Math.round(b.y)-Math.round(34*P.depth)};}
function s8cWingAlive(b,s){const id=s<0?'wingL':'wingR';return typeof ph21Part!=='function'||!ph21Part(b,id)||ph21Alive(b,id);}
function s8cSweepAngle(i,n,s){return -s*(.08+i/(n-1)*1.05);} // a=0 is straight down; fztShot adds +PI/2, so -s makes each wing fan OUTWARD (1211: was crossing)
function s8cLanes(b){const Q=ph21State(b),P=Q&&Q.action,A=P&&P._s8;if(!A||A.step==='done')return;const R=DIFFK(),tell=[1.15,.95,.8][R],top=viewTopY();
 if(A.step==='dive'&&A.t<tell)combatWarningDraw(b,{x:A.x,y:top+110,ex:A.x,ey:VH,width:62,progress:A.t/tell,fieldOnly:true});
 if(A.step==='sweep'&&!A.fired){const T=[1.0,.85,.72][R],n=[5,7,9][R];for(const s of [-1,1]){if(!s8cWingAlive(b,s))continue;const {x,y}=s8cWingOrigin(b,P,s);for(let i=0;i<n;i++){if(i===A.gapI)continue;const a=s8cSweepAngle(i,n,s)+Math.PI/2;combatWarningDraw(b,{x,y,ex:x+Math.cos(a)*700,ey:y+Math.sin(a)*700,width:16,progress:A.t/T,fieldOnly:true});}}}}
// drawn from the phoenix's own warning pass, so the lanes sit behind its body
if(typeof ph83Warnings==='function'){const base=ph83Warnings;ph83Warnings=function(b,P){base.apply(this,arguments);if(!OFF())s8cLanes(b);};}
})();
