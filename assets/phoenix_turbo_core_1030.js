'use strict';
/* Phoenix cannon station. Fireballs commit their direction at the barrel.
   The laser field belongs to the chest core. */
const PH82={base:{tick:v19NativeTick,draw:r30DrawBoss,body:v19Body,rig:v19VolcanoRig,at:r30At,muzzle:ph21Muzzle,pose:bi24AttackPose,hit:modularHit,clear:v18Clear,mode:v18SetMode,scene:ad20Scene,projectile:drawCombatFinalProjectile,intercept:enemyOrdnanceCanIntercept,targetTick:target17Tick,targetDraw:target17Draw,keys:v18Keys,warm:v18Warm,load:stageLoadBegin},events:[],draws:{},serial:0};
for(const [key,a]of Object.entries(PH82_ART.pages)){XART._src[key]=a.path;if(a.hitKey)XART._src[a.hitKey]=a.hitPath;}
const PH82_FLOORS=[PH82_ART.arena.lava,PH82_ART.arena.wire];
for(const rows of PH82_FLOORS)for(const a of rows)XART._src[a.key]=a.path;
function ph82Keys(){return['fzt_fireball_0','fzt_fireball_1',...Object.entries(PH82_ART.pages).flatMap(([key,a])=>a.hitKey?[key,a.hitKey]:[key]),...PH82_FLOORS.flatMap(rows=>rows.map(a=>a.key))];}
v18Keys=function(){return[...PH82.base.keys(),...ph82Keys()];};
v18Warm=function(){const prior=PH82.base.warm();return ph82Keys().map(k=>XART.rdy(k)).every(Boolean)&&prior;};
stageLoadBegin=function(n,keys){if(n===8)Snd.prepare(['bossWeaponCharge','furnaceLaserCharge','furnaceLaserBurst','enemyBossCannon']);return PH82.base.load.call(this,n,n===8?[...(keys||[]),...ph82Keys()]:keys);};
function ph82Full(b){return !!b&&!b.dead&&ph21Own(b)&&b._r30.mode==='fight'&&ph21State(b)?.stage==='cannons';}
// The final covered handoff changes form before rebuilding parts. Retire the
// Phoenix-only wing/claw IDs using the native zero-HP anatomy, never a healed life.
v18SetMode=function(b,mode){const N=b?._r30?.v18,Q=b?._r30&&j3State(b).ph21;if(mode==='v19FinalReform'&&N?.deathForm===2&&Q&&b.parts===Q.parts){v18PartsBuild(b,0);ph82Log(b,'final-anatomy',{hp:b.hp,parts:b.parts.map(p=>p.id)});}return PH82.base.mode.apply(this,arguments);};
function ph82State(b){return ph21State(b).ph82??={seed:0x8240351,decisions:0,guns:0,goal:null,side:1,flash:{cannonL:-99,cannonR:-99},barrel:{cannonL:0,cannonR:0}};}
function ph82Log(b,event,data={}){PH82.events.push({event,clock:b._r30.clock,...data});if(PH82.events.length>500)PH82.events.shift();}
function ph82Rand(Q){let s=Q.seed;s^=s<<13;s^=s>>>17;s^=s<<5;Q.seed=s>>>0;return Q.seed/4294967296;}
function ph82Pose(b){const Q=ph21State(b),P=Q.action;let phase='recover',f;
 if(P?._ph82){if(P.kind==='ring'){phase='wind';f=ph82Wing(P);}else if(P.t<P.tell){phase='wind';f=Math.min(8,Math.floor(P.t/P.tell*9));}else if(P.kind==='core'){phase='wind';f=8;}else if(P.t<P.tell+P.active){phase='strike';f=Math.floor((P.t-P.tell)*20)%9;}else{phase='recover';f=Math.min(4,Math.floor((P.t-P.tell-P.active)/P.recover*5));}}
 else{const n=Math.floor(Q.age*8)%8;f=n<=4?n:8-n;}
 return{phase,f,pose:PH82_ART.poses[phase+'_'+f]};
}
function ph82Dead(b){return(ph21Alive(b,'cannonL')?0:1)|(ph21Alive(b,'cannonR')?0:2);}
function ph82Frame(b){const q=ph82Pose(b);return PH82_ART.banks['body_'+q.phase+'_'+ph82Dead(b)][q.f];}
function ph82Blit(name,f,x,y,hit=false){const rows=PH82_ART.banks[name];if(!rows)return false;const a=rows[clamp(f|0,0,rows.length-1)],page=PH82_ART.pages[a.key],key=hit&&page.hitKey?page.hitKey:a.key;if(!XART.rdy(key))return false;ctx.drawImage(XART.get(key),...a.rect,Math.round(x+a.offset[0]),Math.round(y+a.offset[1]),a.w,a.h);PH82.draws[name]=(PH82.draws[name]||0)+1;return true;}
// 32x100 cells, pivot (16,-52) relative to the body. Animate only the two
// authored exhaust plumes, with the same alpha footprint in every palette pose.
const PH82_JETS=new Map();
const PH82_FIRE=['540820','98091b','d91909','ff3807','ff7008','ffad13','ffe342','fff797','fffde6']
 .map(hex=>[0,2,4].map(i=>parseInt(hex.slice(i,i+2),16)));
