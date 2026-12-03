"use strict";
/* High-altitude airships share the assault clock. Their released warbombs are
   native physical targets at combat depth and own their committed landing sites. */
const WB1203_LIFE=WB1203_ART.times.reduce((a,b)=>a+b,0);
const WB1203_HULL=CA111_ART.models.nuclear;
XART._src[WB1203_ART.key]=WB1203_ART.path;
XART._src[WB1203_ART.shadowKey]=WB1203_ART.shadowPath;

function ca111Overflight(){
 const w=worldWidth(),size=620;
 return {t:0,launchReady:0,ships:[.24,.76].map((lane,i)=>({size,x:w*lane,baseX:w*lane,y:-size*.63,delay:i*2.65,
  side:i?1:-1,drops:0,next:0,ready:false,departed:false})),done:false};
}
function ca111OverflightPoint(s,p){return{x:s.x+(p[0]-256)*s.size/512,y:s.y+(p[1]-256)*s.size/512};}
function ca111WarbombDrop(s,p){
 const rank=v31Rank(),target=targetShip(p.x,p.y),left=camLeftX(),right=camRightX();
 const lead=clamp((target._vx||0)*[6,9,12][rank],-66,66);
 const x=clamp(target.x+lead+s.side*(s.drops%2?70:-48),left+80,right-80);
 const y=clamp(target.y+(s.drops%2?-64:6),viewTopY()+112,VH-64);
 const e=ca111New('warhead','warbomb',p.x,p.y,EHP(19)*2);
 if(!e)return false;
 const q=e._ca111;
 Object.assign(q,{phase:'drop',start:p,impact:{x,y},fuse:[2.08,1.88,1.70][rank],size:62,angle:Math.PI/2});
 Object.assign(e,{w:30,h:46,_shootable:true,_physicalMissile:true});
 combatAudio0927(e,'atomicLaunch',.35);ca111Log(e,'warbomb-release',{x:p.x,y:p.y,targetX:x,targetY:y,seconds:q.fuse});
 return true;
}
function ca111OverflightTick(F,dt){
 F.t+=dt;
 for(const s of F.ships){
  const age=F.t-s.delay;if(age<0||s.departed)continue;
  if(!s.ready){s.ready=true;combatAudio0927(s,'tlvJetEngine',1);ca111Log(null,'airship-overhead',{side:s.side});}
  s.y+=([148,160,175][v31Rank()]+Math.min(age,4)*9)*dt;
  s.x=s.baseX-s.side*Math.sin(Math.min(age/8,1)*Math.PI)*65;
  const bay=ca111OverflightPoint(s,WB1203_HULL.bay);
  if(!sc12Blocked()&&s.drops<2&&F.t>=Math.max(s.next,F.launchReady)&&bay.y>viewTopY()+26&&bay.y<VH*.57&&bay.x>camLeftX()+18&&bay.x<camRightX()-18&&ca111WarbombDrop(s,bay)){
   s.drops++;s.next=F.t+[1.33,1.22,1.09][v31Rank()];F.launchReady=F.t+.68;
  }
  if(s.y-s.size*.58>VH+48)s.departed=true;
 }
 F.done=F.ships.every(s=>s.departed);
}
function ca111DrawOverflight(shadow){
 const F=CA111.active?.flight;if(!F)return;
 const B=CA111_ART.banks.nuclear_hull,D=CA111_ART.banks.nuclear_door;
 for(const s of F.ships){if(!s.ready||s.departed)continue;
  if(shadow){
   if(!XART.rdy(WB1203_ART.shadowKey))continue;
   const w=s.size*.92;ctx.save();ctx.globalAlpha*=.57;ctx.imageSmoothingEnabled=false;
   ctx.drawImage(XART.get(WB1203_ART.shadowKey),s.x-w/2-36,s.y-w/2+100,w,w);ctx.restore();
  }else{
   for(let i=0;i<WB1203_HULL.engines.length;i++)ca111Exhaust(ca111OverflightPoint(s,WB1203_HULL.engines[i]),Math.PI/2,132,i,true);
   sc12Blit(B,0,Math.PI/2,s.x,s.y,s.size,s.size);
   const p=ca111OverflightPoint(s,WB1203_HULL.bay),k=s.size/WB1203_HULL.worldSize;
   const age=F.t-(s.next-[1.33,1.22,1.09][v31Rank()]);
   const frame=s.drops&&age<.72?Math.max(0,7-Math.floor(age*10)):p.y>viewTopY()-24&&s.drops<2?Math.min(6,Math.floor(Math.max(0,p.y-viewTopY()+24)/8)):0;
   sc12Blit(D,frame,Math.PI/2,p.x,p.y,WB1203_HULL.doorWorld[0]*k,WB1203_HULL.doorWorld[1]*k);
  }
 }
}
function ca111WarbombTick(e,dt){
 const q=e._ca111;q.age+=dt;
 const u=clamp(q.age/q.fuse,0,1);
 const curve=u*(.65+.35*u),lift=Math.sin(u*Math.PI)*46;
 const x=lerp(q.start.x,q.impact.x,curve),y=lerp(q.start.y,q.impact.y,curve)-lift;
 if(Math.hypot(x-e.x,y-e.y)>.01)q.angle=sc12Quant(Math.atan2(y-e.y,x-e.x));
 Object.assign(e,{x,y});q.size=lerp(62,103,u);q.frame=Math.floor(q.age*19)%8;
 combatWarningTick(e,'warbomb-drop',q.age,q.fuse);
 if(u===1){e.dead=true;e.hp=0;ca111FX('warbomb_blast',q.impact.x,q.impact.y,278,true);
  combatAudio0927(e,'atomicDetonate',.45);shake=Math.max(shake,7);
  ca111Log(e,'warbomb-impact',{...q.impact});}
}
function ca111WarbombDraw(e){
 const q=e._ca111;
 const u=clamp(q.age/q.fuse,0,1);
 groundTargetReticleDraw(q.impact.x,q.impact.y,166,u,.87);
 r46Blit(CA111_ART.banks.nuclear_head,q.frame,q.angle,e.x,e.y,q.size,e.flash>0?hitFlashColor(e):null);
 if(u>.18)bossShootGraphic(e.x,e.y-q.size*.32);
}
function ca111WarbombFrame(t){let i=0;for(;i<WB1203_ART.times.length-1&&t>=WB1203_ART.times[i];i++)t-=WB1203_ART.times[i];return i;}
function ca111WarbombBlast(f){
 if(!XART.rdy(WB1203_ART.key))return;
 const i=ca111WarbombFrame(f.t),s=f.size;ctx.save();ctx.imageSmoothingEnabled=false;
 ctx.drawImage(XART.get(WB1203_ART.key),...WB1203_ART.poses[i],f.x-s/2,f.y-s/2,s,s);ctx.restore();
}
function ca111WarbombTouches(f,p){
 const i=ca111WarbombFrame(f.t);if(i<1||i>4)return false;
 const hot=WB1203_ART.hot[i],scale=32/f.size;
 for(const dx of [-5,0,5])for(const dy of [-5,0,5]){
  const x=Math.floor(16+(p.x+dx-f.x)*scale),y=Math.floor(16+(p.y+dy-f.y)*scale);
  if(x>=0&&x<32&&y>=0&&y<32&&(hot[y]>>>x&1))return true;
 }
 return false;
}
