/* stage9_tide_1210 - Stage 9 pacing pass (S9T10). window.S9T10_OFF=1 disables.
   Measured 1210: STAGES[9].boss is already 'currentbreaker' (the liquid humanoid, water guy) with the
   Tidal Sovereign as the miniboss. Natural run: waves 0-19s, miniboss enters at stageTimer 19 and the
   stage HOLDS (no waves at all) until it dies - an un-killed miniboss left minutes of empty sky.
   This layer only feeds a light, finite trickle of the stage's own authored interceptors while that
   miniboss hold drags on. Bosses, HP, attacks, rewards and the clear are untouched. */
(function(){
  'use strict';
  var CFG={easy:[0,99],normal:[2,6.5],hard:[3,5.2],furious:[4,4.2],insanity:[4,4.0]};
  var S={hold:0,cd:0};
  function off(){return !!window.S9T10_OFF;}
  function tick(dt){
    if(off()||typeof run==='undefined'||!run||run.stage!==9||state!=='play'){S.hold=0;return;}
    var mini=(typeof subBossActive!=='undefined'&&subBossActive&&typeof subBoss!=='undefined'&&subBoss&&!subBoss.dead);
    if(!mini||(typeof bossActive!=='undefined'&&bossActive)){S.hold=0;S.cd=0;return;}
    S.hold+=dt; if(S.hold<20)return;            // let the duel breathe first
    var c=CFG[(typeof diffKey==='string'&&diffKey)||'normal']||CFG.normal; if(!c[0])return;
    S.cd-=dt; if(S.cd>0)return; S.cd=c[1];
    var live=enemies.filter(function(e){return e&&!e.dead&&e._s9t10;}).length;
    if(live>=c[0]||typeof spawnEnemy!=='function')return;
    var l=(typeof camLeftX==='function'?camLeftX():0), w=(typeof viewW==='function'?viewW():VW);
    var x=l+w*(S.hold%2<1?0.18:0.82);
    var e=spawnEnemy('s9interceptor',x,-40); if(e)e._s9t10=1;
  }
  var base=window.updateEffects;
  if(typeof base==='function'){
    window.updateEffects=function(dt){var r=base.apply(this,arguments);try{tick(typeof dt==='number'&&isFinite(dt)?Math.min(dt,0.1):1/60);}catch(e){}return r;};
    try{updateEffects=window.updateEffects;}catch(e){}
  }
  window.S9T10={S:S,CFG:CFG};
})();