const PH82_PULSE=[0,1,3,3,2,1,0,-1,-2,-1,0,0];
function ph82JetBank(q){
 const a=PH82_ART.banks['body_'+q.phase+'_0'][q.f];
 if(PH82_JETS.has(a.pose))return PH82_JETS.get(a.pose);
 if(!XART.rdy(a.key))return null;
 const canvas=document.createElement('canvas');canvas.width=32*12;canvas.height=100;
 const g=canvas.getContext('2d'),[sx,sy]=a.rect,[dx,dy]=a.offset;
 g.drawImage(XART.get(a.key),sx-dx-16,sy-dy+52,32,Math.min(100,a.h+dy-52),0,0,32,Math.min(100,a.h+dy-52));
 const src=g.getImageData(0,0,32,100).data,strip=g.createImageData(384,100);
 for(let y=0;y<100;y++)for(let x=0;x<32;x++){
  const i=4*(32*y+x),r=src[i],green=src[i+1],blue=src[i+2];
  if(src[i+3]<128||r<78||r<blue*2||r<green||Math.abs(x-16)>(y<20?7:y<32?10:16))continue;
  // Heat runs from nozzle to tip in pixel clusters. Offset the second jet
  // and stagger the edges so a wave opens at its bright center first.
  const base=Math.round((r+green*1.6)/100),right=x>=16;
  const delay=Math.floor((y+(right?8:0))/4)+Math.max(0,4-base);
  for(let f=0;f<12;f++){
   const pulse=PH82_PULSE[(f+48-delay)%12],t=4*(y*384+32*f+x);
   const rgb=PH82_FIRE[clamp(base+pulse+(y>65&&pulse>1?1:0),0,8)];
   strip.data[t]=rgb[0];strip.data[t+1]=rgb[1];strip.data[t+2]=rgb[2];strip.data[t+3]=src[i+3];
  }
 }
 g.putImageData(strip,0,0);PH82_JETS.set(a.pose,canvas);return canvas;
}
function ph82Thruster(b){
 if(b.flash>0||b.parts.some(p=>p.flash>0))return;
 const bank=ph82JetBank(ph82Pose(b));if(!bank)return;
 const f=Math.floor(b._r30.clock*24)%12;
 ctx.save();ctx.imageSmoothingEnabled=false;
 ctx.drawImage(bank,f*32,0,32,100,Math.round(b.x)-16,Math.round(b.y)+52,32,100);
 ctx.restore();
}
function ph82Socket(b,id,barrel=0){const q=ph82Pose(b).pose,p=id==='core'?q.core:q.sockets[id]?.[(barrel|0)%2];return p?{x:Math.round(b.x)+p[0],y:Math.round(b.y)+p[1]}:null;}
ph21Muzzle=function(b,id,barrel=0){return ph82Full(b)?ph82Socket(b,id,barrel):PH82.base.muzzle.apply(this,arguments);};
bi24AttackPose=function(b,actor){if(actor!=='phoenix'||!ph82Full(b))return PH82.base.pose.apply(this,arguments);const q=ph82Pose(b);return{a:BI24_ART.banks['phoenix_'+q.phase],f:q.f};};
// 1211: the evade no longer reads the player's bullets (it punished aiming); it repositions around the pilot only.
function ph82Dodge(b){const Q=ph82State(b),danger=null;let side=player.x<b.x?1:player.x>b.x?-1:-Q.side;let x=clamp(b.x+side*(90+ph82Rand(Q)*30),camLeftX()+154,camRightX()-154);if(Math.abs(x-b.x)<25){side=-side;x=clamp(b.x+side*110,camLeftX()+154,camRightX()-154);}Q.side=side;Q.goal={x,y:viewTopY()+160+ph82Rand(Q)*48};ph82Log(b,'evade',{from:{x:b.x,y:b.y},to:{...Q.goal},visibleThreat:!!danger});}
function ph82Move(b,dt){const Q=ph82State(b);if(!Q.goal)ph82Dodge(b);const speed=85+b20Rank()*12;b.x+=clamp(Q.goal.x-b.x,-speed*dt,speed*dt);const y=Q.goal.y+Math.sin(ph21State(b).age*1.8)*7;b.y+=clamp(y-b.y,-48*dt,48*dt);}
function ph82Dir(angle){return clamp(Math.round((angle*180/Math.PI-45)/7.5),0,12);}
/* Salvo crosses the arena. Guns retraces that same route after a second tell. */
const PH82_TELL={core:[2,1.8,1.6,1.45],guns:[1.15,1,.9,.8],salvo:[1.6,1.45,1.3,1.2],ring:[2.4,2.3,2.2,2.1]};
const PH82_ACTIVE={core:.85,guns:2.15,salvo:2.15,ring:.75},PH82_RECOVER={core:.65,guns:.45,salvo:0,ring:.55};
function ph82Pick(b,S){const lost=ph82Dead(b)!==0,r=ph82Rand(S);if(!S.decisions)return 'salvo';if(S.guns)return r<.55?'core':'ring';
 return r<(lost?.45:.60)?'salvo':r<(lost?.70:.85)?'core':'ring';}
