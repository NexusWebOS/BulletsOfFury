'use strict';
/* Main Stage 5 Chronos. First contact, native inventory, rage attack clocks and
   the orbital finish keep their established owners. Challenge copies are separate. */
const CA1205={base:{plane:hammerOnPlayerPlane,spawn:spawnBoss,tick:updateBoss,draw:drawBoss,impact:hitBoss,test:bossHitTest,
 targets:retinaBossTargets,weapon:hammerWeaponTargetable,round:drawCombatFinalProjectile,laserDraw:hammerLaserDraw,
 intercept:enemyOrdnanceCanIntercept,load:stageLoadBegin,scenery:drawBG,rocks:l5RocksDraw,theme:eh7Theme,health:bossHealthFraction,
 lock:cycleLock,world:drawWorld,state:setState,paint:eh7Paint,missileAim:fr27HammerAim},events:[]};
const CA1205_TIER=['easy','normal','hard','furious','insanity'];
const CA1205_REEL='chronus-transform',CA1205_ROTOR_FRAMES=36;
Object.assign(CA1205_ART,typeof CA1206_ROTARY_ART!=='undefined'?CA1206_ROTARY_ART:{},typeof CA1208_STRIKE_ART!=='undefined'?CA1208_STRIKE_ART:{},typeof CA1212_ART!=='undefined'?CA1212_ART:{});
const CA1205_UNFOLD=CA1205_ART.unfold_identity,CA1205_STANCE=CA1205_UNFOLD.count-1;
const CA1205_UNFOLD_MS=CA1205_UNFOLD.ends[CA1205_STANCE],CA1205_UNFOLD_TIME=CA1205_UNFOLD_MS/1000;
const CA1205_AIRS=CA1205_ART.chromium_fighter.angles;
const CA1205_STRAIGHT=CA1205_AIRS.indexOf(0);
const CA1205_FLIGHT_SOCKET=80;
const CA1205_JET_UNIT=.88;
const CA1205_GATE={chromium:.49,rage:.25};
const CA1212_MORPH_TIME=1.12,CA1212_WALL_Y=116,CA1212_HEAL_AT=2.30;
const CA1212_RAGE_KNEEL=[0,.21,.45,1.28,1.66,2.04,2.37,2.61];
const CA1225_RAGE_RISE=2.78,CA1225_RAGE_RELEASE=8.76,CA1225_RAGE_END=9.64;
const CA1225_RAGE_STRIKES=[2.63,3.26,3.93,4.52,5.08,5.56,6.02,6.40,6.71,6.99,7.23,7.45,7.65,7.83,7.99,8.13,8.28,8.42,8.58,CA1225_RAGE_RELEASE];
const CA1225_RAGE_LANES=[.24,.71,.13,.84,.34,.61,.19,.77];
const CA1225_LIGHT_PULSE=[0,1,2,1,0,1,2,1];
// Times in the decoded charge and release recordings. The release attack
// begins at .04 s and reaches its first vocal crest from .10 to .20 s.
const CA1226_RAGE_CHARGE_CUE=2.17,CA1226_RAGE_RELEASE_CUE=8.61,CA1226_RAGE_CREST=.15;
const CA1226_CHARGE_RINGS=[.46,.88,1.21,2.47,3.15,4.18,4.57,5.24,5.62,5.93,6.19,6.37];
const CA1226_RELEASE_RINGS=[.15,.32,.51,.72];
const CA1226_RING_LIFE=.62,CA1226_RING_HEIGHT=[58,36,68,22];
const CA1227_RELEASE_LIGHT=[[0,5],[.16,3],[.22,5],[.36,2],[.44,5],[.57,3],[.68,2],[.79,1],[.84,0]];
// Visual-only plasma paths ending at authored fractions of the arena.
const CA1227_RELEASE_BURSTS=[
 [.00,.13,.19],[.00,.87,.19],[.03,.27,.43],[.03,.73,.43],
 [.07,.09,.34],[.07,.92,.37],[.12,.38,.55],[.12,.62,.54],
 [.16,.16,.59],[.16,.84,.61],[.22,.25,.77],[.22,.75,.78],
 [.28,.10,.81],[.28,.91,.82],[.33,.49,.84]
];
const CA1227_RELEASE_TRAVEL=.20,CA1227_RELEASE_BLOOM=.44;
const CA1229_GLOW_WAVES=[[.015,.48,.035,.30],[.21,.48,.020,.54],[.46,.51,.065,.40]];
// Strike lanes are committed against the camera at the roar, including the
// off-center forks. The final three volleys each share one native thunder cue.
const CA1229_STORM=[[.035,[.095,.895]],[.14,[.24,.72,.93]],[.24,[.08,.43,.82]],
 [.42,[.16,.56,.91]],[.61,[.06,.33,.66,.94]]];
const CA1229_BOLT_LIFE=.20;
const CA1229_TRAVEL_RINGS=[[.035,.12,.29],[.035,.88,.29],[.14,.18,.50],[.16,.82,.48],
 [.27,.07,.62],[.30,.93,.59],[.43,.27,.74],[.46,.73,.79],[.58,.08,.70],[.62,.92,.77]];
const CA1229_TRAVEL_RING_LIFE=.61;
const CA1227_WAVE_THRUST=[3,4,5,6,7,8,9,10,11],CA1227_WAVE_FIRE=11,CA1227_WAVE_RECOVER=12;
const CA1212_REGULAR_UNIT=.85;
const CA1223_RAGE_RATE=2;
const CA1223_REGULAR_BOOK=['laser','flyby','wave','twin','laser','ship','twin','laser','flyby','wave','laser','ship'];
const CA1223_RAGE_BOOK=['twin','flyby','laser','wave'];
const CA1219_FIRE_RANGE=168;
const CA1219_ROUTE_RANGE=CA1219_FIRE_RANGE+22,CA1219_ROUTE_TOP=72;
const CA1220_STRAFE_OPEN=.58;
const CA1206_YAW_STEPS=16,CA1206_YAW_STEP=Math.PI/8;
const CA1206_SPIN_ROWS=[.012,.105,.187,.818,.909,.977];
const CA1206_ARMOR_BOOK=['bank','spin','burst','sweep','track','bank','spin'];
const CA1205_CHROMIUM_HUD='ca1205_chromium';
EH7_ART[CA1205_CHROMIUM_HUD]={...EH7_ART.stage_05,hpTint:'#2485ff',stackedHP:true};
const CA1205_REPAIR_GATE=.64;
const CA1205_BALL_GATE=.57;
const CA1205_HOVER_GATE=.535;
const CA1205_ASSEMBLY=CA1205_ART.chromium_assembly;
const CA1205_CHROME_SCALE=CA1205_ASSEMBLY.unitScale;
const CA1205_ACT={release:.63,apex:1.53,chant:1.08,call:2.94,assemble:5.40};
CA1205_ACT.drop=CA1205_ACT.assemble+CA1205_ASSEMBLY.duration;
CA1205_ACT.catch=CA1205_ACT.drop+.68;
CA1205_ACT.rock=CA1205_ACT.catch+.56;
CA1205_ACT.end=CA1205_ACT.rock+1.62;
const CA1205_ACT_VOICE={
 chant:'chronosActivationChant',activate:'chronosActivationCall',rock:'chronosActivationRock'
};
for(const [file,key] of Object.entries(CA1205_ACT_VOICE)){
 const uri='assets/game/shared/audio/chronos_activation_1205/'+file+'.mp3',slots=[],list=[];
 BOFA.sfx[key]=uri;Snd.TAME[key]={g:.98,native:true,min:0};Snd.VOICE_SET[key]=1;
 Object.defineProperty(list,0,{enumerable:true,get(){
  if(!slots[0])slots[0]={el:new window.Audio(),uri,attached:false,used:0};
  return Snd._touchVoice(slots[0]);
 }});
 Snd.pools[key]={list,slots,i:0};
}
const CA1205_CHROMIUM_STORM=[
 [.33,.16],[.91,.83],[1.53,.27],[2.03,.74],[2.50,.13],[2.96,.86],[3.22,.36],
 [CA1205_ASSEMBLY.climax,.20,.78]
];
const CA1205_REPAIR_RAISE=1.04,CA1205_REPAIR_END=5.16;
const CA1205_CUES=['hammerChaingun','bossWeaponCharge','combatServo0927','combatEnergy0927',
 'combatModule0927',CF48.key,'shieldUp','shieldBreakCombat','jetDash','combatOrb0927',
 'hammerThrow','hammerImpact','hammerEradCharge','fusionBeam','laserBeamEnd','enemyMissile','enemyLaser','laserCannon','expBig'];
for(const [name,a] of Object.entries(CA1205_ART))XART._src['ca1205_'+name]=a.path;
const ca1221ArtCells=new Map(),ca1221LampCells=new WeakMap();
const ca1221ShipCells=new Map();
let ca1221ArtStarted=false;
function ca1221PrepareArt(){
 if(ca1221ArtStarted||typeof createImageBitmap!=='function')return;
 ca1221ArtStarted=true;
 const [shipWidth,shipHeight]=SF1111_ART[CA1205_REEL].cell;
 // The opening holds on cell zero. Keep the compositor from decoding the entire reel on arrival.
 for(const material of ['regular','hit']){
  const key=`sf1111_${CA1205_REEL}_${material}`,source=XART.raw(key);
  if(!source?.decode)continue;
  source.decode().then(()=>createImageBitmap(source,0,0,shipWidth,shipHeight)).then(image=>{
   ca1221ShipCells.set(material,image);
  }).catch(()=>{});
 }
 for(const name of ['activation_gun','chromium_hover','chromium_hover_hit','unfold_identity','gun48',
  'rotary_round','rotary_actor_tracer','strike_aim_tracer','twin_charge_field','twin_charge_coil',
  'rage_unarmed_actor','rage_twin_actor','rage_cannon_blast','rage_twin_down_blaster','rage_reactor_beam','rage_twin_charge_field',
  'rage_kneel','rage_ignite','rage_wave_actor','rage_wave_actor_blue_lamps','rage_unarmed_actor_blue_lamps',
  'rage_twin_actor_blue_lamps','rage_kneel_blue_lamps','rage_ignite_blue_lamps',
  'rage_unit_1015','rage_fire_ring_rear','rage_fire_ring_front',
  'rage_release_core','rage_release_burst','rage_release_spark',
  'rage_release_glow_sweep','rage_release_red_lightning','rage_release_travel_ring',
  'rage_wave_actor_far','rage_wave_actor_far_hit','rage_wave_actor_far_blue_lamps','rage_wave_orb',
  'rage_ignite_ember_glow','rage_unarmed_actor_ember_glow','rage_twin_actor_ember_glow',
  'rage_wave_actor_ember_glow','rage_wave_actor_far_ember_glow']){
  const source=XART.raw('ca1205_'+name);
  // HC1209: these banks used to be cut into 1,563 cells up front with
  // createImageBitmap(img, rect). Chromium re-decodes the whole sheet on the main
  // thread for every such crop, so the HAMMER/BOSS5 fight froze for ~50 s and the
  // ~380 MB of copies could take the page down. Now each sheet is only decoded once,
  // one at a time in the background; ca1205Atlas already draws straight from the sheet.
  if(source?.decode)ca1221SheetQueue.push(source);
 }
 ca1221WarmSheets();
 const lamps=XART.raw('ca1205_chromium_lamps_3');
 if(!lamps?.decode)return;
 lamps.decode().then(()=>createImageBitmap(lamps)).then(async sheet=>{
  for(const art of Object.values(CA1205_ART))for(const entry of Object.values(art.lamps||{})){
   if(!entry||entry[0]!==3||ca1221LampCells.has(entry))continue;
   const [,,sy,w,h,,,boost]=entry;
   ca1221LampCells.set(entry,await createImageBitmap(sheet,entry[1],sy,w*8,h*(boost?2:1)));
  }
  sheet.close?.();
 }).catch(()=>{});
}
const ca1221SheetQueue=[];
let ca1221Warming=false;
async function ca1221WarmSheets(){
 if(ca1221Warming)return;
 ca1221Warming=true;
 try{
  while(ca1221SheetQueue.length){
   try{await ca1221SheetQueue.shift().decode();}catch(e){}
   await new Promise(r=>setTimeout(r,0));
  }
 }finally{ca1221Warming=false;}
}

