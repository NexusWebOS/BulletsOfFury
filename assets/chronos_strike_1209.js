'use strict';
/* CX1209 - Chronos strike motion, December 9, 2026 (Claude Code).
   Mike: "make better banking and sliding and the way he goes about doing this, same with the laser
   beam sequences. It's janky, we gotta make it fast, awesome, cool as hell and most importantly,
   deadly and keeps you on your toes."
   Measured before (BOSS5 trace, film_moves.py): the bank dash stood almost still for ~1.0 s, slid
   for 0.45 s, then fired most of its volley parked; one dash per turn. The unarmed laser glided at
   160 px/s and then stood 1.25 s. The flyby crossed at a flat 262 px/s for ~10 s.
     bank dash   short crouch tell, explosive thruster slide (exponential, ~1500 px/s peak) that
                 fires the whole way and rakes the gun onto the pilot, then a re-telegraphed dash
                 back across the screen: 1/2/3/3/4 dashes (easy..insanity). Each dash keeps the
                 native green/yellow/red FOV lane and jetDash cue.
     laser       snap into position, fire, snap to the pilot's other side and fire again
                 (2/2/3/3/4 snaps), each re-warned.
     reactor     the chest beam now rakes sideways across the pilot. The full swept band is shown in
                 the FOV colours during the charge, with chevrons for direction; outrun it to the
                 start side.
     flyby       ~40% faster passes, one extra cannon shot per volley.
     twin        snaps to its firing spot instead of gliding.
   Motion read: lean into the travel (up to 9 deg) and blue afterimages above 320 px/s.
   Shot origins, hit masks, damage, HP and the attack book are native. window.CX1209_OFF=1 restores
   the previous behaviour. */
const CX1209={base:{dash:ca1210DashTick,start:ca1206StartRotary,regular:ca1212RegularTick,ground:ca1205GroundTick,
 actor:ca1205Actor,body:ca1223CannonBody,draw:ca1212DrawRegular,flyStart:ca1218CannonFlybyStart,beat:ca1218CannonBeat,
 reactor:ca1216ReactorTick,twin:ca1215TwinTick},log:[]};
