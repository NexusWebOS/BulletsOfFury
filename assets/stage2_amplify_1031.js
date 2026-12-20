"use strict";
/* Stage2 volcanic roster: whole authored hulls, native damage/death/shields,
   measured emitters, committed beams and source-frame flight. */
const V31_SOLID_JETS=new Set(['skimmer','wasp','thunder','interceptor','basalt','elite']);
const V31_LARGE_JETS=new Set(['thunder','interceptor','crucible','basalt','carrier','disc']);
const V31={base:{spawn:spawnEnemy,volc:volcTick,draw:drawEnemy,entry:enemyEntrySweep,
 turret:modularGroundTurretTick,projectile:drawCombatFinalProjectile,intercept:enemyOrdnanceCanIntercept,
 effects:updateEffects,flashes:drawNavalFlashes,ground:groundTargetingDraw,load:stageLoadBegin,element:enemyOrdnanceElement,play:updatePlay,
 aiEnd:ai27End,route:eb11OwnsRoute,begin:beginStage,kill:killEnemy},fx:[],events:[],serial:0,
 models:{ash:'ash',skim:'skimmer',cinderwasp:'wasp',lance:'thunder',firejet1002:'thunder',
 ac10firejet:'interceptor',basaltbomber:'basalt',cruc:'crucible',miner:'minelayer',
 carrier:'carrier',lavasnake:'snake',crawl:'snake',lavamaw:'maw',pod:'pod',disc:'disc'},
 config:{ash:[58,58],skimmer:[88,80],wasp:[66,72],thunder:[114,112],interceptor:[122,118],
 basalt:[94,94],crucible:[108,98],minelayer:[86,86],carrier:[364,298],snake:[148,156],maw:[92,86],pod:[86,86],disc:[104,104],elite:[86,86]},
 glowCache:new Map(),bursts:[]};
for(const a of Object.values(V31_ART.banks))XART._src[a.key]=a.path;
const V31_HQ_ASSETS={
 v31_hq_harrier_hull:'assets/game/levels/stage_02/enemies/lava_harrier_hq/harrier_hull.png',
 v31_hq_harrier_hit:'assets/game/levels/stage_02/enemies/lava_harrier_hq/harrier_hull_hit.png',
 v31_hq_harrier_glow:'assets/game/levels/stage_02/enemies/lava_harrier_hq/harrier_hull_glow.png',
 v31_hq_harrier_bay_flash:'assets/game/levels/stage_02/enemies/lava_harrier_hq/harrier_bay_flash.png',
 v31_hq_harrier_lips:'assets/game/levels/stage_02/enemies/lava_harrier_hq/harrier_nozzle_lips.png',
 v31_hq_harrier_door_l:'assets/game/levels/stage_02/enemies/lava_harrier_hq/harrier_door_l.png',
 v31_hq_harrier_door_r:'assets/game/levels/stage_02/enemies/lava_harrier_hq/harrier_door_r.png',
 v31_hq_harrier_door_l_glow:'assets/game/levels/stage_02/enemies/lava_harrier_hq/harrier_door_l_glow.png',
 v31_hq_harrier_door_r_glow:'assets/game/levels/stage_02/enemies/lava_harrier_hq/harrier_door_r_glow.png',
 v31_hq_harrier_thruster:'assets/game/levels/stage_02/enemies/lava_harrier_hq/harrier_thruster_strip.png',
 v31_hq_lava_warhead:'assets/game/levels/stage_02/projectiles/hq_ordnance/lava_warhead_strip.png',
 v31_hq_napalm_missile:'assets/game/levels/stage_02/projectiles/hq_ordnance/napalm_missile_strip.png',
 v31_hq_laser_tip_flash:'assets/game/levels/stage_02/projectiles/hq_ordnance/laser_tip_flash_strip.png',
 v31_hq_lava_burst:'assets/game/levels/stage_02/projectiles/hq_ordnance/lava_warhead_burst_strip.png',
 v31_hq_smoke:'assets/game/levels/stage_06/boss/carrier_hull_1028/smoke.png',
 v31_hq_elite_pellet:'assets/game/levels/stage_02/projectiles/hq_ordnance/elite_pellet_strip.png',
 v31_hq_elite_round_pellet:'assets/game/levels/stage_02/projectiles/hq_ordnance/elite_round_pellet_strip.png',
 v31_hq_elite_magma_orb:'assets/game/levels/stage_02/projectiles/hq_ordnance/elite_magma_orb_strip.png'
};
for(const [k,p] of Object.entries(V31_HQ_ASSETS))XART._src[k]=p;
function v31Rank(){return diffKey==='furious'||diffKey==='insanity'?2:diffKey==='hard'?1:0;}
function v31Alive(e){return !!e&&!e.dead&&e._dyingT==null&&e.hp>0;}
function v31Log(e,event,extra={}){V31.events.push({id:e?._v31?.id,type:e?.type,event,t:efxClock,...extra});if(V31.events.length>900)V31.events.shift();}
function v31Model(e){return e?._v31&&V31_ART.models[e._v31.model];}
function v31Dir(a,n=32){return((Math.round(s1aAngle(a-Math.PI/2)*n/TAU)%n)+n)%n;}
function v31BankPages(B){
 return typeof BOF_HOT_ATLAS!=='undefined'?BOF_HOT_ATLAS.rosters?.[B.key]:null;
}
function v31PageCell(B,col,row){
 // Always load freshly cleaned thunder & elite heading sheets directly instead of stale BOF_HOT_ATLAS pages!
 if(B?.key&&(B.key.startsWith('v31_thunder_')||B.key==='v31_elite_heading'))return null;
 if(run.stage!==2&&run.stage!==3&&run.stage!==6)return null;
 const page=v31BankPages(B);
 if(!page)return null;
 const key=page.keys[Math.floor(row/page.rows)*page.stride+Math.floor(col/page.cols)];
 return key&&XART.rdy(key)?[XART.get(key),col%page.cols*B.cell,row%page.rows*B.cell]:null;
}
function v31Blit(B,f,a,x,y,size,tint=null,alpha=1){
 if(!B)return false;
 const c=B.cell,d=v31Dir(a,B.dirs),cols=B.cols||B.dirs,col=d%cols,row=clamp(f|0,0,B.frames-1)*(B.dirRows||1)+Math.floor(d/cols);
 const cell=!tint&&v31PageCell(B,col,row);
 if(!cell&&!XART.rdy(B.key))return false;
 const [im,sx,sy]=cell||[tint?xartTint(B.key,tint,1):XART.get(B.key),col*c,row*c];
 /* perf (1211): set/reset alpha+smoothing instead of save/restore per blit */
 const ga=ctx.globalAlpha,sm=ctx.imageSmoothingEnabled;ctx.globalAlpha=ga*alpha;ctx.imageSmoothingEnabled=false;
 try{ctx.drawImage(im,sx,sy,c,c,x-size/2,y-size/2,size,size);}finally{ctx.globalAlpha=ga;ctx.imageSmoothingEnabled=sm;}return true;
}
function v31GlowSheet(key){
 if(V31.glowCache.has(key))return V31.glowCache.get(key);
 if(!XART.rdy(key))return null;
 const im=XART.get(key),w=im.naturalWidth||im.width,h=im.naturalHeight||im.height;
 if(!w||!h)return null;
 const cv=document.createElement('canvas');cv.width=w;cv.height=h;
 const g=cv.getContext('2d');g.drawImage(im,0,0);
 try{
  const id=g.getImageData(0,0,w,h),d=id.data;
  for(let i=0;i<d.length;i+=4){
   const a=d[i+3];if(a<20){d[i+3]=0;continue;}
   const r=d[i],gr=d[i+1],b=d[i+2];
   // Extract glowing molten lava/amber/crimson interior pixels inside the hull frame!
   const hot=(r>170&&r>gr*1.12&&r>b*1.75)||(r>215&&gr>155&&b<130);
   if(hot){
    d[i]=Math.min(255,r+35);
    d[i+1]=Math.min(255,Math.round(gr*1.15)+12);
    d[i+2]=Math.round(b*0.65);
    d[i+3]=a;
   }else{
    d[i+3]=0;
   }
  }
  g.putImageData(id,0,0);
 }catch(_e){V31.glowCache.set(key,null);return null;}
 V31.glowCache.set(key,cv);
 return cv;
}
function v31BlitGlow(B,f,a,x,y,size,alpha){
 if(!B||alpha<=0.01)return false;
 const c=B.cell,d=v31Dir(a,B.dirs),cols=B.cols||B.dirs,col=d%cols,row=clamp(f|0,0,B.frames-1)*(B.dirRows||1)+Math.floor(d/cols);
 const page=v31BankPages(B);
 let glow=null,sx=col*c,sy=row*c;
 if(page&&run.stage===2){
  const key=page.keys[Math.floor(row/page.rows)*page.stride+Math.floor(col/page.cols)];
  if(key){glow=v31GlowSheet(key);sx=(col%page.cols)*c;sy=(row%page.rows)*c;}
 }
 if(!glow)glow=v31GlowSheet(B.key);
 if(!glow)return false;
 const ga=ctx.globalAlpha,sm=ctx.imageSmoothingEnabled,comp=ctx.globalCompositeOperation;
 ctx.globalCompositeOperation='lighter';ctx.globalAlpha=ga*alpha;ctx.imageSmoothingEnabled=false;
 try{ctx.drawImage(glow,sx,sy,c,c,x-size/2,y-size/2,size,size);}
 finally{ctx.globalCompositeOperation=comp;ctx.globalAlpha=ga;ctx.imageSmoothingEnabled=sm;}
 return true;
}
 function v31LaunchCurveRocket(e,p,curveSide){
 // Launches NORTH (-PI/2), curves wide left/right, smoothly rotates toward player, and accelerates faster!
 // 100% shoot-downable physical volcanic homing rocket.
 const r=v31Rank();
 const b=v31Shot(e,{x:p.x,y:p.y,angle:-Math.PI/2},'fire_missile',2.15,false);
 if(b&&!b.dead){
  delete b._v31Home;
  b._shootable=true;b._weaponProof=false;b._isPhysicalMissile=true;b.hp=2;b.w=12;b.h=24;
  b.life=7.0;
  b._v31Curve={side:curveSide>=0?1:-1,t:0,ang:-Math.PI/2,spd:2.15,maxSpd:[6.1,6.9,7.8][r]};
 }
 return b;
}
function v31CarrierActive(){
 return run.stage===2&&enemies.some(o=>o&&!o.dead&&o._v31&&(o._v31.model==='carrier'||(o._v31.model==='elite'&&o._v31Carrier&&!o._v31Carrier.dead)));
}
window.v31CarrierActive=v31CarrierActive;
function v31Size(e){const M=v31Model(e);const sc=(e._v31&&e._v31.scale)||1;return Math.max(e.w,e.h)*sc*(M.banks.heading?.cell||M.banks.sequence?.cell||M.banks.spin.cell)/M.span;}
function v31Point(e,p,angle=null){const A=e._v31,M=v31Model(e),cell=M.banks.heading?.cell||M.banks.sequence?.cell||192,
 a=angle??A.head,d=TAU*v31Dir(a,M.banks.heading?.dirs||8)/(M.banks.heading?.dirs||8),c=Math.cos(d),s=Math.sin(d),k=v31Size(e)/cell,x=(p[0]-cell/2)*k,y=(p[1]-cell/2)*k;
 return{x:e.x+x*c-y*s,y:e.y+x*s+y*c,angle:Math.PI/2+d};}
function v31Gun(e,i=0){
 const guns=v31Model(e).guns,index=i%guns.length,p=v31Point(e,guns[index]);
 if(V31_SOLID_JETS.has(e._v31.model))p.gun=index;
 return p;
}
function v31Flash(e,p,size=32){V31.fx.push({owner:e,p:{...p},t:0,life:.15,size});if(V31.fx.length>120)V31.fx.shift();}
function v31Shot(e,p,kind='slug',speed=4.2,silent=false){
 const missile=kind==='thunder_missile'||kind==='fire_missile',orb=kind==='orb'||kind==='mine',warhead=kind==='warhead',
 b=eShootT(p.x,p.y,p.angle,speed,(missile||warhead)?'s2needle':orb?'s2slag':'s2needle',
 {owner:e,noMuzzle:true,silent:true,w:(orb||warhead)?18:missile?12:7,h:(orb||warhead)?18:missile?24:16});
 if(!b||b.dead||b._ai27Held)return b;
 delete b._l23fx;delete b._tb28;delete b._er26Art;delete b._s3ThermoArt;
 b._bf22Theme='v31_hq';delete b._bf22Form;
 b._v31Owner=e;b._v31Kind=kind;b._noArsenal=true;b._weaponProof=!missile&&!orb&&!warhead;b._shootable=missile||orb||warhead;
 b._el=missile&&kind==='thunder_missile'?'lightning':'fire';
 if(missile){
  const r=v31Rank();
  b._isPhysicalMissile=true;b.hp=2;b.life=6.5;
  // ALL Stage 2 Fire/Napalm Missiles actively home toward Axel with smooth curving pursuit!
  b._v31Home={t:0,ang:p.angle,spd:speed,maxSpd:[4.9,5.5,6.2][r],turn:[2.35,2.85,3.40][r],dur:[2.1,2.5,2.9][r]};
 }
 if(orb||warhead){b.hp=kind==='mine'?2:warhead?2:3;b._energyOrdnance=true;}
 e._v31.lastShot=e._v31.age;if(!p.noFlash)v31Flash(e,p,orb?42:34);
 if(!silent){if(missile)enemyShotSfx('s1jungleMissile');else if(orb)Audio.SFX.magmaOrb?.();else Audio.SFX.enemyMachineGunHeavy?.();}
 v31Log(e,'shot',{kind,x:p.x,y:p.y,a:p.angle});return b;
}
function v31Pair(e,kind,speed,aim=null){let any=false;for(let i=0;i<v31Model(e).guns.length;i++){
 const p=v31Gun(e,i);if(aim!=null)p.angle=aim;const b=v31Shot(e,p,kind,speed,i>0);any=any||!!b&&!b.dead;
 }return any;}
