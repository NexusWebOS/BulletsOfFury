"use strict";
/* Stage 3 Autonomous Ice Drone & Cryo Elite Overhaul (Master Ruleset Compliant):
   - Zero stacking (strict lane separation + large-hull cap of 2 simultaneous)
   - Distinct robotic/geometric Ice Drone archetypes:
     * sharddart      : Angular vector hunter drones (micro-dash + cyan optic flash + high-contrast Frost Needles)
     * cryoeye        : Orbital Cryo Optic Sentinel (alternating + / x Cryo Cross Lasers + Shattering Frost Orbs)
     * glaciercarrier : Glacier Drone Tender Elite (cyan elite HP bar, ventral cryo-bay scaling-out micro-drones, retina Frost Orbs)
     * ac10icejet     : Cryo Striker Ace Elite (cyan elite HP bar, incoming-fire sidestep evasion, retina Frost Orb + dive slash)
     * s3interceptor  : Diamond Cryo Fighter squadron (clean top-down diamond break + Frost Orbs)
     * s3mine         : Cryo Shatter Minelayer (shootable mines that shatter into 4-way Frost Shard crosses)
     * frostbite      : Stage 3 Arsenal Mini Elite (cyan elite HP bar + shattering Frost Orb bursts)
   - Zero-Gen Living Cryo Pixel Glow on ALL Stage 3 units
   - Clean boss/miniboss gate: suppresses stray ground turrets & peels lingering drones when Frost Cruiser / Cryo Spear arrive. */

const I31={base:{spawn:spawnEnemy,ice:s3IceTick,draw:drawEnemy,entry:enemyEntrySweep,route:eb11OwnsRoute,aiEnd:ai27End,
 turret:modularGroundTurretTick,shot:drawCombatFinalProjectile,intercept:enemyOrdnanceCanIntercept,element:enemyOrdnanceElement,
 effects:updateEffects,flashes:drawNavalFlashes,load:stageLoadBegin,begin:beginStage,kill:killEnemy,earlyShot:ovSonicProjectileDraw,play:updatePlay},
 events:[],fx:[],shatters:[],glowCache:new Map(),serial:0,
 models:{sharddart:'shard',cryoeye:'eye',glaciercarrier:'carrier',s3interceptor:'interceptor',ac10icejet:'interceptor',s3mine:'mine'}};

const I31_LARGE=new Set(['carrier','eye','mine']);
const I31_HQ_ASSETS={
 i31_hq_frost_needle:'assets/game/levels/stage_03/projectiles/hq_cryo/frost_needle_strip.png',
 i31_hq_frost_pellet:'assets/game/levels/stage_03/projectiles/hq_cryo/frost_pellet_strip.png',
 i31_hq_frost_orb:'assets/game/levels/stage_03/projectiles/hq_cryo/frost_orb_strip.png',
 i31_hq_blizzard_ball:'assets/game/levels/stage_03/projectiles/hq_cryo/blizzard_ball_strip.png',
 i31_rime_rack_empty:'assets/game/levels/stage_03/boss/hq_rime/missile_rack_empty.png',
 i31_rime_rack_reloading:'assets/game/levels/stage_03/boss/hq_rime/missile_rack_reloading.png',
 i31_rime_rack_loaded:'assets/game/levels/stage_03/boss/hq_rime/missile_rack_loaded.png',
 i31_rime_cryo_missile:'assets/game/levels/stage_03/boss/hq_rime/cryo_missile.png',
 i31_rime_laser_muzzle:'assets/game/levels/stage_03/boss/hq_rime/cryo_laser_muzzle_strip.png',
 i31_rime_mg_muzzle:'assets/game/levels/stage_03/boss/hq_rime/cryo_mg_muzzle_strip.png',
 i31_rime_rocket_muzzle:'assets/game/levels/stage_03/boss/hq_rime/cryo_rocket_muzzle_strip.png',
 i31_rime_shoulder_orb:'assets/game/levels/stage_03/boss/hq_rime/cryo_shoulder_orb_strip.png',
 i31_rime_ice_beam:'assets/game/levels/stage_03/boss/hq_rime/cryo_ice_beam_strip.png',
 i31_rime_ice_laser_bolt:'assets/game/levels/stage_03/boss/hq_rime/cryo_ice_laser_bolt_strip.png',
 i31_rime_swirl_muzzle:'assets/game/levels/stage_03/boss/hq_rime/cryo_swirl_muzzle_strip.png',
 i31_rime_swirl_beam:'assets/game/levels/stage_03/boss/hq_rime/cryo_swirl_beam_strip.png',
 i31_rime_subzero_shield:'assets/game/levels/stage_03/boss/hq_rime/cryo_subzero_shield_strip.png',
 i31_ice_ram_lane_fov:'assets/game/levels/stage_03/boss/hq_rime/ice_ram_lane_fov.png',
 i31_ice_escape_arrow:'assets/game/levels/stage_03/boss/hq_rime/ice_escape_arrow.png'
};
for(const B of Object.values(I31_ART.banks))XART._src[B.key]=B.path;
for(const [k,p] of Object.entries(I31_HQ_ASSETS))XART._src[k]=p;
const I31_ISLAND=Uint8Array.from(atob(I31_ART.islands.bits),c=>c.charCodeAt(0));

function i31Rank(){return diffKey==='furious'||diffKey==='insanity'?2:diffKey==='hard'?1:0;}
function i31Log(e,event,more={}){I31.events.push({id:e?._i31?.id,type:e?.type,event,t:efxClock,...more});if(I31.events.length>800)I31.events.shift();}
function i31Live(e){return !!e&&!e.dead&&e.hp>0&&e._dyingT==null;}
function i31M(e){return I31_ART.models[e._i31.model];}
function i31Size(e){const sc=(e._i31&&e._i31.scale)||1;return Math.max(e.w,e.h)*sc*160/140;}
function i31Head(e){const A=e._i31;if(A.model==='shard'||A.model==='interceptor')return Math.PI/2;return Math.PI/2+s1aDir(A.head,8)*TAU/8;}
function i31BossQuiet(){return !!(bossActive||subBossActive||warnKind==='boss'||warnKind==='sub');}

// Zero-Gen Living Cryo Pixel Glow: extracts luminous cyan/ice-blue/white emissive reactor pixels from any Stage 3 sprite sheet!
function i31GlowSheet(key){
 if(I31.glowCache.has(key))return I31.glowCache.get(key);
 if(!XART.rdy(key))return null;
 const src=XART.get(key),w=src.naturalWidth||src.width,h=src.naturalHeight||src.height;
 if(!w||!h)return null;
 const cv=document.createElement('canvas');cv.width=w;cv.height=h;
 const g=cv.getContext('2d');g.drawImage(src,0,0);
 try{
  const id=g.getImageData(0,0,w,h),d=id.data;
  for(let i=0;i<d.length;i+=4){
   if(d[i+3]<30){d[i+3]=0;continue;}
   const r=d[i],gr=d[i+1],b=d[i+2];
   // Luminous cyan / ice-blue reactors, optic cores, frost crystal highlights & vents
   const cryoHot=(b>150&&gr>120&&(b-r>28||gr-r>22))||(b>215&&gr>215&&r>180);
   if(cryoHot){
    const boost=clamp(((b+gr)*0.5-110)/145,0.35,1.0);
    d[i]=Math.min(255,Math.round(r*0.55+40*boost));
    d[i+1]=Math.min(255,Math.round(gr*0.95+55*boost));
    d[i+2]=255;
    d[i+3]=Math.round(d[i+3]*boost);
   }else{
    d[i+3]=0;
   }
  }
  g.putImageData(id,0,0);
  I31.glowCache.set(key,cv);
  return cv;
 }catch(_e){I31.glowCache.set(key,null);return null;}
}