function ca1205Own(b){return !!b?._ca1205;}
function ca1205RevealLayer(b){
 const Q=b?._ca1205;
 if(!Q)return false;
 const phase=b._hammer.c30?.phase;
 return !!(Q.entry||Q.transform||Q.form==='rage'&&['kame_charge','kame_thrust','kame_fire'].includes(phase));
}
function ca1205InBackgroundFlight(Q){
 return !!(Q?.rotary?.scene||Q?.hover?.launched&&!Q.hover.caught);
}
function ca1205Log(b,event,data={}){
 const Q=b._ca1205;CA1205.events.push({event,form:Q.form,t:b.t,hp:b.hp,...data});
 if(CA1205.events.length>260)CA1205.events.shift();
}
function ca1228RageLight(Q){
 if(Q.transform==='rage')return Q.rageAudio.light;
 const R=boss?._hammer?.c30;
 const pulse=2-Math.abs(2-Math.floor(Q.lightClock*10)%4);
 switch(R?.phase){
  case 'kame_charge':case 'gather':return Math.min(5,1+Math.floor(R.t*1.6)+pulse);
  case 'kame_thrust':case 'thrust':return 4+Number(pulse===2);
  case 'kame_fire':case 'beam':return R.t<.14||pulse===2?5:4;
  case 'kame_recover':case 'recover':return Math.max(2,4-Math.floor(R.t*6));
  default:return Q.timer<.12?1:2+pulse;
 }
}
function ca1205Atlas(name,frame,x,y,unit=1){
 const a=CA1205_ART[name],key='ca1205_'+name,cell=ca1221ArtCells.get(name)?.[frame];
 if(!cell&&!XART.rdy(key))return false;
 const left=Math.round(x-a.pivot[0]*unit),top=Math.round(y-a.pivot[1]*unit);
 const lamps=a.lamps?.[frame],eyes=CA1212_EYES[name];
 const eyeArt=eyes&&CA1205_ART[eyes],eye=eyeArt?.marks[frame];
 const Q=(lamps||eye||a.rageGlow)&&!boss?.dead?boss?._ca1205:null;
 const rageLight=Q&&(eyeArt?.ladder||a.rageGlow)?ca1228RageLight(Q):0;
 const snap=Q||a.pixelSnap,smooth=snap&&ctx.imageSmoothingEnabled;
 if(snap)ctx.imageSmoothingEnabled=false;
 if(cell)ctx.drawImage(cell,left,top,a.w*unit,a.h*unit);
 else ctx.drawImage(XART.get(key),frame%a.cols*a.w,Math.floor(frame/a.cols)*a.h,a.w,a.h,left,top,a.w*unit,a.h*unit);
 if(name==='rage_ignite'&&rageLight){
  const [dx,dy,start]=CA1205_ART.rage_unit_1015.marks[frame];
  ca1205Atlas('rage_unit_1015',start+rageLight,left+dx+a.pivot[0],top+dy+a.pivot[1]);
 }
 if(a.rageGlow&&rageLight){
  const [dx,dy,start]=CA1205_ART[a.rageGlow].marks[frame];
  const level=rageLight>=5?2:rageLight>=3?1:0;
  ca1205Atlas(a.rageGlow,start+level,left+dx*unit,top+dy*unit,unit);
 }
 if(!Q){if(snap)ctx.imageSmoothingEnabled=smooth;return true;}
 const beat=(Q.lightClock-Q.lightOrigin)*8/CA1205_ASSEMBLY.lightPeriod;
 const phase=((Math.floor(beat)%8)+8)%8;
 if(lamps){
  const [page,sx,sy,w,h,dx,dy,boost]=lamps,key='ca1205_chromium_lamps_'+page;
  const strip=ca1221LampCells.get(lamps);
  if(strip||XART.rdy(key)){
   const row=boost&&Q.lightCharge>=.42?1:0;
   ctx.drawImage(strip||XART.get(key),(strip?0:sx)+phase*w,(strip?0:sy)+row*h,w,h,left+dx*unit,top+dy*unit,w*unit,h*unit);
  }
 }
 if(eye&&XART.rdy('ca1205_'+eyes)){
  const [dx,dy,start]=eye,art=eyeArt;
  const f=start+(art.ladder?rageLight:art.steps?.[phase]??phase);
  const light=ca1221ArtCells.get(eyes)?.[f],x=Math.round(left+dx*unit),y=Math.round(top+dy*unit);
  if(light)ctx.drawImage(light,x,y,art.w*unit,art.h*unit);
  else ctx.drawImage(XART.get('ca1205_'+eyes),f%art.cols*art.w,Math.floor(f/art.cols)*art.h,art.w,art.h,x,y,art.w*unit,art.h*unit);
 }
 ctx.imageSmoothingEnabled=smooth;
 return true;
}
function ca1205Angle(heading){return CA1205_AIRS[heading]*Math.PI/180;}
function ca1205Heading(degrees){return clamp(Math.round(degrees/10)+CA1205_STRAIGHT,0,CA1205_AIRS.length-1);}
function ca1205Aim(x,y,target){
 const degrees=Math.atan2(target.x-x,Math.max(105,target.y-y))*180/Math.PI;
 return ca1205Heading(degrees);
}
function ca1205ShotPoint(b,bank=b._ca1205.form==='ship'?'gun48':'actor'){
 const Q=b._ca1205;
 if(bank!=='gun48'){
  if(Q.rotary){
   const R=Q.rotary,yaw=R.yaw;
   if(R.firePose!=null||R.launchPose!=null)return ca1210GunPoint(b,R);
   const bore=R.depth!=null?CA1205_ART.strike_spin_depth.muzzles[R.depth*16+yaw]:CA1205_ART.rotary_actor.muzzles[yaw];
   const x=Math.round(b.x+(bore?.[0]??0)*CA1205_CHROME_SCALE);
   const y=Math.round(b.y+(bore?.[1]??0)*CA1205_CHROME_SCALE);
   return{x,y,muzzleX:x,muzzleY:y,bank,yaw,angle:yaw*CA1206_YAW_STEP,hidden:!bore};
  }
  const a=Q.form==='chromium'?CA1205_ART.chromium_identity:CA1205_UNFOLD;
  const unit=Q.form==='chromium'?CA1205_CHROME_SCALE:1;
  const [dx,dy]=a.muzzle,x=Math.round(b.x+dx*unit),y=Math.round(b.y+dy*unit);
  return{x,y,muzzleY:y,muzzleX:x,bank,heading:CA1205_STRAIGHT};
 }
 const heading=Q.flight?.heading??CA1205_STRAIGHT,a=ca1205Angle(heading),dx=Math.sin(a),dy=Math.cos(a);
 const unit=Q.flight||Q.transform==='ship'?CA1205_JET_UNIT:1;
 if(b._hammer.chainDestroyed){
  const x=Math.round(b.x+96*unit*dx),y=Math.round(b.y+96*unit*dy);
  return {x,y,muzzleX:x,muzzleY:y,bank,heading,unit};
 }
 const m=(CA1205_FLIGHT_SOCKET-Math.min(3,Q.flash*33))*unit,bore=m+CA1205_ART.gun48.bore*unit;
 return{x:Math.round(b.x+dx*m),y:Math.round(b.y+dy*m),muzzleX:Math.round(b.x+dx*bore),
  muzzleY:Math.round(b.y+dy*bore),bank,heading,unit};
}
function ca1205Muzzle(b,m){
 const flash=b._ca1205.flash;
 if(flash<=0||m.hidden)return;
 const phase=clamp(Math.floor((1-flash/.075)*8),0,7);
 if(m.aimSlot!=null)ca1205Atlas('strike_aim_muzzle',m.aimSlot*8+phase,m.muzzleX,m.muzzleY);
 else if(m.yaw!=null)ca1205Atlas('rotary_actor_muzzle',m.yaw*8+phase,m.muzzleX,m.muzzleY);
 else ca1205Atlas('rotary_muzzle',m.heading*8+phase,m.muzzleX,m.muzzleY,m.unit??1);
}
function ca1205MarkHit(owner,time=.12){
 markHit(owner,time);
 if(efxClock-(owner._ca1205HitAt??-1)>=.16)owner._ca1205HitAt=efxClock;
}
function ca1205WhiteFlash(owner){return owner.flash>0&&efxClock-(owner._ca1205HitAt??efxClock)<.073;}
function ca1205Rotor(b){return Math.floor(b._ca1205.rotor*CA1205_ROTOR_FRAMES)%CA1205_ROTOR_FRAMES;}
function ca1205Gun(b,m,flight=false){
 const Q=b._ca1205,hit=ca1205WhiteFlash(Q.gun),f=ca1205Rotor(b);
 if(flight){
  const a=CA1205_ART.fighter_rotor;
  ca1205Atlas('fighter_rotor',m.heading*a.phases+(hit?a.phases-1:Math.floor(f/4)),m.x,m.y,CA1205_JET_UNIT);
 }else ca1205Atlas('gun48',hit?CA1205_ROTOR_FRAMES:f,m.x,m.y);
 ca1205Muzzle(b,m);
}
function ca1205ShieldPose(R){
 const max=CA1205_ART.shield_pose.count-1;
 if(R.age>=CA1205_REPAIR_END)return Math.max(0,max-Math.floor((R.age-CA1205_REPAIR_END)/.068));
 return Math.min(max,Math.floor(R.age/.106));
}
function ca1205Actor(b){
 const Q=b._ca1205,hit=ca1205WhiteFlash(b),f=ca1205Rotor(b);
 const R=Q.rotary,launch=R?.launchPose!=null,pose=R?.launchPose??R?.firePose;
 if(pose!=null){
  const group=launch?'strike_launch':'strike_hover',m=ca1210GunPoint(b,R),k=CA1205_CHROME_SCALE;
  const gun=CA1205_ART[m.gunKey];
  ca1205Atlas(group+(hit?'_body_hit':'_body'),pose,b.x,b.y,k);
  if(!hit)ca1205Atlas(group+'_support',m.handFrame,b.x,b.y,k);
  ca1205Atlas(m.gunKey+(hit?'_hit':''),hit?m.aimSlot:m.aimSlot*gun.phases+Math.floor(f/6),m.x,m.y,k);
  ca1205Atlas(group+(hit?'_hands_hit':'_grip'),m.handFrame,b.x,b.y,k);
  ca1205Muzzle(b,m);return;
 }
 if(R?.depth!=null){
  ca1205Atlas(hit?'strike_spin_depth_hit':'strike_spin_depth',R.depth*16+R.yaw,b.x,b.y,CA1205_CHROME_SCALE);
  ca1205Muzzle(b,ca1205ShotPoint(b,'actor'));return;
 }
 const yaw=Q.rotary?.yaw;
 if(yaw){
  const art=CA1205_ART.rotary_actor,barrel=CA1205_ART.rotary_actor_barrel;
  const phase=Math.floor(Q.lightClock*4/CA1205_ASSEMBLY.lightPeriod)%art.lights;
  ca1205Atlas(hit?'rotary_actor_hit':'rotary_actor',hit?yaw:yaw*art.lights+phase,b.x,b.y,CA1205_CHROME_SCALE);
  const anchor=barrel.anchors[yaw];
  if(!hit&&anchor)ca1205Atlas('rotary_actor_barrel',yaw*barrel.phases+Math.floor(f/6),
   b.x+anchor[0]*CA1205_CHROME_SCALE,b.y+anchor[1]*CA1205_CHROME_SCALE,CA1205_CHROME_SCALE);
  ca1205Muzzle(b,ca1205ShotPoint(b,'actor'));return;
 }
 if(Q.repair){
  const R=Q.repair;
  const pose=R.stunned?'repair_down':'shield_pose';
  const frame=R.stunned?ca1205DownPose(R):ca1205ShieldPose(R);
  const p=ca1212RepairAnchor(b);
  ca1205Atlas(hit?pose+'_hit':pose,frame,p.x,p.y,CA1205_CHROME_SCALE);
  if(!hit&&!R.stunned)ca1205Atlas('held_rotor',f,p.x,p.y,CA1205_CHROME_SCALE);
  return;
 }else if(Q.form==='chromium'){
  ca1205Atlas(hit?'chromium_identity_hit':'chromium_identity',hit?0:6,b.x,b.y,CA1205_CHROME_SCALE);
 }else{
  ca1205Atlas(hit?'identity_hit':'unfold_identity',hit?0:CA1205_STANCE,b.x,b.y);
 }
 if(!hit&&!Q.repair?.stunned)ca1205Atlas('held_rotor',f,b.x,b.y,Q.form==='chromium'?CA1205_CHROME_SCALE:1);
 ca1205Muzzle(b,ca1205ShotPoint(b,'actor'));
}
function ca1205Ship(b){
 const image=ca1221ShipCells.get(b.flash>0?'hit':'regular');
 if(!image){sf1111Blit(sf1111Sample(CA1205_REEL,0,'regular'),b.x,b.y,b.flash>0);return;}
 const [px,py]=SF1111_ART[CA1205_REEL].pivot;
 ctx.drawImage(image,Math.round(b.x-px),Math.round(b.y-py));
 SF1111.draws[CA1205_REEL]=(SF1111.draws[CA1205_REEL]||0)+1;
}
function ca1205Fighter(b){
 const hit=ca1205WhiteFlash(b),graphite=b._hammer.chainDestroyed;
 const bank=graphite?(hit?'graphite_fighter_hit':'graphite_fighter'):(hit?'fighter_hit':'chromium_fighter');
 ca1205Atlas(bank,b._ca1205.flight?.heading??CA1205_STRAIGHT,b.x,b.y,CA1205_JET_UNIT);
}
function ca1205Morph(b,u,chrome=false){
 const elapsed=Math.min(CA1205_UNFOLD_MS-.01,clamp(u,0,1)*CA1205_UNFOLD_MS);
 const f=CA1205_UNFOLD.ends.findIndex(end=>elapsed<end);
 if(chrome&&f===CA1205_STANCE)ca1205Actor(b);
 else if(chrome&&f===0){ca1205Fighter(b);ca1205Gun(b,ca1205ShotPoint(b,'gun48'),true);}
 else ca1205Atlas(chrome?'chromium_identity_fold':'unfold_identity',f,b.x,b.y,chrome&&f>=10?CA1205_CHROME_SCALE:1);
}
function ca1205Bounds(b){
 const form=b._ca1205.form;
 const unit=form==='chromium'?CA1205_CHROME_SCALE:1;
 const jet=b._ca1205.flight?CA1205_JET_UNIT:1;
 b.w=form==='ship'?218*jet:148*unit;
 b.h=form==='ship'?144*jet:152*unit;
 b._drawY=b.y;
}
function ca1205Protect(b,next){
 const Q=b._ca1205;Q.transform=next;Q.timer=0;Q.attack='wait';Q.strike=-1;Q.flash=0;Q.repair=null;Q.rotary=null;Q.peel=null;Q.regularAttack=null;b._noHit=true;
 Q.payload=null;
 if(next==='chromium'){
  // Align the dialogue and live pose lamps to the baked assembly's first beat.
  Q.lightOrigin=Q.lightClock+CA1205_ACT.assemble;
  const mid=(camLeftX()+camRightX())*.5;
  Q.assembly={x:b.x,y:b.y,toX:clamp(b.x,mid-38,mid+38),toY:viewTopY()+184,lock:0,strike:0,channels:[]};
 }
 if(next==='rage')Q.rageAudio={light:0,strikes:[],rings:[],chargeRing:0,releaseRing:0,accentAt:-1};
 for(const q of eBullets)if(q._ca1205Owner===b)q.dead=true;
 Snd.stopCue('hammerChaingun');
 combatAudio0927(b,'combatServo0927',.26);ca1205Log(b,'transform',{next});
}
function ca1205SetForm(b,next){
 const Q=b._ca1205;Q.form=next;Q.transform=null;Q.timer=0;Q.attack='wait';Q.next=.42;Q.volley=0;Q.pattern=0;
 if(next==='chromium'){Q.assembly=null;Q.next=.64-Q.rank*.075;}
 b._noHit=false;b.enter=false;ca1205Bounds(b);
 if(next==='ship')ca1205FlightStart(b,true);
 if(next==='regular'){Q.flight=null;Q.next=.52;Q.regularAttack=null;}
 if(next==='rage'){
  Q.flight=null;Q.ragePending=false;b._hammer._hf22Red=true;
  bossPhaseMusic(5,3);
  if(Q.rageAudio?.handoffAt==null)chronosRageRings(b);
  c30Start(b);cf50Sync(b);
 }else b._hammer.state='arsenal';
 combatAudio0927(b,'combatEnergy0927',.25);ca1205Log(b,'combat');
}
function ca1205ActivationVoice(b,role){
 const accepted=Snd.play(CA1205_ACT_VOICE[role],.95);
 ca1205Log(b,'chromium voice',{role,accepted});
}
function ca1205ChromiumTick(b){
 const Q=b._ca1205,A=Q.assembly,t=Q.timer;
 const u=clamp(t/.43,0,1),ease=u*u*(3-2*u);
 b.x=lerp(A.x,A.toX,ease);b.y=lerp(A.y,A.toY,ease);ca1205Bounds(b);
 const T=CA1205_ACT,prev=A.age??0;
 A.age=t;
 if(prev<T.release&&t>=T.release){
  combatAudio0927(b,'hammerThrow',.28);ca1205Log(b,'chromium gun released');
 }
 if(prev<T.chant&&t>=T.chant)ca1205ActivationVoice(b,'chant');
 if(prev<T.call&&t>=T.call)ca1205ActivationVoice(b,'activate');
 if(prev<T.catch&&t>=T.catch){
  combatAudio0927(b,'hammerImpact',.32);shake=Math.max(shake,3);
  ca1205Log(b,'chromium gun caught');
 }
 if(prev<T.rock&&t>=T.rock)ca1205ActivationVoice(b,'rock');
 const build=t-T.assemble;
 const framed=clamp((build-CA1205_ASSEMBLY.climax)/.39,0,1);
 // Move the enlarged armor into the space above the dialogue window.
 b.y=lerp(b.y,viewTopY()+158,framed*framed*(3-2*framed));
 b._drawY=b.y;
 const locks=CA1205_ASSEMBLY.locks;
 const next=locks[A.lock]?.[1]-build;
 if(next>=.084&&next<.22){
  shake=Math.max(shake,1.4+Math.sin(t*111)*.55);
  if(A.hold!==A.lock){A.hold=A.lock;combatAudio0927(b,'combatServo0927',.23);}
 }
 while(A.lock<locks.length&&build>=locks[A.lock][1]){
  const [plate]=locks[A.lock++];
  const final=A.lock===locks.length;
  combatAudio0927(b,final?'combatEnergy0927':'combatServo0927',.16);
  shake=Math.max(shake,final?7:1.7);
  ca1205Log(b,'chromium plate locked',{plate});
 }
 while(A.strike<CA1205_CHROMIUM_STORM.length&&build>=CA1205_CHROMIUM_STORM[A.strike][0]){
  const [local,...lanes]=CA1205_CHROMIUM_STORM[A.strike],at=local+T.assemble;
  const left=camLeftX(),width=camRightX()-left,y=viewTopY()-8;
  A.channels.push({at,x:lanes.map(k=>left+k*width),y});
  chronosLightningStrike(b,A,'chromium-assembly',A.strike++);
  ca1205Log(b,'chromium lightning',{strike:A.strike});
 }
 if(!A.spellArc&&t>=T.apex+.09){
  A.spellArc=true;
  const left=camLeftX(),width=camRightX()-left;
  A.channels.push({at:T.apex+.09,x:[left+width*.24,left+width*.81],y:viewTopY()-8});
 }
 if(t>=T.end)ca1205SetForm(b,'chromium');
}
function ca1205ChromiumVeil(f){
 const left=Math.floor(camLeftX()),right=Math.ceil(camRightX()),top=Math.floor(viewTopY()),bottom=top+Math.ceil(viewH());
 const a=CA1205_ART.chromium_veil;
 ctx.save();ctx.beginPath();ctx.rect(left,top,right-left,bottom-top);ctx.clip();
 for(let y=top;y<bottom;y+=a.h)for(let x=left;x<right;x+=a.w)ca1205Atlas('chromium_veil',f,x,y);
 ctx.restore();
}
function ca1205DrawTossGun(x,y,t,T,direction=1,unit=1){
 const G=CA1205_ART.activation_gun;
 const elapsed=t-T.release,length=T.catch-T.release;
 const u=clamp(elapsed/length,0,1);
 const rise=clamp((t-T.release)/(T.apex-T.release),0,1);
 const fall=clamp((t-T.drop)/(T.catch-T.drop),0,1);
 const tossX=direction*84*Math.sin(Math.PI*.5*rise)*(1-fall*fall);
 const tossY=t<T.drop?lerp(34*unit,-109,rise*(2-rise)):lerp(-109,5*unit,fall*fall);
 // The gun keeps turning at one rate from release to the hands.
 const yaw=Math.round(u*Math.round(length*.58)*G.depth)%G.depth;
 const roll=Math.round(u*Math.round(length*.76)*G.turn)%G.turn;
 ca1205Atlas('activation_gun',yaw*G.turn+roll,x+tossX,y+tossY,unit);
}
function ca1205ActingPose(b,key,frame,unit=1){
 ca1205Atlas(key,frame,b.x,b.y,unit);
 const grip=CA1205_ART[key].grips[frame];
 if(grip!=null)ca1205Atlas('held_rotor',ca1205Rotor(b),b.x,b.y+(grip-78)*unit,unit);
}
function ca1205CatchPose(b,delta,unit=1){
 const frame=[-.34,-.22,-.09,0,.075,.15,.225,.30,.40].filter(at=>delta>=at).length;
 ca1205ActingPose(b,'activation_catch',frame,unit);
}
// Independent exposure sheets follow the recorded syllables, including rests.
function ca1205Performance(b,key,age){
 const starts=CA1205_ART[key].starts;
 let f=0;
 while(f+1<starts.length&&age*1000>=starts[f+1])f++;
 const unit=key==='activation_speech'?CA1205_CHROME_SCALE:1;
 ca1205Atlas(key,f,b.x,b.y,unit);
 if(key==='activation_speech')ca1205Atlas('held_rotor',ca1205Rotor(b),b.x,b.y,unit);
}
function ca1205ChromiumDraw(b){
 const Q=b._ca1205,A=Q.assembly,t=Q.timer,T=CA1205_ACT,build=t-T.assemble,climax=build-CA1205_ASSEMBLY.climax;
 const fittedScale=build>=0?CA1205_CHROME_SCALE:1;
 const heldScale=climax>=0?CA1205_CHROME_SCALE:1;
 for(const s of A.channels){
  const age=t-s.at;
  if(age>=.27)continue;
  const f=Math.floor(age/.27*8);
  for(const x of s.x)ca1205Atlas('chromium_sky_bolt',f,x,s.y);
 }
 if(t<.15){
  ca1205Atlas('unfold_identity',CA1205_STANCE,b.x,b.y);
  ca1205Atlas('held_rotor',ca1205Rotor(b),b.x,b.y);
 }else if(t<T.chant){
  const f=[.30,.42,.53,T.release,.72,.81,.93].filter(at=>t>=at).length;
  ca1205ActingPose(b,'activation_toss',f);
 }else if(t<T.call){
  ca1205Performance(b,'activation_chant',t-T.chant);
 }else if(t<T.assemble){
  ca1205Performance(b,'activation_call',t-T.call);
 }else if(t<T.drop){
  const n=CA1205_ASSEMBLY.count,f=Math.min(n-1,Math.floor(build/CA1205_ASSEMBLY.duration*n));
  ca1205Atlas('chromium_assembly',f,b.x,b.y,CA1205_CHROME_SCALE);
 }else if(t<T.rock){
  ca1205CatchPose(b,t-T.catch,heldScale);
 }else if(t<T.end-.19){
  ca1205Performance(b,'activation_speech',t-T.rock);
 }else{
  ca1205Atlas('chromium_identity',6,b.x,b.y,heldScale);
  ca1205Atlas('held_rotor',ca1205Rotor(b),b.x,b.y,heldScale);
 }
 if(t>=T.release&&t<T.catch)ca1205DrawTossGun(b.x,b.y,t,T,1,heldScale);
 for(let i=Math.max(0,A.lock-2);i<A.lock;i++){
  const [plate,at,dx,dy]=CA1205_ASSEMBLY.locks[i],age=build-at,x=b.x+dx*fittedScale,y=b.y+dy*fittedScale;
  if(age>=.28)continue;
  if(plate.includes('shoulder')||plate==='reactor'){
   const bank=plate==='reactor'?0:dx<0?1:2;
   ca1205Atlas('chromium_lock_bolt',bank*8+Math.floor(age/.28*8),x,y);
  }
  if(plate==='reactor'){
   for(const side of [-1,1])ca1205Atlas('chromium_lock_sparks',Math.floor(age/.28*7),x+side*32,y-5);
  }else ca1205Atlas('chromium_lock_sparks',Math.floor(age/.28*7),x,y);
 }
 // Let the iris open before the shock ring clears the breastplate.
 if(climax>=.50&&climax<.90){
  const n=CA1205_ART.chromium_reactor_ring.count;
  ca1205Atlas('chromium_reactor_ring',Math.floor((climax-.50)/.40*n),b.x,b.y+19*heldScale,heldScale);
 }
 if(climax>=0&&climax<.133)ca1205ChromiumVeil(10+Math.min(2,Math.floor(climax/.045)));
}
function ca1205ActivationDialogue(b){
 const t=b._ca1205.timer,T=CA1205_ACT,w=VW*.9,h=94;
 const line=t>=T.call&&t<T.assemble?['Chromium Armor Mode, Activate!',T.call,'stern']:
  t>=T.rock?['Lets Rock!',T.rock,'neutral']:null;
 if(!line)return;
 const [full,,pose]=line,shown=full;
 dlgBox._tw={key:String(state)+'|CHRONOS|'+full,count:shown.length,at:performance.now(),auto:false};
 dlgBox({who:'CHRONOS',full,shown,forceShown:true,portraitKey:'c112_chronos_'+pose,
  pw:w,ph:h,fixedHeight:true,x:(VW-w)/2,y:VH-h-12,maxBottom:VH-8});
}
function ca1205IntroTick(b,dt){
 const Q=b._ca1205;
 if(Q.entry==='flyby'){
  b.y-=650*dt;b._drawY=b.y;
  if(b.y<=viewTopY()-188){Q.entry='return';b.y=viewTopY()-192;ca1205Log(b,'flyby-cleared');}
  return;
 }
 if(Q.entry==='return'){
  b.y=Math.min(VH*.30,b.y+235*dt);b._drawY=b.y;
  if(b.y>=VH*.30){Q.entry=null;ca1205Protect(b,'gun');}
  return;
 }
 if(!fb2IntroActive()){Q.entry=null;ca1205Protect(b,'chromium');}
}
function ca1205MarkRound(q,b){
 Object.assign(q,{_ca1205Owner:b,_boss:true,_noArsenal:true,_ordinaryHostile:true,_weaponProof:true,
  _shootable:false,_s3kOriginalProof:false});
 return q;
}
function ca1219FireRoom(x,y,spread=0){
 const p=targetShip(x,y);
 return p.dead||p.out||dist2(x,y,p.x,p.y)>=(CA1219_FIRE_RANGE+spread)**2;
}
function ca1219RangedY(x,y,dx,dy){
 const range=CA1219_ROUTE_RANGE;
 let ceiling=y;
 for(const seat of seatList()){
  const p=seatShip(seat);
  if(!p||p.dead||p.out)continue;
  const side=Math.abs(x+dx-p.x);
  if(side<range)ceiling=Math.min(ceiling,p.y-dy-Math.sqrt(range*range-side*side));
 }
 return Math.min(y,Math.max(viewTopY()+CA1219_ROUTE_TOP,ceiling));
}
function ca1219RakeLane(x,dx,dy){
 // Shift to a flank if climbing alone would push the armor behind the HUD.
 const muzzleY=viewTopY()+CA1219_ROUTE_TOP+dy,p=targetShip(x+dx,muzzleY);
 const rise=Math.max(0,p.y-muzzleY),range=CA1219_ROUTE_RANGE;
 if(p.dead||p.out||rise>=range)return x;
 const center=p.x-dx,side=Math.sqrt(range*range-rise*rise);
 if(Math.abs(x-center)>=side)return x;
 const left=camLeftX()+92,right=camRightX()-92;
 const preferred=center+Math.sign(x-center||1)*side;
 if(preferred>=left&&preferred<=right)return preferred;
 return clamp(2*center-preferred,left,right);
}
function ca1219AdvanceRotary(Q,pulsed){
 Q.volley++;Q.next+=Q.interval;
 if(pulsed&&Q.volley<Q.rounds&&Q.volley%Q.pulse===0)Q.next+=.18-Q.rank*.021;
}
function ca1205Fire(b){
 const Q=b._ca1205,rank=Q.rank,F=Q.flight,m=ca1205ShotPoint(b),ship=Q.form==='ship';
 const a=m.angle??ca1205Angle(m.heading),crossX=Math.cos(a),crossY=-Math.sin(a);
 const dive=ship&&F.state==='charge';
 const speed=(dive?10.4:ship?8.25:Q.form==='chromium'?8.35:7.80)+rank*.54;
 const rails=rank>=2?(dive?[-15,0,15]:[-11,0,11]):[-5,5];
 const pulsed=!ship&&Q.move==='burst';
 // Range is managed by movement. Once the FOV has committed, every counted volley fires.
 Q.flash=.075;
 if(ship&&b._hammer.chainDestroyed){
  for(const n of rails)ca1212LaserRound(b,m.muzzleX+n*crossX,m.muzzleY+n*crossY,m.heading,speed*.85);
  if(Q.volley===0)combatAudio0927(b,'enemyLaser',.29);
  Q.volley++;Q.next+=Q.interval*1.65;
  return;
 }
 // All rails stay parallel to the current bore angle.
 for(const n of rails){
  const q=ca1205MarkRound(eShootT(m.muzzleX+n*crossX,m.muzzleY+n*crossY,Math.PI/2-a,speed,'mg',
   {silent:true,noMuzzle:true,w:8,h:16}),b);
  if(m.heading===CA1205_STRAIGHT)q.vx=0;
  if(m.aimSlot!=null)q._ca1210Tracer=m.aimSlot;
  else if(m.yaw!=null)q._ca1206Tracer=m.yaw;
  else q._ca1205Tracer=m.heading;
 }
 if(Q.volley===0||pulsed&&Q.volley%Q.pulse===0){
  combatAudio0927(b,'hammerChaingun',.22);
  ca1205Log(b,'burst',{move:ship?'fighter '+F.state:Q.move,rounds:(pulsed?Q.pulse:Q.rounds)*rails.length,
   x:m.muzzleX,y:m.muzzleY,heading:m.heading,yaw:m.yaw,aimSlot:m.aimSlot});
 }
 ca1219AdvanceRotary(Q,pulsed);
}
function ca1205Tell(b,m,progress){
 const color=l23FovPhase(clamp(progress,0,1)),i=['green','yellow','red'].indexOf(color);
 ca1205Atlas('rotary_warning',i*CA1205_AIRS.length+m.heading,m.muzzleX,m.muzzleY);
}
function ca1206Yaw(value){
 return ((value%CA1206_YAW_STEPS)+CA1206_YAW_STEPS)%CA1206_YAW_STEPS;
}
function ca1207Glide(b,x,y,speed,dt){
 const dx=x-b.x,dy=y-b.y,d=Math.hypot(dx,dy);
 const u=d>0?Math.min(1,speed*dt/d):0;
 b.x+=dx*u;b.y+=dy*u;ca1205Bounds(b);
}
function ca1207Ease(u){return u*u*(3-2*u);}
function ca1207LaneX(x){return clamp(x,camLeftX()+84,camRightX()-84);}
function ca1207PeelAway(b,expose=false){
 const Q=b._ca1205,left=camLeftX(),right=camRightX(),mid=(left+right)/2;
 const direction=b.x<mid?1:-1;
 Q.peel={x:clamp(b.x+direction*(65+Q.rank*14),left+88,right-88),y:Math.max(viewTopY()+91,b.y-52),expose};
 Q.attack='recover';Q.beat=0;Q.next=.56-Q.rank*.103;
}
function ca1207PeelTick(b,dt,speedFactor=1){
 const Q=b._ca1205;
 ca1207Glide(b,ca1207LaneX(Q.peel.x),Q.peel.y,(255+Q.rank*47)*speedFactor,dt);
 Q.next-=dt;
 if(Q.next>0)return;
 const expose=Q.peel.expose;
 Q.peel=null;Q.rotary=null;
 if(expose){
  Q.attack='strafe-open';Q.beat=0;Q.recoveryY=b.y;Q.flash=0;
  ca1205Log(b,'strafe recovery',{move:Q.move,duration:CA1220_STRAFE_OPEN});return;
 }
 ca1205StartAttack(b);
}
function ca1206StartRotary(b){
 const Q=b._ca1205,spin=Q.move==='spin',left=camLeftX(),right=camRightX(),mid=(left+right)/2,top=viewTopY();
 const p=targetShip(b.x,b.y),bank=spin?null:ca1208BankPlan(b,p);
 const direction=spin?(b.x<=mid?1:-1):bank.direction;
 const y=spin?top+108:bank.y;
 const span=Math.min((right-left)/2-88,71+Q.rank*13);
 const x=spin?mid-span*direction:bank.x;
 const duration=spin?2.23-Q.rank*.115:0;
 const R=Q.rotary={spin,direction,x,y,endX:spin?mid+span*direction:x,yaw:0,row:0,duration,gap:clamp(p.x,left+96,right-96)};
 if(bank){
  Q.lastBank=direction;R.holdX=b.x;R.holdY=b.y;
  const distance=Math.hypot(R.x-R.holdX,R.y-R.holdY+CA1210_DASH_LIFT);
  R.travel=Math.max(.37,1.5*distance/(650+Q.rank*75));
  R.aimStep=0;R.aimCooldown=0;
  ca1205Log(b,'side dash',{direction,x,y,lead:bank.aim,distance:Math.hypot(x-b.x,y-b.y)});
 }else{
  R.depth=0;R.scene={phase:'depart',x:b.x,y:b.y,age:0,time:.57};
  combatAudio0927(b,'jetDash',.28);
 }
 Q.attack=spin?'position':'brace';Q.warn=spin?1.10-Q.rank*.073:.91-Q.rank*.062;
 Q.interval=spin?.119-Q.rank*.008:[.062,.052,.040,.029,.025][Q.rank];
 Q.rounds=15+Q.rank*4;
 if(spin)ca1205Log(b,'warning',{move:Q.move,direction});
}
function ca1206RotaryRound(b,m,vx,vy){
 const yaw=ca1206Yaw(Math.round(Math.atan2(vx,vy)/CA1206_YAW_STEP));
 const q=ca1205MarkRound(eShootT(m.muzzleX,m.muzzleY,Math.atan2(vy,vx),Math.hypot(vx,vy),'mg',
  {silent:true,noMuzzle:true,w:8,h:12}),b);
 q._ca1206Tracer=yaw;return q;
}
function ca1206SpinRow(b,R,m){
 const Q=b._ca1205,left=camLeftX()+19,right=camRightX()-19;
 const lanes=Math.max(5,Math.floor((right-left)/(58-Q.rank*5)));
 const y=viewTopY()+419,dy=Math.max(58,y-m.muzzleY),vy=5+Q.rank*.37;
 // Equal vertical velocity makes a row at the crossing plane. A missing
 // group of lanes gives the player a real gap that shifts between rows.
 const gap=clamp(R.gap+(R.row%2===0?-78:78)*R.direction,left+63,right-63);
 const space=48-Q.rank*3;
 for(let lane=0;lane<=lanes;lane++){
  const x=lerp(left,right,lane/lanes);
  if(Math.abs(x-gap)<space)continue;
  ca1206RotaryRound(b,m,(x-m.muzzleX)/dy*vy,vy);
 }
 Q.flash=.075;combatAudio0927(b,'hammerChaingun',.19);
 ca1205Log(b,'rotary row',{row:R.row,angle:R.yaw*22.5,muzzle:[m.muzzleX,m.muzzleY],gap,space,y});
}
function ca1206RotaryTick(b,dt){
 const Q=b._ca1205,R=Q.rotary;
 if(!R.spin){ca1210DashTick(b,R,dt);return;}
 if(R.scene&&R.scene.phase!=='deep'){ca1210SpinTransit(b,R,dt);return;}
 if(Q.attack==='warn'){
  const u=clamp(Q.beat/Q.warn,0,1);
  ca1207Glide(b,ca1207LaneX(lerp(R.x,R.endX,.14*ca1207Ease(u))),R.y,392+Q.rank*39,dt);
  combatWarningTick(b,'ca1206-spin',Q.beat,Q.warn);
  if(Q.beat<Q.warn)return;
  Q.attack='fire';Q.beat=0;Q.next=0;
  R.fireX=b.x;R.fireY=b.y;
  combatAudio0927(b,'hammerChaingun',.22);ca1205Log(b,'rotary spin',{direction:R.direction,duration:R.duration,depth:R.depth});
 }
 if(Q.attack==='fire'){
   const u=clamp(Q.beat/R.duration,0,1),turn=u*Math.PI*2;
   R.yaw=ca1206Yaw(Math.round(u*CA1206_YAW_STEPS)*R.direction);
   const x=ca1207LaneX(lerp(R.fireX,R.endX,ca1207Ease(u)));
   ca1207Glide(b,x,R.fireY+(1-Math.cos(turn))*(16+Q.rank*2.5),505+Q.rank*37,dt);
   const m=ca1205ShotPoint(b);
   while(R.row<CA1206_SPIN_ROWS.length&&u>=CA1206_SPIN_ROWS[R.row]){ca1206SpinRow(b,R,m);R.row++;}
   Q.next-=dt;
   if(Q.next<=0){
    Q.next+=Q.interval;
    if(!m.hidden){
     const speed=7.8+Q.rank*.33;
     ca1206RotaryRound(b,m,Math.sin(m.angle)*speed,Math.cos(m.angle)*speed);Q.flash=.075;
    }
   }
   if(u<1)return;
   Q.attack='return';Q.flash=0;
   R.scene={phase:'depart',returning:true,x:b.x,y:b.y,age:0,time:.52};
   combatAudio0927(b,'jetDash',.28);return;
 }
 ca1207PeelTick(b,dt);
}
function ca1206RotaryWarning(b){
 const Q=b._ca1205,R=Q.rotary,m=ca1205ShotPoint(b);
 const phase=['green','yellow','red'].indexOf(l23FovPhase(clamp(Q.beat/Q.warn,0,1)));
 if(R.spin)ca1205Atlas('rotary_actor_warning',phase*3+1,m.muzzleX,m.muzzleY);
 else ca1205Atlas('strike_aim_warning',phase*CA1205_ART.strike_hover_gun.angles.length+m.aimSlot,m.muzzleX,m.muzzleY);
}
function ca1205StartAttack(b){
 const Q=b._ca1205,rank=Q.rank,chrome=Q.form==='chromium';
 const book=chrome?CA1206_ARMOR_BOOK:['burst','sweep','track'];
 Q.move=book[Q.pattern++%book.length];Q.beat=0;Q.volley=0;
 if(Q.move==='bank'||Q.move==='spin'){ca1206StartRotary(b);return;}
 Q.warn=1.01-rank*.077;Q.interval=[.062,.052,.040,.029,.025][rank];
 Q.pulse=8+rank+(chrome?1:0);
 Q.rounds=Q.move==='burst'?3*Q.pulse:25+rank*4+(chrome?5:0);
 const m=ca1205ShotPoint(b),target=targetShip(m.muzzleX,m.muzzleY);
 const L=camLeftX()+92,R=camRightX()-92,mid=(L+R)*.5,direction=b.x<=mid?1:-1;
 const top=viewTopY(),across=Q.move==='sweep',tracking=Q.move==='track';
 const approach=tracking?(target.x<=mid?109:-109):-direction*63;
 const dx=m.muzzleX-b.x,dy=m.muzzleY-b.y;
 const from=across?(direction>0?L:R):clamp(target.x+approach,L,R);
 const to=across?(direction>0?R:L):clamp(target.x+direction*(tracking?26:81),L,R);
 Q.from=ca1219RakeLane(from,dx,dy);
 const flank=Q.move==='burst'&&Q.from!==from;
 const away=Q.from<target.x?-1:1;
 Q.to=ca1219RakeLane(flank?clamp(Q.from+away*52,L,R):to,dx,dy);
 Q.fromY=top+(across?88:99);Q.toY=Q.fromY+(tracking?16:20+rank*3);
 Q.attack='position';ca1205Log(b,'warning',{move:Q.move});
}
function ca1205GroundTick(b,dt){
 const Q=b._ca1205;Q.beat+=dt;
 if(Q.rotary){ca1206RotaryTick(b,dt);return;}
 if(Q.attack==='recover'&&Q.peel){ca1207PeelTick(b,dt);return;}
 if(Q.attack==='strafe-open'){
  const u=clamp(Q.beat/CA1220_STRAFE_OPEN,0,1);
  b.y=Q.recoveryY+5*Math.sin(Math.PI*u)**2;ca1205Bounds(b);
  if(u===1)ca1205StartAttack(b);
  return;
 }
 const m=ca1205ShotPoint(b),dx=m.muzzleX-b.x,dy=m.muzzleY-b.y;
 if(Q.attack==='position'){
  Q.from=ca1207LaneX(Q.from);Q.to=ca1207LaneX(Q.to);
  const y=ca1219RangedY(Q.from,Q.fromY,dx,dy);
  ca1207Glide(b,Q.from,y,392+Q.rank*39,dt);
  if(dist2(b.x,b.y,Q.from,y)<1){Q.attack='warn';Q.beat=0;combatAudio0927(b,'bossWeaponCharge',.45);}
  return;
 }
 if(Q.attack==='warn'){
  if(Q.move==='track'&&Q.beat<Q.warn*.53){
   const p=targetShip(b.x,b.y);
   Q.to=ca1219RakeLane(clamp(p.x,camLeftX()+92,camRightX()-92),dx,dy);
  }
  const lean=clamp(Q.beat/Q.warn,0,1)*.16;
  const x=ca1219RakeLane(ca1207LaneX(lerp(Q.from,Q.to,lean)),dx,dy),y=lerp(Q.fromY,Q.toY,lean);
  ca1207Glide(b,x,ca1219RangedY(x,y,dx,dy),240+Q.rank*32,dt);
  combatWarningTick(b,'ca1205-ground',Q.beat,Q.warn);
  if(Q.beat>=Q.warn){
   Q.from=b.x;Q.fromY=b.y;Q.attack='fire';Q.beat=0;Q.next=0;ca1205Fire(b);
  }
  return;
 }
 if(Q.attack==='fire'){
  const pause=Q.move==='burst'?2*(.18-Q.rank*.021):0;
  const u=ca1207Ease(clamp(Q.beat/((Q.rounds-1)*Q.interval+pause),0,1));
  const x=ca1207LaneX(lerp(Q.from,Q.to,u)),y=lerp(Q.fromY,Q.toY,u);
  ca1207Glide(b,x,ca1219RangedY(x,y,dx,dy),505+Q.rank*37,dt);
  Q.next-=dt;
  while(Q.next<=0&&Q.volley<Q.rounds)ca1205Fire(b);
  if(Q.volley>=Q.rounds)ca1207PeelAway(b,true);
  return;
 }
 const center=(camLeftX()+camRightX())*.5,destX=center+Math.sin(Q.timer*1.45)*118;
 const destY=viewTopY()+111+Math.sin(Q.timer*1.25)*17;
 ca1207Glide(b,destX,destY,205+Q.rank*37,dt);
 Q.next-=dt;if(Q.next<=0)ca1205StartAttack(b);
}
function ca1205FlightStart(b,first=false){
 const Q=b._ca1205,pass=(Q.flight?.pass??-1)+1;
 const p=targetShip(b.x,b.y),center=(camLeftX()+camRightX())*.5;
 const side=first?(p.x<b.x?-1:1):(pass%2?-1:1);
 const F=Q.flight={state:first?'aim':'entry',t:0,pass,speed:first?240:430+Q.rank*30,
  degrees:first?0:side*36,heading:first?CA1205_STRAIGHT:ca1205Heading(side*36),hit:new Set(),
  ordnance:(b._hammer.chainDestroyed?pass%2===1:pass%3===2)?'bomb':'missile'};
 if(!first){
  b.x=clamp(center-side*(200+pass%3*25),camLeftX()+55,camRightX()-55);
  b.y=viewTopY()-208;
 }
 F.warning=first?.77-Q.rank*.043:.58-Q.rank*.037;
 F.entryHold=.82-Q.rank*.042;
 F.entryX=first?b.x:b.x+Math.tan(F.degrees*Math.PI/180)*(viewTopY()-b.y);
 if(first)combatAudio0927(b,'bossWeaponCharge',.38);
 Q.volley=0;Q.next=0;ca1205Bounds(b);
 ca1205Log(b,'fighter approach',{pass,first});
}
function ca1205VisibleGun(b){
 const m=ca1205ShotPoint(b,'gun48');
 return m.muzzleY>viewTopY()+16&&m.muzzleY<PLAY.y+PLAY.h-12&&
  m.muzzleX>camLeftX()+12&&m.muzzleX<camRightX()-12;
}
function ca1212FighterReturn(b,F,dt=0){
 const Q=b._ca1205,mid=(camLeftX()+camRightX())*.5;
 if(F.state!=='return'){
  Q.payload=null;Q.flash=0;
  for(const q of eBullets)if(q._ca1205Owner===b&&q._ca1208Payload)q.dead=true;
  F.state='return';F.t=0;F.heading=CA1205_STRAIGHT;b.x=mid;b.y=viewTopY()-161;ca1205Bounds(b);
  combatAudio0927(b,'jetDash',.24);return;
 }
 b.y=Math.min(viewTopY()+132,b.y+(350+Q.rank*33)*dt);ca1205Bounds(b);
 if(b.y>=viewTopY()+132)ca1205Protect(b,'regular');
}
function ca1205FlightTick(b,dt){
 const Q=b._ca1205,F=Q.flight;F.t+=dt;
 const p=targetShip(b.x,b.y),target=F.ordnance==='missile'&&F.state==='aim'&&F.payloadTell?F.payloadTell.aim:p;
 const top=viewTopY(),bottom=PLAY.y+PLAY.h;
 const warning=F.warning;
 if(F.state==='return'){ca1212FighterReturn(b,F,dt);return;}
 if(F.state==='hidden'){
  if(F.t>=.36-Q.rank*.048){
   if(b._hammer.chainDestroyed&&(Q.ragePending||F.pass>=1))ca1212FighterReturn(b,F);
   else ca1205FlightStart(b);
  }
  return;
 }
 if(F.state==='entry'){
  combatWarningTick(b,'ca1205-entry',F.t,F.entryHold);
  if(F.t>=F.entryHold){F.state='approach';F.t=0;}
  return;
 }
 const approach=F.state==='approach',aim=F.state==='aim',charge=F.state==='charge';
 const desired=clamp(Math.atan2(target.x-b.x,Math.max(104,target.y-b.y-92*CA1205_JET_UNIT))*180/Math.PI,-54,54);
 if(approach&&b.y>=top-112||aim&&F.t<warning*.68){
  const steer=(approach?102:91)*dt;
  F.degrees+=clamp(desired-F.degrees,-steer,steer);
 }
 /* CM1206 (Dec 6): the charge flies the lane its warning committed. It used to keep steering
    46-58 deg/s toward the ship after commit, so at up to ~905 px/s it curved into wherever the
    player had dodged: 25 of 38 Furious hits for a pilot that left the warned column. */
 const cruise=approach?430+Q.rank*39:aim?270+Q.rank*38:674+Q.rank*77;
 F.speed+=clamp(cruise-F.speed,-430*dt,1630*dt);
 F.heading=ca1205Heading(F.degrees);
 const a=F.degrees*Math.PI/180,from={x:b.x,y:b.y};
 b.x+=Math.sin(a)*F.speed*dt;b.y+=Math.cos(a)*F.speed*dt;
 if(approach&&b.y>=top-79){
  F.state='aim';F.t=0;combatAudio0927(b,'bossWeaponCharge',.38);
 }
 if(approach||aim){
  // The nose starts firing as soon as it clears the top edge. The longer
  // warned dive is a separate burst from the same moving mount.
  if(ca1205VisibleGun(b)){
   Q.next-=dt;Q.rounds=5;Q.interval=.085-Q.rank*.008;
   if(Q.next<=0){
    ca1205Fire(b);
    if(Q.volley>=Q.rounds){Q.volley=0;Q.next=.17-Q.rank*.017;}
   }
  }
  if(aim){
   if(!F.payloadTell&&F.t>=.09)ca1208CommitPayload(b,F,p);
   if(F.pass===0&&!F.payloadReleased&&F.t>=warning*.70&&ca1205VisibleGun(b))ca1208ReleasePayload(b,F);
   combatWarningTick(b,'ca1205-fighter',F.t,warning);
   if(F.t>=warning){
    F.state='charge';F.t=0;Q.volley=0;Q.next=0;Q.rounds=19+Q.rank*4;Q.interval=.040-Q.rank*.004;
    combatAudio0927(b,'jetDash',.28);ca1205Log(b,'fighter charge',{heading:F.heading,at:ca1205ShotPoint(b),pass:F.pass});
   }
  }
 }else if(charge){
  if(!F.payloadReleased&&F.t>=.09&&ca1205VisibleGun(b))ca1208ReleasePayload(b,F);
  if(ca1205VisibleGun(b)&&Q.volley<Q.rounds){
   Q.next-=dt;while(Q.next<=0&&Q.volley<Q.rounds)ca1205Fire(b);
  }
  if(F.t>.075)b20HitSegment(b,from,b,49*CA1205_JET_UNIT,'Chronos fighter charge',F.hit);
  if(b.y>bottom+70||b.x<camLeftX()-130||b.x>camRightX()+130){F.state='exit';F.t=0;Q.flash=0;}
 }else if(b.y>bottom+174||b.x<camLeftX()-188||b.x>camRightX()+188){
  F.state='hidden';F.t=0;ca1205Log(b,'fighter cleared',{pass:F.pass});
 }
 ca1205Bounds(b);
}
function ca1205EntryArrows(F){
 const anchored=F.state==='entry'||F.state==='approach'&&F.t<.20;
 if(!anchored&&!(F.pass===0&&F.state==='aim'))return;
 const phase=anchored?(F.state==='entry'?F.t:F.entryHold+F.t):F.t;
 const f=Math.floor(phase*12)%4,x=clamp(F.entryX,camLeftX()+28,camRightX()-28),y=viewTopY()+58;
 ca1205Atlas('fighter_entry',f,x,y);
 ca1205Atlas('fighter_entry',f,x,y+25);
}
const CA1205_REPAIR_FALL=[0,.060,.135,.24,.40,.57,.78,.98,1.16,1.35,1.54,1.73];
const CA1205_REPAIR_RETURN=1.91;
const CA1205_SHIELD_START=.49;
const CA1205_CORE_SPARK_TIME=.30;

