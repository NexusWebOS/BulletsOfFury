"use strict";
/* Mike's October 14 playthrough: earned Storm, cold encounters and committed
   attacks. Existing authored plates, modular HP and weapon mounts remain owners. */
const SA14={events:[],base:{init:er26Init,tick:er26Tick,book:er26Book,set:er26Set,
 combat:er26Combat,war:er26WarTick,phase:er28PhaseCheck,draw:mr27Draw,shape:mr27Shape,
 fire:mr27Fire,blit:mr27Blit,over:mr27Over,nodes:stage4ShieldSyncNodes,
 rules:s3kOrdnanceRules,canIntercept:enemyOrdnanceCanIntercept,proof:enemyDefensiveProof,
 strike:s3ThermoStrikeTick,strikeDraw:s3ThermoStrikeDraw,bg:drawBG,
 update:updatePlay,enemy:drawEnemy,flight:air13DrawFlight,begin:beginStage,
 values:ph8Values,load:stageLoadBegin},serial:0};
const SA14_CFG={easy:{warm:1.55,lock:2.10,mg:.18,speed:4.5,waves:3,gap:.48},
 normal:{warm:1.35,lock:1.85,mg:.115,speed:5.2,waves:4,gap:.38},
 hard:{warm:1.18,lock:1.65,mg:.085,speed:5.7,waves:5,gap:.31},
 furious:{warm:1.06,lock:1.48,mg:.065,speed:6.2,waves:6,gap:.26}};
// Independent Warden and escort attacks; warnings commit before release.
const SA14_MINI_CFG={
 easy:{warm:1.45,recover:.95,mg:.16,speed:3.4,rounds:8,waves:1,gap:.60,helpers:1,entry:1.25,tell:.80,helperRounds:6,helperGap:.18,helperSpeed:3.3},
 normal:{warm:1.25,recover:.80,mg:.12,speed:3.8,rounds:12,waves:2,gap:.48,helpers:2,entry:1.15,tell:.70,helperRounds:8,helperGap:.15,helperSpeed:3.7},
 hard:{warm:1.10,recover:.65,mg:.09,speed:4.2,rounds:16,waves:3,gap:.40,helpers:2,entry:1.05,tell:.60,helperRounds:10,helperGap:.12,helperSpeed:4.1},
 furious:{warm:.95,recover:.50,mg:.07,speed:4.6,rounds:20,waves:4,gap:.32,helpers:2,entry:.95,tell:.50,helperRounds:12,helperGap:.10,helperSpeed:4.5}
};
function sa14Mini(b){return run.stage===4&&b?._ship==='olivewarden';}
function sa14MiniCfg(){return SA14_MINI_CFG[diffKey==='insanity'?'furious':diffKey]||SA14_MINI_CFG.normal;}
function sa14Cfg(){return SA14_CFG[diffKey==='insanity'?'furious':diffKey]||SA14_CFG.normal;}
function sa14Owns(b){return sa14Cold(b)||(run.stage===4&&!!b&&['olivewarden','stormsovereign'].includes(b._ship));}
function sa14Storm(b){return run.stage===4&&b?._ship==='stormsovereign';}
function sa14Cold(b){return run.stage===3&&!!b&&['frostcruiser','cryospear'].includes(b._ship);}
function sa14Log(event,b,data={}){SA14.events.push({event,ship:b?._ship,...data});if(SA14.events.length>240)SA14.events.shift();}
function sa14State(b){return b._sa14||(b._sa14={age:0,angle:0,scale:1,depth:false,glow:0,
 lockCd:2.5,escortCd:2.7,escortWave:0,engine:{},rumbleCd:0});}
function sa14Stop(b){if(b?._sa14)window.BOF_CHIP_PASS?.stop(b._sa14.engine);}
function sa14Earned(R){return R?.pilot==='yuri'&&!!(R._earnedUnlocks?.lightningOrb||R._earnedUnlocks?.thunderStorm);}
function sa14YuriSync(){for(const R of [run,...(coopActive()?[run2]:[])])if(sa14Earned(R)){
 R._thunderStormUnlocked=true;R._chainLightningLevel=Math.max(2,R._chainLightningLevel||1);
}}
beginStage=function(){for(const b of [boss,subBoss])sa14Stop(b);
 const result=SA14.base.begin.apply(this,arguments);sa14YuriSync();return result;};
ph8Values=function(){const q=SA14.base.values.apply(this,arguments);
 if(q.pilot==='yuri'&&run._thunderStormUnlocked)q.name=/MK II/.test(q.name)?'THUNDER STORM MK II':'THUNDER STORM';return q;};
SC_UNLOCKS[4].yuri=[['LIGHTNING ORB','micon_lightningorb_3'],['THUNDER STORM','yuri_storm_icon_0919']];
stageLoadBegin=function(n,keys){const extra=[];
 if(n===3||n===4){for(let i=0;i<16;i++)extra.push('s4w_lightning_ball_'+i);
  for(let i=0;i<4;i++)extra.push('retm_'+i,'retmb_'+i);
  extra.push('cfx_stage4_chain_lightning','mr27_corefx','efx_burst_lightning');
  if(n===4){extra.push(AM13_ART.flight_variant_4.heading.key,AM13_ART.flight_variant_4.roll.key,S4REV1006_ART.key);
   for(let i=0;i<12;i++)extra.push('s4w_lightning_shield_'+i);}
  Snd.prepare?.(['lockon','chargeDash','geyserLightning','missile','expIce','gd_tankEngineLoop',
   'enemyMachineGunHeavy','enemyMachineGunLight','tlvJetThrust','tlvJetReady','av3_target_acquire']);
 }return SA14.base.load.call(this,n,[...(keys||[]),...extra]);};