function i31Blit(B,f,a,x,y,size,tint=null,alpha=1){
 if(!B)return false;
 const c=B.cell,d=s1aDir(a,B.dirs),cols=B.cols||B.dirs,col=d%cols,row=Math.min(B.frames-1,f|0)*(B.dirRows||1)+Math.floor(d/cols);
 const cell=!tint&&v31PageCell(B,col,row);
 if(!cell&&!XART.rdy(B.key))return false;
 const [im,sx,sy]=cell||[tint?xartTint(B.key,tint,1):XART.get(B.key),col*c,row*c];
 const ga=ctx.globalAlpha,sm=ctx.imageSmoothingEnabled;ctx.globalAlpha=ga*alpha;ctx.imageSmoothingEnabled=false;
 try{ctx.drawImage(im,sx,sy,c,c,x-size/2,y-size/2,size,size);}finally{ctx.globalAlpha=ga;ctx.imageSmoothingEnabled=sm;}return true;
}

function i31BlitGlow(B,f,a,x,y,size,alpha){
 if(!B||alpha<=0.02)return;
 const gm=i31GlowSheet(B.key);if(!gm)return;
 const c=B.cell,d=s1aDir(a,B.dirs),cols=B.cols||B.dirs,col=d%cols,row=Math.min(B.frames-1,f|0)*(B.dirRows||1)+Math.floor(d/cols);
 ctx.save();ctx.globalCompositeOperation='lighter';ctx.globalAlpha=clamp(alpha,0,1);ctx.imageSmoothingEnabled=false;
 ctx.drawImage(gm,col*c,row*c,c,c,x-size/2,y-size/2,size,size);
 ctx.restore();
}

function i31Point(e,p){const a=i31Head(e)-Math.PI/2,c=Math.cos(a),s=Math.sin(a),k=i31Size(e)/160,x=(p[0]-80)*k,y=(p[1]-80)*k;
 return{x:e.x+x*c-y*s,y:e.y+x*s+y*c,angle:a+Math.PI/2};}
function i31Gun(e,n=0){const M=i31M(e),d=s1aDir(i31Head(e),8),p=M.gunPoses?.[d]?.[n];
 if(p){const k=i31Size(e)/160;return{x:e.x+(p[0]-80)*k,y:e.y+(p[1]-80)*k,angle:i31Head(e)};}return i31Point(e,M.guns[n%M.guns.length]);}
function i31Flash(e,p,size=26){I31.fx.push({owner:e,p:{...p},anchor:{x:e.x,y:e.y},t:0,life:.13,size});}
function i31CryoWake(e,color='#55eeff'){
 if(typeof spark==='function'){
  const a=(e._i31?.head??Math.PI/2)+Math.PI;
  spark(e.x+Math.cos(a)*(e.w*0.35)+(Math.random()-.5)*10,e.y+Math.sin(a)*(e.h*0.35)+(Math.random()-.5)*10,color,2);
 }
}

// Frost Orb Shatter Burst (Master Ruleset Stage 3 Elemental Orb Signature!)
function i31ShatterFrostOrb(x,y,count=6,spd=3.15,rotOff=0){
 I31.shatters.push({x,y,t:0,life:0.34,r:34});
 if(typeof spark==='function'){
  for(let k=0;k<8;k++)spark(x+(Math.random()-.5)*14,y+(Math.random()-.5)*14,k%2?'#88f8ff':'#ffffff',2);
 }
 (Audio.SFX.iceBreak||Audio.SFX.expSmall)?.();
 for(let k=0;k<count;k++){
  const a=rotOff+k*(TAU/count);
  eBullets.push({
   x,y,vx:Math.cos(a)*spd,vy:Math.sin(a)*spd,w:8,h:8,dmg:1,t:0,kind:'s3tracer',
   _i31Kind:'frost_pellet',_bf22Theme:'i31_hq',_noArsenal:true,_weaponProof:true,_shootable:false,_energyOrdnance:true
  });
 }
}

function i31Shot(e,p,kind='slug',silent=false,speed=4.6,extra={}){
 const mine=kind==='mine',sonic=kind==='sonic',orb=kind==='orb',pellet=kind==='frost_pellet';
 const b=eShootT(p.x,p.y,p.angle,mine?.12:sonic?3.0:orb?(speed||2.75):speed,mine?'s3mortar':sonic?'rzbSonic':'s3tracer',{
  owner:e,noMuzzle:true,silent:true,w:orb?18:mine?20:sonic?22:pellet?8:9,h:orb?18:mine?20:sonic?14:pellet?8:16
 });
 if(!b||b.dead||b._ai27Held)return b;
 b._i31Kind=kind;b._i31Owner=e;b._bf22Theme='i31_hq';b._noArsenal=true;
 b._weaponProof=!(mine||orb);b._shootable=(mine||orb);b._energyOrdnance=true;b.homing=false;
 if(mine){b.vx=b.vy=0;b.life=4.4;b.hp=3;b._i31MineBurst={t:0,at:4.0};}
 if(orb){
  b.hp=2;b._frostPhase=Math.random()*8;
  if(extra.shatterAt){b._i31FrostSplit={t:0,at:extra.shatterAt,n:extra.shatterN||6,spd:extra.shatterSpd||3.0};}
 }
 if(!silent){
  if(orb)s3ThermoSound('enemyIceBolt','enemyMachineGunHeavy');
  else if(sonic)stageRevisionCue(e,'razorbackPressure',.12);
  else (mine?Audio.SFX.bombDrop:kind==='laser'?Audio.SFX.enemyHeavyLaser:Audio.SFX.enemyMachineGunHeavy)?.();
 }
 if(!orb||!silent)i31Flash(e,p,mine?30:sonic?36:orb?34:24);
 if(e._i31)e._i31.lastShot=e._i31.age;
 i31Log(e,'shot',{kind,x:p.x,y:p.y,a:p.angle});
 return b;
}

enemyOrdnanceCanIntercept=function(b){if(b&&(b._rd19LaserBolt||b._i31Kind==='rime_ice_laser_bolt'||b._beam))return false;return b?._i31Kind?(b._i31Kind==='mine'||b._i31Kind==='orb'||b._i31Kind==='blizzard_ball'||b._i31Kind==='rime_cryo_missile'):I31.base.intercept.apply(this,arguments);};
enemyOrdnanceElement=function(b){return b?._i31Kind?((b._i31Kind==='mine'||b._i31Kind==='orb'||b._i31Kind==='blizzard_ball'||b._i31Kind==='rime_cryo_missile')?'ice':null):I31.base.element.apply(this,arguments);};

function i31IslandAt(x,y){const M=I31_ART.islands,gx=Math.floor(x/M.cell),gy=Math.floor(y/M.cell),n=gy*M.gw+gx;
 return gx>=0&&gx<M.gw&&gy>=0&&gy<M.gh&&!!(I31_ISLAND[n>>3]&(1<<(7-(n&7))));}
function i31Legal(e,x,y){const r=e.w*.64,sy=levelSrcY()+y;return[-1,-.5,0,.5,1].every(a=>[-1,-.5,0,.5,1].every(b=>i31IslandAt(x+a*r,sy+b*r)));}
function i31Place(e){const born=e.y,prefer=e.x;for(let row=0;row<=960;row+=8){const y=born-row;for(let d=0;d<worldWidth();d+=8)for(const side of d?[-1,1]:[1]){
 const x=clamp(prefer+d*side,38,worldWidth()-38);if(i31Legal(e,x,y)){e.x=x;e.y=y;e._fixedX=x;e._lvlY=levelSrcY()+y;return true;}}}return false;}

// Strict anti-stacking lane separation for ALL active Stage 3 ice drones & fighters!
function i31SeparateAir(e,dt){
 const A=e._i31;if(!A||A.phase==='exit'||A.diamond!=null||(A.scale||1)<0.85)return;
 const minDist=Math.max(66,(e.w||64)*0.96);
 let pushX=0,pushY=0;
 for(const o of enemies){
  if(!o||o===e||o.dead||o._dyingT!=null||!o._i31||o._i31.diamond!=null)continue;
  const dx=e.x-o.x,dy=e.y-o.y,d=Math.hypot(dx,dy);
  if(d>0.5&&d<minDist){const f=(minDist-d)/minDist;pushX+=(dx/d)*f*145;pushY+=(dy/d)*f*72;}
  else if(d<=0.5){pushX+=(A.id%2?1:-1)*75;}
 }
 if(pushX||pushY){
  const L=camLeftX()+40,R=camRightX()-40,top=typeof viewTopY==='function'?viewTopY()-55:PLAY.y-55;
  e.x=clamp(e.x+pushX*dt,L,R);
  e.y=clamp(e.y+pushY*dt,top,VH-45);
 }
}