function ph82Start(b,kind,outbound=null){if(!ph82Full(b))return null;const Q=ph21State(b),S=ph82State(b),rank=b20Rank();if(!kind)kind=ph82Pick(b,S);if(kind==='guns'||kind==='salvo')S.guns++;else S.guns=0;S.decisions++;
 const P=Q.action={_ph82:true,mode:'ph82-'+kind,kind,t:0,serial:++PH82.serial,tell:PH82_TELL[kind][rank],active:PH82_ACTIVE[kind],recover:PH82_RECOVER[kind],next:0,round:0,locked:false,dir:6,origin:{x:b.x,y:b.y},double:kind==='core'&&rank>=1,lost:ph82Dead(b)!==0};
 if(kind==='salvo'||kind==='guns'){
  // Use viewport coordinates so camera tracking cannot hide a firing pod.
  const left=112,right=camRightX()-camLeftX()-left,fromLeft=b.x-camLeftX()<=(left+right)/2;
  P.entryX=b.x-camLeftX();
  P.fromX=outbound?outbound.toX:(fromLeft?left:right);
  P.toX=outbound?outbound.fromX:(fromLeft?right:left);
  P.flightY=viewTopY()+(outbound?196:166);
 }
 if(kind==='ring'){P.entryX=b.x-camLeftX();P.spokes=P.lost?24:18;P.rings=5+rank;P.fired=0;P.spin=ph82Rand(S)*Math.PI*2/P.spokes;}
 b._r30.v18.attack=b._r30.attack=P;combatWarningTick(b,'ph82-'+P.serial,0,P.tell,true);Snd.play(kind==='core'?'furnaceLaserCharge':'bossWeaponCharge',.65);ph82Log(b,'tell',{kind,tell:P.tell,hp:b.hp});return P;
}
function ph82Lock(b,P){P.locked=true;P.anchor={x:b.x,y:b.y};const core=ph82Socket(b,'core'),S=ph82State(b);P.target={x:player.x+(P.kind==='core'?(ph82Rand(S)-.5)*30:0),y:player.y};P.dir=ph82Dir(Math.atan2(P.target.y-core.y,P.target.x-core.x));ph82Log(b,'aim-commit',{kind:P.kind,dir:P.dir,core,target:P.target});}
function ph82Flight(b,P){
 // Reach the edge before the red warning, then fly at constant lateral speed.
 const t=clamp(P.t/(P.tell*.6),0,1),ease=t*t*(3-2*t);
 const u=clamp((P.t-P.tell)/P.active,0,1);
 b.x=camLeftX()+lerp(P.entryX,P.fromX,ease)+(P.toX-P.fromX)*u;
 b.y=lerp(P.origin.y,P.flightY,ease)+18*Math.sin(Math.PI*u);
}
function ph82FireTick(b,P,u){
 if(u<P.next)return;
 P.next+=1/[10,12,15,20][b20Rank()];
 ph82Shoot(b,P);
}
function ph82Shoot(b,P){
 const S=ph82State(b),barrel=P.round%2,v=[6.5,7,7.6,8.2][b20Rank()];
 let count=0;
 for(const id of ['cannonL','cannonR']){
  if(!ph21Alive(b,id))continue;
  const at=ph82Socket(b,id,barrel),vx=0,vy=v;
  eBullets.push({kind:'mg',x:at.x,y:at.y,vx,vy,w:10,h:10,t:0,_ph:0,_ph82Owner:b,_ph82Type:'gun',_ph21Owner:b,_v18Owner:b,_weaponProof:true,_shootable:false});
  S.flash[id]=b._r30.clock;S.barrel[id]=barrel;
  ph82Log(b,'turbo-round',{id,barrel,x:at.x,y:at.y,vx,vy});count++;
 }
 if(count)Snd.play('enemyBossCannon',.29);
 P.round++;
}
function ph82Beam(P){const u=P.t-P.tell;if(u<.16)return{name:'launch_'+P.dir,f:Math.min(4,Math.floor(u/.032))};return{name:'beam_'+P.dir,f:Math.floor(u*24)%8};}
function ph82Inside(a,at,x,y){const row=a.spans[Math.floor(y-at.y-a.offset[1])],xx=Math.floor(x-at.x-a.offset[0]);if(!row)return false;for(let i=0;i<row.length;i+=2)if(xx>=row[i]&&xx<row[i+1])return true;return false;}
function ph82Finish(b,P){
 if(P.kind==='salvo'){ph82Start(b,'guns',P);return;}
 const Q=ph21State(b);Q.action=null;b._r30.v18.attack=b._r30.attack=null;Q.cool=[1.1,1,.9,.8][b20Rank()]*(ph82Dead(b)?.7:1);ph82Dodge(b);j3Save(b);ph82Log(b,'recovery',{kind:P.kind,rounds:P.round});
 if(P.kind==='core'&&P.double&&!P.isSecond){const N=ph82Start(b,'core');if(N){N.tell=[.8,.75,.7,.65][b20Rank()];N.isSecond=true;N.double=false;N.recover=.65;ph82Log(b,'core-relock',{tell:N.tell});}}}