function sa14Freeze(b){if(!sa14Cold(b))return;
 // No nuclear replacement of the ice miniboss. Its authored hull/parts survive.
 if(b._ship==='frostcruiser'){S3_THERMO_STRIKE.mini=null;delete b._s3Nuclear;delete b._s3Thermo;}
 if(b._er26){b._er26.form='ice';b._er26.formBeats=0;b._er26.neutralOpening=false;}
}
er26Init=function(b){const r=SA14.base.init.apply(this,arguments);if(sa14Owns(b)){sa14State(b);sa14Freeze(b);}return r;};
s3ThermoStrikeTick=function(role,b){if(sa14Cold(b)){
 S3_THERMO_STRIKE[role]=null;sa14Freeze(b);return false;
}return SA14.base.strike.apply(this,arguments);};
s3ThermoStrikeDraw=function(role,b){if(sa14Cold(b))return false;return SA14.base.strikeDraw.apply(this,arguments);};
er28PhaseCheck=function(b){if(sa14Owns(b))return false;return SA14.base.phase.apply(this,arguments);};
er26Book=function(b){
 if(!sa14Owns(b))return SA14.base.book.apply(this,arguments);
 if(b?._ship==='cryospear')return ['sa14-mg','sa14-rockets','sa14-ice','sa14-mg','sa14-ice'];
 if(b?._ship==='olivewarden')return ['sa14-mg','sa14-rockets','sa14-mg','sa14-rockets'];
 if(sa14Storm(b))return ['sa14-drive','sa14-storm','sa14-rockets','sa14-mg','sa14-overflight'];
 return SA14.base.book.apply(this,arguments);
};
er26Set=function(b,mode){
 if(sa14Cold(b)&&['nuclear','form-change','overdrive'].includes(mode))mode='recover';
 const result=SA14.base.set.call(this,b,mode);if(!sa14Owns(b))return result;
 const A=sa14State(b),R=b._er26,c=sa14Cfg();sa14Stop(b);A.glow=0;A.depth=false;
 A.fromAngle=A.angle;A.fromScale=A.scale;
 if(sa14Mini(b)&&mode==='recover')R.dur=sa14MiniCfg().recover;
 if(!mode.startsWith('sa14-'))return result;
 R._sa14={aim:{x:player.x,y:player.y},from:{x:b.x,y:b.y},shot:0,wave:0,
  beep:0,thunder:0,released:false,moveTo:b.x,seek:null};
 R.warm=mode==='sa14-lock'?c.lock:mode==='sa14-ice'||mode==='sa14-storm'?c.warm+.55:c.warm;
 R.live=mode==='sa14-mg'?2.6:mode==='sa14-rockets'?(b._ship==='cryospear'?2.55:c.waves*c.gap+.5):mode==='sa14-ice'||mode==='sa14-storm'?3.6:1.8;
 R.dur=R.warm+R.live;R.warnings=[];b._l23Beam=null;b._ap10Storm=null;
 if(b._mr27)b._mr27.ram1002=null;
 if(sa14Mini(b)){const m=sa14MiniCfg();R.warm=m.warm;R.live=mode==='sa14-mg'?(m.rounds-1)*m.mg+.40:(m.waves-1)*m.gap+.45;R.dur=R.warm+R.live;}
 if(mode==='sa14-overflight')R.dur=10.5;
 if(mode==='sa14-lock')A.lockCd=5.2;
 sa14Log('attack',b,{mode,warm:R.warm});return result;
};
// The hull and mounted weapons turn together. Detached generators keep their
// upright formation, following translation/depth scale without orbiting it.
function sa14Transform(b,p){const A=b._sa14;if(!sa14Storm(b)||!A)return p;
 const angle=A.angle||0,k=A.scale||1,cy=b._drawY??b.y,c=Math.cos(angle),s=Math.sin(angle),dx=(p.x-b.x)*k,dy=(p.y-cy)*k;
 return {...p,x:b.x+dx*c-dy*s,y:cy+dx*s+dy*c,w:p.w*k,h:p.h*k,rot:(p.rot||0)+angle};
}
mr27Shape=function(b,id){let p=SA14.base.shape.apply(this,arguments);
 if(sa14Storm(b)&&id?.startsWith('rocket')&&b._er26.mode==='sa14-lock'&&b._er26.t<b._er26.warm)
  p={...p,x:p.x+Math.sin(b._er26.t*55)*1.8,y:p.y+Math.sin(b._er26.t*47)*1.2};
 return sa14Transform(b,p);};
mr27Fire=function(b,slot,angle){return SA14.base.fire.call(this,b,slot,sa14Storm(b)?angle-(b._sa14?.angle||0):angle);};
stage4ShieldSyncNodes=function(b){
 if(!sa14Storm(b)||!b._s4war?.shield)return SA14.base.nodes.apply(this,arguments);
 const H=b._s4war.shield;H.anchorX=Math.min(VW*.5-36,b.w*.67+36);H.anchorY=46;H.rowOffset=78;
 const k=b._sa14?.scale||1;
 for(const n of H.nodes){n.x=b.x+n.side*H.anchorX*k;n.y=(b._drawY??b.y)+(H.anchorY+n.row*H.rowOffset)*k;}
};
function sa14Electric(q){return !!q&&(q._sg17Lightning||q._sa14Electric||s4ac13Electric(q));}
s3kOrdnanceRules=function(q){if(sa14Electric(q)){q._weaponProof=true;q._shootable=false;q._s3kOriginalProof=true;return;}
 return SA14.base.rules.apply(this,arguments);};
enemyOrdnanceCanIntercept=function(q){return !sa14Electric(q)&&SA14.base.canIntercept.apply(this,arguments);};
enemyDefensiveProof=function(q){return sa14Electric(q)||SA14.base.proof.apply(this,arguments);};
function sa14Rumble(b,strength,dt){const A=sa14State(b);A.rumbleCd-=dt;if(A.rumbleCd>0)return;A.rumbleCd=.18;
 for(const pad of navigator.getGamepads?.()||[])if(pad?.vibrationActuator?.playEffect){
  try{pad.vibrationActuator.playEffect('dual-rumble',{duration:150,strongMagnitude:strength,weakMagnitude:strength*.6}).catch(()=>{});}catch(_){}
 }}
function sa14Rev(b,progress,dt){const A=sa14State(b);shake=Math.max(shake,1.2+progress*3);
 const voice=window.BOF_CHIP_PASS?.sound(A.engine,'gd_tankEngineLoop',{loop:true,gain:1.8});
 if(voice)voice.el.playbackRate=(.8+progress*.9)*Math.max(.5,Math.min(2,timeScale));sa14Rumble(b,.15+progress*.35,dt);
}
function sa14Warning(b,point,target,width,progress){b._er26.warnings.push({x:point.x,y:point.y,
 angle:Math.atan2(target.y-point.y,target.x-point.x),width,progress});}
function sa14IceAngles(b){
 const T=b._er26._sa14,count=7+vp12Tier()*2,mid=(count-1)/2;
 if(T._iceBuiltWave===T.wave&&Array.isArray(T._iceAngles)&&T._iceAngles.length)return T._iceAngles;
 T._iceBuiltWave=T.wave;
 const out=[];
 if(b._ship==='cryospear'){
  // Alternating + RNG Blizzard Ball patterns: never leave the middle permanently safe;
  // forces active left/right strafing OR shooting a Blizzard Ball (hp:2) straight ahead for a safety pocket!
  const step=.152;
  const rngShift=(Math.random()-.5)*.075;
  const sideFlip=T.wave===0?(Math.random()<.5?-1:1):-(T._iceSide||1);
  T._iceSide=sideFlip;
  const pat=(T.wave+(T._iceSeed??(T._iceSeed=Math.floor(Math.random()*3))))%3;
  // Pick a 2-ball safe gap that alternates sides and NEVER sits dead-center on Wave 0!
  let gapIdx;
  if(pat===0){
   // Center-breaker wall: dense Blizzard Balls straight down center; safe gap off to left or right!
   gapIdx=sideFlip<0?Math.max(1,Math.floor(mid-2.2)):Math.min(count-3,Math.ceil(mid+1.2));
  }else if(pat===1){
   // Counter-flank pinch: safe corridor flips to opposite outer-mid flank + slight RNG skew!
   gapIdx=sideFlip<0?1:count-3;
  }else{
   // Alternating weave aimed slightly toward player's lane so camping center gets pressed!
   const p=shipBossMount(b,'C');
   const playerBias=clamp((Math.atan2(player.y-p.y,player.x-p.x)-Math.PI/2)/step,-2,2);
   const avoid=Math.round(mid+playerBias);
   gapIdx=sideFlip<0?clamp(avoid-3,1,count-3):clamp(avoid+2,1,count-3);
  }
  for(let i=0;i<count;i++){
   if(i===gapIdx||i===gapIdx+1)continue;
   const stagger=(pat===2&&(i%2===1))?.026:0;
   out.push(Math.PI/2+(i-mid)*step+rngShift+stagger);
  }
  T._iceAngles=out;
  return out;
 }
 const gap=(T.wave%3)+2;
 for(let i=0;i<count;i++){if(i===gap||i===gap+1)continue;out.push(Math.PI/2+(i-mid)*.145);}
 T._iceAngles=out;return out;
}
function sa14FanWarning(b,progress){const p=shipBossMount(b,'C');
 for(const angle of sa14IceAngles(b)){
  sa14Warning(b,p,{x:p.x+Math.cos(angle)*VH,y:p.y+Math.sin(angle)*VH},7,progress);
 }}