spawnEnemy=function(type,x,y,opt={}){
 // Cap Stage 3 large ice hulls (carrier/eye/mine) to max 2 simultaneous on screen — ZERO giant drone pileups!
 if(run.stage===3&&!opt._i31BayLaunch){
  if(i31BossQuiet()&&!opt._forceBossEscort)return null;
  const wantModel=I31.models[type];
  if(wantModel&&I31_LARGE.has(wantModel)){
   const activeLarge=enemies.filter(o=>o&&!o.dead&&o._dyingT==null&&o._i31&&I31_LARGE.has(o._i31.model)).length;
   if(activeLarge>=2){
    const activeSmall=enemies.filter(o=>o&&!o.dead&&o._dyingT==null&&o._i31&&!I31_LARGE.has(o._i31.model)).length;
    if(activeSmall>=5)return null;
    type='sharddart';
   }
  }
 }
 const e=I31.base.spawn.apply(this,arguments);
 if(!e||run.stage!==3)return e;
 if(e._modTurret&&['laser','sonic'].includes(e._modTurret.weapon)){
  if(i31BossQuiet()){e.dead=true;e.dropOk=false;return null;}
  e._i31Turret=true;e._i31Ground={phase:'wait',t:0,cd:.75};e._drawW=e._drawH=e.w*1.27;
  if(!i31Place(e)){e.dead=true;e.dropOk=false;return null;}
  i31Log(e,'island-fixture',{x:e.x,y:e.y});return e;
 }
 const model=I31.models[type];if(!model)return e;
 const dims={shard:[50,60],interceptor:type==='ac10icejet'?[102,90]:[84,78],carrier:[100,96],eye:[100,100],mine:[104,94]}[model];
 e.w=dims[0];e.h=dims[1];e._drawW=e.w;e._drawH=e.h;e._noSep=true;e._frFlight=false;e.pattern='s3ice';e._s3ice=type;
 e.shoots=e.armed=false;e.fireCd=999;e.fk=null;e.spin=0;
 const r=i31Rank();
 const hpTable={
  shard:opt._i31Micro?[2,3,3]:[3,4,5],
  interceptor:type==='ac10icejet'?[18,24,30]:[5,6,8],
  carrier:[24,32,40],
  eye:[10,13,16],
  mine:[9,12,15]
 };
 const tuned=hpTable[model]?.[r];
 if(tuned){e.hp=tuned;e.maxhp=e._maxhp=tuned;}
 const isElite=(model==='carrier'||type==='ac10icejet');
 for(const k of ['_dr','_cn','_ai','_af10Jet','_ac10Ram','_entry','_s3Act','_biomePlate','_jetManeuver','_ep13','_esh'])delete e[k];
 const L=camLeftX()+52,R=camRightX()-52;
 const homeX=clamp(x,L,R);
 const homeY=model==='eye'?PLAY.y+118+((I31.serial%2)*38):model==='carrier'?PLAY.y+108:PLAY.y+128;
 e._i31={
  id:++I31.serial,model,isElite,phase:opt._i31BayLaunch?'bay_launch':'entry',
  age:0,t:0,head:Math.PI/2,side:homeX<(L+R)*0.5?1:-1,homeX,homeY,
  cd:model==='shard'?0.48:0.65,round:0,cycles:0,beams:[],
  sourceAI:opt.ai?.kind||'curve',diamond:opt._i31Diamond,diveX:opt._i31DiveLane,
  scale:opt._i31BayLaunch?0.32:1.0,launchT:0,bayDir:opt._i31BayDir||1,
  micro:!!opt._i31Micro,bayFlash:0,evCd:0,evT:0,evDir:1
 };
 if(opt._i31BayLaunch)e._noHit=true;
 if(type==='ac10icejet')e._v31KeepOffscreen=true;
 i31Log(e,'spawn',{model,hp:e.hp,isElite});return e;
};

enemyEntrySweep=function(e){if(e?._i31)return;return I31.base.entry.apply(this,arguments);};
eb11OwnsRoute=function(e){return !!e?._i31||I31.base.route.apply(this,arguments);};
ai27End=function(e,old){if(e?._i31&&e._ai27)e._ai27.dx=0;return I31.base.aiEnd.apply(this,arguments);};
function i31Mode(e,phase){e._i31.phase=phase;e._i31.t=0;e._i31.round=0;e._i31.cd=0;i31Log(e,phase);}
function i31Fly(e,tx,ty,speed,turn,dt){const A=e._i31,want=Math.atan2(ty-e.y,tx-e.x);A.head+=clamp(s1aAngle(want-A.head),-turn*dt,turn*dt);
 const old={x:e.x,y:e.y};e.x+=Math.cos(A.head)*speed*dt;e.y+=Math.sin(A.head)*speed*dt;e.vx=(e.x-old.x)/Math.max(dt,.001)/60;e.vy=(e.y-old.y)/Math.max(dt,.001)/60;}

// Clean 4-ship Cryo Diamond formation + flanking Ace Striker
const I31_DIAMOND=[
 {x:0,y:96,drift:42},{x:-96,y:0,drift:-54},
 {x:96,y:0,drift:54},{x:0,y:-96,drift:-42}
];
const I31_PRESSURE={
 easy:{orbs:1,speed:2.35,volleys:1,dive:300,warning:.74,bursts:2},
 normal:{orbs:2,speed:2.55,volleys:1,dive:340,warning:.64,bursts:2},
 hard:{orbs:2,speed:2.75,volleys:2,dive:375,warning:.56,bursts:3},
 furious:{orbs:3,speed:2.95,volleys:2,dive:410,warning:.48,bursts:3}
};
function i31Pressure(){return I31_PRESSURE[diffKey==='insanity'?'furious':diffKey]||I31_PRESSURE.normal;}
function i31DiamondWave({type,dive}){
 const center=(camLeftX()+camRightX())/2,top=viewTopY();
 I31_DIAMOND.forEach((slot,i)=>spawnEnemy(type,center+slot.x,top-168+slot.y,{_i31Diamond:i}));
 aiDelay(1.65,()=>{
  if(run.stage!==3||i31BossQuiet())return;
  const lane=camRightX()-68;
  spawnEnemy(dive,lane,viewTopY()-110,{_i31DiveLane:lane});
 });
}

function i31DiamondTick(e,dt){
 const A=e._i31,pattern=i31Pressure(),{drift}=I31_DIAMOND[A.diamond];
 const splitTime=1.65,oldX=e.x;
 const unfold=clamp((A.age-splitTime)*2.4,0,1);
 e.x+=dt*drift*unfold*Math.max(0,1-Math.max(0,A.age-3.1));
 e.y+=dt*(168+(36-A.diamond*7)*unfold);
 e.vx=(e.x-oldX)/Math.max(dt,.001)/60;e.vy=(168+(36-A.diamond*7)*unfold)/60;
 A.head=Math.atan2(e.vy,e.vx);
 if(A.age>=splitTime&&A.phase==='entry')i31Mode(e,'diamond-break');
 if(A.round>=pattern.volleys||A.cd>0||A.age<1.75+A.diamond*.18+A.round*.62||e.y>VH*.60||!regularJetAttackRoom(e,38))return;
 const p=i31Gun(e,A.round);
 if(p.x<camLeftX()+8||p.x>camRightX()-8||p.y<viewTopY()+8)return;
 const T=targetShip(e.x,e.y);
 const aim=Math.atan2(T.y-p.y,T.x-p.x);
 // Lead ship fires a shattering Frost Orb; wingmen fire crisp aimed Frost Needle pairs!
 if(A.diamond===0&&A.round===0){
  i31Shot(e,{...p,angle:aim},'orb',false,pattern.speed,{shatterAt:1.05,shatterN:6,shatterSpd:2.9});
 }else{
  for(const off of [-0.14,0.14])i31Shot(e,{...p,angle:aim+off},'slug',off>0,4.85);
 }
 A.cd=0.58;A.round++;i31Log(e,'diamond-volley',{slot:A.diamond});
}

