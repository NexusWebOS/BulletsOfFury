/* stage7_hunt_1210 - Stage 7 HUNT pass (Mike, 1210): harder minibosses and boss, extra mechanics
   built from art the encounters already ship. Additive layer: it never takes over an encounter's own
   state machine, HP, hit flash, death or reward - it only queues extra WARNED attacks on top.
   - Sumpjaw pair (Furious mini): VENOM SPIT - a surfaced head commits a fan of lanes from its real
     mouth socket (shared green/yellow/red FOV), then spits toxic orbs down them. A lone survivor
     spits faster (enrage).
   - Dual Scoop Dredger (Normal/Hard mini): SLUDGE MORTAR - ground reticles drawn with the dredger's own
     authored dc40 circle plates (green->yellow->red) lock on the pilot's position, then burst into a
     slow radial splash with gaps. Hard adds marks.
   - Toxic Portal Warden (boss): PORTAL CROSSFIRE - two committed lanes from the hull flanks crossing
     the pilot's column, released as shard streams; below half health a second, mirrored pair follows.
   Normal < Hard < Furious on count, warning time and cadence. window.S7H10_OFF=1 disables. */
'use strict';
const S7H10={queue:[],fx:[],wave:{cd:14,types:[],spawned:0},fired:0,warned:0,log:[],
  rank(){return ({easy:0,normal:1,hard:2,furious:3,insanity:3})[diffKey]??1;},
  on(){return !window.S7H10_OFF&&typeof run!=='undefined'&&run.stage===7;}};