function sa14Slug(b,slot,target,spread=0){if(!mr27CanFire(b,slot))return;
 const mount=shipBossMount(b,slot);
 const side=slot==='L'?-1:slot==='R'?1:0;
 const baseAngle=(b._mr27&&typeof mr27AimRot==='function')
  ?Math.PI/2+mr27AimRot(target.x-mount.x,target.y-mount.y,.52,side)
  :Math.atan2(target.y-mount.y,target.x-mount.x);
 const angle=baseAngle+spread;
 mr27Fire(b,slot,baseAngle);
 // ALL 3 Iron Warden turrets (L, C, R) & Cryo Spear side cannons are TRUE TWIN-BARREL machine guns (L0+L1, C0+C1, R0+R1)!
 const isWarden=b._ship==='olivewarden';
 const barrels=(isWarden&&(slot==='L'||slot==='R'||slot==='C'))?[slot+'0',slot+'1']:((b._ship==='cryospear'&&(slot==='L'||slot==='R'))?[slot+'0',slot+'1']:[slot]);
 const overMG=b._ship==='cryospear'&&b._rd19?.subZeroProfile==='GUNS_OVERCLOCK';
 const spd=(sa14Mini(b)?sa14MiniCfg():sa14Cfg()).speed*(overMG?1.18:isWarden?1.08:1);
 for(const br of barrels){
  const p=shipBossMount(b,br),q=eShootT(p.x,p.y,angle+(isWarden?(Math.random()-.5)*.024:0),spd,'mg',{w:isWarden?8:7,h:isWarden?20:17,silent:true});
  Object.assign(q,{_boss:true,_noArsenal:true,_weaponProof:true,_shootable:false,mg:true,_coldTracer1002:!isWarden,_er26Source:b._ship,_sa14Slug:true,_s4BrassHeavy:isWarden});
  b._er26.shots++;
  // Heavy MG ejected brass casing & hot muzzle sparks on Iron Warden turrets!
  if(isWarden&&typeof spark==='function'){
   spark(p.x+(Math.random()-.5)*8,p.y+2,'#ffd866',1);
   spark(p.x+(slot==='L'?-12:slot==='R'?12:8),p.y-6,'#ffaa33',1);
  }
 }
 if(b._ship==='cryospear'){
  const gp=mr27Part(b,slot==='L'?'gunL':'gunR');
  if(gp){gp._mgFlash=[.13,.13];}
 }else shipBossMuzzleStart(b,barrels,{fam:'mg',life:isWarden?.12:.10,hpx:isWarden?36:28});
 Audio.SFX.enemyMachineGunHeavy?.();
 sa14Log('gun-shot',b,{slot,barrels,target:{...target}});
}
function sa14Missiles(b,target,lock=false){let count=0;
 if(b._ship==='cryospear'&&typeof mr27RimeRackFireTube==='function'){
  for(const slot of ['ROCKET_L','ROCKET_R']){
   if(!mr27CanFire(b,slot))continue;
   const fired=mr27RimeRackFireTube(b,slot);
   if(!fired)continue;
   const outer=(fired.tube===0||fired.tube===3);
   const sideDir=slot.endsWith('L')?-1:1;
   const rawA=Math.atan2(target.y-fired.y,target.x-fired.x)-Math.PI/2;
   const baseAim=Math.PI/2+clamp(Math.atan2(Math.sin(rawA),Math.cos(rawA)),-.42,.42);
   // Outer tubes flare outward in a wide curving pincer (1.1s homing lock, still 100% shootable!); inner tubes fire straight & fast at retina!
   const a=outer?(Math.PI/2+sideDir*.46+(fired.tube===0?-.12:.12)):(baseAim+(fired.tube===1?-.05:.05));
   const spd=outer?(3.35+vp12Tier()*.35):(3.95+vp12Tier()*.42);
   const q=eShootT(fired.x,fired.y,a,spd,'emissile',{w:12,h:28,silent:true});
   Object.assign(q,{_boss:true,_noArsenal:true,_shootable:true,_weaponProof:false,hp:2,
    spd,ang:a,homing:outer,_frostHoming:outer,turn:outer?(.017+vp12Tier()*.004):0,
    _i31Kind:'rime_cryo_missile',_bf22Theme:'i31_hq',_er26Source:b._ship,_sa14Missile:true,_sa14Target:{...target}});
   if(typeof spark==='function')for(let k=0;k<4;k++)spark(fired.x+(Math.random()-.5)*8,fired.y,'#8cf8ff',1);
   count++;
  }
  if(count){Audio.SFX.missile?.();sa14Log('missile-volley',b,{count,lock,target:{...target}});}
  return count;
 }
 for(const slot of ['ROCKET_L','ROCKET_R']){if(!mr27CanFire(b,slot))continue;
  const initial=shipBossMount(b,slot),angle=Math.atan2(target.y-initial.y,target.x-initial.x);mr27Fire(b,slot,angle);
  const p=shipBossMount(b,slot);
  for(const off of (sa14Mini(b)?(vp12Tier()===0?[0]:[-.055,.055]):lock?[-.10,0,.10]:[-.055,.055])){
   const q=eShootT(p.x,p.y,angle+off,sa14Mini(b)?3.1+vp12Tier()*.34:3.5+vp12Tier()*.45,'emissile',{w:12,h:24,silent:true});
   Object.assign(q,{_boss:true,_noArsenal:true,_shootable:true,_weaponProof:false,hp:2,homing:false,
    _er26Source:b._ship,_sa14Missile:true,_sa14Target:{...target}});count++;
  }shipBossMuzzleStart(b,[slot],{fam:'missile',life:.22,hpx:sa14Mini(b)?46:34});
  if(sa14Mini(b)&&typeof spark==='function'){
   for(let k=0;k<6;k++)spark(p.x+(Math.random()-.5)*14,p.y+4,k%2?'#ffbe44':'#ff5a1f',1);
  }
 }if(count){Audio.SFX.missile?.();sa14Log('missile-volley',b,{count,lock,target:{...target}});}return count;
}
function sa14Balls(b,ice,behind=false){const R=b._er26,T=R._sa14,c=sa14Cfg();
 const planned=ice?sa14IceAngles(b):null,count=planned?planned.length:(7+vp12Tier()*2);
 const gap=(T.wave%3)+2,angles=[];
 for(let i=0;i<count;i++){
  let angle;
  if(planned){angle=planned[i];}
  else{if(i===gap||i===gap+1)continue;angle=Math.PI/2+(i-(count-1)/2)*.145;}
  const p=behind?{x:b.x+(i-(count-1)/2)*4,y:(b._drawY??b.y)+b.h*.35}:shipBossMount(b,'C');
  const spd=ice?(2.65+vp12Tier()*.28+(T.wave%2?.14:0)):(2.8+vp12Tier()*.35);
  const q=ice?er26Shot(b,p,angle,spd,{large:true}):stage4WarfareShot(b,p,angle,spd,'orb',{szMul:.7});
  if(q.dead)continue;q._er26Source=b._ship;q._sa14Volley=true;
  if(ice){
   q._i31Kind='blizzard_ball';q._bf22Theme='i31_hq';q._blizzPhase=i*.85+Math.random()*2;q._er26Draw=60;
   if(b._ship==='cryospear'){
    q.hp=2;
    // Mark 1 (Normal) or 2 (Hard/Furious) highlighted Blizzard Balls per salvo to shatter mid-screen into 4-way diagonal Frost Shards unless shot down!
    const tier=vp12Tier();
    const isShatter=(tier>=1&&(i===1||i===count-2))||(tier===0&&i===Math.floor(count/2));
    if(isShatter&&diffKey!=='easy'){
     q._blizzShatterMark=true;
     q._i31FrostSplit={t:0,at:1.05,n:4,spd:3.1+tier*.2,rotOff:Math.PI/4};
    }
   }
  }
  if(!ice){s4ac13Mark(q);q._sa14Electric=true;q._weaponProof=true;q._shootable=false;q._s3kOriginalProof=true;}
  angles.push(angle);
 }T.wave++;T._iceBuiltWave=-1;R.shots+=angles.length;shake=Math.max(shake,ice?4:6);
 (ice?Audio.SFX.expIce:Audio.SFX.geyserLightning)?.();
 shipBossMuzzleStart(b,['C'],{fam:ice?'cryo':'lightning',life:.22,hpx:70});
 sa14Log(ice?'ice-volley':'lightning-volley',b,{wave:T.wave,gap,angles,x:b.x,y:b.y});
}
function sa14Upper(){let chosen=null;for(const seat of seatList())withSeat(seat,()=>{
 if(!player.dead&&!player.out&&player.y<PLAY.y+PLAY.h*.5&&(!chosen||player.y<chosen.player.y))chosen={seat,player};
});return chosen;}
function sa14Attack(b,dt){const R=b._er26,A=sa14State(b),T=R._sa14,c=sa14Cfg(),mode=R.mode;
 if(!T)return false;R.warnings=[];
 if(sa14Mini(b))return sa14MiniAttack(b,dt);
 if(mode==='sa14-overflight')return sa14Overflight(b,dt);
 A.angle=0;A.scale=1;A.depth=false;b._s4Airborne=false;
 if(mode==='sa14-lock'){
  const upper=sa14Upper();if(!T.released&&!upper){sa14Log('lock-cancel',b);er26Set(b,'recover');A.lockCd=1.5;return true;}
  if(!T.seek&&upper)T.seek=upper.player;
  if(R.t<R.warm-.40&&T.seek&&!T.seek.dead)T.aim={x:T.seek.x,y:T.seek.y};
  if(R.t<R.warm){const progress=clamp(R.t/R.warm,0,1);sa14Warning(b,shipBossMount(b,'C'),T.aim,52,progress);
   T.beep-=dt;if(T.beep<=0){T.beep=.18;Audio.SFX.lockon?.();sa14Log('lock-beep',b,{progress});}
   sa14Rev(b,progress,dt);return true;
  }if(!T.released){T.released=true;sa14Stop(b);sa14Log('retina-lock',b,{target:{...T.aim}});}
  T.shot-=dt;if(T.wave<c.waves&&T.shot<=0){sa14Missiles(b,T.aim,true);T.wave++;T.shot=c.gap;}
  if(R.t>=R.dur)er26Set(b,'recover');return true;
 }
 if(mode==='sa14-drive'){
  if(R.t<R.warm){if(R.t<R.warm-.45)T.aim={x:player.x,y:player.y};
   sa14Warning(b,{x:b.x,y:b.y},T.aim,b.w*.48,R.t/R.warm);sa14Rev(b,R.t/R.warm,dt);return true;}
  if(!T.released){T.released=true;T.to={x:clamp(T.aim.x,camLeftX()+b.w*.28,camRightX()-b.w*.28),y:clamp(T.aim.y-36,PLAY.y+b.h*.3,VH*.78)};
   sa14Stop(b);Audio.SFX.chargeDash?.();shake=Math.max(shake,7);sa14Log('charge-release',b,{target:T.to});}
  const t=R.t-R.warm,u=clamp(t/.68,0,1),ease=u*u*(3-2*u);
  if(t<.68){b.x=lerp(T.from.x,T.to.x,ease);b.y=lerp(T.from.y,T.to.y,ease);
   for(const seat of seatList())withSeat(seat,()=>{if(!player.dead&&player.invuln<=0&&Math.abs(player.x-b.x)<b.w*.28&&Math.abs(player.y-b.y)<b.h*.28)playerHit('Warned Sovereign charge');});
  }else{const u=clamp((t-.68)/1.12,0,1),k=u*u*(3-2*u);b.x=lerp(T.to.x,er26Station(b,0),k);b.y=lerp(T.to.y,R.home,k);}
  b._drawY=b.y;if(R.t>=R.dur)er26Set(b,'recover');return true;
 }
 const charged=mode==='sa14-ice'||mode==='sa14-storm';
 if(!charged){b.x+=clamp(er26Station(b,0)-b.x,-55*dt,55*dt);b.y+=clamp(R.home-b.y,-65*dt,65*dt);}
 if(R.t<R.warm){if(R.t<R.warm-.4)T.aim={x:player.x,y:player.y};
  const slots=mode==='sa14-rockets'?['ROCKET_L','ROCKET_R']:mode==='sa14-mg'?(b._ship==='cryospear'?['L0','L1','R0','R1']:['L','R']):['C'];
  if(charged)sa14FanWarning(b,R.t/R.warm);
  else if(b._ship==='cryospear'&&mode==='sa14-rockets'){
   // Cryo Spear uses targeting RETINAS (no FOV cones!) for wing missile launches!
   T.retina={x:T.aim.x,y:T.aim.y,p:clamp(R.t/Math.max(.05,R.warm),0,1),locked:R.t>=R.warm-.4};
   T.beep-=dt;if(T.beep<=0){T.beep=.22;Audio.SFX.lockon?.();}
  }else for(const slot of slots)if(mr27CanFire(b,slot)){
   const mp=shipBossMount(b,slot);
   if(b._mr27&&mode==='sa14-mg'&&typeof mr27AimRot==='function'){
    const side=slot[0]==='L'?-1:slot[0]==='R'?1:0;
    const a=Math.PI/2+mr27AimRot(T.aim.x-mp.x,T.aim.y-mp.y,.52,side);
    sa14Warning(b,mp,{x:mp.x+Math.cos(a)*VH,y:mp.y+Math.sin(a)*VH},b._ship==='cryospear'?12:28,R.t/R.warm);
   }else sa14Warning(b,mp,T.aim,28,R.t/R.warm);
  }
  combatWarningTick(b,'sa14-'+R.serial,R.t,R.warm);
  if(charged){A.glow=R.t/R.warm;T.thunder-=dt;if(T.thunder<=0){T.thunder=.42;Audio.SFX.geyserLightning?.();sa14Log('charge-thunder',b);}}
  else if(mode==='sa14-rockets')sa14Rumble(b,.25,dt);
  b._drawY=b.y;return true;
 }
 if(b._ship==='cryospear'&&mode==='sa14-rockets'&&T.retina){
  // Keep locked retina pulsing briefly while the 4-tube Cryo Missile salvo launches, then fade out on reload!
  if(T.wave<4){T.retina.p=1;T.retina.locked=true;}
  else T.retina=null;
 }
 A.glow=charged?Math.max(0,A.glow-dt*3):0;T.shot-=dt;
 if(charged){b.x+=clamp(T.moveTo-b.x,-115*dt,115*dt);
  if(T.wave>0&&T.wave<4&&T.shot>0){A.glow=clamp(1-T.shot/.82,0,1);sa14FanWarning(b,A.glow);
   combatWarningTick(b,'sa14-salvo-'+R.serial+'-'+T.wave,.82-T.shot,.82);
   T.thunder-=dt;if(T.thunder<=0&&A.glow>.35){T.thunder=.45;Audio.SFX.geyserLightning?.();}}
  if(T.wave<4&&T.shot<=0){sa14Balls(b,mode==='sa14-ice');T.shot=.82;
   A.glow=0;R.warnings=[];T.thunder=.3;
   if(mode==='sa14-ice')T.moveTo=Math.min(camRightX()-b.w*.32,b.x+20+vp12Tier()*3);
  }
 }else if(T.shot<=0){
  if(mode==='sa14-mg'){
   const slot=T.wave++%2?'R':'L';
   const overMG=b._ship==='cryospear'&&b._rd19?.subZeroProfile==='GUNS_OVERCLOCK';
   sa14Slug(b,slot,T.aim,(T.wave%5-2)*(overMG?.018:.022));
   T.shot=(b._ship==='cryospear'?c.mg*(overMG?.88:1.32):c.mg)+(T.wave%10===0?(overMG?.18:.34):0);
  }
  else if(mode==='sa14-rockets'){
   const salvoOver=b._ship==='cryospear'&&b._rd19?.subZeroProfile==='ROCKET_SALVO';
   const maxW=b._ship==='cryospear'?(salvoOver?8:4):c.waves;
   if(T.wave<maxW){
    if(salvoOver&&T.wave===4&&typeof mr27RimeRackStartReload==='function'){mr27RimeRackStartReload(b);T.shot=.62;T.wave++;return true;}
    sa14Missiles(b,T.aim);T.wave++;T.shot=b._ship==='cryospear'?(salvoOver?.20:.24):c.gap;
   }
   else if(b._ship==='cryospear'&&typeof mr27RimeRackStartReload==='function'){mr27RimeRackStartReload(b);T.shot=99;}
  }
 }b._drawY=b.y;if(R.t>=R.dur){if(b._ship==='cryospear'&&mode==='sa14-rockets'&&typeof mr27RimeRackStartReload==='function')mr27RimeRackStartReload(b);er26Set(b,'recover');}return true;
}
function sa14Overflight(b,dt){const R=b._er26,A=sa14State(b),T=R._sa14,t=R.t,top=PLAY.y+135,bottom=PLAY.y+PLAY.h+190;
 const ease=k=>{k=clamp(k,0,1);return k*k*(3-2*k);};R.warnings=[];
 if(t<1.3){A.angle=0;A.scale=1;A.depth=false;T.aim.x=player.x;sa14Warning(b,{x:b.x,y:b.y},{x:T.aim.x,y:bottom},b.w*.55,t/1.3);sa14Rev(b,t/1.3,dt);}
 else if(t<2.3){if(!T.released){T.released=true;T.exitX=clamp(T.aim.x,camLeftX()+90,camRightX()-90);sa14Stop(b);Audio.SFX.chargeDash?.();}
  b.x=lerp(T.from.x,T.exitX,ease((t-1.3)));b.y=lerp(T.from.y,bottom,ease(t-1.3));A.depth=b.y>VH+b.h*.3;
 }else if(t<2.8){b.y=bottom;A.depth=true;}
 else if(t<4.8){const u=ease((t-2.8)/2);
  // Fly overhead from bottom -> top, then bank cleanly UPRIGHT (angle -> 0) before descending into weapon engagement!
  const turnU=ease(clamp((t-3.95)/.85,0,1));
  A.angle=lerp(Math.PI,0,turnU);A.scale=lerp(2.05,1,u);A.depth=t<4.45;
  b.x=lerp(T.exitX,camLeftX()+viewW()*.5,u);b.y=lerp(bottom,top,u);
  sa14Rumble(b,.38,dt);
 }else{A.angle=0;A.scale=1;A.depth=false;b.y=top-(t-4.8)*9;
  b.x+=clamp(camLeftX()+viewW()*.5-b.x,-45*dt,45*dt);T.shot-=dt;
  if(T.shot<=0){sa14Balls(b,false,true);T.shot=sa14Cfg().gap*2.15;}
 }b._drawY=b.y;b._noHit=A.depth;b._s4Airborne=A.depth;
 if(t>=R.dur){sa14Log('pursuit-complete',b);er26Set(b,'recover');}return true;
}
er26Combat=function(b,dt){if(sa14Owns(b)&&b._er26.mode.startsWith('sa14-'))return sa14Attack(b,dt);
 return SA14.base.combat.apply(this,arguments);};
