'use strict';
/* Mike's October 3 combat pass. Generated art stays unchanged on disk. Each
   moving Reaver module owns its draw, hardpoint, collision and Retina target. */
const AV3={clock:0,events:[],last:new Map(),seen:new WeakSet(),loops:new Set(),cells:new Map(),draws:{}};
for(const key of ['reaver_parts','laser_beams','laser_muzzles','reaver_shield_break','reaver_magma_orb'])XART._src['av3_'+key]='assets/game/shared/combat/combat_1003i/'+key+'.png';
const AV3_CUES=['laser_charge','laser_burn','laser_release','fusion_cannon','cole_laser6','cole_laser7','target_acquire','teleport_out','teleport_in','firewall_launch','firewall_burn','toxic_spit','alien_orb','claw_lunge','impact_metal','impact_energy','impact_flesh','code_shatter','module_break','gravity_pulse'];
function av3Warm(load=key=>XART.rdy(key)){for(const key of ['reaver_parts','laser_beams','laser_muzzles','reaver_shield_break','reaver_magma_orb'])load('av3_'+key);load('fx_ground_target_reticle');}
function av3RegisterAudio(){
 if(typeof Snd==='undefined'||!Snd)return;
 for(const name of AV3_CUES){const key='av3_'+name,uri='assets/game/shared/combat/combat_1003i/'+name+'.mp3';
  BOFA.sfx[key]=uri;const list=[],slots=[];
  for(let i=0;i<3;i++)Object.defineProperty(list,i,{enumerable:true,get(){if(!slots[i])slots[i]={el:new window.Audio(),uri,attached:false,used:0};return Snd._touchVoice(slots[i]);}});
  Snd.pools[key]={list,slots,i:0};Snd.TAME[key]={g:/impact/.test(name)?.60:/burn|cole_laser/.test(name)?.68:.82,native:true,min:/impact/.test(name)?.10:/charge|target/.test(name)?.45:.13};
  Audio.SFX[key]=()=>av3Sound(name);
 }
}
function av3Sound(name,gain=1,gap=.13){
 if(!AV3_CUES.includes(name)||typeof Snd==='undefined'||!Snd)return false;
 const last=AV3.last.get(name);if(last!=null&&AV3.clock-last<gap)return false;
 AV3.last.set(name,AV3.clock);AV3.events.push({cue:name,t:AV3.clock,stage:run.stage});if(AV3.events.length>240)AV3.events.shift();
 return Snd.play('av3_'+name,gain);
}
function av3Loop(name,gain=.75){if(typeof Snd!=='undefined'&&Snd){AV3.loops.add(name);Snd.loopOn('av3_'+name,gain);}}
av3RegisterAudio();
const AV3_ALIASES={bossWeaponCharge:'laser_charge',enemyHeavyLaser:'laser_release',combatBeam0927:'laser_release',fusionBeam:'fusion_cannon',
 furnaceLaserCharge:'laser_charge',warshipCoreCharge:'laser_charge',hammerEradCharge:'laser_charge',quadCharge:'laser_charge',beamCharge:'laser_charge',
 furnaceLaserBurst:'laser_release',hammerEradBlast:'laser_release',quadFire:'laser_release',enemyPulseLaserAlien:'laser_release',
 teleportIn:'teleport_in',teleportOut:'teleport_out',firewallArrive:'firewall_launch',
 enemyToxicSpit:'toxic_spit',combatToxic0927:'toxic_spit',combatOrb0927:'alien_orb',combatModule0927:'module_break'};
