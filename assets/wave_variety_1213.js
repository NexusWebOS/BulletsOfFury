/* wave_variety_1213 (WV13) - Stages 1-5 and 7-9 "no two runs alike" pass, built on the Stage 6
   rush model (stage6_rush_1210.js). window.WV13_OFF=1 disables everything; window.WV13_OFF_<n>=1
   disables one stage (e.g. WV13_OFF_3).
   Mike: "do a pass of all 9 stages enemy waves. We upgraded stage 6's, which was fantastic. ...
   I dont want each level to be predictable enemy patterns or hazards."

   Two halves, both using only enemies, art, sounds and hazard systems each stage already owns:

   A. THE AUTHORED PLAN, SHUFFLED PER RUN (applied to the live stagePlan after beginStage, so the
      buildStagePlan source text the regression suite reads is untouched):
      - time jitter per wave (never across the miniboss gate; Stage 1 stays map-gated, unjittered)
      - per-wave lane mirroring of aircraft (L+R-x, side entries flip with _side)
      - same-role type swaps (e.g. ash <-> cinderwasp, frigate <-> satellite)
      - Stage 8: the beats whose retired types spawn nothing get a random live hull instead.
      Delayed ripple spawns (aiDelay) keep the mirror/swap decision of the wave that queued them.

   B. A RANDOM EVENT DIRECTOR during regular waves (not one fixed timer per event - the next beat
      is drawn from a weighted pool, never repeating the last kind, at a jittered interval):
      - OVERFLIGHT: real stage aircraft fly in small and high, harmless, then ACTIVATE on a
        committed warning column with shake + thrust and dive into the fight (S6R10 model)
      - FLANK AMBUSH: a warned side lane, then side-entry aircraft (types that natively enter from
        the side), or a warned column with a quick top-entry file
      - BARRAGE: warned ground strikes in a random pattern (gap line / ring / walk / tracking)
        in the stage's own element (missile, lava, glacial, water, lightning)
      - STAGE SPECIAL: Stage 1 swoop pair, Stage 2 lava vents, Stage 3 cryo-eye drop, Stage 4
        roadside missile pad, Stage 5 meteor column, Stage 7 acid drop, Stage 8 rift pair,
        Stage 9 meteor shower with a moving corridor
      - chain blasts on kills in the stage palette (capped)
      Furious > Hard > Normal > Easy in cadence and size. Nothing runs during bosses, minibosses or
      their warning windows, cinematics, rival duels, debug fights, the Stage 5 gate run, or when
      the plan is empty (regression scenes that clear stagePlan). */