// Cryo Striker Ace Elite ('ac10icejet'): Incoming-fire evasion + Retina Frost Orb + High-Speed Cryo Dive + North Loop-Back!
function i31AceTick(e,dt){
 const A=e._i31,r=i31Rank(),pattern=i31Pressure(),L=camLeftX()+52,R=camRightX()-52,T=targetShip(e.x,e.y);
 // Universal Elite Rule: incoming-fire tactical sidestep evasion!
 A.evCd=Math.max(0,(A.evCd||0)-dt);
 if(A.evT>0){
  A.evT-=dt;
  e.x=clamp(e.x+(A.evDir||1)*240*dt,L,R);
  if(Math.random()<0.7)i31CryoWake(e,'#99ffff');
 }else if(A.evCd<=0&&(A.phase==='entry'||A.phase==='dive-warning')&&e.y>PLAY.y+35&&e.y<VH*0.58){
  const evChance=[0.22,0.44,0.66][r];
  for(const pb of pBullets){
   if(!pb||pb.dead||(pb.vy||0)>=0)continue;
   const dx=pb.x-e.x,dy=pb.y-e.y;
   if(dy>0&&dy<110&&Math.abs(dx)<38){
    A.evCd=[2.5,1.9,1.4][r];
    if(Math.random()<evChance){
     A.evT=0.22;A.evDir=dx>0?-1:1;
     if(e.x<L+50)A.evDir=1;else if(e.x>R-50)A.evDir=-1;
     Audio.SFX.jetDash?.();
    }
    break;
   }
  }
 }
 if(A.phase==='entry'){
  const tx=clamp(T.x+(A.side*48),L,R);
  const step=clamp(tx-e.x,-125*dt,125*dt);
  e.x+=step;e.y+=195*dt;e.vx=step/Math.max(dt,.001)/60;e.vy=195/60;A.head=Math.PI/2;
  if(e.y>=PLAY.y+118){
   i31Mode(e,'dive-warning');
   if(typeof enemyLockOn==='function'){
    enemyLockOn(e,pattern.warning,{fire:()=>{
     if(!i31Live(e))return;
     const p=i31Gun(e,0),aim=Math.atan2(targetShip(e.x,e.y).y-p.y,targetShip(e.x,e.y).x-p.x);
     i31Shot(e,{...p,angle:aim},'orb',false,2.85,{shatterAt:0.95,shatterN:6,shatterSpd:3.1});
    }});
   }
  }
  return;
 }
 if(A.phase==='dive-warning'){
  // Keeps gliding smoothly (never freezes!) while lining up high-speed Cryo-Dive!
  e.x=clamp(e.x+clamp(T.x-e.x,-95*dt,95*dt),L,R);
  e.y+=46*dt;e.vx=0;e.vy=46/60;
  combatWarningTick(e,'cryo-dive',A.t,pattern.warning);
  if(A.t>=pattern.warning){i31Mode(e,'dive');Audio.SFX.jetDash?.();}
  return;
 }
 // High-speed Cryo-Dive Slash!
 e.vx=0;e.vy=pattern.dive/60;e.y+=pattern.dive*dt;
 if(Math.random()<0.65)i31CryoWake(e,'#66f0ff');
 if(A.round<pattern.bursts&&A.cd<=0&&regularJetAttackRoom(e,42)&&e.y<VH-55){
  const ports=[i31Gun(e,0),i31Gun(e,1)];
  for(const [i,p] of ports.entries())i31Shot(e,p,'slug',i>0,5.25);
  A.round++;A.cd=.18;
 }
 if(e.y>VH+75){
  A.cycles=(A.cycles||0)+1;
  if(A.cycles<2&&!i31BossQuiet()){
   const topEdge=typeof viewTopY==='function'?viewTopY():0;
   e.x=clamp(T.x+(A.side*-90),L,R);e.y=topEdge-72;A.side*=-1;
   i31Mode(e,'entry');
  }else{e.dead=true;}
 }
}

function i31BeamsTick(e,dt){const A=e._i31;for(const b of A.beams){b.t+=dt;if(b.t>=b.life)continue;
 for(const seat of seatList())withSeat(seat,()=>{if(player.dead||player.out)return;const x=player.x-b.p.x,y=player.y-b.p.y,c=Math.cos(b.p.angle),s=Math.sin(b.p.angle),along=x*c+y*s,across=Math.abs(-x*s+y*c);
  if(along>0&&along<1000&&across<7+(player._hx||8))playerHit('Cryoeye ice laser');});}A.beams=A.beams.filter(b=>b.t<b.life);}

