'use strict';
/* Chronos's registered flank animation and physical Chromium ship payloads. */
const CA1208_BASE={effects:updateEffects,flashes:drawNavalFlashes,interceptFx:ordnanceBreak1002};
const CA1210_DASH_LIFT=12,CA1210_DASH_LEAD=.14;
const CA1210_DASH_TURN=.30,CA1210_DASH_SQUARE=.26;

function ca1208Lead(p,frames){
 return {x:clamp(p.x+clamp((p._vx||0)*frames,-65,65),camLeftX()+27,camRightX()-27),
  y:clamp(p.y+clamp((p._vy||0)*frames,-33,33),viewTopY()+185,PLAY.y+PLAY.h-26)};
}
function ca1208BankPlan(b,p){
 const Q=b._ca1205,left=camLeftX()+89,right=camRightX()-89,top=viewTopY();
 const aim=ca1208Lead(p,7+Q.rank*2);
 let best=null;
 const body=CA1205_ART.strike_hover_body,gun=CA1205_ART.strike_hover_gun;
 for(const direction of [1,-1]){
  const mount=body.mounts[ca1209FirePose(direction,body.held)];
  const bore=gun.muzzles[ca1210AimSlot(direction,gun.aimSteps>>1)];
  const dx=(mount[0]+bore[0])*CA1205_CHROME_SCALE,dy=(mount[1]+bore[1])*CA1205_CHROME_SCALE;
  const flank=direction>0?left:right;
  const ceiling=ca1219RangedY(flank,top+145,dx,dy);
  const y=clamp(aim.y-dy-direction*(aim.x-flank-dx),Math.min(top+84,ceiling),ceiling);
  const x=clamp(aim.x-dx-direction*(aim.y-y-dy),left,right);
  const miss=Math.abs(aim.x-(x+dx+direction*(aim.y-y-dy)));
  const out=-direction*(x-b.x);
  const cost=miss*6+Math.abs(x-flank)*.30+Math.max(0,69-out)*.69+(Q.lastBank===direction?26:0);
  if(!best||cost<best.cost)best={x,y,direction,aim,cost};
 }
 return best;
}
function ca1209FirePose(direction,frame){return (direction>0?CA1205_ART.strike_hover_body.poses:0)+frame;}
function ca1212LaunchPose(direction,frame){return (direction>0?CA1205_ART.strike_launch_body.poses:0)+frame;}
function ca1210AimSlot(direction,step){return (direction>0?CA1205_ART.strike_hover_gun.aimSteps:0)+step;}
function ca1210GunPoint(b,R){
 const launch=R.launchPose!=null,body=launch?CA1205_ART.strike_launch_body:CA1205_ART.strike_hover_body;
 const pose=launch?R.launchPose:R.firePose,low=launch&&pose%body.poses===0;
 const gunKey=low?'strike_launch_gun':'strike_hover_gun',gun=CA1205_ART[gunKey],k=CA1205_CHROME_SCALE;
 const [hx,hy]=body.mounts[pose];
 const aimSlot=low?Number(R.direction>0):ca1210AimSlot(R.direction,R.aimStep),[dx,dy]=gun.muzzles[aimSlot];
 const handFrame=body.handOffsets[pose]+(low?0:R.aimStep);
 const px=b.x+hx*k,py=b.y+hy*k;
 return{x:px,y:py,muzzleX:Math.round(px+dx*k),muzzleY:Math.round(py+dy*k),aimSlot,gunKey,handFrame,
  angle:gun.angles[aimSlot]*Math.PI/180};
}
function ca1210AimDash(b,R,dt){
 R.aimCooldown-=dt;if(R.aimCooldown>0)return;
 const gun=CA1205_ART.strike_hover_gun,m=ca1210GunPoint(b,R);
 const p=ca1208Lead(targetShip(m.x,m.y),7+b._ca1205.rank*2);
 const deg=Math.atan2((p.x-m.x)*R.direction,Math.max(35,p.y-m.y))*180/Math.PI;
 const error=deg-Math.abs(gun.angles[m.aimSlot]);
 if(Math.abs(error)<3)return;
 R.aimStep=clamp(R.aimStep+Math.sign(error),0,gun.aimSteps-1);R.aimCooldown=.046;
}
function ca1210DashFlight(b,R,time,dt){
 const u=clamp(time/R.travel,0,1),e=ca1207Ease(u);
 const coast=clamp((time-R.travel)/.54,0,1);
 const lift=18*Math.sin(Math.PI*u)**2+8*Math.sin(Math.PI*coast)**2;
 const x=ca1207LaneX(lerp(R.holdX,R.x,e)),y=lerp(R.holdY-CA1210_DASH_LIFT,R.y,e)-lift;
 const m=ca1205ShotPoint(b),desired=y-ca1219RangedY(x,y,m.muzzleX-b.x,m.muzzleY-b.y);
 const old=R.rangeLift??0;
 R.rangeLift=old+clamp(desired-old,-170*dt,390*dt);
 b.x=x;b.y=y-R.rangeLift;
 ca1205Bounds(b);
}
function ca1210DashTick(b,R,dt){
 const Q=b._ca1205,body=CA1205_ART.strike_hover_body,held=body.held;
 let flightDt=dt;
 if(Q.attack==='brace'){
  const u=clamp(Q.beat/CA1210_DASH_TURN,0,1);
  // The standing sprite gives way to a low draw and a planted crouch.
  if(Q.beat>=.062)R.launchPose=ca1212LaunchPose(R.direction,Q.beat<.167?0:1);
  b.x=lerp(R.holdX,ca1207LaneX(R.holdX),ca1207Ease(u));
  b.y=R.holdY+4*Math.sin(Math.PI*u)**2;
  ca1205Bounds(b);
  if(u<1)return;
  Q.attack='warn';Q.beat=0;
  combatAudio0927(b,'bossWeaponCharge',.40);
  ca1205Log(b,'warning',{move:Q.move,direction:R.direction});
 }
 if(Q.attack==='warn'){
  const u=clamp(Q.beat/Q.warn,0,1);
  const launch=Q.warn-CA1210_DASH_LEAD;
  if(Q.beat<launch){
   b.x=ca1207LaneX(R.holdX);
   b.y=R.holdY-CA1210_DASH_LIFT*ca1207Ease(Q.beat/launch);
   ca1205Bounds(b);
  }else{
   if(Q.beat-dt<launch)combatAudio0927(b,'jetDash',.25);
   ca1210DashFlight(b,R,Q.beat-launch,dt);
   flightDt=0;
  }
  const push=.38;
  if(Q.beat<push){
   R.launchPose=ca1212LaunchPose(R.direction,Q.beat<.084?1:Q.beat<.23?2:3);
  }else{
   R.launchPose=null;
   const lean=clamp((Q.beat-push)/(Q.warn-push),0,1);
   R.firePose=ca1209FirePose(R.direction,Math.round(held*ca1207Ease(lean)));
  }
  if(Q.beat<Q.warn-.13)ca1210AimDash(b,R,dt);
  combatWarningTick(b,'ca1206-bank',Q.beat,Q.warn);
  if(u<1)return;
  Q.attack='fire';Q.beat=0;Q.next=0;
  ca1205Log(b,'modular dash fire',{direction:R.direction,angle:ca1210GunPoint(b,R).angle});
 }
 if(Q.attack==='fire'){
  ca1210DashFlight(b,R,CA1210_DASH_LEAD+Q.beat,flightDt);
  const settle=Math.sin(Math.PI*clamp(Q.beat/.73,0,1));
  R.firePose=ca1209FirePose(R.direction,held+Math.round(settle*(body.poses-1-held)));
  if(Q.beat>.16)ca1210AimDash(b,R,dt);
  Q.next-=dt;
  while(Q.next<=0&&Q.volley<Q.rounds)ca1205Fire(b);
  if(Q.volley>=Q.rounds){
   Q.flash=0;ca1207PeelAway(b,true);R.recoverTime=Q.next;Q.next+=CA1210_DASH_SQUARE;
  }
  return;
 }
 const recovery=clamp(Q.beat/R.recoverTime,0,1);
 if(recovery<1)R.firePose=ca1209FirePose(R.direction,Math.round(held*(1-ca1207Ease(recovery))));
 else{
  const square=clamp((Q.beat-R.recoverTime)/CA1210_DASH_SQUARE,0,1);
  R.firePose=null;
  R.launchPose=square>=.88?null:ca1212LaunchPose(R.direction,3-Math.min(3,Math.floor(square/.22)));
 }
 ca1207PeelTick(b,dt,recovery<1?Math.sin(Math.PI*recovery):0);
}