// The wind bank runs from open to folded. Accelerate through four full beats.
function ph82Wing(P){
 const k=clamp(P.t/P.tell,0,1),u=P.t-P.tell;
 // Carry the final charge speed through the barrage, then coast to open wings.
 const speed=10/P.tell,stop=4+speed*P.active;
 let beats=k+3*k*k*k+speed*clamp(u,0,P.active);
 if(u>P.active){
  const r=clamp((u-P.active)/P.recover,0,1);
  const extra=Math.round(stop+speed*P.recover/2)-stop;
  beats=stop+speed*P.recover*r*(1-r)*(1-r)+extra*r*r*(3-2*r);
 }
 return 8-Math.abs(8-(Math.floor(16*beats)%16));
}
function ph82Fade(P){
 const t=clamp((P.tell+P.active+P.recover-P.t)/P.recover,0,1);
 return t*t*(3-2*t);
}
function ph82Charge(b,P){
 const k=clamp(P.t/P.tell,0,1),t=Math.min(1,k*2),ease=t*t*(3-2*t);
 const shake=7*k*k*Math.min(1,(1-k)*24),phase=P.t*(55+36*k);
 b.x=camLeftX()+lerp(P.entryX,(camRightX()-camLeftX())/2,ease)+shake*Math.sin(phase);
 b.y=lerp(P.origin.y,viewTopY()+176,ease)+shake*.72*Math.sin(phase*1.37);
}
// Recolor only the authored frame's alpha. Reuse one surface for body and core.
function ph82Heat(name,f,b,color,alpha,glow){
 const a=PH82_ART.banks[name][f];
 if(!XART.rdy(a.key))return;
 if(!PH82.heat){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=512;
  PH82.heat=canvas.getContext('2d');
 }
 const g=PH82.heat;
 g.clearRect(0,0,a.w,a.h);g.drawImage(XART.get(a.key),...a.rect,0,0,a.w,a.h);
 g.globalCompositeOperation='source-in';g.fillStyle=color;g.fillRect(0,0,a.w,a.h);
 g.globalCompositeOperation='source-over';
 ctx.save();ctx.globalAlpha*=alpha;
 if(glow){ctx.shadowColor=color;ctx.shadowBlur=glow;}
 ctx.drawImage(g.canvas,0,0,a.w,a.h,Math.round(b.x+a.offset[0]),Math.round(b.y+a.offset[1]),a.w,a.h);
 ctx.restore();
}
// Fire from the green cue through the final wing beat, including the red fade.
function ph82RingTick(b,P,u){
 const duration=P.active+P.recover;
 const interval=(duration-1/30)/(P.rings-1);
 if(u>=0&&u<duration&&P.fired<P.rings&&u>=P.fired*interval)ph82Ring(b,P);
}
function ph82Ring(b,P){const at=ph82Socket(b,'core'),rank=b20Rank(),off=P.spin+(P.fired%2)*Math.PI/P.spokes;for(let i=0;i<P.spokes;i++){const q=eShootT(at.x,at.y,off+i*Math.PI*2/P.spokes,2.4+rank*.25,'mg',{w:10,h:10});if(q){q._ph82Type='fireball';q._weaponProof=true;q._ph21Owner=b;q._ph82Owner=b;q._v18Owner=b;}}P.fired++;Snd.play('furnaceLaserBurst',.5);ph82Log(b,'heat-ring',{ring:P.fired,spokes:P.spokes});}
function ph82ExtraWarnings(b,P){if(!P?._ph82||P.t>=P.tell)return;const progress=P.t/P.tell;
 if(P.fromX!=null){
  // One full cone per live pod, centered between its alternating muzzles.
  for(const id of ['cannonL','cannonR'])if(ph21Alive(b,id)){
   const a=ph82Socket(b,id,0),c=ph82Socket(b,id,1),x=(a.x+c.x)/2,y=(a.y+c.y)/2;
   combatWarningDraw(b,{x,y,ex:x,ey:VH,width:48,progress,fieldOnly:true});
  }
 }
 if(P.kind==='ring'){const at=ph82Socket(b,'core');if(at)for(let i=0;i<P.spokes;i++){const a=P.spin+i*Math.PI*2/P.spokes;combatWarningDraw(b,{x:at.x,y:at.y,ex:at.x+Math.cos(a)*260,ey:at.y+Math.sin(a)*260,width:6,len:170,progress,fieldOnly:true});}}}