er26WarTick=function(b,dt){if(!sa14Owns(b)||!['olivewarden','stormsovereign'].includes(b?._ship))return SA14.base.war.apply(this,arguments);
 const A=sa14State(b),R=b._er26,S=b._s4war;A.lockCd=Math.max(0,A.lockCd-dt);
 if(!S.mini){stage4ShieldTick(b,dt);stage4ShieldSyncNodes(b);
  if(S.shield.rearming){sa14Stop(b);R.warnings=[];A.glow=.5;b.x+=clamp(er26Station(b,0)-b.x,-100*dt,100*dt);b.y+=clamp(R.home-b.y,-100*dt,100*dt);b._drawY=b.y;stage4ShieldSyncNodes(b);sa14CoreTick(b,dt);R.wasRearming=true;return true;}
  if(R.wasRearming){R.wasRearming=false;er26Set(b,'recover');}
  if(S._pt11Chase&&!S._pt11Chase.done){S._pt11Chase.done=true;er26Set(b,'sa14-overflight');}
  if(A.lockCd<=0&&sa14Upper()&&(mr27CanFire(b,'ROCKET_L')||mr27CanFire(b,'ROCKET_R'))&&!['sa14-lock','sa14-drive','sa14-overflight'].includes(R.mode))er26Set(b,'sa14-lock');
 }else sa14Escorts(b,dt);
 if(R.mode==='recover'){A.depth=false;b._noHit=false;b._s4Airborne=false;A.angle=(A.fromAngle||0)*(1-clamp(R.t/R.dur,0,1));A.scale=1;R.warnings=[];
  er26Move(b,R,R.t/R.dur);if(R.t>=R.dur)er26Next(b);
 }else if(!R.mode.startsWith('sa14-'))er26Set(b,'recover');else sa14Attack(b,dt);
 if(!S.mini){stage4ShieldSyncNodes(b);sa14CoreTick(b,dt);}return true;
};