function ca1210SpinTransit(b,R,dt){
 const Q=b._ca1205,T=R.scene,deep=CA1205_ART.strike_spin_depth.depths-1;
 const returning=T.returning;
 T.age+=dt;
 const u=clamp(T.age/T.time,0,1),e=ca1207Ease(u),off=viewTopY()-228;
 if(T.phase==='depart'){
  b.x=returning?ca1207LaneX(T.x):lerp(T.x,R.x,e);
  b.y=lerp(T.y,off,returning?u*u:e);
  if(returning)R.yaw=ca1206Yaw(Math.round(e*CA1206_YAW_STEPS/2)*R.direction);
  else R.depth=Math.round(deep*u);
  if(u===1){
   R.scene={...T,phase:'hidden',age:0,time:.17};
   ca1205Log(b,returning?'rotary return cleared screen':'rotary cleared screen');
  }
 }else if(T.phase==='hidden'){
  b.y=off;
  if(u===1){
   R.yaw=0;
   R.scene={...T,phase:'enter',age:0,time:returning?.68:.54};
   ca1205Log(b,returning?'rotary return entry':'rotary background entry');
  }
 }else{
  b.x=returning?ca1207LaneX(T.x):R.x;
  b.y=lerp(off,returning?viewTopY()+135:R.y,1-(1-u)*(1-u));
  if(returning)R.depth=Math.round(deep*(1-u));
  if(u===1){
   if(returning){
    R.scene=null;R.depth=null;
    ca1205Log(b,'rotary foreground return');
    ca1207PeelAway(b);
   }else{
    R.scene={phase:'deep'};Q.attack='warn';Q.beat=0;
    combatAudio0927(b,'bossWeaponCharge',.44);
   }
  }
 }
 ca1205Bounds(b);
}