function ph82Cancel(b){const Q=ph21State(b);if(Q?.action?._ph82)Q.action=null;if(b?._r30?.v18?.attack?._ph82)b._r30.v18.attack=b._r30.attack=null;for(const q of eBullets)if(q._ph82Owner===b)q.dead=true;}
v19NativeTick=function(b,dt){if(!ph82Full(b)){if(ph21Own(b)&&b._r30.v18.attack?._ph82)ph82Cancel(b);return PH82.base.tick.apply(this,arguments);}const Q=ph21State(b),N=b._r30.v18,S=ph82State(b);Q.age+=dt;N.donorAge=(N.donorAge||0)+dt;Q.cool=Math.max(0,Q.cool-dt);Q.scale=1;Q.angle=Q.wing=Q.claws=0;b._noHit=false;
 if(!Q.action){if(Q.cool<=0)ph82Start(b);else ph82Move(b,dt);}const P=Q.action;
 if(P?._ph82){P.t+=dt;if(P.fromX!=null)ph82Flight(b,P);else if(P.kind==='ring')ph82Charge(b,P);else if(P.t<P.tell*.5){ph82Move(b,dt);const core=ph82Socket(b,'core');P.dir=ph82Dir(Math.atan2(player.y-core.y,player.x-core.x));}else{if(!P.locked)ph82Lock(b,P);b.x=P.anchor.x;b.y=P.anchor.y;}combatWarningTick(b,'ph82-'+P.serial,Math.min(P.t,P.tell),P.tell);const u=P.t-P.tell;
  if(P.kind==='ring')ph82RingTick(b,P,u);
  else if(u>=0&&u<P.active){if(P.fromX!=null)ph82FireTick(b,P,u);else{if(!P.released){P.released=true;Snd.play('furnaceLaserBurst',.75);ph82Log(b,'core-beam',{origin:ph82Socket(b,'core'),dir:P.dir});}const q=ph82Beam(P),a=PH82_ART.banks[q.name][q.f],at=ph82Socket(b,'core');for(const seat of seatList())withSeat(seat,()=>{if(!player.dead&&!player.out&&[[0,0],[-4,0],[4,0],[0,-4],[0,4]].some(([x,y])=>ph82Inside(a,at,player.x+x,player.y+y)))playerHit('Phoenix core laser');});}}
  if(P.t>=P.tell+P.active+P.recover)ph82Finish(b,P);
 }
 b._drawY=b.y;ph21Part(b,'core').hp=b.hp;j3Save(b);if(N.donorAge>46&&!Q.action&&j3State(b).hp[0]>0)j3Morph(b,'home');
};
function ph82Body(b){
 const q=ph82Pose(b),P=ph21State(b).action,body='body_'+q.phase+'_'+ph82Dead(b);
 const hit=Math.max(b.flash||0,...b.parts.map(p=>p.flash||0))>0;
 ph82Blit(body,q.f,b.x,b.y,hit);
 if(!P?._ph82||(P.kind!=='core'&&P.kind!=='ring'))return;
 const u=P.t-P.tell,k=clamp(P.t/P.tell,0,1),heat=P.kind==='ring'?ph82Fade(P):0;
 const pulse=.5+.5*Math.sin(P.t*(13+9*k));
 if(heat&&!hit&&k>.5)ph82Heat(body,q.f,b,u<0?'#ff8787':'#ff5252',heat*Math.min(1,(k-.5)*4)*(.22+.35*pulse),10*heat);
 const level=u<0?clamp(Math.round(1+k*4+Math.sin(P.t*22)*.6),1,5):u<P.active?5:clamp(Math.ceil(5*(1-(u-P.active)/P.recover)),1,5);
 const core='core_'+q.phase+'_'+level;
 ph82Blit(core,q.f,b.x,b.y);
 if(heat){
  if(u>=-.18&&u<0)ph82Heat(core,q.f,b,'#40ff88',1,19);
  else ph82Heat(core,q.f,b,'#ff1808',heat*k*(.55+.42*pulse),heat*(6+16*k));
 }
}
v19Body=function(b){return ph82Full(b)?ph82Body(b):PH82.base.body.apply(this,arguments);};
v19VolcanoRig=function(b){if(!ph82Full(b))return PH82.base.rig.apply(this,arguments);const a=ph82Pose(b).pose;return b.parts.filter(p=>!p.destroyed).map(p=>{const q=a.parts[p.id];return{p,x:Math.round(b.x)+q[0],y:Math.round(b.y)+q[1],w:q[2],h:q[3],ax:b.x,ay:b.y,layer:p.id,spec:p.spec,_ph82:true};});};
r30At=function(b,x,y){if(!ph82Full(b))return PH82.base.at.apply(this,arguments);if(!r30Live(b)||b._noHit)return null;const a=ph82Pose(b).pose,row=a.hitRows[Math.floor(y-Math.round(b.y)+256)],xx=Math.floor(x-Math.round(b.x)+256);if(!row)return null;for(let i=0;i<row.length;i+=3)if(xx>=row[i]&&xx<row[i+1]){const p=ph21Part(b,PH82_ART.ids[row[i+2]]);return p&&ph21Vulnerable(b,p)?p:null;}return null;};
r30DrawBoss=function(b){if(!ph82Full(b))return PH82.base.draw.apply(this,arguments);const Q=ph21State(b),P=Q.action,S=ph82State(b);if(P?._ph82&&P.t<P.tell){const colour=P.t/P.tell<.4?'green':P.t/P.tell<.74?'yellow':'red';if(P.kind==='core'){const p=ph82Socket(b,'core');ph82Blit(colour+'_'+P.dir,0,p.x,p.y);}else ph82ExtraWarnings(b,P);rd72Blit('asterisk',Math.floor(P.t*9)%2,b.x,Math.max(viewTopY()+65,b.y-120));}ph82Body(b);ph82Thruster(b);
 if(P?._ph82&&P.kind==='core'){const u=P.t-P.tell,at=ph82Socket(b,'core');if(u>=0&&u<P.active){const q=ph82Beam(P);ph82Blit(q.name,q.f,at.x,at.y);}else if(u>=P.active&&u<P.active+.32)ph82Blit('recover_'+P.dir,Math.floor((u-P.active)/.32*4),at.x,at.y);}
 for(const id of ['cannonL','cannonR'])if(ph21Alive(b,id)){const age=b._r30.clock-S.flash[id];if(age>=0&&age<.05){const m=ph82Socket(b,id,S.barrel[id]);hc79Bank('muzzle',Math.min(3,Math.floor(age/.05*4))*64+hc79Dir(Math.PI/2),m.x,m.y);}}
};
modularHit=function(dmg){const b=boss,was=ph82Full(b),P=was?ph21State(b).action:null,out=PH82.base.hit.apply(this,arguments);if(was&&!ph82Full(b)){ph82Cancel(b);if(P?.kind==='core')Snd.stopCue('furnaceLaserCharge');}return out;};
v18Clear=function(b){if(ph21Own(b)){ph82Cancel(b);Snd.stopCue('furnaceLaserCharge');}return PH82.base.clear.apply(this,arguments);};
drawCombatFinalProjectile=function(q){if(q?._ph82Type==='gun'||q?._ph82Type==='fireball'){const im=fztImg('fzt_fireball_'+(Math.floor(q.t*18)%2));if(!im)return PH82.base.projectile.apply(this,arguments);
 // The flame rises independently of travel. Its bright center is the collision pivot.
 ctx.drawImage(im,Math.round(q.x)-16,Math.round(q.y)-16,32,32);return true;}return PH82.base.projectile.apply(this,arguments);};