enemyOrdnanceCanIntercept=function(b){return b?._v31Kind?['orb','mine','warhead','thunder_missile','fire_missile'].includes(b._v31Kind):V31.base.intercept.apply(this,arguments);};
enemyOrdnanceElement=function(b){if(b?._v31Kind)return['orb','mine','warhead'].includes(b._v31Kind)?'fire':null;return V31.base.element.apply(this,arguments);};
// Exact Stage 2 master-plate (stage-2.png, 680x4568) terrain geometry:
// Metal bridge spans & horizontal pipe walls (no turrets/tanks on walls or rails) + painted mini-volcano cones & structures.
const S2_BRIDGES=[[840,1050],[1890,2030],[2830,3070]];
const S2_CONES=[
 [120,4440,48],[530,4450,52],
 [130,4135,52],[520,4125,52],[225,4055,34],[240,4110,30],[180,4225,32],[450,4060,34],[485,4205,32],
 [125,3690,56],[525,3685,56],[140,3630,34],[205,3585,36],[260,3675,30],[225,3720,30],[485,3620,44],[440,3735,34],
 [150,3365,38],[220,3415,42],[460,3340,32],[510,3405,34],
 [340,2475,42],[195,2530,52],[565,2545,42],[95,2635,42],[505,2635,62],[130,2720,54],[195,2760,40],[485,2755,42],
 [200,2245,52],[300,2310,48],[465,2315,44],
 [130,2070,82],[325,2075,56],[540,2115,72],[485,2025,48],
 [215,1650,38],[465,1650,38],[195,1730,38],[485,1730,38],[275,1840,38],[415,1840,38],
 [165,1300,80],[520,1310,95],[445,1390,38]
];
function s2InBridge(mapY){
 for(const [y0,y1] of S2_BRIDGES)if(mapY>=y0&&mapY<=y1)return true;
 return false;
}
function s2ClearOfCones(x,mapY,pad=40){
 for(const [cx,cy,cr] of S2_CONES){
  const dx=x-cx,dy=mapY-cy,lim=cr+pad;
  if(dx*dx+dy*dy<lim*lim)return false;
 }
 return true;
}
function s2MesaSafe(x,mapY,marginX=64,marginY=50,conePad=40){
 if(mapY<280||mapY>4500||s2InBridge(mapY))return false;
 if(!s2ClearOfCones(x,mapY,conePad))return false;
 const xs=[-marginX,-marginX*0.5,0,marginX*0.5,marginX];
 const ys=[-marginY,0,marginY];
 for(const dx of xs)for(const dy of ys){
  if(!tankDrivable(x+dx,mapY+dy,false))return false;
 }
 return true;
}
function s2TankSafe(x,mapY){return s2MesaSafe(x,mapY,68,48,44);}
function s2TurretSafe(x,mapY){return s2MesaSafe(x,mapY,62,56,38);}
function s2SpewerFlankX(preferX,mapY){
 const W=worldWidth(),cx=W*0.5,L=camLeftX()+50,R=camRightX()-50;
 const wantSide=preferX>=cx?1:-1;
 const sides=[wantSide,-wantSide];
 for(const side of sides){
  // Place volcano spewers safely to the left or right flank, out of the central tank lane!
  const base=side<0?clamp(L+42,74,178):clamp(R-42,W-178,W-74);
  for(let d=0;d<=64;d+=8)for(const s of d?[-1,1]:[1]){
   const q=clamp(base+s*d,L,R);
   if(Math.abs(q-cx)<145)continue;
   if(s2ClearOfCones(q,mapY,32)&&!s2InBridge(mapY))return q;
  }
 }
 return wantSide<0?clamp(L+34,74,165):clamp(R-34,W-165,W-74);
}
window.S2_TERRAIN_GEO={bridges:S2_BRIDGES,cones:S2_CONES,inBridge:s2InBridge,clearOfCones:s2ClearOfCones,mesaSafe:s2MesaSafe,tankSafe:s2TankSafe,turretSafe:s2TurretSafe,spewerFlankX:s2SpewerFlankX};
function v31GroundLegal(e,x,y){
 const sy=levelSrcY()+y;
 return s2TurretSafe(x,sy);
}
function v31PlaceTurret(e,prefer){
 // Keep at most 2 active volcanic ground turrets on screen and anchor them cleanly BACK & CENTERED
 // on flat mountain mesa sections (never on metal bridge walls, cliff edges, or mini-volcano cones).
 const activeTurrets=enemies.filter(o=>o&&o!==e&&!o.dead&&o._v31Turret&&o.y>-160&&o.y<VH+60).length;
 if(activeTurrets>=2)return false;
 const W=worldWidth(),center=W*0.5;
 const born=Math.min(e.y,-54);
 for(let row=0;row<=520;row+=16){
  const ty=born-row,sy=levelSrcY()+ty;
  for(let d=0;d<=112;d+=8)for(const side of d?[-1,1]:[1]){
   const x=clamp(center+d*side,150,W-150);
   if(!s2TurretSafe(x,sy))continue;
   // Ensure clean separation from other turrets and side volcano spewers.
   const crowded=enemies.some(o=>o&&o!==e&&!o.dead&&(o._v31Turret||o._v31?.model==='maw'||o._v31?.model==='pod')&&Math.hypot(o.x-x,(o._lvlY!=null?o._lvlY:(levelSrcY()+o.y))-sy)<165);
   if(crowded)continue;
   e.y=ty;e.x=x;e._fixedX=x;e._lvlY=sy;
   if(e._modTurret){e._modTurret.mapX=x;e._modTurret.mapY=sy;}
   return true;
  }
 }
 e.y=born;
 return false;}
function v31Init(e,model,options={}){
 const cfg=V31.config[model],oldHp=e.hp;e.w=cfg[0];e.h=cfg[1];e._drawW=e.w;e._drawH=e.h;
 const A=e._v31={id:++V31.serial,model,age:0,head:Math.PI/2,phase:'entry',phaseT:0,cd:.85,round:0,cycles:0,
 homeX:e.x,homeY:Math.max(PLAY.y+95,e.y),side:e.x<worldWidth()/2?1:-1,spin:0,pose:0,beams:[],fast:model==='minelayer'?Math.random()<.8:false,role:options._v31Role||'guns'};
 // Balanced crisp HP caps for Stage 2 roster:
 // Thunder Lance & Volcanic Interceptor are high-HP arcade elites; Carrier has near-miniboss HP (no boss bar).
 const rRank=v31Rank();
 const hpCaps={
  ash:[3,4,5],skimmer:[5,6,7],wasp:[3,4,5],basalt:[7,9,11],
  thunder:[28,36,44],interceptor:[26,34,42],crucible:[11,14,17],
  minelayer:[6,8,10],carrier:[540,720,920],elite:[7,9,11],disc:[14,18,22]
 };
 const capRow=hpCaps[model];
 const tunedHp=capRow?capRow[rRank]:oldHp;
 e.hp=tunedHp;e.maxhp=e._maxhp=tunedHp;e.shoots=false;e.armed=false;e.fk=null;e.fireCd=999;
 e.pattern='volc';e._volc=e._volc||e.type;e._noSep=true;e.spin=0;e._frFlight=false;
 for(const k of ['_dr','_cn','_ai','_af10Jet','_ac10Ram','_fireJet1002','_jetManeuver','_entry','_s2Act','_biomePlate'])delete e[k];
 if(model==='skimmer'&&!options.inPlace){
  if(e.x<camLeftX())A.sidePass=1;
  else if(e.x>camRightX())A.sidePass=-1;
  if(A.sidePass)A.cd=.22;
 }
 if(model==='crucible'){delete e._esh;enemyShieldEquip(e,'bubble_fire',Math.max(8,Math.ceil(oldHp*.7)),{once:true,drawScale:1.35});}
 else if(['ash','disc','skimmer','thunder','interceptor','wasp','minelayer','carrier','snake','elite'].includes(model))delete e._esh;
 if(model==='thunder'||model==='interceptor'||model==='carrier'||model==='elite'||model==='ash')e._v31KeepOffscreen=true;
 if(model==='carrier'){
  const cx=(camLeftX()+camRightX())/2;
  A.homeX=cx;A.scale=options.inPlace?1.0:1.68;A.waveNum=0;A.door=0;A.turbX=0;A.turbY=0;A.hitFlash=0;
  e.score=15000;
  if(!options.inPlace){
   // Starts with a fast high-altitude Stage-6-style Harrier flyover from below/behind heading NORTH!
   e.x=cx;e.y=VH+240;A.head=-Math.PI/2;A.phase='overflight';A.phaseT=0;
   e._noHit=true;e._noBodyContact=true;
   Audio.SFX.jetDash?.();
  }else{
   e.x=cx;e.y=PLAY.y+130;A.head=Math.PI/2;A.phase='approach';A.scale=1.0;
  }
 }
 if(model==='snake'){e._noBodyContact=true;A.side=e.x<worldWidth()/2?1:-1;e.x=A.side>0?camLeftX()+35:camRightX()-35;e.y=VH*.72;A.phase='erupt';A.homeY=e.y;A.cross=0;}
 if((model==='maw'||model==='pod')&&!options.inPlace){
  const sy=levelSrcY()+e.y;
  e.x=s2SpewerFlankX(e.x,sy);
  A.homeX=e.x;
 }
 v31Log(e,'spawn',{model,hp:oldHp});return A;
}
spawnEnemy=function(type,x,y,options={}){
 if(['eye','magmaeye','magmaorb'].includes(type)){v31Log(null,'retired-spawn-rejected',{type});return null;}
 if(run.stage===2&&!options._forceRetired&&['cruc','pod','miner'].includes(type)){v31Log(null,'stage2-cut-rejected',{type});return null;}
 // Cap Stage 2 large jets to at most 2 simultaneously on screen (downgrade excess heavy spawns to a brisk wasp).
 if(run.stage===2){
  const wantModel=type.startsWith('v31elite_')?'elite':V31.models[type];
  if(wantModel&&V31_LARGE_JETS.has(wantModel)&&wantModel!=='carrier'){
   const activeLarge=enemies.filter(o=>o&&!o.dead&&o._dyingT==null&&o._v31&&V31_LARGE_JETS.has(o._v31.model)).length;
   if(activeLarge>=2){
    const activeSmall=enemies.filter(o=>o&&!o.dead&&o._dyingT==null&&o._v31&&!V31_LARGE_JETS.has(o._v31.model)).length;
    if(activeSmall>=4)return null;
    type='cinderwasp';
   }
  }
 }
 const elite=type.startsWith('v31elite_'),snake=type==='lavasnake',e=V31.base.spawn.call(this,elite?'cruc':snake?'crawl':type,x,y,options);
 if(!e||run.stage!==2)return e;
 if(e._modTurret){e._v31Turret=true;e._drawW=e._drawH=e.w*1.27;if(!v31PlaceTurret(e,e.x+(e._modTurret.weapon==='laser'?14:0))){e.dead=true;e.dropOk=false;return null;}return e;}
 const model=elite?'elite':V31.models[type]||V31.models[e.type];if(!model)return e;
 if(elite)e.type=type;if(type==='crawl'||snake)e.type='lavasnake';v31Init(e,model,options);return e;
};
enemyEntrySweep=function(e){if(e?._v31)return;return V31.base.entry.apply(this,arguments);};
eb11OwnsRoute=function(e){return !!e?._v31||V31.base.route.apply(this,arguments);};
ai27End=function(e,previous){if(e?._v31&&e._ai27)e._ai27.dx=0;return V31.base.aiEnd.apply(this,arguments);};
function v31Mode(e,phase){const A=e._v31;A.phase=phase;A.phaseT=0;A.round=0;A.cd=0;v31Log(e,phase);}
function v31Fly(e,tx,ty,speed,turn,dt){const A=e._v31,a=Math.atan2(ty-e.y,tx-e.x);A.head+=clamp(s1aAngle(a-A.head),-turn*dt,turn*dt);
 const x=e.x,y=e.y;e.x+=Math.cos(A.head)*speed*dt;e.y+=Math.sin(A.head)*speed*dt;e.vx=(e.x-x)/Math.max(dt,.001)/60;e.vy=(e.y-y)/Math.max(dt,.001)/60;}
function v31Tell(e,duration=.9){const A=e._v31;if(A.phase!=='tell'){v31Mode(e,'tell');A.dur=duration;A.target={...targetShip(e.x,e.y)};Audio.SFX.bossWeaponCharge?.();}
 combatWarningTick(e,'v31',A.phaseT,A.dur);return A.phaseT>=A.dur;}
function v31Beam(e,p,life=.65,width=12,length=900){const A=e._v31;A.beams.push({p:{...p},t:0,life,width,length});v31Flash(e,p,46);v31Log(e,'beam',{x:p.x,y:p.y,a:p.angle});}
function v31BeamTick(e,dt){const A=e._v31;for(const b of A.beams){b.t+=dt;if(b.t>b.life)continue;
 for(const seat of seatList())withSeat(seat,()=>{if(player.dead||player.out)return;const dx=player.x-b.p.x,dy=player.y-b.p.y,c=Math.cos(b.p.angle),s=Math.sin(b.p.angle),along=dx*c+dy*s,across=Math.abs(-dx*s+dy*c);
  if(along>0&&along<b.length&&across<(b.flame?(10+along*.16):b.width/2)+(player._hx||8))playerHit(b.flame?'Volcanic flamethrower':'Fire-infused laser');});}
 A.beams=A.beams.filter(b=>b.t<b.life);}
function v31Drop(e,p,tx,ty,warn=1.5,warhead=false){
 const q=groundTargetingSpawn({kind:'missile',x:tx,y:ty,owner:e,track:false,lane:false,warn,radius:warhead?26:23,size:warhead?64:58,active:.38,
 sound:'magmaOrb',shake:warhead?4:3,onImpact:g=>{
  explode(g.x,g.y,warhead?68:55,'red','fireball');
  if(warhead)V31.bursts.push({x:g.x,y:g.y,t:0,life:0.42,size:112});
 }});
 const b=v31Shot(e,{...p,noFlash:true},warhead?'warhead':'orb',0,true);if(b){b.vx=b.vy=b.spd=0;b.homing=false;b.life=warn+.3;b._v31Arc=q;b._shootable=true;b._weaponProof=false;b.hp=warhead?2:3;}
 q._v31Drop={p:{...p},bullet:b,warhead:!!warhead};if(efxClock-(e._v31.lastDropFlash??-9)>.08){v31Flash(e,p,38);e._v31.lastDropFlash=efxClock;}
 Audio.SFX.bombDrop?.();v31Log(e,warhead?'lava-warhead':'volcano-orb',{x:p.x,y:p.y,tx,ty});return q;}
