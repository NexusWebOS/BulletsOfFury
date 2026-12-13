'use strict';
// Dracodia's Chronos slot. Keep the donor health ledger and the Stage 5 boss independent.
const DL12={enter:v18Enter,tick:v19NativeTick,draw:v19DonorDraw,rig:v19HammerRig,pose:hb20Pose,
 clear:v18Clear,clip:v18Clip,contact:target17BossContact,load:stageLoadBegin,keys:v18Keys,warm:v18Warm,serial:0};
const dl12Keys=Object.entries(DL12_ART.art).map(([name,a])=>{
 a.key='dl12_'+name;XART._src[a.key]=a.path;return a.key;
});
v18Keys=function(){return [...DL12.keys.apply(this,arguments),...dl12Keys];};
v18Warm=function(){return DL12.warm.apply(this,arguments)&&dl12Keys.every(k=>XART.rdy(k));};
stageLoadBegin=function(n,keys){
 if(n===8)Snd.prepare(['fusionBeam','bossWeaponCharge','laserBeamEnd','enemyLaser','expBig','shadowRelease']);
 return DL12.load.call(this,n,n===8?[...(keys||[]),...dl12Keys]:keys);
};
v18Enter=function(b){
 const r=DL12.enter.apply(this,arguments);
 if(rd74Own(b)){
  const Q=rd74Init(b);
  Q.parts[1].destroyed=Q.parts[2].destroyed=true;
  Q.gunHP=Q.hammerHP=0;Q.seq=0;Q.cool=.48;
  b._lastPart=null;b.name='DRACODIA - DEMON CHRONOS';
 }
 return r;
};
function dl12Blit(name,f,x,y){
 const a=DL12_ART.art[name];
 if(!XART.rdy(a.key))return;
 f=clamp(Math.floor(f),0,a.count-1);
 ctx.drawImage(XART.get(a.key),f%a.cols*a.w,Math.floor(f/a.cols)*a.h,a.w,a.h,
  Math.round(x-a.pivot[0]),Math.round(y-a.pivot[1]),a.w,a.h);
}
function dl12Frame(A){
 if(!A)return 0;
 if(A.type==='choir'&&A.flight)return A.flight;
 if(A.type==='nova')return 11+Math.round((A.plasma?.phase==='cast'?11:12)*A.depth);
 if(A.type==='dash'){
  if(A.depth>0)return 11+Math.round(A.depth*12);
  if(A.t<0||A.t>A.sweep+.2)return 0;
  const wind=Math.min(A.t,A.sweep+.2-A.t);
  return (A.dir>0?24:32)+(wind<.08?0:wind<.16?1:wind<.19?2:3);
 }
 const u=A.t-A.warn;
 if(A.t<0)return 0;
 if(A.type==='cross'){
  if(A.t>=A.blastEnd)return 40+Math.round(8*clamp(1-(A.t-A.blastEnd)/.31,0,1));
  return u>=0&&u<.13?49:40+Math.round(8*clamp(A.t/.4,0,1));
 }
 if(A.t>=A.blastEnd)return A.t-A.blastEnd<.17?(A.twin?10:2):0;
 if(A.twin)return u<-.65?7:u>=0&&u<.2?9:8;
 return 1+Math.floor(5*clamp(A.t/(A.warn*.7),0,1));
}
hb20Pose=function(b){
 if(!rd74Own(b))return DL12.pose.apply(this,arguments);
 const Q=hb20State(b),f=dl12Frame(Q.action),m=Q.rage?2:Q.chrome?1:0;
 return {f,m,a:{...DL12_ART.poses[f],key:DL12_ART.art['body'+m].key}};
};
v19HammerRig=function(b){
 if(!rd74Own(b))return DL12.rig.apply(this,arguments);
 if(b._noHit)return [];
 const core=b20Piece(hb20State(b).parts[0],hb20Pose(b).a,b,0,1,'core');
 core._rd74=true;return [core];
};
target17BossContact=function(b,x,y){
 if(rd74Own(b)&&b._noHit)return false;
 return DL12.contact.apply(this,arguments);
};
v18Clip=function(name,t,d,x,y){
 if(name==='morph_hammer'){dl12Blit('body0',0,x,y);return true;}
 return DL12.clip.apply(this,arguments);
};
function dl12Begin(b,Q){
 const book=['reactor','cross','nova','dash','choir','twin','cross','dash','nova','choir'];
 const type=book[Q.seq++%book.length],nova=type==='nova',dash=type==='dash';
 const dir=b.x>worldWidth()/2?-1:1,mid=(camLeftX()+camRightX())/2;
 const rank=clamp(d20Rank(),0,2),count=Q.rage?5:4;
 const warn=(Q.rage?1.12:1.48)-.08*rank+(type==='choir'?.24:0);
 const beamTime=type==='choir'?2.8:Q.rage?1.55:1.25;
 const target=b20Target(b),margin=84;
 let x=clamp(target.x+(type==='twin'?(Q.seq%4?32:-32):0),camLeftX()+margin,camRightX()-margin);
 if(type==='choir')x=mid;
 if(nova)x=worldWidth()/2;
 const travel=Math.min(144,(camRightX()-camLeftX())/2-margin);
 if(dash)x=mid-dir*(travel+31);
 const sweep=Q.rage?1.25:1.52;
 Q.action={type,twin:type==='twin'||type==='cross',t:nova?0:-.52,serial:++DL12.serial,depth:0,
  ox:b.x,oy:b.y,x,y:viewTopY()+(nova?88:116),warn,beamTime,blastEnd:warn+beamTime,
  dir,travel,sweep,count,seeds:[],beamHits:new Set()};
 if(type==='choir')dl12Shuffle(Q.action);

}
function dl12Stride(A){
 const u=clamp((A.t-.18)/(A.sweep-.18),0,1);
 return A.dir*A.travel*2*u;
}
// Leave a copy at each stop, then cycle all three along opposite arcs.
// Bake the permutation once per attack so drawing never rerolls the reveal.
function dl12Shuffle(A){
 const side=Math.random()<.5?-1:1;
 const place=slot=>({slot,x:A.x+144*slot,y:A.y+22*Math.abs(slot)});
 let time=0,from={x:A.ox,y:A.oy};
 A.path=[side,0,-side].map((slot,i)=>{
  const to=place(slot),start=time;
  time+=[.48,.42,.38][i];
  const leg={...to,from,start,arrive:time,copies:[]};
  from=to;return leg;
 });
 let positions=[from,place(side),place(0)];
 for(let i=0;i<10;i++){
  const step=Math.random()<.5?1:-1,start=time;
  time+=.355-.018*i;
  const moves=positions.map(p=>{
   const to=place((p.slot+1+step+3)%3-1);
   return {...to,from:p};
  });
  A.path.push({...moves[0],copies:moves.slice(1),start,arrive:time});
  positions=moves;
 }
 A.revealTime=.35;
 A.intro=time-A.warn+A.revealTime;A.t=-A.intro;
}
function dl12Shift(move,u){
 const k=v19Ease(u),dx=move.x-move.from.x;
 const arc=Math.abs(dx)>150?47:-28;
 return {x:lerp(move.from.x,move.x,k),y:lerp(move.from.y,move.y,k)+Math.sin(u*Math.PI)*arc,
  frame:u<1?(dx>=0?24:32)+Math.min(7,Math.floor(u*8)):0};
}
function dl12Juke(b,A){
 const now=A.t+A.intro;
 const leg=A.path.findLast(p=>p.start<=now)||A.path[0];
 const u=clamp((now-leg.start)/(leg.arrive-leg.start),0,1);
 if(leg!==A.leg){
  A.leg=leg;Snd.play('shadowRelease',.42);
 }
 const shift=dl12Shift(leg,u);
 b.x=shift.x;b.y=shift.y;A.flight=shift.frame;A.progress=u;
 b._noHit=true;
}
function dl12Reveal(A){
 return v19Ease(clamp(1+(A.t-A.warn)/A.revealTime,0,1));
}
function dl12Echoes(A,b){
 const now=A.t+A.intro,fade=1-dl12Reveal(A);
 if(fade<=0)return [];
 if(A.leg.copies.length)return A.leg.copies.map(move=>({
  ...dl12Shift(move,A.progress),alpha:fade*(.5+.26*Math.sin(now*5.6+move.slot*1.9))
 }));
 return A.path.slice(0,2).filter(p=>now>=p.arrive).map(p=>({
  x:p.x,y:p.y,frame:0,alpha:clamp(Math.abs(p.x-b.x)/65,0,1)*(.5+.26*Math.sin(now*5.6+p.slot*1.9))
 }));
}
// One list drives the committed tells, discharge frames, muzzle lights and damage.
function dl12Energy(b){
 const Q=hb20State(b);
 return Q.chrome&&!Q.rage?2:0;
}
function dl12Lanes(b,A){
 const m=dl12Energy(b),lanes=[];
 function add(x,y,key,t=A.t,twin=A.twin){
  const name=key+m,art=DL12_ART.art[name];
  const clock={t,warn:A.warn,beamTime:A.beamTime,blastEnd:A.warn+A.beamTime};
  const f=twin?ca1215TwinBeamFrame(clock):ca1216ReactorBeamFrame(clock);
  lanes.push({x:Math.round(x),y:Math.round(y),name,m,art,t,twin,f});
 }
 {
  const sockets=DL12_ART.poses[A.type==='choir'?6:dl12Frame(A)].sockets;
  if(A.twin){
   sockets.forEach(([x,y],i)=>add(b.x+x,b.y+y,A.type==='cross'?(i?'crossLeft':'crossRight'):'twin_down_blaster'));
  }else{
   const [x,y]=sockets;
   if(A.type==='choir'&&A.t<A.warn){
    // Only the warnings have decoys. The live beam always uses the real chest socket.
    for(const slot of [-1,0,1]){
     add(A.x+slot*144+x,A.y+22*Math.abs(slot)+y,'reactor_beam');
     if(slot!==A.path.at(-1).slot)lanes.at(-1).ghost=true;
    }
   }else add(b.x+x,b.y+y,'reactor_beam');
  }
 }
 return lanes;
}
function dl12Fire(b,A){
 const u=v19Ease(clamp(1+A.t/.52,0,1));
 if(A.type==='choir')dl12Juke(b,A);
 else{b.x=lerp(A.ox,A.x,u);b.y=lerp(A.oy,A.y,u);}
 if(A.t<0)return;
 if(A.t>=A.blastEnd){
  if(!A.finished){A.finished=true;Snd.play('laserBeamEnd',.62);}
  return A.t>=A.blastEnd+.35;
 }
 if(!A.charging){Snd.play('bossWeaponCharge',.65);A.charging=true;}
 const lanes=dl12Lanes(b,A);
 for(const [i,p] of lanes.entries()){
  if(p.t<A.warn){
   combatWarningTick(b,'dl12-'+A.serial+'-'+i,p.t,A.warn,i!==0);continue;
  }
  if(!A.fired){A.fired=true;Snd.play('fusionBeam',.82);shake=Math.max(shake,4);}

 }

 for(const seat of seatList())withSeat(seat,()=>{
  // Each sustained Choir beam is dangerous again when native protection ends.
  if(player.dead||player.out||player.invuln>0||(A.type!=='choir'&&A.beamHits.has(seat)))return;
  if(lanes.some(({art,f,x,y,twin})=>{
   if(f<1||f>=(twin?26:7))return false;
   const span=art.contact[f][Math.floor((player.y-y+art.pivot[1])/4)],local=player.x-x+art.pivot[0];
   return span?.length&&local>=span[0]&&local<span[1];
  })){
   if(A.type!=='choir')A.beamHits.add(seat);
   playerHit('Demon Chronos laser');
  }
 });
}
// The flash locks each hovering orb in place. The same directional indices
// own the warning, velocity and pre-rendered shard frame.
DL12.projectile=drawCombatFinalProjectile;
drawCombatFinalProjectile=function(q){
 if(q?._dlShard){
  dl12Blit('shard'+q._dlShard.m,q._dlShard.f,q.x,q.y);
  return true;
 }
 return DL12.projectile.apply(this,arguments);
};
function dl12OrbAt(p,t){
 const age=t-p.at,u=clamp(age/.46,0,1),a=age*4+p.i*1.7;
 return {x:lerp(p.x,p.tx,u)+Math.sin(a)*9*u,y:lerp(p.y,p.ty,1-(1-u)**2)+Math.cos(a)*8*u};
}
function dl12Orbs(b,A){
 const t=A.t,exit=A.sweep+.28,signal=exit+1.04,first=signal+1.05;
 const back=first+(A.count-1)*.31+.58;
 const x=A.x+dl12Stride(A),u=v19Ease(clamp(1+t/.52,0,1));
 A.depth=v19Ease(clamp(Math.min((t-exit)/.86,(back+.84-t)/.84),0,1));
 b._noHit=A.depth>0;
 b.x=lerp(lerp(A.ox,x,u),worldWidth()/2,A.depth);
 b.y=lerp(lerp(A.oy,A.y,u),viewTopY()+94,A.depth);
 const n=A.seeds.length;
 if(n<A.count&&t>=.18+(A.sweep-.18)*n/(A.count-1)){
  const [dx,dy]=DL12_ART.poses[dl12Frame(A)].sockets;
  const rays=[8,12,16][clamp(d20Rank(),0,2)];
  A.seeds.push({i:n,at:t,x:b.x+dx,y:b.y+dy,tx:b.x+dx+A.dir*(n%2?14:-14),
   ty:A.y+128+48*(n%2),burst:first+n*.31,
   rays:Array.from({length:rays},(_,i)=>(i*48/rays+n*5)%48)});
  Snd.play('enemyLaser',.6);
 }
 if(t>=exit&&!A.charging){A.charging=true;Snd.play('bossWeaponCharge',.7);}
 if(t>=signal&&!A.flashAt){
  A.flashAt=signal;Snd.play('fusionBeam',.72);shake=Math.max(shake,3);
 }
 for(const p of A.seeds){
  if(t<signal)continue;
  if(!p.lock)p.lock=dl12OrbAt(p,signal);
  if(t<p.burst){
   combatWarningTick(b,'dl12-'+A.serial+'-'+p.i,t-signal,p.burst-signal,p.i!==0);continue;
  }
  if(p.fired)continue;
  p.fired=A.fired=true;Snd.play('expBig',.48);
  shake=Math.max(shake,2);
  for(const f of p.rays){
   const angle=Math.PI/2+f*TAU/48;
   const q=eShootT(p.lock.x,p.lock.y,angle,3.1+.24*d20Rank(),'bolt',
    {noMuzzle:true,silent:true,w:8,h:8,pal:'red'});
   if(q){q._dlShard={f,m:dl12Energy(b)};q._hb20Owner=b;q._weaponProof=true;}
  }
 }
 return t>=back+.84;
}
function dl12DrawOrbs(b,A,m){
 const t=A.t;
 if(A.depth>.65){
  const age=t-(A.sweep+.28+1.04),pulse=clamp(1+age*2,0,1);
  ctx.save();ctx.globalCompositeOperation='lighter';
  ctx.globalAlpha=clamp(1-Math.max(0,age-.18)*1.65,0,1)*pulse;
  dl12Blit('reactor_charge'+m,Math.floor(pulse*6),b.x,b.y-2);
  dl12Blit('twin_growing_orb'+m,Math.floor(pulse*10),b.x,b.y-2);
  if(age>=0&&age<.105)dl12Blit('twin_aerial_burst'+m,age*24,b.x,b.y-2);
  ctx.restore();
 }
 for(const p of A.seeds){
  const {x,y}=p.lock||dl12OrbAt(p,t),age=t-p.at;
  if(p.fired){
   if(t-p.burst<.32)dl12Blit('twin_aerial_burst'+m,(t-p.burst)*18.75,x,y);
   continue;
  }
  if(p.lock){
   const progress=(t-A.flashAt)/(p.burst-A.flashAt);
   for(const f of p.rays){
    const a=Math.PI/2+f*TAU/48;
     // Narrow the native warning field sideways so adjacent spokes stay distinct.
    ctx.save();ctx.translate(x,y);
    ctx.transform(.19*Math.sin(a),-.19*Math.cos(a),Math.cos(a),Math.sin(a),0,0);
    l23FovDraw(b,{family:'rime',angles:[a],len:73,t,alpha:.9},0,{x,y},progress,9);
    ctx.restore();
   }
  }
  if(age<.13)dl12Blit('twin_growing_orb'+m,age*92,x,y);
  else dl12Blit('spin'+m,Math.floor(age*(p.lock?60:29)+p.i*7)%32,x,y);
  if(age>.13){
   const a=(age*5.7+Math.max(0,t-(A.flashAt??t))*5+p.i*1.4)*(p.i%2?-1:1);
   for(const side of [-1,1]){
    dl12Blit('twin_growing_orb'+m,side>0?4:2,x+side*29*Math.cos(a),y+side*29*Math.sin(a));
   }
  }
 }
}
function dl12Nova(b,A,dt){
 const u=A.returnAt==null?A.t/.92:1-(A.t-A.returnAt)/.92;
 A.depth=v19Ease(clamp(u,0,1));b._noHit=true;
 b.x=lerp(A.ox,A.x,A.depth);b.y=lerp(A.oy,A.y,A.depth);
 if(A.returnAt!=null)return u<=0;
 if(u<1)return;
 if(!A.plasma)A.plasma=rd97Begin(b,{x:b.x,y:b.y+53});
 rd78Tick(b,A.plasma,dt);
 if(A.plasma.ended){A.returnAt=A.t;A.plasma=null;}
}
v19NativeTick=function(b,dt){
 if(!rd74Own(b))return DL12.tick.apply(this,arguments);
 const Q=rd74Init(b),N=b._r30.v18;
 dt=clamp(dt,0,.05);Q.age+=dt;Q.rd74Age+=dt;N.donorAge=(N.donorAge||0)+dt;
 b._noHit=false;Q.cool-=dt;
 // The legacy chrome flag releases the 65% damage floor when the shell breaks.
 if(!Q.chrome&&b.hp<=b.maxhp*.65+.001){
  Q.chrome=true;Q.shellBreak=Q.age;
  Snd.play('expBig',.55);
 }
 if(!Q.rage&&b.hp<=b.maxhp*.28+.001){
  Q.rage=true;Q.ragePool=b.hp;b.name='DRACODIA - DEMON RAGE';
 }
 if(!Q.action&&Q.cool<=0)dl12Begin(b,Q);
 const A=Q.action;
 if(A){
  A.t+=dt;
  if(A.type==='nova'?dl12Nova(b,A,dt):A.type==='dash'?dl12Orbs(b,A):dl12Fire(b,A)){
   Q.action=null;b._noHit=false;Q.cool=Q.rage?.21:.42;
  }
 }else b.y+=Math.sin(Q.age*4)*dt*9;
 Q.parts[0].hp=b.hp;b._drawY=b.y;j3Save(b);
 if(N.donorAge>52&&!Q.action&&j3State(b).hp[0]>0)j3Morph(b,'home');
};
v19DonorDraw=function(b){
 if(!rd74Own(b))return DL12.draw.apply(this,arguments);
 const A=hb20State(b).action,q=hb20Pose(b);
 if(A?.type==='choir')for(const echo of dl12Echoes(A,b)){
  if(!echo.alpha)continue;
  ctx.save();ctx.globalCompositeOperation='lighter';ctx.globalAlpha*=echo.alpha;
  dl12Blit('echo',A.flight?echo.frame:q.f,echo.x,echo.y);ctx.restore();
 }
 const Q=hb20State(b),choir=A?.type==='choir';
 const reveal=choir?dl12Reveal(A):1;
 if(reveal<1){
  ctx.save();ctx.globalCompositeOperation='lighter';
  ctx.globalAlpha*=(1-reveal)*(.5+.26*Math.sin((A.t+A.intro)*5.6+A.leg.slot*1.9));
  dl12Blit('echo',q.f,b.x,b.y);ctx.restore();
 }
 if(reveal>0){
  ctx.save();ctx.globalAlpha*=reveal;
  if(q.m===0){
   ctx.save();ctx.globalCompositeOperation='lighter';ctx.globalAlpha*=.74+.24*Math.sin(Q.age*6);
   dl12Blit('corona',q.f,b.x,b.y);ctx.restore();
  }
  dl12Blit('body'+(b.flash>.025?3:q.m),q.f,b.x,b.y);
  if(q.m===1&&Q.shellBreak!=null&&Q.age-Q.shellBreak<.32){
   dl12Blit('twin_aerial_burst2',(Q.age-Q.shellBreak)*18.75,b.x,b.y-4);
  }
  ctx.restore();
 }
 if(A?.type==='dash')return dl12DrawOrbs(b,A,dl12Energy(b));
 if(A?.plasma){rd97Field(A.plasma);rd97Payload(b,A.plasma);}
 if(!A||A.type==='nova'||A.t<0||A.t>=A.blastEnd)return;
 for(const p of dl12Lanes(b,A)){
  const {x,y,f,t,name,m,art,twin}=p;
  if(t<A.warn){
   if(A.type==='cross'&&t<.4)continue;
   const endX=x+(art.slope||0)*(VH-y);
   if(p.ghost&&dl12Reveal(A)>0){
    const opacity=1-dl12Reveal(A);
    ctx.save();ctx.translate(x,y);
    l23FovDraw(b,{family:'rime',angles:[Math.PI/2],t:b.t||stateT||0,alpha:opacity},0,p,t/A.warn,84);
    ctx.restore();
    continue;
   }
   b20Field(b,p,{x:endX,y:VH},twin?40:84,t/A.warn);
   if(A.type==='choir'&&dl12Reveal(A)===0)continue;
   dl12Blit((A.type==='cross'?'twin_growing_orb':twin?'twin_charge_coil':'reactor_charge')+m,11*t/A.warn,x,y);
  }else if(f>=0){
   dl12Blit(name,f,x,y);
   if(A.type==='cross')dl12Blit('twin_growing_orb'+m,9+Math.floor(t*24)%3,x,y);
   if(!twin)dl12Blit('reactor_muzzle'+m,(t-A.warn)*30%8,x,y);
  }
 }
};
v18Clear=function(b){
 if(rd74Own(b)){
  const A=hb20State(b)?.action;
  if(A?.plasma)rd78Stop();
  for(let i=eBullets.length-1;i>=0;i--)if(eBullets[i]._dlShard&&eBullets[i]._hb20Owner===b)eBullets.splice(i,1);
  if(A?.charging){Snd.stopCue('bossWeaponCharge');Snd.stopCue('fusionBeam');}
  b._noHit=false;
 }
 return DL12.clear.apply(this,arguments);
};
