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
    During carrier and drop passes the assault clock owns the airspace. */
(function(){
'use strict';
const S6R={over:[],t:0,nextSq:4,nextStrike:9,beat:14,beatKind:0,loop:false,chain:[],streak:[],stat:{sq:0,act:0,strike:0,chain:0}};
window.S6R10=S6R;
const D=()=>(typeof diffKey!=='undefined'?diffKey:'normal');
const TUNE={easy:{sq:13,n:2,strike:0},normal:{sq:10,n:2,strike:18},hard:{sq:7.6,n:3,strike:13},furious:{sq:5.8,n:4,strike:9},insanity:{sq:5,n:4,strike:8}};
const tune=()=>TUNE[D()]||TUNE.normal;
const FLEET=['l6v_s0','l6v_s2','l6v_r0','l6v_b0'];
const rushBegin=beginStage;
beginStage=function(){
 S6R.over.length=S6R.chain.length=S6R.streak.length=0;
 Object.assign(S6R,{t:0,nextSq:3,nextStrike:7,beat:14,beatKind:0});
 return rushBegin.apply(this,arguments);
};
function live(){
  if(window.S6R10_OFF) return false;
  try{
    if(typeof run==='undefined'||!run||run.stage!==6||run._gp4StageX||sc12Blocked()||carrierAssaultHold111()) return false;
    if(typeof state!=='undefined'&&state!==GS.PLAY){S6R.why='state';return false;}
    if(typeof bossActive!=='undefined'&&bossActive){S6R.why='boss';return false;}
    if(typeof subBossActive!=='undefined'&&subBossActive){S6R.why='sub';return false;}
    if(typeof s6Opening!=='undefined'&&s6Opening){S6R.why='opening';return false;}
    if(typeof Rival24!=='undefined'&&Rival24&&Rival24.duel) return false;
    return true;
  }catch(e){return false;}
}
function sfx(k){try{if(typeof Snd!=='undefined'&&Snd.play)Snd.play(k);}catch(e){}}
/* ⚠ Snd.loopOn grants only 2 frames of grace (L.hold=2) and loopTick fades the loop once it runs out,
   so a loop must be re-asserted EVERY FRAME it should play. The first cut called it once on the edge and
   rode on other owners (the carrier's own per-frame loopOn) until they stopped - ~40 s in. Ducked by
   how busy the screen is so the bed never buries gunfire or explosions. */
function loops(on){
  const was=S6R.loop;S6R.loop=on;
  try{ if(typeof Snd==='undefined') return;
    if(on){const busy=Math.min(1,((typeof explosions!=='undefined'&&explosions?explosions.length:0)+ (typeof eBullets!=='undefined'?eBullets.length:0)/6)/14);
      const duck=1-.45*busy;S6R.stat.loopF=(S6R.stat.loopF||0)+1;
      Snd.loopOn('carrierTurbine',.30*duck);Snd.loopOn('turbCarrier1002',.26*duck);}
    else if(was){Snd.loopOff('carrierTurbine');Snd.loopOff('turbCarrier1002');}
  }catch(e){}
}
function rumble(m,ms){
  try{for(const pad of navigator.getGamepads?.()||[])if(pad?.vibrationActuator?.playEffect)
    pad.vibrationActuator.playEffect('dual-rumble',{duration:ms,strongMagnitude:m,weakMagnitude:m*.6}).catch(()=>{});}catch(_){}
}
/* ⚠ s6StrikeSpawn IS REPLACED BY feedback_claude_1003 WITH `fb2FlightPlan(dir); return null;` - so the old
   `if(s6StrikeSpawn(...))` test was always false and the counter never moved, though the plan WAS queued.
   Call the warned stealth-flight planner directly; it picks red/green/orange roles itself. */
function strikePass(){
  const dir=['north','south','east','west'][(Math.random()*4)|0];
  try{
    if(typeof fb2FlightPlan==='function'){fb2FlightPlan(dir);S6R.stat.strike++;sfx('jetWash1002');return true;}
    if(typeof s6StrikeSpawn==='function'){s6StrikeSpawn(dir);S6R.stat.strike++;return true;}
  }catch(e){S6R.stat.strikeErr=String(e);}
  return false;
}
function pendingFlights(){try{return (typeof fb2Flights!=='undefined'?fb2Flights.length:0)+enemies.filter(e=>e&&(e._s6Strike||e._fb2Flight||e._cp22Flight)&&!e.dead).length;}catch(_){return 0;}}
// ---- one warned intensity beat per ~interval in the Stage-6 miniboss and boss fights (reused systems only)
const BEAT={easy:0,normal:34,hard:26,furious:20,insanity:18};
function fightLive(){
  if(window.S6R10_OFF) return null;
  try{
    if(typeof run==='undefined'||!run||run.stage!==6||run._gp4StageX||story||thaw||fb2Talk||fb2Intro||warnT>0||bossWarned&&!bossActive||state!==GS.PLAY) return null;
    if(typeof Rival24!=='undefined'&&Rival24&&Rival24.duel) return null;
    if(typeof s6Opening!=='undefined'&&s6Opening) return null;
    const b=(typeof bossActive!=='undefined'&&bossActive&&boss&&!boss.dead)?boss:(typeof subBossActive!=='undefined'&&subBossActive&&subBoss&&!subBoss.dead)?subBoss:null;
    if(!b||!(b.maxhp>0)||b.hp>=b.maxhp*.97||b.hp<=0) return null;   // only once the fight is engaged
    return b;
  }catch(_){return null;}
}
S6R.bank=(left,type,count)=>spawnSquad(false,{left,type,count});
function spawnSquad(fight,bank){
  const T=tune(),L=camLeftX(),R=camRightX(),n=bank?.count??(fight?Math.max(1,T.n-2):T.n),fromLeft=bank?.left??(Math.random()<.5);
  const type=bank?.type??FLEET[(Math.random()*FLEET.length)|0];
  for(let i=0;i<n;i++){
    const e=spawnEnemy(type,(L+R)/2,-200);if(!e) continue;
    const ix=enemies.indexOf(e);if(ix>=0)enemies.splice(ix,1);   // held out of combat while overhead
    // Approach on a rising diagonal, then follow a tangent arc into the dive.
    // Keep the warning inside the flight, with no stationary activation phase.
    const side=fromLeft?1:-1,inset=60+(R-L-120)*((i+.5)/n);
    const lane=fromLeft?L+inset:R-inset,r=72,angle=.56;
    const warn=D()==='furious'||D()==='insanity'?.55:D()==='hard'?.7:.85;
    const speed=(S6_FLEET_SORTIE[D()]||S6_FLEET_SORTIE.normal).entry;
    const arc=r*(Math.PI/2+angle),lead=Math.max((inset+48-r*(1+Math.sin(angle)))/Math.cos(angle),warn*speed*.8-arc);
    const length=lead+arc,y1=viewTopY()+110;
    const x0=lane-side*(lead*Math.cos(angle)+r*(1+Math.sin(angle)));
    const y0=y1-r*Math.cos(angle)+lead*Math.sin(angle);
    e._s6rO={t:-i*.085,dur:length/(speed*.8),length,lead,side,angle,r,lane,y1,x0,y0,warn,late:i%2===1};
    e.x=x0;e.y=y0;e.vx=0;e.vy=0;
    S6R.over.push(e);
  }
  sfx('jetWash1002');S6R.stat.sq++;
}
function activate(e){
  const O=e._s6rO;O.act=true;O.at=0;
  e.t=0;
  try{shake=Math.max(shake,7);}catch(_){}
  sfx('tlvJetThrust');S6R.stat.act++;
}
function tickOver(dt){
  for(let i=S6R.over.length-1;i>=0;i--){
    const e=S6R.over[i],O=e._s6rO;O.t+=dt;
    if(O.t<0)continue;
    // Integrate a linear throttle ramp from 60% to native combat entry speed.
    const u=Math.min(O.t/O.dur,1),d=O.length*u*(.75+.25*u);
    const a=Math.max(0,d-O.lead)/O.r-O.angle;
    if(d<O.lead){
      e.x=O.x0+O.side*d*Math.cos(a);
      e.y=O.y0+d*Math.sin(a);
    }else{
      e.x=O.lane-O.side*O.r*(1-Math.sin(a));
      e.y=O.y1-O.r*Math.cos(a);
    }
    O.heading=O.side===1?a:Math.PI-a;
    if(O.t<O.dur-O.warn)continue;
    if(!O.act)activate(e);
    O.at=O.t-O.dur+O.warn;
    if(u<1)continue;
    // Carry the fractional last frame through the tangent rather than
    // snapping to the lane endpoint before the first live update.
    e.y=O.y1+(O.t-O.dur)*1.25*O.length/O.dur;
    S6R.over.splice(i,1);delete e._s6rO;e._s6rIn=.35;
    stormSortie(e,O.late);
    enemies.push(e);rumble(.45,140);
    try{explode(e.x,e.y-10,22,'orange',null,null,null,null,true);}catch(_){}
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
    if(!on){
      const fb=fightLive(),d0=Math.min(dt||0,.05);
      if(fb){const iv=BEAT[D()]||0;
        if(iv){S6R.beat-=d0;
          if(S6R.beat<=0&&S6R.over.length===0&&enemies.length<8){S6R.beat=iv*(.85+Math.random()*.3);
            if((S6R.beatKind++)%2===0){spawnSquad(true);S6R.stat.bossSq=(S6R.stat.bossSq||0)+1;}
            else if(pendingFlights()<1&&strikePass()){S6R.stat.bossStrike=(S6R.stat.bossStrike||0)+1;}}}
        tickOver(d0);
      }else if(S6R.over.length&&(typeof run==='undefined'||run.stage!==6||carrierAssaultHold111()||bossWarned||subBossActive||bossActive))S6R.over.length=0;
      chainBlast(d0); return r; }
    const d=Math.min(dt||0,.05);S6R.t+=d;
    if(stormApproachLive()){tickOver(d);chainBlast(d);return r;}
    S6R.nextSq-=d;if(S6R.nextSq<=0&&S6R.over.length<6&&enemies.length<14){spawnSquad();S6R.nextSq=tune().sq*(.85+Math.random()*.3);}
    const st=tune().strike;
    if(st){S6R.nextStrike-=d;
      if(S6R.nextStrike<=0){S6R.nextStrike=st*(.8+Math.random()*.4);
        if(pendingFlights()<2)strikePass();}}
    tickOver(d);chainBlast(d);
    for(const e of enemies){if(e&&e._s6rIn>0)e._s6rIn-=d;}
  }catch(err){}
  return r;
};
// ---- chain blasts on kills
const _kill=window.killEnemy;
window.killEnemy=function(e){
  const r=_kill.apply(this,arguments);
  try{ if(!window.S6R10_OFF&&run&&run.stage===6&&!run._gp4StageX&&e&&!e._ca111&&!e._sc12&&S6R.chain.length<10){
    const s=Math.max(e.w||30,e.h||30);
    for(let k=0;k<2;k++)S6R.chain.push({t:.08+k*.11,x:e.x+(Math.random()-.5)*s*.8,y:e.y+(Math.random()-.5)*s*.8,s:s*(.45+Math.random()*.25),p:k?'orange':'red'});
    shake=Math.max(shake,3);S6R.stat.chain++;
    // big airframes (bombers, stealth/strike passes, heavy fleet) go up with a bigger, rumbling blast
    if(s>=118||e._s6Strike||e._fb2Flight||/bomber|l6v_b/.test(e.type||'')){
      for(let k=0;k<3;k++)S6R.chain.push({t:.18+k*.12,x:e.x+(Math.random()-.5)*s,y:e.y+(Math.random()-.5)*s*.7,s:s*(.7+Math.random()*.3),p:k%2?'orange':'red'});
      shake=Math.max(shake,9);rumble(.8,260);sfx('expBig');S6R.stat.big=(S6R.stat.big||0)+1;}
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
  for(const e of S6R.over){const O=e._s6rO;if(!O||O.t<0)continue;
    let sc,al;
    if(!O.act){sc=.42;al=.75;}
    else{const k=Math.min(1,O.at/O.warn);sc=.42+.58*k*k;al=.8+.2*k;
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
  try{ if(live()||(carrierAssaultHold111()&&CA111.active.flight&&!sc12Blocked())){drawStreaks();} if(S6R.over.length&&(live()||fightLive()))drawOver(); }catch(_){}
  return _db.apply(this,arguments);
};
})();
