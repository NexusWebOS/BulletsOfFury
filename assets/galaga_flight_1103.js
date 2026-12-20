"use strict";
/* Galaga reference: dvjapcHsqXY, sampled00:15-00:44 and02:03-02:14.
   Regular aircraft only. Motion is numeric route data; existing authored heading
   cells, emitters, warning/attack clocks, hit feedback and death remain native. */
const GF113={base:{spawn:spawnEnemy,beginAI:ai27Begin,endAI:ai27End,entry:enemyEntrySweep,
 frenzy:enemyFrenzyTick,route:eb11OwnsRoute,begin:beginStage,blocked:ai27ShotBlocked},
 groups:[],serial:0,events:[],flying:null,
 profiles:{small:{speed:200,turn:3.8,gap:.75,hold:.62,max:14},medium:{speed:160,turn:3.0,gap:1.05,hold:.85,max:16},large:{speed:136,turn:2.4,gap:1.45,hold:1.05,max:18}},
 models:{2:new Set(['skimmer','wasp','interceptor']),3:new Set(['interceptor']),
  6:new Set(['fighter_navy','fighter_teal','fighter_black','wind_zephyr']),
  7:new Set(['missilejet','crescent']),8:new Set(['interceptor','imp']),9:new Set(['skimmer','echo'])}};