function ca1205RepairStart(b){
 const Q=b._ca1205;
 Q.repairUsed=true;Q.rotary=null;Q.peel=null;Q.flash=0;
 Q.repair={age:0,flash:0,recover:0,credited:0,cap:b.hp+b.maxhp*(.08+Q.rank*.019)};
 Q.attack='repair';Q.flash=0;
 if(run.bombs<1)powerups.push({kind:'missilepack2',x:player.x,y:Math.max(viewTopY()+84,player.y-52),t:0,w:31,h:30,vy:1.2,bob:0});
 combatAudio0927(b,'combatServo0927',.26);ca1205Log(b,'shield raise');
}
function ca1205DownPose(R){
 let frame=0;
 while(frame+1<CA1205_REPAIR_FALL.length&&R.recover>=CA1205_REPAIR_FALL[frame+1])frame++;
 return frame;
}
function ca1205Core(b){
 const R=b._ca1205?.repair,A=CA1205_ART;
 const [dx,dy]=R?.stunned?A.repair_down.sockets[ca1205DownPose(R)]:A.chromium_identity.core;
 const p=ca1212RepairAnchor(b);
 return {x:p.x+dx*CA1205_CHROME_SCALE,y:p.y+dy*CA1205_CHROME_SCALE};
}
function ca1212RepairAnchor(b){
 const R=b._ca1205.repair;
 if(!R||R.stunned||R.age<CA1205_REPAIR_RAISE)return b;
 const t=R.age-CA1205_REPAIR_RAISE,amp=clamp(t*5,0,1)*clamp((CA1205_REPAIR_END-R.age)*9,0,1)*(1+clamp(t,0,1));
 return {x:b.x+Math.round(Math.sin(t*84)*amp),y:b.y+Math.round(Math.sin(t*105)*amp*.75)};
}
function ca1212WallFrame(R){
 if(R.age<CA1205_SHIELD_START||R.age>=CA1205_REPAIR_END||R.stunned)return -1;
 if(R.age<CA1205_REPAIR_RAISE)
  return Math.min(7,Math.floor((R.age-CA1205_SHIELD_START)*8/(CA1205_REPAIR_RAISE-CA1205_SHIELD_START)));
 return 8+Math.floor((R.age-CA1205_REPAIR_RAISE)*12)%4;
}
function ca1212WallPoint(b){return {x:b.x,y:b.y+CA1212_WALL_Y};}
function ca1205CoreOpen(b){
 const R=b._ca1205.repair;
 return !!(R&&!R.stunned&&R.age>=CA1205_REPAIR_RAISE&&R.age<CA1205_REPAIR_END);
}
function ca1205CoreDownOpen(R){
 return !!(R?.stunned&&R.recover>=.24&&R.recover<1.22);
}
function ca1205CoreDamage(b,dmg,shot){
 const Q=b._ca1205,R=Q.repair,p=ca1205Core(b);
 const E=elementalDamageResult(b,'boss',shot,dmg,p.x,p.y);
 const before=b.hp;
 b.hp=Math.max(b.maxhp*CA1205_BALL_GATE,b.hp-E.dmg);
 const damage=before-b.hp;
 if(damage<=0)return 0;
 stageStats.dmgDealt+=damage;
 ca1205MarkHit(b,.13);
 if((R.coreFlash??0)<.13){
  R.coreFlash=CA1205_CORE_SPARK_TIME;
  weaponHitSfx('normal');
  ca1205Log(b,'repair core damaged',{damage,hp:b.hp});
 }
 return damage;
}
function ca1205Counter(b,shot,dmg){
 if(!ca1205CoreOpen(b)||!hammerMissile(shot)||shot.kind==='spaceVolley'||shot._auto||shot._autoMissile||shot._passive)return false;
 const p=ca1205Core(b);
 if(!Number.isFinite(shot.x+shot.y)||dist2(p.x,p.y,shot.x,shot.y)>34*34)return false;
 const Q=b._ca1205,R=Q.repair;
 R.stunned=true;R.recover=0;R.impact=p;R.wall=ca1212WallPoint(b);R.originY=b.y;Q.attack='stun';
 const damage=ca1205CoreDamage(b,dmg,shot);
 ca1205MarkHit(b,.22);shake=Math.max(shake,8);
 PT11.radio={t:0,text:'His shield is down!'};
 combatAudio0927(b,'shieldBreakCombat',.32);
 combatAudio0927(b,'combatModule0927',.25);
 ca1205Log(b,'core missile interrupted repair',{credited:R.credited,kind:shot.kind,damage,before:b.hp+damage,after:b.hp});
 return true;
}
function ca1205RepairTick(b,dt){
 const Q=b._ca1205,R=Q.repair;
 R.age+=dt;
 R.flash=Math.max(0,R.flash-dt);R.coreFlash=Math.max(0,(R.coreFlash??0)-dt);
 if(R.stunned){
  const before=R.recover;
  R.recover+=dt;
  // The source plates handle the fall. Physical drift is only the recoil
  // from the missile, eased back inside the sequence before sheathing.
  const u=clamp(R.recover/.22,0,1);
  const settle=clamp((R.recover-1.35)/.47,0,1);
  b.y=R.originY-15*u*(2-u)*(1-settle*settle*(3-2*settle));
  ca1205Bounds(b);
  if(before<.24&&R.recover>=.24){
   combatAudio0927(b,'hammerImpact',.34);
   shake=Math.max(shake,4);
   ca1205Log(b,'repair knockdown');
  }
  if(R.recover<CA1205_REPAIR_RETURN)return;
  ca1205Log(b,'repair recovered');
 }else{
  const mid=(camLeftX()+camRightX())*.5;
  b.y+=clamp(viewTopY()+151-b.y,-118*dt,118*dt);
  b.x+=clamp(mid-b.x,-175*dt,175*dt);ca1205Bounds(b);
  if(R.age-dt<CA1205_SHIELD_START&&R.age>=CA1205_SHIELD_START){
   combatAudio0927(b,'shieldUp',.30);ca1205Log(b,'shield deployed');
  }
  if(R.age-dt<CA1205_REPAIR_RAISE&&R.age>=CA1205_REPAIR_RAISE)
   PT11.radio={t:0,text:'Missile his exposed core!'};
  if(R.age>=CA1212_HEAL_AT&&R.age<CA1205_REPAIR_END){
   const healed=Math.max(0,Math.min(dt*b.maxhp*(.035+Q.rank*.005),R.cap-b.hp));
   b.hp+=healed;R.credited+=healed;
  }
  if(R.age-dt<CA1205_REPAIR_END&&R.age>=CA1205_REPAIR_END)ca1205Log(b,'repair completed',{healed:R.credited});
  if(R.age<CA1205_REPAIR_END+.55)return;
 }
 Q.repair=null;Q.attack='recover';Q.next=.28;
 if(R.stunned&&b.hp<=b.maxhp*CA1205_BALL_GATE)ca1205StartBall(b);
}
function ca1205DrawRepair(b){
 const R=b._ca1205.repair,p=ca1205Core(b);
 if(R.stunned){
  if(R.recover<.52){
   const frame=12+Math.min(3,Math.floor(R.recover/.52*4));
   ca1205Atlas('lower_shield_wall',frame,R.wall.x,R.wall.y);
  }
  if(R.coreFlash>0){
   const count=CA1205_ART.repair_core_hit.count;
   const frame=Math.min(count-1,Math.floor((1-R.coreFlash/CA1205_CORE_SPARK_TIME)*count));
   ca1205Atlas('repair_core_hit',frame,p.x,p.y,CA1205_CHROME_SCALE);
  }
  if(ca1205CoreDownOpen(R))drawBossRetina(b,p.x,p.y,R.recover*4,.72);
  return;
 }
 const wall=ca1212WallPoint(b),frame=ca1212WallFrame(R);
 if(R.age>=CA1205_REPAIR_END){
  const t=R.age-CA1205_REPAIR_END;
  if(t<.36)ca1205Atlas('lower_shield_wall',7-Math.floor(t/.36*8),wall.x,wall.y);
 }else if(frame>=0)ca1205Atlas(ca1205WhiteFlash(R)?'lower_shield_wall_hit':'lower_shield_wall',frame,wall.x,wall.y);
 if(ca1205CoreOpen(b)){
  drawBossRetina(b,p.x,p.y,R.age*4,.56);
  if((R.age-CA1205_REPAIR_RAISE)%.48<.34)bossShootGraphic(p.x,Math.max(viewTopY()+113,p.y-64));
 }
}
fr27HammerAim=function(shot,target){
 const b=target?._retinaOwner;
 if(!ca1205Own(b)||!ca1205CoreOpen(b)||shot.kind!=='gmiss')
  return CA1205.base.missileAim.apply(this,arguments);
 const p=ca1212WallPoint(b);
 let route=shot._frHammerRoute;
 if(route?.owner!==b){
  const side=shot.x>=p.x?1:-1;
  const l=camLeftX()+20,r=camRightX()-20;
  const use=p.x+side*191>r||p.x+side*191<l?-side:side;
  route=shot._frHammerRoute={owner:b,x:p.x+use*191,y:Math.max(shot.y-10,p.y+82),phase:shot.y<p.y-60?2:0};
 }
 if(route.phase===0&&Math.abs(shot.x-route.x)<13)route.phase=1;
 if(route.phase===1&&shot.y<p.y-62)route.phase=2;
 return route.phase===2?null:{x:route.x,y:route.phase===0?route.y:p.y-95};
};