function ca1208CommitPayload(b,F,p){
 const aim=ca1208Lead(p,F.ordnance==='bomb'?13:8);
 if(F.ordnance==='bomb')aim.y=clamp(aim.y,viewTopY()+221,PLAY.y+PLAY.h-54);
 F.payloadTell={aim,at:efxClock,rounds:0};
 if(F.ordnance==='bomb')combatAudio0927(b,'bossWeaponCharge',.21);
 ca1205Log(b,'chromium payload warning',{kind:F.ordnance,pass:F.pass,x:aim.x,y:aim.y});
}
function ca1208Wing(b,side){
 const a=ca1205Angle(b._ca1205.flight.heading),forward=(side?33:57)*CA1205_JET_UNIT;
 const lateral=side*69*CA1205_JET_UNIT;
 return{x:b.x+Math.sin(a)*forward+Math.cos(a)*lateral,y:b.y+Math.cos(a)*forward-Math.sin(a)*lateral};
}
function ca1208ReleasePayload(b,F){
 const Q=b._ca1205,T=F.payloadTell,bomb=F.ordnance==='bomb';
 if(!T||(!bomb&&T.rounds>0&&efxClock-T.lastLaunch<.16))return;
 const side=bomb?0:(F.pass%2===0?-1:1)*(T.rounds===0?1:-1);
 const p=ca1208Wing(b,side),a=ca1205Angle(F.heading),speed=4.55+Q.rank*.47;
 const q=eShootT(p.x,p.y,Math.PI/2-a,speed,'emissile',{silent:true,noMuzzle:true,w:bomb?27:16,h:bomb?27:36});
 const D={kind:F.ordnance,aim:T.aim,fuse:bomb?1.04:0,radius:37+Q.rank*2,pass:F.pass};
 // The native missile loop still owns interception and movement. The payload
 // supplies its own exhaust and flies a committed vector without homing.
 Object.assign(q,{_ca1205Owner:b,_ca1208Payload:D,_boss:true,_noArsenal:true,_physicalMissile:true,
  _ownInterceptFX:true,_energyOrdnance:true,_committed:true,homing:false});
 if(bomb){
  q.vx=(T.aim.x-p.x)/(D.fuse*60);q.vy=(T.aim.y-p.y)/(D.fuse*60);
  q.ang=Math.atan2(q.vy,q.vx);
 }
 const payload=Q.payload??={rounds:[],fx:[]};
 payload.rounds.push(q);payload.fx.push({kind:'strike_ignition',x:p.x,y:p.y,t:0,life:.24});
 T.rounds++;T.lastLaunch=efxClock;F.payloadReleased=bomb||Q.rank<3||T.rounds>=2;
 combatAudio0927(b,bomb?'combatServo0927':'enemyMissile',.13);
 ca1205Log(b,'chromium payload released',{kind:D.kind,pass:F.pass,side,x:p.x,y:p.y,aim:T.aim});
}
function ca1208Burst(q,x,y,armed=false){
 const b=q._ca1205Owner,D=q._ca1208Payload,P=b?._ca1205?.payload;
 if(!P||D.resolved)return;
 D.resolved=true;q.dead=true;
 P.fx.push({kind:armed?'strike_plasma_burst':'strike_intercept',x,y,t:0,life:armed?.55:.35});
 combatAudio0927(b,armed?'expBig':'combatModule0927',.13);
 if(armed){
  shake=Math.max(shake,4);
  for(const seat of seatList())withSeat(seat,()=>{
   if(!player.dead&&!player.out&&player.invuln<=0&&dist2(player.x,player.y,x,y)<D.radius*D.radius)
    playerHit('Chromium plasma bomb');
  });
 }
 ca1205Log(b,armed?'chromium bomb impact':'chromium payload break',{kind:D.kind,pass:D.pass,x,y});
}
function ca1208DrawRound(q){
 const D=q._ca1208Payload,t=projectileVisualAge(q);
 if(D.kind==='bomb')ca1205Atlas('strike_bomb',Math.floor(t*13)%4,q.x,q.y);
 else{
  const n=CA1205_ART.strike_missile.angles;
  const a=((Math.round(Math.atan2(q.vx,q.vy)*n/TAU)%n)+n)%n;
  ca1205Atlas('strike_missile',a*2+Math.floor(t*22)%2,q.x,q.y);
 }
 return true;
}