function s7h10Visible(x,y){return x>camLeftX()+20&&x<camRightX()-20&&y>viewTopY()+40&&y<VH-60;}
function s7h10Push(owner,kind,warn,lanes,marks,fire){S7H10.queue.push({owner,kind,t:0,warn,lanes,marks,fire,done:false});S7H10.warned++;}
function s7h10Shot(x,y,a,sp,kind){const q=s7BossShot(x,y,a,sp,kind,{silent:true});q._s7h10=true;return q;}
function s7h10Tick(owner,dt){
  for(const A of S7H10.queue){if(A.owner!==owner||A.done)continue;
    if(owner.dead||owner.hp<=0){A.done=true;continue;}
    A.t+=dt;if(A.lanes)A.lanes.forEach((L,i)=>combatWarningTick(owner,'s7h10-'+A.kind+'-'+i,A.t,A.warn,i>0));
    if(A.t>=A.warn){A.done=true;A.fire(A);S7H10.fired++;S7H10.log.push({kind:A.kind,diff:diffKey,t:owner.t});}}
  S7H10.queue=S7H10.queue.filter(A=>!A.done);
  for(const f of S7H10.fx)f.t+=dt;S7H10.fx=S7H10.fx.filter(f=>f.t<.6);
}
function s7h10Draw(owner){
  for(const A of S7H10.queue){if(A.owner!==owner)continue;const k=A.t/A.warn;
    for(const L of A.lanes||[])combatWarningDraw(owner,{x:L.x,y:L.y,ex:L.x+Math.cos(L.a)*700,ey:L.y+Math.sin(L.a)*700,progress:k,width:L.w||18});
    for(const m of A.marks||[]){const col=k<1/3?'green':k<2/3?'yellow':'red',key='dc40_circle_'+col;
      if(m.retina)sj98Retina?.(m.x,m.y,A.t,A.warn);else if(XART.rdy(key)){const im=XART.get(key);ctx.save();ctx.globalAlpha=.55+.35*(Math.floor(A.t*(k<2/3?6:12))%2);
        ctx.translate(m.x,m.y);ctx.rotate(A.t*1.6);ctx.drawImage(im,-48,-48,96,96);ctx.restore();}
      else sj98Retina?.(m.x,m.y,A.t,A.warn);}
    if(A.ooze)for(const L of A.lanes||[])typeof df55Blit==='function'&&df55Blit('ooze',Math.floor(A.t*20)%16,L.x,L.y+20);}
  for(const f of S7H10.fx)if(f.owner===owner){const fr=Math.min(15,Math.floor(f.t/.55*16));if(!(typeof sj98Blit==='function'&&sj98Blit('splash',fr,f.x,f.y)))explode(f.x,f.y,8,'green');}
}
/* second-mechanic marks: m.retina draws the Sumpjaw's authored retina bank instead of the dredger circles */
/* ---------- Sumpjaw: venom spit ---------- */
function s7h10Sumpjaw(b,dt){const R=S7H10.rank(),H=b._s7h10||(b._s7h10={cd:4.5});
  const live=b._sj98.actors.filter(a=>!a.dead);if(!live.length)return;
  H.cd-=dt*(live.length===1?1.35:1);if(H.cd>0||S7H10.queue.some(A=>A.owner===b))return;
  const heads=live.filter(a=>!a.underground&&(a.height||0)<40).map(a=>({a,m:sj98Socket(a,'heart')})).filter(h=>s7h10Visible(h.m.x,h.m.y));
  if(!heads.length){H.cd=.6;return;}
  const h=heads[(H.n=(H.n||0)+1)%heads.length],n=[3,3,5,7][R],st=.19,base=Math.atan2(player.y-h.m.y,player.x-h.m.x);
  const lanes=[];for(let i=0;i<n;i++)lanes.push({x:h.m.x,y:h.m.y,a:base+(i-(n-1)/2)*st,w:16});
  H.cd=[8,8,6.6,5.4][R];
  s7h10Push(b,'venom',[1.0,1.0,.86,.72][R],lanes,null,()=>{if(h.a.dead)return;const m=sj98Socket(h.a,'heart');
    for(const L of lanes)s7h10Shot(m.x,m.y,L.a,2.45+.22*R,'s7acid');combatAudio0927?.(b,'bossWeaponCharge',.2);});
}
/* ---------- Dredger: sludge mortar ---------- */
function s7h10Dredger(b,dt){const R=S7H10.rank(),H=b._s7h10||(b._s7h10={cd:6});const M=b._s7mod;
  if(!M||/dead|drop|intro|enter/.test(M.mode||''))return;
  H.cd-=dt;if(H.cd>0||S7H10.queue.some(A=>A.owner===b))return;
  const n=[1,1,2,3][R]+(b.hp<b.maxhp*.5?1:0),marks=[];
  for(let i=0;i<n;i++){const ox=i?(i%2?1:-1)*(70+30*i):0;marks.push({x:clamp(player.x+ox,camLeftX()+50,camRightX()-50),y:clamp(player.y-(i?40:0),viewTopY()+120,VH-70)});}
  H.cd=[9,9,7.4,6.2][R];
  s7h10Push(b,'mortar',[1.35,1.35,1.2,1.05][R],null,marks,()=>{const spokes=[8,8,10,12][R],off=Math.random()*TAU;
    for(const m of marks){explode(m.x,m.y,26,'green');for(let i=0;i<spokes;i++)s7h10Shot(m.x,m.y,off+i*TAU/spokes,1.7+.15*R,'s7acid');}});
}
/* ---------- Warden: portal crossfire ---------- */
function s7h10Warden(b,dt){const R=S7H10.rank(),H=b._s7h10||(b._s7h10={cd:7});const M=b._s7mod;
  if(!M||/dead|intro|enter|stun|drop/.test(M.mode||'')||b._s7FinalNoBar)return;
  H.cd-=dt;if(H.cd>0||S7H10.queue.some(A=>A.owner===b))return;
  const by=(b._drawY??b.y);if(!s7h10Visible(b.x,by))return;
  const pairs=b.hp<b.maxhp*.5?2:1,dx=[60,60,80,95][R];H.cd=[10,10,8.2,6.8][R]+pairs*1.2;
  const mk=(flip)=>{const lanes=[];for(const s of [-1,1]){const x=b.x+s*(b.w||200)*.32,y=by+30,tx=player.x-s*flip*dx;lanes.push({x,y,a:Math.atan2(player.y-y,tx-x),w:20});}return lanes;};
  const fire=lanes=>()=>{const n=[3,3,4,6][R];for(const L of lanes)for(let i=0;i<n;i++)s7h10Shot(L.x+Math.cos(L.a)*i*-16,L.y+Math.sin(L.a)*i*-16,L.a,3.1+.25*R,'s7shard');combatAudio0927?.(b,'combatBeam0927',.3);};
  const a=mk(1);s7h10Push(b,'cross',[1.1,1.1,.95,.8][R],a,null,fire(a));
  if(pairs>1){const c=mk(-1);S7H10.queue.push({owner:b,kind:'cross2',t:-.9,warn:[1.1,1.1,.95,.8][R],lanes:c,fire:fire(c),done:false});}
}
/* ---------- second mechanics (1211) ---------- */
function s7h10Ring(m,n,sp,kind,gapW){const off=Math.atan2(player.y-m.y,player.x-m.x)+Math.PI/n+ (Math.random()<.5?1:-1)*.6;
  for(let i=0;i<n;i++){const a=off+i*TAU/n;if(gapW&&Math.abs(((a-off+Math.PI)%TAU+TAU)%TAU-Math.PI)<gapW)continue;s7h10Shot(m.x,m.y,a,sp,kind);}}