const CA1205_BALL={curl:1.46,roll:5.20,minCounterRoll:3,unfold:1.10,settle:.17,coreY:19,edge:75,radius:52,enragedSpeed:1.36};
function ca1205BallPose(A){
 const folds=CA1205_ART.spike_fold.count,rolls=CA1205_ART.spike_roll.count;
 if(A.t<CA1205_BALL.curl)return ['spike_fold',Math.min(folds-1,Math.floor(A.t/CA1205_BALL.curl*folds))];
 const elapsed=A.end==null?-1:A.t-A.end;
 if(elapsed<CA1205_BALL.settle){
  const a=elapsed<0?A.angle:lerp(A.angle,Math.round(A.angle/TAU)*TAU,elapsed/CA1205_BALL.settle);
  return ['spike_roll',((Math.floor(a*rolls/TAU)%rolls)+rolls)%rolls];
 }
 const u=(elapsed-CA1205_BALL.settle)/(CA1205_BALL.unfold-CA1205_BALL.settle);
 return ['spike_fold',Math.max(0,folds-1-Math.floor(u*folds))];
}
function ca1205BallBounds(){
 const {edge:r,coreY}=CA1205_BALL;
 return {l:camLeftX()+r,r:camRightX()-r,t:viewTopY()+r+18-coreY,b:hammerWarningFloorY()-r-coreY};
}
function ca1205StartBall(b){
 const Q=b._ca1205,p=targetShip(b.x,b.y),s=1+Q.rank*.16;
 const slope=clamp((p.x-b.x)/Math.max(48,p.y-b.y-CA1205_BALL.coreY),-.94,.94);
 const vx=(Math.abs(slope)<.28?(p.x>=b.x?.28:-.28):slope)*202*s,vy=202*s;
 Q.ballUsed=true;Q.repair=null;Q.rotary=null;Q.peel=null;Q.flash=0;Q.attack='ball';
 Q.ball={t:0,vx,vy,angle:0,hit:new Set(),glance:false,deflected:false};
 for(const q of eBullets)if(q._ca1205Owner===b)q.dead=true;
 Snd.stopCue('hammerChaingun');
 combatAudio0927(b,'bossWeaponCharge',.38);ca1205Log(b,'spike ball curl');
}
const CA1212_BALL_DEPLOY=.62,CA1212_BALL_FIRE=1.02,CA1212_BALL_RETRACT=.34;
function ca1212BallMount(b,G){
 const yaw=ca1206Yaw(G.heading+Math.round((G.sweep||0)/CA1206_YAW_STEP)),a=yaw*CA1206_YAW_STEP;
 const out=clamp(Math.min(G.age/CA1212_BALL_DEPLOY,(CA1212_BALL_DEPLOY+CA1212_BALL_FIRE+CA1212_BALL_RETRACT-G.age)/CA1212_BALL_RETRACT),0,1);
 const radius=8+46*ca1207Ease(out),bore=CA1205_ART.ball_counter_gun.bore;
 const x=b.x+Math.sin(a)*radius,y=b.y+CA1205_BALL.coreY+Math.cos(a)*radius;
 return {yaw,a,x,y,muzzleX:Math.round(x+Math.sin(a)*bore),muzzleY:Math.round(y+Math.cos(a)*bore)};
}
function ca1212ArmBall(b,A){
 const Q=b._ca1205;
 if(A.gun||A.t<(A.counterReady||0)||A.t>CA1205_BALL.curl+CA1205_BALL.roll-1.45)return;
 const p=targetShip(b.x,b.y);
 A.gun={age:0,next:CA1212_BALL_DEPLOY,heading:ca1206Yaw(Math.round(Math.atan2(p.x-b.x,p.y-b.y-CA1205_BALL.coreY)/CA1206_YAW_STEP)),flash:0,bursts:0};
 combatAudio0927(b,'combatServo0927',.31);
 ca1205Log(b,'spike counter deploy');
}
function ca1212BallGunTick(b,A,dt){
 const G=A.gun,Q=b._ca1205;
 if(!G)return;
 G.age+=dt;G.flash=Math.max(0,G.flash-dt);
 if(G.age<CA1212_BALL_DEPLOY){
  combatWarningTick(b,'ca1212-spike-counter',G.age,CA1212_BALL_DEPLOY);
  return;
 }
 if(G.age>=CA1212_BALL_DEPLOY+CA1212_BALL_FIRE+CA1212_BALL_RETRACT){
  A.gun=null;A.counterReady=A.t+.53;return;
 }
 if(G.age>=CA1212_BALL_DEPLOY+CA1212_BALL_FIRE)return;
 const t=G.age-CA1212_BALL_DEPLOY;
 G.sweep=Math.sign(A.vx||1)*t*(4.8+Q.rank*.52);
 if(G.age<G.next)return;
 const m=ca1212BallMount(b,G),v=6.7+Q.rank*.58;
 G.next+=.144-Q.rank*.016;
 if(m.muzzleX<camLeftX()||m.muzzleX>camRightX()||m.muzzleY<viewTopY()||m.muzzleY>PLAY.y+PLAY.h)return;
 for(const rail of Q.rank>=2?[-7,7]:[0]){
  const socket={muzzleX:m.muzzleX+Math.cos(m.a)*rail,muzzleY:m.muzzleY-Math.sin(m.a)*rail};
  ca1206RotaryRound(b,socket,Math.sin(m.a)*v,Math.cos(m.a)*v);
 }
 if(G.bursts++===0){combatAudio0927(b,'hammerChaingun',.30);ca1205Log(b,'spike counter fire',{x:m.muzzleX,y:m.muzzleY,yaw:m.yaw});}
 G.flash=.075;
}
function ca1205BallTick(b,dt){
 const Q=b._ca1205,A=Q.ball;
 A.t+=dt;
 if(A.t<CA1205_BALL.curl){combatWarningTick(b,'ca1205-spike',A.t,CA1205_BALL.curl);return;}
 if(A.end!=null){
  const u=clamp((A.t-A.end)/CA1205_BALL.unfold,0,1);
  if(A.gun)ca1212BallGunTick(b,A,dt);
  b.x=lerp(A.from.x,(camLeftX()+camRightX())*.5,u*u*(3-2*u));
  b.y=lerp(A.from.y,viewTopY()+139,u*u*(3-2*u));ca1205Bounds(b);
  if(u>=1){
   Q.ball=null;Q.attack='recover';Q.next=.31;ca1205Log(b,'spike ball unfolded');
   if(b.hp<=b.maxhp*CA1205_HOVER_GATE&&!Q.hoverUsed)ca1205HoverStart(b);
   else if(b.hp<=b.maxhp*CA1205_GATE.chromium)ca1205BreakGun(b);
  }
  return;
 }
 if(!A.launched){
  combatAudio0927(b,'hammerThrow',.25);ca1205Log(b,'spike ball launch');A.launched=true;
 }
 const coreY=CA1205_BALL.coreY,from={x:b.x,y:b.y+coreY},B=ca1205BallBounds();
 const travel=dt*(A.enraged?CA1205_BALL.enragedSpeed:1);
 b.x+=A.vx*travel;b.y+=A.vy*travel;A.angle+=Math.sign(A.vx||A.vy)*Math.hypot(A.vx,A.vy)*travel/39;
 const bounce=b.x<B.l||b.x>B.r||b.y<B.t||b.y>B.b;
 if(bounce){
  if(b.x<B.l||b.x>B.r)A.vx=-A.vx;
  if(b.y<B.t||b.y>B.b)A.vy=-A.vy;
  b.x=clamp(b.x,B.l,B.r);b.y=clamp(b.y,B.t,B.b);
  A.hit.clear();combatAudio0927(b,'hammerImpact',.30);
  ca1205Log(b,'spike ball ricochet',{deflected:A.deflected});
 }
 b20HitSegment(b,from,{x:b.x,y:b.y+coreY},CA1205_BALL.radius,'Chronos spiked ball',A.hit);
 ca1212BallGunTick(b,A,dt);
 const rolling=A.t-CA1205_BALL.curl;
 if(rolling>=CA1205_BALL.roll||bounce&&A.deflected&&rolling>=CA1205_BALL.minCounterRoll){
  A.end=A.t;A.from={x:b.x,y:b.y};
  if(A.gun){A.gun.age=Math.max(A.gun.age,CA1212_BALL_DEPLOY+CA1212_BALL_FIRE);A.gun.flash=0;}
 }
 ca1205Bounds(b);
}
function ca1205BallDraw(b){
 const A=b._ca1205.ball;
 if(A.t<CA1205_BALL.curl){
  const B=ca1205BallBounds(),tx=((A.vx<0?B.l:B.r)-b.x)/A.vx,ty=(B.b-b.y)/A.vy;
  const t=Math.max(0,Math.min(tx,ty));
  const y=b.y+CA1205_BALL.coreY;
  combatWarningDraw(b,{x:b.x,y,ex:b.x+A.vx*t,ey:y+A.vy*t,width:104,
   progress:A.t/CA1205_BALL.curl,fieldOnly:true});
 }
 const G=A.gun,m=G&&ca1212BallMount(b,G);
 if(m){
  if(G.age<CA1212_BALL_DEPLOY)
   combatWarningDraw(b,{x:m.muzzleX,y:m.muzzleY,ex:m.muzzleX+Math.sin(m.a)*420,ey:m.muzzleY+Math.cos(m.a)*420,
    width:54,progress:G.age/CA1212_BALL_DEPLOY,fieldOnly:true});
  const gun=efxClock-(G.hitAt??-1)<.073?'ball_counter_gun_hit':'ball_counter_gun';
  ca1205Atlas(gun,m.yaw*4+Math.floor(G.age*22)%4,m.x,m.y);
 }
 const [bank,frame]=ca1205BallPose(A);
 const palette=A.enraged?bank+'_enraged':bank;
 const key=ca1205WhiteFlash(b)?(A.glance?palette+'_glance':bank+'_hit'):palette;
 ca1205Atlas(key,frame,b.x,b.y);
 if(m&&G.flash>0)ca1205Atlas('rotary_actor_muzzle',m.yaw*8+Math.min(7,Math.floor((1-G.flash/.075)*8)),m.muzzleX,m.muzzleY);
}
const CA1205_HOVER={
 charge:.96,release:1.54,peak:2.17,exit:2.28,reentry:2.48,deep:3.20,first:3.42,
 returnExit:.59,returnHidden:.17,returnEntry:.72,catchSettle:.48
};