const CX1209_DASHES=[1,2,3,3,4],CX1209_WARN=[.70,.62,.55,.50,.45],CX1209_REWARN=[.52,.46,.42,.38,.36];
const CX1209_SNAPS=[2,2,3,3,4],CX1209_BRACE=.16,CX1209_TILT=.157;
function cxOn(){return !window.CX1209_OFF;}
function cxLog(b,what,o){CX1209.log.push({t:+(efxClock||0).toFixed(2),what,...(o||{})});if(CX1209.log.length>400)CX1209.log.shift();ca1205Log(b,'cx '+what,o);}
// Critically damped approach with a speed cap: a thruster kick that skids to a stop.
function cxSnap(b,x,y,dt,k=10,cap=1500){
 const dx=x-b.x,dy=y-b.y,d=Math.hypot(dx,dy);
 if(d<.4){b.x=x;b.y=y;ca1205Bounds(b);return true;}
 const step=Math.min(d*(1-Math.exp(-k*dt)),cap*dt);
 b.x+=dx/d*step;b.y+=dy/d*step;ca1205Bounds(b);return d<3;
}
/* ---------- motion read: velocity, trail ---------- */
function cxTrack(b,x0,y0,dt){
 const M=b._cx1209||(b._cx1209={vx:0,vy:0,trail:[],tilt:0});
 if(!(dt>0))return;
 const jx=b.x-x0,jy=b.y-y0;
 if(Math.hypot(jx,jy)>90){M.trail.length=0;M.vx=M.vy=0;return;}   // teleport / depth cut
 const vx=jx/dt,vy=jy/dt,k=1-Math.exp(-dt*22);
 M.vx+=(vx-M.vx)*k;M.vy+=(vy-M.vy)*k;
 const now=efxClock||0;
 M.trail.push({x:b.x,y:b.y,t:now});
 while(M.trail.length&&now-M.trail[0].t>.2)M.trail.shift();
 const want=clamp(M.vx/1350,-1,1)*CX1209_TILT;
 M.tilt+=(want-M.tilt)*(1-Math.exp(-dt*16));
}
ca1205GroundTick=function(b,dt){
 const x=b.x,y=b.y;CX1209.base.ground.apply(this,arguments);
 if(cxOn())cxTrack(b,x,y,dt);
};
/* ---------- bank dash ---------- */
function cxBankFor(b,p,direction){
 const Q=b._ca1205,left=camLeftX()+89,right=camRightX()-89,top=viewTopY(),aim=ca1208Lead(p,7+Q.rank*2);
 const body=CA1205_ART.strike_hover_body,gun=CA1205_ART.strike_hover_gun;
 const mount=body.mounts[ca1209FirePose(direction,body.held)],bore=gun.muzzles[ca1210AimSlot(direction,gun.aimSteps>>1)];
 const dx=(mount[0]+bore[0])*CA1205_CHROME_SCALE,dy=(mount[1]+bore[1])*CA1205_CHROME_SCALE;
 const flank=direction>0?left:right,ceiling=ca1219RangedY(flank,top+145,dx,dy);
 const y=clamp(aim.y-dy-direction*(aim.x-flank-dx),Math.min(top+84,ceiling),ceiling);
 const x=clamp(aim.x-dx-direction*(aim.y-y-dy),left,right);
 return {x,y,direction};
}
ca1206StartRotary=function(b){
 CX1209.base.start.apply(this,arguments);
 const Q=b._ca1205,R=Q.rotary;
 if(!cxOn()||!R||R.spin)return;
 const rank=clamp(Q.rank|0,0,4);
 R.cx={n:0,of:CX1209_DASHES[rank]};
 // A dash that only slides a few px reads as a stutter: wind up from further back instead.
 // The end point (and so the gun's aim line) is native; only the run-up moves. Start on
 // whichever side of the end point he is already on, 220 px out, or the other side if walled.
 if(Math.abs(R.x-R.holdX)<140){
  const L=camLeftX()+89,Rt=camRightX()-89;let side=b.x>=R.x?1:-1;
  R.holdX=clamp(R.x+side*220,L,Rt);
  if(Math.abs(R.x-R.holdX)<140)R.holdX=clamp(R.x-side*220,L,Rt);
 }
 Q.warn=CX1209_WARN[rank];
 Q.rounds=10+rank*3;
 cxLog(b,'bank dash',{dashes:R.cx.of,direction:R.direction,at:Math.round(b.x),holdX:Math.round(R.holdX),x:Math.round(R.x),L:Math.round(camLeftX()),R:Math.round(camRightX())});
};
/* Strafing run (Mike, Dec 10: the side slide and tilt read weird; fly off, then come back
   angled with the chaingun and cross fast). Phases on R.cx.ph:
     brace  crouch (launch pose 1->2)
     lift   leap pose, thrusters, accelerating straight up off the top of the screen
     wait   off screen; the strafe lane at the pass height is shown in FOV colours with
            chevrons and an entry arrow on the side he will come from
     pass   enters from that side edge already in the held chaingun lean and crosses the whole
            screen fast, firing and raking the aim onto the pilot; leaves by the far edge
     drop   after the last pass he drops back in from the top, landing pose, into the
            native recovery window
   The gun faces the way he flies (R.direction), so rounds lead ahead of him and fall
   across the screen in front of the pass. */