// Each deployed Sovereign helper owns its attack clock. Renamed hull attacks,
// recovery and jet activity must never silently disable its guns again.
function sa14CoreTick(b,dt){
 const S=b._s4war,R=b._er26;if(!S?.coreUnlocked)return;
 if(S.coreEnrage)stage4CoreEnrageEnd(b);stage4CoreFormationTick(b,dt);
 const rank=vp12Tier(),warm=[1.05,.90,.75,.65][rank],live=[1.2,1.4,1.6,1.8][rank],cool=[1.5,1.3,1.1,.9][rank];
 for(const d of S.coreTurrets){
  if(d.dead)continue;d._mrOwner=b;const p=stage4CoreTurretTarget(b,d.side);
  d.x=p.x;d.y=p.y;d.spawnT+=dt;d.materialize=clamp(d.spawnT/.8,0,1);
  d.flash=Math.max(0,d.flash-dt);d.deflectFlash=Math.max(0,(d.deflectFlash||0)-dt);d.deflectSfx=Math.max(0,(d.deflectSfx||0)-dt);
  const C=d._sa14Core||(d._sa14Core={phase:'ready',t:0,shot:0,delay:d.side>0?.55:0});
  const hidden=b.dead||b.dying||b._sa14.depth||S.shield.rearming||d.materialize<1||
   d.x<camLeftX()+28||d.x>camRightX()-28||d.y<PLAY.y+28||d.y>VH-28;
  if(hidden||mr27HelperState(d).dead){C.phase='ready';C.t=0;C.delay=.20;d.state='overheat';d.heat=.15;d.vulnerable=true;continue;}
  if(C.phase==='ready'){
   C.delay-=dt;if(C.delay>0)continue;
   const target=targetShip(d.x,d.y);C.aim={x:target.x,y:target.y};C.phase='windup';C.t=0;C.shot=0;
   Audio.SFX.warshipCoreCharge?.();sa14Log('core-helper-aim',b,{side:d.side,target:{...C.aim}});
  }
  C.t+=dt;d.state=C.phase;d.stateT=C.t;d.vulnerable=C.phase==='overheat';S.coreCycleSeen[d.state]=true;
  d.heat=C.phase==='overheat'?.8:C.phase==='fire'?.48:.15;
  d.spin=(d.spin+dt*(C.phase==='fire'?38:C.phase==='windup'?22:6))%8;
  if(C.phase==='windup'){
   C.angle=Math.atan2(C.aim.y-d.y,C.aim.x-d.x);d.ang+=stage4AngleDelta(d.ang,C.angle)*Math.min(1,dt*10);
   for(const side of [-1,1]){const tip=stage4CoreTurretTip(d,side);
    R.warnings.push({x:tip.x,y:tip.y,angle:C.angle,width:28,progress:clamp(C.t/warm,0,1),helper:d});}
   combatWarningTick(d,'sa14-core',C.t,warm);
   if(C.t>=warm){C.phase='fire';C.t=0;d.ang=C.angle;Audio.SFX.enemyMachineGunHeavy?.();}
  }else if(C.phase==='fire'){
   C.shot-=dt;if(C.shot<=0){
    const side=d.barrelNext||-1;d.barrelNext=-side;const tip=stage4CoreTurretTip(d,side);
    const q=stage4WarfareShot(b,tip,tip.angle,[4.2,4.6,5.0,5.4][rank],'lightningmg',{szMul:1.22});
    Object.assign(q,{_sa14CoreShot:true,_s4CoreSide:d.side,_s4CoreBarrel:side,_er26Source:'core',_shootable:false,_weaponProof:true});
    S.coreShots++;S.coreBarrelShots[side]++;R.helperShots++;stage4CoreTurretMuzzle(b,d,side);
    if(S.coreShots%6===1)Audio.SFX.enemyMachineGunHeavy?.();C.shot=[.16,.13,.10,.08][rank];
    sa14Log('core-helper-shot',b,{side:d.side,x:tip.x,y:tip.y,angle:tip.angle});
   }
   if(C.t>=live){C.phase='overheat';C.t=0;}
  }else if(C.t>=cool){C.phase='ready';C.delay=0;C.t=0;}
 }
}
er26Tick=function(b,dt){if(sa14Owns(b)){sa14State(b).age+=dt;sa14Freeze(b);b._l23Beam=null;}
 const r=SA14.base.tick.apply(this,arguments);if(sa14Storm(b)){b._drawY=b.y;stage4ShieldSyncNodes(b);}return r;};