// Difficulty changes flight tempo and the opportunity to make a second pass.
const GF113_PACE={
 easy:    {speed:1.03,gap:1.06,settle:.48,window:2.7,dive:false},
 normal:  {speed:1.15,gap:.96,settle:.38,window:2.6,dive:false},
 hard:    {speed:1.24,gap:.89,settle:.32,window:2.45,dive:true},
 furious: {speed:1.34,gap:.83,settle:.27,window:2.3,dive:true},
 insanity:{speed:1.42,gap:.78,settle:.24,window:2.2,dive:true}
};
function gf113Pace(){return GF113_PACE[diffKey]||GF113_PACE.normal;}
function gf113State(e){return e._v31||e._i31||e._s411||e._s511||e._s711||e._s811||e._s911||e._s1aFlight||e._r46||null;}
function gf113Model(e){return e._v31?.model||e._i31?.model||e._s411?.model||e._s511?.model||e._s611?.model||e._s711?.model||e._s811?.model||e._s911?.model||e._r46?.model||e.type;}
function gf113Live(e){return !!e&&!e.dead&&e.hp>0&&e._dyingT==null;}
function gf113Own(e){return !!e?._gf113&&!e._gf113.released&&gf113Live(e);}
function gf113Eligible(e){
 if(window.GF113_OFF||!gf113Live(e)||bossActive||subBossActive||bossDefeated||run.stage<1||run.stage>9||run._gp4StageX||e._boss||e.boss||e._mini||e._amini||e._rebels||e.prop||e._prop||e.ground||e._groundTraffic||e._modTurret||e._sc12||e._ca111)return false;
 // A volcanic skimmer entering from the side already owns a full pass.
 if(e._v31?.sidePass)return false;
 // The ice diamond and its dive jet have authored paths and firing windows.
 if(e._i31&&(e._i31.diamond!=null||e.type==='ac10icejet'))return false;
 if(e._s6Sortie||e._s611Run||e._s611?.sortie||e._jetManeuver||e._cp22Dash||
    e._cp22Flight||e._s6Strike||e._fb2Stealth||e._fb9Swoop||e._s1Kamikaze||
    e._s1Rush||e._wing17||e._s711?.formation||e._s811?.formation||e._s811?.launchOwner||e._s911?.fleet)return false;
 // The encounter controllers own these aircraft through their shots and exit.
 if(run.stage===5&&e.type==='s5interceptor'||e._s711&&['missilejet','crescent'].includes(e._s711.model)||
    e._s811&&['interceptor','imp'].includes(e._s811.model)||e._s911&&['skimmer','echo'].includes(e._s911.model))return false;
 return !!GF113.models[run.stage]?.has(gf113Model(e));
}
function gf113Log(e,event,extra={}){GF113.events.push({id:e?._gf113?.id,type:e?.type,event,t:efxClock,...extra});if(GF113.events.length>800)GF113.events.shift();}
function gf113Head(e){return gf113State(e)?.head??e._s611?.head??Math.PI/2+(e.spin||0);}
function gf113SetHead(e,a){
 if(e._gf113)e._gf113.flightHeading=a;
 const S=gf113State(e);if(S)S.head=a;
 if(e._r46)e._r46.head=a;if(e._s611)e._s611.head=a;
 e._s1aNativeHead=a;e.spin=run.stage===1?0:a-Math.PI/2;
}
function gf113Committed(e){const S=gf113State(e),phase=S?.phase||'';
 const queued=eb11Queue(e);
 return ['tell','fire'].includes(e._air17?.phase)||!!(queued?._eb11?.started&&!queued.fired)||
  /tell|warn|charge|burst|beam|fire|lock|pounce|claw|strike|roll|dash|launch|bombing|spin|rev|turn/.test(phase)||!!S?.beams?.some(b=>b.t<b.life)||!!S?.heavy;
}
function gf113AttackReady(e,cone=.74){
 const A=e?._gf113;
 if(!A)return true;
 if(A.phase!=='station'&&A.phase!=='dive')return false;
 const T=targetShip(e.x,e.y),head=A.active&&!A.paused?A.flightHeading:gf113Head(e);
 return !!T&&!T.dead&&!T.out&&e.x>camLeftX()+18&&e.x<camRightX()-18&&
  e.y>viewTopY()+34&&e.y<T.y-74&&Math.abs(s1aAngle(Math.atan2(T.y-e.y,T.x-e.x)-head))<cone;
}
// Cubic Hermite segments and a distance lookup give every follower the same
// smooth path at a controlled speed. No rendering transform is introduced.
function gf113Track(points){
 const out=[{...points[0],s:0}],n=points.length;let length=0,prev=points[0];
 for(let i=0;i<n-1;i++){
  const a=points[i],b=points[i+1],p=points[Math.max(0,i-1)],q=points[Math.min(n-1,i+2)],m={x:(b.x-p.x)*.45,y:(b.y-p.y)*.45},v={x:(q.x-a.x)*.45,y:(q.y-a.y)*.45};
  for(let j=1;j<=28;j++){const t=j/28,t2=t*t,t3=t2*t,A=2*t3-3*t2+1,B=t3-2*t2+t,C=-2*t3+3*t2,D=t3-t2;
   const x=A*a.x+B*m.x+C*b.x+D*v.x,y=A*a.y+B*m.y+C*b.y+D*v.y;length+=Math.hypot(x-prev.x,y-prev.y);out.push({x,y,s:length});prev={x,y};}
 }
 return{points:out,length};
}
function gf113Sample(T,s){const P=T.points;s=clamp(s,0,T.length);let lo=1,hi=P.length-1;
 while(lo<hi){const m=(lo+hi)>>1;if(P[m].s<s)lo=m+1;else hi=m;}
 const a=P[lo-1],b=P[lo],u=(s-a.s)/Math.max(.001,b.s-a.s);return{x:lerp(a.x,b.x,u),y:lerp(a.y,b.y,u),head:Math.atan2(b.y-a.y,b.x-a.x)};
}
function gf113Phase(e,phase,track=null){const A=e._gf113;A.phase=phase;A.pt=0;A.settled=0;A.distance=0;A.track=track;gf113Log(e,phase,{group:A.group.id,slot:A.slot,size:A.size});}
function gf113Entry(e){
 const A=e._gf113,H=A.home,top=viewTopY();
 const x=lerp(e.x,H.x,.65),y=Math.max(e.y+20,Math.min(H.y-32,top+16));
 return gf113Track([{x:e.x,y:e.y},{x,y},H]);
}
function gf113Dive(e){
 const A=e._gf113,T=targetShip(e.x,e.y),L=A.left+A.pad,R=A.left+A.width-A.pad;
 const lead=diffKey==='hard'?0:clamp((T._vx||0)*.18,-48,48);
 const x=clamp(T.x+lead-A.side*(58+A.slot*20),L,R);
 const y=Math.max(e.y+42,Math.min(PLAY.y+PLAY.h*.59,T.y-100));
 return gf113Track([{x:e.x,y:e.y},{x:lerp(e.x,x,.62),y:lerp(e.y,y,.57)},{x,y}]);
}
function gf113Exit(e){
 const A=e._gf113,L=A.left,R=A.left+A.width;
 const x=A.didDive?clamp(e.x-A.side*75,L-65,R+65):e.x;
 return gf113Track([{x:e.x,y:e.y},{x:lerp(e.x,x,.45),y:e.y+74},{x,y:VH+120}]);
}
function gf113Attach(e){if(!gf113Eligible(e)||e._gf113)return;
 // Stage 2 bespoke arcade elites, carrier, skimmer & carrier elites own their own flight choreography.
 if(run.stage===2&&e._v31&&['thunder','interceptor','carrier','elite','skimmer'].includes(e._v31.model))return;
 const L=camLeftX(),R=camRightX(),W=R-L,span=Math.max(e._drawW||e.w||40,e._drawH||e.h||40),model=gf113Model(e);
 let size=span>=112?'large':span>=82?'medium':'small';
 if(run.stage===1)size=e.type.endsWith('_b')?'medium':'small';
 if(run.stage===6)size=/fighter|zephyr/.test(model)?'small':/bomber|stratus|heavy/.test(model)?'large':'medium';
 if(run.stage===8)size=/imp|interceptor/.test(model)?'small':model==='harrier'||model==='voidjet'?'large':'medium';
 if(run.stage===9)size=/comet|echo/.test(model)?'small':/beamship|harrier/.test(model)?'large':'medium';
 const side=e.x<(L+R)/2?1:-1,P=GF113.profiles[size],maxSlots=size==='large'?2:3;
 let G=GF113.groups.find(g=>g.stage===run.stage&&g.size===size&&g.side===side&&g.n<maxSlots&&efxClock-g.born<.8);
 if(!G){G={id:++GF113.serial,order:GF113.groups.length,stage:run.stage,size,side,born:efxClock,n:0};GF113.groups.push(G);if(GF113.groups.length>40)GF113.groups.shift();}
 const slot=G.n++,pad=Math.min(W*.28,Math.max(36,span*.48)),pace=gf113Pace(),speed=P.speed*pace.speed;
 const col=slot===2?-1:slot;
 const homeX=clamp(e.x+side*col*Math.max(58,span*.91),pad+L,R-pad);
 // Assign crowded wingmen their lanes while the entire hull is still offscreen.
 if(slot&&e.y+span*.55<viewTopY())e.x=homeX;
 // The route must cross the native actor's entry threshold to arm its weapon.
 const homeY=Math.max(PLAY.y+Math.max(run.stage>=7?156:114,span*.67),
  Number.isFinite(e._i31?.homeY)?e._i31.homeY+21:0);
 const A=e._gf113={id:++GF113.serial,size,model,group:G,slot,side,left:L,width:W,pad,
  nativeFrFlight:!!e._frFlight,flightHeading:gf113Head(e),home:{x:homeX,y:Math.min(VH*.57,homeY)},
  phase:'queue',pt:0,age:0,distance:0,delay:slot*Math.max(P.gap*pace.gap,span/speed)+(G.id%2)*.13,
  speed,pace,offset:{x:0,y:0},held:0,paused:false,track:null,firstShotAt:null};
 const native=gf113State(e);
 if((e._s711||e._s811||e._s911)&&Number.isFinite(native?.home))native.home=homeX;
 // A queue forms wholly outside view. Never relocate a visible native release.
 A.delay=e.y+span*.55<viewTopY()?A.delay:0;
 e._noSep=true;e._frFlight=false;
 gf113Log(e,'attach',{model,size,group:G.id,slot,span});
}
function gf113Blocked(e,p){const A=e._gf113;
 if(p.y<viewTopY()+12||p.y>VH-20)return false;
 for(const o of enemies){if(o===e||!gf113Own(o)||o._gf113.phase==='queue'||o.y<viewTopY()+12||o.y>VH-20)continue;
  const B=o._gf113;if(B.id>A.id)continue;
  const dx=Math.abs(p.x-o.x),dy=Math.abs(p.y-o.y),rx=(Math.max(e.w||30,e._drawW||0)+Math.max(o.w||30,o._drawW||0))*.34,
   ry=(Math.max(e.h||30,e._drawH||0)+Math.max(o.h||30,o._drawH||0))*.34;
  if(dx<rx&&dy<ry){const old=Math.hypot(e.x-o.x,e.y-o.y),next=Math.hypot(p.x-o.x,p.y-o.y);if(next<old-.001)return true;}
 }
 return false;
}
function gf113Advance(e,dt){const A=e._gf113,P=GF113.profiles[A.size];A.age+=dt;A.before={x:e.x,y:e.y};A.first=eBullets.length;
 A.active=false;A.paused=gf113Committed(e)||e._frozen||e._mercuryLock>0||e._shieldStun>0||e._stagger>0;
 if(A.paused){A.nativePosition={x:e.x,y:e.y};return;}
 A.pt+=dt;
 if(A.phase==='queue'){
  if(A.pt<A.delay){A.active=true;A.desired={x:e.x,y:e.y};return;}
  gf113Phase(e,'entry',gf113Entry(e));
 }
 if(A.age>P.max&&A.phase!=='exit')gf113Phase(e,'exit',gf113Exit(e));
 if(A.phase==='station'){
  A.active=true;A.desired={x:e.x,y:e.y};
  gf113SetHead(e,gf113Head(e)+clamp(s1aAngle(Math.PI/2-gf113Head(e)),-2.4*dt,2.4*dt));
  const hadWindow=A.firstShotAt!==null&&A.age-A.firstShotAt>=A.pace.settle+A.slot*.12;
  if(!hadWindow&&A.pt<A.pace.window+A.slot*.18)return;
  // Lead with the native salvo. Only the wing lead makes a follow-up cut.
  if(A.pace.dive&&A.slot===0&&A.firstShotAt!==null)gf113Phase(e,'dive',gf113Dive(e));
  else gf113Phase(e,'exit',gf113Exit(e));
 }
 if(!A.track)return;
 // Blend out only the positional drift of a native committed attack, preserving
 // its complete warning/beam/roll interval and avoiding a snap back to the route.
 if(A.wasPaused){const old=gf113Sample(A.track,A.distance);A.offset={x:e.x-old.x,y:e.y-old.y};A.wasPaused=false;}
 const fade=Math.max(0,1-dt*1.3);A.offset.x*=fade;A.offset.y*=fade;
 // Physical pursuit follows the distance-sampled curve with a bounded yaw rate.
 // Heading and travel therefore agree even across a native attack pause.
 const look=Math.max(55,A.speed/P.turn*1.5),here=gf113Sample(A.track,A.distance);
 const advance=Math.hypot(here.x+A.offset.x-e.x,here.y+A.offset.y-e.y)<look?A.speed*dt:0;
 const next=Math.min(A.track.length,A.distance+advance),q=gf113Sample(A.track,Math.min(A.track.length,next+look));
 const tx=q.x+A.offset.x,ty=q.y+A.offset.y,want=Math.atan2(ty-e.y,tx-e.x),head=gf113Head(e)+clamp(s1aAngle(want-gf113Head(e)),-P.turn*dt,P.turn*dt);
 const end=gf113Sample(A.track,A.track.length),remaining=Math.hypot(end.x+A.offset.x-e.x,end.y+A.offset.y-e.y);
 const alignment=clamp((1+Math.cos(s1aAngle(want-gf113Head(e))))*.5,.10,1);
 const speed=(next>A.track.length-look?Math.min(A.speed,Math.max(18,remaining*2.2)):A.speed)*alignment;
 const step=Math.min(speed*dt,Math.hypot(tx-e.x,ty-e.y)),p={x:e.x+Math.cos(head)*step,y:e.y+Math.sin(head)*step};
 const yielding=gf113Blocked(e,p);
 if(yielding){
  A.held+=dt;
  if(A.held>=1.1&&A.phase!=='exit'){gf113Phase(e,'exit',gf113Exit(e));A.held=0;}
  else if(A.phase==='exit'&&A.held>=1.1){
   // Keep descending on the clear side of the yielding aircraft, without jumping lanes.
   p.x=e.x-A.side*speed*dt*.45;p.y=e.y+speed*dt*.50;
   if(gf113Blocked(e,p)){p.x=e.x;p.y=e.y;}
  }else{p.x=e.x;p.y=e.y;}
 }else{A.held=0;A.distance=next;}
 if(A.phase==='exit'&&e.y>VH+100){e.dead=true;gf113Log(e,'depart');return;}A.active=true;A.desired=p;e.x=p.x;e.y=p.y;
 const dx=e.x-A.before.x,dy=e.y-A.before.y;if(Math.hypot(dx,dy)>.001)gf113SetHead(e,Math.atan2(dy,dx));
 e.vx=dx/Math.max(.001,dt)/60;e.vy=dy/Math.max(.001,dt)/60;
 if(A.distance>=A.track.length-look&&remaining<12){
  if(A.phase==='entry')gf113Phase(e,'station');
  else if(A.phase==='dive'){A.didDive=true;gf113Phase(e,'exit',gf113Exit(e));}
  else if(A.phase==='exit'){e.dead=true;gf113Log(e,'depart');}
 }
}
spawnEnemy=function(type,x,y,opt){
 const e=GF113.base.spawn.apply(this,arguments);
 if(e&&!opt?._formation78)gf113Attach(e);
 return e;
};
eb11OwnsRoute=function(e){return gf113Own(e)||GF113.base.route.apply(this,arguments);};
enemyEntrySweep=function(e){if(gf113Own(e))return;return GF113.base.entry.apply(this,arguments);};
enemyFrenzyTick=function(e){if(gf113Own(e))return;return GF113.base.frenzy.apply(this,arguments);};
ai27Begin=function(e,dt){const old=GF113.base.beginAI.apply(this,arguments);
 if(gf113Own(e)&&(bossActive||subBossActive||bossDefeated||e._s811?.launchOwner||e._s811?.phase==='launch')){e._gf113.released=true;e._gf113.active=false;e._frFlight=e._gf113.nativeFrFlight;gf113Log(e,'native-handoff');}
 if(gf113Own(e)){e._frFlight=false;gf113Advance(e,dt);if(e._ai27)e._ai27.dx=0;
 const S=gf113State(e);if(S&&!gf113Committed(e)&&!gf113AttackReady(e)&&Number.isFinite(S.cd))S.cd=Math.max(S.cd,.10);
 }return old;};