function ca1205HoverStart(b){
 const Q=b._ca1205,T=CA1205_HOVER,mid=(camLeftX()+camRightX())*.5;
 Q.rotary=null;Q.peel=null;Q.flash=0;
 const home=clamp(b.x,camLeftX()+102,camRightX()-102);
 const volleys=Q.rank<2?3:4,period=.372-Q.rank*.019,warn=.75-Q.rank*.03;
 const starts=[];let next=T.first;
 for(let i=0;i<volleys;i++){
  const spread=i%2===1;
  const offsets=spread?(i===1?[-20,0,20]:[20,0,-20]):[0];
  starts.push({at:next,offsets});
  next+=warn+period*offsets.length+.15;
 }
 const blastAt=next+.27,blastFire=blastAt+1.48-Q.rank*.06;
 const blastEnd=blastFire+1.26+Q.rank*.045;
 const back=blastEnd+.34;
 const appear=back+T.returnExit+T.returnHidden,catchAt=appear+T.returnEntry;
 Q.hoverUsed=true;
 Q.hover={age:0,x:b.x,y:b.y,home,direction:home<=mid?1:-1,depth:0,pose:0,
  starts,period,warn,index:0,shot:0,heading:0,phase:'charge',locked:false,
  blastAt,blastFire,blastEnd,blastX:mid,blastHit:new Set(),
  back,appear,drop:appear+.20,catch:catchAt};
 Q.attack='hover';Q.flash=0;
 Snd.stopCue('hammerChaingun');
 Snd.play('bossWeaponCharge',.69);
 ca1205Log(b,'chromium hover charge');
 ca1205Log(b,'chromium hover start');
}

function ca1205HoverIndex(H){
 return H.depth*CA1205_ART.chromium_hover.poses+H.pose;
}

function ca1205HoverSocket(b,H){
 const [dx,dy]=CA1205_ART.chromium_hover.sockets[ca1205HoverIndex(H)];
 return {x:b.x+dx*CA1205_CHROME_SCALE,y:b.y+dy*CA1205_CHROME_SCALE};
}

function ca1205HoverHeading(b,H){
 const p=ca1205HoverSocket(b,H),target=targetShip(p.x,p.y);
 const aim=Math.atan2(target.x-p.x,Math.max(80,target.y-p.y))*180/Math.PI;
 return Math.round(clamp(aim,-40,40)/10)*10;
}

function ca1205HoverFire(b,H,offset){
 const p=ca1205HoverSocket(b,H),rank=b._ca1205.rank,heading=H.heading+offset;
 const art=CA1205_ART.chromium_waveball;
 const q=ca1205MarkRound(eShootT(p.x,p.y,Math.PI/2-heading*Math.PI/180,2.65+.25*rank,'bolt',
  {silent:true,noMuzzle:true,w:26,h:25,pal:'blue'}),b);
 q._ca1205Wave=art.angles.indexOf(heading);
 Snd.play('combatOrb0927',.78);
 ca1205Log(b,'chromium wave ball',{x:p.x,y:p.y,heading,volley:H.index,shot:H.shot,pose:H.pose});
}

function ca1205HoverCast(b,H){
 const plan=H.starts[H.index];
 if(!plan)return;
 const age=H.age-plan.at;
 if(age<0)return;
 if(age<H.warn){
  H.pose=Math.min(4,1+Math.floor(age/H.warn*4));
  if(!H.charging){H.charging=true;Snd.play('bossWeaponCharge',.48);}
  if(!H.locked){
   H.heading=ca1205HoverHeading(b,H);
   H.locked=age>=H.warn*.54;
  }
  combatWarningTick(b,'ca1205-hover-'+H.index,age,H.warn);
  return;
 }
 const casting=age-H.warn,index=Math.floor(casting/H.period);
 if(index>=plan.offsets.length){
  H.index++;H.shot=0;H.charging=H.locked=false;H.pose=10;
  return;
 }
 // Every projectile gets its own gather, push, contact and recovery.
 const u=(casting-index*H.period)/H.period;
 H.pose=[2,3,4,5,6,7,8,9,10][Math.min(8,Math.floor(u*9))];
 if(u>=5/9&&H.shot===index){
  ca1205HoverFire(b,H,plan.offsets[index]);
  H.shot++;
 }
}

function ca1205BlastFrame(t,len){
 if(t<.15)return Math.floor(t/.075);
 if(t>=len-.20)return Math.min(27,26+Math.floor((t-len+.20)/.10));
 return 2+Math.floor((t-.15)*24)%24;
}

function ca1205BlastTick(b,H){
 const art=CA1205_ART.chromium_blast;
 const age=H.age-H.blastFire;
 const frame=ca1205BlastFrame(age,H.blastEnd-H.blastFire);
 const p=ca1205HoverSocket(b,H);
 if(!H.blastStarted){
  H.blastStarted=true;Snd.play('fusionBeam',.86);
  shake=Math.max(shake,7);ca1205Log(b,'chromium blue blast',{x:p.x,y:p.y,pose:H.pose});
 }
 if(age<.075||frame>=26)return;
 for(const seat of seatList())withSeat(seat,()=>{
  if(player.dead||player.out||player.invuln>0||H.blastHit.has(seat))return;
  const row=Math.floor((player.y-Math.round(p.y-art.pivot[1]))/4);
  const band=art.contact[frame][row];
  const x=player.x-Math.round(p.x-art.pivot[0]);
  if(!band?.length||x<band[0]||x>=band[1])return;
  H.blastHit.add(seat);playerHit('Chronos Chromium wave');
  ca1205Log(b,'chromium blue blast contact',{seat});
 });
}

function ca1205HoverTick(b,dt){
 const Q=b._ca1205,H=Q.hover,T=CA1205_HOVER;
 H.age+=dt;
 const t=H.age,mid=(camLeftX()+camRightX())*.5,top=viewTopY(),off=top-330;
 H.pose=0;H.hidden=false;
 if(t<T.release){
  H.phase=t<T.charge?'charge':'throw';
 }else if(t<T.exit){
  if(!H.launched){
   H.launched=true;Snd.play('hammerThrow',.65);ca1205Log(b,'chromium hover toss');
  }
  H.phase='fly out';
  const u=(t-T.release)/(T.exit-T.release);
  b.x=lerp(H.x,H.x+H.direction*38,u);
  b.y=lerp(H.y,off,u*u);
  H.pose=11+Math.min(3,Math.floor(u*4));
 }else if(t<T.reentry){
  if(H.phase!=='offscreen')ca1205Log(b,'chromium hover cleared screen');
  H.phase='offscreen';H.hidden=true;b.y=off;
 }else if(t<T.deep){
  if(H.phase!=='background entry')ca1205Log(b,'chromium hover background entry');
  H.phase='background entry';H.depth=8;
  const u=(t-T.reentry)/(T.deep-T.reentry);
  b.x=mid;b.y=lerp(off,top+123,1-(1-u)*(1-u));
  H.pose=14-Math.min(3,Math.floor(u*4));
 }else if(t<H.blastAt){
  H.phase='wave balls';
  const clock=t-T.deep,entry=clamp(clock/.40,0,1);
  const drift=Math.sin(clock*2.05)*Math.min(140,(camRightX()-camLeftX())*.29)*H.direction;
  b.x=mid+drift*entry;b.y=top+123+(9*Math.sin(clock*3.1)-6*Math.abs(Math.sin(clock*2.05)))*entry;
  ca1205HoverCast(b,H);
 }else if(t<H.blastFire){
  if(H.phase!=='blast charge'){
   H.phase='blast charge';
   H.blastX=clamp(targetShip(b.x,b.y).x,camLeftX()+76,camRightX()-76);
   Snd.play('hammerEradCharge',.70);
   ca1205Log(b,'chromium blue blast charge');
  }
  const age=t-H.blastAt,charge=H.blastFire-H.blastAt;
  b.x+=clamp(H.blastX-b.x,-430*dt,430*dt);
  b.y+=clamp(top+123-b.y,-86*dt,86*dt);
  H.pose=Math.min(8,1+Math.floor(age/charge*8));
  if(age>=.46)combatWarningTick(b,'ca1205-blast',age-.46,charge-.46);
 }else if(t<H.blastEnd){
  H.phase='blast';H.pose=9;ca1205BlastTick(b,H);
 }else if(t<H.back){
  if(H.phase!=='blast recoil'){
   H.phase='blast recoil';H.returnFrom={x:b.x,y:b.y};
   Snd.play('laserBeamEnd',.57);
  }
  H.pose=10;
 }else if(t<H.appear){
  const u=clamp((t-H.back)/T.returnExit,0,1);
  b.x=H.returnFrom?.x??b.x;
  b.y=lerp(H.returnFrom?.y??top+123,off,u*u);
  H.hidden=u>=1;
  if(H.hidden&&H.phase!=='return offscreen')ca1205Log(b,'chromium hover return cleared screen');
  H.phase=H.hidden?'return offscreen':'return exit';
  H.pose=11+Math.min(3,Math.floor(u*4));
 }else if(t<H.catch){
  if(H.phase!=='return entry')ca1205Log(b,'chromium hover return entry');
  const u=(t-H.appear)/(H.catch-H.appear);
  H.phase='return entry';H.depth=0;H.pose=14-Math.min(3,Math.floor(u*4));
  b.x=H.home;b.y=lerp(off,top+134,1-(1-u)*(1-u));
 }else{
  if(!H.caught){
   H.caught=true;H.phase='catch';
   Snd.play('hammerImpact',.60);ca1205Log(b,'chromium hover catch');
  }
  if(t>=H.catch+T.catchSettle){
   Q.hover=null;Q.attack='recover';Q.next=.33;ca1205Bounds(b);
   ca1205Log(b,'chromium hover finished');
   if(b.hp<=b.maxhp*CA1205_GATE.chromium)ca1205BreakGun(b);
  }
 }
 b._drawY=b.y;
}

function ca1205HoverDraw(b){
 const Q=b._ca1205,H=Q.hover,t=H.age,T=CA1205_HOVER,hit=ca1205WhiteFlash(b),size=CA1205_CHROME_SCALE;
 const frame=ca1205HoverIndex(H),plan=H.starts[H.index],p=ca1205HoverSocket(b,H);
 const age=plan?t-plan.at:-1;
 if(H.phase==='wave balls'&&age>=0){
  const progress=clamp(age/H.warn,0,1);
  for(let i=H.shot;i<plan.offsets.length;i++)
   ca1205Tell(b,{muzzleX:p.x,muzzleY:p.y,heading:ca1205Heading(H.heading+plan.offsets[i])},progress);
  if(progress<1){
   const balls=CA1205_ART.chromium_waveball;
   ca1205Atlas('chromium_waveball',balls.angles.indexOf(H.heading)*8+Math.min(4,Math.floor(progress*5)),p.x,p.y);
  }
 }
 if(H.phase==='blast charge'){
  const age=t-H.blastAt,charge=H.blastFire-H.blastAt;
  // This socket is the exact hand contact used when the beam fires.
  const release=ca1205HoverSocket(b,{...H,pose:9});
  if(age>=.46){
   const f=['green','yellow','red'].indexOf(l23FovPhase(clamp((age-.46)/(charge-.46),0,1)));
   ca1205Atlas('chromium_blast_warning',f,release.x,release.y);
  }
  ca1205Atlas('chromium_waveball',4+6*8,p.x,p.y,age<charge*.54?1:2);
 }
 if(H.phase==='charge'){
  ca1205Actor(b);
 }else if(H.phase==='throw'){
  const f=Math.min(3,Math.floor((t-T.charge)/(T.release-T.charge)*4));
  if(hit)ca1205Atlas('chromium_identity_hit',0,b.x,b.y,size);
  else ca1205ActingPose(b,'chromium_hover_toss',f,size);
 }else if(t>=H.catch-.075){
  if(hit)ca1205Atlas('chromium_identity_hit',0,b.x,b.y,size);
  else ca1205CatchPose(b,t-H.catch,size);
 }else if(!H.hidden)ca1205Atlas(hit?'chromium_hover_hit':'chromium_hover',frame,b.x,b.y,size);
 if(t>=T.release&&t<H.catch){
  const from=t<T.peak?H.x:lerp(H.x,H.home,clamp((t-T.peak)/(H.drop-T.peak),0,1));
  const y=lerp(H.y,viewTopY()+134,clamp((t-T.release)/(H.back-T.release),0,1));
  ca1205DrawTossGun(from,y,t,{release:T.release,apex:T.peak,drop:H.drop,catch:H.catch},H.direction,size);
 }
 if(H.phase==='blast'){
  const f=ca1205BlastFrame(t-H.blastFire,H.blastEnd-H.blastFire);
  ca1205Atlas('chromium_blast',f,p.x,p.y);
 }
}