(function(){
'use strict';
const WV={stage:0,t:0,next:0,last:'',over:[],warn:[],chain:[],ctx:null,stat:{plan:0,mir:0,swap:0,fill:0,sq:0,amb:0,haz:0,sp:0,chain:0,err:0}};
window.WV13=WV;
const D=()=>(typeof diffKey!=='undefined'?diffKey:'normal');
const R=(a,b)=>a+Math.random()*(b-a);
const pick=a=>a[(Math.random()*a.length)|0];
// cadence = mean seconds between director beats; n = squad size; haz = barrage strikes (0 = none)
const TUNE={
  easy:    {beat:15,  n:2,haz:0,warn:1.25,swap:.18,mir:.35,jit:.45,cap:8},
  normal:  {beat:10.5,n:2,haz:3,warn:1.05,swap:.30,mir:.50,jit:.70,cap:10},
  hard:    {beat:8,   n:3,haz:4,warn:.92, swap:.40,mir:.50,jit:.90,cap:11},
  furious: {beat:6.2, n:4,haz:5,warn:.80, swap:.50,mir:.50,jit:1.0,cap:12},
  insanity:{beat:5.4, n:4,haz:6,warn:.74, swap:.55,mir:.50,jit:1.0,cap:13}
};
const tune=()=>TUNE[D()]||TUNE.normal;
/* Per stage: fly = which spawned types are aircraft (only those mirror); swap = same-role peers;
   squad = overflight types; side = types that natively accept a side entry (_side); file = column
   file types; kind = barrage element; pal = chain palette; cap = live-enemy ceiling for extras;
   w = director weights [overflight, ambush, barrage, special]. */
const CFG={
  1:{fly:/^s1jet/,swap:{s1jetdelta:['s1jetdelta_b'],s1jetdelta_b:['s1jetdelta']},
     squad:['s1jetdelta','s1jetdelta_b','s1jetbomber'],side:[],file:['s1jetdelta','s1jetdelta_b'],
     kind:'missile',pal:'orange',cap:7,w:[3,2,2,2],noJitter:true},
  2:{fly:/^(ash|skim|cinderwasp|lance|firejet1002|ac10firejet|basaltbomber|disc)$/,
     swap:{ash:['cinderwasp'],cinderwasp:['ash'],lance:['ac10firejet'],ac10firejet:['lance']},
     squad:['ash','cinderwasp'],side:['skim'],file:['cinderwasp','ash'],
     kind:'lava',pal:'red',cap:7,w:[2,3,0,1]},
  3:{fly:/^(sharddart|glaciercarrier|cryoeye|s3interceptor|ac10icejet)$/,
     swap:{sharddart:['s3interceptor'],s3interceptor:['sharddart']},
     squad:['sharddart','s3interceptor'],side:[],file:['sharddart','s3interceptor'],
     kind:'glacial',pal:'blue',w:[3,2,2,2]},
  4:{fly:/^s4(interceptor|rocket|bomber|heavyjet|command|airfield|barrel)$/,
     swap:{s4interceptor:['s4rocket'],s4rocket:['s4interceptor'],s4heavyjet:['s4command'],s4command:['s4heavyjet']},
     squad:['s4interceptor','s4rocket','s4command'],side:['s4interceptor','s4bomber'],file:['s4interceptor','s4rocket'],
     kind:'missile',pal:'orange',w:[3,2,3,2]},
  5:{fly:/^s5/,
     swap:{s5frigate:['s5satellite'],s5satellite:['s5frigate'],s5gravity:['s5portalmine'],s5portalmine:['s5gravity'],s5leech:['s5rammer'],s5rammer:['s5leech']},
     squad:['s5interceptor','s5skimmer'],side:['s5skimmer','s5repair'],file:['s5interceptor','s5rammer'],
     kind:'lightning',pal:'purple',cap:10,w:[3,2,2,3]},
  7:{fly:/^(s7skimmer|s7missilejet|s8crescent|s7sampler|s7serpent|s7lamprey|s7mine|s7canister)$/,
     swap:{s7lamprey:['s7sampler'],s7sampler:['s7lamprey'],s7serpent:['s7skimmer'],s7skimmer:['s7serpent']},
     squad:['s7skimmer','s7serpent','s8crescent'],side:['s7skimmer','s7sampler'],file:['s7skimmer','s7lamprey'],
     kind:'water',pal:'green',w:[3,3,2,2]},
  8:{fly:/./,
     swap:{s8interceptor:['s8needlejet','s8crescent'],s8needlejet:['s8interceptor','s8skull'],s8scout:['s8parasite','s8skull'],
           s8skull:['s8needlejet','s8scout'],s8hunter:['s8symbiote','s8laserharrier'],s8symbiote:['s8hunter'],s8crescent:['s8interceptor']},
     fillLight:['s8needlejet','s8skull','s8crescent','s8parasite','s8scout'],
     fillMed:['s8hunter','s8symbiote','s8laserharrier','s8furnacemaw'],
     squad:['s8interceptor','s8needlejet','s8crescent'],side:['s8spread'],file:['s8needlejet','s8skull'],
     kind:'lightning',pal:'purple',cap:9,w:[3,2,2,2],lock:[10,13,27,41]},
  9:{fly:/./,
     swap:{s9interceptor:['s9comet'],s9comet:['s9interceptor'],s9ring:['s9beacon'],s9beacon:['s9ring'],
           s9gunship:['s9prism'],s9prism:['s9gunship']},
     squad:['s9interceptor','s9comet'],side:['s9comet'],file:['s9interceptor','s9comet'],
     kind:'lightning',pal:'purple',cap:12,w:[2,2,1,3],jit:.25}
};
const on=n=>!window.WV13_OFF&&!window['WV13_OFF_'+n]&&!!CFG[n];
function g(name){try{return eval(name);}catch(_){return undefined;}}   // optional globals
function sfx(k,v){
  try{
    if(typeof Audio!=='undefined'&&Audio.SFX&&typeof Audio.SFX[k]==='function'){Audio.SFX[k]();return;}
    if(typeof Snd!=='undefined'&&Snd&&Snd.play)Snd.play(k,v==null?1:v);
  }catch(_){}
}
function rumble(m,ms){
  try{for(const pad of navigator.getGamepads?.()||[])if(pad?.vibrationActuator?.playEffect)
    pad.vibrationActuator.playEffect('dual-rumble',{duration:ms,strongMagnitude:m,weakMagnitude:m*.6}).catch(()=>{});}catch(_){}
}
function liveCount(){let n=0;try{for(const e of enemies)if(e&&!e.dead&&e._dyingT==null&&!e._prop)n++;}catch(_){}return n;}

// ---------------------------------------------------------------- gates
function regular(){
  try{
    const n=run&&run.stage;
    if(!on(n)||run._gp4StageX)return false;
    if(state!==GS.PLAY)return false;
    if(bossActive||subBossActive||bossWarned||bossDefeated||(warnT>0)||stageEnding||(typeof _s2BossSeq!=='undefined'&&_s2BossSeq)||(typeof v31CarrierActive==='function'&&v31CarrierActive()))return false;
    // Stage 2 calm recoup window right before the Giant Volcanic Carrier set-piece (27.5s..33.0s)
    if(n===2&&stageTimer>=27.5&&stageTimer<=33.0)return false;
    const th=g('thaw');if(g('story')||g('fb2Talk')||g('debugFight')||(th&&!th.done))return false;
    const RV=g('Rival24');if(RV&&RV.duel)return false;
    const CD=g('BOFCinematicDirector');if(CD&&CD.live)return false;
    if(typeof tutLive==='function'&&tutLive())return false;
    if(!Array.isArray(stagePlan)||!stagePlan.length)return false;
    const L=curStage&&curStage.length||60;
    if(stageTimer<3.5||stageTimer>L-5)return false;
    // leave the miniboss (SUBBOSS or ARSENAL_MINIS) its runway: no extras from 3.5 s before its slot until it is beaten
    const SB=SUBBOSS&&SUBBOSS[n];
    if(SB&&!subBossDone&&(subBossTriggered||stageTimer>=L*SB.at-3.5))return false;
    const AM=(typeof ARSENAL_MINIS!=='undefined'&&ARSENAL_MINIS&&ARSENAL_MINIS[n])?(typeof AMINI_CFG!=='undefined'&&AMINI_CFG&&AMINI_CFG[ARSENAL_MINIS[n]]):null;
    if(AM&&!subBossDone&&(subBossTriggered||stageTimer>=L*AM.at-3.5))return false;
    if(n===5){const s=g('s5run');if(s&&!s.done)return false;if(run._heartMode)return false;}
    return true;
  }catch(_){return false;}
}

// ---------------------------------------------------------------- A. plan shuffle
const rawSpawn=spawnEnemy;
spawnEnemy=function(type,x,y,opt){
  const C=WV.ctx;
  if(C&&typeof type==='string'){
    try{
      const cfg=CFG[C.stage];
      const peers=cfg.swap&&cfg.swap[type];
      if(peers&&C.swap){type=pick(peers);WV.stat.swap++;}
      if(C.mirror&&cfg.fly.test(type)&&Number.isFinite(x)){
        x=camLeftX()+camRightX()-x;
        if(opt&&typeof opt==='object'&&opt._side){opt=Object.assign({},opt,{_side:-opt._side});}
        WV.stat.mir++;
      }
    }catch(_){}
  }
  const e=rawSpawn.call(this,type,x,y,opt);
  if(C&&e)C.n++;
  return e;
};
if(typeof aiDelay==='function'){
  const rawDelay=aiDelay;
  aiDelay=function(t,fn){
    const C=WV.ctx;
    if(C&&typeof fn==='function'){C.delayed=true;const f=fn;fn=function(){const was=WV.ctx;WV.ctx=Object.assign({},C,{n:0});try{return f.apply(this,arguments);}finally{WV.ctx=was;}};}
    return rawDelay.call(this,t,fn);
  };
}
function wrapWave(w,n,T){
  const orig=w.fn;if(typeof orig!=='function'||orig._wv13)return;
  const cfg=CFG[n];
  const mirror=Math.random()<T.mir,swap=Math.random()<T.swap;
  const fn=function(){
    if(!on(n)||!run||run.stage!==n||(typeof state!=='undefined'&&state!==GS.PLAY))return orig.apply(this,arguments);
    const was=WV.ctx;const C=WV.ctx={stage:n,mirror,swap,n:0,delayed:false};
    try{return orig.apply(this,arguments);}
    finally{
      WV.ctx=was;
      // Stage 8: retired types make some authored beats spawn nothing. Field a live hull instead.
      if(n===8&&C.n===0&&!C.delayed&&w.t>2&&w.t<(curStage.length||60)-4){
        try{const pool=Math.random()<.65?cfg.fillLight:cfg.fillMed,L=camLeftX(),Rr=camRightX();
          const cnt=pool===cfg.fillLight&&Math.random()<.5?2:1;
          for(let i=0;i<cnt;i++)rawSpawn(pick(pool),L+(Rr-L)*(cnt===1?R(.3,.7):(i?R(.62,.8):R(.2,.38))),-90-i*40,{});
          WV.stat.fill++;}catch(_){}
      }
    }
  };
  fn._wv13=true;
  // keep probes that read a row's source text working
  fn.toString=function(){return Function.prototype.toString.call(orig);};
  for(const k of Object.keys(orig))fn[k]=orig[k];
  w.fn=fn;
}
function shufflePlan(n){
  if(!on(n)||!Array.isArray(stagePlan)||!stagePlan.length||run._gp4StageX||stagePlan._wv13)return;
  const T=tune(),cfg=CFG[n],SB=SUBBOSS&&SUBBOSS[n],gate=SB&&Number.isFinite(SB.afterWaveTime)?SB.afterWaveTime:null;
  const L=curStage&&curStage.length||60,jit=cfg.jit!=null?Math.min(cfg.jit,T.jit):T.jit;
  for(const w of stagePlan){
    if(!w)continue;
    if(!cfg.noJitter&&Number.isFinite(w.t)&&!(cfg.lock&&cfg.lock.includes(w.t))&&w.t>1.2&&w.t<L-4.5){
      let t=w.t+R(-jit,jit);
      if(gate!=null){if(w.t<=gate)t=Math.min(t,gate);else t=Math.max(t,gate+.01);}
      w._wv13t0=w.t;w.t=Math.max(.6,t);
    }
    wrapWave(w,n,T);
  }
  // stable re-sort (same rule as _planSorted)
  const idx=stagePlan.map((w,i)=>[w,i]).sort((a,b)=>(a[0].t-b[0].t)||(a[1]-b[1]));
  for(let i=0;i<idx.length;i++)stagePlan[i]=idx[i][0];
  stagePlan._wv13=true;WV.stat.plan++;
}
const rawBegin=beginStage;
beginStage=function(num){
  WV.over.length=WV.warn.length=WV.chain.length=0;WV.ctx=null;
  const r=rawBegin.apply(this,arguments);
  try{const n=run&&run.stage;WV.stage=n;WV.t=0;WV.last='';WV.next=R(4.5,8.5);
    if(on(n))shufflePlan(n);}catch(e){WV.stat.err++;WV.stat.why=String(e);}
  return r;
};

// ---------------------------------------------------------------- B. event director
function spawnHeld(type,x,y){
  const e=rawSpawn(type,x,y,{});if(!e)return null;
  const i=enemies.indexOf(e);if(i>=0)enemies.splice(i,1);
  return e;
}
// OVERFLIGHT: small and high on a shallow diagonal, then a committed warning column, scale in, dive.
function overflight(n){
  const cfg=CFG[n],T=tune(),L=camLeftX(),Rr=camRightX(),top=viewTopY();
  const type=pick(cfg.squad),fromLeft=Math.random()<.5,cnt=Math.max(1,Math.min(T.n,cfg.cap?T.n:T.n));
  const lanes=[];for(let i=0;i<cnt;i++)lanes.push(L+70+(Rr-L-140)*((i+.5)/cnt)+R(-26,26));
  if(Math.random()<.5)lanes.reverse();
  for(let i=0;i<cnt;i++){
    const e=spawnHeld(type,(L+Rr)/2,-220);if(!e)continue;
    const lane=lanes[i],x0=fromLeft?L-80:Rr+80,y0=top+R(30,70);
    e._wv13O={t:-i*.16,fly:R(.8,1.15),warn:T.warn,x0,y0,lane,y1:top+96,act:false};
    e.x=x0;e.y=y0;e.vx=e.vy=0;WV.over.push(e);
  }
  sfx('tlvJetThrust',.7);WV.stat.sq++;
}
function tickOver(dt){
  for(let i=WV.over.length-1;i>=0;i--){
    const e=WV.over[i],O=e._wv13O;O.t+=dt;if(O.t<0)continue;
    if(O.t<O.fly){const u=O.t/O.fly,k=u*u*(3-2*u);e.x=O.x0+(O.lane-O.x0)*k;e.y=O.y0+(O.y1-30-O.y0)*k;continue;}
    if(!O.act){O.act=true;try{shake=Math.max(shake,6);}catch(_){}sfx('enemyApproach');}
    const a=O.t-O.fly;O.at=a;e.x=O.lane;e.y=O.y1-30+30*Math.min(1,a/O.warn);
    if(a<O.warn)continue;
    WV.over.splice(i,1);delete e._wv13O;
    e.y=O.y1;enemies.push(e);rumble(.4,130);sfx('tlvJetThrust',.9);
    try{explode(e.x,e.y-10,20,CFG[WV.stage]?.pal||'orange',null,null,null,null,true);}catch(_){}
  }
}
// FLANK AMBUSH: side lane warning then side entries; or a warned column with a quick file.
function ambush(n){
  const cfg=CFG[n],T=tune(),L=camLeftX(),Rr=camRightX(),top=viewTopY();
  const cnt=Math.max(2,Math.min(4,T.n));
  if(cfg.side.length&&Math.random()<.6){
    const side=Math.random()<.5?1:-1,type=pick(cfg.side),y=top+VH*R(.14,.34);
    WV.warn.push({kind:'side',t:0,dur:T.warn,x:side>0?L:Rr,y,ex:side>0?Rr:L,ey:y,width:22,
      fire(){for(let i=0;i<Math.min(cnt,3);i++)rawSpawn(type,side>0?L-70-i*60:Rr+70+i*60,y+i*28,{_side:side,_stagger:i*.22});}});
  }else{
    const x=Math.max(L+60,Math.min(Rr-60,(typeof player!=='undefined'?player.x:(L+Rr)/2)+R(-140,140))),type=pick(cfg.file);
    WV.warn.push({kind:'col',t:0,dur:T.warn,x,y:top,ex:x,ey:top+VH,width:28,
      fire(){for(let i=0;i<cnt;i++)rawSpawn(type,x+(i%2?18:-18),-60-i*70,{});}});
  }
  sfx('bossWeaponCharge');WV.stat.amb++;
}
// BARRAGE: warned ground strikes in the stage element, random shape every time.
function barrage(n){
  if(typeof groundTargetingSpawn!=='function')return false;
  const cfg=CFG[n],T=tune(),cnt=T.haz;if(!cnt)return false;
  const L=camLeftX()+44,Rr=camRightX()-44,py=player.y,px=player.x,warn=Math.max(.95,1.6*T.warn+.25);
  const base={kind:cfg.kind,warn,track:false,owner:WV};
  const shape=pick(['gap','ring','walk','track']);
  const pts=[];
  if(shape==='gap'){const m=cnt+1,gap=(Math.random()*m)|0;for(let i=0;i<m;i++)if(i!==gap)pts.push({x:L+(Rr-L)*(i/(m-1)),y:py,delay:i*.05});}
  else if(shape==='ring'){const r=R(110,150),off=R(0,Math.PI*2);for(let i=0;i<cnt;i++){const a=off+i*Math.PI*2/(cnt+1);pts.push({x:Math.max(L,Math.min(Rr,px+Math.cos(a)*r)),y:py+Math.sin(a)*r*.55,delay:i*.07});}}
  else if(shape==='walk'){const dir=Math.random()<.5?1:-1;for(let i=0;i<cnt;i++)pts.push({x:dir>0?L+(Rr-L)*(i/(cnt-1||1)):Rr-(Rr-L)*(i/(cnt-1||1)),y:py+R(-40,40),delay:i*.22});}
  else{for(let i=0;i<Math.min(3,cnt);i++)pts.push({x:px,y:py,delay:i*.55,track:true,trackFor:.5});}
  for(const p of pts)groundTargetingSpawn(Object.assign({},base,p));
  try{Audio.SFX&&Audio.SFX.groundBombLock&&Audio.SFX.groundBombLock();}catch(_){}
  WV.stat.haz++;WV.stat.hazShape=shape;return true;
}
// STAGE SPECIALS: each stage's own set piece, fired at a random moment instead of a fixed one.
function special(n){
  const L=camLeftX(),Rr=camRightX(),side=Math.random()<.5?-1:1;
  try{
    switch(n){
      case 1: if(typeof fb9SwoopPair==='function'){fb9SwoopPair();break;}return false;
      case 2: if(typeof s2VentSpawn==='function'){s2VentSpawn(side);if(D()!=='easy'&&Math.random()<.5)s2VentSpawn(-side);sfx('s2GeyserWarn');break;}return false;
      case 3: rawSpawn('cryoeye',L+(Rr-L)*R(.25,.75),-70,{});break;
      case 4: if(typeof hm17Spawn==='function'&&hm17Spawn(side))break;return barrage(n);
      case 5:{const x=L+(Rr-L)*R(.2,.8);
        WV.warn.push({kind:'col',t:0,dur:tune().warn+.2,x,y:viewTopY(),ex:x,ey:viewTopY()+VH,width:60,
          fire(){if(typeof l5RockSpawn!=='function')return;l5RockSpawn(x,true);l5RockSpawn(x+R(-90,90),false);
            if(D()!=='easy')l5RockSpawn(x+R(-120,120),false);sfx('expBig');}});break;}
      case 7:{const x=L+(Rr-L)*R(.2,.8),T=tune();
        WV.warn.push({kind:'col',t:0,dur:T.warn,x,y:viewTopY(),ex:x,ey:viewTopY()+VH,width:30,
          fire(){rawSpawn(pick(['s8crescent','s7skimmer']),x,-70,{});sfx('enemyToxicSpit');}});
        if(typeof groundTargetingSpawn==='function')for(let i=0;i<2;i++)groundTargetingSpawn({kind:'water',x:x+(i?70:-70),y:player.y,warn:1.3,track:false,delay:.4+i*.2,owner:WV});
        break;}
      case 8:{const T=tune(),cfg=CFG[8];
        for(const s of [-1,1]){const x=s<0?L+(Rr-L)*R(.15,.35):L+(Rr-L)*R(.65,.85);
          WV.warn.push({kind:'col',t:0,dur:T.warn+.15,x,y:viewTopY(),ex:x,ey:viewTopY()+VH,width:26,
            fire(){rawSpawn(pick(cfg.fillLight),x,-80,{});}});}
        sfx('combatModule0927');break;}
      case 9: if(typeof s9MeteorShower==='function'){const W=worldWidth();s9MeteorShower(W*R(.25,.75),(Math.random()*6)|0);break;}return false;
      default:return false;
    }
  }catch(e){WV.stat.err++;WV.stat.why=String(e);return false;}
  WV.stat.sp++;return true;
}
function director(n){
  const cfg=CFG[n],T=tune();
  const kinds=['over','amb','haz','sp'];
  const wts=cfg.w.map((w,i)=>kinds[i]===WV.last?0:(kinds[i]==='haz'&&!T.haz?0:w));
  let sum=wts.reduce((a,b)=>a+b,0),r=Math.random()*sum,k='over';
  for(let i=0;i<4;i++){r-=wts[i];if(r<=0){k=kinds[i];break;}}
  let ok=false;
  if(k==='over'){if(WV.over.length<6){overflight(n);ok=true;}}
  else if(k==='amb'){ambush(n);ok=true;}
  else if(k==='haz'){ok=barrage(n);}
  else ok=special(n);
  if(ok)WV.last=k;
  // jittered spacing: never a metronome
  WV.next=T.beat*R(.6,1.4);
}
function tickWarn(dt){
  for(let i=WV.warn.length-1;i>=0;i--){
    const q=WV.warn[i];q.t+=dt;
    try{combatWarningTick(q,'wv13',q.t,q.dur,q.quiet);q.quiet=true;}catch(_){}
    if(q.t<q.dur)continue;
    WV.warn.splice(i,1);
    try{q.fire();}catch(e){WV.stat.err++;WV.stat.why=String(e);}
  }
}
function tickChain(dt){
  for(let i=WV.chain.length-1;i>=0;i--){const c=WV.chain[i];c.t-=dt;
    if(c.t<=0){WV.chain.splice(i,1);try{explode(c.x,c.y,c.s,c.p,null,null,null,null,true);}catch(_){}}}
}
const rawUpdate=window.updatePlay;
window.updatePlay=function(dt){
  const r=rawUpdate.apply(this,arguments);
  try{
    const d=Math.min(dt||0,.05),n=run&&run.stage;
    if(n!==WV.stage){WV.stage=n;WV.over.length=WV.warn.length=0;}
    tickChain(d);
    if(!regular()){
      // a squad already in the air is dropped (never left hanging) when a fight or scene takes over
      if(WV.over.length)WV.over.length=0;
      if(WV.warn.length)WV.warn.length=0;
      return r;
    }
    WV.t+=d;tickOver(d);tickWarn(d);
    const cfg=CFG[n],cap=Math.min(cfg.cap||99,tune().cap);
    WV.next-=d;
    if(WV.next<=0){
      if(liveCount()+WV.over.length<cap&&!WV.warn.length)director(n);
      else WV.next=R(1.2,2.4);
    }
  }catch(e){WV.stat.err++;WV.stat.why=String(e);}
  return r;
};
const rawKill=window.killEnemy;
window.killEnemy=function(e){
  const r=rawKill.apply(this,arguments);
  try{
    const n=run&&run.stage;
    if(on(n)&&!run._gp4StageX&&e&&!e._prop&&!bossActive&&WV.chain.length<10&&e!==subBoss){
      const s=Math.max(e.w||30,e.h||30),p=CFG[n].pal;
      WV.chain.push({t:.09,x:e.x+R(-.35,.35)*s,y:e.y+R(-.35,.35)*s,s:s*R(.4,.6),p});
      if(s>=100){for(let k=0;k<2;k++)WV.chain.push({t:.2+k*.13,x:e.x+R(-.5,.5)*s,y:e.y+R(-.4,.4)*s,s:s*R(.6,.85),p});
        try{shake=Math.max(shake,6);}catch(_){}rumble(.6,200);}
      WV.stat.chain++;
    }
  }catch(_){}
  return r;
};
// ---------------------------------------------------------------- draw (world transform)
function drawOver(){
  for(const e of WV.over){const O=e._wv13O;if(!O||O.t<0)continue;
    let sc=.45,al=.78;
    if(O.act){const k=Math.min(1,O.at/O.warn);sc=.45+.55*k*k;al=.8+.2*k;
      const fl=(Math.floor(O.at*12)%2)?.30:.16;
      ctx.save();ctx.fillStyle=k<.5?`rgba(255,220,60,${fl})`:`rgba(255,40,40,${fl})`;
      ctx.fillRect(O.lane-26,O.y1,52,viewTopY()+VH-O.y1);ctx.restore();}
    ctx.save();ctx.globalAlpha=al;ctx.translate(e.x,e.y);ctx.scale(sc,sc);ctx.translate(-e.x,-e.y);
    try{drawEnemy(e);}catch(_){}
    ctx.restore();
  }
}
function drawWarn(){
  for(const q of WV.warn){
    try{combatWarningDraw(q,{x:q.x,y:q.y,ex:q.ex,ey:q.ey,progress:q.t/q.dur,width:q.width,fieldOnly:true});}
    catch(_){ctx.save();ctx.fillStyle='rgba(255,60,40,.18)';ctx.fillRect(Math.min(q.x,q.ex)-q.width/2,Math.min(q.y,q.ey),Math.abs(q.ex-q.x)+q.width,Math.abs(q.ey-q.y)+q.width);ctx.restore();}
  }
}
const rawDB=window.drawBullets;
window.drawBullets=function(){
  try{if((WV.over.length||WV.warn.length)&&regular()){drawWarn();drawOver();}}catch(_){}
  return rawDB.apply(this,arguments);
};
})();