enemyOrdnanceCanIntercept=function(q){return q?._ph82Owner?false:PH82.base.intercept.apply(this,arguments);};
target17Tick=function(b){if(ph82Full(b))return;return PH82.base.targetTick.apply(this,arguments);};
target17Draw=function(b){if(ph82Full(b))return;return PH82.base.targetDraw.apply(this,arguments);};
ad20Scene=function(b,theme,wire=false){if(theme!=='lava')return PH82.base.scene.apply(this,arguments);const t=b._r30.clock||0,f=Math.floor(t*10)%8,a=PH82_ART.arena[wire?'wire':'lava'][f],y=Math.floor(t*8)%256;if(XART.rdy(a.key))for(let yy=y-256;yy<VH;yy+=256)for(let x=0;x<worldWidth();x+=256)ctx.drawImage(XART.get(a.key),x,yy);
 const P=!wire&&ph82Full(b)?ph21State(b).action:null;
 if(P?._ph82&&P.kind==='ring'){
  // Only dim the lava, before the boss, warnings and projectiles are drawn.
  const t=clamp(P.t/.65,0,1);
  ctx.save();ctx.globalAlpha*=.5*t*t*(3-2*t)*ph82Fade(P);
  ctx.fillStyle='#000';ctx.fillRect(0,viewTopY(),worldWidth(),viewH());ctx.restore();
 }
 PH82.arena={theme:'dark-lava',frame:f,lavaY:y,wire};return true;
};
globalThis.BOF_PHOENIX_TURBO_CORE_1030=PH82;