function v31SeparateAir(e,dt){
 // Gentle anti-stacking separation between active Stage 2 regular aircraft so squads hold clean lanes.
 // Never clamp climbing/offscreen-curving elites during launch_curve or zigzag_wait!
 const A=e._v31;if(!A||['exit','launch_curve','zigzag_wait'].includes(A.phase)||A.sidePass)return;
 const minDist=Math.max(58,(e.w||64)*0.82);
 let pushX=0,pushY=0;
 for(const o of enemies){
  if(!o||o===e||o.dead||o._dyingT!=null||!o._v31||o._v31.model==='carrier'||o._v31.model==='maw'||o._v31.model==='pod'||o._v31.model==='snake')continue;
  const dx=e.x-o.x,dy=e.y-o.y,d=Math.hypot(dx,dy);
  if(d>0.5&&d<minDist){const f=(minDist-d)/minDist;pushX+=(dx/d)*f*110;pushY+=(dy/d)*f*55;}
  else if(d<=0.5){pushX+=(A.id%2?1:-1)*60;}
 }
 if(pushX||pushY){
  const L=camLeftX()+36,R=camRightX()-36;
  e.x=clamp(e.x+pushX*dt,L,R);
  e.y=clamp(e.y+pushY*dt,PLAY.y-80,VH-45);
 }
}
function v31Aligned(e,target,tol=0.34){
 const want=Math.atan2(target.y-e.y,target.x-e.x);
 return Math.abs(s1aAngle(want-e._v31.head))<=tol;
}
function v31DashTrail(e,color='#ff7a22'){
 // Crisp glowing ember/plasma afterburner wake during high-speed dash, juke & kamikaze maneuvers.
 if(typeof spark==='function'){
  const a=e._v31.head+Math.PI;
  const tx=e.x+Math.cos(a)*(e.w*0.36),ty=e.y+Math.sin(a)*(e.h*0.36);
  spark(tx+(Math.random()-.5)*10,ty+(Math.random()-.5)*10,color,2);
 }
}
function v31SkimmerPass(e,dt,rank,left,right){
 const A=e._v31,side=A.sidePass,speed=[280,310,340][rank];
 // Leave enough room for the entire hull and its shadow before turning.
 const edge=side>0?right:left,clear=Math.ceil(v31Size(e)*.62)+8;
 if(A.returnTime!=null){
  // A moving camera cannot expose a fighter during its offscreen turn.
  e.x=side>0?Math.max(e.x,edge+clear):Math.min(e.x,edge-clear);
  e.vx=e.vy=0;A.returnTime-=dt;
  if(A.returnTime>0)return;
  A.returnTime=null;A.sidePass=-side;A.returned=true;
  A.slashVy=[75,95,115][rank]; // Return pass executes a fast diagonal slash-dash across the arena!
  A.head=Math.atan2(A.slashVy,A.sidePass*speed*1.12);A.visibleOnPass=0;A.cd=.12;
  Audio.SFX.jetDash?.();
  v31Log(e,'skimmer-return',{direction:A.sidePass});
  return;
 }
 const vx=side*speed*(A.returned?1.12:1),vy=A.returned?(A.slashVy||85):0;
 A.head=Math.atan2(vy,vx);
 e.x+=vx*dt;e.y+=vy*dt;e.vx=vx/60;e.vy=vy/60;A.cd-=dt;
 if(A.returned&&Math.random()<.45)v31DashTrail(e,'#ff6a1a');
 const room=regularJetAttackRoom(e,33);
 A.visibleOnPass=room?(A.visibleOnPass||0)+dt:0;
 if(A.cd<=0&&A.visibleOnPass>=.12&&eb11Ready(e)){
  const guns=v31Model(e).guns;
  const visible=guns.every((_,i)=>{const p=v31Gun(e,i);return p.x>=left+4&&p.x<=right-4;});
  if(visible){
   // Lava Skimmer fires dual HQ Fire/Napalm Missiles + drops a Lava Warhead Bomb on its pass!
   v31Pair(e,'fire_missile',3.55);
   if(!A.droppedWarhead&&e.x>left+80&&e.x<right-80){
    A.droppedWarhead=true;
    const T=targetShip(e.x,e.y);
    v31Drop(e,{x:e.x,y:e.y+10,angle:Math.PI/2},clamp(T.x+(Math.random()-.5)*44,left+42,right-42),clamp(T.y-18,PLAY.y+160,VH-46),[1.18,1.02,0.90][rank],true);
   }
   A.cd=turretInterval15(.54,[.62,.48,.38][rank]);
  }
 }
 if(side*(e.x-edge)>=clear||e.y>VH+90){
  if(A.returned)e.dead=true;
  else{e.x=edge+side*clear;A.returnTime=.24;v31Log(e,'skimmer-leave',{direction:side});}
 }
 if(A.age>9)e.dead=true;
}
function v31Aircraft(e,dt){if(e._cp12)return;const A=e._v31,K=A.model,r=v31Rank(),T=targetShip(e.x,e.y),left=camLeftX(),right=camRightX();
 if(K==='skimmer'&&A.sidePass)return v31SkimmerPass(e,dt,r,left,right);
 if(K==='ash'){
  // First-Wave Volcanic Warhead Dropper & Napalm Missile Predator (NEVER stops dead in mid-air!):
  // Drops HQ Lava Warhead Bombs + fires HQ Fire/Napalm Missiles while executing nonstop kamikaze banking passes!
  if(A.phase==='entry'){
   v31Fly(e,clamp(A.homeX+A.side*65,left+54,right-54),PLAY.y+120,[255,280,305][r],4.0,dt);
   if(e.y>PLAY.y+72)v31Mode(e,'swoop');
  }else if(A.phase==='swoop'){
   const arcX=clamp(T.x+Math.sin(A.phaseT*2.5+A.id)*125,left+48,right-48);
   const arcY=clamp(PLAY.y+125+Math.sin(A.phaseT*2.0)*55,PLAY.y+68,VH*0.46);
   v31Fly(e,arcX,arcY,[255,282,310][r],4.4,dt);
   A.cd-=dt;
   if(A.cd<=0&&e.y>PLAY.y+30&&Math.hypot(T.x-e.x,T.y-e.y)>85&&v31Aligned(e,T,0.52)){
    // Drop a Lava Warhead Bomb on first pass, and launch HQ Fire/Napalm Missiles!
    if(!A.warheadDropped){
     A.warheadDropped=true;
     v31Drop(e,{x:e.x,y:e.y+10,angle:A.head},clamp(T.x+(A.side*26),left+42,right-42),clamp(T.y-12,PLAY.y+165,VH-44),[1.12,0.98,0.86][r],true);
    }
    v31Pair(e,'fire_missile',3.65);
    A.cd=turretInterval15(.56,[.64,.52,.42][r]);
   }
   if(!A.dashed&&A.phaseT>[0.95,.82,.72][r]){
    A.dashed=true;
    const dir=(e.x>(left+right)/2)?-1:1;
    A.dashTarget={x:clamp(e.x+dir*(135+r*22),left+46,right-46),y:clamp(e.y+34,PLAY.y+72,VH*0.46)};
    v31Mode(e,'dash');Audio.SFX.jetDash?.();
   }else if(A.dashed&&A.phaseT>[1.05,.92,.80][r]){
    v31Mode(e,'tell');A.dur=[.48,.42,.36][r];A.target={x:T.x,y:Math.min(VH-24,T.y+25)};Audio.SFX.bossWeaponCharge?.();
   }
  }else if(A.phase==='dash'){
   v31Fly(e,A.dashTarget.x,A.dashTarget.y,[430,465,500][r],7.5,dt);
   if(Math.random()<.65)v31DashTrail(e,'#ff7a22');
   if(A.phaseT>=0.38||Math.hypot(A.dashTarget.x-e.x,A.dashTarget.y-e.y)<22){
    v31Mode(e,'swoop');A.cd=0.06;
    if(v31Aligned(e,T,0.75))v31Pair(e,'fire_missile',3.8);
   }
  }else if(A.phase==='tell'){
   // NEVER stops! Keeps sweeping forward at high speed while lining up kamikaze dive!
   v31Fly(e,A.target.x,A.target.y,[195,215,235][r],6.2,dt);
   if(Math.random()<.45)v31DashTrail(e,'#ff6622');
   combatWarningTick(e,'v31',A.phaseT,A.dur);
   if(A.phaseT>=A.dur){v31Mode(e,'kamikaze');A.commit={x:T.x,y:Math.min(VH+80,T.y+120)};Audio.SFX.jetDash?.();}
  }else if(A.phase==='kamikaze'){
   v31Fly(e,A.commit.x,A.commit.y+190,[405,440,475][r],1.8,dt);
   if(Math.random()<.75)v31DashTrail(e,'#ff4411');
   if(e.y>VH+75){
    // Arcade-101: loop back from top/side once if still alive, facing direction of flight!
    A.cycles=(A.cycles||0)+1;
    if(A.cycles<2){
     e.x=clamp(T.x+(A.side*110),left+56,right-56);e.y=PLAY.y-52;A.head=Math.PI/2;A.warheadDropped=false;A.dashed=false;
     v31Mode(e,'entry');
    }else{v31Mode(e,'exit');}
   }
  }else{
   v31Fly(e,e.x+Math.cos(A.head)*240,VH+180,380,2.2,dt);
  }
  v31SeparateAir(e,dt);
 }else if(K==='basalt'){
  // Heavy Lava Warhead Carpet Bomber: staggered left-center-right HQ Lava Warhead drops -> afterburner escape!
  const home=A.homeX;
  const ready=regularJetAttackRoom(e,42),drops=r?2:1;
  const step=clamp(home-e.x,-92*dt,92*dt);
  const escaping=A.round>=drops;
  e.x+=step;e.y+=(escaping?[210,235,260][r]:[86,96,108][r])*dt;A.head=Math.PI/2;A.cd-=dt;
  if(escaping){A.phase='boost';if(Math.random()<.55)v31DashTrail(e,'#ff5511');}
  if(ready&&eb11Ready(e)&&A.cd<=0&&A.round<drops&&e.y<VH*.58){
   const pattern=r>=1?[-1,0,1]:[-1,1];
   for(const side of pattern){
    const p=v31Gun(e,side<0?0:1);
    const tx=clamp(e.x+side*68+(side===0?(T.x-e.x)*0.25:0),left+38,right-38);
    const ty=clamp(T.y-30+side*38,PLAY.y+150,VH-42);
    v31Drop(e,p,tx,ty,[1.12,0.98,0.86][r]+Math.abs(side)*0.10,true);
   }
   A.round++;A.cd=[1.20,1.08,0.95][r];
  }
  if(e.y>VH+105||A.age>10)e.dead=true;
 }else if(K==='skimmer'||K==='wasp'||K==='elite'){
  if(K==='elite'){
   // OFFICIAL ELITE UNIT RULESET — STAGE 2 VOLCANIC CARRIER ELITE TRIO:
   // - 'blaze'   (Magma Orb Elite): Launches animated Magma Orbs that burst into hot lava shrapnel!
   // - 'striker' (Missile Specialist Elite): Multi-lock target retinas -> homing HQ Fire/Napalm Missiles!
   // - 'nova'    (Stealth / Heavy Gunner Elite): Optical cloak shimmer -> uncloak retina ambush + heavy non-shootable slugs!
   // ALL 3: Curve L/R -> rotate north off-screen -> return in zig-zag formations -> incoming-fire evasion -> kamikaze dive!
   const role=A.role||'striker';
   const curveSide=A.curveSide||(A.id%2?1:-1);
   const slot=A.slot||0;
   // Universal Elite Rule: incoming-fire tactical sidestep evasion (cooldown-gated, scales with difficulty!)
   A.evCd=Math.max(0,(A.evCd||0)-dt);
   if(A.evT>0){
    A.evT-=dt;
    e.x=clamp(e.x+(A.evDir||1)*255*dt,left+44,right-44);
    if(Math.random()<.7)v31DashTrail(e,role==='nova'?'#99ccff':'#ffaa22');
   }else if(A.evCd<=0&&(A.phase==='zigzag'||A.phase==='kamikaze')&&e.y>PLAY.y+35&&e.y<VH*0.65){
    const evChance=[0.22,0.45,0.68][r];
    for(const pb of pBullets){
     if(!pb||pb.dead||(pb.vy||0)>=0)continue;
     const dx=pb.x-e.x,dy=pb.y-e.y;
     if(dy>0&&dy<115&&Math.abs(dx)<38){
      A.evCd=[2.4,1.8,1.35][r];
      if(Math.random()<evChance){
       A.evT=0.22;A.evDir=dx>0?-1:1;
       if(e.x<left+90)A.evDir=1;else if(e.x>right-90)A.evDir=-1;
       Audio.SFX.jetDash?.();
      }
      break;
     }
    }
   }
   // Stealth Fighter Elite ('nova'): optical cloak shimmer while maneuvering, uncloaks bright right on attack!
   if(role==='nova'){
    const wantCloak=(A.phase==='zigzag'&&A.cd>0.26);
    A.stealthAlpha=lerp(A.stealthAlpha??1,wantCloak?0.30:1.0,Math.min(1,dt*8));
   }else A.stealthAlpha=1.0;

   if(A.phase==='entry'||A.phase==='launch_curve'){
    if(A.phase==='entry'){A.phase='launch_curve';A.phaseT=0;A.head=Math.PI/2;}
    // Scale smoothly OUT from deep inside the dark Harrier hangar bay (0.28 -> 1.0 over 0.44s)!
    if(A.launchScaleT!=null&&A.launchScaleT<0.44){
     A.launchScaleT+=dt;
     const su=clamp(A.launchScaleT/0.44,0,1);
     const easeOut=1-Math.pow(1-su,2.4);
     A.scale=lerp(0.28,1.0,easeOut);
     e._noHit=su<0.45;
    }else{
     A.scale=1.0;e._noHit=false;
    }
    if(A.phaseT<0.30){
     const su=clamp(A.phaseT/0.30,0,1);
     const spd=lerp(130,[260,280,300][r],su);
     e.x+=Math.cos(A.head)*spd*dt;e.y+=Math.sin(A.head)*spd*dt;
     e.vx=(Math.cos(A.head)*spd)/60;e.vy=(Math.sin(A.head)*spd)/60;
    }else{
     const turnRate=curveSide*(4.4+0.35*r);
     const diffToNorth=s1aAngle(-Math.PI/2-A.head);
     if(Math.abs(diffToNorth)>0.16){
      A.head+=clamp(Math.sign(curveSide)*Math.abs(turnRate)*dt,-Math.abs(turnRate)*dt,Math.abs(turnRate)*dt);
     }else{
      A.head=-Math.PI/2;
     }
     const spd=lerp([265,285,310][r],[395,425,455][r],clamp((A.phaseT-0.30)/0.75,0,1));
     e.x=clamp(e.x+Math.cos(A.head)*spd*dt,left-40,right+40);
     e.y+=Math.sin(A.head)*spd*dt;
     e.vx=(Math.cos(A.head)*spd)/60;e.vy=(Math.sin(A.head)*spd)/60;
    }
    if(Math.random()<.72)v31DashTrail(e,role==='nova'?'#88ccff':role==='blaze'?'#ff6611':'#ff3322');
    // Fly ALL the way cleanly off the TRUE visible top edge (viewTopY() - 95) — zero top-edge hangup!
    const topEdge=(typeof viewTopY==='function'?viewTopY():0);
    if(e.y<topEdge-95||A.phaseT>2.4){
     const formX=clamp((left+right)/2+(slot-1)*135,left+64,right-64);
     A.offStartX=e.x;A.offTargetX=formX;
     A.zigDir=formX<(left+right)/2?1:-1;A.zigLegs=0;A.zigT=0;
     e.y=topEdge-110;
     v31Mode(e,'zigzag_wait');A.waitDur=0.52+slot*0.22;
    }
   }else if(A.phase==='zigzag_wait'){
    // Stay 100% off-screen above the true visible top edge while executing the off-screen U-turn!
    const topEdge=(typeof viewTopY==='function'?viewTopY():0);
    const u=clamp(A.phaseT/Math.max(0.1,A.waitDur),0,1);
    const ease=u*u*(3-2*u);
    e.x=lerp(A.offStartX??e.x,A.offTargetX??((left+right)/2),ease);
    e.y=topEdge-115;
    const diveAng=Math.atan2(1.0,A.zigDir*0.72);
    A.head=diveAng;
    e.vx=0;e.vy=0;
    if(u>=1){
     e.x=A.offTargetX??e.x;e.y=topEdge-68;A.head=diveAng;
     v31Mode(e,'zigzag');A.cd=0.38+slot*0.14;
    }
   }else if(A.phase==='zigzag'){
    A.zigT=(A.zigT||0)+dt;
    if(A.zigT>=[0.66,0.58,0.52][r]){
     A.zigT=0;A.zigDir=-(A.zigDir||1);A.zigLegs=(A.zigLegs||0)+1;
     Audio.SFX.jetDash?.();
    }
    if(e.x<left+58&&A.zigDir<0){A.zigDir=1;A.zigT=0;}
    if(e.x>right-58&&A.zigDir>0){A.zigDir=-1;A.zigT=0;}
    const spd=[285,315,345][r];
    const tx=e.x+A.zigDir*220,ty=e.y+155;
    v31Fly(e,tx,ty,spd,7.2,dt);
    if(Math.random()<.55)v31DashTrail(e,role==='nova'?'#88ccff':role==='blaze'?'#ff6611':'#ff4a18');
    A.cd-=dt;
    if(A.cd<=0&&e.y>PLAY.y+28&&e.y<VH*0.64){
     if(role==='blaze'){
      // MAGMA ORB ELITE: fires palette-matched obsidian/gold magma orbs that split into matching pellets!
      for(const off of [-0.18,0.18]){
       const p=v31Gun(e,off<0?0:1);
       const a=Math.atan2(T.y-p.y,T.x-p.x)+off;
       eBullets.push({
        x:p.x,y:p.y,vx:Math.cos(a)*3.15,vy:Math.sin(a)*3.15,w:20,h:20,dmg:1,t:0,kind:'s2slag',
        _v31Kind:'elite_orb',_bf22Theme:'v31_hq',_lavaPhase:Math.random()*8,_shootable:true,_energyOrdnance:true,hp:2,_noArsenal:true,
        _v31MagmaSplit:{t:0,at:0.95}
       });
       v31Flash(e,{x:p.x,y:p.y,angle:a},38);
      }
      Audio.SFX.magmaOrb?.();
     }else if(role==='striker'){
      // MISSILE SPECIALIST ELITE: multi-lock target retina -> curving & homing HQ Fire/Napalm Missiles!
      if(typeof enemyLockOn==='function'){
       enemyLockOn(e,[.50,.42,.35][r],{fire:()=>{if(v31Alive(e)){v31Pair(e,'fire_missile',3.7);}}});
      }else v31Pair(e,'fire_missile',3.7);
     }else{
      // STEALTH / HEAVY GUNNER ELITE: snaps out of cloak with retina lock + non-shootable heavy AP slug fan!
      A.stealthAlpha=1.0;
      if(typeof enemyLockOn==='function'){
       enemyLockOn(e,[.42,.36,.30][r],{fire:()=>{
        if(!v31Alive(e))return;
        for(const off of [-.14,0,.14]){const p=v31Gun(e,off<0?0:1);p.angle=Math.atan2(T.y-p.y,T.x-p.x)+off;v31Shot(e,p,'slug',5.6,off!==0);}
       }});
      }else{
       for(const off of [-.14,0,.14]){const p=v31Gun(e,off<0?0:1);p.angle=Math.atan2(T.y-p.y,T.x-p.x)+off;v31Shot(e,p,'slug',5.6,off!==0);}
      }
     }
     A.round++;A.cd=[.88,.74,.62][r];
    }
    if(A.zigLegs>=3||e.y>VH*0.54){
     A.diveTarget={x:clamp(T.x,left+44,right-44),y:VH+160};
     A.cd=0.08;
     if(typeof enemyLockOn==='function')enemyLockOn(e,0.34,{fire:()=>{if(v31Alive(e))v31Pair(e,'fire_missile',3.85);}});
     Audio.SFX.jetDash?.();
     v31Mode(e,'kamikaze');
    }
   }else if(A.phase==='kamikaze'){
    A.stealthAlpha=1.0;
    const tx=A.phaseT<0.45?clamp(T.x,left+44,right-44):A.diveTarget.x;
    v31Fly(e,tx,VH+170,[395,430,468][r],3.2,dt);
    if(Math.random()<.80)v31DashTrail(e,'#ff2c14');
    A.cd-=dt;
    if(A.cd<=0&&e.y>PLAY.y+35&&e.y<VH*0.76&&v31Aligned(e,T,0.62)){
     v31Pair(e,'slug',5.5);
     A.cd=[.34,.28,.22][r];
    }
    if(e.y>VH+68||e.x<left-68||e.x>right+68){
     A.cycles=(A.cycles||0)+1;
     if(A.cycles<2){
      const topEdge=(typeof viewTopY==='function'?viewTopY():0);
      e.x=clamp(T.x+(slot-1)*95,left+64,right-64);e.y=topEdge-68;
      A.zigDir=-curveSide;A.zigLegs=0;A.zigT=0;A.head=Math.atan2(1.0,A.zigDir*0.72);
      v31Mode(e,'zigzag');A.cd=0.35;
     }else{v31Mode(e,'exit');}
    }
   }else{
    v31Fly(e,A.side>0?right+210:left-210,PLAY.y-140,390,3.2,dt);
    if(Math.random()<.55)v31DashTrail(e,'#ff3a22');
   }
   v31SeparateAir(e,dt);
  }else{
  // Crisp volcanic strike craft (Skimmer fires DUAL HQ FIRE/NAPALM MISSILES + warhead; Wasp fires pincer bursts + juke dash!)
  const duration=K==='wasp'?5.0:5.2;
  if(A.phase==='entry'&&e.y>PLAY.y+58)v31Mode(e,'curve');
  if(A.age>duration&&A.phase!=='exit'&&A.phase!=='juke')v31Mode(e,'exit');
  if(A.phase==='juke'){
   v31Fly(e,A.jukeTarget.x,A.jukeTarget.y,[420,455,490][r],7.2,dt);
   if(Math.random()<.65)v31DashTrail(e,'#ff8822');
   if(A.phaseT>=0.36||Math.hypot(A.jukeTarget.x-e.x,A.jukeTarget.y-e.y)<22){
    v31Mode(e,A.age>duration-0.8?'exit':'curve');A.cd=0.08;
   }
  }else{
   const speed=K==='wasp'?[245,272,300][r]:[260,288,315][r];
   const a=A.phaseT*(K==='wasp'?2.4:1.8)+A.id*.9;
   const tx=A.phase==='entry'?clamp(A.homeX,left+60,right-60):A.phase==='exit'?(A.side>0?right+210:left-210):clamp((left+right)/2+Math.sin(a)*(right-left)*.38,left+52,right-52),
    ty=A.phase==='exit'?VH+160:A.phase==='entry'?PLAY.y+130:PLAY.y+130+Math.cos(a*.95)*74+A.phaseT*28;
   v31Fly(e,tx,ty,A.phase==='exit'?speed*1.35:speed,3.8,dt);
   if(A.phase==='exit'&&Math.random()<.45)v31DashTrail(e,'#ff7722');
   A.cd-=dt;
   if(A.cd<=0&&A.phase!=='exit'&&e.y>PLAY.y+35&&e.y<VH*0.66&&v31Aligned(e,T,0.52)){
    if(K==='skimmer'){
     // Dual HQ Fire/Napalm Missiles + Lava Warhead Bomb!
     v31Pair(e,'fire_missile',3.55);
     if(!A.droppedWarhead){
      A.droppedWarhead=true;
      v31Drop(e,{x:e.x,y:e.y+10,angle:A.head},clamp(T.x,left+44,right-44),clamp(T.y-15,PLAY.y+160,VH-46),[1.15,1.00,0.88][r],true);
     }
     A.round++;A.cd=[.95,.78,.64][r];
    }else{
     const off=(A.round%3-1)*0.09;
     for(let i=0;i<2;i++){const p=v31Gun(e,i);p.angle=A.head+off;v31Shot(e,p,'slug',5.2,i>0);}
     A.round++;
     if(A.round%3===0){
      if(!A.juked&&A.age<duration-1.2){
       A.juked=true;const dir=e.x>(left+right)/2?-1:1;
       A.jukeTarget={x:clamp(e.x+dir*125,left+48,right-48),y:clamp(e.y+36,PLAY.y+75,VH*0.52)};
       v31Mode(e,'juke');Audio.SFX.jetDash?.();
      }else A.cd=[.82,.66,.52][r];
     }else A.cd=[.14,.11,.09][r];
    }
   }
  }
  v31SeparateAir(e,dt);
  }
 }else if(K==='thunder'||K==='interceptor'||K==='crucible'){
  // HIGH-HP ARCADE-101 ELITES (NEVER stop dead in mid-air!):
  // Always keep flying momentum facing their flight vector; fly past & over Axel -> loop back north
  // ahead of Axel firing shootable curving Fire/Napalm Homing Rockets!
  const want=Math.atan2(T.y-e.y,T.x-e.x);
  if(A.phase==='entry'){
   v31Fly(e,clamp(A.homeX,left+82,right-82),PLAY.y+135,[235,260,285][r],3.8,dt);
   if(e.y>PLAY.y+96){
    v31Mode(e,'tell');A.dur=[.62,.52,.44][r];A.target={x:T.x,y:T.y};
    // Elite Jet target lock-on retina onto Axel before its opening attack!
    if(typeof enemyLockOn==='function')enemyLockOn(e,A.dur,{fire:()=>{if(v31Alive(e))v31Pair(e,'fire_missile',3.55);}});
   }
  }else if(A.phase==='tell'){
   // NEVER stops! Smoothly curves toward player at cruise speed while locking target!
   v31Fly(e,T.x,T.y,[175,195,215][r],5.6,dt);
   A.target={x:e.x+Math.cos(A.head)*640,y:e.y+Math.sin(A.head)*640};
   combatWarningTick(e,'v31',A.phaseT,A.dur);
   if(A.phaseT>=A.dur){v31Mode(e,'burst');A.cd=0;}
  }else if(A.phase==='burst'){
   // Continues flying forward along its firing vector while unleashing bursts!
   v31Fly(e,e.x+Math.cos(A.head)*220,e.y+Math.sin(A.head)*220,[185,205,225][r],2.6,dt);
   A.cd-=dt;
   if(A.cd<=0){
    if(K==='interceptor'){
     const guns=v31Model(e).guns,spread=[-0.16,0,0,0.16];
     for(let gi=0;gi<guns.length;gi++){const p=v31Gun(e,gi);p.angle=A.head+(spread[gi]||0);v31Shot(e,p,'slug',gi===1||gi===2?5.6:4.9,gi>0);}
     A.round++;A.cd=[.16,.13,.11][r];
    }else{
     if(A.round===2){for(const off of [-.15,0,.15]){const p=v31Gun(e,off<0?0:1);p.angle=A.head+off;v31Shot(e,p,'thunder_slug',5.4,off!==0);}}
     else v31Pair(e,'thunder_slug',5.5);
     A.round++;A.cd=[.14,.11,.09][r];
    }
    if(A.round>=3){
     if(A.fromAmbush){
      A.ambushCount=(A.ambushCount||0)+1;
      A.fromAmbush=false;
      if(A.ambushCount>=2)v31Mode(e,'exit');
      else{v31Mode(e,'flypast');Audio.SFX.jetDash?.();}
     }else{
      v31Mode(e,'flypast');Audio.SFX.jetDash?.();
     }
    }
   }
  }else if(A.phase==='flypast'){
   const tx=clamp(T.x+(A.side*34),left+68,right-68);
   v31Fly(e,tx,VH+170,[420,455,495][r],2.6,dt);
   if(Math.random()<.78)v31DashTrail(e,K==='thunder'?'#44aaff':'#ff5a22');
   if(e.y>=VH+74){
    e.x=clamp((left+right)/2+((A.id%2?-1:1)*55),left+85,right-85);
    e.y=VH+68;
    A.head=-Math.PI/2;
    v31Mode(e,'reenter_north');
    Audio.SFX.jetDash?.();
   }
  }else if(A.phase==='reenter_north'){
   const wx=clamp(e.x+Math.sin(A.phaseT*2.8)*90,left+72,right-72);
   v31Fly(e,wx,PLAY.y+120,[290,318,345][r],3.6,dt);
   if(Math.random()<.65)v31DashTrail(e,K==='thunder'?'#44aaff':'#ff6a22');
   if(e.y<=PLAY.y+(K==='interceptor'?195:165)){
    v31Mode(e,'north_chase');A.cd=0.32;A.chaseT=0;
   }
  }else if(A.phase==='north_chase'){
   A.chaseT=(A.chaseT||0)+dt;
   A.head+=clamp(s1aAngle(-Math.PI/2-A.head),-4.8*dt,4.8*dt);
   const cx=(left+right)/2+Math.sin(A.chaseT*1.65+A.id)*((right-left)*0.29);
   const cy=PLAY.y+(K==='interceptor'?182:154)+Math.sin(A.chaseT*1.1)*26;
   e.x=clamp(e.x+clamp(cx-e.x,-155*dt,155*dt),left+68,right-68);
   e.y+=clamp(cy-e.y,-85*dt,85*dt);
   A.cd-=dt;
   if(A.cd<=0){
    // Lock target retina onto Axel before launching twin curving shootable homing rockets!
    if(typeof enemyLockOn==='function'){
     enemyLockOn(e,[.55,.46,.38][r],{fire:()=>{if(v31Alive(e)){v31LaunchCurveRocket(e,{x:e.x-22,y:e.y-18},-1);v31LaunchCurveRocket(e,{x:e.x+22,y:e.y-18},1);}}});
    }else{
     v31LaunchCurveRocket(e,{x:e.x-22,y:e.y-18},-1);
     v31LaunchCurveRocket(e,{x:e.x+22,y:e.y-18},1);
    }
    A.round++;
    A.cd=[1.85,1.55,1.32][r];
   }
   if(K==='interceptor'&&A.chaseT>=[2.1,1.85,1.65][r]){
    v31Mode(e,'brake_trick');A.brakeTargetY=clamp(T.y-22,PLAY.y+210,VH-95);
    Audio.SFX.bossWeaponCharge?.();
   }else if(K==='thunder'&&A.chaseT>=7.2){
    v31Mode(e,'exit');Audio.SFX.jetDash?.();
   }
  }else if(A.phase==='brake_trick'){
   // Dynamic swoop-brake fakeout: slides down & banks smoothly 180 deg toward Axel without freezing!
   e.y=Math.min(VH-78,e.y+[210,235,260][r]*dt);
   e.x=clamp(e.x+clamp((T.x+(e.x<T.x?-95:95))-e.x,-145*dt,145*dt),left+68,right-68);
   if(typeof spark==='function'&&Math.random()<0.8)spark(e.x+(Math.random()-.5)*28,e.y-22,'#ffdd88',2);
   A.head+=clamp(s1aAngle(want-A.head),-6.8*dt,6.8*dt);
   if(A.phaseT>=0.82||e.y>=A.brakeTargetY){
    A.fromAmbush=true;
    v31Mode(e,'tell');A.dur=[.52,.44,.36][r];A.target={x:T.x,y:T.y};
    if(typeof enemyLockOn==='function')enemyLockOn(e,A.dur,{fire:()=>{if(v31Alive(e))v31Pair(e,'fire_missile',3.7);}});
   }
  }else{
   A.head+=clamp(s1aAngle(-Math.PI/2-A.head),-5.0*dt,5.0*dt);
   e.y-=390*dt;
   if(Math.random()<.65)v31DashTrail(e,K==='thunder'?'#44aaff':'#ff6622');
  }
  v31SeparateAir(e,dt);
 }
 if(A.phase==='exit'&&(e.x<left-160||e.x>right+160||e.y>VH+140||e.y<PLAY.y-160))e.dead=true;
}
function v31Minelayer(e,dt){const A=e._v31,r=v31Rank(),L=camLeftX(),R=camRightX();
 if(A.phase==='entry'){v31Fly(e,clamp(A.homeX,L+64,R-64),PLAY.y+165,190,3.0,dt);if(e.y>PLAY.y+115){v31Mode(e,'lay');A.cd=0;}}
 else if(A.phase==='lay'){
  v31Fly(e,clamp(A.homeX+A.side*165,L+56,R-56),PLAY.y+215,155,3.0,dt);A.cd-=dt;
  if(A.cd<=0&&A.round<4){const p=v31Gun(e);p.angle=Math.PI/2;const b=v31Shot(e,p,'mine',.22);if(b){b.life=7.5;b._v31Mine=true;b._wardenAnchor={x:p.x,y:p.y+8,life:7.5};b._wardenAnchored=true;}A.cd=.36;A.round++;}
  if(A.round>=4||A.phaseT>2.2){v31Mode(e,'boost');Audio.SFX.jetDash?.();}
 }else{v31Fly(e,A.side>0?R+190:L-190,PLAY.y-170,380+50*r,3.4,dt);if(e.x<L-100||e.x>R+100||e.y<PLAY.y-100)e.dead=true;}
}
function v31Carrier(e,dt){
 // Stage-6-scale Volcanic Harrier Carrier Set-Piece:
 // 1. Fast high-altitude flyover from below/behind heading NORTH (huge scale + deep shadow + roar)
 // 2. Slow heavy approach from the NORTH with lots of turbulence & rumble
 // 3. Opens bay doors -> releases 3 unique Carrier Elites 1-by-1 -> closes doors
 // 4. Strafes side to side -> Lifts Off scaling UP -> Scales back DOWN from north -> repeats!
 // 5. Defeated -> dramatic multi-stage Boss-style death explosion chain!
 const A=e._v31,L=camLeftX(),R=camRightX(),cx=(L+R)/2;
 if(e._v31BossDying){
  A.phaseT+=dt;A.deathExpCd=(A.deathExpCd||0)-dt;
  // Scale down & fall downward into the volcano with dying listing tilt as explosions rip across the hull!
  const deathDur=2.75,du=clamp(A.phaseT/deathDur,0,1);
  A.scale=lerp(1.0,0.52,du*du);
  A.deathTilt=Math.sin(A.phaseT*2.4)*0.12+du*0.18;
  e.x+=Math.sin(A.phaseT*38)*2.4;
  e.y+=46*dt+Math.cos(A.phaseT*33)*1.6;
  shake=Math.max(shake||0,7.5);
  e.flash=(Math.floor(A.phaseT*14)%2===0)?0.10:0;
  if(A.deathExpCd<=0){
   A.deathExpCd=0.13;
   const sc=A.scale||1;
   const ox=(Math.random()-.5)*220*sc,oy=(Math.random()-.5)*150*sc;
   if(typeof explode==='function')explode(e.x+ox,e.y+oy,(42+Math.random()*42)*sc,Math.random()<.5?'orange':'red','fireball');
   (Audio.SFX.expBig||Audio.SFX.expSmall)?.();
  }
  if(A.phaseT>=deathDur){
   if(typeof explode==='function')explode(e.x,e.y,195,'orange','fireball');
   if(typeof fxBurst==='function')fxBurst(e.x,e.y,125,{color:'#ff7a16',rings:3,chunks:18,sparks:34});
   (Audio.SFX.expBoss||Audio.SFX.expBig)?.();
   shake=Math.max(shake||0,16);
   if(typeof dropPowerup==='function'){dropPowerup(e.x-36,e.y,'shield');dropPowerup(e.x+36,e.y,'weapon');}
   e._v31BossDeathDone=true;
   V31.base.kill.call(this,e);
  }
  return;
 }
 // Decay launch bay glow/flash back to deep pitch-black between fighter launches!
 if(A.bayFlash>0)A.bayFlash=Math.max(0,A.bayFlash-dt*2.25);
 // Heavy turbulence & smoking thrusters when damaged or approaching!
 const dmgFrac=1-clamp((e.hp||0)/Math.max(1,e.maxhp||1),0,1);
 if(dmgFrac>0.45&&Math.random()<dmgFrac*0.45&&typeof spark==='function'){
  spark(e.x+(Math.random()-.5)*190,e.y+(Math.random()-.5)*110,'#ff6622',2);
 }
 if(A.phase==='overflight'){
  // Fast Stage-6-style high-altitude flyover straight over Axel heading NORTH!
  A.scale=1.68;A.head=-Math.PI/2;e._noHit=true;e._noBodyContact=true;
  const u=clamp(A.phaseT/1.55,0,1);
  e.x=cx;e.y=lerp(VH+250,-280,u);
  shake=Math.max(shake||0,Math.sin(u*Math.PI)*5.5);
  if(u>=1){
   e.x=cx;e.y=-230;A.head=Math.PI/2;A.scale=1.0;A.door=0;
   e._noHit=false;e._noBodyContact=false;
   v31Mode(e,'approach');Audio.SFX.bossWeaponCharge?.();
  }
 }else if(A.phase==='approach'||A.phase==='redescend'){
  // Slow heavy approach from the NORTH with heavy turbulence & rumble!
  const dur=A.phase==='approach'?2.65:2.15;
  const u=clamp(A.phaseT/dur,0,1),ease=u*u*(3-2*u);
  A.head=Math.PI/2;
  A.scale=A.phase==='redescend'?lerp(1.65,1.0,ease):1.0;
  const baseY=lerp(-235,PLAY.y+134,ease);
  const turb=(1-ease*0.45);
  e.x=cx+Math.sin(A.phaseT*15.5)*8.5*turb+Math.sin(A.phaseT*6.2)*12*turb;
  e.y=baseY+Math.cos(A.phaseT*19.0)*4.2*turb;
  // Not attackable (and health bar stays hidden!) until it finishes descending onto combat station!
  e._noHit=true;e._noBodyContact=true;
  shake=Math.max(shake||0,2.5*turb+0.8);
  if(typeof spark==='function'&&Math.random()<0.55)spark(e.x+(Math.random()-.5)*140,e.y-75,'#ff8833',2);
  if(u>=1){A.scale=1.0;e._noHit=false;e._noBodyContact=false;v31Mode(e,'open');Audio.SFX.furnaceServo?.();}
 }else if(A.phase==='open'){
  A.scale=1.0;A.head=Math.PI/2;
  A.doorFrac=clamp(A.phaseT/0.95,0,1);A.door=Math.min(3,Math.floor(A.doorFrac*3.99));
  e.x=cx+Math.sin(A.age*2.2)*14+Math.sin(A.age*17)*1.8;
  e.y=PLAY.y+134+Math.cos(A.age*13)*1.8;
  shake=Math.max(shake||0,1.2);
  if(A.phaseT>=0.95){A.doorFrac=1;v31Mode(e,'deploy');A.cd=0.15;A.round=0;}
 }else if(A.phase==='deploy'){
  A.scale=1.0;A.door=3;A.doorFrac=1;A.head=Math.PI/2;
  e.x=cx+Math.sin(A.age*1.9)*16+Math.sin(A.age*16)*1.8;
  e.y=PLAY.y+134+Math.cos(A.age*14)*1.8;
  A.cd-=dt;
  // Release 3 awesome Carrier Elites ONE BY ONE -> curve left/right -> rotate north off-screen -> return in zig-zag formation!
  if(A.cd<=0&&A.round<3){
   const roles=['blaze','striker','nova'];
   const role=roles[(A.round+(A.waveNum||0))%3];
   const bayY=e.y+24*(e.h/420)*(A.scale||1);
   const p={x:e.x,y:bayY,angle:Math.PI/2};
   const jet=spawnEnemy('v31elite_'+role,p.x,p.y-8,{inPlace:true,_v31Role:role});
   if(jet&&jet._v31){
    const spreadX=[-118,0,118][A.round];
    jet._v31.homeX=clamp(cx+spreadX,L+64,R-64);
    jet._v31.curveSide=(A.round%2===0)?-1:1;
    jet._v31.slot=A.round;
    jet._v31.phase='launch_curve';
    jet._v31.phaseT=0;
    jet._v31.head=Math.PI/2;
    jet._v31.scale=0.28;
    jet._v31.launchScaleT=0;
    jet._noHit=true;
    jet._v31Carrier=e;
    // Flash the dark recessed hangar bay bright molten gold ONLY when a fighter launches out!
    A.bayFlash=1.0;
    v31Flash(e,{x:p.x,y:p.y+10,angle:Math.PI/2},56);
    Audio.SFX.jetDash?.();
    v31Log(e,'deploy-jet',{role,wave:A.waveNum,index:A.round,curveSide:jet._v31.curveSide,child:jet._v31.id});
   }
   A.round++;
   A.cd=0.82;
  }
  if(A.round>=3&&A.phaseT>=2.95){A.waveNum=(A.waveNum||0)+1;v31Mode(e,'close');Audio.SFX.furnaceServo?.();}
 }else if(A.phase==='close'){
  A.scale=1.0;A.head=Math.PI/2;
  A.doorFrac=clamp(1-A.phaseT/0.88,0,1);A.door=Math.max(0,Math.ceil(A.doorFrac*3));
  e.x=cx+Math.sin(A.age*1.9)*16;
  e.y=PLAY.y+134;
  if(A.phaseT>=0.88){
   A.doorFrac=0;
   // Wave 1: REVERSE & back UP off-screen north and WAIT until Axel destroys Wave 1's elites!
   // Wave 2+: Stay in commanding center combat so Axel can tear into the Harrier and destroy it!
   if((A.waveNum||0)<=1){
    A.retreatFromX=e.x;A.retreatFromY=e.y;
    v31Mode(e,'retreat_up');Audio.SFX.jetDash?.();
   }else{
    v31Mode(e,'strafe');A.strafeDir=(A.waveNum%2?1:-1);
   }
  }
 }else if(A.phase==='retreat_up'){
  // Reverses smoothly straight UP off the top of the screen after releasing Wave 1!
  A.scale=1.0;A.head=Math.PI/2;A.door=0;A.doorFrac=0;
  const u=clamp(A.phaseT/1.35,0,1),ease=u*u;
  e.x=lerp(A.retreatFromX??cx,cx,ease)+Math.sin(A.phaseT*14)*2.0*(1-u);
  e.y=lerp(A.retreatFromY??(PLAY.y+134),-235,ease);
  e._noHit=e.y<PLAY.y-40;e._noBodyContact=e.y<PLAY.y-40;
  if(u>=1){e.x=cx;e.y=-235;e._noHit=true;e._noBodyContact=true;v31Mode(e,'wait_wave');}
 }else if(A.phase==='wait_wave'){
  // Waits off-screen north until Axel destroys the entire first batch of Carrier Elites (safety cap 18s)!
  A.scale=1.0;A.head=Math.PI/2;A.door=0;A.doorFrac=0;
  e.x=cx;e.y=-235;e._noHit=true;e._noBodyContact=true;
  const waveAlive=enemies.some(o=>o&&!o.dead&&o._v31?.model==='elite'&&o._v31Carrier===e);
  if((!waveAlive&&A.phaseT>=0.55)||A.phaseT>=18.0){
   e._noHit=false;e._noBodyContact=false;
   v31Mode(e,'approach');Audio.SFX.bossWeaponCharge?.();
  }
 }else if(A.phase==='strafe'){
  // Holds commanding center station (never orbits player!) with heavy fortress hover & turbulence rumble
  A.scale=1.0;A.head=Math.PI/2;A.door=0;A.doorFrac=0;
  const u=clamp(A.phaseT/4.4,0,1);
  e.x=cx+Math.sin(u*Math.PI*2)*22*(A.strafeDir||1)+Math.sin(A.phaseT*18)*2.0;
  e.y=PLAY.y+134+Math.sin(u*Math.PI*2)*10+Math.cos(A.phaseT*15)*1.6;
  if(u>=1){v31Mode(e,'liftoff');A.liftFromX=e.x;A.liftFromY=e.y;Audio.SFX.jetDash?.();}
 }else if(A.phase==='liftoff'){
  // "Lifts Off" scaling UP overhead into the clouds, then comes back scaling DOWN from the north!
  const u=clamp(A.phaseT/1.85,0,1),ease=u*u;
  A.scale=lerp(1.0,1.72,ease);
  e.x=lerp(A.liftFromX??cx,cx,ease);
  e.y=lerp(A.liftFromY??(PLAY.y+128),-260,ease);
  e._noHit=A.scale>1.38;e._noBodyContact=A.scale>1.38;
  shake=Math.max(shake||0,3.2*Math.sin(u*Math.PI));
  if(typeof spark==='function'&&Math.random()<0.6)spark(e.x+(Math.random()-.5)*150,e.y+95,'#ff9944',2);
  if(u>=1){e.x=cx;e.y=-235;A.scale=1.65;v31Mode(e,'redescend');}
 }
}
function v31Snake(e,dt){const A=e._v31,L=camLeftX()+35,R=camRightX()-35,r=v31Rank();
 if(A.phase==='erupt'){
  A.pose=Math.min(3,Math.floor(A.phaseT*5));if(!A.eruption){A.eruption=true;groundTargetingSpawn({kind:'lava',x:e.x,y:e.y,owner:e,track:false,lane:false,warn:.9,radius:36,size:92,active:.5,sound:'expBig',onImpact:g=>{explode(g.x,g.y,98,'red','fireball');}});}
  if(A.phaseT>1.2){A.start={x:e.x,y:e.y};v31Mode(e,'cross');Audio.SFX.jetDash?.();}
 }else if(A.phase==='cross'){
  const u=clamp(A.phaseT/1.45,0,1),x=A.side>0?L:R,xx=A.side>0?R:L;
  e.x=lerp(x,xx,u);e.y=A.homeY-Math.sin(u*Math.PI)*200+Math.sin(u*TAU)*23;A.pose=(A.side>0?0:4)+Math.min(3,Math.floor(u*4));
  if(u>=1){A.side*=-1;A.cross++;A.eruption=false;v31Mode(e,A.cross>=2?'bite-tell':'erupt');}
 }else if(A.phase==='bite-tell'){
  if(!A.target){const T=targetShip(e.x,e.y);A.target={x:T.x,y:T.y};A.from={x:e.x,y:e.y};Audio.SFX.bossWeaponCharge?.();}
  A.pose=8+Math.min(3,Math.floor(A.phaseT*4));combatWarningTick(e,'v31',A.phaseT,.85);
  if(A.phaseT>.85){v31Mode(e,'bite');Audio.SFX.jetDash?.();}
 }else if(A.phase==='bite'){
  const u=clamp(A.phaseT/.42,0,1);e.x=lerp(A.from.x,A.target.x,u);e.y=lerp(A.from.y,A.target.y-38,u);A.pose=12;
  for(const s of seatList())withSeat(s,()=>{if(!player.dead&&Math.hypot(player.x-e.x,player.y-(e.y+40))<27)playerHit('Mechanical serpent bite');});
  if(u>=1){A.from={x:e.x,y:e.y};v31Mode(e,'recover');}
 }else{
  const u=clamp(A.phaseT/.95,0,1);e.x=lerp(A.from.x,A.side>0?L:R,u);e.y=lerp(A.from.y,A.homeY,u);A.pose=13+Math.min(2,Math.floor(u*3));
  if(u>=1){A.cross=0;A.target=null;A.eruption=false;v31Mode(e,A.age>14?'exit':'erupt');}
 }
 if(A.phase==='exit')e.dead=true;
}
function v31Volcano(e,dt){const A=e._v31,r=v31Rank(),T=targetShip(e.x,e.y);e.y+=emplaceStep(e,dt);A.cd-=dt;
 if(A.phase==='entry')v31Mode(e,'wait');
 if(A.phase==='wait'&&A.cd<=0&&e.y>PLAY.y+45&&e.y<VH-100){v31Mode(e,'tell');A.dur=[.95,.78,.65][r];A.target={x:T.x,y:T.y};Audio.SFX.bossWeaponCharge?.();}
 if(A.phase==='tell'&&A.phaseT>=A.dur){
  const M=v31Model(e),p=v31Point(e,M.guns[0],Math.PI/2),n=A.model==='maw'?6:8,rad=A.model==='maw'?100:130;
  for(let k=0;k<n;k++){const a=k*TAU/n;v31Drop(e,p,clamp(A.target.x+Math.cos(a)*rad,camLeftX()+28,camRightX()-28),clamp(A.target.y+Math.sin(a)*rad*.5,PLAY.y+100,VH-30),[1.35,1.18,1.05][r]);}
  v31Mode(e,'erupt');Audio.SFX.expSmall?.();
 }
 if(A.phase==='erupt'&&A.phaseT>.60){v31Mode(e,'wait');A.cd=turretInterval15(2.1,[2.1,1.45,1.0][r]);}
 A.pose=A.phase==='tell'?4+Math.min(3,Math.floor(A.phaseT/A.dur*4)):A.phase==='erupt'?8+Math.min(7,Math.floor(A.phaseT/.60*8)):Math.floor(A.age*5)%4;
 if(e.y>VH+100)e.dead=true;
}
function v31Disc(e,dt){
 // Solar Disc:
 // 1. Stops in one position and VISIBLY ROTATES like a spinning saw-wheel before locking its 9 laser angles!
 // 2. Fires 9 simultaneous fire laser beams from its locked spike positions!
 // 3. Then ROTATES FAST LIKE A ROLLING WHEEL while actively moving/sweeping around the screen to its next station!
 const A=e._v31,r=v31Rank(),L=camLeftX()+74,R=camRightX()-74;
 if(A.phase==='entry'){
  e.y+=165*dt;A.spin+=dt*1.6;
  if(e.y>PLAY.y+145){v31Mode(e,'spinup');A.spinDur=[1.15,1.00,0.88][r];}
 }else if(A.phase==='spinup'){
  // Stationary wheel spin-up in ONE position before locking & firing lasers!
  const u=clamp(A.phaseT/(A.spinDur||1.0),0,1);
  A.spin+=dt*lerp(1.2,3.6,u);
  if(u>=1){
   v31Mode(e,'tell');A.dur=[1.02,.88,.76][r];
   A.spinFrame=Math.floor(A.spin*32)%32;
   A.lanes=V31_ART.models.disc.spikes[A.spinFrame].map(p=>v31Point(e,p,Math.PI/2));
   A.lanes.forEach((p,i)=>p.angle=V31_ART.models.disc.spikes[A.spinFrame][i][2]);
   Audio.SFX.bossWeaponCharge?.();
  }
 }else if(A.phase==='tell'){
  combatWarningTick(e,'v31',A.phaseT,A.dur);
  if(A.phaseT>=A.dur){
   for(const p of A.lanes)v31Beam(e,p,.62,10);
   Audio.SFX.enemyHeavyLaser?.();
   v31Mode(e,'fire');
  }
 }else if(A.phase==='fire'){
  if(A.phaseT>.76){
   A.cycles++;
   if(A.cycles>=3){v31Mode(e,'exit');}
   else{
    // Pick a dynamic new wheeling destination across the arena!
    const destX=e.x>(L+R)/2?(L+30+Math.random()*95):(R-30-Math.random()*95);
    const destY=PLAY.y+105+Math.random()*135;
    A.wheelTo={x:clamp(destX,L,R),y:clamp(destY,PLAY.y+95,VH*0.50)};
    v31Mode(e,'wheel');Audio.SFX.jetDash?.();
   }
  }
 }else if(A.phase==='wheel'){
  // Rotates rapidly like a rolling wheel while sweeping around the screen!
  A.spin+=dt*(3.1+0.35*r);
  const wx=A.wheelTo?.x??((L+R)/2),wy=A.wheelTo?.y??(PLAY.y+155);
  const dx=wx-e.x,dy=wy-e.y,d=Math.hypot(dx,dy)||1;
  const spd=[220,255,295][r];
  const mv=Math.min(d,spd*dt);
  e.x=clamp(e.x+(dx/d)*mv,L,R);
  e.y=clamp(e.y+(dy/d)*mv+Math.sin(A.phaseT*4.2)*45*dt,PLAY.y+82,VH*0.54);
  if(typeof spark==='function'&&Math.random()<0.45)spark(e.x+(Math.random()-.5)*42,e.y+(Math.random()-.5)*42,'#ff7722',1);
  if(d<18||A.phaseT>=1.85){v31Mode(e,'spinup');A.spinDur=[0.95,0.82,0.72][r];}
 }
 if((A.phase==='exit'||A.age>15.5)&&!A.beams.length){
  A.spin+=dt*2.8;e.y-=210*dt;
  if(e.y<PLAY.y-115)e.dead=true;
 }
}
volcTick=function(e,dt){if(!e?._v31)return V31.base.volc.apply(this,arguments);
 if(e._v31BossDying){v31Carrier(e,dt);return;}
 if(!v31Alive(e)||e._frozen||e._mercuryLock>0)return;
 const A=e._v31;if(e._stagger>0)return;A.age+=dt;A.phaseT+=dt;e.spin=0;v31BeamTick(e,dt);
 if(A.model==='minelayer')v31Minelayer(e,dt);else if(A.model==='carrier')v31Carrier(e,dt);else if(A.model==='snake')v31Snake(e,dt);else if(A.model==='maw'||A.model==='pod')v31Volcano(e,dt);else if(A.model==='disc')v31Disc(e,dt);else v31Aircraft(e,dt);
};
function v31TurretGun(e,i=0){const T=e._modTurret,a=Math.PI/2+v31Dir(T.angle,64)*TAU/64,k=e.w*.96/256,c=Math.cos(a-Math.PI/2),s=Math.sin(a-Math.PI/2),x=(T.weapon==='laser'?0:i?54:-54)*k,y=(T.weapon==='missile'?68:90)*k;
 return{x:e.x+x*c-y*s,y:e.y+x*s+y*c,angle:a};}