// Readable Warden turns: fixed target, visible preparation, finite release,
// then a real recovery. Every lane has been shown before it can hurt the pilot.
function sa14MiniAttack(b,dt){
 const R=b._er26,T=R._sa14,c=sa14MiniCfg();R.warnings=[];
 if(!['sa14-mg','sa14-rockets'].includes(R.mode)){er26Set(b,'recover');return true;}
 if(R.t<R.warm){
  const slots=R.mode==='sa14-mg'?['L','R']:['ROCKET_L','ROCKET_R'];
  for(const slot of slots)if(mr27CanFire(b,slot)){
   const p=shipBossMount(b,slot),side=slot==='L'?-1:slot==='R'?1:0;
   const a=(R.mode==='sa14-mg'&&b._mr27&&typeof mr27AimRot==='function')
    ?Math.PI/2+mr27AimRot(T.aim.x-p.x,T.aim.y-p.y,.52,side)
    :Math.atan2(T.aim.y-p.y,T.aim.x-p.x);
   for(const off of R.mode==='sa14-rockets'&&vp12Tier()>0?[-.045,.045]:[0])
    sa14Warning(b,p,{x:p.x+Math.cos(a+off)*VH,y:p.y+Math.sin(a+off)*VH},R.mode==='sa14-mg'?34:20,R.t/R.warm);
  }
  combatWarningTick(b,'warden-'+R.serial,R.t,R.warm);return true;
 }
 T.shot-=dt;
 if(T.shot<=0){
  if(R.mode==='sa14-mg'&&T.wave<c.rounds){sa14Slug(b,T.wave%2?'R':'L',T.aim);T.wave++;T.shot=c.mg;}
  else if(R.mode==='sa14-rockets'&&T.wave<c.waves){sa14Missiles(b,T.aim);T.wave++;T.shot=c.gap;}
 }
 if(R.t>=R.dur)er26Set(b,'recover');return true;
}
function sa14EscortSpawn(b,turn){
 const c=sa14MiniCfg();turn.spawned=true;Audio.SFX.tlvJetThrust?.();
 for(let slot=0;slot<c.helpers;slot++){
  const side=slot%2?1:-1,x=camLeftX()+viewW()*(side<0?.18:.82);
  const e=spawnEnemy('drone',x,VH+65,{pattern:'sa14-escort',shoots:false,hp:vp12FamilyHealth(4).hp,w:96});
  if(!e)continue;delete e._cn;e.shoots=false;e._mini=true;e._noSep=true;e._bodShadow=true;e.w=e.h=96;e.vx=e.vy=0;
  const fireAt=c.entry+slot*.22;
  e._sa14Escort={owner:b,t:0,side,slot,scale:1.7,angle:-Math.PI/2,phase:'arrive',
   x,y:PLAY.y+PLAY.h*.48,fireAt,shot:0,shots:0,serial:SA14.serial++};
 }
 sa14Log('south-escorts',b,{count:c.helpers});
}
function sa14Escorts(b,dt){
 const A=sa14State(b);let turn=A.escortTurn;
 if(!turn){
  A.escortCd-=dt;
  if(A.escortCd>0||b.dead)return false;
  turn=A.escortTurn={age:0,spawned:false,serial:SA14.serial++};
  sa14Log('escort-warning',b,{warm:1.0});
 }
 turn.age+=dt;
 if(turn.age<1.0){combatWarningTick(b,'escort-entry-'+turn.serial,turn.age,1.0);return true;}
 if(!turn.spawned)sa14EscortSpawn(b,turn);
 const live=enemies.some(e=>e._sa14Escort?.owner===b&&!e.dead&&e._dyingT==null);
 if(!live||turn.age>14){
  for(const e of enemies)if(e._sa14Escort?.owner===b)e.dead=true;
  A.escortTurn=null;A.escortCd=[8,6,5,4][vp12Tier()];
  sa14Log('escort-turn-end',b);return true;
 }return true;
}
function sa14EscortLeave(e,dt){
 const A=e._sa14Escort;A.phase='leave';A.exitAt??=A.t;A.exitX??=e.x;A.exitY??=e.y;
 const leave=A.t-A.exitAt;A.angle+=clamp(stage4AngleDelta(A.angle,-Math.PI/2+A.side*.45),-10*dt,10*dt);
 e.x=A.exitX+A.side*leave*110;e.y=A.exitY-leave*240;if(e.y<-80||leave>2.0)e.dead=true;
}
function sa14EscortTick(e,dt){
 const A=e._sa14Escort;if(!A||e.dead||e._dyingT!=null)return;
 if(A.owner.dead||A.owner.dying||run.stage!==4){e.dead=true;return;}
 const c=sa14MiniCfg();A.t+=dt;const t=A.t,u=clamp(t/c.entry,0,1),k=u*u*(3-2*u);
 A.scale=lerp(1.7,1,k);e.x=A.x+A.side*Math.sin(u*Math.PI)*18;e.y=lerp(VH+65,A.y,k);e._noHit=t<c.entry;e.fireCd=999;e.vx=e.vy=0;
 if(t<c.entry){A.phase='arrive';A.angle=-Math.PI/2;return;}
 if(A.phase==='leave'){sa14EscortLeave(e,dt);return;}
 if(t<A.fireAt){A.phase='wait';return;}
 const travel=Math.max(0,t-A.fireAt);e.x=A.x-A.side*travel*(26+vp12Tier()*4);e.y=A.y+travel*18;
 // A camera pan cannot turn an offscreen helper into an unseen shooter.
 if(e.x<camLeftX()+40||e.x>camRightX()-40){sa14EscortLeave(e,dt);return;}
 if(!A.aim){const target=targetShip(e.x,e.y);A.aim={x:target.x,y:target.y};A.fireAngle=Math.atan2(A.aim.y-e.y,A.aim.x-e.x);
  sa14Log('escort-aim',A.owner,{serial:A.serial,target:{...A.aim},tell:c.tell});}
 A.fireAngle=Math.atan2(A.aim.y-e.y,A.aim.x-e.x);
 A.angle+=clamp(stage4AngleDelta(A.angle,A.fireAngle),-10*dt,10*dt);
 const firing=t-A.fireAt-c.tell;
 if(firing<0){A.phase='warn';combatWarningTick(e,'escort-fire-'+A.serial,t-A.fireAt,c.tell);return;}
 if(A.shots<c.helperRounds){
  A.phase='fire';A.shot-=dt;if(A.shot<=0){
   const a=A.angle,p={x:e.x+Math.cos(a)*35,y:e.y+Math.sin(a)*35};
   const q=eShootT(p.x,p.y,a,c.helperSpeed,'mg',{w:6,h:14,silent:true});
   Object.assign(q,{_sa14EscortShot:true,_sa14EscortOwner:e,_sa14Target:{...A.aim},mg:true,_weaponProof:true,_shootable:false});
   wm26Emit(e,p.x,p.y,a,'mg',null,{size:34,life:.12});Audio.SFX.enemyMachineGunLight?.();
   A.shots++;A.shot=c.helperGap;sa14Log('escort-shot',A.owner,{serial:A.serial,target:{...A.aim}});
  }return;
 }
 sa14EscortLeave(e,dt);
}
updatePlay=function(dt){sa14YuriSync();for(const e of enemies)if(e._sa14Escort&&!e.dead&&e._dyingT==null)sa14EscortTick(e,dt);
 const r=SA14.base.update.apply(this,arguments);for(const b of [boss,subBoss])if(b?._sa14&&(b.dead||b.dying))sa14Stop(b);return r;};
