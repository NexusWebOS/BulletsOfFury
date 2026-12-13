'use strict';
// Stage 8 Neural Archon. The native copy owns life, transitions, hit flash and rewards.
XART._src.archon_lock_1212='assets/game/levels/stage_08/boss/archon_1212/dracodia_lock.png';
XART._src.archon_spin='assets/game/levels/stage_08/boss/archon_1212/spin.png';
const ARCHON={rise:1.8,exit:2.14,entry:2.86,glow:new Map(),spinTints:null,bg:drawBG,directions:18,turns:2};
function archonSpinTints(){
 if(ARCHON.spinTints)return ARCHON.spinTints;
 if(!XART.rdy('archon_spin'))return null;
 const src=XART.get('archon_spin'),w=src.naturalWidth||src.width,h=src.naturalHeight||src.height;
 const tmp=document.createElement('canvas');tmp.width=w;tmp.height=h;
 const tg=tmp.getContext('2d');tg.drawImage(src,0,0);
 const base=tg.getImageData(0,0,w,h).data;
 // Build 3 palette-remapped pixel canvases (green, red, yellow) preserving black outlines & white highlights
 const pal={
  green:[[18,120,36],[46,214,68],[162,255,140]],
  red:  [[148,14,22],[242,38,44],[255,152,136]],
  yellow:[[188,118,8],[255,212,24],[255,248,162]]
 };
 const out={};
 for(const [name,stops]of Object.entries(pal)){
  const c=document.createElement('canvas');c.width=w;c.height=h;
  const g=c.getContext('2d'),id=g.createImageData(w,h),d=id.data;
  for(let i=0;i<base.length;i+=4){
   const r=base[i],gr=base[i+1],b=base[i+2],a=base[i+3];
   d[i+3]=a;
   if(a<20)continue;
   const mx=Math.max(r,gr,b),mn=Math.min(r,gr,b);
   // Preserve crisp black outline, white specular highlights, and the red exclamation mark
   if(mx<45||(mn>210&&mx>235)||(r>100&&gr<68&&b<68)){d[i]=r;d[i+1]=gr;d[i+2]=b;continue;}
   const lum=clamp((0.42*r+0.44*gr+0.14*b-38)/195,0,1);
   const s0=lum<.5?stops[0]:stops[1],s1=lum<.5?stops[1]:stops[2],u=lum<.5?lum*2:(lum-.5)*2;
   d[i]=Math.round(s0[0]+(s1[0]-s0[0])*u);
   d[i+1]=Math.round(s0[1]+(s1[1]-s0[1])*u);
   d[i+2]=Math.round(s0[2]+(s1[2]-s0[2])*u);
  }
  g.putImageData(id,0,0);out[name]=c;
 }
 return ARCHON.spinTints=out;
}
function archonSpinIconDraw(x,y,progress,size=56){
 const T=archonSpinTints();if(!T)return;
 const p=clamp(progress||0,0,1);
 const from=p<.5?T.green:T.red,to=p<.5?T.red:T.yellow,u=p<.5?p*2:(p-.5)*2;
 ctx.save();ctx.imageSmoothingEnabled=false;
 ctx.drawImage(from,x,y,size,size);
 if(u>0.01){ctx.globalAlpha=u;ctx.drawImage(to,x,y,size,size);}
 ctx.restore();
}
function archonEase(u){u=clamp(u,0,1);return u*u*(3-2*u);}
// Dim only scenery, using the same authored fade as Phoenix. Never retain
// darkness across a copy change or an interrupted attack.
drawBG=function(){
 const out=ARCHON.bg.apply(this,arguments);
 if(boss&&nb23Own(boss)&&boss._r30.mode==='fight'){
  const P=boss._r30.v18.attack;
  if(P?._archon||P?._d124Eye){
   const k=Math.min(archonEase(P.t/.6),archonEase((P.tell+P.active+P.recover-P.t)/P.recover));
   cf50DimDraw(Math.round(7*k));
  }
 }
 return out;
};
function archonStart(b,P,d){
 P._archon=true;P.depth=P.type==='depthLock';P.scale=1;P.rays=[];
 P.tell=P.depth?ARCHON.entry:1.15;
 P.period=[1.95,1.78,1.62][d];P.track=P.period-.48;
 P.active=P.depth?P.period*(d===0?2:3):[2.4,2.16,1.96][d];
 P.recover=P.depth?.78:.48;P.camX=camLeftX();P.index=-1;
 if(P.type==='omega'){
  P.omega=true;P.tell=2.8;P.active=1.15;P.recover=1.65;
  P.lane=b.x;P.commit=P.tell-[.52,.46,.40][d];
  P.target=seatList().find(n=>!seatShip(n).dead&&!seatShip(n).out);
  P.caught=new Map();P.light=0;
 }
 if(P.type==='opticBlitz'){
  P.blitz=true;P.tell=[.94,.84,.76][d];P.burn=.42;
  P.stride=P.tell+P.burn+.10;P.step=[.16,.135,.11][d];
  P.pairs=ARCHON.directions*ARCHON.turns;
  P.active=3*P.stride+(P.pairs-1)*P.step+.085;P.recover=.6;
 }
 if(P.type==='rotationPass')archonRotationStart(b,P,d);
 d124Log(P.type,b,{tell:P.tell,active:P.active});
}
// Reuse the exact current silhouette for a stepped, pixel-wide halo.
function archonIdlePulse(b){
 return [0,1,2,3,4,5,4,3,2,1][Math.floor(b._r30.v18.brainAge*10)%10];
}
function archonGlow(b,scale){
 const N=b._r30.v18,P=N.attack,a=P?.rotation?archonRotationFrames[P.frame??0]:nb23Actor(b);
 if(!XART.rdy(a.key))return;
 let halo=ARCHON.glow.get(a.key);
 if(!halo){
  const im=XART.get(a.key);halo=document.createElement('canvas');
  halo.width=im.width;halo.height=im.height;
  const g=halo.getContext('2d');g.drawImage(im,0,0);
  g.globalCompositeOperation='source-in';g.fillStyle='#ff49cf';g.fillRect(0,0,im.width,im.height);
  ARCHON.glow.set(a.key,halo);
 }
 const pulse=archonIdlePulse(b);
 const power=P?._archon?Math.max(P.flash||0,P.glow||0):0;
 ctx.save();ctx.translate(Math.round(b.x),Math.round(b.y));ctx.scale(scale,scale);
 ctx.imageSmoothingEnabled=false;ctx.globalCompositeOperation='lighter';
 for(const r of [2,4,6]){
  ctx.globalAlpha=(.09+pulse*.029+power*.18)*2/r;
  for(const [x,y] of [[-r,0],[r,0],[0,-r],[0,r]])ctx.drawImage(halo,x-a.pivot[0],y-a.pivot[1]);
 }
 ctx.restore();
}
// A round cap sampled from the actual moving shaft covers the collar seam.
function archonPulse(eye,beam){
 const a=beam.a,r=a.width/2;
 nb80Blit(beam.name,beam.f,eye.x,eye.y);
 ctx.save();ctx.beginPath();ctx.arc(eye.x,eye.y,r,0,TAU);ctx.clip();
 nb80Blit(beam.name,beam.f,eye.x,eye.y-Math.ceil(r));
 ctx.restore();
}
// Centers of the orange hot spots in the NB23 whole-body charge cells.
// Focus reuses charge poses 5,6,7,6. The idle blend has different sockets.
const omegaCenters=[[161,228,216,228],[160,227,215,228],[160,230,215,230],
 [159,227,215,226],[160,224,215,224],[160,225,214,225],[160,224,215,224],[160,225,214,225]];