modularGroundTurretTick=function(e,dt){if(!e?._v31Turret)return V31.base.turret.apply(this,arguments);
 const T=e._modTurret,A=e._v31Ground||(e._v31Ground={phase:'wait',t:0,cd:.65,round:0,beams:[]}),r=v31Rank(),target=targetShip(e.x,e.y);
 if(!v31Alive(e)||e.y<30||e.y>VH-60||bossActive||subBossActive)return;
 A.t+=dt;A.cd-=dt;
 const want=Math.atan2(target.y-e.y,target.x-e.x);
 const step=dt*turretSpeed15(2.6);
 // Rotate smoothly during BOTH wait and tell so barrels visibly track player before firing!
 if(A.phase==='wait'||A.phase==='tell')T.angle+=clamp(s1aAngle(want-T.angle),-step,step);
 const aligned=Math.abs(s1aAngle(want-T.angle))<0.22;
 if(A.phase==='wait'){
  if(A.cd<=0){
   A.phase='tell';A.t=0;A.target={x:target.x,y:target.y};
   if(T.weapon==='missile'){enemyLockOn(e,.75,{fire:()=>{if(v31Alive(e)){A.phase='fire';A.t=0;A.cd=0;A.round=0;}}});}
   else Audio.SFX.bossWeaponCharge?.();
  }
 }else if(A.phase==='tell'&&T.weapon!=='missile'){
  combatWarningTick(e,'v31-turret',A.t,.75);
  if(A.t>=.75&&(aligned||A.t>=1.15)){A.phase='fire';A.t=0;A.cd=0;A.round=0;}
 }else if(A.phase==='fire'&&A.cd<=0){
  for(let i=0;i<(T.weapon==='laser'?1:2);i++){
   const p=v31TurretGun(e,i),b=eShootT(p.x,p.y,p.angle,T.weapon==='missile'?3.1:T.weapon==='mg'?4.9:6.2,T.weapon==='missile'?'s1jungleMissile':'s2needle',{owner:e,noMuzzle:true,silent:true,w:7,h:T.weapon==='laser'?32:18});
   if(b&&!b.dead){b._v31Owner=e;b._v31Kind=T.weapon==='missile'?'fire_missile':T.weapon==='laser'?'laser':'slug';b._weaponProof=T.weapon!=='missile';b._shootable=T.weapon==='missile';b._noArsenal=true;v31Flash(e,p,34);v31Log(e,'turret-shot',{kind:b._v31Kind,x:p.x,y:p.y});}
  }
  (T.weapon==='missile'?Audio.SFX.enemyMissile:T.weapon==='laser'?Audio.SFX.enemyHeavyLaser:Audio.SFX.enemyMachineGunHeavy)?.();
  A.round++;A.cd=turretInterval15(T.weapon==='laser'?.20:T.weapon==='mg'?.12:.22,T.weapon==='laser'?[.20,.13,.075][r]:T.weapon==='mg'?.12:.22);
  // Hard/Furious rotate the laser between releases after its committed tell.
  if(T.weapon==='laser'&&r>0)T.angle+=.065*(r===2?1.2:1);
  if(A.round>=(T.weapon==='laser'?[2,4,7][r]:T.weapon==='missile'?2:6)){A.phase='wait';A.cd=turretInterval15(2.1,[2.1,1.45,.90][r]);A.t=0;}
 }
 T.mode=A.phase==='tell'?'tell':'wait';
};
function v31DrawBeams(e){for(const b of e._v31.beams){
 if(b.flame){v31Blit(V31_ART.banks.flamethrower,Math.floor(b.t*20)%4,b.p.angle,b.p.x+Math.cos(b.p.angle)*77,b.p.y+Math.sin(b.p.angle)*77,182);continue;}
 const size=b.width*4,step=size*.66;
 // Start flush right at the tip muzzle flash (d = 8px) so there is ZERO visual gap!
 for(let d=8;d<b.length;d+=step){const x=b.p.x+Math.cos(b.p.angle)*d,y=b.p.y+Math.sin(b.p.angle)*d;if(x<camLeftX()-40||x>camRightX()+40||y<PLAY.y-40||y>VH+40)continue;
  v31Blit(V31_ART.banks.laser,Math.floor(b.t*24)%4,b.p.angle,x,y,size);}
 }}