function ca1212LaserRound(b,x,y,heading,speed){
 const angle=ca1205Angle(heading);
 const q=ca1205MarkRound(eShootT(x,y,Math.PI/2-angle,speed,'bolt',
  {silent:true,noMuzzle:true,w:9,h:18,pal:'blue'}),b);
 q._ca1212Laser=heading;
 return q;
}
function ca1212UnarmedPose(Q){
 const A=Q.regularAttack;
 if(!A)return 0;
 if(A.kind==='flyby')return A.pose;
 if(A.kind==='wave'){
  const age=A.t-A.warn;
  if(age<0){
   const progress=A.t/A.warn;
   return A.frames[progress<.22?0:progress<.56?1:2];
  }
  return A.frames[age<.19?3:age<A.beamTime?4:5];
 }
 if(A.t<A.warn){
  const u=A.t/A.warn;
  return A.frames[u<.16?0:u<.54?1:2];
 }
 const age=A.t-(A.lastFire??A.warn);
 if(age<.13)return A.frames[3];
 if(age<.21)return A.frames[4];
 return A.frames[A.shots<A.count?2:5];
}
function ca1223RageCannons(b){
 return b?._ca1205?.form==='rage'&&b._hammer.c30?.phase==='cannon_foreground';
}
function ca1223CannonUnit(b){return b._ca1205?.form==='rage'?1:CA1212_REGULAR_UNIT;}
function ca1223CannonFrame(b,key,frame,x,y,unit=1){
 return ca1205Atlas(b._ca1205.form==='rage'?'rage_'+key:key,frame,x,y,unit);
}
function ca1223CannonBody(b,key,frame){
 const unit=ca1223CannonUnit(b);
 if(ca1205WhiteFlash(b))ca1205Atlas(key+'_hit',frame,b.x,b.y,unit);
 else ca1223CannonFrame(b,key,frame,b.x,b.y,unit);
}
function ca1224NativeRage(b){
 return !b?.dead&&b?._ca1205?.form==='rage'&&b._hammer.c30&&!ca1223RageCannons(b);
}
function ca1224RagePose(b,release=false){
 const R=b._hammer.c30;
 let bank='rage_unarmed_actor',frame=0,k=R.scale;
 if(R.phase.startsWith('volley_')){
  bank='rage_twin_actor';
  const V=R.volley;
  frame=R.phase==='volley_fire'?(V.dual?5:V.lastSide===0?4:5):R.phase==='volley_warn'?5:0;
 }else if(release||['kame_charge','kame_thrust','kame_fire','kame_recover','gather','thrust','beam','recover'].includes(R.phase)){
  bank=k===.42?'rage_wave_actor_far':'rage_wave_actor';
  if(k===.42)k=1;
  if(release||R.phase==='kame_fire'||R.phase==='beam')frame=CA1227_WAVE_FIRE;
  else if(R.phase==='kame_thrust'||R.phase==='thrust'){
   const i=Math.floor(R.t/C46_T.thrust*CA1227_WAVE_THRUST.length);
   frame=CA1227_WAVE_THRUST[Math.min(CA1227_WAVE_THRUST.length-1,i)];
  }else if(R.phase==='kame_recover'||R.phase==='recover')frame=R.t<.13?CA1227_WAVE_FIRE:R.t<.37?CA1227_WAVE_RECOVER:0;
  else frame=R.t<.20?0:R.t<.40?1:R.t<.63?2:3;
 }
 const art=CA1205_ART[bank],source=art.spans?art:CA1205_ART[bank.slice(5)];
 const palms=bank==='rage_twin_actor'?source.sockets[frame].map(([x,y])=>[x+art.pivot[0],y+art.pivot[1]]):null;
 return {a:{_ca1224:true,bank,frame,source,palms,key:'ca1205_'+bank,pivot:art.pivot},k,rot:0,kind:bank};
}
const ca1224RageBase={pose:ha21Blue,palm:c32Pose,body:ha21Body,hand:c30Hand,aura:c45Aura,glow:cgActive};
ha21Blue=function(b){return ca1224NativeRage(b)?ca1224RagePose(b):ca1224RageBase.pose.apply(this,arguments);};
c32Pose=function(b){return ca1224NativeRage(b)?ca1224RagePose(b):ca1224RageBase.palm.apply(this,arguments);};
ha21Body=function(b,q){
 if(!q?.a._ca1224)return ca1224RageBase.body.apply(this,arguments);
 const {bank,frame}=q.a;
 const hit=bank.startsWith('rage_wave_actor')?bank+'_hit':bank.slice(5)+'_hit';
 ca1205Atlas(ca1205WhiteFlash(b)?hit:bank,frame,b.x,b.y,q.k);
 HA21.last=q;HA21.draws[q.kind]=(HA21.draws[q.kind]||0)+1;
};
c30Hand=function(b,release=false){
 if(!ca1224NativeRage(b))return ca1224RageBase.hand.apply(this,arguments);
 const {a,k}=ca1224RagePose(b,release),socket=a.source.sockets[a.frame];
 const [dx,dy]=a.palms?socket[0]:socket;
 return {x:b.x+dx*k,y:b.y+dy*k};
};
const ca1227BaseWaveBall=c46Ball;
c46Ball=function(b,u){
 if(!ca1224NativeRage(b))return ca1227BaseWaveBall.apply(this,arguments);
 const point=c30Hand(b),R=b._hammer.c30;
 if(R.phase==='kame_fire')ca1227ReleaseBurst('rage_release_spark',R.t,.08,point.x,point.y);
 else ca1205Atlas('rage_wave_orb',Math.floor(clamp(u,0,1)*6),point.x,point.y);
};
c45Aura=function(b,a){if(!a?._ca1224)return ca1224RageBase.aura.apply(this,arguments);};
cgActive=function(b){return !ca1224NativeRage(b)&&ca1224RageBase.glow.apply(this,arguments);};
function ca1212RegularSocket(b,frame,unit=ca1223CannonUnit(b)){
 const [x,y]=CA1205_ART.unarmed_actor.sockets[frame];
 return {muzzleX:Math.round(b.x+x*unit),muzzleY:Math.round(b.y+y*unit)};
}
const CA1215_BURST_EXPOSURES=[0,.036,.112,.204,.326,.466,.56];
const CA1215_TWIN_DIM_IN=.32,CA1215_TWIN_DIM_OUT=.38;
function ca1215TwinStart(b){
 const Q=b._ca1205,rank=Q.rank,p=targetShip(b.x,b.y);
 const deploy=.96-rank*.032,warn=deploy+.71-rank*.038;
 const count=3+Math.floor(rank/2),interval=.36-rank*.018;
 const blastEnd=warn+.62,next=blastEnd+.055;
 const launch=next+(count-1)*interval+.84,travel=1.37-rank*.055;
 Q.regularAttack={kind:'twin',t:0,to:ca1207LaneX(p.x),deploy,warn,count,interval,
  blastEnd,beamHits:new Set(),next,shots:0,launch,travel,detonate:launch+travel};
 Q.attack='twin';
 combatAudio0927(b,'combatServo0927',.33);
 ca1205Log(b,'twin wrist deploy');
}
function ca1215TwinPose(A){
 const down=CA1205_ART.twin_actor.down;
 if(A.t<A.deploy){
  const step=Math.floor(A.t/A.deploy*5);
  return step<4?step:down.lower;
 }
 if(A.shots===A.count){
  const rest=A.t-A.lastFire;
  if(rest>=.19)return rest<.36?down.recoil:down.recover;
 }
 return down.lock;
}
function ca1215TwinPoint(b,offset){
 const [x,y]=offset,unit=ca1223CannonUnit(b);
 return {x:Math.round(b.x+x*unit),y:Math.round(b.y+y*unit)};
}
function ca1215TwinPorts(b){
 const art=CA1205_ART.twin_actor;
 return art.sockets[art.down.lock].map(offset=>ca1215TwinPoint(b,offset));
}
function ca1216CannonFire(b,x,y,heading){
 const rage=b._ca1205.form==='rage',art=CA1205_ART.cannon_blast,angle=art.angles[heading]*Math.PI/180;
 const v=(7.1+b._ca1205.rank*.35)*(rage?CA1223_RAGE_RATE:1);
 const lead=art.hitH/2;
 const q=ca1205MarkRound(eShootT(x+Math.sin(angle)*lead,y+Math.cos(angle)*lead,Math.PI/2-angle,v,'bolt',
  {silent:true,noMuzzle:true,w:art.hitW,h:art.hitH,pal:rage?'red':'blue'}),b);
 if(angle===0)q.vx=0;
 q._hammerLaser=true;q._ca1216Cannon=heading;q._ca1223Rage=rage;
}
function ca1215TwinBeamFrame(A){
 return A.t>=A.warn&&A.t<A.blastEnd?ca1205BlastFrame(A.t-A.warn,A.blastEnd-A.warn):-1;
}
function ca1215TwinVeilFrame(A){
 const fadeIn=(A.t-A.deploy+CA1215_TWIN_DIM_IN)/(A.warn-A.deploy+CA1215_TWIN_DIM_IN);
 const fadeOut=(A.blastEnd+CA1215_TWIN_DIM_OUT-A.t)/CA1215_TWIN_DIM_OUT;
 return Math.round(clamp(Math.min(fadeIn,fadeOut),0,1)*9)-1;
}
function ca1216BeamContact(b,A,art,frame,ports,label){
 for(const seat of seatList())withSeat(seat,()=>{
  if(player.dead||player.out||player.invuln>0||A.beamHits.has(seat))return;
  const contact=ports.some(p=>{
   const row=Math.floor((player.y-(p.y-art.pivot[1]))/4);
   const span=art.contact[frame][row],x=player.x-(p.x-art.pivot[0]);
   return span?.length&&x>=span[0]&&x<span[1];
  });
  if(!contact)return;
  A.beamHits.add(seat);playerHit('Chronos '+label);
  ca1205Log(b,label+' contact',{seat});
 });
}
function ca1215TwinBeamTick(b,A,frame){
 const ports=ca1215TwinPorts(b);
 if(!A.blastStarted){
  A.blastStarted=true;
  Snd.play('fusionBeam',.69);shake=Math.max(shake,5.2);
  ca1205Log(b,'twin down blast',{ports});
 }
 if(frame>=1&&frame<26)ca1216BeamContact(b,A,CA1205_ART.twin_down_blaster,frame,ports,'twin down blast');
}
function ca1215BombPosition(A){
 const B=A.bomb,u=clamp((A.t-A.launch)/A.travel,0,1),t=Math.pow(u,1.24);
 return {x:lerp(B.from.x,B.target.x,t),y:lerp(B.from.y,B.target.y,t),u};
}
function ca1215BurstFrame(age){
 let f=0;
 while(f+1<CA1215_BURST_EXPOSURES.length-1&&age>=CA1215_BURST_EXPOSURES[f+1])f++;
 return f;
}
function ca1215TwinTick(b,A,dt){
 const Q=b._ca1205,art=CA1205_ART.twin_actor,age=A.t;
 if(age<A.warn){
  // Glide into the pose before the charge commits so the warning and sockets stop together.
  if(age<A.deploy)ca1207Glide(b,A.to,viewTopY()+123,170+Q.rank*25,dt);
  if(age>=A.deploy){
   if(!A.charged){
    A.charged=true;combatAudio0927(b,'bossWeaponCharge',.39);
    ca1205Log(b,'twin wrist charge',{ports:ca1215TwinPorts(b)});
   }
   combatWarningTick(b,'ca1215-twin',age-A.deploy,A.warn-A.deploy);
  }
  return;
 }
 const beamFrame=ca1215TwinBeamFrame(A);
 if(beamFrame>=0){ca1215TwinBeamTick(b,A,beamFrame);return;}
 if(A.shots<A.count&&age>=A.next){
  const ports=ca1215TwinPorts(b);
  for(const p of ports)ca1216CannonFire(b,p.x,p.y,CA1205_STRAIGHT);
  combatAudio0927(b,'laserCannon',.16);
  if(A.shots===0)ca1205Log(b,'twin wrist fire',{ports,heading:CA1205_STRAIGHT});
  A.shots++;A.lastFire=age;A.next+=A.interval;Q.flash=.075;
 }
 const center=ca1215TwinPoint(b,art.cores[ca1215TwinPose(A)]);
 if(age>=A.launch-.52&&!A.bomb){
  const p=targetShip(center.x,center.y),lead=ca1208Lead(p,11);
  A.bomb={from:center,target:{x:clamp(lead.x,camLeftX()+48,camRightX()-48),
   y:clamp(lead.y,viewTopY()+236,PLAY.y+PLAY.h-45)},hits:new Set()};
  combatAudio0927(b,'combatEnergy0927',.42);
  ca1205Log(b,'twin depth bomb charge',{target:A.bomb.target});
 }
 const B=A.bomb;
 if(!B||age<A.launch)return;
 if(!B.released){
  B.released=true;combatAudio0927(b,'combatOrb0927',.43);
  ca1205Log(b,'twin depth bomb released',{from:B.from,target:B.target});
 }
 if(age<A.detonate)return;
 if(!B.burst){
  B.burst=true;shake=Math.max(shake,5.2);combatAudio0927(b,'expBig',.58);
  ca1205Log(b,'twin depth bomb detonated',{target:B.target});
 }
 const t=age-A.detonate,frame=ca1215BurstFrame(t),radius=CA1205_ART.twin_aerial_burst.radii[frame];
 if(frame>=2&&radius>0){
  for(const seat of seatList())withSeat(seat,()=>{
   if(player.dead||player.out||player.invuln>0||B.hits.has(seat))return;
   if(dist2(player.x,player.y,B.target.x,B.target.y)>(radius+4)**2)return;
   B.hits.add(seat);playerHit('Chronos depth bomb');
  });
 }
 if(t>=CA1215_BURST_EXPOSURES[6]+.23){
  if(Q.ragePending){ca1205Protect(b,'rage');return;}
  Q.regularAttack=null;Q.attack='recover';Q.next=.47;
 }
}
function ca1215DrawTwin(b,A){
 const i=ca1215TwinPose(A),B=A.bomb;
 const charging=A.t>=A.deploy&&A.t<A.warn,beamFrame=ca1215TwinBeamFrame(A);
 const since=A.t-(A.lastFire??-1);
 const ports=charging||beamFrame>=0||since<.18?ca1215TwinPorts(b):[];
 const chargeFrame=charging?Math.min(11,Math.floor((A.t-A.deploy)/(A.warn-A.deploy)*12)):-1;
 const beamAge=A.t-A.warn;
 const residual=beamFrame>=0&&beamAge<.14?11-Math.floor(beamAge/.14*7):-1;
 const energyFrame=Math.max(chargeFrame,residual);
 if(energyFrame>=0)ca1223CannonFrame(b,'twin_charge_field',energyFrame,b.x,b.y);
 if(charging){
  const progress=(A.t-A.deploy)/(A.warn-A.deploy);
  for(const p of ports)ca1205Tell(b,{muzzleX:p.x,muzzleY:p.y,heading:CA1205_STRAIGHT},progress);
 }
 ca1223CannonBody(b,'twin_actor',i);
 if(energyFrame>=0)for(const p of ports)ca1223CannonFrame(b,'twin_charge_coil',energyFrame,p.x,p.y);
 if(charging){
  const phase=Math.floor(chargeFrame/2);
  for(const p of ports)ca1223CannonFrame(b,'twin_growing_orb',phase,p.x,p.y);
 }else if(beamFrame>=0){
  for(const p of ports)ca1223CannonFrame(b,'twin_down_blaster',beamFrame,p.x,p.y);
 }else if(since<.18){
  for(const p of ports){
   ca1223CannonFrame(b,'cannon_muzzle',Math.floor(since/.18*8),p.x,p.y);
  }
 }
 if(!B)return;
 if(A.t<A.detonate){
  const mark=clamp((A.t-(A.launch-.52))/(A.travel+.52),0,1);
  groundTargetReticleDraw(B.target.x,B.target.y,150,mark,.80);
 }
 if(A.t<A.launch){
  const u=clamp((A.t-A.launch+.52)/.52,0,1);
  ca1223CannonFrame(b,'twin_growing_orb',Math.floor(u*5),B.from.x,B.from.y);
 }else if(A.t<A.detonate){
  const p=ca1215BombPosition(A);
  ca1223CannonFrame(b,'twin_growing_orb',Math.min(17,5+Math.floor(p.u*13)),p.x,p.y);
 }else if(A.t-A.detonate<CA1215_BURST_EXPOSURES[6]){
  ca1223CannonFrame(b,'twin_aerial_burst',ca1215BurstFrame(A.t-A.detonate),B.target.x,B.target.y);
 }
}
function ca1216ReactorBeamFrame(A){
 const age=A.t-A.warn;
 if(age<0||age>=A.beamTime)return -1;
 if(age<.144)return Math.floor(age/.048);
 if(age>=A.beamTime-.13)return 7+Math.floor((age-A.beamTime+.13)/.065);
 return 3+Math.floor((age-.144)*21)%4;
}
function ca1216ReactorTick(b,A,dt){
 const Q=b._ca1205;
 if(A.t<A.warn){
  if(A.t<A.warn*.26)ca1207Glide(b,A.to,viewTopY()+126,160+Q.rank*24,dt);
  combatWarningTick(b,'ca1212-wave',A.t,A.warn);
  return;
 }
 const frame=ca1216ReactorBeamFrame(A),pose=ca1212UnarmedPose(Q);
 const p=ca1212RegularSocket(b,pose);
 if(!A.released){
  A.released=true;shake=Math.max(shake,8);
  Snd.play('fusionBeam',.88);
  ca1205Log(b,'unarmed wave',{heading:A.heading,x:p.muzzleX,y:p.muzzleY,pose});
 }
 if(frame>=1&&frame<7)ca1216BeamContact(b,A,CA1205_ART.reactor_beam,frame,[{x:p.muzzleX,y:p.muzzleY}],'reactor beam');
 if(A.t>=A.until){
  if(Q.ragePending){ca1205Protect(b,'rage');return;}
  Q.regularAttack=null;Q.attack='recover';Q.next=.46-Q.rank*.049;
 }
}
function ca1218CannonFrames(dir,aim=dir){
 const moves=CA1205_ART.unarmed_actor.moves;
 if(dir>0)return aim>0?moves.fly_right:moves.fly_right_counter;
 return aim<0?moves.fly_left:moves.fly_left_counter;
}
function ca1218CannonFlybyStart(b){
 const Q=b._ca1205,dir=Q.flybyDir??1;
 const left=-124,right=worldWidth()+124,top=viewTopY(),span=right-left;
 const start=dir>0?left:right,end=dir>0?right:left,pace=span/(250+Q.rank*12);
 const centre=(camLeftX()+camRightX())/2;
 const depart=Math.hypot(b.x-start,b.y-(top+104))/490+.15;
 // Both ends are outside the scrollable world, including the full winged-out pose.
 const route=[
  {kind:'depart',x0:b.x,y0:b.y,x1:start,y1:top+104,arc:-25,time:depart,dir:-dir},
  {kind:'pass',x0:start,y0:top+104,x1:end,y1:top+139,arc:25,time:pace,dir},
  {kind:'turn',x0:end,y0:top+139,x1:end,y1:top+179,arc:-10,swing:dir*32,time:.43,dir},
  {kind:'pass',x0:end,y0:top+179,x1:start,y1:top+111,arc:19,time:pace,dir:-dir},
  {kind:'recover',x0:start,y0:top+111,x1:centre,y1:top+128,arc:-26,time:Math.abs(centre-start)/455+.18,dir}
 ];
 Q.flybyDir=-dir;
 Q.regularAttack={kind:'flyby',t:0,age:0,leg:0,route,pose:0,beat:null,volley:0,lift:0};
 Q.attack='flyby';Snd.play('jetDash',.61);
}
function ca1218FlybyPoint(S,t){
 const u=clamp(t/S.time,0,1),travel=S.kind==='pass'?u:ca1207Ease(u);
 const arc=Math.sin(u*Math.PI);
 return {x:lerp(S.x0,S.x1,travel)+(S.swing??0)*arc,y:lerp(S.y0,S.y1,travel)+S.arc*arc};
}
function ca1218CannonBeat(b,A,S){
 const rank=b._ca1205.rank,warn=.46-rank*.021,interval=.134-rank*.007,count=rank>=2?4:3;
 const projected=ca1218FlybyPoint(S,A.age+warn+interval*(count-1)*.48);
 projected.y-=A.lift;
 const p=targetShip(projected.x,projected.y),target=ca1208Lead(p,10);
 let plan=null,error=Infinity;
 for(const side of [S.dir,-S.dir]){
  const F=ca1218CannonFrames(S.dir,side);
  for(const [angle,i] of [[0,2],[side*20,4],[side*45,6]]){
   const o=ca1212RegularSocket(projected,F[i],ca1223CannonUnit(b));
   const desired=Math.atan2(target.x-o.muzzleX,Math.max(45,target.y-o.muzzleY));
   const delta=Math.abs(desired-angle*Math.PI/180);
   if(delta>=error)continue;
   error=delta;plan={angle,ready:F[i],recoil:F[i+1]};
  }
 }
 const begin=A.age,fire=begin+warn;
 A.beat={...plan,count,interval,begin,fire,next:fire,end:fire+(count-1)*interval+.092,shots:0};
 A.volley++;
 Snd.play('bossWeaponCharge',.66);
 ca1205Log(b,'cannon flyby warning',{pass:A.leg===1?1:2,volley:A.volley,dir:S.dir,angle:plan.angle,target});
}
function ca1218CannonFlybyTick(b,A,dt){
 const Q=b._ca1205,unit=ca1223CannonUnit(b);
 A.age+=dt;
 let S=A.route[A.leg];
 if(A.age>=S.time){
  if(A.leg===A.route.length-1){
   ({x:b.x,y:b.y}=ca1218FlybyPoint(S,S.time));ca1205Bounds(b);b._noHit=false;
   ca1205Log(b,'cannon flyby complete');
   if(Q.form==='regular'&&Q.salvageRadio){
    const radio=PT11.radio=Q.salvageRadio;Q.salvageRadio=null;
    Q.regularAttack=null;Q.attack='salvage-radio';Q.next=radio.duration+.12;
    ca1205Log(b,'salvage radio');return;
   }
   if(Q.ragePending){ca1205Protect(b,'rage');return;}
   Q.regularAttack=null;Q.attack='recover';Q.next=.45-Q.rank*.043;
   return;
  }
  A.age-=S.time;S=A.route[++A.leg];A.beat=null;A.volley=0;
  if(S.kind==='pass')Snd.play('jetDash',.71);
  ca1205Log(b,'cannon flyby '+S.kind,{leg:A.leg,dir:S.dir,x:S.x0,y:S.y0});
 }
 const point=ca1218FlybyPoint(S,A.age),[dx,dy]=CA1205_ART.unarmed_actor.sockets[A.pose];
 const wanted=S.kind==='pass'?point.y-ca1219RangedY(point.x,point.y,dx*unit,dy*unit):0;
 A.lift+=clamp(wanted-A.lift,-165*dt,380*dt);
 b.x=point.x;b.y=point.y-A.lift;ca1205Bounds(b);
 const left=camLeftX(),right=camRightX();
 const progress=(S.dir>0?b.x-left:right-b.x)/(right-left);
 const F=ca1218CannonFrames(S.dir);
 A.pose=S.kind==='depart'?(A.age<.10?0:F[A.age<.25?1:0]):
  S.kind==='recover'?(A.age>S.time-.20?0:F[A.age>S.time*.52?1:0]):F[0];
 if(S.kind==='pass'){
  // Bring the profile through the edge, open the shoulders, then bank into the firing pose.
  A.pose=F[progress<-.015||progress>1?0:progress<.045||progress>.92?1:6];
  if(A.beat&&A.age>=A.beat.end)A.beat=null;
  if(!A.beat&&A.volley<2&&progress>=[.105,.51][A.volley]&&progress<.75)ca1218CannonBeat(b,A,S);
  const B=A.beat;
  if(B){
   if(A.age<B.fire)combatWarningTick(b,'ca1218-'+A.leg+'-'+A.volley,A.age-B.begin,B.fire-B.begin);
   else if(B.shots<B.count&&A.age>=B.next){
    const p=ca1212RegularSocket(b,B.ready);
    if(p.muzzleX>=left+4&&p.muzzleX<=right-4&&ca1219FireRoom(p.muzzleX,p.muzzleY)){
     ca1216CannonFire(b,p.muzzleX,p.muzzleY,CA1205_ART.cannon_blast.angles.indexOf(B.angle));
     if(B.shots%2===0)Snd.play('laserCannon',.72);
     ca1205Log(b,'cannon flyby fire',{pass:A.leg===1?1:2,volley:A.volley,dir:S.dir,angle:B.angle,
      x:p.muzzleX,y:p.muzzleY,pose:B.ready,shot:B.shots});
     B.lastFire=A.age;Q.flash=.075;
    }
    B.shots++;B.next+=B.interval;
   }
   const recoil=A.age-(B.lastFire??-1);
   A.pose=recoil>=.027&&recoil<.084?B.recoil:B.ready;
  }
 }
 const [minX,maxX]=CA1205_ART.unarmed_actor.xBounds[A.pose];
 b._noHit=b.x+maxX*unit<left||b.x+minX*unit>right;
}
function ca1212RegularTick(b,dt){
 const Q=b._ca1205,rank=Q.rank,left=camLeftX(),right=camRightX(),top=viewTopY(),rage=Q.form==='rage';
 if(rage)dt*=CA1223_RAGE_RATE;
 const A=Q.regularAttack;
 if(A){
  A.t+=dt;
  if(A.kind==='twin'){ca1215TwinTick(b,A,dt);return;}
  if(A.kind==='wave'){ca1216ReactorTick(b,A,dt);return;}
  if(A.kind==='flyby'){ca1218CannonFlybyTick(b,A,dt);return;}
  if(A.t<A.warn){
   ca1207Glide(b,A.to,top+126,160+rank*24,dt);
   combatWarningTick(b,'ca1212-'+A.kind,A.t,A.warn);return;
  }
  if(A.shots<A.count&&A.t>=A.next){
   const p=ca1212RegularSocket(b,A.frames[3]),a=A.heading;
   ca1216CannonFire(b,p.muzzleX,p.muzzleY,a);
   combatAudio0927(b,'laserCannon',.16);
   if(A.shots===0){
    ca1205Log(b,'unarmed laser',{heading:a,x:p.muzzleX,y:p.muzzleY,pose:A.frames[3]});
   }
   A.shots++;A.next+=A.interval;A.lastFire=A.t;Q.flash=.075;
  }
  if(A.t>=A.until){Q.regularAttack=null;Q.attack='recover';Q.next=.54-rank*.062;}
  return;
 }
 const mid=(left+right)*.5;
 ca1207Glide(b,mid+Math.sin(Q.timer*1.8)*98,top+127+Math.sin(Q.timer*2.3)*11,178+rank*24,dt);
 Q.next-=dt;
 if(Q.next>0)return;
 if(rage&&Q.rageCannonTurn===CA1223_RAGE_BOOK.length){c30Retreat(b);return;}
 if(!rage&&Q.ragePending&&!Q.salvageRadio){ca1205Protect(b,'rage');return;}
 const kind=rage?CA1223_RAGE_BOOK[Q.rageCannonTurn++]:CA1223_REGULAR_BOOK[(Q.unarmedTurn??0)%CA1223_REGULAR_BOOK.length];
 if(!rage)Q.unarmedTurn=(Q.unarmedTurn??0)+1;
 if(kind==='ship'){ca1205Protect(b,'ship');return;}
 if(kind==='twin'){ca1215TwinStart(b);return;}
 if(kind==='flyby'){ca1218CannonFlybyStart(b);return;}
 const target=targetShip(b.x,b.y),moves=CA1205_ART.unarmed_actor.moves;
 if(kind==='wave'){
  const warn=1.29-rank*.070,beamTime=.75+rank*.047;
  const to=clamp(b.x+(target.x>=b.x?-82:82),left+95,right-95);
  Q.regularAttack={kind,frames:moves.center,t:0,to,heading:CA1205_STRAIGHT,warn,beamTime,
   beamHits:new Set(),until:warn+beamTime+.30};
  Q.attack=kind;Snd.play('bossWeaponCharge',.86);
  return;
 }
 const side=Q.cannonSide??-1,frames=side<0?moves.left:moves.right;
 Q.cannonSide=-side;
 const to=clamp(target.x-side*105,left+95,right-95);
 const p=ca1212RegularSocket({x:to,y:top+126},frames[3],ca1223CannonUnit(b));
 const turn=Math.abs(CA1205_STRAIGHT-ca1205Aim(p.muzzleX,p.muzzleY,target));
 const heading=CA1205_STRAIGHT+side*clamp(turn,2,4);
 const warn=.91-rank*.068,interval=.34-rank*.018,count=2+Math.floor(rank/2);
 Q.regularAttack={kind,frames,t:0,to,heading,warn,next:warn,interval,count,shots:0,
  until:warn+(count-1)*interval+.25};
 Q.attack=kind;
 combatAudio0927(b,'bossWeaponCharge',.28);
}
function ca1212DrawRegular(b){
 const Q=b._ca1205,A=Q.regularAttack;
 if(A?.kind==='twin'){ca1215DrawTwin(b,A);return;}
 const frame=ca1212UnarmedPose(Q);
 if(A?.kind==='flyby'){
  if(b._noHit)return;
  const B=A.beat,p=ca1212RegularSocket(b,frame);
  if(B&&A.age<B.fire){
   const progress=(A.age-B.begin)/(B.fire-B.begin);
   if(Math.abs(B.angle)===45){
    const phase=['green','yellow','red'].indexOf(l23FovPhase(progress));
    ca1205Atlas('rotary_actor_warning',phase*3+(B.angle>0?2:0),p.muzzleX,p.muzzleY);
   }else ca1205Tell(b,{...p,heading:CA1205_AIRS.indexOf(B.angle)},progress);
  }
  ca1223CannonBody(b,'unarmed_actor',frame);
  const age=A.age-(B?.lastFire??-1);
  if(age<.096)ca1223CannonFrame(b,'cannon_muzzle',Math.floor(age/.096*8),p.muzzleX,p.muzzleY);
  return;
 }
 const target=A&&ca1212RegularSocket(b,A.frames[3]);
 if(A&&A.t<A.warn)ca1205Tell(b,{...target,heading:A.heading},A.t/A.warn);
 ca1223CannonBody(b,'unarmed_actor',frame);
 if(!A)return;
 const p=ca1212RegularSocket(b,frame);
 if(A.kind==='wave'){
  const age=A.t-A.warn,beam=ca1216ReactorBeamFrame(A);
  if(age<0){
   const step=Math.min(11,Math.floor(A.t/A.warn*12));
   ca1223CannonFrame(b,'reactor_charge',step,p.muzzleX,p.muzzleY);
  }else if(beam>=0){
   ca1223CannonFrame(b,'reactor_beam',beam,p.muzzleX,p.muzzleY);
   const flare=age<.20?Math.floor(age/.05):4+Math.floor((age-.20)*21)%4;
   ca1223CannonFrame(b,'reactor_muzzle',flare,p.muzzleX,p.muzzleY);
  }
  return;
 }
 const age=A.t-(A.lastFire??-1);
 if(frame===A.frames[3]&&age<.13){
  ca1223CannonFrame(b,'cannon_muzzle',Math.floor(age/.13*8),target.muzzleX,target.muzzleY);
 }
}
function ca1212MorphDraw(b){
 const Q=b._ca1205,a=CA1205_ART.unarmed_morph;
 const u=clamp(Q.timer/CA1212_MORPH_TIME,0,1),frame=Math.min(a.count-1,Math.floor(u*a.count));
 ca1205Atlas('unarmed_morph',Q.transform==='ship'?a.count-1-frame:frame,b.x,b.y,CA1205_JET_UNIT);
}
const ca1223NativeRetreat=c30Retreat;
c30Retreat=function(b){
 const Q=b?._ca1205,h=b?._hammer,R=h?.c30;
 // Insert the front-plane cannon set at a native cycle boundary, after the original rage opener.
 if(Q?.form==='rage'&&h._c46Done&&!b.dead&&R?.scale>=1&&R.cycle!==Q.rageCannonCycle){
  Q.rageCannonCycle=R.cycle;Q.rageCannonTurn=0;Q.next=0;Q.attack='recover';
  c30Phase(b,'cannon_foreground');
  ca1205Log(b,'rage cannon set',{cycle:R.cycle});return;
 }
 return ca1223NativeRetreat.apply(this,arguments);
};
function ca1205RageTick(b,dt){
 const Q=b._ca1205;
 if(ca1223RageCannons(b)){
  c30BudgetTick(b,dt);Q.lightClock+=dt*CA1223_RAGE_RATE;
  ca1212RegularTick(b,dt);return;
 }
 Q.lightClock+=dt;
 const start=eBullets.length;hammerBossTick(b,dt);
 for(let i=start;i<eBullets.length;i++)ca1205MarkRound(eBullets[i],b);
}
function ca1205Tick(b,dt){
 const Q=b._ca1205;Q.timer+=dt;b.t+=dt;b.flash=Math.max(0,b.flash-dt);
 Q.flash=Math.max(0,Q.flash-dt);Q.gun.flash=Math.max(0,Q.gun.flash-dt);
 if(Q.form==='rage'){ca1205RageTick(b,dt);return;}
 const firing=Q.attack==='fire'||Q.flight?.state==='charge'||Q.flash>0;
 const hover=Q.hover,charging=Q.attack==='warn'||ca1205CoreOpen(b)||hover?.phase==='charge'||hover?.phase==='blast charge';
 const casting=hover?.phase==='blast'||(hover?.phase==='wave balls'&&hover.pose>=5&&hover.pose<=9);
 const demand=firing||casting ? 1 : charging ? .66 : 0;
 Q.lightClock+=dt;
 Q.lightCharge+=clamp(demand-Q.lightCharge,-dt*2.5,dt*6.8);

 const speed=firing?3.8:Q.attack==='strafe-open'?.70:2.55;
 Q.rotorSpeed+=clamp(speed-Q.rotorSpeed,-dt*6.5,dt*8.8);Q.rotor+=dt*Q.rotorSpeed;
 if(Q.transform){
  const next=Q.transform;
  if(next==='gun'){
   const lock=CA1205_UNFOLD.ends[CA1205_STANCE-1]/1000;
   if(Q.timer-dt<lock&&Q.timer>=lock)combatAudio0927(b,'combatServo0927',.30);
   if(Q.timer>=CA1205_UNFOLD_TIME){
    Q.form='gun';Q.entry='dialogue';Q.transform=null;b.enter=false;b._fb2IntroSeen=true;
    b._hammer.state='unfold';b._hammer.t=FB2_HOLD_T;ca1205Bounds(b);fb2IntroStart(b);ca1205Log(b,'first-contact');
   }
   return;
  }
  if(next==='chromium')ca1205ChromiumTick(b);
  if((next==='ship'||next==='regular')&&Q.timer>=CA1212_MORPH_TIME){
   ca1205SetForm(b,next);
   if(next==='regular'&&Q.ragePending)ca1205Protect(b,'rage');
  }
  if(next==='rage')ca1205RageFormingTick(b,dt);
  return;
 }
 if(Q.entry){ca1205IntroTick(b,dt);return;}
 if(Q.hover){ca1205HoverTick(b,dt);return;}
 if(Q.ball){ca1205BallTick(b,dt);return;}
 if(Q.repair){ca1205RepairTick(b,dt);return;}
 if(Q.form==='ship'){ca1205FlightTick(b,dt);return;}
 if(Q.form==='regular'){ca1212RegularTick(b,dt);return;}
 ca1205GroundTick(b,dt);
}
function ca1205RageFormingTick(b,dt){
 const Q=b._ca1205,t=Q.timer,A=Q.rageAudio;
 const cx=(camLeftX()+camRightX())*.5,y=viewTopY()+141,speed=t<.4?255:128;
 b.x+=clamp(cx-b.x,-speed*dt,speed*dt);b.y+=clamp(y-b.y,-speed*dt,speed*dt);ca1205Bounds(b);
 if(t>=.45&&!Q.rageKneel){Q.rageKneel=true;combatAudio0927(b,'hammerImpact',.28);ca1205Log(b,'rage kneel',{hp:b.hp});}
 if(t>=CA1226_RAGE_CHARGE_CUE&&A.chargeAt==null){
  A.chargeAt=t;chronosEnergyPlay(b,A,'rage_charge');ca1205Log(b,'SSJR charge begins');
 }
 if(t>=CA1226_RAGE_RELEASE_CUE&&A.releaseCueAt==null){
  A.releaseCueAt=t;chronosEnergyStopRole('rage_charge');chronosEnergyPlay(b,A,'rage_release');
 }
 const releasing=A.releaseCueAt!=null;
 const cueAt=releasing?A.releaseCueAt:A.chargeAt;
 const spent=t-(cueAt??t);
 const role=releasing?'rage_release':'rage_charge';
 const cueAge=cueAt==null?null:chronosEnergyCueAge(b,role);
 // With muted, unavailable, or interrupted sound the score still resolves.
 const sample=cueAge??Math.max(0,spent-.08);
 const pressure=clamp((t-.55)/(CA1225_RAGE_RELEASE-.55),0,1);
 const pulse=Math.floor(7*t+1.10*t*t)%CA1225_LIGHT_PULSE.length;
 while(Q.strike+1<CA1225_RAGE_STRIKES.length&&t>=CA1225_RAGE_STRIKES[Q.strike+1]){
  const index=Q.strike+1,release=index===CA1225_RAGE_STRIKES.length-1;
  if(index===0&&!releasing&&sample<CA1226_CHARGE_RINGS[0]&&spent<.58)break;
  if(release&&sample<CA1226_RAGE_CREST&&spent<.25)break;
  Q.strike=index;
  const left=camLeftX(),width=camRightX()-left;
  const x=release?b.x:left+width*CA1225_RAGE_LANES[index%CA1225_RAGE_LANES.length];
  A.strikes.push({at:t,x,y:viewTopY()-(release?27:42)+(!release&&index%3===2?67:0)});
  A.accentAt=t;
  chronosLightningStrike(b,A,'arsenal-rage',index);
  if(release){
   A.releaseAt=t;
   A.releaseField={x:b.x,y:b.y,left,top:viewTopY(),width,height:viewH(),thunder:2};
   for(const side of [-1,1])A.strikes.push({at:t,x:b.x+side*83,y:viewTopY()-56});
   shake=Math.max(shake,9);
   ca1205Log(b,'SSJR release',{sample,played:cueAge!=null});
  }else shake=Math.max(shake,1.4+pressure*3.5);
 }
 const F=A.releaseField;
 if(F){
  const age=t-A.releaseAt;
  while(F.thunder<CA1229_STORM.length&&age>=CA1229_STORM[F.thunder][0]){
   chronosLightningStrike(b,A,'arsenal-rage-release',F.thunder++);
   shake=Math.max(shake,4.5);
  }
 }
 if(cueAt!=null&&(!releasing||A.releaseAt!=null)){
  const track=releasing?CA1226_RELEASE_RINGS:CA1226_CHARGE_RINGS;
  const cursor=releasing?'releaseRing':'chargeRing';
  while(A[cursor]<track.length&&sample>=track[A[cursor]]){
   const index=A[cursor]++;
   A.rings.push({at:t,x:b.x,y:b.y+CA1226_RING_HEIGHT[index%4]});
   A.accentAt=t;
   ca1205Log(b,'SSJR fire ring',{role,index,sample,played:cueAge!=null});
  }
 }
 const burst=t-A.accentAt<.115;
 const light=CA1227_RELEASE_LIGHT.findLastIndex(([time])=>A.releaseAt!=null&&t-A.releaseAt>=time);
 A.light=light>=0?CA1227_RELEASE_LIGHT[light][1]:burst?Math.min(5,2+Math.floor(pressure*4)):
  Math.min(4,Math.floor(pressure*2)+CA1225_LIGHT_PULSE[pulse]);
 while(A.strikes.length&&t-A.strikes[0].at>=.18)A.strikes.shift();
 while(A.rings.length&&t-A.rings[0].at>=CA1226_RING_LIFE)A.rings.shift();
 if(A.releaseAt!=null&&t-A.releaseAt>=CA1225_RAGE_END-CA1225_RAGE_RELEASE){
  A.handoffAt=t;ca1205SetForm(b,'rage');
 }
}
function ca1205RageFireRings(A,t,layer){
 const key='rage_fire_ring_'+layer,count=CA1205_ART[key].count;
 for(const ring of A.rings){
  const age=t-ring.at;
  if(age>=CA1226_RING_LIFE)continue;
  const frame=Math.floor(age/CA1226_RING_LIFE*count);
  ca1205Atlas(key,frame,ring.x,ring.y);
 }
}
function ca1227ReleaseBurst(key,t,life,x,y){
 if(t<0||t>=life)return;
 ca1205Atlas(key,Math.floor(t/life*CA1205_ART[key].count),x,y);
}
function ca1229GlowSweep(F,age){
 const key='rage_release_glow_sweep';
 for(const [delay,life,edge,height] of CA1229_GLOW_WAVES){
  const time=age-delay;
  if(time<0||time>=life)continue;
  const u=(time/life)**.72,y=lerp(F.y+14,F.top+height*F.height,u);
  for(const side of [-1,1]){
   const lane=side===-1?edge:1-edge;
   const x=Math.round(lerp(F.x+side*28,F.left+lane*F.width,u));
   if(side===1)ca1227ReleaseBurst(key,time,life,x,y);
   else{
    ctx.save();ctx.translate(2*x,0);ctx.scale(-1,1);
    ca1227ReleaseBurst(key,time,life,x,y);
    ctx.restore();
   }
  }
 }
}
function ca1229ReleaseStorm(F,age){
 for(const [at,lanes] of CA1229_STORM){
  const time=age-at;
  if(time<0||time>=CA1229_BOLT_LIFE)continue;
  for(const lane of lanes)
   ca1227ReleaseBurst('rage_release_red_lightning',time,CA1229_BOLT_LIFE,F.left+lane*F.width,F.top-24);
 }
}
function ca1229ReleaseRings(F,age){
 for(const [delay,lane,height] of CA1229_TRAVEL_RINGS){
  const t=age-delay;
  if(t<0||t>=CA1229_TRAVEL_RING_LIFE)continue;
  const u=(Math.min(1,t/.47))**.78;
  const x=lerp(F.x+(lane<.5?-26:26),F.left+lane*F.width,u);
  const y=lerp(F.y+32,F.top+height*F.height,u);
  ca1227ReleaseBurst('rage_release_travel_ring',t,CA1229_TRAVEL_RING_LIFE,x,y);
 }
}
function ca1227RageRelease(A,age){
 const F=A.releaseField;
 if(!F)return;
 ctx.save();ctx.beginPath();ctx.rect(camLeftX(),viewTopY(),camRightX()-camLeftX(),viewH());ctx.clip();
 ca1229ReleaseStorm(F,age);
 ca1229GlowSweep(F,age);
 ca1229ReleaseRings(F,age);
 ca1227ReleaseBurst('rage_release_core',age,.48,F.x,F.y+3);
 for(const [delay,lane,height] of CA1227_RELEASE_BURSTS){
  const time=age-delay;
  if(time<0||time>=CA1227_RELEASE_TRAVEL+CA1227_RELEASE_BLOOM)continue;
  const x=F.left+lane*F.width,y=F.top+height*F.height;
  if(time<CA1227_RELEASE_TRAVEL){
   const u=time/CA1227_RELEASE_TRAVEL;
   ca1227ReleaseBurst('rage_release_spark',time,CA1227_RELEASE_TRAVEL,lerp(F.x,x,u),lerp(F.y+3,y,u));
  }else ca1227ReleaseBurst('rage_release_burst',time-CA1227_RELEASE_TRAVEL,CA1227_RELEASE_BLOOM,x,y);
 }
 ctx.restore();
}
function ca1205DrawRageForming(b){
 const Q=b._ca1205,t=Q.timer,A=Q.rageAudio;
 const release=A.releaseAt==null?-1:t-A.releaseAt;
 for(const strike of A.strikes){
  const frame=Math.min(7,Math.floor((t-strike.at)*45)),key='c42_bolt_'+frame;
  if(XART.rdy(key))ctx.drawImage(XART.get(key),Math.round(strike.x-32),Math.round(strike.y));
 }
 if(t<CA1225_RAGE_RISE){
  const frame=CA1212_RAGE_KNEEL.findLastIndex(at=>t>=at);
  ca1205RageFireRings(A,t,'rear');
  ca1205Atlas('rage_kneel',frame,b.x,b.y,CA1212_REGULAR_UNIT);
  if(t>.31){
   const count=CA1205_ART.rage_fumes.count;
   for(const side of [-1,1]){
    const trail=(t+side*.13+.20)%.53;
    ca1205Atlas('rage_fumes',Math.min(count-1,Math.floor(trail/.53*count)),b.x+side*(17+30*trail),b.y+62-120*trail);
   }
  }
  ca1205RageFireRings(A,t,'front');
  return;
 }
 if(t>=3.55&&release<.46){
  const fieldFrame=clamp(Math.floor(3+A.light*1.5)+(Math.floor(t*14)&1),0,11);
  ca1205Atlas(t<5.72?'twin_charge_field':'rage_twin_charge_field',fieldFrame,b.x,b.y);
 }
 if(release>=0&&release<.10)ca1205ChromiumVeil(release<.034?11:12);
 if(release>=0)ca1227RageRelease(A,release);
 const poseTime=release<0?Math.min(t,CA1225_RAGE_RELEASE-.001):CA1225_RAGE_RELEASE+release;
 const frame=Math.max(0,CA1205_ART.rage_ignite.exposures.findLastIndex(at=>poseTime>=at));
 ca1205RageFireRings(A,t,'rear');
 ca1205Atlas('rage_ignite',frame,b.x,b.y);
 ca1205RageFireRings(A,t,'front');
}
function ca1205Draw(b){
 const Q=b._ca1205;if(b.dead&&!bossDeathAlpha(b.dying||0))return;
 if(Q.rotary?.scene?.phase==='hidden')return;
 if(ca1205RevealLayer(b))CA1205.base.rocks();
 if(Q.form==='rage'){
  const A=Q.rageAudio,tail=!b.dead&&Q.timer<CA1226_RING_LIFE&&A?.handoffAt!=null;
  const t=(A?.handoffAt??0)+Q.timer;
  if(tail){
   ca1227RageRelease(A,t-A.releaseAt);
   ca1205RageFireRings(A,t,'rear');
  }
  if(!b.dead&&ca1223RageCannons(b))ca1212DrawRegular(b);
  else hammerBossDraw(b);
  if(tail)ca1205RageFireRings(A,t,'front');
  return;
 }
 if(Q.transform==='gun'){ca1205Morph(b,Q.timer/CA1205_UNFOLD_TIME);return;}
 if(Q.transform==='chromium'){
  ca1205ChromiumDraw(b);return;
 }
 if(Q.transform==='ship'||Q.transform==='regular'){ca1212MorphDraw(b);return;}
 if(Q.transform==='rage'){ca1205DrawRageForming(b);return;}
 if(Q.hover&&!b.dead){ca1205HoverDraw(b);return;}
 if(Q.ball&&!b.dead){ca1205BallDraw(b);return;}
 if(Q.form==='regular'){ca1212DrawRegular(b);return;}
 const m=ca1205ShotPoint(b);
 if(Q.entry==='flyby'){
  ctx.save();ctx.translate(0,Math.round(b.y)*2);ctx.scale(1,-1);ca1205Ship(b);ca1205Gun(b,m);ctx.restore();return;
 }
 if(Q.entry==='return'){ca1205Ship(b);ca1205Gun(b,m);return;}
 if(Q.form==='ship'){
  const F=Q.flight;if(!F||F.state==='hidden')return;
  ca1205EntryArrows(F);
  if(F.state==='entry')return;
  if(F.state==='aim')ca1205Tell(b,m,F.t/F.warning);
  ca1205Fighter(b);
  if(!b._hammer.chainDestroyed)ca1205Gun(b,m,true);
  else if(Q.flash>0)ca1205Atlas('strike_ignition',Math.min(3,Math.floor((1-Q.flash/.075)*4)),m.x,m.y,.74);
  return;
 }
 if(Q.attack==='warn'){
  if(Q.rotary)ca1206RotaryWarning(b);
  else ca1205Tell(b,m,Q.beat/Q.warn);
 }
 ca1205Actor(b);
 if(Q.repair)ca1205DrawRepair(b);
}
function ca1205GunAt(b,x,y){
 const m=ca1205ShotPoint(b,'gun48'),a=CA1205_ART.fighter_rotor;
 return ca1205Mask(a,a.spans[m.heading],m,x,y,CA1205_JET_UNIT);
}
function ca1205BreakGun(b){
 const Q=b._ca1205;
 if(b._hammer.chainDestroyed)return;
 const m=ca1205ShotPoint(b,'actor');
 const x=m.hidden?b.x:m.muzzleX,y=m.hidden?b.y+83:m.muzzleY;
 b._hammer.chainDestroyed=true;Q.gun.hp=0;b._hammer.chainHP=0;
 Q.rotary=null;Q.peel=null;Q.ball=null;Q.hover=null;Q.repair=null;Q.flash=0;
 for(const q of eBullets)if(q._ca1205Owner===b)q.dead=true;
 Snd.stopCue('hammerChaingun');
 unitDeathFX({x,y:y-17,w:48,h:65},'turret','blue');
 combatAudio0927(b,'combatModule0927',.3);shake=Math.max(shake,8);
 pt11DropChaingun(b,x,y);
 ca1205Log(b,'gun-broken',{hp:b.hp});
 ca1205SetForm(b,'regular');
}
function ca1205Damage(b,dmg,part){
 const Q=b._ca1205;if(b.dead||b._noHit||Q.entry||ca1205InBackgroundFlight(Q)||!(dmg>0))return;
 if(Q.form==='ship'&&['entry','hidden','return'].includes(Q.flight?.state))return;
 if(Q.repair&&!Q.repair.stunned&&Q.repair.age<CA1205_REPAIR_END){
  if(part!=='core'||!ca1205Counter(b,_dmgBullet,dmg)){
   ca1205MarkHit(Q.repair.age<CA1205_REPAIR_RAISE?b:Q.repair,.11);weaponHitSfx('shield');
  }
  return;
 }
 if(part==='wounded-core'&&ca1205CoreDownOpen(Q.repair)){ca1205CoreDamage(b,dmg,_dmgBullet);return;}
 const A=Q.ball;
 const ballMissile=A&&(hammerMissile(_dmgBullet)||_dmgSrc==='missile');
 if(A)A.glance=!ballMissile;
 if(part==='ball-gun'&&A?.gun&&efxClock-(A.gun.hitAt??-1)>=.16)A.gun.hitAt=efxClock;
 if(A&&A.t>=CA1205_BALL.curl&&A.end==null){
  ca1205MarkHit(b);
  if(!ballMissile){
   if(!A.enraged)ca1205Log(b,'spike ball enraged');
   A.enraged=true;ca1212ArmBall(b,A);weaponHitSfx('shield');return;
  }
  const p=seatShip(_dmgBullet?.seat||_shooter),dx=b.x-p.x,dy=b.y-p.y;
  const length=Math.hypot(dx,dy),speed=Math.hypot(A.vx,A.vy);
  A.vx=length?dx/length*speed:0;A.vy=length?dy/length*speed:-speed;
  A.enraged=false;A.deflected=true;A.hit.clear();
  if(A.gun){A.gun.age=Math.max(A.gun.age,CA1212_BALL_DEPLOY+CA1212_BALL_FIRE);A.gun.flash=0;}
  combatAudio0927(b,'hammerImpact',.35);ca1205Log(b,'spike ball missile deflect',{speed});
 }
 const form=Q.form,unarmed=b._hammer.chainDestroyed;
 const E=elementalDamageResult(b,'boss',_dmgBullet,dmg,_lastHitX,_lastHitY),before=b.hp;
 const needsRepair=form==='chromium'&&!Q.repairUsed;
 const needsBall=form==='chromium'&&Q.repairUsed&&!Q.ballUsed;
 const needsHover=form==='chromium'&&Q.ballUsed&&!Q.hoverUsed;
 const gate=(needsRepair?CA1205_REPAIR_GATE:needsBall?CA1205_BALL_GATE:needsHover?CA1205_HOVER_GATE:
  form==='chromium'?CA1205_GATE.chromium:unarmed&&form!=='rage'?CA1205_GATE.rage:0)*b.maxhp;
 b.hp=Math.max(gate,b.hp-E.dmg);if(b.hp>=before)return;
 if(form==='chromium')b._hammer.chainHP=Q.gun.hp=Math.max(0,b.hp-b.maxhp*CA1205_GATE.chromium);
 ca1205MarkHit(b);
 weaponHitSfx('normal');stageStats.dmgDealt+=before-b.hp;
 if(b.hp>gate||Q.ball||Q.hover||Q.repair)return;
 const next=needsRepair?ca1205RepairStart:needsBall?ca1205StartBall:needsHover?ca1205HoverStart:
  form==='chromium'?ca1205BreakGun:null;
 if(next)next(b);
 else if(unarmed&&form!=='rage'){
  if(form==='ship'||Q.salvageRadio||Q.attack==='salvage-radio'||['twin','wave','flyby'].includes(Q.regularAttack?.kind))Q.ragePending=true;
  else ca1205Protect(b,'rage');
 }
 else {ca1205Log(b,'defeat');bossDie();}
}
spawnBoss=function(){
 const r=CA1205.base.spawn.apply(this,arguments),b=boss;
 if(run.stage===5&&b?.kind==='chromehammer'&&b._hammer&&!run._heartMode&&!run._hammerTime&&!b._hammerTime&&!b._hama){
  const rank=Math.max(0,CA1205_TIER.indexOf(diffKey));
  CA1205.events=[];b.name='CHRONOS';b.enter=true;b._noHit=true;b.y=VH+145;b.x=(camLeftX()+camRightX())*.5;
  b._symEntry=null;b._be=null;b._cin30Spoke=true;
  b._hammer.state='flyby';b._hammer.hammerDestroyed=true;b._hammer.throw=null;b._hammerModuleHit=null;
  b.maxhp=b.hp=Math.round(b.maxhp*[1.08,1.20,1.37,1.60,1.77][rank]);
  const gunMax=b.maxhp*(1-CA1205_GATE.chromium);b._hammer.chainHP=b._hammer.chainMax=gunMax;
  b._ca1205={form:'ship',entry:'flyby',rank,timer:0,attack:'wait',rotor:0,rotorSpeed:0,flash:0,beat:0,lightClock:0,lightOrigin:0,lightCharge:0,
   pattern:0,volley:0,next:.9,gun:{hp:gunMax,maxhp:gunMax,flash:0}};
  ca1205Bounds(b);ca1205Log(b,'spawn');
 }
 return r;
};
updateBoss=function(dt){if(ca1205Own(boss)&&!boss.dead)return ca1205Tick(boss,dt);return CA1205.base.tick.apply(this,arguments);};
drawBoss=function(){if(ca1205Own(boss))return ca1205Draw(boss);return CA1205.base.draw.apply(this,arguments);};
l5RocksDraw=function(){if(!ca1205RevealLayer(boss))return CA1205.base.rocks.apply(this,arguments);};
function ca1205Mask(a,spans,b,x,y,unit=1){
 return ba119Contains(spans,(x-Math.round(b.x-a.pivot[0]*unit))/unit,(y-Math.round(b.y-a.pivot[1]*unit))/unit);
}
bossHitTest=function(x,y){
 const b=boss;if(!ca1205Own(b))return CA1205.base.test.apply(this,arguments);
 const Q=b._ca1205;Q.hitPart=null;
 if(b._noHit||b.dead||Q.entry||ca1205InBackgroundFlight(Q))return false;
 const form=Q.form,ship=form==='ship';
 if(ca1224NativeRage(b)){
  const {a,k}=ca1224RagePose(b);
  if(!ca1205Mask(a.source,a.source.spans[a.frame],b,x,y,k))return false;
  Q.hitPart='hull';_lastHitX=x;_lastHitY=y;return true;
 }
 if(form==='rage'&&!ca1223RageCannons(b))return CA1205.base.test.apply(this,arguments);
 if(Q.hover){
  const H=Q.hover,A=CA1205_ART.chromium_hover;
  const foreground=H.age<CA1205_HOVER.release||H.age>=H.catch-.075;
  const art=foreground?CA1205_ART.chromium_identity:A;
  if(!ca1205Mask(art,foreground?art.spans:A.spans[ca1205HoverIndex(H)],b,x,y,CA1205_CHROME_SCALE))return false;
  Q.hitPart='hull';_lastHitX=x;_lastHitY=y;return true;
 }
 if(Q.ball){
  const [bank,f]=ca1205BallPose(Q.ball),a=CA1205_ART[bank];
  const G=Q.ball.gun,m=G&&ca1212BallMount(b,G),gun=CA1205_ART.ball_counter_gun;
  const hull=ca1205Mask(a,a.spans[f],b,x,y);
  if(!hull&&!(m&&ca1205Mask(gun,gun.spans[m.yaw*4+Math.floor(G.age*22)%4],m,x,y)))return false;
  Q.hitPart=hull?'ball':'ball-gun';_lastHitX=x;_lastHitY=y;return true;
 }
 if(form==='regular'||ca1223RageCannons(b)){
  const A=Q.regularAttack,twin=A?.kind==='twin';
  const a=CA1205_ART[twin?'twin_actor':'unarmed_actor'],f=twin?ca1215TwinPose(A):ca1212UnarmedPose(Q);
  if(!ca1205Mask(a,a.spans[f],b,x,y,ca1223CannonUnit(b)))return false;
  Q.hitPart='hull';_lastHitX=x;_lastHitY=y;return true;
 }
 const R0=Q.rotary;
 if(R0?.firePose!=null||R0?.launchPose!=null){
  const group=R0.launchPose!=null?'strike_launch':'strike_hover',m=ca1210GunPoint(b,R0),k=CA1205_CHROME_SCALE;
  const a=CA1205_ART[group+'_body'],hands=CA1205_ART[group+'_hands_hit'];
  const gun=CA1205_ART[m.gunKey==='strike_launch_gun'?'strike_launch_gun_hit':m.gunKey];
  const pose=R0.launchPose??R0.firePose;
  if(!ca1205Mask(a,a.spans[pose],b,x,y,k)&&!ca1205Mask(gun,gun.spans[m.aimSlot],m,x,y,k)&&
     !ca1205Mask(hands,hands.spans[m.handFrame],b,x,y,k))return false;
  Q.hitPart='hull';_lastHitX=x;_lastHitY=y;return true;
 }
 if(R0?.depth!=null||R0?.yaw){
  const a=CA1205_ART[R0.depth!=null?'strike_spin_depth':'rotary_actor'];
  const frame=R0.depth!=null?R0.depth*16+R0.yaw:R0.yaw;
  if(!ca1205Mask(a,a.spans[frame],b,x,y,CA1205_CHROME_SCALE))return false;
  Q.hitPart='hull';_lastHitX=x;_lastHitY=y;return true;
 }
 if(ship&&['entry','hidden','return'].includes(Q.flight?.state))return false;
 const R=Q.repair,A=CA1205_ART;
 const a=ship?(b._hammer.chainDestroyed?A.graphite_fighter:A.chromium_fighter):R?(R.stunned?A.repair_down:A.shield_pose):
  form==='chromium'?A.chromium_identity:CA1205_UNFOLD;
 const spans=ship?a.spans[Q.flight.heading]:R?a.spans[R.stunned?ca1205DownPose(R):ca1205ShieldPose(R)]:a.spans;
 const unit=ship?CA1205_JET_UNIT:form==='chromium'?CA1205_CHROME_SCALE:1;
 const gun=ship&&!b._hammer.chainDestroyed&&ca1205GunAt(b,x,y),hull=ca1205Mask(a,spans,R?ca1212RepairAnchor(b):b,x,y,unit);
 const p=R?ca1205Core(b):null;
 const core=ca1205CoreOpen(b)&&dist2(x,y,p.x,p.y)<=22*22;
 const downCore=ca1205CoreDownOpen(R)&&dist2(x,y,p.x,p.y)<=15*15;
 const wall=CA1205_ART.lower_shield_wall,wallFrame=R?ca1212WallFrame(R):-1;
 const shield=wallFrame>=0&&ca1205Mask(wall,wall.spans[wallFrame],ca1212WallPoint(b),x,y);
 if(!hull&&!gun&&!core&&!shield&&!downCore)return false;
 Q.hitPart=core?'core':downCore?'wounded-core':gun?'gun':'hull';_lastHitX=x;_lastHitY=y;return true;
};
hitBoss=function(dmg){
 const b=boss;if(!ca1205Own(b))return CA1205.base.impact.apply(this,arguments);
 const Q=b._ca1205,part=Q.hitPart;Q.hitPart=null;ca1205Damage(b,dmg,part);
};
retinaBossTargets=function(b){
 if(!ca1205Own(b))return CA1205.base.targets.apply(this,arguments);
 const Q=b._ca1205;if(b.dead||b._noHit||Q.entry||ca1205InBackgroundFlight(Q))return [];
 if(Q.repair&&!Q.repair.stunned&&Q.repair.age<CA1205_REPAIR_END){
  if(!ca1205CoreOpen(b))return [];
  const state=()=>({...ca1205Core(b),hp:b.hp,dead:!ca1205CoreOpen(b)});
  return [retinaDynamicPiece(b,'recovery-core','core',state,(dmg,shot)=>{
   if(!ca1205Counter(b,shot||_dmgBullet,dmg)){markHit(Q.repair,.085);weaponHitSfx('shield');}
  },38,38)];
 }
 if(ca1205CoreDownOpen(Q.repair)){
  const state=()=>({...ca1205Core(b),hp:b.hp,dead:!ca1205CoreDownOpen(Q.repair)});
  return [retinaDynamicPiece(b,'wounded-core','core',state,
   (dmg,shot)=>{if(ca1205CoreDownOpen(Q.repair))ca1205CoreDamage(b,dmg,shot||_dmgBullet);},30,30)];
 }
 if(Q.form!=='ship')return [b];
 if(['entry','hidden','return'].includes(Q.flight?.state)||!ca1205VisibleGun(b))return [];
 if(b._hammer.chainDestroyed)return [b];
 const state=()=>{
  const m=ca1205ShotPoint(b,'gun48'),a=ca1205Angle(m.heading);
  return{x:m.muzzleX-Math.sin(a)*12*CA1205_JET_UNIT,y:m.muzzleY-Math.cos(a)*12*CA1205_JET_UNIT,hp:Q.gun.hp,
   dead:b._noHit||Q.form!=='ship'||b._hammer.chainDestroyed||['entry','hidden'].includes(Q.flight?.state)||!ca1205VisibleGun(b)};
 };
 return [retinaDynamicPiece(b,'chaingun','rotary mount',state,dmg=>ca1205Damage(b,dmg,'gun'),34*CA1205_JET_UNIT,46*CA1205_JET_UNIT)];
};
hammerOnPlayerPlane=function(b){
 return !ca1205InBackgroundFlight(b?._ca1205)&&CA1205.base.plane.apply(this,arguments);
};
hammerWeaponTargetable=function(b){return !ca1205Own(b)&&CA1205.base.weapon.apply(this,arguments);};
cycleLock=function(){
 const b=boss;
 if(!ca1205Own(b)||!ca1205CoreOpen(b))return CA1205.base.lock.apply(this,arguments);
 const target=retinaBossTargets(b)[0],targets=_lockTargets;
 // The open-core prompt should pick the core before drifting crates and ships.
 _lockTargets=()=>[target];
 try{return CA1205.base.lock.apply(this,arguments);}
 finally{_lockTargets=targets;}
};
enemyOrdnanceCanIntercept=function(q){return (!q?._ca1205Owner||!!q._ca1208Payload)&&CA1205.base.intercept.apply(this,arguments);};
hammerLaserDraw=function(q){
 if(q._ca1216Cannon==null)return CA1205.base.laserDraw.apply(this,arguments);
 ca1205Atlas(q._ca1223Rage?'rage_cannon_blast':'cannon_blast',q._ca1216Cannon,q.x,q.y);
};
drawCombatFinalProjectile=function(q){
 if(q?._ca1208Payload)return ca1208DrawRound(q);
 if(q?._ca1212Laser!=null){
  ca1205Atlas('unarmed_laser',q._ca1212Laser*4+((q._ph+Math.floor(efxClock*20))&3),q.x,q.y);
  return true;
 }
 const phase=((q?._ph||0)+Math.floor(efxClock*18))&3;
 if(q?._ca1210Tracer!=null&&ca1205Atlas('strike_aim_tracer',q._ca1210Tracer*4+phase,q.x,q.y))return true;
 if(q?._ca1206Tracer!=null&&ca1205Atlas('rotary_actor_tracer',q._ca1206Tracer*4+phase,q.x,q.y))return true;
 if(q?._ca1205Wave!=null){
  ca1205Atlas('chromium_waveball',q._ca1205Wave*8+[2,3,4,5,4,3][Math.floor(q.t*12)%6],q.x,q.y);return true;
 }
 if(q?._ca1205Tracer!=null&&ca1205Atlas('rotary_round',q._ca1205Tracer*4+phase,q.x,q.y))return true;
 return CA1205.base.round.apply(this,arguments);
};
drawBG=function(){
 const r=CA1205.base.scenery.apply(this,arguments),b=boss;
 if(state!==GS.PLAY||!ca1205Own(b)||b.dead)return r;
 const Q=b._ca1205;
 if(Q.transform==='chromium'){
  const last=Q.assembly.channels.at(-1);
  const pulse=last&&Q.timer-last.at<.09?.09:0;
  const fade=clamp(Math.min(Q.timer/.93,(CA1205_ACT.end-Q.timer)/1.00)-pulse,0,1);
  const frame=Math.round(fade*10);
  if(frame)ca1205ChromiumVeil(frame-1);
 }
 if(Q.hover&&Q.hover.phase.startsWith('blast')){
  const frame=Q.hover.phase==='blast'?3:2;
  ca1205ChromiumVeil(frame);
 }
 if(Q.regularAttack?.kind==='twin'){
  const frame=ca1215TwinVeilFrame(Q.regularAttack);
  if(frame>=0)ca1205ChromiumVeil(frame);
 }
 if(Q.transform==='rage')
  cf50DimDraw(Math.round(15*clamp((Q.timer-.55)/6.05,0,1)));
 return r;
};
drawWorld=function(){
 const r=CA1205.base.world.apply(this,arguments);
 const Q=boss?._ca1205;
 if(state===GS.PLAY&&!boss?.dead){
  if(Q?.transform==='chromium')ca1205ActivationDialogue(boss);
  if(Q?.transform==='rage'&&Q.timer>=.56&&Q.timer<2.61){
   const w=VW*.90,h=94,full=C45_LINE_STOP.join(' ');
   const shown=full.slice(0,Math.floor((Q.timer-.56)*43));
   dlgBox({who:'CHRONOS',full,shown,forceShown:true,portraitKey:'c112_chronos_stern',
    pw:w,ph:h,fixedHeight:true,x:(VW-w)/2,y:VH-h-12,maxBottom:VH-8});
  }
 }
 return r;
};
setState=function(next){
 if(next!==GS.PLAY&&boss?._ca1205?.transform==='chromium')
  for(const cue of Object.values(CA1205_ACT_VOICE))Snd.stopCue(cue);
 return CA1205.base.state.apply(this,arguments);
};
bossHealthFraction=function(b){
 if(!ca1205Own(b)||b._ca1205.form==='rage')return CA1205.base.health.apply(this,arguments);
 const Q=b._ca1205;
 if(b._hammer.chainDestroyed)return clamp(b.hp/(b.maxhp*CA1205_GATE.chromium),0,1);
 if(Q.transform==='chromium')return clamp((Q.timer-CA1205_ACT.assemble)/(CA1205_ACT.drop-CA1205_ACT.assemble),0,1);
 if(Q.entry||Q.transform==='gun')return 0;
 const floor=CA1205_GATE.chromium;
 return clamp((b.hp/b.maxhp-floor)/(1-floor),0,1);
};
eh7Theme=function(b){
 if(ca1205Own(b))return b._ca1205.form==='rage'?'cf50_rage':b._hammer.chainDestroyed?'stage_05':CA1205_CHROMIUM_HUD;
 return CA1205.base.theme.apply(this,arguments);
};
eh7Paint=function(frame,x,y,frac,shield){
 const b=boss;
 if(!ca1205Own(b)||frame.hpTint!=='#2485ff'||!frame.stackedHP)
  return CA1205.base.paint.apply(this,arguments);
 ctx.save();ctx.imageSmoothingEnabled=false;
 ctx.drawImage(frame.canvas,x,y);
 eh7Meter(frame,frame.hp,frame.def.hp,1,x,y);
 const Q=b._ca1205,R=Q.repair,healing=R&&!R.stunned&&R.age>=CA1212_HEAL_AT&&R.age<CA1205_REPAIR_END;
 // HC1209b (Mike): the chromium bar is one solid bright blue that glows. The old
 // ca1205_repair_hud strip painted it in two blues (dark and light bands).
 const blue=xartPalette('bmbar_fill_solid',frame.hpTint);
 eh7Meter(frame,frame.hp,frame.def.hp,frac,x,y,blue);
 if(blue&&frac>0){
  const t=healing?(R.age-CA1212_HEAL_AT)*7:(Q.lightClock||0)*3.2;
  ctx.globalCompositeOperation='lighter';
  ctx.globalAlpha=(healing?.30:.16)+(healing?.22:.14)*(.5+.5*Math.sin(t*Math.PI*2/3.2));
  eh7Meter(frame,frame.hp,frame.def.hp,frac,x,y,blue);
  ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;
 }
 if(frame.shield)eh7Meter(frame,frame.shield,frame.def.shield,shield,x,y);
 ctx.restore();
};
const ca1221Badges=['bmfx_badge_green','bmfx_badge_yellow','bmfx_badge_red'];
stageLoadBegin=function(n,keys){
 if(n!==5)return CA1205.base.load.apply(this,arguments);
 l5PrepareFlightArt();ca1221PrepareArt();
 Snd.prepare([...CA1205_CUES,...Object.values(CA1205_ACT_VOICE)]);l23FovWarm();
 return CA1205.base.load.call(this,n,[...(keys||[]),...ca1221Badges,...Object.keys(CA1205_ART).map(k=>'ca1205_'+k),
  'micon_chaingun_1','boss_shoot_prompt',...Array.from({length:8},(_,i)=>'c42_bolt_'+i)]);
};
const ca1221StageReady=stageLoadReady,ca1221HudFrames=new WeakSet();
stageLoadReady=function(n=run.stage){
 const ready=ca1221StageReady.apply(this,arguments);
 if(!ready||n!==5||state===GS.PLAY)return ready;
 for(const key of ca1221Badges)XART.rdy(key);
 if(typeof createImageBitmap!=='function')return ready;
 for(const theme of [CA1205_CHROMIUM_HUD,'stage_05','cf50_rage']){
  const hud=eh7Frame(theme,'boss',VW-44);
  if(!hud||ca1221HudFrames.has(hud))continue;
  ca1221HudFrames.add(hud);
  createImageBitmap(hud.canvas).then(image=>{hud.canvas=image;}).catch(()=>{});
  const d=hud.def;
  createImageBitmap(hud.source,d.litX,d.hp[1],4,d.hp[3]).then(image=>{hud.hpInk=image;}).catch(()=>{});
 }
 return ready;
};