drawEnemy=function(e){if(!e._sa14Escort)return SA14.base.enemy.apply(this,arguments);
 if(e.dead)return;
 const A=e._sa14Escort,p=air13Pose('flight_variant_4','heading',A.angle);if(!p)return;
 drawUnitShadow(e.x,e.y+18,96*A.scale,96*A.scale,.34,e);
 air13Blit(p,e.x,e.y,96*A.scale*p.d.referenceRatio,1,e.flash>0?hitFlashColor(e,'#ffffff'):null);
 if(A.phase==='warn'){const progress=clamp((A.t-A.fireAt)/sa14MiniCfg().tell,0,1);
  combatWarningDraw(e,{x:e.x,y:e.y,ex:A.aim.x,ey:A.aim.y,width:36,progress,alertX:e.x,alertY:e.y-58});}
 e._air13RenderedKey=p.key;e._air13Frame=p.f;
};
mr27Blit=function(skin,cell,p,flash,form,owner){
 const A=owner?._sa14,r=SA14.base.blit.call(this,skin,cell,p,flash,form,owner);
 if(r&&A&&A.glow>.50){const color=Math.floor((owner._er26?.clock||A.age)*22)%2?'#83d9ff':'#ffffff',im=mr27Cell(skin,cell,color);
  if(im){ctx.save();ctx.globalAlpha=(A.glow-.50)*.95;ctx.translate(p.x,p.y);ctx.rotate(p.rot||0);ctx.drawImage(im,-p.w/2,-p.h/2,p.w,p.h);ctx.restore();}}
 return r;
};
mr27Draw=function(b){if(!sa14Storm(b))return SA14.base.draw.apply(this,arguments);mr27Init(b);const M=b._mr27;
 if(!XART.rdy('mr27_'+M.skin))return false;const A=sa14State(b),shape=MR27_ART[M.skin].cells[0],k=Math.min(b.w/shape[2],b.h/shape[3])*A.scale;
 const cy=b._drawY??b.y;
 if(A.depth){const im=mr27Cell(M.skin,0,'#050713');if(im){ctx.save();ctx.globalAlpha=.35;ctx.translate(b.x+10,cy+25);ctx.rotate(A.angle);ctx.drawImage(im,-shape[2]*k*.42,-shape[3]*k*.42,shape[2]*k*.84,shape[3]*k*.84);ctx.restore();}}
 mr27Blit(M.skin,0,{x:b.x,y:cy,w:shape[2]*k,h:shape[3]*k,rot:A.angle},b.flash,null,b);
 for(const part of M.parts)if(!part.dead){const p=mr27Shape(b,part.id);mr27Blit(M.skin,p.cell,p,Math.max(part.flash,b.flash||0),null,b);}
 mr27CoreDraw(b,mr27Shape(b,'core'));mr27Over(b);sa14Draw(b);shipBossMuzzleDraw(b);M.draws++;return true;
};
mr27Over=function(b){if(!sa14Storm(b)||!b._sa14)return SA14.base.over.apply(this,arguments);
 const H=b._s4war.shield,A=b._sa14,clk=b._mr27.clock,cy=(b._drawY??b.y);stage4ShieldSyncNodes(b);
 // CRISP ELECTRIC-BLUE CRACKLING LIGHTNING SHIELD (balanced alpha so it glows electric blue without blowing out pure white!)
 if(H&&(H.active||H.rearming||H.breakT>0)){
  const sh0='s4hq_storm_shield_0',sh1='s4hq_storm_shield_1';
  const baseA=H.active?.62:H.rearming?.60*clamp(H.rearmT/1.08,0,1):Math.min(.60,H.breakT*.60);
  const size=b.w*1.36*A.scale;
  if(XART.rdy(sh0)&&XART.rdy(sh1)){
   const cur=(Math.floor(clk*16)%2)?sh1:sh0,alt=cur===sh0?sh1:sh0;
   ctx.save();ctx.globalCompositeOperation='lighter';
   const halo=ctx.createRadialGradient(b.x,cy,size*.36,b.x,cy,size*.54);
   halo.addColorStop(0,'rgba(25,140,255,0)');
   halo.addColorStop(0.58,'rgba(45,185,255,'+(0.16*baseA).toFixed(3)+')');
   halo.addColorStop(1,'rgba(15,90,255,0)');
   ctx.fillStyle=halo;ctx.beginPath();ctx.arc(b.x,cy,size*.54,0,Math.PI*2);ctx.fill();
   ctx.globalAlpha=baseA;
   ctx.translate(b.x,cy);ctx.rotate(clk*0.85);
   ctx.drawImage(XART.get(cur),-size/2,-size/2,size,size);
   ctx.rotate(-clk*1.95);ctx.globalAlpha=baseA*0.36;
   ctx.drawImage(XART.get(alt),-size*.47,-size*.47,size*.94,size*.94);
   ctx.restore();
  }else{
   const key='s4w_lightning_shield_'+Math.floor(clk*12)%12;
   if(XART.rdy(key)){
    ctx.save();ctx.globalCompositeOperation='lighter';ctx.globalAlpha=baseA*.55;
    ctx.drawImage(XART.get(key),b.x-size/2,cy-size/2,size,size);ctx.restore();
   }
  }
  const arcN=H.active?4:2;
  for(let i=0;i<arcN;i++){
   const a=clk*1.6+i*(TAU/arcN)+Math.sin(clk*14+i*2.1)*.25;
   const r0=size*.34,len=size*.24+Math.sin(clk*22+i)*12;
   sa14BlueArc(b.x+Math.cos(a)*r0,cy+Math.sin(a)*r0,a+Math.PI*.36,len,clk*2.6+i*.43,0.62*baseA);
  }
 }
 // Ambient high-voltage storm bolts crackling across Storm Sovereign's hull capacitors & sky even after shield drops!
 if(!b.dead&&!b.enter){
  for(let k=0;k<2;k++){
   const phase=(clk*2.4+k*.5)%1;
   if(phase<.42){
    const ang=Math.floor(clk*6+k*3)*1.17+k*2.4;
    sa14BlueArc(b.x+Math.cos(ang)*32,cy+Math.sin(ang)*28,ang,95+((k*37)%55),clk*3.1+k,.55);
   }
  }
 }
 // Keep all four objective plates above the helpers that sit between them.
 for(const d of b._s4war.coreTurrets)if(!d.dead&&(d.materialize>.1||d._sg17?.move==='entry'))mr27HelperDraw(b,d);
 if(H&&(H.active||H.rearming)){
  const liveNodes=H.nodes.filter(n=>!n.dead);
  for(let i=0;i<liveNodes.length;i++){
   const n=liveNodes[i];
   mr27Blit('storm',5,{x:n.x,y:n.y,w:54*A.scale,h:54*A.scale,rot:(n.spin||0)/16*TAU},n.flash,null,b);
   mr27CoreDraw(b,{x:n.x,y:n.y,w:15*A.scale,h:34*A.scale,rot:(n.spin||0)/16*TAU});
   // Crisp high-voltage branched lightning bolt linking each live generator directly into Storm Sovereign's core!
   sa14BlueArc(n.x,n.y,Math.atan2(cy-n.y,b.x-n.x),Math.hypot(b.x-n.x,cy-n.y),clk*2.4+i*.37,.86);
   // Chain lightning jumping between adjacent live generators!
   if(liveNodes.length>=2){
    const nxt=liveNodes[(i+1)%liveNodes.length];
    const nd=Math.hypot(nxt.x-n.x,nxt.y-n.y);
    if(nd>30&&nd<360)sa14BlueArc(n.x,n.y,Math.atan2(nxt.y-n.y,nxt.x-n.x),nd,clk*2.9+i*.7,.48);
   }
  }
 }
 s4RevivalDraw1006(b);
};
function sa14BlueArc(x,y,angle,length,clock,alpha){
 const bk='s4hq_storm_bolt_'+(Math.abs(Math.floor(clock*18))%3);
 if(typeof XART!=='undefined'&&XART.rdy(bk)){
  const im=XART.get(bk),w=clamp(length*.42,24,78);
  ctx.save();ctx.imageSmoothingEnabled=false;ctx.translate(x,y);ctx.rotate(angle-Math.PI/2);
  ctx.globalCompositeOperation='lighter';ctx.globalAlpha=clamp(alpha,0,1);
  ctx.drawImage(im,-w/2,0,w,length);ctx.restore();return;
 }
 if(!XART.rdy('cfx_stage4_chain_lightning'))return;
 const im=XART.get('cfx_stage4_chain_lightning'),f=Math.floor(clock*18)%8,w=length*256/384;
 ctx.save();ctx.translate(x,y);ctx.rotate(angle-Math.PI/2);ctx.globalCompositeOperation='lighter';ctx.globalAlpha=alpha;
 ctx.drawImage(im,(f%4)*256,Math.floor(f/4)*384,256,384,-w/2,0,w,length);ctx.restore();
}
function sa14ChargeFx(b,p,glow,t){
 for(let i=0;i<4;i++){const angle=t*1.5+i*TAU/4;sa14BlueArc(p.x,p.y,angle,50+glow*85,t+i*.13,.4+glow*.4);}
 const key='s4w_lightning_ball_'+Math.floor(t*18)%16;if(XART.rdy(key)){const size=24+glow*42;ctx.save();ctx.globalCompositeOperation='lighter';ctx.drawImage(XART.get(key),p.x-size/2,p.y-size/2,size,size);ctx.restore();}
}
function sa14Draw(b){const R=b._er26,A=b._sa14;if(!A||b.dead||b.enter)return;
 const turn=A.escortTurn;
 if(sa14Mini(b)&&turn&&!turn.spawned){for(let i=0;i<sa14MiniCfg().helpers;i++){
  const x=camLeftX()+viewW()*(i%2?.82:.18);combatWarningDraw(b,{x,y:VH-12,ex:x,ey:PLAY.y+PLAY.h*.48,
   width:96,progress:clamp(turn.age,0,1),alertX:x,alertY:VH-48});}}
 if(R.warnings.length){
  for(const w of R.warnings){const p={x:w.x,y:w.y};combatWarningDraw(b,{...p,ex:p.x+Math.cos(w.angle)*VH,ey:p.y+Math.sin(w.angle)*VH,
   width:w.width,progress:w.progress,fieldOnly:true});
   if(w.helper)combatWarningDraw(w.helper,{x:w.helper.x,y:w.helper.y,ex:p.x,ey:VH,width:1,progress:w.progress,alertOnly:true,alertX:w.helper.x,alertY:w.helper.y-58});}
  if(R.warnings.length)combatWarningDraw(b,{x:b.x,y:b.y,ex:b.x,ey:VH,width:1,progress:R.warnings[0].progress,alertOnly:true,
   alertX:b.x,alertY:Math.max(PLAY.y+24,b.y-b.h*.46-22)});
 }
 if(A.glow>.02)sa14ChargeFx(b,shipBossMount(b,'C'),A.glow,R.clock);
 if((R.mode==='sa14-lock'&&R.t<R.warm)||(sa14Mini(b)&&R.mode==='sa14-rockets'&&R._sa14?.retina)){const T=R._sa14,k=clamp(R.t/Math.max(.05,R.warm),0,1),locked=T.retina?T.retina.locked:(R.t>=R.warm-.4),orbit=locked?0:(1-k)*24;
  const tx=T.retina?T.retina.x:T.aim.x,ty=T.retina?T.retina.y:T.aim.y;
  const x=tx+Math.cos(R.t*TAU*1.5)*orbit,y=ty+Math.sin(R.t*TAU*1.5)*orbit;
  ph8Icon(ctx,(locked?'retmb_':'retm_')+Math.floor(R.t*16)%4,x,y,locked?64:54);
  for(const id of ['rocketL','rocketR']){const p=mr27Part(b,id);if(p&&!p.dead){const q=mr27Shape(b,id);av3Muzzle(ctx,q.x+Math.sin(R.t*55)*2,q.y+10,28+k*20,'mg',R.t);}}
 }
}
const SA14_ER_DRAW=er26Draw;
er26Draw=function(b){const r=SA14_ER_DRAW.apply(this,arguments);if(sa14Owns(b)&&!sa14Storm(b))sa14Draw(b);return r;};
drawBG=function(){const r=SA14.base.bg.apply(this,arguments),b=sa14Owns(boss)&&bossActive?boss:sa14Owns(subBoss)&&subBossActive?subBoss:null,A=b?._sa14;
 if(A&&A.glow>.02&&!b.dead){ctx.save();ctx.fillStyle='rgba(1,4,17,'+(A.glow*.72)+')';ctx.fillRect(camLeftX()-40,viewFillY(),viewW()+80,viewFillH());ctx.restore();}return r;};
window.BOF_STAGE34_ASSAULT={stats:SA14,config:sa14Cfg,attack:sa14Attack};
const SA14_OVERFLIGHT_DRAW=stage4OverflightDraw;
stage4OverflightDraw=function(){if(sa14Storm(boss)&&!boss.dead&&boss._sa14?.depth)return mr27Draw(boss);
 return SA14_OVERFLIGHT_DRAW.apply(this,arguments);};
const SA14_FLIGHT_TIMING=vp12FireTiming;
vp12FireTiming=function(g,q){if(g.type==='peel-bomb')return{tell:.75,release:1.95+q.slot*.34,gap:.55};
 return SA14_FLIGHT_TIMING.apply(this,arguments);};