function v31IsOverflight(e){
 return !!e&&!e.dead&&e._v31?.model==='carrier'&&(e._v31.phase==='overflight'||(e._v31.scale||1)>1.22);
}
function v31DrawOverflight(){
 if(run.stage!==2||!Array.isArray(enemies))return;
 for(const e of enemies)if(v31IsOverflight(e))v31DrawHQCarrier(e);
}
window.v31DrawOverflight=v31DrawOverflight;
function v31DrawHQCarrier(e){
 // Well-proportioned massive (364x298) Modular Quad-Thruster Volcanic Lava Harrier:
 // Layer 1: Ground shadow silhouette (passes OVER Axel during high-altitude overflight!)
 // Layer 2: Main 512x420 obsidian/volcanic hull
 // Layer 3: 4 Modular Animated Volcanic Thrusters with circular incandescent plasma roots covering 100% of each bore
 // Layer 4: Armored front nozzle lips wrapped cleanly IN FRONT of the flame bases for authentic 16-bit depth
 // Layer 5: Animated interlocking Left & Right Bay Doors clipped cleanly inside the molten bay cavity
 // Layer 6: Rich animated 16-bit pixel glow across ALL hull lights, vents, bridge grilles, magma veins & door hazard trim!
 const A=e._v31,sc=A.scale||1;
 if(!XART.rdy('v31_hq_harrier_hull'))return false;
 const PW=512,PH=420,dw=364*sc,dh=298*sc,kx=dw/PW,ky=dh/PH;
 const rot=(A.head-Math.PI/2)+(e._v31BossDying?(A.deathTilt||0):0);
 const shOffX=20+30*Math.max(0,sc-1),shOffY=28+46*Math.max(0,sc-1);
 const hitKey='v31_hq_harrier_hit';
 // 1. Shadow silhouette
 ctx.save();ctx.translate(e.x+shOffX,e.y+shOffY);ctx.rotate(rot);
 ctx.globalAlpha=0.38;ctx.imageSmoothingEnabled=false;
 const sh=XART.rdy(hitKey)?xartTint(hitKey,'#000000',1):null;
 if(sh)ctx.drawImage(sh,-dw/2,-dh/2,dw,dh);
 ctx.restore();

 ctx.save();ctx.translate(e.x,e.y);ctx.rotate(rot);ctx.imageSmoothingEnabled=false;

 // 2. Main modular hull (with deep pitch-black recessed hangar bay — only glows when a fighter launches!)
 ctx.drawImage(XART.get('v31_hq_harrier_hull'),-dw/2,-dh/2,dw,dh);

 // 2b. Hangar launch flash: illuminates the pitch-black bay incandescent molten gold ONLY as a fighter exits!
 if((A.bayFlash||0)>0.01&&XART.rdy('v31_hq_harrier_bay_flash')){
  const bf=clamp(A.bayFlash,0,1);
  ctx.save();
  ctx.globalAlpha=Math.min(1,bf*1.15);
  ctx.drawImage(XART.get('v31_hq_harrier_bay_flash'),-dw/2,-dh/2,dw,dh);
  ctx.globalCompositeOperation='lighter';
  ctx.globalAlpha=bf*0.72;
  ctx.drawImage(XART.get('v31_hq_harrier_bay_flash'),-dw/2,-dh/2,dw,dh);
  ctx.restore();
 }

 // 3. Modular 4-frame circular-bore-filled volcanic thruster plumes erupting straight OUT of all 4 circular holes!
 if(XART.rdy('v31_hq_harrier_thruster')){
  const tim=XART.get('v31_hq_harrier_thruster');
  const dying=!!e._v31BossDying;
  const boost=dying?0.78:(['overflight','liftoff','approach','redescend'].includes(A.phase)?1.32:1.05);
  // Exact measured elliptical bore centers & radii on 512x420 plate (origin = plate center 256, 210)
  const bores=[
   {x:79.5-256, y:47.5-210, rx:17.0, ph:0},
   {x:193.5-256,y:15.5-210, rx:20.0, ph:1},
   {x:317.0-256,y:15.5-210, rx:19.5, ph:2},
   {x:431.5-256,y:48.0-210, rx:17.0, ph:3}
  ];
  for(let i=0;i<bores.length;i++){
   if(dying&&((Math.floor(efxClock*24)+i)%3===0))continue; // sputtering dying engines!
   const b=bores[i];
   const fi=(Math.floor(efxClock*22)+b.ph)%4;
   const flick=0.92+0.16*Math.sin(efxClock*38+i*1.9);
   const fw=(b.rx*2.18*(64/44))*kx;
   const fh=(fw*(96/64)*1.12)*boost*flick;
   const baseYInFl=fh*((96-13)/96);
   const nx=b.x*kx,ny=b.y*ky;
   ctx.drawImage(tim,fi*64,0,64,96,nx-fw/2,ny-baseYInFl,fw,fh);
  }
 }

 // 4. Wrap armored lower nozzle rims cleanly IN FRONT of the incandescent flame roots!
 if(XART.rdy('v31_hq_harrier_lips')){
  ctx.drawImage(XART.get('v31_hq_harrier_lips'),-dw/2,-dh/2,dw,dh);
 }

 // 5. Rich animated 16-bit pixel glow across ALL lights, vents, bridge grilles, open bay, and volcanic magma veins!
 const openF=A.doorFrac!=null?A.doorFrac:(['open','deploy','close'].includes(A.phase)?clamp((A.door||0)/3,0,1):0);
 if(XART.rdy('v31_hq_harrier_glow')){
  const slowWave=0.5+0.5*Math.sin(efxClock*5.2);
  const shimmer=0.5+0.5*Math.sin(efxClock*14.5);
  const pulse=clamp(0.45+0.42*slowWave+0.13*shimmer+0.18*openF,0.38,1.0);
  ctx.save();ctx.globalCompositeOperation='lighter';ctx.globalAlpha=pulse;
  ctx.drawImage(XART.get('v31_hq_harrier_glow'),-dw/2,-dh/2,dw,dh);
  // Second subtle high-heat peak pass so the lava cracks & lights genuinely shimmer like molten magma!
  if(slowWave>0.45){
   ctx.globalAlpha=(slowWave-0.45)*0.72;
   ctx.drawImage(XART.get('v31_hq_harrier_glow'),-dw/2,-dh/2,dw,dh);
  }
  ctx.restore();
 }

 // 6. Modular interlocking Left & Right Armored Bay Doors + glowing hazard trim clipped cleanly inside bay cavity!
 if(openF<0.99&&XART.rdy('v31_hq_harrier_door_l')&&XART.rdy('v31_hq_harrier_door_r')){
  const bx=(206-256)*kx,by=(164-210)*ky,bw=100*kx,bh=150*ky;
  const dW=52*kx,dH=152*ky;
  const ease=openF*openF*(3-2*openF);
  const slide=ease*(bw*0.52);
  ctx.save();
  ctx.beginPath();ctx.rect(bx,by,bw,bh);ctx.clip();
  ctx.drawImage(XART.get('v31_hq_harrier_door_l'),bx-slide-1*kx,by-1*ky,dW,dH);
  ctx.drawImage(XART.get('v31_hq_harrier_door_r'),bx+bw-dW+slide+1*kx,by-1*ky,dW,dH);
  if(XART.rdy('v31_hq_harrier_door_l_glow')&&XART.rdy('v31_hq_harrier_door_r_glow')){
   ctx.globalCompositeOperation='lighter';
   ctx.globalAlpha=0.45+0.45*(0.5+0.5*Math.sin(efxClock*9.5));
   ctx.drawImage(XART.get('v31_hq_harrier_door_l_glow'),bx-slide-1*kx,by-1*ky,dW,dH);
   ctx.drawImage(XART.get('v31_hq_harrier_door_r_glow'),bx+bw-dW+slide+1*kx,by-1*ky,dW,dH);
  }
  ctx.restore();
 }

 // 7. Progressive modular damage smoke overlay (more billowing plumes as HP drops — authentic modular damage readout!)
 const hpFrac=e._v31BossDying?0:clamp((e.hp||0)/Math.max(1,e.maxhp||1),0,1);
 const dmgFrac=1-hpFrac;
 if(dmgFrac>0.18&&XART.rdy('v31_hq_smoke')){
  const sim=XART.get('v31_hq_smoke');
  // 8 damage anchor sockets across wing roots, inner nacelles, outer nacelles, bay flanks & nose!
  const anchors=[
   [-112,-35],[112,-35],[-165,12],[165,12],
   [-66,38],[66,38],[-42,-110],[42,-110]
  ];
  const smokeCount=dmgFrac>0.78?8:dmgFrac>0.58?6:dmgFrac>0.38?4:2;
  ctx.save();
  ctx.globalAlpha=clamp(0.58+dmgFrac*0.36,0.55,0.95);
  for(let i=0;i<smokeCount;i++){
   const [ax,ay]=anchors[i];
   const sf=(Math.floor(efxClock*(11+dmgFrac*6))+i*3)%8;
   const sScale=(0.78+dmgFrac*0.48)*sc;
   const sw=64*sScale,shh=80*sScale;
   ctx.drawImage(sim,sf*64,0,64,80,ax*kx-sw*0.5,ay*ky-shh*0.86,sw,shh);
  }
  ctx.restore();
 }

 // 8. Soft translucent hit flash overlay (clearly registers hits WITHOUT blinding or hiding hull/doors!)
 if(e.flash>0&&XART.rdy(hitKey)){
  ctx.save();
  ctx.globalAlpha=e._v31BossDying?0.36:0.28;
  ctx.drawImage(XART.get(hitKey),-dw/2,-dh/2,dw,dh);
  ctx.restore();
 }

 ctx.restore();

 // 9. Elite-style world-space rectangle health bar:
 // Anchored UP TOP above the Harrier hull & over the thruster plumes — ONLY appears when Axel can actually attack it!
 if(!e._v31BossDying&&!e._noHit&&e.maxhp>0&&['open','deploy','close','strafe'].includes(A.phase)){
  const frac=clamp((e.hp||0)/e.maxhp,0,1);
  A.hpGhost=A.hpGhost==null?frac:Math.max(frac,A.hpGhost-0.010);
  const bw=148,bh=Math.round(bw*(33/700))+8;
  const bx=Math.round(e.x-bw*0.5),by=Math.max(8,Math.round(e.y-dh*0.5-bh-4));
  ctx.save();
  ctx.imageSmoothingEnabled=false;
  if(XART.rdy('bmbar_frame_mini')&&XART.rdy('bmbar_fill_orange')){
   const fr=XART.get('bmbar_frame_mini'),fl=XART.get('bmbar_fill_orange');
   const wellX=bx+bw*(60.91/700),wellY=by+bh*(10.44/33),wellW=bw*(577.75/700),wellH=bh*(12.62/33);
   ctx.drawImage(fr,bx,by,bw,bh);
   if(A.hpGhost>frac&&XART.rdy('bmbar_fill_grey')){
    ctx.save();ctx.beginPath();ctx.rect(wellX,wellY,wellW*A.hpGhost,wellH);ctx.clip();
    ctx.drawImage(XART.get('bmbar_fill_grey'),wellX,wellY,wellW,wellH);ctx.restore();
   }
   if(frac>0){
    ctx.save();ctx.beginPath();ctx.rect(wellX,wellY,wellW*frac,wellH);ctx.clip();
    ctx.drawImage(fl,wellX,wellY,wellW,wellH);ctx.restore();
   }
  }
  ctx.restore();
 }

 e._v31Rendered={key:'v31_hq_harrier_hull',frame:Math.round((A.doorFrac||0)*100),angle:A.head,size:dw,doorFrac:A.doorFrac||0};
 return true;
}
function v31DrawHull(e){const A=e._v31,M=v31Model(e),size=v31Size(e);let B=M.banks.heading,f=0,a=A.head;
 if(A.model==='carrier'&&v31DrawHQCarrier(e))return;
 const solidJet=V31_SOLID_JETS.has(A.model);
 if(A.model==='snake'||A.model==='maw'||A.model==='pod'){B=M.banks.sequence;f=A.pose;a=Math.PI/2;}
 else if(A.model==='disc'){B=M.banks.spin;f=['tell','fire'].includes(A.phase)?A.spinFrame:Math.floor(A.spin*32)%32;a=Math.PI/2;}
 else if(A.model==='carrier'&&['open','deploy','close'].includes(A.phase)){B=M.banks.charge;f=A.door||0;a=Math.PI/2;}
 // No 3D roll-flips on ash or aircraft — always use clean 32-direction heading frames!
 else if(!solidJet&&A.model!=='ash'&&A.phase==='tell'){B=M.banks.charge||M.banks.attack;f=Math.min(B.frames-1,Math.floor(A.phaseT/(A.dur||1)*B.frames));}
 else if(!solidJet&&A.model!=='ash'&&A.age-(A.lastShot??-99)<.25){B=M.banks.attack;f=Math.floor((A.age-A.lastShot)/.25*B.frames)%B.frames;}
 if(e._dyingT!=null){B=M.banks.heading||M.banks.sequence||M.banks.spin;f=0;a=A.head+(e.spin||0);}
 const sc=A.scale||1;
 // Zero-Gen Living 16-Bit Enhancement: subtle charge rumble during tell + stealth alpha + universal pixel glow!
 const rumble=(A.phase==='tell'||A.phase==='flame_tell')?Math.sin(efxClock*52)*1.6:0;
 const drawX=e.x+rumble,drawY=e.y;
 const hullAlpha=(A.model==='elite'&&A.stealthAlpha!=null)?A.stealthAlpha:1;
 const shOffX=A.model==='carrier'?(18+28*(sc-1)):8;
 const shOffY=A.model==='carrier'?(26+44*(sc-1)):15;
 v31Blit(B,f,a,drawX+shOffX,drawY+shOffY,size,'#000000',(A.model==='carrier'?0.38:0.23)*hullAlpha);
 // Skip redundant orange thruster overlay on thunder (its sprite already has baked blue plasma afterburners!).
 const thrustBoost=['boost','dash','juke','kamikaze','flypast','reenter_north','overflight','liftoff','launch_curve'].includes(A.phase)?1.65:1;
 if(M.tails?.length&&e._dyingT==null&&A.model!=='thunder')for(const p of M.tails){const t=v31Point(e,p);v31Blit(V31_ART.banks.thruster,Math.floor(A.age*28)%4,t.angle,t.x+rumble,t.y,(A.model==='carrier'?52:26)*sc*thrustBoost,null,Math.max(0.45,hullAlpha));}
 v31Blit(B,f,a,drawX,drawY,size,e.flash>0?hitFlashColor(e,'#ffffff'):null,hullAlpha);
 // Zero-Gen Living 16-Bit Pixel Glow across ALL Stage 2 volcanic units (cores, vents, magma seams, canopies)!
 if(e.flash<=0&&e._dyingT==null){
  const rapidTell=(A.phase==='tell'||A.phase==='flame_tell');
  const tellU=rapidTell?clamp(A.phaseT/(A.dur||0.85),0,1):0;
  const pulse=rapidTell?(0.45+0.55*Math.abs(Math.sin(efxClock*(18+22*tellU)))):(0.28+0.44*(0.5+0.5*Math.sin(efxClock*8.0+(A.id||0))));
  v31BlitGlow(B,f,a,drawX,drawY,size,pulse*Math.max(0.55,hullAlpha));
  if(A.model==='disc'&&rapidTell){
   // Rapidly strobing core charge glow right inside Solar Disc's center reactor to warn lasers are imminent!
   ctx.save();
   ctx.globalCompositeOperation='lighter';
   const strobe=0.5+0.5*Math.sin(efxClock*(26+28*tellU));
   const rad=(15+16*tellU)*(0.9+0.2*strobe);
   const gr=ctx.createRadialGradient(drawX,drawY,2,drawX,drawY,rad);
   gr.addColorStop(0,'rgba(255,255,235,'+(0.78+0.22*strobe).toFixed(2)+')');
   gr.addColorStop(0.45,'rgba(255,150,28,'+(0.58+0.32*tellU).toFixed(2)+')');
   gr.addColorStop(1,'rgba(255,40,0,0)');
   ctx.fillStyle=gr;ctx.beginPath();ctx.arc(drawX,drawY,rad,0,TAU);ctx.fill();
   ctx.restore();
  }
 }
 // Universal Elite Unit Rule: official styled game rectangle HP bar (bmbar_frame_mini + clipped native fill + damage ghost)!
 // Hidden while still scaling up out of the Harrier bay so it doesn't clutter the hangar shaft!
 if(e._dyingT==null&&['elite','thunder','interceptor'].includes(A.model)&&e.maxhp>0&&e.y>PLAY.y+8&&(A.scale||1)>=0.85){
  const frac=clamp((e.hp||0)/e.maxhp,0,1);
  A.hpGhost=A.hpGhost==null?frac:Math.max(frac,A.hpGhost-0.012);
  const bw=A.model==='elite'?64:84,bh=Math.round(bw*(33/700))+7;
  const bx=Math.round(drawX-bw/2),by=Math.round(drawY-(e.h*0.56)-bh-5);
  const fillKey=A.role==='nova'?'bmbar_fill_cyan':A.role==='blaze'?'bmbar_fill_orange':'bmbar_fill_red';
  ctx.save();
  ctx.imageSmoothingEnabled=false;
  if(XART.rdy('bmbar_frame_mini')&&XART.rdy(fillKey)){
   const fr=XART.get('bmbar_frame_mini'),fl=XART.get(fillKey);
   const wellX=bx+bw*(60.91/700),wellY=by+bh*(10.44/33),wellW=bw*(577.75/700),wellH=bh*(12.62/33);
   ctx.drawImage(fr,bx,by,bw,bh);
   if(A.hpGhost>frac&&XART.rdy('bmbar_fill_grey')){
    ctx.save();ctx.beginPath();ctx.rect(wellX,wellY,wellW*A.hpGhost,wellH);ctx.clip();
    ctx.drawImage(XART.get('bmbar_fill_grey'),wellX,wellY,wellW,wellH);ctx.restore();
   }
   if(frac>0){
    ctx.save();ctx.beginPath();ctx.rect(wellX,wellY,wellW*frac,wellH);ctx.clip();
    ctx.drawImage(fl,wellX,wellY,wellW,wellH);ctx.restore();
   }
  }else{
   ctx.fillStyle='rgba(12,6,10,0.82)';ctx.fillRect(bx-1,by-1,bw+2,6);
   ctx.fillStyle=A.role==='nova'?'#55ccff':A.role==='blaze'?'#ff7722':'#ff3344';
   ctx.fillRect(bx,by,Math.round(bw*frac),4);
  }
  ctx.restore();
  // Low-HP smoking/sparking distress below 45% HP
  if(frac<0.45&&Math.random()<0.35&&typeof spark==='function')spark(drawX+(Math.random()-.5)*22,drawY+(Math.random()-.5)*18,'#ff8833',1);
 }
 e._v31Rendered={key:B.key,frame:f,angle:a,size};
 if((A.phase==='tell'||A.phase==='flame_tell')&&A.target&&A.model!=='maw'&&A.model!=='pod'&&A.model!=='disc'){
  const ps=(A.model==='snake'||A.model==='ash')?[{x:e.x,y:e.y}]:M.guns.map((_,i)=>v31Gun(e,i));
  for(const p of ps){
   const ex=(A.model==='snake'||A.model==='ash')?A.target.x:(p.x+Math.cos(p.angle)*(A.phase==='flame_tell'?240:640));
   const ey=(A.model==='snake'||A.model==='ash')?A.target.y:(p.y+Math.sin(p.angle)*(A.phase==='flame_tell'?240:640));
   combatWarningDraw(e,{x:p.x,y:p.y,ex,ey,progress:A.phaseT/(A.dur||.85),width:A.model==='snake'?48:A.phase==='flame_tell'?34:A.model==='ash'?26:16,fieldOnly:true});
  }
 }
 if(A.heavy){const p=v31Gun(e);combatWarningDraw(e,{...p,ex:p.x,ey:p.y+200,progress:A.heavy.t/.9,width:A.role==='wall'?145:70,fieldOnly:true});}
 if(A.model==='disc'&&A.phase==='tell')for(const p of A.lanes)combatWarningDraw(e,{...p,ex:p.x+Math.cos(p.angle)*900,ey:p.y+Math.sin(p.angle)*900,progress:A.phaseT/A.dur,width:14,fieldOnly:true});
 // Native drawEnemyShieldBack/Front already surround this hull renderer.
 v31DrawBeams(e);
 // Solar Disc circular laser muzzle flashes forming around ALL 9 spike tips during tell & fire!
 if(A.model==='disc'&&A.lanes?.length&&(A.phase==='tell'||A.phase==='fire')&&XART.rdy('v31_hq_laser_tip_flash')){
  const tipIm=XART.get('v31_hq_laser_tip_flash');
  const u=A.phase==='tell'?clamp(A.phaseT/(A.dur||0.9),0,1):1;
  const fi=A.phase==='tell'?Math.min(3,Math.floor(u*4)):(2+(Math.floor(efxClock*24)&1));
  const fsz=A.phase==='tell'?lerp(18,36,u):36;
  ctx.save();ctx.globalCompositeOperation='lighter';ctx.imageSmoothingEnabled=false;
  ctx.globalAlpha=A.phase==='tell'?(0.55+0.45*u):0.95;
  for(const p of A.lanes){
   ctx.drawImage(tipIm,fi*96,0,96,96,p.x-fsz/2,p.y-fsz/2,fsz,fsz);
  }
  ctx.restore();
 }
}
drawEnemy=function(e){
 if(e?._v31&&!e.dead){if(v31IsOverflight(e))return;return v31DrawHull(e);}
 if(e?._v31Turret&&!e.dead){const bk='overhaul_ground_base_2',s=e.w*1.27,im=e.flash>0?xartTint(bk,hitFlashColor(e,'#ffffff'),1):XART.get(bk);if(im)ctx.drawImage(im,e.x-s/2,e.y-s/2,s,s);
  v31Blit(V31_ART.banks['turret_'+e._modTurret.weapon],0,e._modTurret.angle,e.x,e.y,e.w*.96,e.flash>0?hitFlashColor(e,'#ffffff'):null);
  const A=e._v31Ground;if(A?.phase==='tell'&&e._modTurret.weapon!=='missile'){const p=v31TurretGun(e);combatWarningDraw(e,{x:p.x,y:p.y,ex:p.x+Math.cos(p.angle)*640,ey:p.y+Math.sin(p.angle)*640,progress:A.t/.75,width:24,fieldOnly:true});}return;
 }
 return V31.base.draw.apply(this,arguments);
};
drawCombatFinalProjectile=function(b){if(!b?._v31Kind)return V31.base.projectile.apply(this,arguments);
 const kind=b._v31Kind;
 if(kind==='elite_orb'&&XART.rdy('v31_hq_elite_magma_orb')){
  const im=XART.get('v31_hq_elite_magma_orb'),fw=Math.floor(im.width/8),fh=im.height;
  const ph=b._lavaPhase||0,fi=Math.floor((b.t||0)*14+ph)%8,sz=38;
  ctx.save();ctx.translate(Math.round(b.x),Math.round(b.y));ctx.rotate((b.t||0)*7.8+ph*1.3);ctx.imageSmoothingEnabled=false;
  ctx.drawImage(im,fi*fw,0,fw,fh,-sz*0.5,-sz*0.5,sz,sz);
  ctx.globalCompositeOperation='lighter';ctx.globalAlpha=0.22+0.14*(0.5+0.5*Math.sin((b.t||0)*16+ph));
  ctx.drawImage(im,fi*fw,0,fw,fh,-sz*0.52,-sz*0.52,sz*1.04,sz*1.04);
  ctx.restore();return true;
 }
 if(kind==='slug'&&XART.rdy('v31_hq_elite_pellet')){
  const im=XART.get('v31_hq_elite_pellet'),fw=Math.floor(im.width/4),fh=im.height;
  const fi=Math.floor((b.t||0)*22)%4,ang=Math.atan2(b.vy,b.vx)-Math.PI/2,sz=18;
  ctx.save();ctx.translate(b.x,b.y);ctx.rotate(ang);ctx.imageSmoothingEnabled=false;
  ctx.drawImage(im,fi*fw,0,fw,fh,-sz/2,-sz/2,sz,sz);ctx.restore();return true;
 }
 if(kind==='orb_pellet'&&XART.rdy('v31_hq_elite_round_pellet')){
  const im=XART.get('v31_hq_elite_round_pellet'),fw=Math.floor(im.width/4),fh=im.height;
  const fi=Math.floor((b.t||0)*22)%4,sz=14;
  ctx.save();ctx.translate(b.x,b.y);ctx.imageSmoothingEnabled=false;
  ctx.drawImage(im,fi*fw,0,fw,fh,-sz/2,-sz/2,sz,sz);ctx.restore();return true;
 }
 if(kind==='fire_missile'&&XART.rdy('v31_hq_napalm_missile')){
  const im=XART.get('v31_hq_napalm_missile'),fi=Math.floor((b.t||0)*20)%4,ang=Math.atan2(b.vy,b.vx)-Math.PI/2,sz=62;
  ctx.save();ctx.translate(b.x,b.y);ctx.rotate(ang);ctx.imageSmoothingEnabled=false;
  ctx.drawImage(im,fi*96,0,96,96,-sz/2,-sz/2,sz,sz);ctx.restore();return true;
 }
 if(kind==='warhead'&&XART.rdy('v31_hq_lava_warhead')){
  const im=XART.get('v31_hq_lava_warhead'),q=b._v31Arc,u=q?clamp((q.t||0)/Math.max(.1,q.warn||1),0,1):((b.t||0)%1);
  const fi=Math.min(3,Math.floor(u*4)),sz=58+14*Math.sin(u*Math.PI);
  ctx.save();ctx.translate(b.x,b.y);ctx.imageSmoothingEnabled=false;
  ctx.drawImage(im,fi*96,0,96,96,-sz/2,-sz/2,sz,sz);ctx.restore();return true;
 }
 const B=V31_ART.banks[kind];
 if(kind==='wall'){for(let i=-3;i<=3;i++)v31Blit(V31_ART.banks.flamethrower,Math.floor((b.t||0)*22+i+100)%4,Math.PI/2,b.x+i*20,b.y,54);return true;}
 if(!B)return false;
 const size=kind==='orb'?32:kind==='mine'?38:kind.includes('missile')?48:kind==='laser'?40:26;
 return v31Blit(B,Math.floor((b.t||0)*24)%4,Math.atan2(b.vy,b.vx),b.x,b.y,size);
};
updateEffects=function(dt){const r=V31.base.effects.apply(this,arguments);for(const q of V31.fx)q.t+=dt;V31.fx=V31.fx.filter(q=>q.t<q.life&&v31Alive(q.owner));for(const q of V31.bursts)q.t+=dt;V31.bursts=V31.bursts.filter(q=>q.t<q.life);return r;};
drawNavalFlashes=function(){const r=V31.base.flashes.apply(this,arguments);for(const q of V31.fx){
 const p=q.p.gun==null?q.p:v31Gun(q.owner,q.p.gun);
 v31Blit(V31_ART.banks.muzzle,Math.floor(q.t/q.life*4),p.angle,p.x,p.y,q.size);
 }
 if(V31.bursts.length&&XART.rdy('v31_hq_lava_burst')){
  const bim=XART.get('v31_hq_lava_burst');
  ctx.save();ctx.globalCompositeOperation='lighter';ctx.imageSmoothingEnabled=false;
  for(const q of V31.bursts){
   const u=clamp(q.t/q.life,0,1),fi=Math.min(3,Math.floor(u*4)),sz=q.size*(0.85+0.35*u);
   ctx.globalAlpha=1-u*0.25;
   ctx.drawImage(bim,fi*128,0,128,128,q.x-sz/2,q.y-sz/2,sz,sz);
  }
  ctx.restore();
 }
 return r;};
