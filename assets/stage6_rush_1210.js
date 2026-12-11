/* stage6_rush_1210 (S6R10) - Stage 6 "high speed" pass. window.S6R10_OFF=1 disables.
   Mike: "stage 6 needs to be high speed action and explosions and bomber planes and stealth fighters and
   those laser jets flying over us and then activating and scaling in and being intense, rumbling,
   turbulence/wind turbine sounds for the aircrafts."
   - speed streaks + turbulence/turbine loops during regular waves (existing carrierTurbine/turbCarrier1002)
   - OVERFLIGHT SQUADRONS: real L6 fleet units (authored n6v art) fly small and high over the player,
     harmless, then ACTIVATE: a committed warning lane, jet-wash + shake, scale into the combat plane
     and join the wave as normal enemies. Furious > Hard > Normal in count and cadence.
   - extra bomber/stealth strike passes through the existing s6StrikeSpawn (warned ground strikes)
   - chain blasts on Stage-6 kills (existing explode(), capped)
   No new art, no game.js edits. Draws once per frame from the drawBullets wrapper (world transform). */
(function(){
'use strict';
const S6R={over:[],t:0,nextSq:4,nextStrike:9,loop:false,chain:[],streak:[],stat:{sq:0,act:0,strike:0,chain:0}};
window.S6R10=S6R;
const D=()=>(typeof diffKey!=='undefined'?diffKey:'normal');
const TUNE={easy:{sq:15,n:2,strike:0},normal:{sq:12,n:2,strike:22},hard:{sq:9,n:3,strike:15},furious:{sq:7,n:4,strike:11},insanity:{sq:6,n:4,strike:9}};
const tune=()=>TUNE[D()]||TUNE.normal;
const FLEET=['l6v_s0','l6v_s2','l6v_r0','l6v_r2','l6v_b0','l6v_b2'];
function live(){
  if(window.S6R10_OFF) return false;
  try{
    if(typeof run==='undefined'||!run||run.stage!==6) return false;
    if(typeof state!=='undefined'&&state!==GS.PLAY) return false;
    if(typeof bossActive!=='undefined'&&bossActive) return false;
    if(typeof subBossActive!=='undefined'&&subBossActive) return false;
    if(typeof s6Opening!=='undefined'&&s6Opening) return false;
    if(typeof Rival24!=='undefined'&&Rival24&&Rival24.duel) return false;
    return true;
  }catch(e){return false;}
}
function sfx(k){try{if(typeof Snd!=='undefined'&&Snd.play)Snd.play(k);}catch(e){}}
function loops(on){
  if(on===S6R.loop) return; S6R.loop=on;
  try{ if(typeof Snd==='undefined') return;
    if(on){Snd.loopOn('carrierTurbine',.30);Snd.loopOn('turbCarrier1002',.26);}
    else{Snd.loopOff('carrierTurbine');Snd.loopOff('turbCarrier1002');}
  }catch(e){}
}
function spawnSquad(){
  const T=tune(),L=camLeftX(),R=camRightX(),n=T.n,fromLeft=Math.random()<.5;
  const type=FLEET[(Math.random()*FLEET.length)|0];
  for(let i=0;i<n;i++){
    const e=spawnEnemy(type,(L+R)/2,-200);if(!e) continue;
    const ix=enemies.indexOf(e);if(ix>=0)enemies.splice(ix,1);   // held out of combat while overhead
    const lane=L+60+(R-L-120)*((i+.5)/n);
    e._s6rO={t:0,dur:1.6+i*.22,x0:fromLeft?L-40:R+40,lane,y0:VH*.62-i*26,y1:60+((i*37)%60)};
    e.x=e._s6rO.x0;e.y=e._s6rO.y0;e.vx=0;e.vy=0;
    S6R.over.push(e);
  }
  sfx('jetWash1002');S6R.stat.sq++;
}
function activate(e){
  const O=e._s6rO;O.act=true;O.at=0;
  e.x=O.lane;e.y=O.y1;e.t=0;
  try{shake=Math.max(shake,7);}catch(_){}
  sfx('tlvJetThrust');S6R.stat.act++;
}
function tickOver(dt){
  for(let i=S6R.over.length-1;i>=0;i--){
    const e=S6R.over[i],O=e._s6rO;O.t+=dt;
    if(!O.act){
      const k=Math.min(1,O.t/O.dur),s=k*k*(3-2*k);
      e.x=O.x0+(O.lane-O.x0)*s;e.y=O.y0+(O.y1-O.y0)*s;
      if(k>=1)activate(e);
    }else{
      O.at+=dt;
      const warn=D()==='furious'||D()==='insanity'?.55:D()==='hard'?.7:.85;
      if(O.at>=warn){ // join the combat plane as an ordinary unit
        S6R.over.splice(i,1);delete e._s6rO;e._s6rIn=0.35;
        e.vy=Math.max(e.vy||0,1.1);
        if(D()==='hard'||D()==='furious'||D()==='insanity')e.vy*=1.25;
        enemies.push(e);
        try{explode(e.x,e.y-10,22,'orange',null,null,null,null,true);}catch(_){}
      }
    }
  }
}
function chainBlast(dt){
  for(let i=S6R.chain.length-1;i>=0;i--){const c=S6R.chain[i];c.t-=dt;
    if(c.t<=0){S6R.chain.splice(i,1);try{explode(c.x,c.y,c.s,c.p,null,null,null,null,true);}catch(_){}}}
}
// ---- update
const _up=window.updatePlay;
window.updatePlay=function(dt){
  const r=_up.apply(this,arguments);
  try{
    const on=live();loops(on&&!(typeof player!=='undefined'&&player.dead));
    if(!on){ if(S6R.over.length&&(typeof run==='undefined'||run.stage!==6||bossActive))S6R.over.length=0; chainBlast(dt||0); return r; }
    const d=Math.min(dt||0,.05);S6R.t+=d;
    S6R.nextSq-=d;if(S6R.nextSq<=0&&S6R.over.length<6&&enemies.length<14){spawnSquad();S6R.nextSq=tune().sq*(.85+Math.random()*.3);}
    const st=tune().strike;
    if(st&&typeof s6StrikeSpawn==='function'){S6R.nextStrike-=d;
      if(S6R.nextStrike<=0){S6R.nextStrike=st*(.8+Math.random()*.4);
        const live2=enemies.filter(e=>e&&e._s6Strike&&!e.dead).length;
        if(live2<2&&s6StrikeSpawn(['north','south','east','west'][(Math.random()*4)|0])){S6R.stat.strike++;sfx('jetWash1002');}}}
    tickOver(d);chainBlast(d);
    for(const e of enemies){if(e&&e._s6rIn>0)e._s6rIn-=d;}
  }catch(err){}
  return r;
};
// ---- chain blasts on kills
const _kill=window.killEnemy;
window.killEnemy=function(e){
  const r=_kill.apply(this,arguments);
  try{ if(!window.S6R10_OFF&&run&&run.stage===6&&e&&S6R.chain.length<10){
    const s=Math.max(e.w||30,e.h||30);
    for(let k=0;k<2;k++)S6R.chain.push({t:.08+k*.11,x:e.x+(Math.random()-.5)*s*.8,y:e.y+(Math.random()-.5)*s*.8,s:s*(.45+Math.random()*.25),p:k?'orange':'red'});
    shake=Math.max(shake,3);S6R.stat.chain++;
  }}catch(_){}
  return r;
};
// ---- draw (world transform, once per frame)
function drawStreaks(){
  const L=camLeftX(),R=camRightX();
  while(S6R.streak.length<26)S6R.streak.push({x:L+Math.random()*(R-L),y:Math.random()*VH,l:30+Math.random()*70,v:900+Math.random()*700});
  ctx.save();ctx.globalCompositeOperation='lighter';ctx.strokeStyle='rgba(190,215,255,0.16)';ctx.lineWidth=1.5;ctx.beginPath();
  const dt=1/60;
  for(const s of S6R.streak){s.y+=s.v*dt;if(s.y-s.l>VH){s.y=-10;s.x=L+Math.random()*(R-L);}
    if(s.x<L||s.x>R)s.x=L+Math.random()*(R-L);
    ctx.moveTo(s.x,s.y-s.l);ctx.lineTo(s.x,s.y);}
  ctx.stroke();ctx.restore();
}
function drawOver(){
  for(const e of S6R.over){const O=e._s6rO;if(!O)continue;
    let sc,al;
    if(!O.act){sc=.42;al=.75;}
    else{const warn=D()==='furious'?.55:D()==='hard'?.7:.85,k=Math.min(1,O.at/warn);sc=.42+.58*k*k;al=.8+.2*k;
      // committed warning lane down the jet's column, flashing toward red
      const fl=(Math.floor(O.at*12)%2)?.30:.16;
      ctx.save();ctx.fillStyle=k<.5?`rgba(255,220,60,${fl})`:`rgba(255,40,40,${fl})`;
      ctx.fillRect(O.lane-26,O.y1,52,VH-O.y1);ctx.restore();}
    ctx.save();ctx.globalAlpha=al;
    // shadow of the high jet on the deck
    ctx.translate(e.x,e.y);ctx.scale(sc,sc);ctx.translate(-e.x,-e.y);
    try{drawEnemy(e);}catch(_){}
    ctx.restore();
  }
}
const _db=window.drawBullets;
window.drawBullets=function(){
  try{ if(live()){drawStreaks();} if(S6R.over.length&&!window.S6R10_OFF)drawOver(); }catch(_){}
  return _db.apply(this,arguments);
};
})();