/* Sumpjaw ACID GEYSER: the authored sj98 retina locks under the pilot (and flanks on Hard+), then the
   sewer erupts there - the duo's own splash reel - throwing a ring of acid with one open gap. */
function s7h10SumpGeyser(b,dt){const R=S7H10.rank(),H=b._s7h10b||(b._s7h10b={cd:9});
  H.cd-=dt;if(H.cd>0||S7H10.queue.some(A=>A.owner===b))return;
  const n=[1,1,2,3][R]+(b._sj98.actors.filter(a=>!a.dead).length===1?1:0),marks=[];
  for(let i=0;i<n;i++){const ox=i?(i%2?1:-1)*(80+30*i):0;marks.push({retina:true,x:clamp(player.x+ox,camLeftX()+50,camRightX()-50),y:clamp(player.y-(i?50:0),viewTopY()+110,VH-70)});}
  H.cd=[13,13,10.5,8.5][R];
  s7h10Push(b,'geyser',[1.35,1.35,1.2,1.05][R],null,marks,()=>{for(const m of marks){S7H10.fx.push({owner:b,x:m.x,y:m.y,t:0});explode(m.x,m.y,22,'green');s7h10Ring(m,[8,8,10,12][R],1.9+.18*R,'s7acid',.42);}combatAudio0927?.(b,'combatToxic0927',.25);});
}
/* Dredger SLUDGE CURTAIN: the final dredger's ooze reel boils at the top of a row of committed columns;
   two adjacent columns stay dry. Then the columns pour straight down. */
function s7h10DredgeCurtain(b,dt){const R=S7H10.rank(),H=b._s7h10b||(b._s7h10b={cd:12});const M=b._s7mod;
  if(!M||/dead|drop|intro|enter/.test(M.mode||''))return;
  H.cd-=dt;if(H.cd>0||S7H10.queue.some(A=>A.owner===b))return;
  const cols=[5,5,6,7][R],L0=camLeftX()+40,span=camRightX()-40-L0,gap=Math.floor(Math.random()*(cols-1)),lanes=[];
  for(let i=0;i<cols;i++){if(i===gap||i===gap+1)continue;lanes.push({x:L0+span*(i+.5)/cols,y:viewTopY()+70,a:Math.PI/2,w:22});}
  H.cd=[14,14,11,9][R];
  const A={owner:b,kind:'curtain',t:0,warn:[1.3,1.3,1.1,.95][R],lanes,ooze:true,done:false,fire:()=>{const k=[3,3,4,5][R];for(const L of lanes)for(let i=0;i<k;i++)s7h10Shot(L.x,L.y-i*22,Math.PI/2,2.6+.2*R,'s7acid');combatAudio0927?.(b,'combatToxic0927',.25);}};
  S7H10.queue.push(A);S7H10.warned++;
}
/* Warden SPORE STOMP: a stomp chain - circles drop one after another under the pilot's path, each bursting
   into a shard ring with an open gap. Below half health the chain is one mark longer. */