groundTargetingDraw=function(){const r=V31.base.ground.apply(this,arguments);for(const q of groundTargetingFx){if(!q._v31Drop||q._v31Drop.bullet||q.impact||q.delay>0)continue;
 const u=clamp(q.t/q.warn,0,1),p=q._v31Drop.p,x=lerp(p.x,q.x,u),y=lerp(p.y,q.y,u)-Math.sin(u*Math.PI)*95;
 if(q._v31Drop.warhead&&XART.rdy('v31_hq_lava_warhead')){
  const im=XART.get('v31_hq_lava_warhead'),fi=Math.min(3,Math.floor(u*4)),sz=58+14*Math.sin(u*Math.PI);
  ctx.save();ctx.translate(x,y);ctx.imageSmoothingEnabled=false;ctx.drawImage(im,fi*96,0,96,96,-sz/2,-sz/2,sz,sz);ctx.restore();
 }else v31Blit(V31_ART.banks.orb,Math.floor(q.t*22)%4,Math.PI/2,x,y,28);}return r;};
updatePlay=function(dt){
 // Tick curving shootable homing rockets (launch NORTH -> curve left/right -> rotate toward Axel & accelerate!)
 if(run.stage===2&&Array.isArray(eBullets)){
  const T=typeof targetShip==='function'?targetShip(worldWidth()/2,VH*0.7):player;
  for(const b of eBullets){
   if(!b||b.dead)continue;
   // Elemental Orb Rule (Magma): Blaze Elite's magma orbs detonate into hot lava shrapnel fragments!
   if(b._v31MagmaSplit){
    b._v31MagmaSplit.t+=dt;
    if(b._v31MagmaSplit.t>=b._v31MagmaSplit.at){
     b.dead=true;
     if(typeof fxBurst==='function')fxBurst(b.x,b.y,26,{color:'#ffee44',rings:1,chunks:4,sparks:10});
     if(typeof explode==='function')explode(b.x,b.y,28,'orange','fireball');
     for(let k=0;k<6;k++){
      const sa=k*(TAU/6)+0.25;
      eBullets.push({x:b.x,y:b.y,vx:Math.cos(sa)*3.3,vy:Math.sin(sa)*3.3,w:8,h:8,dmg:1,t:0,kind:'s2needle',_v31Kind:'orb_pellet',_bf22Theme:'v31_hq',_noArsenal:true,_weaponProof:true});
     }
     continue;
    }
   }
   // Active homing guidance for ALL Stage 2 HQ Fire/Napalm Missiles!
   const H=b._v31Home;
   if(H){
    H.t+=dt;
    if(H.t<H.dur&&T&&!player.dead){
     const want=Math.atan2(T.y-b.y,T.x-b.x);
     H.ang+=clamp(s1aAngle(want-H.ang),-H.turn*dt,H.turn*dt);
    }
    H.spd=Math.min(H.maxSpd,H.spd+1.9*dt);
    b.vx=Math.cos(H.ang)*H.spd;b.vy=Math.sin(H.ang)*H.spd;
    if(typeof spark==='function'&&Math.random()<0.42)spark(b.x-Math.cos(H.ang)*12,b.y-Math.sin(H.ang)*12,'#ff7722',1);
    continue;
   }
   const C=b._v31Curve;if(!C)continue;
   C.t+=dt;
   if(C.t<0.44){
    // Blast NORTH and curve wide left/right outward!
    C.ang+=C.side*3.05*dt;
    C.spd=lerp(2.15,3.2,C.t/0.44);
   }else if(C.t<1.45){
    // Smoothly rotate around to target player and accelerate faster & faster!
    const want=Math.atan2(T.y-b.y,T.x-b.x);
    C.ang+=clamp(s1aAngle(want-C.ang),-4.8*dt,4.8*dt);
    const u=clamp((C.t-0.44)/1.01,0,1);
    C.spd=lerp(3.2,C.maxSpd,u*u);
   }else{
    C.spd=Math.min(C.maxSpd*1.12,C.spd+2.2*dt);
   }
   b.vx=Math.cos(C.ang)*C.spd;b.vy=Math.sin(C.ang)*C.spd;
   if(typeof spark==='function'&&Math.random()<0.48)spark(b.x-Math.cos(C.ang)*10,b.y-Math.sin(C.ang)*10,'#ff8833',1);
  }
 }
 for(const q of groundTargetingFx){const d=q._v31Drop,b=d?.bullet;if(!b||b.dead||q.impact||q.dead)continue;
  const u=clamp((q.t+dt)/q.warn,0,1);const lift=d.warhead?36:95;b.x=lerp(d.p.x,q.x,u);b.y=lerp(d.p.y,q.y,u)-Math.sin(u*Math.PI)*lift;b.vx=b.vy=0;}
 const r=V31.base.play.apply(this,arguments);
 for(const q of groundTargetingFx){const b=q._v31Drop?.bullet;if(!b)continue;
  if(q.impact||q.dead){b.dead=true;b._v31Detonated=true;}
  else if(b.dead||!eBullets.includes(b)){q.dead=true;v31Log(q.owner,'magma-arc-intercepted',{x:b.x,y:b.y});}}
 groundTargetingFx=groundTargetingFx.filter(q=>!q.dead);return r;
};
stageLoadBegin=function(n,keys){if(n===2)keys=[...(keys||[]),...Object.values(V31_ART.banks).flatMap(a=>v31BankPages(a)?.keys||[a.key]),...Object.keys(V31_HQ_ASSETS),'av3_reaver_magma_orb','bmbar_frame_boss','bmbar_frame_mini','bmbar_fill_orange','bmbar_fill_red','bmbar_fill_cyan','bmbar_fill_grey',...['green','yellow','red'].map(c=>'bmfx_fov_'+c+'_tall')];return V31.base.load.call(this,n,keys);};
beginStage=function(){V31.fx=[];V31.bursts=[];V31.events=[];return V31.base.begin.apply(this,arguments);};
killEnemy=function(e){
 // Giant Volcanic Carrier dies like a real BOSS (multi-stage explosion chain + big finale blast)!
 if(e?._v31&&e._v31.model==='carrier'&&!e._v31BossDeathDone){
  if(!e._v31BossDying){
   e._v31BossDying=true;e.dead=false;e.hp=1;e._noHit=true;e._noBodyContact=true;
   e._v31.phase='boss_death';e._v31.phaseT=0;e._v31.deathExpCd=0;
   e._v31.beams=[];e._v31.heavy=null;
   if(typeof Audio!=='undefined'&&Audio.SFX)(Audio.SFX.expBoss||Audio.SFX.expBig)?.();
   v31Log(e,'carrier-boss-death-start');
  }
  return;
 }
 if(e?._v31){e._v31.beams=[];e._v31.heavy=null;e._v31.lanes=[];e._v31.phase='destroyed';V31.fx=V31.fx.filter(q=>q.owner!==e);v31Log(e,'destroyed');}
 return V31.base.kill.apply(this,arguments);
};
globalThis.BOF_VOLCANIC_REFIT={state:V31,art:V31_ART};