// Native movement helpers become no-ops only while the route owns travel.
// Their callers still advance the original weapons, phase clocks and sounds.
for(const name of ['v31Fly','i31Fly','s411Fly','s511Fly','s711Fly','s811Fly','s911Fly']){
 const base=globalThis[name];if(typeof base!=='function')continue;
 globalThis[name]=function(e){
  if(gf113Own(e)){
   const A=e._gf113,phase=gf113State(e)?.phase;
   if(A.active||A.phase==='station'&&(phase==='tell'||phase==='fire'))return;
  }
  return base.apply(this,arguments);
 };
}
ai27End=function(e,old){const A=e?._gf113;
 if(A&&!A.released&&gf113Live(e)){
  if(A.paused){A.wasPaused=true;}
  else if(A.active&&A.desired){
   const dx=A.desired.x-e.x,dy=A.desired.y-e.y;e.x=A.desired.x;e.y=A.desired.y;
   // Legacy direct movers may add a small step after the routed position.
   // Rebase newly released rounds with their origin fields, never their damage,
   // velocity, interception policy, homing or lifetime.
   if(Math.abs(dx)+Math.abs(dy)>.0001)for(let i=A.first;i<eBullets.length;i++){
    const b=eBullets[i];if(!b||b.dead)continue;
    if((b.owner||b._owner||b._r46Owner||b._s411Owner||b._s611Owner||b._s1aOwner)&&![b.owner,b._owner,b._r46Owner,b._s411Owner,b._s611Owner,b._s1aOwner].includes(e))continue;
    for(const [x,y]of [['x','y'],['ox','oy'],['x0','y0'],['_x0','_y0'],['_originX','_originY'],['startX','startY']]){if(Number.isFinite(b[x]))b[x]+=dx;if(Number.isFinite(b[y]))b[y]+=dy;}
   }
  }
  if(e._ai27)e._ai27.dx=0;e._frFlight=false;
 }
 const out=GF113.base.endAI.apply(this,arguments);
 if(A&&!A.released&&A.firstShotAt===null){
  for(let i=A.first??eBullets.length;i<eBullets.length;i++){
   const b=eBullets[i],owner=b?.owner||b?._owner||b?._r46Owner||b?._air17Owner;
   if(b&&!b.dead&&(!owner||owner===e)){A.firstShotAt=A.age;gf113Log(e,'first-shot');break;}
  }
 }
 if(A&&!A.released&&gf113Live(e)&&A.active&&!gf113Committed(e))gf113SetHead(e,A.flightHeading);
 return out;
};
ai27ShotBlocked=function(){const e=ai27Context;if(gf113Own(e)&&!gf113Committed(e)&&!gf113AttackReady(e))return true;return GF113.base.blocked.apply(this,arguments);};
for(const name of ['s811Start','s911Start','s711Tell']){const base=globalThis[name];if(typeof base==='function')globalThis[name]=function(e){if(gf113Own(e)){const A=e._gf113;if(A.phase==='entry'||!gf113AttackReady(e))return;if(A.active&&!A.paused)gf113SetHead(e,A.flightHeading);}return base.apply(this,arguments);};}
// Queue delays suppress the native primary tick rather than letting weapons
// age or beam directors fire from an aircraft still outside view.
for(const name of ['jetTick','volcTick','s3IceTick','s4ChaseTick','s5SpaceTick','s6StormTick','s711Tick','s811Tick','s911Tick','airPatternTick','aiTick']){
 const base=globalThis[name];if(typeof base!=='function')continue;
 globalThis[name]=function(e){if(gf113Own(e)&&e._gf113.phase==='queue')return;return base.apply(this,arguments);};
}
beginStage=function(){GF113.groups=[];GF113.serial=0;GF113.events=[];return GF113.base.begin.apply(this,arguments);};
globalThis.BOF_GALAGA_FLIGHT={state:GF113,attach:gf113Attach,owns:gf113Own};