ordnanceBreak1002=function(q){
 if(!q?._ca1208Payload)return CA1208_BASE.interceptFx.apply(this,arguments);
 ca1208Burst(q,q.x,q.y);
};
updateEffects=function(dt){
 const result=CA1208_BASE.effects.apply(this,arguments),b=boss,Q=b?._ca1205,P=Q?.payload;
 if(!P||Q.form!=='ship'||Q.transform)return result;
 for(const f of P.fx)f.t+=dt;
 P.fx=P.fx.filter(f=>f.t<f.life);
 for(const q of P.rounds){
  const D=q._ca1208Payload;
  if(q.dead){
   if(q.y>viewTopY()&&q.y<VH&&q.x>camLeftX()&&q.x<camRightX())ca1208Burst(q,q.x,q.y);
  }else if(D.fuse&&q.t>=D.fuse)ca1208Burst(q,D.aim.x,D.aim.y,true);
  else if(q.t>=2.8)q.dead=true;
 }
 P.rounds=P.rounds.filter(q=>!q.dead);
 return result;
};
drawNavalFlashes=function(){
 const result=CA1208_BASE.flashes.apply(this,arguments),b=boss,Q=b?._ca1205,P=Q?.payload,F=Q?.flight;
 if(Q?.form!=='ship'||Q.transform||b.dead)return result;
 if(F?.ordnance==='bomb'&&F.payloadTell&&!F.payloadReleased&&F.state!=='exit'&&F.state!=='hidden'){
  const T=F.payloadTell;
  groundTargetReticleDraw(T.aim.x,T.aim.y,(37+Q.rank*2)*2,clamp((efxClock-T.at)/1.7,0,1),.9);
 }
 if(P){
  for(const q of P.rounds){
   const D=q._ca1208Payload;
   if(D.fuse&&!q.dead)groundTargetReticleDraw(D.aim.x,D.aim.y,D.radius*2,.38+.62*clamp(q.t/D.fuse,0,1),.9);
  }
  for(const f of P.fx)ca1205Atlas(f.kind,Math.min(3,Math.floor(f.t/f.life*4)),f.x,f.y);
 }
 return result;
};