s3IceTick=function(e,dt){
 if(!e?._i31)return I31.base.ice.apply(this,arguments);
 if(!i31Live(e))return;
 const A=e._i31,r=i31Rank(),T=targetShip(e.x,e.y),L=camLeftX()+46,R=camRightX()-46;
 A.age+=dt;A.t+=dt;A.cd-=dt;i31BeamsTick(e,dt);e.spin=0;
 if(A.bayFlash>0)A.bayFlash=Math.max(0,A.bayFlash-dt*2.4);

 // Boss/Miniboss Cleanliness Gate: smoothly peel lingering Stage 3 regular drones off-screen when Frost Cruiser / Cryo Spear starts!
 if(i31BossQuiet()&&A.phase!=='exit'){A.beams=[];A.lanes=[];i31Mode(e,'exit');}

 if(A.diamond!=null){i31DiamondTick(e,dt);}
 else if(e.type==='ac10icejet'){i31AceTick(e,dt);}
 else if(A.model==='eye'){
  // CRYO OPTIC SENTINEL DRONE: Flanking geometric hover -> alternates + / x Cryo Cross Lasers & Shattering Frost Orbs!
  if(A.phase==='entry'){
   const tx=A.side>0?clamp(A.homeX,L+20,(L+R)*0.42):clamp(A.homeX,(L+R)*0.58,R-20);
   e.x+=clamp(tx-e.x,-120*dt,120*dt);
   e.y+=128*dt;
   if(e.y>=A.homeY){A.homeX=e.x;i31Mode(e,'wait');}
  }else if(A.phase==='wait'){
   e.x=clamp(A.homeX+Math.sin(A.age*1.45+A.id)*24,L+16,R-16);
   e.y=A.homeY+Math.cos(A.age*1.8+A.id)*8;
   if(A.t>[0.95,0.80,0.68][r]){
    if(A.cycles%2===1){
     // Cycle 1 / 3: Shattering Frost Orb Volley!
     i31Mode(e,'orb-tell');Audio.SFX.bossWeaponCharge?.();
    }else{
     // Cycle 0 / 2: 4-Way Cryo Cross Laser (+ on cycle 0, rotated 45° X on cycle 2!)
     const rotOff=(A.cycles>=2)?Math.PI/4:0;
     i31Mode(e,'tell');
     A.lanes=[0,1,2,3].map(i=>{
      const ang=-Math.PI/2+i*(Math.PI/2)+rotOff;
      return {x:e.x+Math.cos(ang)*32,y:e.y+Math.sin(ang)*32,angle:ang};
     });
     Audio.SFX.bossWeaponCharge?.();
    }
   }
  }else if(A.phase==='tell'){
   combatWarningTick(e,'i31-cross',A.t,1.0);
   if(A.t>=1.0){
    A.beams=A.lanes.map(p=>({p:{...p},t:0,life:.76}));
    for(const p of A.lanes)i31Flash(e,p,42);
    Audio.SFX.enemyHeavyLaser?.();
    i31Log(e,'cross-lasers',{count:A.beams.length});
    i31Mode(e,'fire');
   }
  }else if(A.phase==='orb-tell'){
   combatWarningTick(e,'i31-orb',A.t,0.55);
   if(A.t>=0.55){
    const aim=Math.atan2(T.y-e.y,T.x-e.x);
    const offs=r>=2?[-0.22,0.22]:[0];
    for(const off of offs){
     i31Shot(e,{x:e.x,y:e.y+12,angle:aim+off},'orb',off>0,2.75,{shatterAt:1.0,shatterN:r>=1?6:4,shatterSpd:3.0});
    }
    A.cycles++;
    i31Mode(e,'recover');
   }
  }else if(A.phase==='fire'&&A.t>.80){
   A.cycles++;i31Mode(e,'recover');
  }else if(A.phase==='recover'&&A.t>[1.6,1.3,1.05][r]){
   i31Mode(e,A.cycles>=3||A.age>11.5?'exit':'wait');
  }else if(A.phase==='exit'){
   e.y-=185*dt;if(e.y<(typeof viewTopY==='function'?viewTopY():0)-100)e.dead=true;
  }
 }else if(A.model==='shard'){
  // SHARD-DART HUNTER DRONE: Crisp robotic angular vector slides + lateral cryo micro-dash + aimed Frost Needle burst!
  if(A.phase==='bay_launch'){
   A.launchT+=dt;
   const su=clamp(A.launchT/0.38,0,1);
   A.scale=lerp(0.32,1.0,1-Math.pow(1-su,2.4));
   e._noHit=su<0.45;
   e.x=clamp(e.x+A.bayDir*155*dt,L,R);
   e.y+=lerp(75,180,su)*dt;
   A.head=Math.PI/2;
   if(Math.random()<0.65)i31CryoWake(e,'#77f4ff');
   if(su>=1){A.scale=1.0;e._noHit=false;A.homeX=e.x;i31Mode(e,'glide');A.cd=0.28;}
  }else if(A.phase==='entry'){
   e.y+=[175,195,215][r]*dt;
   e.x=clamp(e.x+A.side*48*dt,L,R);
   if(e.y>=PLAY.y+72){A.homeX=e.x;i31Mode(e,'glide');A.cd=0.35;}
  }else if(A.phase==='glide'){
   // Angular geometric vector descent (cold robotic precision, NOT wavy sine wobbling!)
   const vx=A.side*[95,115,135][r],vy=[115,132,148][r];
   e.x=clamp(e.x+vx*dt,L,R);
   e.y+=vy*dt;
   if(e.x<=L+12)A.side=1;else if(e.x>=R-12)A.side=-1;
   if(A.cd<=0&&e.y>PLAY.y+40&&e.y<T.y-70&&A.round<2){
    // Crisp aimed twin Frost Needle burst!
    const aim=Math.atan2(T.y-e.y,T.x-e.x);
    for(let i=0;i<2;i++){const p=i31Gun(e,i);p.angle=aim+(i?0.05:-0.05);i31Shot(e,p,'slug',i>0,[4.5,4.9,5.3][r]);}
    A.round++;A.cd=[0.95,0.78,0.62][r];
    if(!A.dashed&&A.round===1&&e.y<VH*0.48){
     // Sharp robotic angular micro-dash!
     A.dashed=true;
     A.dashDir=e.x>(L+R)*0.5?-1:1;
     i31Mode(e,'dash');Audio.SFX.jetDash?.();
    }
   }
   if(e.y>VH*0.64)i31Mode(e,'exit');
  }else if(A.phase==='dash'){
   e.x=clamp(e.x+A.dashDir*[330,365,400][r]*dt,L,R);
   e.y+=72*dt;
   if(Math.random()<0.75)i31CryoWake(e,'#88f8ff');
   if(A.t>=0.32){
    const aim=Math.atan2(T.y-e.y,T.x-e.x);
    for(let i=0;i<2;i++){const p=i31Gun(e,i);p.angle=aim;i31Shot(e,p,'slug',i>0,5.2);}
    i31Mode(e,'exit');
   }
  }else{
   // Exit briskly down-diagonal
   e.x+=A.side*140*dt;e.y+=[265,290,315][r]*dt;
  }
  i31SeparateAir(e,dt);
 }else if(A.model==='carrier'){
  // GLACIER DRONE TENDER ELITE: Commanding upper patrol -> flashes bay & deploys 2 scaling-out micro-drones -> retina Shattering Frost Orb!
  if(A.phase==='entry'){
   e.y+=115*dt;
   if(e.y>=A.homeY){A.homeX=clamp(e.x,L+65,R-65);i31Mode(e,'patrol');A.cd=0.55;}
  }else if(A.phase==='patrol'){
   e.x=clamp(A.homeX+Math.sin(A.age*0.95)*72,L+48,R-48);
   e.y=A.homeY+Math.sin(A.age*1.4)*10;
   if(A.cd<=0){
    if(A.cycles%2===0){
     // Deploy 2 scaling-out Shard-Dart Micro-Drones from ventral cryo bay!
     A.bayFlash=1.0;
     for(const dir of [-1,1]){
      spawnEnemy('sharddart',e.x+dir*10,e.y+18,{_i31BayLaunch:true,_i31Micro:true,_i31BayDir:dir});
     }
     i31Flash(e,{x:e.x,y:e.y+22,angle:Math.PI/2},48);
     Audio.SFX.jetDash?.();
     A.cycles++;A.cd=[2.2,1.85,1.55][r];
    }else{
     // Retina-locked Shattering Frost Orb + Twin Frost Needles!
     const fireOrb=()=>{
      if(!i31Live(e))return;
      const aim=Math.atan2(targetShip(e.x,e.y).y-e.y,targetShip(e.x,e.y).x-e.x);
      i31Shot(e,{x:e.x,y:e.y+26,angle:aim},'orb',false,2.75,{shatterAt:1.05,shatterN:6,shatterSpd:3.0});
      for(let i=0;i<2;i++){const p=i31Gun(e,i);p.angle=aim+(i?0.18:-0.18);i31Shot(e,p,'slug',true,4.8);}
     };
     if(typeof enemyLockOn==='function')enemyLockOn(e,[0.58,0.48,0.40][r],{fire:fireOrb});
     else fireOrb();
     A.cycles++;A.cd=[2.1,1.75,1.45][r];
    }
    if(A.cycles>=4)i31Mode(e,'exit');
   }
  }else{
   e.y-=145*dt;if(e.y<(typeof viewTopY==='function'?viewTopY():0)-115)e.dead=true;
  }
  i31SeparateAir(e,dt);
 }else if(A.model==='mine'){
  // CRYO SHATTER MINELAYER: Curved sweep laying pulsing Cryo Shatter Mines!
  if(A.phase==='entry'){i31Fly(e,A.homeX,PLAY.y+105,175,2.4,dt);if(e.y>=PLAY.y+82)i31Mode(e,'lay');}
  else if(A.phase==='lay'){
   i31Fly(e,clamp(A.homeX+A.side*210,L+15,R-15),VH*0.68,145,2.2,dt);
   if(A.cd<=0&&A.round<[3,3,4][r]){const p=i31Point(e,[80,113]);i31Shot(e,p,'mine');A.round++;A.cd=.65;}
   if(A.t>3.1||A.round>=[3,3,4][r]){i31Mode(e,'exit');Audio.SFX.jetDash?.();}
  }else{i31Fly(e,e.x+A.side*180,VH+200,310,1.8,dt);}
  i31SeparateAir(e,dt);
 }else{
  // Standard s3interceptor (outside diamond formation): crisp curved flanking pass + Frost Needles!
  if(A.phase==='entry'){i31Fly(e,A.homeX,A.homeY,195,2.4,dt);if(e.y>A.homeY-12)i31Mode(e,'curve');}
  else if(A.phase==='curve'){
   const angle=A.t*1.25*A.side,tx=clamp(A.homeX+Math.sin(angle)*140,L+16,R-16),ty=A.homeY+68+Math.sin(A.t*1.4)*55;
   i31Fly(e,tx,ty,165,2.4,dt);
   if(A.cd<=0&&e.y<T.y-75){
    const aim=Math.atan2(T.y-e.y,T.x-e.x);
    for(let i=0;i<2;i++){const p=i31Gun(e,i);p.angle=aim;i31Shot(e,p,'slug',i>0,[4.6,5.0,5.4][r]);}
    A.cd=turretInterval15(.78,[.78,.60,.46][r]);
   }
   if(A.t>5.2)i31Mode(e,'exit');
  }else{i31Fly(e,A.homeX-A.side*180,VH+180,260,1.8,dt);}
  i31SeparateAir(e,dt);
 }

 if(A.age>20||e.y>VH+140||e.x<camLeftX()-170||e.x>camRightX()+170){e.dead=true;A.beams=[];i31Log(e,'exit');}
};