function archonEyes(b,P){
 if(P.omega){
  const a=nb23Actor(b),focus=NB23_ART.banks.focus.indexOf(a);
  const c=omegaCenters[focus<0?NB23_ART.banks.charge.indexOf(a):[5,6,7,6][focus]];
  return [0,2].map(i=>({x:Math.round(b.x-a.pivot[0])+c[i],y:Math.round(b.y-a.pivot[1])+c[i+1]}));
 }
 return nb23Eyes(b).map(e=>({x:b.x+(e.x-b.x)*P.scale,y:b.y+(e.y-b.y)*P.scale}));
}
function archonRay(at,angle,depth){
 const dx=Math.cos(angle),dy=Math.sin(angle);
 return {at,dx,dy,dir:rd72Dir(angle),start:depth?.65:1.7,end:depth?2.5:1.7};
}
function archonWidth(ray,d){return lerp(ray.start,ray.end,clamp(d/350,0,1));}
function archonHit(P){
 for(const seat of seatList())withSeat(seat,()=>{
  if(player.dead||player.out||player.invuln>0)return;
  for(const r of P.rays){
   const x=player.x-r.at.x,y=player.y-r.at.y,d=x*r.dx+y*r.dy;
   if(d>=0&&Math.abs(x*r.dy-y*r.dx)<=8*archonWidth(r,d)+4){
    playerHit(P.depth?'Neural Archon lock beam':P.blitz?'Neural Archon optic blitz':P.rotation?'Neural Archon profile laser':'Neural Archon crescent');break;
   }
  }
 });
}
// Scroll the four authored 64-direction tiles along each ray. Perspective grows
// toward the foreground. Draw and contact share the same projected centerline.
function archonBeam(r,t){
 const art=RD72_ART.beam,im=XART.get(art.key);
 if(!im)return;
 const len=Math.hypot(viewW(),viewH())+80;
 const a=Math.atan2(r.dy,r.dx),radius=8*r.start;
 // Trim overlapping directional cells to the same tapered envelope used by
 // contact. Keep the rear semicircle centered exactly on the current lens.
 ctx.save();ctx.imageSmoothingEnabled=false;
 ctx.translate(r.at.x,r.at.y);ctx.beginPath();
 ctx.arc(0,0,radius,a+Math.PI/2,a+3*Math.PI/2);
 for(const d of [350,len,-len,-350]){
  const width=Math.sign(d)*8*archonWidth(r,Math.abs(d));
  ctx.lineTo(Math.abs(d)*r.dx+width*r.dy,Math.abs(d)*r.dy-width*r.dx);
 }
 ctx.closePath();ctx.clip();
 // Draw far to near so a larger foreground tile cannot cover a narrower
 // section at the eye. The bright phases chase down the beam.
 const phase=Math.floor(t*23);
 for(let d=len;d>=-12;d-=12){
  const f=(1+((phase+300-Math.floor(d/36))%3))*64+r.dir;
  const w=Math.round(art.cw*archonWidth(r,d)*1.12);
  ctx.drawImage(im,f%art.cols*art.cw,Math.floor(f/art.cols)*art.ch,art.cw,art.ch,
   Math.round(r.dx*d-w/2),Math.round(r.dy*d-w/2),w,w);
 }
 ctx.restore();
}
function archonWarning(at,a,k,width){
 combatWarningDraw(boss,{x:at.x,y:at.y,ex:at.x+Math.cos(a)*700,ey:at.y+Math.sin(a)*700,
  progress:clamp(k,0,1),fieldOnly:true,width});
}
function archonFlight(b,P){
 const t=P.t,top=viewTopY(),center=camLeftX()+viewW()/2;
 const k=clamp(t/ARCHON.rise,0,1),amp=archonEase(k*3),a=TAU*k;
 const entry=archonEase((t-ARCHON.exit)/(ARCHON.entry-ARCHON.exit));
 const settle=archonEase((t-P.tell-P.active)/P.recover);
 const age=Math.max(0,t-ARCHON.entry),orbit=age*2.65;
 P.flash=0;
 if(t<ARCHON.rise){
  const shake=(D124.reduced?1:9)*k*k;
  b.x=lerp(P.origin.x+camLeftX()-P.camX,center+Math.sin(a)*87,amp)+shake*Math.sin(t*99);
  b.y=lerp(P.origin.y,top+202+Math.cos(a)*44,amp)+shake*Math.cos(t*83);
  P.flash=.5-.5*Math.cos(TAU*(1.2*t+2.6*t*t));
 }else if(t<ARCHON.exit){
  if(!P.departed){P.departed=true;Snd.play('overlordWind',.7);}
  const u=(t-ARCHON.rise)/(ARCHON.exit-ARCHON.rise);
  b.x=center;b.y=lerp(top+246,top-190,u*u);P.flash=1;
 }else{
  P.scale=.42+.58*settle;
  b.x=center+Math.sin(orbit)*124*(1-settle);
  b.y=lerp(top-190,top+116,entry)+Math.sin(orbit*2)*23*(1-settle)+settle*86;
 }
 b._noHit=t>=ARCHON.rise&&settle<1;
}
function archonHunt(b,P,u,dt){
 const index=Math.floor(u/P.period),local=u-index*P.period;
 if(P.index!==index){
  P.index=index;P.hold=0;P.locked=false;P.fired=false;
  P.mark={x:clamp(player.x+(index%2?95:-95),camLeftX()+24,camRightX()-24),y:player.y-48};
  P.seat=seatList()[index%seatList().length];
 }
 const m=P.mark;
 P.progress=clamp(local/P.track,0,1);
 if(!P.fired)withSeat(P.seat,()=>{
  if(player.dead||player.out){P.locked=false;P.hold=0;return;}
  const dx=player.x-m.x,dy=player.y-m.y,dist=Math.hypot(dx,dy);
  const step=Math.min(1,dt*165/Math.max(1,dist));
  m.x+=dx*step;m.y+=dy*step;
  P.hold=dist<24?P.hold+dt:0;
  if(!P.locked&&P.hold>=.37){
   P.locked=true;Snd.play('retinaLockBeep',.78);
   d124Log('archon-lock',b,{seat:P.seat,index});
  }
  if(P.locked){m.x=player.x;m.y=player.y;}
 });
 if(local<P.track){
  combatWarningTick(b,'archon-'+b._r30.v18.seq+'-'+index,local,P.track);
  return;
 }
 if(!P.fired){
  P.fired=true;r30Sound('combatBeam0927');
  d124Log('archon-shot',b,{index,locked:P.locked,x:m.x,y:m.y});
 }
 // Both moving eyes converge through the same committed point, not a homing ray.
 for(const e of archonEyes(b,P))P.rays.push(archonRay(e,Math.atan2(m.y-e.y,m.x-e.x),true));
}
function archonBlitz(b,P){
 const phase=Math.min(3,Math.floor(P.t/P.stride)),local=P.t-phase*P.stride;
 const u=local-P.tell,center=camLeftX()+viewW()/2,top=viewTopY();
 const previous=[0,110,-110,110],next=[110,-110,110,0];
 const from=phase?center+previous[phase]:P.origin.x+camLeftX()-P.camX;
 const k=archonEase(local/(P.tell*.86));
 b.x=lerp(from,center+next[phase],k)+Math.sin(P.t*3)*12;
 b.y=lerp(phase?top+179:P.origin.y,top+179,k)+Math.sin(P.t*4)*15;
 const eyes=archonEyes(b,P),spin=phase===3;
 const index=spin?Math.max(0,Math.floor(u/P.step)):0;
 const age=u-index*P.step;
 P.preview=null;
 if(index>=P.pairs)return;
 const increment=TAU/ARCHON.directions;
 const angle=spin?Math.PI/2+increment*(index%ARCHON.directions):Math.PI/2+[0,-.56,.56][phase];
 if(u<0){
  combatWarningTick(b,'optic-'+b._r30.v18.seq+'-'+phase,local,P.tell);
  P.preview={at:eyes,angle,k:local/P.tell,spin};
  return;
 }
 if(age>=(spin?.085:P.burn))return;
 if(P.index!==phase+index){
  P.index=phase+index;r30Sound('combatBeam0927');
  d124Log('archon-optic',b,{phase,index,angle});
 }
 for(const eye of eyes)P.rays.push(archonRay(eye,angle,false));
}
// Omega uses the actual 42px NB80 beam at double scale. Commit in world
// coordinates, then settle the shake before release.
function archonOmega(b,P,u,dt){
 const t=P.t,k=archonEase(t/.6),charge=archonEase((t-.55)/2.1);
 // Spiral around the moving pilot's column, tightening into a fixed world
 // lane. The final red warning and release cannot be dragged by the camera.
 const orbit=TAU*1.45*t/P.commit,spread=1-archonEase((t-P.commit+1.2)/1.2);
 if(t<P.commit){
  const pilot=seatShip(P.target);
  if(pilot&&!pilot.dead&&!pilot.out){
   const goal=clamp(pilot.x+5,camLeftX()+56,camRightX()-52);
   P.lane+=clamp((goal-P.lane)*(1-Math.exp(-18*dt)),-460*dt,460*dt);
  }
 }else if(!P.committed){
  P.committed=true;d124Log('omega-commit',b,{lane:P.lane,lead:-u});
 }
 const tremor=(D124.reduced?1:9)*charge*(1-archonEase((t-P.commit+.23)/.23));
 const radius=Math.max(0,Math.min(86,P.lane-camLeftX()-52,camRightX()-P.lane-52));
 b.x=lerp(P.origin.x,P.lane+radius*Math.sin(orbit)*spread,k)+Math.sin(t*105)*tremor;
 b.y=lerp(P.origin.y,viewTopY()+169+42*Math.cos(orbit)*spread,k)+Math.cos(t*83)*tremor;
 P.flash=u<0?pxgStep(.5-.5*Math.cos(TAU*(t+1.35*t*t))):0;
 P.size=48+4*Math.floor(12*charge);
 if(u<0){
  combatWarningTick(b,'omega-'+b._r30.v18.seq,t,P.tell);
  return;
 }
 if(u<P.active){
  if(!P.fired){
   P.fired=true;P.releasePulse=archonEyePulse(b);r30Sound('combatBeam0927');
   d124Log('omega-release',b,{lane:P.lane,pulse:P.releasePulse});
  }
  for(const e of archonEyes(b,P))P.rays.push(archonRay(e,Math.PI/2,false));
  for(const seat of seatList())withSeat(seat,()=>{
   if(player.dead||player.out||player.invuln>0||P.caught.has(seat))return;
   if(P.rays.some(({at})=>player.y>=at.y&&Math.abs(player.x-at.x)<=42)){
    P.caught.set(seat,u);d124Log('omega-contact',b,{seat});
   }
  });
 }
 // A brief whiteout precedes damage. The native hit path still owns shields,
 // invulnerability, death animation and respawn. No timers survive the attack.
 for(const [seat,when] of P.caught)if(u-when>=.16){
  P.caught.set(seat,Infinity);
  withSeat(seat,()=>{
   if(player.dead||player.out)return;
   playerHit('Neural Archon Omega');
   if(player.dead)P.fatal=true;
  });
 }
 const fade=P.fatal?1.6:P.caught.size?.85:.38;
 P.light=(.31*archonEase(u/.19)+.66*archonEase((u-(P.contactAt??u))/.14))*
  (1-archonEase((u-P.active)/fade));
 if(P.caught.size&&P.contactAt==null)P.contactAt=u;
}
const archonScanlines=drawScanlines;
drawScanlines=function(){
 const P=boss&&nb23Own(boss)&&boss._r30.mode==='fight'&&boss._r30.v18.attack;
 if(P?.omega&&P.light>0){
  ctx.save();ctx.globalAlpha=P.light*(D124.reduced?.22:1);
  ctx.fillStyle='rgb(255,241,'+Math.round(207+48*P.releasePulse)+')';
  ctx.fillRect(0,0,VW,VH);ctx.restore();
 }
 return archonScanlines.apply(this,arguments);
};
// Sample the two native orange eyes once. The violet pulse uses the same
// pixels and alpha, so the white-hot centers survive the palette change.
function archonOrangeEyes(){
 if(ARCHON.orange)return ARCHON.orange;
 const a=NB23_ART.banks.charge[3],src=XART.get(a.key);
 if(!src)return null;
 const sheet=document.createElement('canvas');sheet.width=96;sheet.height=96;
 const g=sheet.getContext('2d');
 for(const i of [0,1]){
  const x=24+i*48,c=omegaCenters[3];
  g.save();g.beginPath();g.arc(x,24,19,0,TAU);g.clip();
  g.drawImage(src,x-c[2*i],24-c[2*i+1]);g.restore();
 }
 archonTint(sheet);
 return ARCHON.orange=sheet;
}
function archonEyePulse(b){return PXG_STEPS[archonIdlePulse(b)]*(D124.reduced?.32:1);}
function archonTint(sheet){
 const g=sheet.getContext('2d'),w=sheet.width,h=sheet.height/2;
 g.drawImage(sheet,0,0,w,h,0,h,w,h);
 g.globalCompositeOperation='source-atop';g.fillStyle='#ac38ec';g.fillRect(0,h,w,h);
 g.globalCompositeOperation='lighter';g.globalAlpha=.74;
 g.drawImage(sheet,0,0,w,h,0,h,w,h);
}
function archonOrangeBeam(f){
 const bank=ARCHON.beams??=[];
 if(bank[f])return bank[f];
 const a=NB80_ART.banks.beam_5[f],src=XART.get(a.key);
 if(!src)return null;
 const sheet=document.createElement('canvas');sheet.width=a.w;sheet.height=2*a.h;
 sheet.getContext('2d').drawImage(src,...a.rect,0,0,a.w,a.h);
 archonTint(sheet);
 return bank[f]=sheet;
}
function archonOmegaDraw(b,P,eyes){
 const s=P.size||48,pulse=P.releasePulse??archonEyePulse(b);
 const alpha=1-archonEase((P.t-P.tell-P.active)/.26);
 ctx.save();ctx.imageSmoothingEnabled=false;ctx.globalAlpha=alpha;
 const beam=P.rays.length&&archonOrangeBeam(Math.floor(P.t*20)%16);
 if(beam)for(const e of eyes){
  ctx.globalAlpha=alpha;
  ctx.drawImage(beam,0,0,44,600,e.x-44,e.y,88,1200);
  ctx.globalAlpha=alpha*pulse;
  ctx.drawImage(beam,0,600,44,600,e.x-44,e.y,88,1200);
 }
 const orange=archonOrangeEyes();
 if(orange)eyes.forEach((e,i)=>{
  const x=e.x-s/2,y=e.y-s/2;
  ctx.save();ctx.globalAlpha=alpha*archonEase((P.t-.12)/.55);
  ctx.drawImage(orange,i*48,0,48,48,x,y,s,s);
  ctx.globalAlpha*=pulse;
  ctx.drawImage(orange,i*48,48,48,48,x,y,s,s);
  ctx.restore();
 });
 ctx.restore();
}
function archonTick(b,P,dt){
 P.t+=dt;P.rays.length=0;
 const u=P.t-P.tell;
 if(P.rotation){
  archonRotationTick(b,P);
 }else if(P.omega){
  archonOmega(b,P,u,dt);
 }else if(P.depth){
  archonFlight(b,P);
  if(u>=0&&u<P.active)archonHunt(b,P,u,dt);
  else P.mark=null;
 }else if(P.blitz){
  archonBlitz(b,P);
 }else{
  const k=archonEase(P.t/.65);
  b.x=lerp(P.origin.x+camLeftX()-P.camX,camLeftX()+viewW()/2,k);
  b.y=lerp(P.origin.y,viewTopY()+166,k)+Math.sin(P.t*4)*8;
  if(u<0)combatWarningTick(b,'moon-'+b._r30.v18.seq,P.t,P.tell);
  else if(u<P.active){
   if(!P.fired){P.fired=true;r30Sound('combatBeam0927');}
   const arc=Math.sin(Math.PI*clamp((u/P.active-.08)/.84,0,1))*Math.PI*.47;
   archonEyes(b,P).forEach((e,i)=>P.rays.push(archonRay(e,Math.PI/2+(i?-arc:arc),false)));
  }
 }
 if(P.rays.length&&!P.omega)archonHit(P);
 if(u>=P.active+P.recover){b._noHit=false;d124Finish(b,P);}
}
function archonDraw(b,P){
 if(P.rotation)return archonRotationDraw(b,P);
 const eyes=archonEyes(b,P);
 if(P.mark&&!P.fired){
  for(const e of eyes)archonWarning(e,Math.atan2(P.mark.y-e.y,P.mark.x-e.x),P.progress,24);
 }else if(P.blitz){
  const q=P.preview;
  if(q)for(const e of q.at)archonWarning(e,q.angle,q.k,20);
 }else if(!P.depth&&P.t<P.tell){
  for(const e of eyes)archonWarning(e,Math.PI/2,P.t/P.tell,P.omega?42:20);
 }
 ctx.save();ctx.translate(b.x,b.y);ctx.scale(P.scale,P.scale);ctx.translate(-b.x,-b.y);
 nb80Body(b);
 if(P.flash&&!(b.flash>0||b.parts[0]?.flash>0)){
  ctx.save();ctx.globalAlpha=P.flash*(D124.reduced?.10:P.omega?.29:.76);
  nb23Blit(nb23Actor(b),b.x,b.y,true);ctx.restore();
 }
 if(!P.omega)d124EyeFill(b,P.rays.length?3:2);
 ctx.restore();
 if(P.omega)archonOmegaDraw(b,P,eyes);
 else for(const ray of P.rays)archonBeam(ray,P.t);
 if(P.preview?.spin&&typeof archonSpinIconDraw==='function'){
  archonSpinIconDraw(clamp(Math.round(b.x)-152,camLeftX()+10,camRightX()-66),Math.round(b.y)+92,P.preview.k||0,56);
 }
 if(P.type==='halfMoon'&&P.t<P.tell&&XART.rdy('warn_escape_arrow_0916')){
  const im=XART.get('warn_escape_arrow_0916'),h=24,w=Math.round(h*im.width/im.height);
  eyes.forEach((e,i)=>{
   ctx.save();ctx.translate(e.x,e.y+110);ctx.scale(i?1:-1,1);
   ctx.imageSmoothingEnabled=false;
   ctx.drawImage(im,26+Math.round(10*Math.sin(12*P.t)),-h/2,w,h);ctx.restore();
  });
 }
 if(P.mark&&XART.rdy('archon_lock_1212')){
  const m=P.mark,w=P.locked?52:Math.round(46-P.progress*15)*2;
  ctx.save();ctx.imageSmoothingEnabled=false;
  ctx.shadowColor=P.locked?'#ff173e':'#d348ff';ctx.shadowBlur=P.locked?12:5;
  ctx.drawImage(XART.get('archon_lock_1212'),Math.round(m.x-w/2),Math.round(m.y-w/2),w,w);
  ctx.globalCompositeOperation='lighter';ctx.globalAlpha=.62;
  ctx.drawImage(XART.get('archon_lock_1212'),Math.round(m.x-w/2),Math.round(m.y-w/2),w,w);
  ctx.restore();
 }
}