const CX1209_PASS_SPEED=[880,980,1080,1160,1240];
function cxPassLane(b,R,n){
 const top=viewTopY(),p=targetShip(b.x,b.y);
 // Alternate high and low lanes, always well above the pilot.
 const y=clamp(top+92+(n%2)*38,top+80,Math.min(top+150,p.y-150));
 const L=camLeftX(),Rt=camRightX(),s=R.direction;
 return {y,from:s>0?L-120:Rt+120,to:s>0?Rt+120:L-120,s};
}
function cxFeet(R){
 const k=CA1205_CHROME_SCALE;
 if(R.launchPose!=null)return {x:(R.direction>0?55:-56)*k,y:152*k};
 return {x:(R.direction>0?59:-59)*k,y:150*k};
}
function cxDashTick(b,R,dt){
 const Q=b._ca1205,body=CA1205_ART.strike_hover_body,held=body.held,C=R.cx,rank=clamp(Q.rank|0,0,4);
 const top=viewTopY();
 if(!C.ph){C.ph='brace';C.t=0;}
 C.t+=dt;
 if(C.ph==='brace'){
  Q.attack='brace';R.firePose=null;R.launchPose=ca1212LaunchPose(R.direction,C.t<.08?1:2);
  b.y+=Math.min(1,dt*30)*(R.holdY+8-b.y);ca1205Bounds(b);
  if(C.t<CX1209_BRACE)return;
  C.ph='lift';C.t=0;C.vy=-260;C.jet=1;cxEdgeWarm();
  combatAudio0927(b,'jetDash',.30);shake=Math.max(shake,2);
  cxLog(b,'lift off',{x:Math.round(b.x),y:Math.round(b.y)});
 }
 if(C.ph==='lift'){
  R.launchPose=ca1212LaunchPose(R.direction,3);
  C.vy-=3400*dt;b.y+=C.vy*dt;b.x+=R.direction*-60*dt;ca1205Bounds(b);
  if(b.y>top-200)return;
  C.ph='wait';C.t=0;C.jet=0;C.lane=cxPassLane(b,R,C.n);
  Q.attack='warn';Q.beat=0;Q.warn=C.n?CX1209_REWARN[rank]:CX1209_WARN[rank];
  R.aimStep=4;R.aimCooldown=0;b._noHit=true;
  combatAudio0927(b,'bossWeaponCharge',.40);
 }
 if(C.ph==='wait'){
  const Ln=C.lane;b.x=Ln.from;b.y=Ln.y;ca1205Bounds(b);
  R.launchPose=null;R.firePose=ca1209FirePose(R.direction,held);
  combatWarningTick(b,'ca1206-bank',Q.beat,Q.warn);
  if(Q.beat<Q.warn)return;
  C.ph='pass';C.t=0;C.jet=1;b._noHit=false;
  Q.attack='fire';Q.beat=0;Q.next=0;Q.volley=0;Q.rounds=999;
  combatAudio0927(b,'jetDash',.30);
  cxLog(b,'strafe pass',{n:C.n,direction:R.direction,y:Math.round(Ln.y)});
 }
 if(C.ph==='pass'){
  const Ln=C.lane,span=Math.abs(Ln.to-Ln.from),done=Math.abs(b.x-Ln.from)/span;
  // Burst in hot, ease a touch through the middle, punch out.
  const v=CX1209_PASS_SPEED[rank]*(1.25-.35*Math.sin(Math.PI*clamp(done,0,1)));
  b.x+=Ln.s*v*dt;b.y=Ln.y+14*Math.sin(Math.PI*clamp(done,0,1));ca1205Bounds(b);
  const spin=Math.floor(C.t*18)%(body.poses-held);
  R.firePose=ca1209FirePose(R.direction,held+spin);
  ca1210AimDash(b,R,dt);
  const m=ca1205ShotPoint(b),on=m.muzzleX>camLeftX()+6&&m.muzzleX<camRightX()-6;
  Q.next-=dt;
  if(on)while(Q.next<=0)ca1205Fire(b);
  else Q.next=Math.max(Q.next,0);
  if((b.x-Ln.to)*Ln.s<0)return;
  Q.flash=0;C.n++;C.jet=0;b._noHit=true;
  if(C.n<C.of){
   R.direction=-R.direction;Q.lastBank=R.direction;
   C.ph='wait';C.t=0;C.lane=cxPassLane(b,R,C.n);
   Q.attack='warn';Q.beat=0;Q.warn=CX1209_REWARN[rank];R.aimStep=4;
   combatAudio0927(b,'bossWeaponCharge',.34);
   return;
  }
  // Drop back in from the top on the side the pilot is not on.
  const p=targetShip(b.x,b.y),L=camLeftX()+110,Rt=camRightX()-110;
  C.ph='drop';C.t=0;C.dx=p.x<(L+Rt)/2?Rt-30:L+30;b.x=C.dx;b.y=top-200;ca1205Bounds(b);
  R.firePose=null;R.launchPose=ca1212LaunchPose(R.direction,3);
  Q.attack='recover';Q.beat=0;
  return;
 }
 if(C.ph==='drop'){
  const u=clamp(C.t/.42,0,1),e=1-(1-u)**3;
  b._noHit=u<.25;b.x=C.dx;b.y=lerp(top-200,top+110,e);ca1205Bounds(b);C.jet=u<.85?1:0;
  R.launchPose=ca1212LaunchPose(R.direction,u<.7?3:u<.88?2:1);
  if(u<1)return;
  shake=Math.max(shake,2);b._noHit=false;
  R.launchPose=null;R.firePose=null;Q.peel=null;Q.rotary=null;
  Q.attack='strafe-open';Q.beat=0;Q.recoveryY=b.y;Q.flash=0;
  cxLog(b,'strafe landed',{x:Math.round(b.x)});
  return;
 }
}
ca1210DashTick=function(b,R,dt){
 if(!cxOn()||!R.cx)return CX1209.base.dash.apply(this,arguments);
 cxDashTick(b,R,dt);
};
/* ---------- unarmed / rage cannons ---------- */
function cxLaserAim(b,A,side,rank){
 const Q=b._ca1205,left=camLeftX(),right=camRightX(),top=viewTopY();
 const moves=CA1205_ART.unarmed_actor.moves,frames=side<0?moves.left:moves.right;
 const target=targetShip(b.x,b.y);
 const to=clamp(target.x-side*105,left+95,right-95);
 const p=ca1212RegularSocket({x:to,y:top+126},frames[3],ca1223CannonUnit(b));
 const turn=Math.abs(CA1205_STRAIGHT-ca1205Aim(p.muzzleX,p.muzzleY,target));
 Object.assign(A,{frames,to,heading:CA1205_STRAIGHT+side*clamp(turn,2,4),side});
}
function cxLaserTick(b,A,dt){
 const Q=b._ca1205,rank=clamp(Q.rank|0,0,4),top=viewTopY();
 if(A.t<A.warn){
  cxSnap(b,A.to,top+126,dt,11,1500);
  combatWarningTick(b,'ca1212-laser-'+A.cx.n,A.t,A.warn);return;
 }
 if(A.shots<A.count&&A.t>=A.next){
  const p=ca1212RegularSocket(b,A.frames[3]);
  ca1216CannonFire(b,p.muzzleX,p.muzzleY,A.heading);
  combatAudio0927(b,'laserCannon',.18);shake=Math.max(shake,1.6);
  A.shots++;A.next+=A.interval;A.lastFire=A.t;Q.flash=.075;
 }
 if(A.t<A.until)return;
 A.cx.n++;
 if(A.cx.n<A.cx.of){
  cxLaserAim(b,A,-A.side,rank);
  A.t=0;A.warn=CX1209_REWARN[rank];A.next=A.warn;A.shots=0;A.lastFire=null;
  A.until=A.warn+(A.count-1)*A.interval+.16;
  combatAudio0927(b,'jetDash',.26);
  cxLog(b,'laser snap',{n:A.cx.n,side:A.side,to:Math.round(A.to)});
  return;
 }
 Q.regularAttack=null;Q.attack='recover';Q.next=.40-rank*.05;
}
function cxShapeAttack(b,A){
 const Q=b._ca1205,rank=clamp(Q.rank|0,0,4),left=camLeftX(),right=camRightX();
 A.cx={n:0};
 if(A.kind==='laser'){
  A.cx.of=CX1209_SNAPS[rank];
  cxLaserAim(b,A,Q.cannonSide!=null?-Q.cannonSide:-1,rank);
  A.warn=CX1209_WARN[rank];A.interval=.21-rank*.015;A.count=3+Math.floor(rank/2);
  A.next=A.warn;A.shots=0;A.until=A.warn+(A.count-1)*A.interval+.16;
  cxLog(b,'laser',{snaps:A.cx.of,count:A.count});
 }else if(A.kind==='wave'){
  // Rake: start beside the pilot, sweep through them and past.
  const p=targetShip(b.x,b.y),dir=p.x>=b.x?1:-1,L=left+95,R=right-95;
  const span=230+rank*18;
  let s0=clamp(p.x-dir*90,L,R),s1=clamp(s0+dir*span,L,R);
  if(Math.abs(s1-s0)<150){s1=s0;s0=clamp(s1-dir*span,L,R);}
  A.cx.s0=s0;A.cx.s1=s1;A.to=s0;
  A.warn=Math.max(.95,A.warn-.12);A.beamTime=.95+rank*.06;A.until=A.warn+A.beamTime+.24;
  cxLog(b,'reactor rake',{from:Math.round(s0),to:Math.round(s1)});
 }
}
ca1212RegularTick=function(b,dt){
 const Q=b._ca1205,x=b.x,y=b.y;
 if(!cxOn())return CX1209.base.regular.apply(this,arguments);
 const A=Q.regularAttack;
 if(A?.kind==='laser'&&A.cx){
  const d=Q.form==='rage'?dt*CA1223_RAGE_RATE:dt;
  A.t+=d;cxLaserTick(b,A,d);
 }else{
  CX1209.base.regular.apply(this,arguments);
  const N=Q.regularAttack;
  if(N&&!N.cx&&(N.kind==='laser'||N.kind==='wave')&&N!==A)cxShapeAttack(b,N);
 }
 cxTrack(b,x,y,dt);
};
ca1216ReactorTick=function(b,A,dt){
 const C=A.cx;
 if(!cxOn()||C?.s0==null)return CX1209.base.reactor.apply(this,arguments);
 const top=viewTopY();
 if(A.t<A.warn)cxSnap(b,C.s0,top+126,dt,9,1200);
 else{
  const u=clamp((A.t-A.warn)/A.beamTime,0,1),e=u<.5?2*u*u:1-2*(1-u)*(1-u);
  b.x=lerp(C.s0,C.s1,.08*u+.92*e);ca1205Bounds(b);
 }
 // The native charge glides toward A.to; hold it on the live position so only the rake moves him.
 const to=A.to;A.to=b.x;
 try{return CX1209.base.reactor.apply(this,arguments);}finally{A.to=to;}
};
ca1215TwinTick=function(b,A,dt){
 if(cxOn()&&A.t<A.deploy)cxSnap(b,A.to,viewTopY()+123,dt,10,1400);
 return CX1209.base.twin.apply(this,arguments);
};
ca1218CannonFlybyStart=function(b){
 CX1209.base.flyStart.apply(this,arguments);
 const A=b._ca1205.regularAttack;
 if(!cxOn()||A?.kind!=='flyby')return;
 for(const S of A.route){
  if(S.kind==='pass')S.time*=.62;
  else if(S.kind==='turn')S.time=.30;
  else S.time*=.72;
 }
 cxLog(b,'flyby',{passes:A.route.filter(S=>S.kind==='pass').map(S=>+S.time.toFixed(2))});
};
ca1218CannonBeat=function(b,A,S){
 CX1209.base.beat.apply(this,arguments);
 const B=A.beat;
 if(!cxOn()||!B)return;
 B.count+=1;B.interval*=.78;B.end=B.fire+(B.count-1)*B.interval+.092;
};
/* ---------- draw: lean, afterimages, rake band ---------- */
function cxMotion(b){return cxOn()&&b?._cx1209&&!b.dead?b._cx1209:null;}
function cxWithMotion(b,unit,draw,noTilt){
 const M=cxMotion(b);
 if(!M){draw();return;}
 const speed=Math.hypot(M.vx,M.vy),now=efxClock||0;
 if(speed>320&&M.trail.length>2){
  const x=b.x,y=b.y,a=clamp((speed-320)/700,0,1);
  for(const [age,alpha] of [[.12,.16],[.085,.24],[.05,.34]]){
   let g=null;for(const p of M.trail)if(now-p.t>=age)g=p;
   if(!g||Math.hypot(g.x-x,g.y-y)<10)continue;
   ctx.save();ctx.globalAlpha=alpha*a;ctx.globalCompositeOperation='lighter';
   b.x=g.x;b.y=g.y;
   try{draw();}finally{b.x=x;b.y=y;ctx.restore();}
  }
 }
 if(noTilt||Math.abs(M.tilt)<.004){draw();return;}
 const px=b.x,py=b.y+40*unit;
 ctx.save();ctx.translate(px,py);ctx.rotate(M.tilt);ctx.translate(-px,-py);
 try{draw();}finally{ctx.restore();}
}
function cxLaneBand(b,C,Q){
 const Ln=C.lane,u=clamp(Q.beat/Q.warn,0,1),phase=l23FovPhase(u);
 const col=phase==='green'?'60,255,110':phase==='yellow'?'255,226,60':'255,60,60';
 const L=camLeftX(),R=camRightX(),y=Math.round(Ln.y+60),h=46,now=efxClock||0,pulse=.5+.5*Math.sin(now*(10+18*u));
 ctx.save();
 ctx.fillStyle=`rgba(${col},${(.07+.10*u)*(.7+.3*pulse)})`;ctx.fillRect(L,y-h,R-L,h*2);
 ctx.fillStyle=`rgba(${col},${.5+.4*pulse})`;ctx.fillRect(L,y-h,R-L,2);ctx.fillRect(L,y+h-2,R-L,2);
 ctx.restore();
 cxEntryMarkers(Ln.s,y,u,now);
}
// Mike: warn where he comes from with the helicopter boss's own edge markers
// (sonic_effects_1021 sx21EntryDraw): the FOV-coloured impact-imminent asterisk
// at the screen edge plus two warn_escape_arrow_0916 arrows pointing inward.
const CX_EDGE_KEYS=['warn_escape_arrow_0916','bmfx_alert_green_impact_imminent','bmfx_alert_yellow_impact_imminent','bmfx_alert_red_impact_imminent'];
function cxEdgeWarm(){for(const k of CX_EDGE_KEYS)XART.rdy(k);}
function cxEntryMarkers(s,y,u,now){
 const z=viewZoom(),p=clamp(u,0,.999),key='bmfx_alert_'+l23FovPhase(p)+'_impact_imminent';
 const x=s>0?camLeftX()+26/z:camRightX()-26/z,rot=s>0?0:Math.PI;
 const pulse=.40+.60*(.5+.5*Math.cos(now*TAU*(3+p*3)));
 ctx.save();ctx.imageSmoothingEnabled=false;ctx.globalAlpha=pulse;
 if(XART.rdy(key)){const im=XART.get(key),sz=34/z;ctx.drawImage(im,x-sz/2,y-sz/2,sz,sz);}
 if(XART.rdy('warn_escape_arrow_0916')){const im=XART.get('warn_escape_arrow_0916'),w=34/z,h=w*im.height/im.width;
  for(const d of [30,58]){ctx.save();ctx.translate(x+s*d/z,y);ctx.rotate(rot);ctx.drawImage(im,-w/2,-h/2,w,h);ctx.restore();}}
 ctx.restore();CX1209.edgeLast={x,y,key,s,alpha:pulse};
}
// Hard-pixel thruster plume from the feet, pointing away from the travel.
function cxJets(b,R,C){
 if(!C.jet)return;
 const f=cxFeet(R),now=efxClock||0,x0=b.x+f.x,y0=b.y+f.y;
 const back=C.ph==='pass'?-R.direction:0,down=C.ph==='pass'?.35:1;
 const len=(C.ph==='pass'?46:58)+Math.sin(now*60)*6,n=Math.hypot(back,down)||1,dx=back/n,dy=down/n;
 ctx.save();ctx.globalCompositeOperation='lighter';
 for(let i=0;i<len;i+=3){
  const t=i/len,w=Math.max(1,Math.round((1-t)*9+(Math.random()<.3?1:0)));
  const c=t<.25?'230,250,255':t<.6?'90,190,255':'40,90,255',a=(1-t)*(.9-.2*Math.random());
  ctx.fillStyle=`rgba(${c},${a})`;
  ctx.fillRect(Math.round(x0+dx*i-w/2),Math.round(y0+dy*i-w/2),w,w);
 }
 ctx.restore();
}
ca1205Actor=function(b){
 const self=this,args=arguments,Q=b?._ca1205;
 if(!cxOn()||Q?.form!=='chromium')return CX1209.base.actor.apply(self,args);
 const R=Q.rotary,C=R?.cx;
 if(C&&C.ph==='wait'){cxLaneBand(b,C,Q);return;}
 if(C&&!b.dead)cxJets(b,R,C);
 cxWithMotion(b,CA1205_CHROME_SCALE,()=>CX1209.base.actor.apply(self,args),true);
};
ca1223CannonBody=function(b){
 const self=this,args=arguments;
 if(!cxOn())return CX1209.base.body.apply(self,args);
 cxWithMotion(b,ca1223CannonUnit(b),()=>CX1209.base.body.apply(self,args));
};
function cxRakeBand(b,A){
 const C=A.cx;if(!C||C.s0==null||A.t>=A.warn)return;
 const u=clamp(A.t/A.warn,0,1),phase=l23FovPhase(u);
 const col=phase==='green'?'60,255,110':phase==='yellow'?'255,226,60':'255,60,60';
 const pose=ca1212UnarmedPose(b._ca1205),p=ca1212RegularSocket(b,pose),off=p.muzzleX-b.x;
 const x0=Math.min(C.s0,C.s1)+off-22,x1=Math.max(C.s0,C.s1)+off+22,y0=p.muzzleY,y1=VH;
 const pulse=.5+.5*Math.sin((efxClock||0)*(10+18*u));
 ctx.save();
 ctx.fillStyle=`rgba(${col},${(.08+.10*u)*(.7+.3*pulse)})`;ctx.fillRect(Math.round(x0),y0,Math.round(x1-x0),y1-y0);
 ctx.fillStyle=`rgba(${col},${.55+.35*pulse})`;
 ctx.fillRect(Math.round(x0),y0,2,y1-y0);ctx.fillRect(Math.round(x1)-2,y0,2,y1-y0);
 // Chevrons marching in the sweep direction.
 const dir=Math.sign(C.s1-C.s0)||1,step=34,shift=((efxClock||0)*120)%step;
 ctx.strokeStyle=`rgba(${col},${.35+.4*u})`;ctx.lineWidth=2;
 for(let y=y0+40;y<y1-10;y+=70){
  for(let x=x0+12+(dir>0?shift:step-shift);x<x1-12;x+=step){
   ctx.beginPath();ctx.moveTo(x-dir*5,y-7);ctx.lineTo(x+dir*4,y);ctx.lineTo(x-dir*5,y+7);ctx.stroke();
  }
 }
 ctx.restore();
}
ca1212DrawRegular=function(b){
 const A=b?._ca1205?.regularAttack;
 if(cxOn()&&A?.kind==='wave')cxRakeBand(b,A);
 return CX1209.base.draw.apply(this,arguments);
};
window.BOF_CHRONOS_STRIKE_1209=CX1209;
