"use strict";
// Air support passes use the assault clock. Released drops are normal physical
// CA111 targets, with a fixed warning and one damage window per player.
const WB1203_LIFE=.82;
const stormDrops={
 bomb:{size:52,blast:144,life:.82,key:'detonation',sound:'expBig',fuse:1.52},
 nuclear:{size:68,blast:262,life:1.34,key:'nuclear',sound:'nuclearDetonate',fuse:2.04},
 atomic:{size:64,blast:238,life:1.12,key:'atomic',sound:'atomicDetonate',fuse:1.9}
};
const stormRuns={
 overflight:[['swing-elite',.2,0,150],['supersonic-regular',.55,.53,232],['compact-elite',.8,1.12,148]],
 'nuclear-run':[['kite-elite',.8,0,160],['strategic-elite',.38,.86,278,'nuclear']],
 'atomic-run':[['blade-elite',.26,0,154],['diamond-elite',.72,.6,158],['supersonic-regular',.49,1.36,228,'atomic']]
};
function ca111Overflight(kind='overflight'){
 const left=camLeftX(),width=camRightX()-left;
 return {t:0,launchReady:0,done:false,ships:stormRuns[kind].map(([id,lane,delay,size,variant='bomb'])=>{
  const x=left+lane*width;
  return {id,variant,size,x,y:viewTopY()-size*.55,delay,side:lane<.5?-1:1,drops:0,dir:0,ready:false,departed:false};
 })};
}
// Lock an approach once, then follow its tangent through a constant-radius
// break and accelerate out through the top. Every position uses travel distance.
function stormRunPath(s){
 const top=viewTopY(),h=VH-top,w=camRightX()-camLeftX(),heavy=s.size>=200;
 const dy=top+h*(heavy?.46:.36)-s.y;
 const dx=clamp((targetShip(s.x,s.y).x-s.x)*.56,-.19*w,.19*w);
 const a=Math.atan2(dy,dx),turn=s.side,r=Math.min(h*.17,w*(heavy?.153:.114));
 const end=Math.PI/2+turn*Math.PI;
 return {x:s.x,y:s.y,a,turn,r,end,leg:Math.hypot(dx,dy),arc:r*Math.abs(end-a),
  speed:[360,406,458][v31Rank()]+(heavy?0:68),distance:0};
}
function stormRunMove(s,dt){
 const P=s.path;
 P.distance+=dt*P.speed*(P.distance>P.leg+P.arc?1.36:1);
 const d=Math.min(P.leg,P.distance),curve=clamp(P.distance-P.leg,0,P.arc);
 const a=P.a+P.turn*curve/P.r,out=Math.max(0,P.distance-P.leg-P.arc);
 s.x=P.x+d*Math.cos(P.a)+P.turn*P.r*(Math.sin(a)-Math.sin(P.a));
 s.y=P.y+d*Math.sin(P.a)+P.turn*P.r*(Math.cos(P.a)-Math.cos(a))-out;
 s.dir=v31Dir(a,stormArt[s.id].dirs);
 if(out>0&&s.y+s.size*.62<viewTopY())s.departed=true;
}
function ca111OverflightPoint(s,p){
 const a=TAU*s.dir/stormArt[s.id].dirs,c=Math.cos(a),d=Math.sin(a);
 const x=(p[0]-128)*s.size/256,y=(p[1]-128)*s.size/256;
 return {x:s.x+c*x-d*y,y:s.y+d*x+c*y};
}
function ca111WarbombDrop(s,p,mark,variant=s.variant||'bomb'){
 if(sc12Blocked()||CA111.actors.filter(e=>!e.dead&&e._ca111.kind==='warbomb').length>=4)return false;
 const spec=stormDrops[variant],rank=v31Rank(),target=mark||targetShip(p.x,p.y);
 const left=camLeftX(),right=camRightX(),inset=spec.blast*.42;
 const x=clamp(target.x+(mark?0:s.side*(s.drops%2?72:-46)),left+inset,right-inset);
 const y=clamp(target.y+(s.drops%2?-64:6),viewTopY()+(variant==='nuclear'?194:110),VH-60);
 const e=ca111New('warhead','warbomb',p.x,p.y,EHP(variant==='bomb'?14:19)*2);
 if(!e)return false;
 const q=e._ca111;
 Object.assign(q,{phase:'drop',variant,start:p,impact:{x,y},fuse:spec.fuse+[.2,.1,0][rank],size:spec.size*.75,angle:Math.PI/2});
 Object.assign(e,{w:variant==='atomic'?42:24,h:40,_shootable:true,_physicalMissile:true,art:stormArt[variant].key});
 combatAudio0927(e,'atomicLaunch',.35);
 ca111Log(e,'warbomb-release',{variant,x:p.x,y:p.y,targetX:x,targetY:y,seconds:q.fuse});
 return true;
}
function ca111OverflightTick(F,dt){
 F.t+=dt;
 for(const s of F.ships){
  const age=F.t-s.delay;if(age<0||s.departed)continue;
  if(!s.ready){s.ready=true;combatAudio0927(s,'tlvJetEngine',.55);ca111Log(null,'airship-overhead',{model:s.id,side:s.side});}
  if(!s.path)s.path=stormRunPath(s);
  stormRunMove(s,dt);
  const P=s.path,ports=stormArt[s.id].ports,port=ports[s.drops%ports.length],bay=ca111OverflightPoint(s,port);
  // The second rack drops a smaller bomb off the opposite wing on the way out.
  const returning=P.distance>P.leg+.62*P.arc;
  const release=s.drops===0?!returning:s.drops===1&&s.size>=200&&returning;
  if(release&&F.t>=F.launchReady&&bay.y>viewTopY()+68&&bay.y<VH-64&&
     bay.x>camLeftX()+12&&bay.x<camRightX()-12&&ca111WarbombDrop(s,bay,null,s.drops?'bomb':s.variant)){
   s.drops++;s.release=F.t;s.port=port;F.launchReady=F.t+.32;
  }
 }
 F.done=F.ships.every(s=>s.departed);
}
function ca111DrawOverflight(shadow){
 const F=CA111.active?.flight;if(!F)return;
 for(const s of F.ships){
  if(!s.ready||s.departed)continue;
  const B=stormArt[s.id],frame=(Math.floor((F.t-s.delay)*14)%B.phases)*B.dirs+s.dir;
  if(shadow)stormBlit(s.id,frame,s.x-26,s.y+67,s.size/B.span,'#000000',.34);
  else{
   stormBlit(s.id,frame,s.x,s.y,s.size/B.span);
   if(s.port)stormFlash(ca111OverflightPoint(s,s.port),(F.t-s.release)/.16,44);
  }
 }
}
function ca111WarbombTick(e,dt){
 const q=e._ca111,spec=stormDrops[q.variant];q.age+=dt;
 const u=clamp(q.age/q.fuse,0,1),curve=u*(.65+.35*u);
 e.x=lerp(q.start.x,q.impact.x,curve);e.y=lerp(q.start.y,q.impact.y,curve)-Math.sin(u*Math.PI)*36;
 q.size=spec.size*(.75+u*.45);q.frame=Math.floor(q.age*15)%4;
 // Keep the physical interception box on the visible body throughout the descent.
 e.w=q.size*(q.variant==='atomic'?.68:.36);e.h=q.size*(q.variant==='bomb'?.72:.64);
 combatWarningTick(e,'warbomb-drop',q.age,q.fuse);
 if(u===1){
  e.dead=true;e.hp=0;
  const f=ca111FX('warbomb_blast',q.impact.x,q.impact.y,spec.blast,true);
  f.variant=q.variant;f.life=spec.life;
  combatAudio0927(e,spec.sound,.45);shake=Math.max(shake,q.variant==='bomb'?4:8);
  ca111Log(e,'warbomb-impact',{variant:q.variant,...q.impact});
 }
}
function ca111WarbombDraw(e){
 const q=e._ca111,u=clamp(q.age/q.fuse,0,1),spec=stormDrops[q.variant];
 groundTargetReticleDraw(q.impact.x,q.impact.y,spec.blast,u,.9);
 stormBlit(q.variant,q.frame,e.x,e.y,q.size/stormArt[q.variant].cw,e.flash>0?hitFlashColor(e):null);
 if(u>.14)bossShootGraphic(e.x,Math.max(viewTopY()+34,e.y-q.size*.65));
 if(q.variant!=='bomb')campText((Math.ceil(10*(q.fuse-q.age))/10).toFixed(1),q.impact.x,q.impact.y+32,14,'#ffffff',1);
}
function ca111WarbombFrame(f){return Math.min(16,Math.floor(f.t*17/f.life));}
// The nuclear impact is at the foot of the cloud, 82% down the source cell.
function stormBlastY(f){return f.y-(f.variant==='nuclear'?.32*f.size:0);}
function ca111WarbombBlast(f){
 const name='blast_'+stormDrops[f.variant||'bomb'].key;
 stormBlit(name,ca111WarbombFrame(f),f.x,stormBlastY(f),f.size/stormArt[name].cw);
}
function ca111WarbombTouches(f,p){
 const i=ca111WarbombFrame(f);
 if(i<2||i>8||Math.hypot(p.x-f.x,p.y-f.y)>f.size*.48)return false;
 const hot=STORM12.masks[stormDrops[f.variant||'bomb'].key][i],scale=32/f.size;
 for(const dx of [-5,0,5])for(const dy of [-5,0,5]){
  const x=Math.floor(16+(p.x+dx-f.x)*scale),y=Math.floor(16+(p.y+dy-stormBlastY(f))*scale);
  if(x>=0&&x<32&&y>=0&&y<32&&(hot[y]>>>x&1))return true;
 }
 return false;
}