function i31TurretGun(e){const T=e._modTurret,a=Math.PI/2+s1aDir(T.angle,64)*TAU/64,r=e.w*.96*.405;return{x:e.x+Math.cos(a)*r,y:e.y+Math.sin(a)*r,angle:a};}
modularGroundTurretTick=function(e,dt){
 if(!e?._i31Turret)return I31.base.turret.apply(this,arguments);
 if(!i31Live(e)||e.y<PLAY.y+30||e.y>VH-45)return;
 // Suppress stray ground turret tells/shots during Frost Cruiser & Cryo Spear fights!
 if(i31BossQuiet()){e._i31Ground.phase='wait';e._modTurret.mode='wait';return;}
 const A=e._i31Ground,T=e._modTurret,P=targetShip(e.x,e.y);A.t+=dt;A.cd-=dt;
 if(A.phase==='wait'){T.angle+=clamp(s1aAngle(Math.atan2(P.y-e.y,P.x-e.x)-T.angle),-turretSpeed15(1.4)*dt,turretSpeed15(1.4)*dt);if(A.cd<=0){A.phase='tell';A.t=0;A.target={x:P.x,y:P.y};if(T.weapon==='sonic')stageRevisionCue(e,'razorbackCharge',.16);else Audio.SFX.bossWeaponCharge?.();}}
 else if(A.phase==='tell'){combatWarningTick(e,'ice-ground',A.t,.85);if(A.t>=.85){const p=i31TurretGun(e);
  if(T.weapon==='sonic')for(const off of[-.13,0,.13])i31Shot(e,{...p,angle:p.angle+off},'sonic',off!==0);
  else i31Shot(e,p,'laser');
  A.phase='wait';A.cd=turretInterval15(T.weapon==='sonic'?3.0:2.1);A.t=0;}}
 T.mode=A.phase;
};

// Shared World-Space Cyan Elite Health Bar helper (glaciercarrier, ac10icejet, frostbite)
function i31DrawEliteBar(e,bw=76){
 if(!e||e.dead||e._dyingT!=null||!(e.maxhp>0)||e.y<PLAY.y+8)return;
 const frac=clamp((e.hp||0)/e.maxhp,0,1);
 e._i31HpGhost=e._i31HpGhost==null?frac:Math.max(frac,e._i31HpGhost-0.012);
 const bh=Math.round(bw*(33/700))+7;
 const bx=Math.round(e.x-bw/2),by=Math.round(e.y-(e.h*0.56)-bh-5);
 ctx.save();ctx.imageSmoothingEnabled=false;
 if(XART.rdy('bmbar_frame_mini')&&XART.rdy('bmbar_fill_cyan')){
  const fr=XART.get('bmbar_frame_mini'),fl=XART.get('bmbar_fill_cyan');
  const wellX=bx+bw*(60.91/700),wellY=by+bh*(10.44/33),wellW=bw*(577.75/700),wellH=bh*(12.62/33);
  ctx.drawImage(fr,bx,by,bw,bh);
  if(e._i31HpGhost>frac&&XART.rdy('bmbar_fill_grey')){
   ctx.save();ctx.beginPath();ctx.rect(wellX,wellY,wellW*e._i31HpGhost,wellH);ctx.clip();
   ctx.drawImage(XART.get('bmbar_fill_grey'),wellX,wellY,wellW,wellH);ctx.restore();
  }
  if(frac>0){
   ctx.save();ctx.beginPath();ctx.rect(wellX,wellY,wellW*frac,wellH);ctx.clip();
   ctx.drawImage(fl,wellX,wellY,wellW,wellH);ctx.restore();
  }
 }
 ctx.restore();
 if(frac<0.45&&Math.random()<0.30&&typeof spark==='function')spark(e.x+(Math.random()-.5)*26,e.y+(Math.random()-.5)*20,'#77f4ff',1);
}

function i31Draw(e){
 const A=e._i31,M=i31M(e),size=i31Size(e),age=A.age;
 let B=M.banks.heading||M.banks.idle,f=0,head=A.model==='interceptor'?i31Head(e):A.head;
 if(A.model==='eye'){B=M.banks.sequence;head=Math.PI/2;f=A.phase==='tell'||A.phase==='orb-tell'?4+Math.min(3,Math.floor(A.t/1.0*4)):A.phase==='fire'?8+Math.min(3,Math.floor(A.t/.80*4)):A.phase==='recover'?12+Math.min(3,Math.floor(A.t/.9*4)):Math.floor(age*5)%4;}
 else if(A.model==='carrier'){B=M.banks.idle;f=Math.floor(age*10)%4;head=Math.PI/2;}
 else if(A.model==='shard'){B=M.banks.drift;f=A.side>0?1:0;head=Math.PI/2;}
 else if(A.model==='mine'&&A.phase==='lay'&&Math.abs(s1aAngle(A.head-Math.PI/2))<.3){B=M.banks.charge;f=Math.floor(age*10)%4;head=Math.PI/2;}
 // Clean upright top-down frames (no weird 3D roll flips!)
 const rumble=(A.phase==='tell'||A.phase==='orb-tell'||A.phase==='dive-warning')?Math.sin(efxClock*54)*1.6:0;
 const drawX=e.x+rumble,drawY=e.y;
 i31Blit(B,f,head,drawX+7,drawY+15,size,'#000000',.24);
 const thrustMul=(A.phase==='dash'||A.phase==='dive'||A.phase==='bay_launch')?1.45:1.0;
 if(M.tails.length&&e._dyingT==null)for(const p of M.tails){const q=i31Point(e,p);i31Blit(I31_ART.banks.thruster,Math.floor(age*26)%4,q.angle,q.x+rumble,q.y,28*(A.scale||1)*thrustMul);}
 i31Blit(B,f,head,drawX,drawY,size,e.flash>0?hitFlashColor(e):null);

 // Zero-Gen Living Cryo Pixel Glow on ALL Stage 3 units!
 if(e.flash<=0&&e._dyingT==null){
  const telling=(A.phase==='tell'||A.phase==='orb-tell'||A.phase==='dive-warning');
  const pulse=telling?(0.55+0.45*Math.abs(Math.sin(efxClock*28))):(0.28+0.42*(0.5+0.5*Math.sin(efxClock*7.2+(A.id||0))));
  i31BlitGlow(B,f,head,drawX,drawY,size,pulse);
  if(A.model==='eye'&&telling){
   // Rapidly strobing cyan optic core glow before laser/orb release!
   ctx.save();ctx.globalCompositeOperation='lighter';
   const st=0.5+0.5*Math.sin(efxClock*30),rad=18+12*st;
   const gr=ctx.createRadialGradient(drawX,drawY,2,drawX,drawY,rad);
   gr.addColorStop(0,'rgba(240,255,255,0.92)');
   gr.addColorStop(0.5,'rgba(64,228,255,0.60)');
   gr.addColorStop(1,'rgba(20,110,255,0)');
   ctx.fillStyle=gr;ctx.beginPath();ctx.arc(drawX,drawY,rad,0,TAU);ctx.fill();
   ctx.restore();
  }
  if(A.model==='carrier'&&A.bayFlash>0.02){
   // Ventral cryo-bay launch flash when Glacier Carrier deploys micro-drones!
   ctx.save();ctx.globalCompositeOperation='lighter';
   const bf=clamp(A.bayFlash,0,1),rad=36*bf+10;
   const gr=ctx.createRadialGradient(drawX,drawY+18,2,drawX,drawY+18,rad);
   gr.addColorStop(0,'rgba(240,255,255,'+bf.toFixed(2)+')');
   gr.addColorStop(0.5,'rgba(56,232,255,'+(bf*0.72).toFixed(2)+')');
   gr.addColorStop(1,'rgba(20,90,255,0)');
   ctx.fillStyle=gr;ctx.beginPath();ctx.arc(drawX,drawY+18,rad,0,TAU);ctx.fill();
   ctx.restore();
  }
 }

 // World-space cyan Elite HP bars on Glacier Carrier & Cryo Striker Ace!
 if(A.isElite&&(A.scale||1)>=0.85)i31DrawEliteBar(e,A.model==='carrier'?86:74);

 e._i31Rendered={key:B.key,frame:f,dir:s1aDir(head,B.dirs),size,head};
 if(A.phase==='dive-warning'){
  const key=A.t<i31Pressure().warning*.6?'bmfx_alert_yellow_danger':'bmfx_alert_red_danger';
  if(XART.rdy(key)){
   const im=XART.get(key),h=28,w=Math.round(h*im.width/im.height);
   ctx.drawImage(im,Math.round(e.x-w/2),Math.round(e.y-size/2-h-12),w,h);
  }
 }
 if(A.model==='eye'&&A.phase==='tell'&&A.lanes){
  for(const p of A.lanes)combatWarningDraw(e,{...p,ex:p.x+Math.cos(p.angle)*1000,ey:p.y+Math.sin(p.angle)*1000,progress:A.t/1.0,width:16,fieldOnly:true});
 }
 for(const b of A.beams){
  const step=34;
  for(let d=10;d<1000;d+=step){
   const x=b.p.x+Math.cos(b.p.angle)*d,y=b.p.y+Math.sin(b.p.angle)*d;
   if(x<camLeftX()-40||x>camRightX()+40||y<PLAY.y-40||y>VH+40)continue;
   i31Blit(I31_ART.banks.laser,Math.floor(b.t*24)%4,b.p.angle,x,y,54);
  }
 }
}

