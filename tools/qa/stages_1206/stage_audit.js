/* QA-only Stage 6-9 audit telemetry (never shipped), December 6, 2026.
   Plays one natural stage (waves, miniboss, boss) on the chosen difficulty with a dodge bot and records,
   per second and per enemy, what the player faces: rounds, fire, enemies on screen, would-be hits
   (the pilot is protected; every playerHit is counted, 1.2 s apart = one life), stage-clock freezes,
   dead air, enemies that park, linger or never fire, and boss/miniboss time-to-kill and untouchable spans. */
globalThis.SA={on:false};
SA.BOTS={
 novice:{every:15,horizon:15,sight:150,home:.06,aim:.004},
 skilled:{every:5,horizon:30,sight:9999,home:.03,aim:.012},
};
SA.cause=function(){let best=null,bd=1e9;for(const b of eBullets){if(!b||b.dead)continue;const d=Math.hypot(b.x-player.x,b.y-player.y);if(d<bd){bd=d;best=b;}}
 if(best&&bd<40)return 'round:'+(best.kind||'?');
 const bodies=[...enemies.filter(e=>e&&!e.dead),boss,subBoss].filter(Boolean);let be=null,ed=1e9;for(const e of bodies){const d=Math.hypot(e.x-player.x,e.y-player.y);if(d<ed){ed=d;be=e;}}
 if(be&&ed<90)return 'body:'+SA.kindOf(be);
 const st=String(new Error().stack).split(String.fromCharCode(10)).map(l=>l.trim()).filter(l=>l.startsWith('at ')&&!/SA\.|playerHit|stage_audit/.test(l));
 return 'other:'+(st[0]||'').replace(/^at /,'').replace(/\(.*\/assets\//,'(').replace(/\?[^:)]*/,'').slice(0,80);};
SA.kindOf=e=>String(e.kind||e.type||e.name||'?');
SA.install=function(){
 const base=playerHit;
 playerHit=function(src){
  if(!SA.on)return base.apply(this,arguments);
  if(player.dead||player.invuln>0)return;
  const c=src?'src:'+src:SA.cause();SA.hitsRaw++;
  if(SA.t-SA.lastHit>1.2){SA.hits++;SA.hitLog.push({t:+SA.t.toFixed(1),mode:SA.mode(),c,enc:SA.enc?.label||null});}
  SA.lastHit=SA.t;return;
 };
};
SA.start=function(o){
 Object.assign(SA,{on:true,o,B:SA.BOTS[o.bot],t:0,frame:0,hits:0,hitsRaw:0,lastHit:-9,hitLog:[],sec:[],cur:null,dir:[0,0],vp:4.2,lastX:player.x,
  E:new Map(),ids:new WeakMap(),nid:0,seenB:new WeakSet(),shots:0,speeds:[],aimed:0,kinds:{},encs:[],enc:null,cine:0,lastClock:0,frozen:0,events:[]});
 SA.newSec();
};
SA.mode=function(){if(state!==GS.PLAY)return 'cine:'+state;if(subBoss&&!subBoss.dead&&subBossActive)return 'mini';if(boss&&!boss.dead)return 'boss';return 'waves';};
SA.newSec=function(){SA.cur={nB:0,nBmax:0,nE:0,nEmax:0,nEall:0,fired:0,near:0,frames:0,hits0:SA.hits,mode:{},enc:null};};
SA.onScreen=e=>e.x>camLeftX()-10&&e.x<camRightX()+10&&e.y>PLAY.y-10&&e.y<VH+10;
SA.live=e=>e&&!e.dead&&e._dyingT==null&&!e.prop&&!e._prop;
SA.hazards=function(sight){const P=player,H=[];
 for(const b of eBullets){if(!b||b.dead||b._friendly)continue;if(Math.abs(b.x-P.x)>sight||Math.abs(b.y-P.y)>sight)continue;H.push([b.x,b.y,b.vx||0,b.vy||0,Math.max(4,Math.min(b.w||8,b.h||8)*.5)]);}
 for(const e of [...enemies,boss,subBoss]){if(!SA.live(e)||e.y<PLAY.y)continue;if(Math.abs(e.x-P.x)>sight||Math.abs(e.y-P.y)>sight)continue;
  const big=e===boss||e===subBoss;H.push([e.x,e.y,e.vx||0,e.vy||0,Math.max(10,Math.min(e.w||30,e.h||30)*(big?.4:.32))]);}
 return H;};
SA.bot=function(){const K=Input.keys,B=SA.B,P=player;
 if(state!==GS.PLAY){K.j=false;if(SA.frame%30===0){Input.injectTap('enter');Input.injectTap('j');}K.a=K.d=K.w=K.s=false;return;}
 K.j=true;K.c=false;
 /* optional: a player who uses Retina locks + missiles on bosses (tap retina every 2 s, missiles every 3 s) */
 if(SA.o.retina&&(SA.live(boss)||SA.live(subBoss))){if(SA.frame%120===0)Input.injectTap('c');if(SA.frame%180===60)Input.injectTap('k');}
 if(SA.frame%B.every===0){
  const H=SA.hazards(B.sight),L=camLeftX()+14,R=camRightX()-14,T=PLAY.y+60,Bo=VH-28,homeY=VH-90;
  const pool=[...enemies.filter(e=>SA.live(e)&&e.y>PLAY.y&&e.y<P.y-40)];
  if(SA.live(subBoss))pool.push(subBoss);if(SA.live(boss))pool.push(boss);
  const tgt=(SA.live(boss)?boss:SA.live(subBoss)?subBoss:null)||pool.sort((a,b)=>b.y-a.y)[0];
  let best=[0,0],bs=-1e9;
  for(const dx of [-1,0,1])for(const dy of [-1,0,1]){let clear=60;const n=Math.hypot(dx,dy)||1;
   for(let t=3;t<=B.horizon;t+=3){const x=clamp(P.x+dx/n*SA.vp*t,L,R),y=clamp(P.y+dy/n*SA.vp*t,T,Bo);
    for(const h of H){const d=Math.hypot(h[0]+h[2]*t-x,h[1]+h[3]*t-y)-h[4]-9;if(d<clear)clear=d;}}
   const fx=clamp(P.x+dx*SA.vp*B.every,L,R),fy=clamp(P.y+dy*SA.vp*B.every,T,Bo);
   const s=Math.min(clear,40)-B.home*Math.abs(fy-homeY)-(tgt?(tgt===boss||tgt===subBoss?B.aim*3:B.aim)*Math.abs(fx-tgt.x):0)-(dx||dy?.5:0);
   if(s>bs){bs=s;best=[dx,dy];}}
  SA.dir=best;}
 K.a=SA.dir[0]<0;K.d=SA.dir[0]>0;K.w=SA.dir[1]<0;K.s=SA.dir[1]>0;};
SA.track=function(){const c=SA.cur,P=player,t=SA.t,play=state===GS.PLAY;
 const m=SA.mode();c.mode[m]=(c.mode[m]||0)+1;c.frames++;
 // encounters
 for(const [role,a] of [['mini',subBoss],['boss',boss]]){
  if(a&&!a.dead&&(role!=='mini'||subBossActive)){
   let E=SA.encs.find(x=>x.ref===a);
   if(!E){E={ref:a,role,label:SA.kindOf(a),name:String(a.name||a.title||''),spawn:+t.toFixed(1),maxhp:Math.round(a.maxhp||a.hp||0),hits:0,lastHp:a.hp,lastDrop:t,untouchMax:0,untouchSum:0,offscreen:0,end:null,how:null,hpTrace:[]};SA.encs.push(E);SA.events.push({t:+t.toFixed(1),ev:role+'-spawn',kind:E.label});}
   if(a.hp<E.lastHp-.01){const gap=t-E.lastDrop;if(gap>E.untouchMax)E.untouchMax=gap;if(gap>3)E.untouchSum+=gap;E.lastDrop=t;E.lastHp=a.hp;}
   if(!SA.onScreen(a))E.offscreen+=1/60;
   if(SA.frame%60===0)E.hpTrace.push([+t.toFixed(0),+(a.hp/(a.maxhp||1)).toFixed(3)]);
   SA.enc=E;
  }
 }
 for(const E of SA.encs)if(E.end==null&&(E.ref.dead||(E.role==='mini'?E.ref!==subBoss||!subBossActive:E.ref!==boss))){E.end=+t.toFixed(1);E.how=E.ref.dead||E.ref.hp<=0?'killed':'gone';const gap=t-E.lastDrop;if(gap>E.untouchMax&&E.ref.hp>0)E.untouchMax=gap;SA.events.push({t:E.end,ev:E.role+'-'+E.how,kind:E.label,secs:+(E.end-E.spawn).toFixed(1)});if(SA.enc===E)SA.enc=null;}
 if(!play)return;
 // regular enemies
 const live=enemies.filter(SA.live);c.nEall+=live.length;
 const on=[];
 for(const e of live){let id=SA.ids.get(e),r;
  if(id==null){id=++SA.nid;SA.ids.set(e,id);r={id,type:SA.kindOf(e),spawn:+t.toFixed(1),on:0,firstOn:null,still:0,stillMax:0,stillFire:0,shots:0,x:e.x,y:e.y,ref:e,end:null,how:null,hp:Math.round(e.maxhp||e.hp||0),lastShot:null,quietOnMax:0,quiet:0};SA.E.set(id,r);}
  else r=SA.E.get(id);
  if(SA.onScreen(e)){on.push(e);r.on+=1/60;if(r.firstOn==null)r.firstOn=+t.toFixed(1);
   const mv=Math.hypot(e.x-r.x,e.y-r.y);if(mv<.15){r.still+=1/60;if(r.still>r.stillMax)r.stillMax=r.still;}else r.still=0;
   r.quiet+=1/60;if(r.quiet>r.quietOnMax)r.quietOnMax=r.quiet;}
  r.x=e.x;r.y=e.y;}
 c.nE+=on.length;c.nEmax=Math.max(c.nEmax,on.length);
 // enemies that ended this frame
 for(const r of SA.E.values()){if(r.end!=null)continue;const e=r.ref;if(!enemies.includes(e)||e.dead||e._dyingT!=null){r.end=+t.toFixed(1);r.how=(e.hp!=null&&e.hp<=0)||e._dyingT!=null?'killed':(e.dead?'removed':'gone');r.ref=null;}}
 // rounds
 const bs=eBullets.filter(b=>b&&!b.dead&&!b._friendly&&b.y>PLAY.y-10&&b.y<VH+10);
 c.nB+=bs.length;c.nBmax=Math.max(c.nBmax,bs.length);
 for(const b of bs){if(Math.hypot(b.x-P.x,b.y-P.y)<100)c.near++;
  if(SA.seenB.has(b))continue;SA.seenB.add(b);c.fired++;SA.shots++;
  const sp=Math.hypot(b.vx||0,b.vy||0)*60;SA.speeds.push(Math.round(sp));
  const a1=Math.atan2(b.vy||0,b.vx||0),a2=Math.atan2(P.y-b.y,P.x-b.x);let d=Math.abs(a1-a2)%(Math.PI*2);if(d>Math.PI)d=Math.PI*2-d;if(d<.14&&sp>1)SA.aimed++;
  SA.kinds[b.kind]=(SA.kinds[b.kind]||0)+1;
  let own=null,od=70;for(const e of on){const dd=Math.hypot(e.x-b.x,e.y-b.y);if(dd<od){od=dd;own=e;}}
  if(own){const r=SA.E.get(SA.ids.get(own));r.shots++;r.quiet=0;}
 }
};
SA.secEnd=function(){const c=SA.cur;if(c.frames<60)return;
 const clock=typeof stageTimer==='number'?stageTimer:0;const froze=Math.abs(clock-SA.lastClock)<.05;SA.lastClock=clock;
 const modes=Object.entries(c.mode).sort((a,b)=>b[1]-a[1]);
 SA.sec.push({t:Math.round(SA.t),clock:+clock.toFixed(1),froze,mode:modes[0][0],nB:+(c.nB/c.frames).toFixed(1),nBmax:c.nBmax,nE:+(c.nE/c.frames).toFixed(1),nEmax:c.nEmax,nEall:+(c.nEall/c.frames).toFixed(1),
  fired:c.fired,near:+(c.near/c.frames).toFixed(2),hits:SA.hits-c.hits0,
  boss:SA.live(boss)?+(boss.hp/(boss.maxhp||1)).toFixed(3):null,mini:SA.live(subBoss)&&subBossActive?+(subBoss.hp/(subBoss.maxhp||1)).toFixed(3):null});
 SA.newSec();};
SA.steps=function(n){
 for(let i=0;i<n;i++){
  if(['stageclear','warpentry','victory','gameover','stagesel','camphub'].includes(state)&&SA.t>5){SA.done=state;break;}
  window.__now+=1000/60;SA.bot();run.shield=0;
  try{loop(window.__now);}catch(e){SA.err=(SA.err||[]);if(SA.err.length<10)SA.err.push(String(e).slice(0,200));}
  SA.t+=1/60;SA.frame++;SA.track();if(SA.frame%60===0)SA.secEnd();
 }
 return {t:+SA.t.toFixed(1),state,mode:SA.mode(),clock:typeof stageTimer==='number'?+stageTimer.toFixed(1):null,hits:SA.hits,done:SA.done||null,
  boss:SA.live(boss)?SA.kindOf(boss)+' '+(boss.hp/(boss.maxhp||1)).toFixed(2):null,mini:SA.live(subBoss)?SA.kindOf(subBoss)+' '+(subBoss.hp/(subBoss.maxhp||1)).toFixed(2):null,
  enemies:enemies.filter(SA.live).length,wl:[run.weapon,run.wlevel,(run.wlevels||[]).join("")]};
};
SA.result=function(){
 for(const r of SA.E.values())if(r.end==null){r.how='alive-at-end';r.ref=null;}
 const sp=SA.speeds.slice().sort((a,b)=>a-b),q=p=>sp.length?sp[Math.min(sp.length-1,Math.floor(p*sp.length))]:0;
 const enemiesOut=[...SA.E.values()].map(r=>({id:r.id,type:r.type,spawn:r.spawn,firstOn:r.firstOn,end:r.end,how:r.how,on:+r.on.toFixed(1),stillMax:+r.stillMax.toFixed(1),quietOnMax:+r.quietOnMax.toFixed(1),shots:r.shots,hp:r.hp}));
 return {o:SA.o,seconds:SA.sec.length,t:+SA.t.toFixed(1),done:SA.done||null,hits:SA.hits,hitsRaw:SA.hitsRaw,hitLog:SA.hitLog,shots:SA.shots,
  aimedShare:SA.shots?+(SA.aimed/SA.shots).toFixed(2):0,speed:{p10:q(.1),p50:q(.5),p90:q(.9)},kinds:SA.kinds,
  encs:SA.encs.map(E=>{const{ref,...x}=E;x.hpEnd=ref?+(Math.max(0,ref.hp)/(ref.maxhp||1)).toFixed(3):null;x.untouchMax=+x.untouchMax.toFixed(1);x.untouchSum=+x.untouchSum.toFixed(1);x.offscreen=+x.offscreen.toFixed(1);return x;}),
  events:SA.events,enemies:enemiesOut,sec:SA.sec,err:SA.err||[],wlevel:run.wlevel,pilot:run.pilot};
};
