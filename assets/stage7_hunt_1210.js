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
const S7H10={queue:[],fired:0,warned:0,log:[],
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
}
function s7h10Draw(owner){
  for(const A of S7H10.queue){if(A.owner!==owner)continue;const k=A.t/A.warn;
    for(const L of A.lanes||[])combatWarningDraw(owner,{x:L.x,y:L.y,ex:L.x+Math.cos(L.a)*700,ey:L.y+Math.sin(L.a)*700,progress:k,width:L.w||18});
    for(const m of A.marks||[]){const col=k<1/3?'green':k<2/3?'yellow':'red',key='dc40_circle_'+col;
      if(XART.rdy(key)){const im=XART.get(key);ctx.save();ctx.globalAlpha=.55+.35*(Math.floor(A.t*(k<2/3?6:12))%2);
        ctx.translate(m.x,m.y);ctx.rotate(A.t*1.6);ctx.drawImage(im,-48,-48,96,96);ctx.restore();}
      else sj98Retina?.(m.x,m.y,A.t,A.warn);}}
}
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
(function(){
  const baseSub=updateSubBoss,baseBoss=updateBoss,baseDrawSub=drawSubBoss,baseDrawBoss=drawBoss;
  updateSubBoss=function(dt){const r=baseSub.apply(this,arguments);
    try{if(S7H10.on()&&subBoss&&!subBoss.dead&&Number.isFinite(dt)){if(subBoss._sj98)s7h10Sumpjaw(subBoss,dt);else if(subBoss._s7mod?.tank)s7h10Dredger(subBoss,dt);s7h10Tick(subBoss,dt);}}catch(e){S7H10.err=String(e);}
    return r;};
  updateBoss=function(dt){const r=baseBoss.apply(this,arguments);
    try{if(S7H10.on()&&boss&&!boss.dead&&boss._s7mod&&!boss._s7mod.tank&&Number.isFinite(dt)){s7h10Warden(boss,dt);s7h10Tick(boss,dt);}}catch(e){S7H10.err=String(e);}
    return r;};
  drawSubBoss=function(){const r=baseDrawSub.apply(this,arguments);try{if(S7H10.on()&&subBoss)s7h10Draw(subBoss);}catch(e){S7H10.err=String(e);}return r;};
  drawBoss=function(){const r=baseDrawBoss.apply(this,arguments);try{if(S7H10.on()&&boss)s7h10Draw(boss);}catch(e){S7H10.err=String(e);}return r;};
  window.S7H10=S7H10;
})();