drawEnemy=function(e){
 if(e?._i31&&!e.dead)return i31Draw(e);
 if(e?._i31Turret&&!e.dead){
  const key='overhaul_ground_base_3',s=e.w*1.27,im=e.flash>0?xartTint(key,hitFlashColor(e),1):XART.get(key);
  if(im)ctx.drawImage(im,e.x-s/2,e.y-s/2,s,s);
  i31Blit(I31_ART.banks['turret_'+e._modTurret.weapon],0,e._modTurret.angle,e.x,e.y,e.w*.96,e.flash>0?hitFlashColor(e):null);
  const A=e._i31Ground;
  if(A.phase==='tell'&&!i31BossQuiet()){const p=i31TurretGun(e);combatWarningDraw(e,{...p,ex:A.target.x,ey:A.target.y,progress:A.t/.85,width:e._modTurret.weapon==='sonic'?40:16,fieldOnly:true});}
  return;
 }
 const r=I31.base.draw.apply(this,arguments);
 // Give Stage 3's Frostbite Arsenal Mini our crisp cyan elite health bar!
 if(run.stage===3&&e&&!e.dead&&e.type==='frostbite')i31DrawEliteBar(e,96);
 return r;
};

drawCombatFinalProjectile=function(b){
 if(!b?._i31Kind)return I31.base.shot.apply(this,arguments);
 const k=b._i31Kind;
 if((k==='slug'||k==='frost_needle')&&XART.rdy('i31_hq_frost_needle')){
  const im=XART.get('i31_hq_frost_needle'),fw=Math.floor(im.width/4),fh=im.height;
  const fi=Math.floor((b.t||0)*22)%4,ang=Math.atan2(b.vy,b.vx)-Math.PI/2,sz=18;
  ctx.save();ctx.translate(b.x,b.y);ctx.rotate(ang);ctx.imageSmoothingEnabled=false;
  ctx.drawImage(im,fi*fw,0,fw,fh,-sz/2,-sz/2,sz,sz);ctx.restore();return true;
 }
 if(k==='frost_pellet'&&XART.rdy('i31_hq_frost_pellet')){
  const im=XART.get('i31_hq_frost_pellet'),fw=Math.floor(im.width/4),fh=im.height;
  const fi=Math.floor((b.t||0)*22)%4,sz=14;
  ctx.save();ctx.translate(b.x,b.y);ctx.imageSmoothingEnabled=false;
  ctx.drawImage(im,fi*fw,0,fw,fh,-sz/2,-sz/2,sz,sz);ctx.restore();return true;
 }
 if(k==='rime_ice_laser_bolt'&&XART.rdy('i31_rime_ice_laser_bolt')){
  const im=XART.get('i31_rime_ice_laser_bolt'),fw=Math.floor(im.width/4),fh=im.height;
  const fi=Math.floor((b.t||0)*24)%4,ang=Math.atan2(b.vy,b.vx)-Math.PI/2,w=36,h=92;
  ctx.save();ctx.translate(Math.round(b.x),Math.round(b.y));ctx.rotate(ang);ctx.imageSmoothingEnabled=false;
  ctx.drawImage(im,fi*fw,0,fw,fh,-w/2,-h/2,w,h);
  ctx.globalCompositeOperation='lighter';ctx.globalAlpha=.38;
  ctx.drawImage(im,fi*fw,0,fw,fh,-w*.54,-h*.52,w*1.08,h*1.04);
  ctx.restore();return true;
 }
 if(k==='rime_cryo_missile'&&XART.rdy('i31_rime_cryo_missile')){
  const im=XART.get('i31_rime_cryo_missile'),ang=Math.atan2(b.vy,b.vx)-Math.PI/2,h=38,w=Math.round(h*(im.width/im.height));
  const t=b.t||0,fl=.75+.25*Math.sin(t*42);
  ctx.save();ctx.translate(b.x,b.y);ctx.rotate(ang);ctx.imageSmoothingEnabled=false;
  // Crisp cyan cryo thruster plume behind the missile tail
  ctx.save();ctx.globalCompositeOperation='lighter';
  const gr=ctx.createRadialGradient(0,-h*.56,1,0,-h*.62,10*fl);
  gr.addColorStop(0,'rgba(255,255,255,0.95)');gr.addColorStop(.45,'rgba(72,232,255,0.85)');gr.addColorStop(1,'rgba(20,90,255,0)');
  ctx.fillStyle=gr;ctx.beginPath();ctx.ellipse(0,-h*.60,4.5*fl,10*fl,0,0,TAU);ctx.fill();
  ctx.restore();
  ctx.drawImage(im,-w/2,-h/2,w,h);
  ctx.restore();return true;
 }
 if(k==='blizzard_ball'&&XART.rdy('i31_hq_blizzard_ball')){
  const im=XART.get('i31_hq_blizzard_ball'),fw=Math.floor(im.width/4),fh=im.height;
  const ph=b._blizzPhase||0,t=b.t||0,fi=Math.floor(t*15+ph)%4;
  // Smooth emerge scale-out as each glowing Blizzard Ball spins out of Cryo Spear's core!
  const emerge=clamp(.44+t*3.6,0,1),sz=(b._er26Draw||60)*emerge;
  const pulse=.5+.5*Math.sin(t*18+ph);
  ctx.save();ctx.translate(Math.round(b.x),Math.round(b.y));ctx.imageSmoothingEnabled=false;
  // Vivid electric-cyan + white inner glow halo radiating around the rotating orb!
  ctx.save();ctx.globalCompositeOperation='lighter';
  const gr=ctx.createRadialGradient(0,0,sz*.08,0,0,sz*.68);
  gr.addColorStop(0,'rgba(255,255,255,'+(.52+pulse*.28).toFixed(2)+')');
  gr.addColorStop(.45,'rgba(72,240,255,'+(.42+pulse*.24).toFixed(2)+')');
  gr.addColorStop(1,'rgba(20,100,255,0)');
  ctx.fillStyle=gr;ctx.beginPath();ctx.arc(0,0,sz*.68,0,TAU);ctx.fill();
  ctx.restore();
  // Fast crisp spinning Blizzard Ball + additive core shimmer pass!
  ctx.rotate(t*8.8+ph);
  ctx.drawImage(im,fi*fw,0,fw,fh,-sz*0.5,-sz*0.5,sz,sz);
  ctx.globalCompositeOperation='lighter';ctx.globalAlpha=0.34+0.24*pulse;
  ctx.drawImage(im,fi*fw,0,fw,fh,-sz*0.54,-sz*0.54,sz*1.08,sz*1.08);
  // Crisp pulsing shatter-warning crystal ring on volatile Blizzard Balls so players can shoot them down before split!
  if(b._blizzShatterMark){
   const u=b._i31FrostSplit?clamp(b._i31FrostSplit.t/b._i31FrostSplit.at,0,1):0;
   const flash=.45+.55*Math.sin(t*(14+u*20));
   ctx.strokeStyle=u>.65?'#ffffff':'#6cf8ff';ctx.lineWidth=2.6;ctx.globalAlpha=clamp(.58+flash*.42,0,1);
   ctx.beginPath();ctx.arc(0,0,sz*(.48+u*.10),0,TAU);ctx.stroke();
  }
  ctx.restore();return true;
 }
 if(k==='orb'&&XART.rdy('i31_hq_frost_orb')){
  const im=XART.get('i31_hq_frost_orb'),fw=Math.floor(im.width/8),fh=im.height;
  const ph=b._frostPhase||0,fi=Math.floor((b.t||0)*14+ph)%8,sz=34;
  ctx.save();ctx.translate(Math.round(b.x),Math.round(b.y));ctx.rotate((b.t||0)*7.5+ph);ctx.imageSmoothingEnabled=false;
  ctx.drawImage(im,fi*fw,0,fw,fh,-sz*0.5,-sz*0.5,sz,sz);
  ctx.globalCompositeOperation='lighter';ctx.globalAlpha=0.22+0.14*(0.5+0.5*Math.sin((b.t||0)*16+ph));
  ctx.drawImage(im,fi*fw,0,fw,fh,-sz*0.52,-sz*0.52,sz*1.04,sz*1.04);
  ctx.restore();return true;
 }
 if(k==='orb'){
  const orb=s3ThermoImage('ice_orb');if(!orb)return false;
  ctx.drawImage(orb,Math.round(b.x)-11,Math.round(b.y)-11,22,22);return true;
 }
 const B=I31_ART.banks[k==='laser'?'laser':k],size=k==='mine'?36:k==='sonic'?52:k==='laser'?54:30;
 return i31Blit(B,Math.floor((b.t||0)*22)%B.frames,Math.atan2(b.vy,b.vx),b.x,b.y,size);
};