for(const [old,cue]of Object.entries(AV3_ALIASES)){
 Audio.SFX[old]=()=>av3Sound(cue);
 // Several encounter directors use Snd.play directly instead of Audio.SFX.
 // Both entry points must resolve to the same generated recording.
 if(typeof Snd!=='undefined'&&Snd){BOFA.sfx[old]=BOFA.sfx['av3_'+cue];Snd.pools[old]=Snd.pools['av3_'+cue];Snd.TAME[old]=Snd.TAME['av3_'+cue];}
}
Audio.SFX.enemyMG=()=>Audio.SFX.enemyMachineGunHeavy();
Audio.SFX.bossRoar=()=>Audio.SFX.mechRoar();
const AV3_REALM_SOUND=r30Sound;
r30Sound=function(k){if(AV3_ALIASES[k])return av3Sound(AV3_ALIASES[k]);if(k==='enemyMG')return Audio.SFX.enemyMG();return AV3_REALM_SOUND.apply(this,arguments);};
function av3Color(name){
 const s=String(name||'ice').toLowerCase();
 if(/fire|flame|magma|inferno|orange/.test(s))return 0;
 if(/toxic|acid|green|venom/.test(s))return 2;
 if(/void|code|purple|violet|alien|shadow/.test(s))return 3;
 if(/red|crimson/.test(s))return 4;
 if(/gold|yellow|electric|lightning|storm/.test(s))return 5;
 if(/^#[a-f0-9]{6}$/.test(s)){const r=parseInt(s.slice(1,3),16),g=parseInt(s.slice(3,5),16),b=parseInt(s.slice(5),16);return r>g*1.35&&r>b*1.4?4:r>180&&g>140&&b<140?5:g>r*1.3&&g>b*1.25?2:r>90&&b>r*.85&&g<r*.8?3:1;}
 return 1;
}
function av3Muzzle(g,x,y,size,color,t=AV3.clock,alpha=1){
 if(!XART.rdy('av3_laser_muzzles'))return false;
 const row=typeof color==='number'?color:av3Color(color),f=Math.floor(t*18)%3,r=AV3_ART.muzzles[row][f];
 g.save();g.imageSmoothingEnabled=false;g.globalAlpha*=alpha;g.globalCompositeOperation='lighter';
 // The authored glow is bounded to its own cell and never paints a rectangle.
 g.beginPath();g.arc(x,y,size*.5,0,TAU);g.clip();g.drawImage(XART.get('av3_laser_muzzles'),...r,x-size*.5,y-size*.5,size,size);g.restore();
 AV3.draws.muzzle=(AV3.draws.muzzle||0)+1;return true;
}
function av3Beam(g,x,y,angle,length,width,color,t=AV3.clock,alpha=1,muzzle=true){
 if(!(length>0&&width>0)||!XART.rdy('av3_laser_beams'))return false;
 const row=typeof color==='number'?color:av3Color(color),r=AV3_ART.beams[row][Math.floor(t*18)%3],im=XART.get('av3_laser_beams');
 g.save();g.translate(x,y);g.rotate(angle);g.imageSmoothingEnabled=false;g.globalAlpha*=alpha;
 // Source strips are horizontal. Tile at their authored aspect; the collider's
 // width covers the bright body, with a small purely visual outer corona.
 const h=width*1.35,step=h*r[2]/r[3];g.beginPath();g.rect(0,-h/2,length,h);g.clip();
 for(let d=0;d<length;d+=step)g.drawImage(im,...r,d,-h/2,step+.5,h);
 g.restore();if(muzzle)av3Muzzle(g,x,y,clamp(width*2.1,22,78),row,t,alpha);
 AV3.draws.beam=(AV3.draws.beam||0)+1;return true;
}

/* Reaver: the original encounter director retains its attacks and timing. */
const AV3_R={init:er26Init,tick:er26Tick,draw:shipBossDraw,mount:shipBossMount,can:mr27CanFire,fire:mr27Fire,
 hit:hitSubBoss,at:subBossHitPart,solid:subBossSolidAt,beamHit:subBossBeamImpact,targets:retinaBossTargets};
function av3Reaver(b){return !!b?._av3Reaver;}
er26Init=function(b){AV3_R.init.apply(this,arguments);if(!b||b._ship!=='magmaward'||!b._er26||b._av3Reaver)return;
 av3Warm();b.w=218;b.h=206;b._er26.home=Math.max(b._er26.home,155);b._er26.to.y=b._er26.home;b._av3Reaver={clock:0,shieldPower:1,parts:[],debris:[],orbMortar:{state:'idle',t:0,cd:1.4,launched:0,nextShot:0,rising:[],rain:[]}};
 for(const [id,cell,attach,pivot,w,hp] of [
  ['core',0,[0,0],[.5,.5],83,1],['wingL',1,[-28,-5],[.87,.66],98,.10],['wingR',2,[28,-5],[.13,.66],98,.10],
  ['gunL',3,[-52,0],[.35,.23],44,.14],['gunR',4,[52,0],[.65,.23],44,.14],['nose',5,[0,66],[.5,.5],35,.12]]){
  b._av3Reaver.parts.push({id,cell,attach:attach.map(v=>v*.88),pivot,w:w*.88,hp:Math.ceil(b.maxhp*hp),maxhp:Math.ceil(b.maxhp*hp),flash:0,kick:0,rot:0,dead:false});
 }
};
function av3Part(b,id){return b._av3Reaver.parts.find(p=>p.id===id);}
function av3PartPose(b,p){const r=AV3_ART.parts[p.cell],h=p.w*r[3]/r[2],M=b._av3Reaver,rm=clamp((M?.fireRumble||0)/.14,0,1),rx=rm?Math.sin((M.clock||0)*84)*3.2*rm:0,ry=rm?Math.cos((M.clock||0)*102)*2.0*rm:0;return{x:b.x+p.attach[0]+rx,y:(b._drawY??b.y)+p.attach[1]-p.kick+ry,a:p.rot,w:p.w,h};}
function av3PartPoint(b,p,u=.5,v=.5){const q=av3PartPose(b,p),x=(u-p.pivot[0])*q.w,y=(v-p.pivot[1])*q.h;return{x:q.x+x*Math.cos(q.a)-y*Math.sin(q.a),y:q.y+x*Math.sin(q.a)+y*Math.cos(q.a)};}
function av3Slot(slot){return /^(L|L0|L1|LW|gunL)$/.test(slot)?'gunL':/^(R|R0|R1|RW|gunR)$/.test(slot)?'gunR':'nose';}
shipBossMount=function(b,slot){if(av3Reaver(b)){const p=av3Part(b,av3Slot(slot));return {...av3PartPoint(b,p,.5,.96),_av3Part:p.id};}return AV3_R.mount.apply(this,arguments);};
mr27CanFire=function(b,slot){const id=typeof slot==='string'?av3Slot(slot):slot?._av3Part;return av3Reaver(b)&&id?!av3Part(b,id).dead:AV3_R.can.apply(this,arguments);};
mr27Fire=function(b,slot,a){const id=typeof slot==='string'?av3Slot(slot):slot?._av3Part;if(av3Reaver(b)&&id){const p=av3Part(b,id);p.kick=4;p.rot=clamp(a-Math.PI/2,-.5,.5);return;}return AV3_R.fire.apply(this,arguments);};
er26Tick=function(b,dt){const result=AV3_R.tick.apply(this,arguments);if(av3Reaver(b)){const M=b._av3Reaver;M.clock+=dt;
 for(const p of M.parts){p.flash=Math.max(0,p.flash-dt);p.kick=Math.max(0,p.kick-dt*35);
  if(p.id.startsWith('wing'))p.rot=(p.id==='wingL'?-1:1)*(.025+Math.sin(M.clock*2)*.035);
  if(p.id.startsWith('gun')){const B=b._l23Beam,i=B?.slots.findIndex(s=>av3Slot(s)===p.id)??-1;
   const target=i>=0?B.angles[i]-Math.PI/2:Math.atan2((b._er26.target?.y??player.y)-b.y,(b._er26.target?.x??player.x)-(b.x+p.attach[0]))-Math.PI/2;
   p.rot+=(clamp(target,-.5,.5)-p.rot)*Math.min(1,dt*8);}}
 for(const d of M.debris){d.t+=dt;d.pose.x+=d.vx*dt;d.pose.y+=d.vy*dt;d.pose.a+=d.spin*dt;}M.debris=M.debris.filter(d=>d.t<1.2);
 if(av3CoreLocked(b))M.shieldPower=1;
 else if(M.shieldPower>0)M.shieldPower=Math.max(0,M.shieldPower-dt/1.35);
 if(M.fireRumble>0)M.fireRumble=Math.max(0,M.fireRumble-dt);
 if(M.shieldDownFX){M.shieldDownFX.t+=dt;if(M.shieldDownFX.t>=M.shieldDownFX.dur)M.shieldDownFX=null;}
 av3OrbMortarTick(b,dt);
 }return result;};
function av3ReaverAt(b,x,y){if(!av3Reaver(b)||b.enter||b.dead||b._noHit||!Number.isFinite(x+y))return null;
 for(const p of [...b._av3Reaver.parts].reverse()){if(p.dead)continue;const q=av3PartPose(b,p),dx=x-q.x,dy=y-q.y;
  const u=(dx*Math.cos(q.a)+dy*Math.sin(q.a))/q.w+p.pivot[0],v=(-dx*Math.sin(q.a)+dy*Math.cos(q.a))/q.h+p.pivot[1];
  if(u>=0&&u<1&&v>=0&&v<1&&av3PartOpaque(p,u,v))return p.id;}
 return null;
}
subBossHitPart=function(x,y){return av3Reaver(subBoss)?av3ReaverAt(subBoss,x,y):AV3_R.at.apply(this,arguments);};
subBossSolidAt=function(x,y){return av3Reaver(subBoss)?av3ReaverAt(subBoss,x,y)!==null:AV3_R.solid.apply(this,arguments);};
function av3IsCenter(id){return id==='core'||id==='nose';}
function av3CoreLocked(b){
 if(!av3Reaver(b))return false;
 // Center assembly (core + nose) is 100% invulnerable until ALL 4 outer modular pieces (both wings + both machine guns) are destroyed!
 return b._av3Reaver.parts.some(p=>!av3IsCenter(p.id)&&!p.dead);
}
function av3Break(b,p){if(p.dead)return;const wasLocked=av3CoreLocked(b);p.dead=true;p.hp=0;const P=av3PartPose(b,p);b._av3Reaver.debris.push({p,pose:{...P},vx:p.id.endsWith('L')?-100:100,vy:90,spin:p.id.endsWith('L')?-2:2,t:0});
 const B=b._l23Beam;if(B){for(let i=B.slots.length-1;i>=0;i--)if(av3Slot(B.slots[i])===p.id){B.slots.splice(i,1);B.angles.splice(i,1);B.baseAngles.splice(i,1);if(Array.isArray(B.sweepArc))B.sweepArc.splice(i,1);}if(!B.slots.length)b._l23Beam=null;}
 const q=av3PartPoint(b,p);explode(q.x,q.y,54,'orange');av3Sound('module_break');shake=Math.max(shake,5);
 // The instant ALL 4 outer modular pieces are destroyed: shatter the center nose armor + trigger Shield-Down glow burst + letter-by-letter "SHIELD DOWN!" banner!
 if(wasLocked&&!av3CoreLocked(b)){
  const np=av3Part(b,'nose');
  if(np&&!np.dead){np.dead=true;np.hp=0;const NP=av3PartPose(b,np);b._av3Reaver.debris.push({p:np,pose:{...NP},vx:0,vy:125,spin:2.4,t:0});}
  b._av3Reaver.shieldDownFX={t:0,dur:1.35};
  b._av3Reaver.shieldPower=1;
  b._av3Reaver.exposed=true;
  const cp=av3Part(b,'core');if(cp){cp.flash=.28;cp.armorPing=0;}
  explode(b.x,b.y,78,'orange');
  if(typeof spark==='function'){for(let i=0;i<18;i++)spark(b.x+(Math.random()-.5)*46,b.y+(Math.random()-.5)*60,i%2?'#66f0ff':'#ffbb33',3);}
  if(typeof arcadeBanner==='function')arcadeBanner('SHIELD DOWN!','#66f0ff');
  else if(typeof floatText==='function')floatText(b.x,b.y-26,'SHIELD DOWN!','#66f0ff');
  if(Audio.SFX.shieldBreak)Audio.SFX.shieldBreak();
  shake=Math.max(shake,8);
 }
}
function av3ReaverHit(b,dmg,x,y,part){if(b.dead||b.enter||b._noHit||!(dmg>0))return false;const id=part||(Number.isFinite(x+y)?av3ReaverAt(b,x,y):'core'),p=av3Part(b,id);if(!p||p.dead)return false;
 // Center assembly (core + nose) CANNOT take damage or flash white until ALL 4 outer modular pieces (wings + machine guns) are destroyed!
 if(av3IsCenter(id)&&av3CoreLocked(b)){
  const cp=av3Part(b,'core');if(cp)cp.armorPing=.26;
  p.armorPing=.26;
  if(typeof spark==='function')spark(Number.isFinite(x)?x:b.x,Number.isFinite(y)?y:b.y,'#66f0ff',4);
  av3Sound('impact_energy',.52,.14);
  if(typeof weaponHitSfx==='function')weaponHitSfx('shield');
  return false;
 }
 const before=b.hp,flash=b.flash;AV3_R.hit.call(this,dmg,x,y);const dealt=Math.max(0,before-b.hp);b.flash=flash;p.flash=.16;
 if(!av3IsCenter(id)){p.hp=Math.max(0,p.hp-dealt);if(p.hp<=0)av3Break(b,p);}if(b.dead){b._l23Beam=null;groundTargetingCancel(b);}if(dealt>0)av3Sound('impact_metal',.75,.10);
 return dealt>0;
}
hitSubBoss=function(d,x,y){if(av3Reaver(subBoss))return av3ReaverHit(subBoss,d,x,y);return AV3_R.hit.apply(this,arguments);};
subBossBeamImpact=function(b,beam){if(!av3Reaver(b))return AV3_R.beamHit.apply(this,arguments);const r=playerBeamRange(beam);if(!r)return null;
 for(let y=Math.min(r.bot,b.y+180);y>=Math.max(r.top,b.y-180);y-=2)for(const x of [r.x,r.x-r.half*.7,r.x+r.half*.7]){const key=av3ReaverAt(b,x,y);if(key)return{x,y,entry:y,key};}return null;
};
retinaBossTargets=function(b){if(!av3Reaver(b))return AV3_R.targets.apply(this,arguments);if(b.dead||b.enter||b._noHit)return [];
 const locked=av3CoreLocked(b);
 return b._av3Reaver.parts.filter(p=>!p.dead&&!(locked?av3IsCenter(p.id):p.id==='nose')).map(p=>{const q=av3PartPose(b,p);return retinaDynamicPiece(b,'reaver-'+p.id,p.id,()=>({...av3PartPoint(b,p),hp:p.id==='core'?b.hp:p.hp,dead:b.dead||p.dead}),d=>{const P=av3PartPoint(b,p);av3ReaverHit(b,d,P.x,P.y,p.id);},q.w*.75,q.h*.80);});
};
function av3LavaGlowSprite(cell){
 const key='av3-lava-idle-glow-'+cell;
 if(AV3.cells.has(key))return AV3.cells.get(key);
 const r=AV3_ART.parts[cell],im=XART.get('av3_reaver_parts');if(!im)return null;
 const c=document.createElement('canvas');c.width=r[2];c.height=r[3];const g=c.getContext('2d');
 g.drawImage(im,...r,0,0,r[2],r[3]);
 const img=g.getImageData(0,0,c.width,c.height),d=img.data;
 // Extract ALL molten lava veins, glowing reactor circles, vents & lights on each separate modular piece!
 for(let i=0;i<d.length;i+=4){
  if(d[i+3]<40){d[i+3]=0;continue;}
  const R=d[i],G=d[i+1],B=d[i+2];
  const molten=(R>95&&R>B*1.32&&(R-B)>32)||(R>160&&G>92&&B<155);
  if(molten){
   const hot=clamp((R+G*0.65-110)/260,0.22,1);
   d[i]=255;
   d[i+1]=Math.min(255,Math.round(95+G*0.68+hot*45));
   d[i+2]=Math.min(200,Math.round(14+B*0.35+hot*40));
   d[i+3]=Math.round(255*clamp(0.45+hot*0.55,0,1));
  }else{d[i+3]=0;}
 }
 g.putImageData(img,0,0);
 AV3.cells.set(key,c);return c;
}
function av3CoreOuterRimSprite(cell){
 const key='av3-core-outer-rim-'+cell;
 if(AV3.cells.has(key))return AV3.cells.get(key);
 const r=AV3_ART.parts[cell],im=XART.get('av3_reaver_parts');if(!im)return null;
 const w=r[2],h=r[3];
 const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');
 g.drawImage(im,...r,0,0,w,h);
 const src=g.getImageData(0,0,w,h).data;
 const out=g.createImageData(w,h),d=out.data;
 // Detect outer hull silhouette rim (3px contour) so the OUTER border of the core glows crisply while shielded!
 for(let y=0;y<h;y++){
  for(let x=0;x<w;x++){
   const idx=(y*w+x)*4;
   if(src[idx+3]<40)continue;
   let minDist=9;
   for(let oy=-3;oy<=3;oy++){
    for(let ox=-3;ox<=3;ox++){
     const nx=x+ox,ny=y+oy;
     if(nx<0||nx>=w||ny<0||ny>=h||src[(ny*w+nx)*4+3]<40){
      const dist=Math.abs(ox)+Math.abs(oy);
      if(dist<minDist)minDist=dist;
     }
    }
   }
   if(minDist<=3){
    const k=minDist<=1?1:(minDist===2?.72:.40);
    d[idx]=120;d[idx+1]=242;d[idx+2]=255;d[idx+3]=Math.round(255*k);
   }
  }
 }
 g.putImageData(out,0,0);
 AV3.cells.set(key,c);return c;
}
function av3OrbGlowSprite(color){
 const key='av3-core-orb-glow-'+color;
 if(AV3.cells.has(key))return AV3.cells.get(key);
 const r=AV3_ART.parts[0],im=XART.get('av3_reaver_parts');if(!im)return null;
 const w=r[2],h=r[3];
 const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');
 g.drawImage(im,...r,0,0,w,h);
 const src=g.getImageData(0,0,w,h).data;
 const out=g.createImageData(w,h),d=out.data;
 // Pixel-exact circular masks around Reaver's left & right core reactor orbs!
 const orbs=[[27.5,339.5,16.5],[195.5,339.5,16.5]];
 for(let y=318;y<362&&y<h;y++){
  for(let x=0;x<w;x++){
   let best=999;
   for(const [ox,oy,rad] of orbs){const dist=Math.hypot(x-ox,y-oy)/rad;if(dist<best)best=dist;}
   if(best>1.15)continue;
   const idx=(y*w+x)*4;
   if(src[idx+3]<40)continue;
   const fall=clamp(1.15-best,0,1);
   if(color==='red'){
    d[idx]=255;d[idx+1]=Math.round(28+fall*55);d[idx+2]=Math.round(8+fall*14);d[idx+3]=Math.round(255*clamp(fall*1.25,0,1));
   }else if(color==='white'){
    d[idx]=255;d[idx+1]=Math.round(215+fall*40);d[idx+2]=Math.round(120+fall*135);d[idx+3]=Math.round(255*clamp(fall*1.3,0,1));
   }else{
    d[idx]=255;d[idx+1]=Math.round(135+fall*115);d[idx+2]=Math.round(16+fall*64);d[idx+3]=Math.round(255*clamp(fall*1.25,0,1));
   }
  }
 }
 g.putImageData(out,0,0);
 AV3.cells.set(key,c);return c;
}
function av3NoCannons(b){
 const M=b?._av3Reaver;if(!M)return false;
 const gl=av3Part(b,'gunL'),gr=av3Part(b,'gunR');
 return !!(gl?.dead&&gr?.dead);
}
function av3OrbPositions(b){
 const cp=av3Part(b,'core');if(!cp)return [{x:b.x-26,y:b.y+10},{x:b.x+26,y:b.y+10}];
 return [av3PartPoint(b,cp,0.1222,0.5602),av3PartPoint(b,cp,0.8689,0.5602)];
}
function av3LavaShrapnelDraw(q){
 const t=q.t||0,a=Math.atan2(q.vy,q.vx);
 ctx.save();
 ctx.translate(Math.round(q.x),Math.round(q.y));
 ctx.rotate(a+t*9*(q._spinDir||1));
 ctx.imageSmoothingEnabled=false;
 // Glowing jagged molten lava shrapnel chunk
 ctx.fillStyle='#9a1400';
 ctx.beginPath();ctx.moveTo(6,0);ctx.lineTo(1,5);ctx.lineTo(-5,3);ctx.lineTo(-6,-2);ctx.lineTo(-1,-5);ctx.lineTo(4,-4);ctx.closePath();ctx.fill();
 ctx.fillStyle='#ff5e00';
 ctx.beginPath();ctx.moveTo(4,0);ctx.lineTo(1,3.5);ctx.lineTo(-3.5,2);ctx.lineTo(-4,-1.5);ctx.lineTo(0,-3.5);ctx.closePath();ctx.fill();
 ctx.fillStyle='#fff288';
 ctx.fillRect(-1.5,-1.5,3,3);
 ctx.restore();
 if(particles.length<550&&Math.random()<.45){
  particles.push({x:q.x+(Math.random()-.5)*4,y:q.y+(Math.random()-.5)*4,vx:-q.vx*.15,vy:-q.vy*.15,life:.22,t:0,r:1.8,color:Math.random()<.5?'#ff7711':'#ffdd44'});
 }
 return true;
}
function av3OrbMortarTick(b,dt){
 const M=b?._av3Reaver;if(!M)return;
 if(!M.orbMortar)M.orbMortar={state:'idle',t:0,cd:1.4,launched:0,nextShot:0,rising:[],rain:[]};
 const O=M.orbMortar;
 const lvl=typeof er26Level==='function'?er26Level():(diffKey==='furious'||diffKey==='insanity'?2:diffKey==='hard'?1:0);
 const L=camLeftX()+46,R=camRightX()-46;

 // 1. Advance north-bound magma balls launched out of the circular orbs!
 for(let i=O.rising.length-1;i>=0;i--){
  const m=O.rising[i];
  m.t+=dt;m.x+=m.vx*dt;m.y+=m.vy*dt;
  if(particles.length<550&&Math.random()<.7){
   particles.push({x:m.x+(Math.random()-.5)*10,y:m.y+8,vx:(Math.random()-.5)*24,vy:60+Math.random()*50,life:.28,t:0,r:2.6,color:Math.random()<.5?'#ff4400':'#ffcc33'});
  }
  if(m.y<PLAY.y-55){
   // Exited top of screen -> schedule well-spaced falling rain magma ball with ground retina!
   const T=typeof targetShip==='function'?targetShip(b.x,b.y):player;
   const px=Number.isFinite(T?.x)?T.x:(L+R)*.5,py=Number.isFinite(T?.y)?T.y:(VH-115);
   let tx=clamp(px,L+18,R-18),ty=clamp(py,PLAY.y+210,VH-52);
   if(m.idx>0){
    for(let tries=0;tries<10;tries++){
     const side=(m.idx+tries)%2===1?-1:1;
     const candX=clamp(px+side*(74+Math.floor((m.idx+1)/2)*48)+(Math.random()-.5)*44,L+18,R-18);
     const candY=clamp(py+(Math.random()-.5)*140,PLAY.y+200,VH-52);
     if(!O.rain.some(q=>Math.hypot(q.tx-candX,q.ty-candY)<88)){tx=candX;ty=candY;break;}
     tx=candX;ty=candY;
    }
   }
   const fallDur=[1.42,1.22,1.06][lvl];
   O.rain.push({tx,ty,sx:clamp(tx+(Math.random()-.5)*52,L,R),sy:PLAY.y-54,t:0,dur:fallDur,idx:m.idx,phase:Math.random()*8});
   O.rising.splice(i,1);
  }
 }

 // 2. Advance raining magma balls descending onto ground retinas -> detonate into fair, dodgeable lava bit shrapnel!
 for(let i=O.rain.length-1;i>=0;i--){
  const r=O.rain[i];
  r.t+=dt;
  const u=clamp(r.t/r.dur,0,1);
  const cx=lerp(r.sx,r.tx,u),cy=lerp(r.sy,r.ty,u*u);
  if(particles.length<550&&Math.random()<.65){
   particles.push({x:cx+(Math.random()-.5)*10,y:cy-8,vx:(Math.random()-.5)*25,vy:-35-Math.random()*35,life:.26,t:0,r:2.5,color:Math.random()<.5?'#ff5500':'#ffdd44'});
  }
  if(u>=1){
   explode(r.tx,r.ty,58,'orange');
   shake=Math.max(shake,4);
   (Audio.SFX.expSmall||Audio.SFX.expBig)?.();
   // Honest impact blast radius inside the ground retina core
   if(!player.dead&&Math.hypot(player.x-r.tx,player.y-r.ty)<25)playerHit('magma');
   // Detonate & spread readable, dodgeable molten lava bit shrapnel radially!
   const count=[4,5,6][lvl];
   const spd=[2.35,2.65,2.95][lvl];
   const baseAng=((r.idx||0)%2)*(Math.PI/count)+Math.PI/4;
   for(let k=0;k<count;k++){
    const ang=baseAng+k*TAU/count;
    const q=eShootT(r.tx,r.ty,ang,spd,'s2needle',{w:7,h:7,silent:true,noMuzzle:true});
    if(q&&!q.dead){
     q._boss=true;q._noArsenal=true;q._weaponProof=true;q._shootable=false;q._reaverNoShoot=true;
     q._lavaShrapnel=true;q._er26Art='shrapnel';q._er26Source='magmaward';q._spinDir=k%2?1:-1;
    }
   }
   for(let s=0;s<12&&particles.length<580;s++){
    const a=Math.random()*TAU,v=1.4+Math.random()*3.4;
    particles.push({x:r.tx,y:r.ty,vx:Math.cos(a)*v,vy:Math.sin(a)*v,life:.32+Math.random()*.22,t:0,r:2.0+Math.random()*1.4,color:s%2?'#ff4800':'#ffe055'});
   }
   O.rain.splice(i,1);
  }
 }

 // Only trigger NEW mortar cycles when Reaver has NO cannons, is alive, entered, and not in bare spinning phase!
 if(b.dead||b.enter||b._noHit||!av3NoCannons(b)||b._fb9Body){
  if(O.state==='charge'||O.state==='launch'){O.state='idle';O.t=0;}
  return;
 }
 O.t+=dt;
 if(O.state==='idle'){
  O.cd-=dt;
  if(O.cd<=0){
   O.state='charge';O.t=0;O.chargeDur=[1.55,1.30,1.08][lvl];
   av3Sound('laser_charge',.58,.8);
  }
 }else if(O.state==='charge'){
  // Crackling charge sparks popping out of both left & right circular reactor orbs!
  if(particles.length<550&&Math.random()<.55){
   for(const op of av3OrbPositions(b)){
    const a=Math.random()*TAU,rad=10+Math.random()*10;
    particles.push({x:op.x+Math.cos(a)*rad,y:op.y+Math.sin(a)*rad,vx:-Math.cos(a)*1.4,vy:-Math.sin(a)*1.4,life:.22,t:0,r:2.2,color:Math.random()<.5?'#ff2200':'#ffaa11'});
   }
  }
  if(O.t>=O.chargeDur){
   O.state='launch';O.t=0;O.launched=0;O.total=[3,4,5][lvl];O.nextShot=0;
  }
 }else if(O.state==='launch'){
  O.nextShot-=dt;
  if(O.nextShot<=0&&O.launched<O.total){
   const orbs=av3OrbPositions(b);
   const side=O.launched%2;
   const op=orbs[side];
   const vx=(side===0?-1:1)*(35+Math.random()*55);
   const vy=-(560+lvl*65+Math.random()*45);
   O.rising.push({x:op.x,y:op.y,vx,vy,t:0,idx:O.launched,phase:Math.random()*8});
   if(typeof spark==='function')spark(op.x,op.y,'#ff6600',6);
   (Audio.SFX.enemyFlameBolt||Audio.SFX.magmaOrb||Audio.SFX.expSmall)?.();
   O.launched++;
   O.nextShot=[.28,.23,.19][lvl];
  }
  if(O.launched>=O.total){
   O.state='idle';O.t=0;O.cd=[4.3,3.5,2.9][lvl];
  }
 }
}
function av3OrbMortarDrawUnder(b){
 const O=b?._av3Reaver?.orbMortar;if(!O||!O.rain.length)return;
 for(const r of O.rain){
  const u=clamp(r.t/r.dur,0,1);
  // Authentic in-game ground target retina warning (turns yellow -> flashing red right before detonation!)
  if(typeof groundTargetReticleDraw==='function')groundTargetReticleDraw(r.tx,r.ty,82,u,.92);
  // Shrinking dark impact shadow directly on the ground retina
  ctx.save();
  ctx.globalAlpha=0.18+u*0.36;
  ctx.fillStyle='#000000';
  const sr=lerp(24,10,u);
  ctx.beginPath();ctx.ellipse(r.tx,r.ty+4,sr,sr*.52,0,0,TAU);ctx.fill();
  ctx.restore();
 }
}
function av3OrbMortarDrawOver(b){
 const O=b?._av3Reaver?.orbMortar;if(!O)return;
 for(const m of O.rising){
  av3MagmaOrbDraw(m.x,m.y,30+Math.min(10,m.t*18),m.t,m.phase);
 }
 for(const r of O.rain){
  const u=clamp(r.t/r.dur,0,1);
  const cx=lerp(r.sx,r.tx,u),cy=lerp(r.sy,r.ty,u*u);
  const sz=lerp(30,48,u);
  av3MagmaOrbDraw(cx,cy,sz,r.t,r.phase);
 }
}
function av3MagmaOrbDraw(x,y,size,t,phase=0){
 if(!XART.rdy('av3_reaver_magma_orb'))return false;
 const im=XART.get('av3_reaver_magma_orb');
 const fw=Math.floor(im.width/8),fh=im.height;
 const f=Math.floor((t||0)*14+phase)%8;
 const s=size||32;
 ctx.save();
 ctx.translate(Math.round(x),Math.round(y));
 ctx.rotate((t||0)*7.8+phase*1.3);
 ctx.imageSmoothingEnabled=false;
 ctx.drawImage(im,f*fw,0,fw,fh,-s*.5,-s*.5,s,s);
 // Subtle live volcanic lava glow shimmer on top of the churning orb
 ctx.globalCompositeOperation='lighter';
 ctx.globalAlpha=0.22+0.14*(0.5+0.5*Math.sin((t||0)*16+phase));
 ctx.drawImage(im,f*fw,0,fw,fh,-s*.52,-s*.52,s*1.04,s*1.04);
 ctx.restore();
 return true;
}
function av3ShieldDownDraw(b){
 const M=b?._av3Reaver,F=M?.shieldDownFX;if(!F)return;
 if(!XART.rdy('av3_reaver_shield_break'))return;
 const im=XART.get('av3_reaver_shield_break');
 const u=clamp(F.t/F.dur,0,1);
 const f=clamp(Math.floor(u*8),0,7);
 const fw=Math.floor(im.width/8),fh=im.height;
 const x=b.x,y=(b._drawY??b.y)+6;
 // Scale expands naturally during blow-up (frames 2-4) then holds while deactivating sparks fizzle out!
 const blast=u<0.45?lerp(156,228,u/0.45):lerp(228,242,(u-0.45)/0.55);
 ctx.save();
 ctx.translate(x,y);
 ctx.imageSmoothingEnabled=false;
 ctx.globalAlpha=u>0.85?clamp(1-(u-0.85)/0.15,0,1):0.96;
 ctx.drawImage(im,f*fw,0,fw,fh,-blast*.5,-blast*.5,blast,blast);
 ctx.globalCompositeOperation='lighter';
 ctx.globalAlpha=u<0.55?0.78:clamp((1-u)/0.45*0.65,0,0.65);
 ctx.drawImage(im,f*fw,0,fw,fh,-blast*.5,-blast*.5,blast,blast);
 ctx.restore();
}
function av3PartDraw(b,p,q,alpha=1){const r=AV3_ART.parts[p.cell],im=XART.get('av3_reaver_parts');ctx.save();ctx.translate(q.x,q.y);ctx.rotate(q.a);ctx.imageSmoothingEnabled=false;ctx.globalAlpha*=alpha;
 ctx.drawImage(im,...r,-p.pivot[0]*q.w,-p.pivot[1]*q.h,q.w,q.h);
 const M=b?._av3Reaver,clk=M?.clock||0;
 const phase={core:0,nose:.7,wingL:1.4,wingR:1.4,gunL:2.3,gunR:2.3}[p.id]||0;
 // 1. ALWAYS-ON idle glow on ALL lava veins, glowing lights & circular reactor rings of EVERY separate modular piece!
 const lavaGlow=av3LavaGlowSprite(p.cell);
 if(lavaGlow){
  const idlePulse=0.30+0.42*(0.5+0.5*Math.sin(clk*4.8+phase));
  ctx.save();
  ctx.globalCompositeOperation='lighter';
  ctx.globalAlpha=alpha*idlePulse;
  ctx.drawImage(lavaGlow,-p.pivot[0]*q.w,-p.pivot[1]*q.h,q.w,q.h);
  ctx.restore();
 }
 // 1b. Core circular reactor orbs: rapidly alternate glowing RED / ORANGE / RED / ORANGE at all times,
 //     and RAPID-FLASH wildly when Reaver has no cannons and is charging/launching north magma mortars!
 if(p.id==='core'){
  const O=M?.orbMortar;
  const noGuns=av3NoCannons(b)&&!b._fb9Body;
  const charging=noGuns&&(O?.state==='charge'||O?.state==='launch');
  const chargeU=charging&&O.state==='charge'?clamp(O.t/Math.max(.1,O.chargeDur),0,1):charging?1:0;
  const freq=charging?(22+chargeU*32):(noGuns?24:15);
  const wave=Math.sin(clk*freq);
  const isRed=wave>=0;
  const orbSp=av3OrbGlowSprite(isRed?'red':'orange');
  if(orbSp){
   const inten=charging?(0.78+0.22*Math.abs(wave)):(noGuns?(0.68+0.32*Math.abs(wave)):(0.55+0.45*Math.abs(wave)));
   ctx.save();
   ctx.globalCompositeOperation='lighter';
   ctx.globalAlpha=alpha*inten;
   ctx.drawImage(orbSp,-p.pivot[0]*q.w,-p.pivot[1]*q.h,q.w,q.h);
   ctx.globalAlpha=alpha*inten*(charging?0.85:0.55);
   ctx.drawImage(orbSp,-p.pivot[0]*q.w-1,-p.pivot[1]*q.h,q.w,q.h);
   ctx.drawImage(orbSp,-p.pivot[0]*q.w+1,-p.pivot[1]*q.h,q.w,q.h);
   // White-hot peak flash right before launching magma balls north!
   if(charging&&Math.abs(wave)>0.72){
    const wSp=av3OrbGlowSprite('white');
    if(wSp){
     ctx.globalAlpha=alpha*(0.40+chargeU*0.55);
     ctx.drawImage(wSp,-p.pivot[0]*q.w,-p.pivot[1]*q.h,q.w,q.h);
    }
   }
   ctx.restore();
  }
 }
 // 2. Core shield overcharge (INNER molten surge + OUTER glowing rim) while shielded, smoothly FADING BACK to normal colors after SHIELD DOWN!
 const shPow=av3CoreLocked(b)?1:(M?.shieldPower||0);
 if(av3IsCenter(p.id)&&shPow>0.01){
  const cp=av3Part(b,'core');
  const ping=clamp(Math.max(p.armorPing||0,cp?.armorPing||0)/0.26,0,1);
  const pulse=0.52+0.48*(0.5+0.5*Math.sin(clk*7.2));
  if(lavaGlow){
   ctx.save();
   ctx.globalCompositeOperation='lighter';
   ctx.globalAlpha=alpha*shPow*Math.min(1.0,pulse*0.85+ping*0.40);
   ctx.drawImage(lavaGlow,-p.pivot[0]*q.w,-p.pivot[1]*q.h,q.w,q.h);
   ctx.globalAlpha=alpha*shPow*Math.min(0.75,pulse*0.46+ping*0.30);
   ctx.drawImage(lavaGlow,-p.pivot[0]*q.w-1,-p.pivot[1]*q.h,q.w,q.h);
   ctx.drawImage(lavaGlow,-p.pivot[0]*q.w+1,-p.pivot[1]*q.h,q.w,q.h);
   ctx.restore();
  }
  const outerRim=av3CoreOuterRimSprite(p.cell);
  if(outerRim){
   ctx.save();
   ctx.globalCompositeOperation='lighter';
   ctx.globalAlpha=alpha*shPow*Math.min(1.0,0.52+pulse*0.35+ping*0.45);
   ctx.drawImage(outerRim,-p.pivot[0]*q.w,-p.pivot[1]*q.h,q.w,q.h);
   ctx.globalAlpha=alpha*shPow*Math.min(0.65,0.28+pulse*0.20+ping*0.30);
   ctx.drawImage(outerRim,-p.pivot[0]*q.w-1,-p.pivot[1]*q.h,q.w,q.h);
   ctx.drawImage(outerRim,-p.pivot[0]*q.w+1,-p.pivot[1]*q.h,q.w,q.h);
   ctx.restore();
  }
  if(p.armorPing>0)p.armorPing=Math.max(0,p.armorPing-(_lastDt||1/60));
 }
 // True crisp white hit flash on every struck modular piece!
 if(p.flash>0){const key='av3-part-white-'+p.cell;let white=AV3.cells.get(key);if(!white){white=document.createElement('canvas');white.width=r[2];white.height=r[3];const g=white.getContext('2d');g.drawImage(im,...r,0,0,r[2],r[3]);g.globalCompositeOperation='source-in';g.fillStyle='#ffffff';g.fillRect(0,0,r[2],r[3]);AV3.cells.set(key,white);}ctx.globalAlpha*=Math.min(1.0,p.flash*8.0);ctx.drawImage(white,-p.pivot[0]*q.w,-p.pivot[1]*q.h,q.w,q.h);}
 ctx.restore();
}
shipBossDraw=function(b){if(!av3Reaver(b)||!XART.rdy('av3_reaver_parts'))return AV3_R.draw.apply(this,arguments);
 av3OrbMortarDrawUnder(b);
 if(b._l23Beam)l23BossBeamDraw(b);for(const id of ['wingL','wingR','core','gunL','gunR','nose']){const p=av3Part(b,id);if(!p.dead)av3PartDraw(b,p,av3PartPose(b,p));}
 for(const d of b._av3Reaver.debris)av3PartDraw(b,d.p,d.pose,1-d.t/1.2);
 av3OrbMortarDrawOver(b);
 av3ShieldDownDraw(b);
 er26Draw(b);shipBossMuzzleDraw(b);AV3.draws.reaver=(AV3.draws.reaver||0)+1;return true;
};

/* Existing tells and collision remain authoritative. Only live beams change. */
const AV3_L23=l23BossBeamDraw;
l23BossBeamDraw=function(b){const B=b?._l23Beam;if(!B||!B.released||!XART.rdy('av3_laser_beams'))return AV3_L23.apply(this,arguments);
 for(let i=0;i<B.slots.length;i++){if(!mr27CanFire(b,B.slots[i]))continue;const p=shipBossMount(b,B.slots[i]);av3Beam(ctx,p.x,p.y,B.angles[i],Math.max(VW,VH)*1.25,B.width,B.family==='inferno'?'fire':'ice',B.t,Math.min(1,(B.warm+B.active+B.retract-B.t)/Math.max(.01,B.retract)));}return true;
};
const AV3_FZT=fztBeamDraw;
fztBeamDraw=function(q){if(!av3Beam(ctx,q.x,q.y,q.a+Math.PI/2,q.len,q.width*2,'fire',q.clock??efxClock,1,true))return AV3_FZT.apply(this,arguments);};
const AV3_S8=s81003BeamsDraw;
s81003BeamsDraw=function(){if(!XART.rdy('av3_laser_beams'))return AV3_S8.apply(this,arguments);for(const q of S81003.beams)av3Beam(ctx,q.x,q.y,Math.atan2(q.ey-q.y,q.ex-q.x),Math.hypot(q.ex-q.x,q.ey-q.y),q.width,q.kind==='code'?'red':'void',q.t,Math.min(1,(q.dur-q.t)/.09));};
const AV3_TEMPEST=tempestJetBeamsDraw;
tempestJetBeamsDraw=function(p){if(!XART.rdy('av3_laser_beams'))return AV3_TEMPEST.apply(this,arguments);for(const q of p._tlv.beams){const end=tempestJetBeamEnd(q);if(q.active)av3Beam(ctx,q.x,q.y,q.ang,end.len,TLV_BEAM_HALF*TLV_S*2,'ice');else{combatWarningDraw(p,{x:q.x,y:q.y,ex:end.x,ey:end.y,progress:q.charge,width:TLV_BEAM_HALF*TLV_S+6,fieldOnly:true});if(q===p._tlv.beams[0])combatWarningDraw(p,{x:q.x,y:q.y,ex:end.x,ey:end.y,progress:q.charge,alertOnly:true});}}};
const AV3_HARRIER=chaosHarrierLaserDraw;
chaosHarrierLaserDraw=function(b){const q=b._chActiveLaser;if(!q)return;const p=chaosHarrierPoint(b,q.slot);if(!av3Beam(ctx,p.x,p.y,q.a,VH+120,q.width,'void'))return AV3_HARRIER.apply(this,arguments);};
const AV3_S9=s9aBeamDraw;
s9aBeamDraw=function(b){const B=b?._s9Beam;if(!B||B.t<(B.charge||S9_BEAM_CHARGE)||B.t>=(B.off||S9_BEAM_OFF)||!XART.rdy('av3_laser_beams'))return AV3_S9.apply(this,arguments);const D=S9_BEAM[b._ship],p=shipBossMount(b,'C');av3Beam(ctx,p.x,p.y,B.ang+Math.PI/2,VH-p.y+120,B.w||D.w,b._ship==='warpsentinel'?'void':'ice',B.t);};
const AV3_ORB=orbBeamsDraw;
orbBeamsDraw=function(){if(!XART.rdy('av3_laser_beams'))return AV3_ORB.apply(this,arguments);for(const b of orbBeams){if(b.t>=b.life+.12)continue;const fade=b.t>b.life?1-(b.t-b.life)/.12:1;av3Beam(ctx,b.x,b.y,Math.PI/2-b.ang,VH*1.2,b.w,b.col,b.t,fade);}};
const AV3_MUZ=wm26Draw;
wm26Draw=function(g,family,x,y,angle,progress,size,color){if(family==='laser'&&av3Muzzle(g,x,y,size||28,color||'ice',progress/18*3))return true;return AV3_MUZ.apply(this,arguments);};
const AV3_ROUND=roundLaserMuzzleDraw;
roundLaserMuzzleDraw=function(g,x,y,d,color,frame){return av3Muzzle(g,x,y,d,color,(frame||0)/18)||AV3_ROUND.apply(this,arguments);};

/* Event-based audio: no render-time playback and no per-bullet sound pileup. */
const AV3_WARNING=combatWarningTick;
combatWarningTick=function(owner,key,t,warm){if(owner){if(!owner._av3Warning)owner._av3Warning=new Map();const old=owner._av3Warning.get(key);if(t<=.08&&(old==null||t<old))av3Sound('target_acquire',.75,.5);if(owner._av3Warning.size>40)owner._av3Warning.clear();owner._av3Warning.set(key,t);}return AV3_WARNING.apply(this,arguments);};
const AV3_CODE_BREAK=cwdShatter,AV3_CODE_HIT=cwdImpact;
cwdShatter=function(){av3Sound('code_shatter');return AV3_CODE_BREAK.apply(this,arguments);};
cwdImpact=function(){av3Sound('impact_energy',.7,.12);return AV3_CODE_HIT.apply(this,arguments);};
const AV3_BEGIN=beginStage,AV3_UPDATE=updatePlay,AV3_STATE=setState;
function av3Stop(){AV3.loops.clear();if(typeof Snd==='undefined'||!Snd)return;for(const c of AV3_CUES){const k='av3_'+c;Snd.loopOff(k);Snd.stopCue(k);const L=Snd.loops?.[k];if(L){L.on=false;L.hold=0;L.lvl=0;L.playing=false;L.el.pause();}}}
beginStage=function(){av3Stop();AV3.seen=new WeakSet();AV3.last.clear();av3Warm();return AV3_BEGIN.apply(this,arguments);};
setState=function(s){if(s!==GS.PLAY)av3Stop();return AV3_STATE.apply(this,arguments);};
function av3ShotCue(q){const kind=String(q.kind||'')+' '+String(q._er26Art||'');if(/laser|beam|lance|rail/i.test(kind))return 'laser_release';if(/toxic|acid|spore|sludge/i.test(kind))return 'toxic_spit';if(/orb|plasma|void|alien|code|skull|spawn/i.test(kind))return 'alien_orb';return null;}
function av3HasBeam(b){return b&&!b.dead&&((b._l23Beam?.released&&b._l23Beam.t<b._l23Beam.warm+b._l23Beam.active)||(b._chActiveLaser)||(b._s9Beam&&b._s9Beam.t>=(b._s9Beam.charge||S9_BEAM_CHARGE)&&b._s9Beam.t<(b._s9Beam.off||S9_BEAM_OFF))||b._jc?.beamActive||b._fz?.beams?.some(q=>q.kind!=='flame')||b._tlv?.beams?.some(q=>q.active)||b._bomber?.mode==='beam');}
function av3AudioTick(dt){AV3.clock+=Math.max(0,dt);AV3.loops.clear();
 if(state!==GS.PLAY)return;
 let living=false;for(const seat of seatList())withSeat(seat,()=>{if(!player.dead){living=true;if(player._av3ColeUntil>AV3.clock&&colePilot()&&run.weapon===0)av3Loop(player._av3ColeTier>=7?'cole_laser7':'cole_laser6',.72);}});
 if(!living||h3Locked())return;
 if(run.stage===2&&wfx?.fseq?.wave&&!bossActive)av3Loop('firewall_burn',.66);
 for(const q of eBullets){if(AV3.seen.has(q))continue;AV3.seen.add(q);if(run.stage>=6||q._boss){const c=av3ShotCue(q);if(c)av3Sound(c,.74,c==='firewall_launch'?.45:.16);}}
 for(const b of [boss,subBoss,...(boss?._tempestDuo?.ships||[]),...(subBoss?._tempestDuo?.ships||[])]){if(!b||b.dead)continue;if(av3HasBeam(b)||[b._whv?.beam,b._whv?.beam2].some(q=>q&&q.t>=q.warn&&q.t<q.warn+q.fire)||b._hammer?.state==='mega_beam'||b._cnBeamFrame!=null||b.beam&&b.beam.t>=b.beam.tel&&b.beam.t<b.beam.tel+b.beam.dur)av3Loop('laser_burn',.68);
  const mode=b._s7mod?.mode||b._r30?.mode||b._chState||b._s7warden?.mode||'';
  if(mode!==b._av3Mode){if(/teleport|warpout|vanish/.test(mode))av3Sound('teleport_out');else if(/warpin|appear|material/.test(mode))av3Sound('teleport_in');else if(/orbit|gravity/.test(mode))av3Sound('gravity_pulse');b._av3Mode=mode;}}
 if(S81003.beams.length||orbBeams.length)av3Loop('laser_burn',.65);
 for(const e of enemies){if(e.dead)continue;const phase=e._mm1003?.phase||e._mutator?.phase||e._s8megaState||'';if(phase!==e._av3Phase){if(phase==='dash')av3Sound('claw_lunge',.85,.23);e._av3Phase=phase;}}
}
updatePlay=function(dt){AV3.clock+=Math.max(0,dt);const r=AV3_UPDATE.apply(this,arguments);av3AudioTick(0);if(typeof Snd!=='undefined'&&Snd)for(const c of ['laser_burn','cole_laser6','cole_laser7','firewall_burn'])if(!AV3.loops.has(c))Snd.loopOff('av3_'+c);return r;};

function av3PartOpaque(p,u,v){
 const key='mask-'+p.cell;let mask=AV3.cells.get(key);const r=AV3_ART.parts[p.cell];
 if(!mask){if(!XART.rdy('av3_reaver_parts'))return u>.2&&u<.8;const c=document.createElement('canvas');c.width=r[2];c.height=r[3];const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(XART.get('av3_reaver_parts'),...r,0,0,r[2],r[3]);mask=g.getImageData(0,0,r[2],r[3]).data;AV3.cells.set(key,mask);}
 return mask[(Math.floor(v*r[3])*r[2]+Math.floor(u*r[2]))*4+3]>90;
}
const AV3_DREAD=drawDreadBeam,AV3_JUNGLE=jungleCruiserDrawUnder,AV3_SIEGE=siegeBomberBeamDraw;
drawDreadBeam=function(b){const B=b?.beam;if(!B||b.dead||B.t<B.tel||B.t>=B.tel+B.dur)return AV3_DREAD.apply(this,arguments);const y=(b._drawY||b.y)+(b._drawH||b.h)*.28;if(!av3Beam(ctx,B.x,y,Math.PI/2,VH-y,52,'fire'))return AV3_DREAD.apply(this,arguments);};
jungleCruiserDrawUnder=function(b){if(!b?._jc?.beamActive||!XART.rdy('av3_laser_beams'))return AV3_JUNGLE.apply(this,arguments);const J=b._jc,frost=b._ship==='frostcruiser';
 if(frost){s3FrostOrbDraw(b);ctx.save();ctx.fillStyle='rgba(1,5,13,.48)';ctx.fillRect(camLeftX()-8,viewTopY()-8,viewW()+16,viewH()+16);ctx.restore();}
 const p=shipBossMount(b,'C');av3Beam(ctx,p.x,p.y,Math.PI/2+(J.beamAng||0),VH*1.55,frost?FROST_BEAM_WIDTH:42,frost?'ice':'toxic',J.t);
};
siegeBomberBeamDraw=function(b){if(b.dead)return;if(b._bomber.mode!=='beam'||!XART.rdy('av3_laser_beams'))return AV3_SIEGE.apply(this,arguments);for(const p of siegeBomberParts(b).filter(p=>p.id.startsWith('laser'))){if(b._bomber.parts.find(q=>q.id===p.id).hp<=0)continue;const y=p.y+p.h*.46;av3Beam(ctx,p.x,y,Math.PI/2,VH-y+25,54,b._bomber.space?'ice':'fire',b._bomber.clock);if(typeof d27MuzzleDraw==='function')d27MuzzleDraw(ctx,'laser',p.x,y,Math.PI/2,(b._bomber.clock*13)%1,38);}};
const AV3_CHROMIUM=hammerChromiumDraw;
hammerChromiumDraw=function(x,y,bottom,width,t,dur){return av3Beam(ctx,x,y,bottom<y?-Math.PI/2:Math.PI/2,Math.abs(bottom-y),hammerChromiumWidth(t,dur,width),'ice',t)||AV3_CHROMIUM.apply(this,arguments);};
const AV3_EYE=fztEyeMuzzleDraw;
fztEyeMuzzleDraw=function(q){if(!av3Muzzle(ctx,q.x,q.y,34*FZT_S,'fire'))return AV3_EYE.apply(this,arguments);};
function av3Bolt(b,color){const a=Math.atan2(b.vy,b.vx),len=b.h||32;return av3Beam(ctx,b.x-Math.cos(a)*len/2,b.y-Math.sin(a)*len/2,a,len,b.w||8,color,b.t||0,1,false);}
const AV3_HAMMER_BOLT=hammerLaserDraw,AV3_FROST_BOLT=frostNoseLaserDraw,AV3_PROJECTILE=drawCombatFinalProjectile;
hammerLaserDraw=function(b){if(!av3Bolt(b,'ice'))return AV3_HAMMER_BOLT.apply(this,arguments);};
frostNoseLaserDraw=function(b){if(!av3Bolt(b,'ice'))return AV3_FROST_BOLT.apply(this,arguments);};
drawCombatFinalProjectile=function(b){if(['s7laser','eglaser','greenlaser'].includes(b?.kind)&&av3Bolt(b,['s7laser','greenlaser'].includes(b.kind)?'toxic':'ice'))return true;return AV3_PROJECTILE.apply(this,arguments);};

// Cole's VI/VII sound follows actual volley creation, including co-op and short
// taps. It cannot keep playing merely because an old projectile is still alive.
const AV3_TRI=coleTrident,AV3_MG=Audio.SFX.machineGun,AV3_FUSE=coleFuseRelease;
coleTrident=function(lv){const r=AV3_TRI.apply(this,arguments);player._av3ColeUntil=AV3.clock+.16;player._av3ColeTier=lv;av3Loop(lv>=7?'cole_laser7':'cole_laser6',.72);return r;};
Audio.SFX.machineGun=function(){if(colePilot()&&run.weapon===0&&run.wlevel>=6)return;return AV3_MG?.apply(this,arguments);};
coleFuseRelease=function(){const old=Audio.SFX.lzStack;Audio.SFX.lzStack=()=>av3Sound('fusion_cannon',1,.25);try{return AV3_FUSE.apply(this,arguments);}finally{Audio.SFX.lzStack=old;}};
const AV3_HIT_ENEMY=hitEnemy,AV3_HIT_BOSS=hitBoss,AV3_PART_HIT=mm1003PartHit;
function av3Impact(e){return e?._mutator1003||e?._r30?'impact_flesh':e?._s7mod||e?._hd1003?'impact_energy':'impact_metal';}
hitEnemy=function(e){const hp=e?.hp,r=AV3_HIT_ENEMY.apply(this,arguments);if(run.stage>=6&&run.stage<=8&&e?.hp<hp)av3Sound(av3Impact(e),.62,.12);return r;};
hitBoss=function(){const b=boss,hp=b?.hp,r=AV3_HIT_BOSS.apply(this,arguments);if(b?.hp<hp)av3Sound(av3Impact(b),.7,.12);return r;};
const AV3_HIT_MINI=hitSubBoss;
hitSubBoss=function(){const b=subBoss,hp=b?.hp,r=AV3_HIT_MINI.apply(this,arguments);if(b?.hp<hp&&!av3Reaver(b))av3Sound(av3Impact(b),.7,.12);return r;};
mm1003PartHit=function(e,p){const alive=!p.dead,r=AV3_PART_HIT.apply(this,arguments);if(r)av3Sound('impact_metal',.65,.12);if(alive&&p.dead)av3Sound('module_break',.8,.18);return r;};
const AV3_KNIGHT=s81003KnightEnter,AV3_ATTACK=r30AttackTick;
s81003KnightEnter=function(b,phase){
 const sound=r30Sound;r30Sound=function(k){if(k==='teleportIn'&&phase==='out')return av3Sound('teleport_out');if(k==='combatModule0927'&&['slash','sweep'].includes(phase))return av3Sound('claw_lunge',.8);return sound.apply(this,arguments);};
 try{return AV3_KNIGHT.apply(this,arguments);}finally{r30Sound=sound;}
};
// The cruiser used the player's sustained-laser bus. Give it its own bed;
// its shared active-beam scan refreshes and releases that bed every tick.
jungleCruiserBeamAudio=function(b,on){const J=b?._jc;if(!J)return;if(on&&!J.beamSound){J.beamSound=true;av3Sound('laser_release',.85);}else if(!on)J.beamSound=false;};
const AV3_STORM_TICK=s6StormTick;
s6StormTick=function(e,dt){const phase=e._phase,act=e._s6Act,fired=act?.fired,r=AV3_STORM_TICK.apply(this,arguments);if(e._s6storm==='s6turbine'&&act&&!fired&&act.fired)av3Sound('gravity_pulse',.68,.4);if(e._s6storm==='s6cyclone'&&e._phase==='charge'&&phase!=='charge')Audio.SFX.jetDash?.();return r;};
r30AttackTick=function(b,dt){const P=b?._r30?.attack,started=P?.started,r=AV3_ATTACK.apply(this,arguments);if(P&&!started&&P.started&&['gravity','turbines','orbit','iceOrbit'].includes(P.type))av3Sound('gravity_pulse',.9,.6);return r;};
av3Warm();

// Warhive's deployed nozzle uses its own flared collision envelope. Preserve
// that taper and its opening/closing timing around the shared generated beam.
const AV3_WHV=whvDrawShots;
whvDrawShots=function(b){
 if(!XART.rdy('av3_laser_beams'))return AV3_WHV.apply(this,arguments);
 const W=b._whv,beams=[W.beam,W.beam2];W.beam=W.beam2=null;
 try{AV3_WHV.apply(this,arguments);}finally{W.beam=beams[0];W.beam2=beams[1];}
 for(const B of beams){if(!B||W.parts[B.side].dead)continue;const G=s67WhvBeamShape(b,B);
  if(B.t<B.warn){combatWarningDraw(b,{x:G.x,y:G.y,ex:G.x,ey:G.bottom,progress:B.t/B.warn,width:B.w});continue;}
  if(!G.open)continue;ctx.save();ctx.beginPath();
  for(let y=0;y<=G.flare;y+=2){const x=G.x-s67WhvBeamHalf(G,G.y+y)*1.35;y?ctx.lineTo(x,G.y+y):ctx.moveTo(x,G.y+y);}
  ctx.lineTo(G.x-G.w*.675,G.bottom);ctx.lineTo(G.x+G.w*.675,G.bottom);
  for(let y=G.flare;y>=0;y-=2)ctx.lineTo(G.x+s67WhvBeamHalf(G,G.y+y)*1.35,G.y+y);
  ctx.closePath();ctx.clip();av3Beam(ctx,G.x,G.y,Math.PI/2,G.bottom-G.y,G.w,'ice',b.t||0,1,false);ctx.restore();av3Muzzle(ctx,G.x,G.y,Math.max(22,G.w*1.7),'ice',b.t||0);
 }
};