function s7h10WardenStomp(b,dt){const R=S7H10.rank(),H=b._s7h10b||(b._s7h10b={cd:12});const M=b._s7mod;
  if(!M||/dead|intro|enter|stun|drop/.test(M.mode||'')||b._s7FinalNoBar)return;
  H.cd-=dt;if(H.cd>0||S7H10.queue.some(A=>A.owner===b))return;
  const n=[2,2,3,4][R]+(b.hp<b.maxhp*.5?1:0),w=[1.3,1.3,1.15,1.0][R];H.cd=[13,13,10.5,8.5][R]+n*.4;
  for(let i=0;i<n;i++){const m={x:clamp(player.x+(i?(i%2?1:-1)*55*i:0),camLeftX()+50,camRightX()-50),y:clamp(player.y-20*i,viewTopY()+120,VH-70)};
    S7H10.queue.push({owner:b,kind:'stomp',t:-i*.38,warn:w,marks:[m],done:false,fire:()=>{explode(m.x,m.y,26,'green');s7h10Ring(m,[8,8,10,12][R],2.2+.2*R,'s7shard',.4);combatAudio0927?.(b,'juggernautRamImpact',.25);}});S7H10.warned++;}
}
/* Regular waves: a little more pressure - re-field a Stage 7 unit already seen this run from the top
   edge on a timer while no miniboss/boss is up, capped by the live field. Normal < Hard < Furious. */
function s7h10Waves(dt){const W=S7H10.wave,R=S7H10.rank();if(bossActive||subBossActive||!W.types.length)return;
  W.cd-=dt;if(W.cd>0)return;W.cd=[24,22,16,12][R];
  if(enemies.filter(e=>!e.dead).length>=[5,6,8,9][R])return;
  const t=W.types[Math.floor(Math.random()*W.types.length)],x=camLeftX()+60+Math.random()*(camRightX()-camLeftX()-120);
  const e=spawnEnemy(t,x,viewTopY()-30);if(e){e._s7h10w=true;W.spawned++;}}
(function(){
  const baseSpawn=spawnEnemy;spawnEnemy=function(type){const e=baseSpawn.apply(this,arguments);
    try{if(S7H10.on()&&e&&!e._s7h10w&&!bossActive&&!subBossActive&&typeof type==='string'&&!/prop|barrel|crate|pickup|turret|pipe|brood|tank|vent/i.test(type)&&!S7H10.wave.types.includes(type)&&S7H10.wave.types.length<8)S7H10.wave.types.push(type);}catch(_){}
    return e;};
  const baseFx=updateEffects;updateEffects=function(dt){const r=baseFx.apply(this,arguments);try{if(S7H10.on()&&state==='play'&&Number.isFinite(dt))s7h10Waves(dt);}catch(e){S7H10.err=String(e);}return r;};
  const baseSub=updateSubBoss,baseBoss=updateBoss,baseDrawSub=drawSubBoss,baseDrawBoss=drawBoss;
  updateSubBoss=function(dt){const r=baseSub.apply(this,arguments);
    try{if(S7H10.on()&&subBoss&&!subBoss.dead&&Number.isFinite(dt)){if(subBoss._sj98){s7h10Sumpjaw(subBoss,dt);s7h10SumpGeyser(subBoss,dt);}else if(subBoss._s7mod?.tank){s7h10Dredger(subBoss,dt);s7h10DredgeCurtain(subBoss,dt);}s7h10Tick(subBoss,dt);}}catch(e){S7H10.err=String(e);}
    return r;};
  updateBoss=function(dt){const r=baseBoss.apply(this,arguments);
    try{if(S7H10.on()&&boss&&!boss.dead&&boss._s7mod&&!boss._s7mod.tank&&Number.isFinite(dt)){s7h10Warden(boss,dt);s7h10WardenStomp(boss,dt);s7h10Tick(boss,dt);}}catch(e){S7H10.err=String(e);}
    return r;};
  drawSubBoss=function(){const r=baseDrawSub.apply(this,arguments);try{if(S7H10.on()&&subBoss)s7h10Draw(subBoss);}catch(e){S7H10.err=String(e);}return r;};
  drawBoss=function(){const r=baseDrawBoss.apply(this,arguments);try{if(S7H10.on()&&boss)s7h10Draw(boss);}catch(e){S7H10.err=String(e);}return r;};
  window.S7H10=S7H10;
})();