ovSonicProjectileDraw=function(b){if(b?._i31Kind)return drawCombatFinalProjectile(b);return I31.base.earlyShot.apply(this,arguments);};

updatePlay=function(dt){
 if(run.stage===3&&Array.isArray(eBullets)){
  for(const b of eBullets){
   if(!b||b.dead)continue;
   // Crisp icy frost-spark wake trailing behind flying Cryo Spear Blizzard Balls & Ice-Infused Laser Bolts!
   if((b._i31Kind==='blizzard_ball'||b._i31Kind==='rime_ice_laser_bolt')&&typeof spark==='function'){
    b._blizzSpark=(b._blizzSpark||0)+dt;
    if(b._blizzSpark>=(b._i31Kind==='rime_ice_laser_bolt'?0.045:0.055)){
     b._blizzSpark=0;
     spark(b.x+(Math.random()-.5)*14,b.y+(Math.random()-.5)*14,Math.random()<.5?'#aef8ff':'#38c8ff',1);
    }
   }
   // Frost Orb Shatter Timer -> explodes into radial 6-way Frost Shard ring!
   if(b._i31FrostSplit){
    b._i31FrostSplit.t+=dt;
    if(b._i31FrostSplit.t>=b._i31FrostSplit.at){
     b.dead=true;b._i31Shattered=true;
     i31ShatterFrostOrb(b.x,b.y,b._i31FrostSplit.n,b._i31FrostSplit.spd,b._i31FrostSplit.rotOff??0.25);
     continue;
    }
   }
   // Cryo Shatter Mine Timer -> bursts into 4-way Frost Shard cross!
   if(b._i31MineBurst){
    b._i31MineBurst.t+=dt;
    if(b._i31MineBurst.t>=b._i31MineBurst.at){
     b.dead=true;b._i31Shattered=true;
     i31ShatterFrostOrb(b.x,b.y,4,3.1,Math.PI/4);
     continue;
    }
   }
  }
  // Frostbite Arsenal Mini: periodically fires a signature Shattering Frost Orb!
  for(const e of enemies){
   if(!e||e.dead||e._dyingT!=null||e.type!=='frostbite')continue;
   e._i31OrbCd=(e._i31OrbCd==null?1.4:e._i31OrbCd-dt);
   if(e._i31OrbCd<=0&&e.y>PLAY.y+35&&e.y<VH*0.58){
    const T=targetShip(e.x,e.y),aim=Math.atan2(T.y-e.y,T.x-e.x);
    i31Shot(e,{x:e.x,y:e.y+24,angle:aim},'orb',false,2.8,{shatterAt:1.0,shatterN:6,shatterSpd:3.1});
    e._i31OrbCd=[2.6,2.1,1.7][i31Rank()];
   }
  }
 }
 const r=I31.base.play.apply(this,arguments);
 // If player shoots down a Cryo Mine, pop crisp frost shatter sparks!
 if(run.stage===3&&Array.isArray(eBullets)){
  for(const b of eBullets){
   if(b&&b.dead&&b._i31MineBurst&&!b._i31Shattered){
    b._i31Shattered=true;
    I31.shatters.push({x:b.x,y:b.y,t:0,life:0.28,r:28});
   }
  }
 }
 return r;
};

updateEffects=function(dt){
 const r=I31.base.effects.apply(this,arguments);
 for(const f of I31.fx)f.t+=dt;
 I31.fx=I31.fx.filter(f=>f.t<f.life&&i31Live(f.owner));
 for(const s of I31.shatters)s.t+=dt;
 I31.shatters=I31.shatters.filter(s=>s.t<s.life);
 return r;
};

drawNavalFlashes=function(){
 const r=I31.base.flashes.apply(this,arguments);
 for(const f of I31.fx)i31Blit(I31_ART.banks.muzzle,Math.floor(f.t/f.life*4),f.p.angle,f.p.x+f.owner.x-f.anchor.x,f.p.y+f.owner.y-f.anchor.y,f.size);
 if(I31.shatters.length){
  ctx.save();ctx.globalCompositeOperation='lighter';
  for(const s of I31.shatters){
   const u=clamp(s.t/s.life,0,1),rad=s.r*(0.45+0.95*u);
   ctx.globalAlpha=(1-u)*0.85;
   ctx.strokeStyle='#99f8ff';ctx.lineWidth=3*(1-u)+1;
   ctx.beginPath();ctx.arc(s.x,s.y,rad,0,TAU);ctx.stroke();
   const gr=ctx.createRadialGradient(s.x,s.y,1,s.x,s.y,rad*0.75);
   gr.addColorStop(0,'rgba(255,255,255,'+((1-u)*0.85).toFixed(2)+')');
   gr.addColorStop(0.5,'rgba(64,228,255,'+((1-u)*0.45).toFixed(2)+')');
   gr.addColorStop(1,'rgba(20,90,255,0)');
   ctx.fillStyle=gr;ctx.beginPath();ctx.arc(s.x,s.y,rad*0.75,0,TAU);ctx.fill();
  }
  ctx.restore();
 }
 return r;
};

stageLoadBegin=function(n,keys){
 if(n===3)keys=[...(keys||[]),...Object.values(I31_ART.banks).flatMap(b=>b===I31_ART.banks.laser?
  v31BankPages(b)?.keys||[b.key]:[...(v31BankPages(b)?.keys||[]),b.key]),
  ...Object.keys(I31_HQ_ASSETS),S3_THERMO_ART+'ice_orb','bmbar_frame_mini','bmbar_fill_cyan','bmbar_fill_grey',
  'bmfx_alert_yellow_danger','bmfx_alert_red_danger','overhaul_ground_base_3',...['green','yellow','red'].map(c=>'bmfx_fov_'+c+'_tall')];
 return I31.base.load.call(this,n,keys);
};
beginStage=function(){I31.events=[];I31.fx=[];I31.shatters=[];return I31.base.begin.apply(this,arguments);};
killEnemy=function(e){if(e?._i31){e._i31.beams=[];e._i31.lanes=[];I31.fx=I31.fx.filter(f=>f.owner!==e);i31Log(e,'destroyed');}return I31.base.kill.apply(this,arguments);};
globalThis.BOF_ICE_REFIT={state:I31,art:I31_ART};
