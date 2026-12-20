"use strict";
/* Stage3 Rime Wall: cold weapons, permanent shoulder emitters and a critical core.
   Frost Cruiser shares the new charge art; its encounter remains independently owned. */
const RD19={events:[],draws:{},sfxLast:{},base:{book:er26Book,set:er26Set,combat:er26Combat,tick:er26Tick,
 at:mr27At,hull:mr27HullAt,damage:mr27Damage,mount:shipBossMount,slug:sa14Slug,targets:retinaBossTargets,
 charge:sa14ChargeFx,draw:mr27Draw,bullets:drawBullets,projectile:er26ProjectileDraw,
 groundDraw:groundTargetingDraw,groundHit:groundTargetingStrikePlayers,contact:target17BossContact,
 canIntercept:enemyOrdnanceCanIntercept,proof:enemyDefensiveProof,
 load:stageLoadBegin,begin:beginStage},cfg:[
 {warm:1.65,beam:1.20,mortar:1.90,ram:1.55,dash:.68,back:.92,waves:1,gap:.72,fall:1.50,radius:20,recover:.92},
 {warm:1.40,beam:1.35,mortar:1.65,ram:1.25,dash:.56,back:.82,waves:2,gap:.65,fall:1.35,radius:21,recover:.70},
 {warm:1.18,beam:1.50,mortar:1.40,ram:1.08,dash:.47,back:.74,waves:3,gap:.56,fall:1.20,radius:23,recover:.55},
 {warm:1.02,beam:1.60,mortar:1.20,ram:.96,dash:.40,back:.66,waves:4,gap:.48,fall:1.10,radius:24,recover:.44},
 {warm:.95,beam:1.68,mortar:1.12,ram:.90,dash:.38,back:.62,waves:4,gap:.44,fall:1.05,radius:24,recover:.40}]};
// High-impact authored studio Cryo Spear sound cues (replaces harsh tinny synth beeps; ElevenLabs-ready drop-in slots!)
const RD19_SFX_BANK={
 beam:{key:'rd19_sfx_beam',uri:'assets/game/shared/audio/sounds/arc_cryo_beam_0923.mp3',gain:.56,min:.25},
 charge:{key:'rd19_sfx_charge',uri:'assets/game/shared/audio/sounds/arc_warship_core_charge_0923.mp3',gain:.50,min:.40},
 cannon:{key:'rd19_sfx_cannon',uri:'assets/game/shared/audio/sounds/enemy_ice_bolt.mp3',gain:.40,min:.07},
 heavy:{key:'rd19_sfx_heavy',uri:'assets/game/shared/audio/sounds/enemy_rail_cannon.mp3',gain:.46,min:.10},
 orb:{key:'rd19_sfx_orb',uri:'assets/game/shared/audio/sounds/arc_cryo_orb_0923.mp3',gain:.48,min:.18},
 shatter:{key:'rd19_sfx_shatter',uri:'assets/game/shared/audio/sounds/explosion_ice_burst.mp3',gain:.54,min:.16},
 shieldBreak:{key:'rd19_sfx_shield_break',uri:'assets/game/shared/audio/sounds/cf_shield_destroy_0920.mp3',gain:.62,min:.25},
 subzero:{key:'rd19_sfx_subzero',uri:'assets/game/shared/audio/sfx_0927/ice.mp3',gain:.60,min:.30},
 deflect:{key:'rd19_sfx_deflect',uri:'assets/game/shared/audio/chip_1011/chip_shieldDeflect.mp3',gain:.34,min:.14}
};
for(const spec of Object.values(RD19_SFX_BANK)){
 if(typeof BOFA!=='undefined'&&BOFA&&BOFA.sfx)BOFA.sfx[spec.key]=spec.uri;
 if(typeof Snd!=='undefined'&&Snd&&Snd.reg)try{Snd.reg(spec.key,spec.uri);}catch(_r){}
}
function rd19Sfx(role){
 const spec=RD19_SFX_BANK[role];if(!spec)return;
 const now=performance.now()/1000;
 if(now-(RD19.sfxLast[role]||0)<spec.min)return;
 RD19.sfxLast[role]=now;
 if(typeof Snd!=='undefined'&&Snd&&Snd.play){try{Snd.play(spec.key,spec.gain);return;}catch(_p){}}
 if(role==='beam')Audio.SFX.bossfireCryospear?.();
 else if(role==='charge')Audio.SFX.bossWeaponCharge?.();
 else if(role==='shieldBreak')Audio.SFX.shieldBreak?.();
 else if(role==='shatter'||role==='subzero')Audio.SFX.expIce?.();
}
// NEVER allow ANY laser beam or Ice Laser Cannon bolt in this match to be shot down or intercepted!
enemyOrdnanceCanIntercept=function(q){
 if(q&&(q._rd19LaserBolt||q._i31Kind==='rime_ice_laser_bolt'||q._beam))return false;
 return RD19.base.canIntercept.apply(this,arguments);
};
enemyDefensiveProof=function(q){
 if(q&&(q._rd19LaserBolt||q._i31Kind==='rime_ice_laser_bolt'||q._beam))return true;
 return RD19.base.proof.apply(this,arguments);
};
const RD19_TRIO_SEQ=[1,3,2,1,2,3,3,1,2,3,2,1,2,1,3,2,3,1];
const RD19_TRIO_SLOTS={1:'INNER_L',2:'C',3:'INNER_R'};
for(const bank of Object.values(RD19_ART.banks))for(const a of bank)XART._src[a.key]=a.path;
XART._src[RD19_ART.bullet.key]=RD19_ART.bullet.path;
function rd19Owns(b){return run.stage===3&&b?._ship==='cryospear';}
function rd19Ice(b){return run.stage===3&&['cryospear','frostcruiser'].includes(b?._ship);}
function rd19Cfg(){return RD19.cfg[target17Rank()];}
function rd19Log(event,b,data={}){RD19.events.push({event,ship:b?._ship,...data});if(RD19.events.length>200)RD19.events.shift();}
function rd19State(b){return b._rd19||(b._rd19={age:0,exposed:false,turn:null,beam:null,serial:0,charge:0,cannonFlashes:{},hugT:0,repulseWarn:0,repulseCd:0});}
function rd19Disarmed(b){return rd19Owns(b)&&!!b._mr27?.parts.length&&b._mr27.parts.every(p=>p.dead||p.hp<=0);}
function rd19Ready(){let ready=true;for(const bank of Object.values(RD19_ART.banks))for(const a of bank)if(!XART.rdy(a.key))ready=false;return ready;}
stageLoadBegin=function(n,keys){const extra=n===3?Object.values(RD19_ART.banks).flat().map(a=>a.key):[];
 if(n===3){extra.push(RD19_ART.bullet.key);for(let i=0;i<8;i++)extra.push('l23fx_rime_orb_'+i);
  if(typeof Snd!=='undefined'&&Snd&&Snd.prepare)try{Snd.prepare(Object.values(RD19_SFX_BANK).map(s=>s.key));}catch(_sp){}}
 if(n===3)for(let i=0;i<12;i++)extra.push('l23fx_rime_laser_'+i);
 return RD19.base.load.call(this,n,[...(keys||[]),...extra]);};
beginStage=function(){RD19.events=[];RD19.draws={};return RD19.base.begin.apply(this,arguments);};
function rd19Port(b,side){const r=MR27_ART.rime.cells[0],k=Math.min(b.w/r[2],b.h/r[3]),sx=side<0?201:491;
 const rawX=b.x+(sx-r[0]-r[2]/2)*k,rawY=(b._drawY??b.y)+(184-r[1]-r[3]/2)*k;
 return typeof mr27PivotPt==='function'&&b._bodyRot?mr27PivotPt(b,rawX,rawY):{x:rawX,y:rawY};}
function rd19Loadout(b){
 const parts=b?._mr27?.parts||[];
 const gunsLive=parts.filter(p=>p.id.startsWith('gun')&&!p.dead&&p.hp>0).length;
 const rocketsLive=parts.filter(p=>p.id.startsWith('rocket')&&!p.dead&&p.hp>0).length;
 const destroyed=parts.filter(p=>p.dead||p.hp<=0).length;
 return {gunsLive,rocketsLive,partsLive:gunsLive+rocketsLive,destroyed,disarmed:parts.length>0&&(gunsLive+rocketsLive)===0};
}
function rd19SubZeroProfile(b){
 const L=rd19Loadout(b);
 if(L.disarmed)return 'CORE_MELTDOWN';
 if(L.rocketsLive===0&&L.gunsLive>0)return 'GUNS_OVERCLOCK';
 if(L.gunsLive===0&&L.rocketsLive>0)return 'ROCKET_SALVO';
 return 'FULL_ARSENAL';
}
function rd19ShieldPulseRing(b,count=8,spd=3.45){
 const cy=b._drawY??b.y,C=rd19State(b);
 C.shieldPulseFlash=.28;
 const rotOff=(C.shieldRot||0)+.25;
 for(let i=0;i<count;i++){
  const a=rotOff+i*(TAU/count);
  const px=b.x+Math.cos(a)*b.w*.38,py=cy+Math.sin(a)*b.h*.38;
  const q=eShootT(px,py,a,spd,'mg',{w:10,h:22,silent:true});
  if(q&&!q.dead){
   Object.assign(q,{_boss:true,_noArsenal:true,_weaponProof:false,_shootable:true,hp:1,
    _i31Kind:'frost_needle',_bf22Theme:'i31_hq',_er26Source:b._ship});
  }
 }
 if(typeof spawnShockRing==='function')spawnShockRing(b.x,cy,b.w*.78,'ice');
 rd19Sfx('shatter');
 rd19Log('subzero-shield-pulse',b,{count});
}
shipBossMount=function(b,slot){if(rd19Owns(b)&&/^ICE_SHOULDER_[LR]$/.test(slot))return rd19Port(b,slot.endsWith('L')?-1:1);
 return RD19.base.mount.apply(this,arguments);};
function rd19CoreAt(b,x,y){if(!Number.isFinite(x+y))return false;const p=mr27Shape(b,'core'),u=(x-p.x)/p.w+.5,v=(y-p.y)/p.h+.5;
 if(u<0||u>=1||v<0||v>=1)return false;const m=RD19_ART.coreMask,n=m.n;
 return Math.floor(parseInt(m.rows[Math.floor(v*n)],16)/Math.pow(2,n-1-Math.floor(u*n)))%2===1;}
mr27At=function(b,x,y){if(!rd19Owns(b)||!b._mr27)return RD19.base.at.apply(this,arguments);
 if(b.dead||b.enter||b._noHit)return null;
 // Live weapon assemblies retain their independent routing ahead of the hull.
 const id=RD19.base.at.apply(this,arguments);if(id&&id!=='core')return id;
 // While wing missile racks (rocketL / rocketR) are alive, let upward player shots pass cleanly through
 // the decorative crescent wing blade beneath them so ranged weapons can actually hit & destroy the racks!
 for(const rid of ['rocketL','rocketR']){
  const rp=mr27Part(b,rid);
  if(rp&&!rp.dead){
   const ps=mr27Shape(b,rid);
   if(Math.abs(x-ps.x)<ps.w*.68&&y>ps.y+ps.h*.35&&y<(b._drawY??b.y)+b.h*.58)return null;
  }
 }
 if(rd19CoreAt(b,x,y))return 'core';
 if(rd19Disarmed(b)){const p=mr27Shape(b,'core');
  // An open reactor accepts a shot through the nose conduit. The solid core
  // plate above owns impact; the retired nose must not consume that round.
  if(Math.abs(x-p.x)<p.w*.40&&y>p.y&&y<(b._drawY??b.y)+b.h*.60)return null;
 }return id;};
target17BossContact=function(b,x,y){if(!rd19Owns(b))return RD19.base.contact.apply(this,arguments);
 if(b.dead||b.enter||b._noHit)return false;
 // Projectile access to the open conduit never removes the ramming hull.
 if(RD19.base.hull(b,x,y))return true;
 return b._mr27.parts.some(part=>{if(part.dead)return false;const p=mr27Shape(b,part.id),dx=x-p.x,dy=y-p.y,c=Math.cos(p.rot),s=Math.sin(p.rot);
  return Math.abs(dx*c+dy*s)<p.w*.48&&Math.abs(-dx*s+dy*c)<p.h*.48;});};
mr27Damage=function(b,dmg,x,y){if(!rd19Owns(b)||!b._mr27)return RD19.base.damage.apply(this,arguments);
 const C=rd19State(b);
 // ACTIVE ICE SUB-ZERO SHIELD:
 // - Fire weapons superheat & melt it faster (1.35x bonus on top of 2x Fire Crit!) with blazing red flash & steam.
 // - Kinetic weapons deal 0.62x reduced damage and ricochet counter Frost Needles every 6th hit on Hard/Furious!
 if(C.shieldHp>0){
  const isFire=b._hitFlashColor==='#ff3b30';
  const effDmg=dmg*(isFire?1.35:.62);
  const absorbed=Math.min(C.shieldHp,effDmg);
  C.shieldHp-=absorbed;
  C.shieldFlash=.20;
  C.shieldFlashColor=isFire?'#ff3b30':'#8cf8ff';
  const sx=x??b.x,sy=y??(b._drawY??b.y);
  if(typeof spark==='function'){
   for(let k=0;k<4;k++)spark(sx+(Math.random()-.5)*18,sy+(Math.random()-.5)*18,isFire?(k%2?'#ff3b30':'#ffd89a'):'#8ef8ff',1);
  }
  // Kinetic ricochet counter-shard threat!
  if(!isFire&&target17Rank()>=2){
   C.shieldRicochet=(C.shieldRicochet||0)+1;
   if(C.shieldRicochet>=6&&player&&!player.dead){
    C.shieldRicochet=0;
    const a=Math.atan2(player.y-sy,player.x-sx);
    const rq=eShootT(sx,sy,a,4.3,'mg',{w:10,h:22,silent:true});
    if(rq&&!rq.dead)Object.assign(rq,{_boss:true,_noArsenal:true,_weaponProof:false,_shootable:true,hp:1,_i31Kind:'frost_needle',_bf22Theme:'i31_hq',_er26Source:b._ship});
   }
  }
  if(C.shieldHp<=0){
   C.shieldHp=0;C.shieldBroken=true;C.shieldShatterT=.85;C.shieldFlash=.24;C.shieldNovaT=0;
   shake=Math.max(shake,10);flashScreen=Math.max(flashScreen||0,.35);
   if(typeof spawnShockRing==='function'){spawnShockRing(b.x,b._drawY??b.y,b.w*.85,'ice');spawnShockRing(b.x,b._drawY??b.y,b.w*1.35,'ice');}
   if(typeof particles!=='undefined'&&Array.isArray(particles)){
    const cy=b._drawY??b.y;
    for(let k=0;k<24;k++){
     const a=(k/24)*TAU+(Math.random()-.5)*.2,sp=3.2+Math.random()*6.0;
     particles.push({x:b.x+Math.cos(a)*b.w*.34,y:cy+Math.sin(a)*b.h*.34,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,life:.45+Math.random()*.35,t:0,r:2.6+Math.random()*3.2,color:k%3===0?'#ffffff':(k%3===1?'#7cf8ff':'#2498ff')});
    }
   }
   // Shattering the Sub-Zero Shield grants a real 1.25s stun punish window!
   if(b._er26){C.beam=null;C.slide=null;C.ramArrow=null;er26Set(b,'recover');b._er26.dur=Math.max(b._er26.dur,1.25);}
   if(typeof arcadeBanner==='function')arcadeBanner('SHIELD BROKEN!');
   rd19Sfx('shieldBreak');
   rd19Log('subzero-shield-broken',b,{hp:b.hp,maxhp:b.maxhp});
   const overflow=Math.max(0,effDmg-absorbed);
   return overflow>0?RD19.base.damage.call(this,b,overflow,x,y):0;
  }
  return 0;
 }
 const exposed=rd19Disarmed(b),id=mr27At(b,x,y),part=mr27Part(b,id),hp=part?.hp;
 // PHASE 1 ARMOR LOCK: Cannot damage the ship hull / Core until ALL 4 modular weapons (gunL, gunR, rocketL, rocketR) are destroyed!
 if(!exposed&&(!part||id==='core')){
  const sx=x??b.x,sy=y??(b._drawY??b.y);
  if(typeof spark==='function')for(let k=0;k<3;k++)spark(sx+(Math.random()-.5)*14,sy+(Math.random()-.5)*14,'#a8ecff',1);
  rd19Sfx('deflect');
  const now=typeof stageTimer==='number'?stageTimer:C.age;
  if(!C.armorMsgAt||now-C.armorMsgAt>=1.1){
   C.armorMsgAt=now;
   if(typeof floatText==='function')floatText(b.x,(b._drawY??b.y)-22,'DESTROY WEAPONS FIRST!','#8ef4ff');
  }
  return 0;
 }
 const critical=exposed&&rd19CoreAt(b,x,y);
 // Exposed Black-Ice Core takes crisp 2.5x critical / 1.75x hull damage once shield is cracked for an explosive, snappy finish!
 const mul=critical?2.5:exposed?1.75:1;
 const result=RD19.base.damage.call(this,b,dmg*mul,x,y);
 if(part&&part.hp<hp){part._hitFlashColor=b._hitFlashColor||null;markHit(part,.22);}
 if(critical){rd19Log('critical-core-hit',b,{damage:result});b._rd19Critical=Math.max(b._rd19Critical||0,.15);}
 return result;};
retinaBossTargets=function(b){const a=RD19.base.targets.apply(this,arguments);
 if(!rd19Disarmed(b)||b.dead||b.enter||b._noHit)return a;
 const state=()=>({...mr27Shape(b,'core'),hp:b.hp,dead:b.dead||b.enter||b._noHit||!rd19Disarmed(b)}),p=state();
 return [...a.filter(q=>q!==b),retinaImpactTarget(b,'rd19-core','critical ice reactor',state,p.w,p.h)];};
er26Book=function(b){if(!rd19Owns(b))return RD19.base.book.apply(this,arguments);
 const C=rd19State(b),rank=target17Rank(),furious=rank>=3;
 // PHASE 2: BLACK-ICE SUB-ZERO MODE (ALL 4 modular weapons destroyed -> relentless hull-cannon, pivoting swirl beam, double ram & blizzard vortex!)
 if(C.berserk||rd19Disarmed(b)){
  C.subZeroProfile='BLACK_ICE_SUBZERO';
  return furious?['rd19-swirl-laser','rd19-trio-cannons','rd19-slide-ram','rd19-furious-vortex','rd19-trio-cannons']:['rd19-swirl-laser','rd19-trio-cannons','rd19-slide-ram','rd19-mortars'];
 }
 // PHASE 1: Armed Modular Bastion (smartly skips dead modular attacks!)
 const L=rd19Loadout(b),book=[];
 if(L.gunsLive>0)book.push('sa14-mg');
 book.push(furious?'rd19-swirl-laser':'rd19-lasers');
 if(L.rocketsLive>0)book.push('sa14-rockets');
 book.push('rd19-trio-cannons');
 book.push('rd19-slide-ram');
 book.push('sa14-ice');
 return book;};
er26Set=function(b,mode){const r=RD19.base.set.apply(this,arguments);if(!rd19Owns(b))return r;
 const C=rd19State(b),R=b._er26,c=rd19Cfg();C.beam=null;C.charge=0;C.overdrive=0;C.slide=null;C.ramArrow=null;C.boltFlash=0;C.vortex=null;C.trio=null;
 if(mode==='recover'){
  const rank=target17Rank();
  R.dur=C.berserk?(rank>=3?.32:.42):[0.95,.70,.50,.40,.36][rank];
 }
 if(!mode.startsWith('rd19-'))return r;
 C.turn={serial:++C.serial,from:{x:b.x,y:b.y},aim:{x:player.x,y:player.y},wave:0,shot:0,released:false};
 const swirlActive=C.berserk&&target17Rank()>=3?3.85:3.25;
 R.warm=mode==='rd19-ram'?c.ram:mode==='rd19-mortars'?c.mortar:mode==='rd19-slide-ram'?.48:mode==='rd19-furious-vortex'?.82:mode==='rd19-swirl-laser'?1.18:mode==='rd19-trio-cannons'?.55:c.warm;
 R.live=mode==='rd19-ram'?c.dash+c.back:mode==='rd19-mortars'?(c.waves-1)*c.gap+.5:mode==='rd19-slide-ram'?(C.berserk?8.4:6.6):mode==='rd19-furious-vortex'?3.20:mode==='rd19-swirl-laser'?(swirlActive+.24):mode==='rd19-trio-cannons'?(C.berserk?3.25:3.85):c.beam+.24;
 R.dur=R.warm+R.live;R.warnings=[];b._l23Beam=null;
 if(mode==='rd19-trio-cannons'){
  // Musical 3-cannon Ice Laser pattern: 1-3-2-1-2-3-3-1-2-3-2-1-2-1-3-2-3-1 from INNER_L (1), C (2), INNER_R (3)!
  C.trio={idx:0,shotCd:0,dir:(C.serial%2)?1:-1,fromX:b.x};
  rd19Sfx('charge');
 }
 if(mode==='rd19-furious-vortex'){
  C.vortex={wave:0,shotCd:0,spinDir:(C.serial%2)?1:-1,mortarCd:.65};
  rd19Sfx('charge');
 }
 if(mode==='rd19-slide-ram'){
  const L=camLeftX()+b.w*.42,Rx=camRightX()-b.w*.42;
  C.slide={stage:'prep',st:0,leftX:L,rightX:Rx,shotCd:0,fromX:b.x,fromY:b.y,baseX:b.x,aim:{x:player.x,y:player.y},start:null,to:null,hitRam:false,impacted:false,ramsLeft:C.berserk?2:1};
 }
 if(mode==='rd19-swirl-laser'){
  // PIVOTING SWIRLING CRYO MEGA-LASER + SIMULTANEOUS INNER LASER CANNON BARRAGE (alternating heavy-MG or twin heavy-MG style!)
  // Starts dead-CENTER (Math.PI/2), holds center briefly, then pivots LEFT (+0.92) -> sweeps RIGHT (-0.92) -> returns CENTER!
  const centerAngle=Math.PI/2,leftAngle=Math.PI/2+.92,rightAngle=Math.PI/2-.92;
  const cannonStyle=(C.serial%2===0)?'twin':'alternate';
  C.beam={family:'rime',swirl:true,slots:['C'],angles:[centerAngle],baseAngles:[centerAngle],baseAngle:centerAngle,
   startAngle:centerAngle,leftAngle,rightAngle,endAngle:rightAngle,sweepDir:1,cannonStyle,cannonCd:.22,cannonStep:0,
   t:0,warm:R.warm,active:swirlActive,retract:.24,width:44,released:false};
  rd19Sfx('charge');
 }
 if(mode==='rd19-lasers'){
  const p=shipBossMount(b,'C');
  const raw=Math.atan2(player.y-p.y,player.x-p.x)-Math.PI/2;
  const startOff=clamp(Math.atan2(Math.sin(raw),Math.cos(raw)),-.24,.24);
  const sweepDir=startOff>=0?-1:1;
  C.beam={family:'rime',swirl:false,slots:['C'],angles:[Math.PI/2+startOff],baseAngles:[Math.PI/2+startOff],baseAngle:Math.PI/2+startOff,sweepDir,
   sweepSpan:target17Rank()>=2?(C.berserk?.48:.44):.30,
   t:0,warm:R.warm,active:c.beam,retract:.24,width:target17Rank()>1?36:32,released:false};
  rd19Sfx('charge');
 }rd19Log('attack',b,{mode,warm:R.warm,exposed:C.exposed,berserk:!!C.berserk,blackIce:!!C.blackIce});return r;};
function rd19BeamHit(b,B){const len=Math.max(VW,VH)*1.25;
 for(const seat of seatList())withSeat(seat,()=>{
  if(player.dead||player.invuln>0||player.roll||player.somer||player._chgDash)return;
  const half=B.width*(B.swirl?.34:.32)+(player._hx||9)*.55;
  for(let i=0;i<B.slots.length;i++){const p=shipBossMount(b,B.slots[i]),a=B.angles[i],dx=Math.cos(a),dy=Math.sin(a),x=player.x-p.x,y=player.y-p.y;
   if(x*dx+y*dy>=0&&x*dx+y*dy<=len&&Math.abs(x*dy-y*dx)<half){playerHit(B.swirl?'Cryo swirling mega-laser':'Rime cannon laser');break;}}
 });}
function rd19FireIceBolt(b,angle=Math.PI/2,spd=null,slot='C'){
 const C=rd19State(b),p=shipBossMount(b,slot);
 const s=spd||(5.5+target17Rank()*.55);
 const q=eShootT(p.x,p.y,angle,s,'mg',{w:18,h:54,silent:true});
 if(q&&!q.dead){
  // Strictly UNSHOOTABLE / UNINTERCEPTABLE Ice Laser Cannon bolt!
  Object.assign(q,{_boss:true,_noArsenal:true,_weaponProof:true,_shootable:false,_beam:true,_s3kOriginalProof:true,_rd19LaserBolt:true,
   _i31Kind:'rime_ice_laser_bolt',_bf22Theme:'i31_hq',_er26Source:b._ship});
  delete q.hp;
 }
 if(!C.cannonFlashes)C.cannonFlashes={};
 C.cannonFlashes[slot]={t:.15,ang:angle};
 C.boltFlash=.15;C.boltAng=angle;
 rd19Sfx(slot==='C'?'heavy':'cannon');
 if(typeof spark==='function')for(let k=0;k<3;k++)spark(p.x+(Math.random()-.5)*12,p.y+4,'#7cf8ff',1);
 b._er26.shots++;
 return q;
}
function rd19TrioCannons(b,dt){
 // Musical 3-cannon rhythmic Ice Laser Cannon barrage: 1-3-2-1-2-3-3-1-2-3-2-1-2-1-3-2-3-1!
 // 1 = INNER_L, 2 = Center Cannon C, 3 = INNER_R (all permanent hull cannons -> fires in Phase 1 AND Black-Ice Sub-Zero!)
 const C=rd19State(b),R=b._er26,TR=C.trio,rank=target17Rank();
 if(!TR){er26Set(b,'recover');return;}
 const span=92,speed=C.berserk?2.35:1.75;
 b.x=clamp(TR.fromX+Math.sin(R.t*speed*TR.dir)*span,camLeftX()+b.w*.43,camRightX()-b.w*.43);
 b.y+=clamp(R.home-b.y,-85*dt,85*dt);b._drawY=b.y;
 if(R.t<R.warm){
  C.charge=clamp(R.t/Math.max(.05,R.warm),0,1);
  combatWarningTick(b,'rime-trio-'+C.turn.serial,R.t,R.warm);
  return;
 }
 C.charge=.78;
 TR.shotCd-=dt;
 const gap=C.berserk?(rank>=3?.14:.17):(rank>=3?.18:.22);
 if(TR.idx<RD19_TRIO_SEQ.length&&TR.shotCd<=0){
  const num=RD19_TRIO_SEQ[TR.idx++];
  const slot=RD19_TRIO_SLOTS[num]||'C';
  // Slight directional aim bias toward player lane while staying clean & weaveable
  const p=shipBossMount(b,slot);
  const raw=player&&!player.dead?Math.atan2(player.y-p.y,player.x-p.x)-Math.PI/2:0;
  const aimOff=clamp(Math.atan2(Math.sin(raw),Math.cos(raw)),-.18,.18)*(num===2?.55:.28);
  rd19FireIceBolt(b,Math.PI/2+aimOff,5.7+rank*.42+(C.berserk?.45:0),slot);
  TR.shotCd=gap;
  rd19Log('trio-ice-cannon',b,{step:TR.idx,cannon:num,slot});
 }
}
function rd19SlideRam(b,dt){
 const C=rd19State(b),R=b._er26,S=C.slide,rank=target17Rank();
 if(!S){er26Set(b,'recover');return;}
 S.st+=dt;C.ramArrow=null;
 const ease=u=>{u=clamp(u,0,1);return u*u*(3-2*u);};
 const bMul=C.berserk?.84:1;
 // Evenly spaced ice-infused laser bolt cadence so players weave right in between every vertical laser shot!
 const slideDur=(rank>=3?1.52:rank>=2?1.66:1.82)*bMul;
 const boltGap=(rank>=3?.21:rank>=2?.25:.30)*bMul;
 if(S.stage==='prep'){
  const u=ease(S.st/.48);
  b.x=lerp(S.fromX,S.leftX,u);b.y=lerp(S.fromY,R.home,u);
  C.charge=u*.85;C.overdrive=0;
  if(S.st>=.48){S.stage='slide_right';S.st=0;S.shotCd=.02;rd19Log('slide-right',b);}
 }else if(S.stage==='slide_right'){
  const u=clamp(S.st/slideDur,0,1);
  b.x=lerp(S.leftX,S.rightX,u);b.y=R.home+Math.sin(u*Math.PI)*10;
  C.charge=.82;C.overdrive=0;
  S.shotCd-=dt;
  if(S.shotCd<=0){rd19FireIceBolt(b,Math.PI/2,5.8+rank*.45);S.shotCd=boltGap;}
  if(u>=1){S.stage='turn';S.st=0;}
 }else if(S.stage==='turn'){
  b.x=S.rightX;b.y=R.home;C.charge=.68;
  if(S.st>=.22){S.stage='slide_left';S.st=0;S.shotCd=.02;rd19Log('slide-left',b);}
 }else if(S.stage==='slide_left'){
  const u=clamp(S.st/slideDur,0,1);
  b.x=lerp(S.rightX,S.leftX,u);b.y=R.home+Math.sin(u*Math.PI)*10;
  C.charge=.85;C.overdrive=0;
  S.shotCd-=dt;
  if(S.shotCd<=0){rd19FireIceBolt(b,Math.PI/2,5.8+rank*.45);S.shotCd=boltGap;}
  if(u>=1){
   S.stage='frustrated_windup';S.st=0;S.baseX=b.x;S.aim={x:player.x,y:player.y};
   Audio.SFX.bossWeaponCharge?.();rd19Log('frustrated-ram-windup',b,{ramsLeft:S.ramsLeft});
  }
 }else if(S.stage==='frustrated_windup'){
  const wDur=S.ramsLeft<2&&C.berserk?1.05:1.28,u=clamp(S.st/wDur,0,1);
  if(u<.52){
   S.baseX+=clamp(clamp(player.x,S.leftX,S.rightX)-S.baseX,-165*dt,165*dt);
   S.aim={x:clamp(player.x,camLeftX()+b.w*.35,camRightX()-b.w*.35),y:clamp(player.y,R.home+130,VH-64)};
  }
  const vib=2.4+u*8.2;
  b.x=clamp(S.baseX+Math.sin(S.st*(40+u*46))*vib,camLeftX()+b.w*.38,camRightX()-b.w*.38);
  b.y=R.home+Math.cos(S.st*(34+u*38))*(vib*.45);
  shake=Math.max(shake,1.5+u*4.6);
  C.charge=1;C.overdrive=u;
  if(typeof sa14Rumble==='function')sa14Rumble(b,.30+u*.60,dt);
  combatWarningTick(b,'rime-frust-ram-'+C.turn.serial+'-'+S.ramsLeft,S.st,wDur);
  const ang=Math.atan2(S.aim.y-b.y,S.aim.x-b.x);
  C.ramArrow={x:b.x,y:b.y+b.h*.22,tx:S.aim.x,ty:S.aim.y,angle:ang,u,t:S.st};
  if(u>=1){
   S.stage='ram_charge';S.st=0;S.start={x:S.baseX,y:R.home};S.impacted=false;
   S.to={x:clamp(S.aim.x,camLeftX()+b.w*.36,camRightX()-b.w*.36),y:clamp(S.aim.y-18,R.home+120,VH-b.h*.26)};
   S.hitRam=false;Audio.SFX.chargeDash?.();shake=Math.max(shake,8);rd19Log('frustrated-ram-release',b,{to:S.to,ramsLeft:S.ramsLeft});
  }
 }else if(S.stage==='ram_charge'){
  const dashDur=.52,holdDur=.14,backDur=.68;
  C.overdrive=S.st<dashDur?1:Math.max(0,1-(S.st-dashDur)*2.2);
  C.charge=C.overdrive;
  if(S.st<dashDur){
   const u=ease(S.st/dashDur);
   b.x=lerp(S.start.x,S.to.x,u);b.y=lerp(S.start.y,S.to.y,u);
   if(typeof spark==='function'){
    spark(b.x-b.w*.22,b.y-b.h*.25,'#7ef8ff',2);spark(b.x+b.w*.22,b.y-b.h*.25,'#ffffff',2);
   }
   for(const seat of seatList())withSeat(seat,()=>{
    if(!player.dead&&player.invuln<=0&&Math.abs(player.x-b.x)<b.w*.32&&Math.abs(player.y-b.y)<b.h*.30)playerHit('Rime Wall frustrated ram');
   });
  }else if(S.st<dashDur+holdDur){
   b.x=S.to.x;b.y=S.to.y;
   // Ram Impact 6-way Radial Cryo Shard Shockburst!
   if(!S.impacted){
    S.impacted=true;shake=Math.max(shake,7);
    if(typeof i31ShatterFrostOrb==='function')i31ShatterFrostOrb(b.x,b.y+b.h*.22,6,3.2+rank*.22,.28);
    if(typeof spawnShockRing==='function')spawnShockRing(b.x,b.y+b.h*.15,b.w*.68,'ice');
   }
  }else{
   const u=ease((S.st-dashDur-holdDur)/backDur);
   const homeX=er26Station(b,0);
   b.x=lerp(S.to.x,homeX,u);b.y=lerp(S.to.y,R.home,u);
   if(u>=1){
    S.ramsLeft=(S.ramsLeft||1)-1;
    if(S.ramsLeft>0){
     // Sub-Zero Berserk DOUBLE Frustrated Ram Charge!
     S.stage='frustrated_windup';S.st=0;S.baseX=b.x;S.aim={x:player.x,y:player.y};
     Audio.SFX.bossWeaponCharge?.();rd19Log('berserk-double-ram',b);
    }else{C.overdrive=0;er26Set(b,'recover');}
   }
  }
 }
 b._drawY=b.y;
}
function rd19FuriousVortex(b,dt){
 // FURIOUS-EXCLUSIVE "ABSOLUTE ZERO" SPIRAL BLIZZARD VORTEX:
 // Counter-rotating spiral rings of glowing spinning Blizzard Balls + shoulder mortar drops while Core screams in overdrive!
 const C=rd19State(b),R=b._er26,V=C.vortex;if(!V){er26Set(b,'recover');return;}
 const centerX=er26Station(b,0);
 b.x+=clamp(centerX-b.x,-150*dt,150*dt);b.y+=clamp(R.home-b.y,-110*dt,110*dt);b._drawY=b.y;
 if(R.t<R.warm){
  const u=clamp(R.t/Math.max(.05,R.warm),0,1);
  C.charge=1;C.overdrive=u;
  b.x+=Math.sin(R.t*46)*(1.5+u*4.5);
  shake=Math.max(shake,1.2+u*3.2);
  combatWarningTick(b,'rime-vortex-'+C.turn.serial,R.t,R.warm);
  return;
 }
 C.charge=1;C.overdrive=.85;
 V.shotCd-=dt;
 if(V.wave<5&&V.shotCd<=0){
  const p=shipBossMount(b,'C'),ringN=8,twist=V.wave*.34*V.spinDir;
  const gapIdx=(V.wave*2)%ringN;
  for(let i=0;i<ringN;i++){
   if(i===gapIdx||i===(gapIdx+4)%ringN)continue; // Two clean rotating weave corridors!
   const a=Math.PI/2+(i-ringN/2+.5)*.26+twist*.45;
   if(Math.sin(a)<.22)continue;
   const q=er26Shot(b,p,a,2.95+V.wave*.10,{large:true});
   if(q&&!q.dead){
    q._er26Source=b._ship;q._i31Kind='blizzard_ball';q._bf22Theme='i31_hq';
    q._blizzPhase=i*.7+V.wave;q._er26Draw=56;q.hp=2;
   }
  }
  V.wave++;V.shotCd=.54;shake=Math.max(shake,5);
  rd19Sfx('orb');rd19Log('furious-vortex-ring',b,{wave:V.wave});
 }
 V.mortarCd-=dt;
 if(V.mortarCd<=0&&player&&!player.dead){
  const c=rd19Cfg(),side=(V.wave%2)?1:-1;
  const q=groundTargetingSpawn({kind:'glacial',owner:b,track:false,lane:false,
   x:clamp(player.x,camLeftX()+c.radius+16,camRightX()-c.radius-16),
   y:clamp(player.y,PLAY.y+100,VH-44),warn:c.fall+.12,active:.52,radius:c.radius,size:c.radius*2,
   sound:'iceOrbImpact',shake:4,targetSeat:0});
  Object.assign(q,{_rd19Mortar:true,_late27:true,side,launch:{...rd19Port(b,side)},serial:++C.serial});
  rd19Sfx('orb');V.mortarCd=1.05;
 }
}
function rd19SwirlLaser(b,dt){
 // FURIOUS SWIRLING CRYO MEGA-LASER: Boss locks center, spins up a glowing frost-vortex muzzle at Center Cannon C,
 // then sweeps a thick double-helix swirling cryo beam across the ENTIRE arena so the player MUST barrel roll or somersault!
 const C=rd19State(b),R=b._er26,T=C.turn,B=C.beam;if(!B){er26Set(b,'recover');return;}
 const centerX=er26Station(b,0);
 B.t=R.t;
 if(R.t<R.warm){
  const u=clamp(R.t/Math.max(.05,R.warm),0,1);
  b.x+=clamp(centerX-b.x,-190*dt,190*dt);b.y+=clamp(R.home-b.y,-110*dt,110*dt);
  b.x+=Math.sin(R.t*(32+u*36))*(1.2+u*4.2);
  b._drawY=b.y;
  C.charge=u;C.overdrive=u*.75;
  B.angles[0]=B.startAngle;
  shake=Math.max(shake,1.0+u*3.2);
  combatWarningTick(b,'rime-swirl-beam-'+T.serial,R.t,R.warm);
 }else{
  b.x+=clamp(centerX-b.x,-140*dt,140*dt);b.y+=clamp(R.home-b.y,-90*dt,90*dt);b._drawY=b.y;
  if(!B.released){
   B.released=true;shake=Math.max(shake,9);
   rd19Sfx('beam');
   rd19Log('swirl-mega-laser',b,{order:'center-left-right-center',cannonStyle:B.cannonStyle});
  }
  const activeT=R.t-R.warm;
  if(activeT<B.active){
   C.charge=1;C.overdrive=.9;
   const u=clamp(activeT/Math.max(.1,B.active),0,1);
   const smooth=v=>{v=clamp(v,0,1);return v*v*(3-2*v);};
   // Leg 0 (0.00..0.16): Ignite straight down CENTER first!
   // Leg 1 (0.16..0.42): Pivot CENTER -> LEFT (+0.92 rad)
   // Leg 2 (0.42..0.84): Sweep LEFT -> RIGHT (-0.92 rad) across the arena
   // Leg 3 (0.84..1.00): Return RIGHT -> CENTER
   const cA=B.startAngle??Math.PI/2,lA=B.leftAngle??(Math.PI/2+.92),rA=B.rightAngle??(Math.PI/2-.92);
   if(u<.16)B.angles[0]=cA;
   else if(u<.42)B.angles[0]=lerp(cA,lA,smooth((u-.16)/.26));
   else if(u<.84)B.angles[0]=lerp(lA,rA,smooth((u-.42)/.42));
   else B.angles[0]=lerp(rA,cA,smooth((u-.84)/.16));
   shake=Math.max(shake,2.8);
   // SIMULTANEOUS FLANKING INNER LASER CANNON BARRAGE while pivoting the Giant Swirling Mega-Laser!
   // Alternates between rapid alternating heavy-MG style (INNER_L <-> INNER_R) and twin heavy-MG style (INNER_L + INNER_R)!
   B.cannonCd=(B.cannonCd??.22)-dt;
   if(B.cannonCd<=0){
    const boltSpd=5.4+target17Rank()*.45+(C.berserk?.45:0);
    const hullHead=Math.PI/2+(b._bodyRot||0);
    if(B.cannonStyle==='twin'){
     rd19FireIceBolt(b,hullHead-.16,boltSpd,'INNER_L');
     rd19FireIceBolt(b,hullHead+.16,boltSpd,'INNER_R');
     B.cannonCd=C.berserk?.28:.34;
    }else{
     const slot=(B.cannonStep++%2===0)?'INNER_L':'INNER_R';
     const spread=(slot==='INNER_L'?-1:1)*.14;
     rd19FireIceBolt(b,hullHead+spread,boltSpd,slot);
     B.cannonCd=C.berserk?.15:.19;
    }
   }
   if(typeof spark==='function'&&Math.random()<.55){
    const nose=shipBossMount(b,'C'),a=B.angles[0];
    spark(nose.x+Math.cos(a)*28+(Math.random()-.5)*22,nose.y+Math.sin(a)*28+(Math.random()-.5)*22,Math.random()<.5?'#ffffff':'#6cf8ff',1);
   }
   rd19BeamHit(b,B);
  }else{
   C.charge=Math.max(0,1-(activeT-B.active)*4);C.overdrive=0;
  }
 }
}
function rd19Lasers(b,dt){const C=rd19State(b),R=b._er26,T=C.turn,B=C.beam;if(!B)return;
 if(!B.slots.length){er26Set(b,'recover');return;}
 B.t=R.t;C.charge=R.t<R.warm?clamp(R.t/R.warm,0,1):Math.max(0,1-(R.t-R.warm)*1.8);
 if(R.t<R.warm*.55)T.aim={x:player.x,y:player.y};
 if(R.t<R.warm){
  const p=shipBossMount(b,'C');
  const raw=Math.atan2(T.aim.y-p.y,T.aim.x-p.x)-Math.PI/2;
  const clamped=clamp(Math.atan2(Math.sin(raw),Math.cos(raw)),-.26,.26);
  const want=Math.PI/2+clamped;
  B.angles[0]+=Math.atan2(Math.sin(want-B.angles[0]),Math.cos(want-B.angles[0]))*Math.min(1,dt*8);
  B.baseAngle=B.angles[0];
  B.sweepDir=(B.baseAngle>=Math.PI/2)?-1:1;
  combatWarningTick(b,'rime-beam-'+T.serial,R.t,R.warm);
 }else{if(!B.released){B.released=true;shake=Math.max(shake,6);
   rd19Sfx('beam');rd19Log('ice-lasers',b,{slots:['C'],angles:B.angles.slice(),sweep:B.sweepDir});}
  if(R.t<R.warm+B.active){
   const u=clamp((R.t-R.warm)/Math.max(.1,B.active),0,1),ease=u*u*(3-2*u);
   B.angles[0]=clamp(B.baseAngle+B.sweepDir*B.sweepSpan*ease,Math.PI/2-.50,Math.PI/2+.50);
   rd19BeamHit(b,B);
  }
 }}
function rd19Mortars(b){const C=rd19State(b),T=C.turn,c=rd19Cfg(),seats=[];
 for(const seat of seatList())withSeat(seat,()=>{if(!player.dead)seats.push({seat,x:player.x,y:player.y});});if(!seats.length)return;
 for(let i=0;i<2;i++){const side=i?-1:1,target=seats[(T.wave+i)%seats.length],offset=seats.length===1&&i?(T.wave%2?78:-78):0;
  const q=groundTargetingSpawn({kind:'glacial',owner:b,track:false,lane:false,x:clamp(target.x+offset,camLeftX()+c.radius+12,camRightX()-c.radius-12),
   y:clamp(target.y+(i? -22:0),PLAY.y+80,VH-40),warn:c.fall+i*.12,active:.62,radius:c.radius,size:c.radius*2,
   sound:'iceOrbImpact',shake:4,targetSeat:target.seat});
  Object.assign(q,{_rd19Mortar:true,_late27:true,side,launch:{...rd19Port(b,side)},serial:T.serial});
  rd19Log('mortar-launch',b,{side,x:q.x,y:q.y,warn:q.warn,radius:q.radius,source:q.launch});
 }T.wave++;rd19Sfx('orb');}
function rd19Ram(b,dt){const C=rd19State(b),R=b._er26,T=C.turn,c=rd19Cfg();
 C.ramArrow=null;
 if(R.t<R.warm){if(R.t<R.warm*.55)T.aim={x:player.x,y:player.y};
  const u=clamp(R.t/Math.max(.05,R.warm),0,1);
  b.x=clamp(T.from.x+Math.sin(R.t*28)*5*u,camLeftX()+b.w*.45,camRightX()-b.w*.45);
  const ang=Math.atan2(T.aim.y-b.y,T.aim.x-b.x);
  C.ramArrow={x:b.x,y:b.y+b.h*.20,tx:T.aim.x,ty:T.aim.y,angle:ang,u,t:R.t};
  C.charge=u;C.overdrive=u;combatWarningTick(b,'rime-ram-'+T.serial,R.t,R.warm);return;
 }
 if(!T.released){T.released=true;T.start={x:b.x,y:b.y};T.to={x:clamp(T.aim.x,camLeftX()+b.w*.40,camRightX()-b.w*.40),y:clamp(T.aim.y-24,R.home+65,VH-b.h*.28)};
  rd19Log('ram-release',b,{from:T.start,to:T.to});Audio.SFX.chargeDash?.();shake=Math.max(shake,6);}
 const t=R.t-R.warm,ease=u=>{u=clamp(u,0,1);return u*u*(3-2*u);};C.charge=Math.max(0,1-t*2);C.overdrive=C.charge;
 if(t<c.dash){const u=ease(t/c.dash);b.x=lerp(T.start.x,T.to.x,u);b.y=lerp(T.start.y,T.to.y,u);}
 else{const u=ease((t-c.dash)/c.back),home=clamp(er26Station(b,0)+(T.serial%2?30:-30),camLeftX()+b.w*.45,camRightX()-b.w*.45);
  b.x=lerp(T.to.x,home,u);b.y=lerp(T.to.y,R.home,u);}}
er26Combat=function(b,dt){if(!rd19Owns(b)||!b._er26.mode.startsWith('rd19-'))return RD19.base.combat.apply(this,arguments);
 const C=rd19State(b),R=b._er26,T=C.turn,c=rd19Cfg();if(!T){er26Set(b,'recover');return;}
 R.warnings=[];
 if(R.mode==='rd19-trio-cannons'){rd19TrioCannons(b,dt);b._sa14.glow=C.charge;return true;}
 if(R.mode==='rd19-swirl-laser'){rd19SwirlLaser(b,dt);b._sa14.glow=C.charge;return true;}
 if(R.mode==='rd19-furious-vortex'){rd19FuriousVortex(b,dt);b._sa14.glow=C.charge;return true;}
 if(R.mode==='rd19-slide-ram'){rd19SlideRam(b,dt);b._sa14.glow=C.charge;return true;}
 if(R.mode==='rd19-ram')rd19Ram(b,dt);
 else{const span=R.mode==='rd19-lasers'?105:(C.exposed?40:22),speed=R.mode==='rd19-lasers'?1.95:(C.exposed?2.5:1.3);
  b.x=clamp(T.from.x+Math.sin(R.t*speed)*span,camLeftX()+b.w*.43,camRightX()-b.w*.43);b.y+=clamp(R.home-b.y,-80*dt,80*dt);b._drawY=b.y;
  if(R.mode==='rd19-lasers')rd19Lasers(b,dt);
  else{C.charge=R.t<R.warm?clamp(R.t/R.warm,0,1):Math.max(.12,1-(R.t-R.warm)*.6);
   if(R.t<R.warm){combatWarningTick(b,'rime-mortar-'+T.serial,R.t,R.warm);
    for(const side of [-1,1]){const p=rd19Port(b,side);R.warnings.push({...p,angle:-Math.PI/2,width:22,progress:R.t/R.warm});}}
   else{T.shot-=dt;if(T.wave<c.waves&&T.shot<=0){rd19Mortars(b);T.shot=c.gap;}}
  }}b._drawY=b.y;b._sa14.glow=C.charge;return true;};
er26Tick=function(b,dt){if(!rd19Owns(b))return RD19.base.tick.apply(this,arguments);
 mr27Init(b);const C=rd19State(b),R=b._er26;C.age+=dt;C.boltFlash=Math.max(0,(C.boltFlash||0)-dt);b._rd19Critical=Math.max(0,(b._rd19Critical||0)-dt);
 C.shieldFlash=Math.max(0,(C.shieldFlash||0)-dt);
 C.shieldPulseFlash=Math.max(0,(C.shieldPulseFlash||0)-dt);
 C.shieldShatterT=Math.max(0,(C.shieldShatterT||0)-dt);
 C.subZeroPowerT=Math.max(0,(C.subZeroPowerT||0)-dt);
 C.repulseCd=Math.max(0,(C.repulseCd||0)-dt);
 if(C.cannonFlashes)for(const k of Object.keys(C.cannonFlashes)){
  C.cannonFlashes[k].t-=dt;if(C.cannonFlashes[k].t<=0)delete C.cannonFlashes[k];
 }
 // ANTI-CHEESE POINT-BLANK CRYO VENT REPULSOR: prevents walking up and holding Flamethrower on his nose!
 if(!b.dead&&!b.enter&&player&&!player.dead&&C.repulseCd<=0){
  const cy=b._drawY??b.y,dClose=Math.hypot(player.x-b.x,player.y-cy);
  const hugging=dClose<b.h*.78&&!player.roll&&!player.somer;
  if(hugging){
   C.hugT=(C.hugT||0)+dt;
   C.repulseWarn=clamp((C.hugT-.35)/.50,0,1);
   if(C.hugT>=.85){
    C.hugT=0;C.repulseWarn=0;C.repulseCd=2.4;
    // Physically shove player back + shockwave + 6 close-range Frost Needles!
    const pushAng=Math.atan2(Math.max(25,player.y-cy),player.x-b.x);
    player.x=clamp(player.x+Math.cos(pushAng)*64,camLeftX()+26,camRightX()-26);
    player.y=clamp(player.y+Math.max(92,Math.sin(pushAng)*115),PLAY.y+40,VH-38);
    if(player.invuln<=0&&!player.roll&&!player.somer)playerHit('Cryo vent repulsor');
    if(typeof spawnShockRing==='function')spawnShockRing(b.x,cy+b.h*.22,b.w*.88,'ice');
    rd19ShieldPulseRing(b,6,4.0);
    rd19Sfx('shatter');shake=Math.max(shake,8);
    if(typeof floatText==='function')floatText(b.x,cy+b.h*.35,'CRYO REPULSOR!','#8cf8ff');
    rd19Log('anti-cheese-repulsor',b,{dist:Math.round(dClose)});
   }
  }else{
   C.hugT=Math.max(0,(C.hugT||0)-dt*2.4);
   C.repulseWarn=clamp((C.hugT-.35)/.50,0,1);
  }
 }else{C.hugT=0;C.repulseWarn=0;}
 // PHYSICAL FULL-HULL PIVOT: Cryo Spear rotates his entire armored dreadnought in lockstep with the Swirling Mega-Laser!
 let wantBodyRot=0,rotRate=5.5;
 if(R&&C.beam&&R.mode==='rd19-swirl-laser'){
  wantBodyRot=clamp((C.beam.angles[0]-Math.PI/2)*.92,-.92,.92);
  rotRate=R.t<R.warm?4.8:16;
 }else if(R&&C.beam&&R.mode==='rd19-lasers'){
  wantBodyRot=clamp((C.beam.angles[0]-Math.PI/2)*.50,-.30,.30);
  rotRate=7.5;
 }
 b._bodyRot=(b._bodyRot||0)+(wantBodyRot-(b._bodyRot||0))*Math.min(1,dt*rotRate);
 if(Math.abs(b._bodyRot)<.003&&wantBodyRot===0)b._bodyRot=0;
 // ACTIVE ICE SUB-ZERO SHIELD TICK: rotating barrier + periodic 8-shard Cryo Repulsor Ring + 9.5s Sub-Zero Nova Overload!
 if(C.shieldHp>0&&!b.dead&&!b.enter){
  C.shieldRot=(C.shieldRot||0)+dt*(C.berserk?2.6:2.1);
  C.shieldPulseCd=(C.shieldPulseCd==null?1.45:C.shieldPulseCd-dt);
  if(C.shieldPulseCd<=0){
   rd19ShieldPulseRing(b,target17Rank()>=3?8:6,3.35+target17Rank()*.22);
   C.shieldPulseCd=target17Rank()>=3?1.85:2.35;
  }
  C.shieldNovaT=(C.shieldNovaT||0)+dt;
  if(C.shieldNovaT>=9.5){
   C.shieldNovaT=0;
   rd19ShieldPulseRing(b,12,3.8);
   shake=Math.max(shake,9);
   C.shieldHp=Math.max(C.shieldHp,Math.ceil(C.shieldMax*.45));
   if(typeof arcadeBanner==='function')arcadeBanner('SUB-ZERO NOVA!');
  }
 }
 // PHASE 2 TRIGGER: ONLY when ALL 4 modular weapons (gunL, gunR, rocketL, rocketR) are destroyed!
 // Transforms entire dreadnought into BLACK-ICE SUB-ZERO MODE + raises Active Ice Sub-Zero Shield!
 const furious=target17Rank()>=3;
 if(!C.berserk&&!b.dead&&!b.enter&&rd19Disarmed(b)){
  C.berserk=true;C.blackIce=true;C.exposed=true;C.subZeroProfile='BLACK_ICE_SUBZERO';
  C.furiousStorm=furious;C.subZeroPowerT=1.6;
  b.name='RIME WALL - BLACK-ICE SUB-ZERO';
  C.shieldMax=Math.ceil(b.maxhp*(furious?.16:.13));
  C.shieldHp=C.shieldMax;C.shieldBroken=false;C.shieldRot=0;C.shieldFlash=.28;C.shieldFlashColor='#b8fbff';
  C.shieldPulseCd=1.35;C.shieldNovaT=0;C.shieldRicochet=0;
  C.beam=null;C.slide=null;C.ramArrow=null;groundTargetingCancel(b);
  er26Set(b,'rd19-swirl-laser');
  shake=Math.max(shake,furious?14:10);flashScreen=Math.max(flashScreen||0,furious?.50:.38);
  if(furious&&typeof wfx!=='undefined'&&wfx)wfx.snow=1.0;
  if(typeof spawnShockRing==='function'){spawnShockRing(b.x,b.y,b.w*.85,'ice');spawnShockRing(b.x,b.y,b.w*1.45,'ice');}
  if(typeof arcadeBanner==='function')arcadeBanner('BLACK-ICE SUB-ZERO!');
  rd19Sfx('subzero');
  rd19Log('black-ice-subzero-trigger',b,{hp:b.hp,maxhp:b.maxhp,shield:C.shieldMax});
 }
 // Overlapping Shoulder Mortar pressure below 60% HP (or during GUNS_OVERCLOCK!) during Dual MG or Blizzard Ball volleys
 if(!b.dead&&!b.enter&&(b.hp<=b.maxhp*.60||C.subZeroProfile==='GUNS_OVERCLOCK')&&R&&(R.mode==='sa14-mg'||R.mode==='sa14-ice')&&R.t>=R.warm){
  C.pressMortarCd=(C.pressMortarCd==null?1.25:C.pressMortarCd-dt);
  if(C.pressMortarCd<=0&&player&&!player.dead){
   const rank=target17Rank(),c=rd19Cfg(),side=(C.serial++%2)?1:-1;
   const q=groundTargetingSpawn({kind:'glacial',owner:b,track:false,lane:false,
    x:clamp(player.x,camLeftX()+c.radius+14,camRightX()-c.radius-14),
    y:clamp(player.y,PLAY.y+95,VH-42),warn:c.fall+.15,active:.55,radius:c.radius,size:c.radius*2,
    sound:'iceOrbImpact',shake:4,targetSeat:0});
   Object.assign(q,{_rd19Mortar:true,_late27:true,side,launch:{...rd19Port(b,side)},serial:C.serial});
   rd19Sfx('orb');
   C.pressMortarCd=(C.subZeroProfile==='GUNS_OVERCLOCK'?.72:1)*[3.6,3.0,2.4,1.95,1.8][rank];
  }
 }
 // Berserk overclocked cadence: 1.24x faster boss combat clock during Sub-Zero Berserk!
 const tickDt=(C.berserk&&R&&R.mode!=='rd19-swirl-laser')?dt*1.22:dt;
 const r=RD19.base.tick.call(this,b,tickDt);
 if(b._er26.mode==='recover'){C.charge=Math.max(0,C.charge-dt*4);C.overdrive=0;C.ramArrow=null;b._sa14.glow=C.charge;}
 return r;};
sa14Slug=function(b){const first=eBullets.length,r=RD19.base.slug.apply(this,arguments);
 if(rd19Owns(b))for(const q of eBullets.slice(first))if(q._sa14Slug)q._rd19IceSlug=true;return r;};
function rd19ColdBullet(q){return q._rd19IceSlug||(run.stage===3&&q._coldTracer1002);}
er26ProjectileDraw=function(q){if(!rd19ColdBullet(q))return RD19.base.projectile.apply(this,arguments);
 const key=RD19_ART.bullet.key;if(!XART.rdy(key))return true;const im=XART.get(key),h=25,w=h*im.width/im.height;
 ctx.save();ctx.imageSmoothingEnabled=false;ctx.translate(q.x,q.y);ctx.rotate(Math.atan2(q.vy,q.vx)-Math.PI/2);ctx.drawImage(im,-w/2,-h/2,w,h);ctx.restore();RD19.draws.bullets=(RD19.draws.bullets||0)+1;return true;};
drawBullets=function(){const all=eBullets,own=all.filter(q=>rd19ColdBullet(q)&&!q.dead);eBullets=all.filter(q=>!rd19ColdBullet(q));
 try{RD19.base.bullets.apply(this,arguments);}finally{eBullets=all;}for(const q of own)er26ProjectileDraw(q);};
function rd19Effect(bank,x,y,scale,age,alpha=1){const frames=RD19_ART.banks[bank];if(!frames?.length)return false;
 const a=frames[Math.floor(Math.max(0,age)*18)%frames.length];if(!XART.rdy(a.key))return false;
 ctx.save();ctx.imageSmoothingEnabled=false;ctx.globalAlpha*=alpha;ctx.drawImage(XART.get(a.key),x-a.pivot[0]*scale,y-a.pivot[1]*scale,a.w*scale,a.h*scale);ctx.restore();
 RD19.draws[bank]=(RD19.draws[bank]||0)+1;return true;}
function rd19ChargeDraw(b,p,k,t){
 if(rd19Owns(b)){
  // Cryo Spear uses its synced 16-bit pixel glow on Core + 4 cardinal lights + Shoulder Orbs + Laser Muzzle Starburst;
  // omit the cloudy grey swirl so the crisp pixel-art core & lights stay razor-sharp!
  if(b._er26?.mode==='sa14-ice')rd19Effect('charge',p.x,p.y,.32,t,.28+k*.48);
  return;
 }
 rd19Effect('swirl',p.x,p.y,.58,t,.35+k*.55);
 rd19Effect('charge',p.x,p.y,.31,t,.35+k*.55);
}
sa14ChargeFx=function(b,p,k,t){if(!rd19Ice(b))return RD19.base.charge.apply(this,arguments);
 const core=mr27Shape(b,'core');rd19ChargeDraw(b,core,k,t);};
function rd19DrawRamArrow(A){
 // Uses the game's authored arrow warning FOV assets (nwarn_lane.png + warn_0916/escape_arrow.png) palette-swapped to ICE-COLD!
 if(!A)return;
 const dist=Math.max(130,Math.hypot(A.tx-A.x,A.ty-A.y));
 const u=clamp(A.u,0,1),pulse=.62+.38*Math.sin(A.t*(14+u*20));
 const laneIm=XART.rdy('i31_ice_ram_lane_fov')?XART.get('i31_ice_ram_lane_fov'):null;
 const escIm=XART.rdy('i31_ice_escape_arrow')?XART.get('i31_ice_escape_arrow'):null;
 ctx.save();ctx.translate(A.x,A.y);ctx.rotate(A.angle-Math.PI/2);ctx.imageSmoothingEnabled=false;
 const laneW=Math.round(76+u*18);
 if(laneIm){
  // Authored ice-cold arrow warning FOV corridor stretched cleanly down the ram path
  ctx.globalAlpha=clamp(.46+u*.44,0,.92)*(.80+.20*pulse);
  ctx.drawImage(laneIm,-laneW/2,0,laneW,dist);
  // Animated rising/descending frost-pulse scan band inside the authored ice FOV lane
  const scanY=((A.t*(1.4+u*1.8))%1)*dist,scanH=Math.max(48,dist*.22);
  ctx.save();ctx.beginPath();ctx.rect(-laneW/2,scanY-scanH/2,laneW,scanH);ctx.clip();
  ctx.globalCompositeOperation='lighter';ctx.globalAlpha=clamp(.32+u*.45,0,.85);
  ctx.drawImage(laneIm,-laneW/2,0,laneW,dist);
  ctx.restore();
 }
 // Cascading ice-cold palette-swapped authored escape_arrow chevrons pointing straight down the ram direction!
 if(escIm){
  const arH=32,arW=Math.round(arH*(escIm.naturalWidth||escIm.width)/Math.max(1,escIm.naturalHeight||escIm.height));
  const step=52,count=Math.max(2,Math.floor((dist-24)/step)),flow=(A.t*(3.2+u*4.6))%1;
  for(let i=0;i<count;i++){
   const y=26+(i+flow)*step;if(y>dist-10)continue;
   const fade=Math.sin(clamp(y/dist,0,1)*Math.PI);
   ctx.save();ctx.translate(0,Math.round(y));ctx.rotate(Math.PI/2); // escape_arrow points right -> +90deg points down the lane!
   ctx.globalAlpha=clamp((.55+u*.45)*fade,0,1);
   ctx.drawImage(escIm,-arW/2,-arH/2,arW,arH);
   if(u>.5){ctx.globalCompositeOperation='lighter';ctx.globalAlpha=clamp(u*.55*fade,0,.75);ctx.drawImage(escIm,-arW/2,-arH/2,arW,arH);}
   ctx.restore();
  }
 }
 ctx.restore();
}
function rd19DrawSubZeroShield(b,C){
 if(!C)return;
 const cy=b._drawY??b.y,core=mr27Shape(b,'core');
 const shIm=XART.rdy('i31_rime_subzero_shield')?XART.get('i31_rime_subzero_shield'):null;
 // Shatter ring burst when Ice Sub-Zero Shield breaks!
 if(C.shieldShatterT>0){
  const u=1-clamp(C.shieldShatterT/.85,0,1),sz=Math.max(b.w,b.h)*(1.18+u*.95);
  ctx.save();ctx.translate(b.x,cy);ctx.globalCompositeOperation='lighter';ctx.globalAlpha=clamp((1-u)*.85,0,1);
  if(shIm){
   const fw=Math.floor(shIm.width/4),fh=shIm.height,fi=Math.floor(C.age*20)%4;
   ctx.rotate(C.age*5);ctx.drawImage(shIm,fi*fw,0,fw,fh,-sz/2,-sz/2,sz,sz);
  }
  ctx.restore();
 }
 if(!(C.shieldHp>0))return;
 const ratio=clamp(C.shieldHp/Math.max(1,C.shieldMax),0,1);
 const lowJitter=ratio<.35?(Math.sin(C.age*52)*2.5):0;
 const baseSz=Math.max(b.w,b.h)*1.16+Math.sin(C.age*7)*4;
 ctx.save();ctx.translate(Math.round(b.x+lowJitter),Math.round(cy));ctx.imageSmoothingEnabled=false;
 // 1. Core-powered Sub-Zero radial energy aura linking Center Core -> Shield barrier!
 ctx.save();ctx.globalCompositeOperation='lighter';
 const g=ctx.createRadialGradient(0,(core.y-cy),8,0,0,baseSz*.58);
 g.addColorStop(0,'rgba(220,254,255,'+(.28+.18*Math.sin(C.age*16)).toFixed(2)+')');
 g.addColorStop(.55,'rgba(48,215,255,0.22)');
 g.addColorStop(1,'rgba(12,72,220,0)');
 ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,0,baseSz*.58,0,TAU);ctx.fill();ctx.restore();
 // 2. Primary rotating crystalline Ice Sub-Zero Shield (vivid sapphire-cyan orb effect, clear boss visibility!)
 if(shIm){
  const fw=Math.floor(shIm.width/4),fh=shIm.height,fi=Math.floor(C.age*14)%4;
  ctx.save();ctx.rotate(C.shieldRot||0);ctx.globalAlpha=.68;
  ctx.drawImage(shIm,fi*fw,0,fw,fh,-baseSz/2,-baseSz/2,baseSz,baseSz);
  ctx.restore();
  // Counter-rotating subtle additive inner frost vortex ring!
  ctx.save();ctx.rotate(-(C.shieldRot||0)*1.55);ctx.globalCompositeOperation='lighter';ctx.globalAlpha=.24+.10*Math.sin(C.age*12);
  const inSz=baseSz*.95;
  ctx.drawImage(shIm,((fi+2)%4)*fw,0,fw,fh,-inSz/2,-inSz/2,inSz,inSz);
  ctx.restore();
 }
 // 3. Orbiting glowing crystalline frost-shard motes around the shield perimeter
 ctx.save();ctx.globalCompositeOperation='lighter';
 for(let i=0;i<6;i++){
  const a=(C.shieldRot||0)*1.3+i*(TAU/6),rx=Math.cos(a)*baseSz*.45,ry=Math.sin(a)*baseSz*.45;
  ctx.fillStyle=i%2===0?'#ffffff':'#6ef8ff';
  ctx.beginPath();ctx.moveTo(rx,ry-5);ctx.lineTo(rx+4,ry);ctx.lineTo(rx,ry+5);ctx.lineTo(rx-4,ry);ctx.closePath();ctx.fill();
 }
 ctx.restore();
 // 4. Vivid Shield Hit Flash (blazing fiery crimson on 2x Fire Melt, crisp cyan-white on kinetic / repulsor pulse!)
 if(C.shieldFlash>0||C.shieldPulseFlash>0){
  const isFire=C.shieldFlash>0&&C.shieldFlashColor==='#ff3b30';
  const fk=isFire?clamp(C.shieldFlash/.20,0,1):Math.max(clamp((C.shieldFlash||0)/.18,0,1),clamp((C.shieldPulseFlash||0)/.28,0,1));
  ctx.save();ctx.globalCompositeOperation='lighter';
  if(isFire){
   // Unmistakable blazing red Fire melt flash across the Ice Sub-Zero Shield!
   const fg=ctx.createRadialGradient(0,0,baseSz*.18,0,0,baseSz*.48);
   fg.addColorStop(0,'rgba(255,59,48,'+(fk*.38).toFixed(2)+')');
   fg.addColorStop(.82,'rgba(255,68,36,'+(fk*.68).toFixed(2)+')');
   fg.addColorStop(1,'rgba(255,59,48,0)');
   ctx.fillStyle=fg;ctx.beginPath();ctx.arc(0,0,baseSz*.48,0,TAU);ctx.fill();
   ctx.strokeStyle='rgba(255,75,45,'+(fk*.95).toFixed(2)+')';ctx.lineWidth=7;
   ctx.beginPath();ctx.arc(0,0,baseSz*.44,0,TAU);ctx.stroke();
  }else{
   ctx.globalAlpha=fk*.75;ctx.strokeStyle='#d8feff';ctx.lineWidth=5;
   ctx.beginPath();ctx.arc(0,0,baseSz*.44,0,TAU);ctx.stroke();
  }
  ctx.restore();
 }
 ctx.restore();
 // 5. Compact electric-cyan SUB-ZERO SHIELD gauge cleanly below the hull so player sees 2x Fire melting it!
 const barW=Math.round(b.w*.62),barH=6,bx=Math.round(b.x-barW/2),by=Math.round(cy+b.h*.54);
 ctx.save();
 ctx.fillStyle='rgba(4,16,38,0.84)';ctx.fillRect(bx-1,by-1,barW+2,barH+2);
 ctx.strokeStyle='#7ef8ff';ctx.lineWidth=1;ctx.strokeRect(bx-1.5,by-1.5,barW+3,barH+3);
 const fillW=Math.max(0,Math.round(barW*ratio));
 if(fillW>0){
  const bg=ctx.createLinearGradient(bx,0,bx+barW,0);
  bg.addColorStop(0,'#1a8cff');bg.addColorStop(.55,'#6ef6ff');bg.addColorStop(1,'#ffffff');
  ctx.fillStyle=C.shieldFlash>0&&C.shieldFlashColor&&C.shieldFlashColor!=='#8cf8ff'&&C.shieldFlashColor!=='#b8fbff'?'#ff6a38':bg;
  ctx.fillRect(bx,by,fillW,barH);
 }
 ctx.restore();
}
mr27Draw=function(b){const r=RD19.base.draw.apply(this,arguments);if(!rd19Ice(b)||b.dead||b.enter)return r;
 const C=rd19Owns(b)?rd19State(b):null,R=b._er26;
 if(C?.ramArrow)rd19DrawRamArrow(C.ramArrow);
 if(C?.beam){
  const isSwirl=!!C.beam.swirl;
  const lmz=XART.rdy(isSwirl?'i31_rime_swirl_muzzle':'i31_rime_laser_muzzle')?XART.get(isSwirl?'i31_rime_swirl_muzzle':'i31_rime_laser_muzzle'):null;
  const ibeam=XART.rdy(isSwirl?'i31_rime_swirl_beam':'i31_rime_ice_beam')?XART.get(isSwirl?'i31_rime_swirl_beam':'i31_rime_ice_beam'):null;
  const len=Math.max(VW,VH)*1.25;
  for(let bi=0;bi<C.beam.slots.length;bi++){
   const slot=C.beam.slots[bi],nose=shipBossMount(b,slot),bAng=C.beam.angles[bi]??Math.PI/2,ang=bAng-Math.PI/2;
   const bW=C.beam.width;
   if(!C.beam.released&&C.beam.t<C.beam.warm){
    const u=clamp(C.beam.t/Math.max(.05,C.beam.warm),0,1);
    combatWarningDraw(b,{x:nose.x,y:nose.y,ex:nose.x+Math.cos(bAng)*len,ey:nose.y+Math.sin(bAng)*len,width:bW*(isSwirl?1.5:1.35),progress:u,fieldOnly:true});
    if(lmz){
     const fw=Math.floor(lmz.width/4),fh=lmz.height;
     const fi=isSwirl?(Math.floor(C.age*16)%4):(u<.55?0:(Math.floor(C.age*16)%2));
     const sz=Math.round((isSwirl?46:48)+u*(isSwirl?46:44));
     ctx.save();ctx.translate(nose.x,nose.y);ctx.rotate(isSwirl?C.age*7:ang);ctx.imageSmoothingEnabled=false;
     ctx.globalAlpha=clamp(.52+u*.46,0,1);
     ctx.drawImage(lmz,fi*fw,0,fw,fh,-sz/2,isSwirl?-sz/2:-Math.round(sz*.18),sz,sz);
     ctx.globalCompositeOperation='lighter';ctx.globalAlpha=clamp(.22+u*.30,0,.55);
     ctx.drawImage(lmz,fi*fw,0,fw,fh,-sz/2,isSwirl?-sz/2:-Math.round(sz*.18),sz,sz);
     ctx.restore();
    }
    if(isSwirl){
     // Converging swirling ice rings telegraphing the Furious Swirling Mega-Laser!
     ctx.save();ctx.translate(nose.x,nose.y);ctx.globalCompositeOperation='lighter';
     const rRing=Math.max(10,(1-u)*64+10);
     ctx.strokeStyle='rgba(124,248,255,'+(.35+u*.55).toFixed(2)+')';ctx.lineWidth=3;
     ctx.beginPath();ctx.arc(0,0,rRing,0,TAU);ctx.stroke();
     ctx.restore();
    }
   }else if(C.beam.released&&R.t<R.warm+C.beam.active){
    if(ibeam){
     const bfw=Math.floor(ibeam.width/4),bfh=ibeam.height,bfi=(Math.floor(C.age*(isSwirl?24:20))+bi)%4;
     const drawW=Math.round(bW*(isSwirl?2.55:2.35)),tileH=256,scroll=(C.age*(isSwirl?940:760))%tileH;
     ctx.save();ctx.translate(nose.x,nose.y);ctx.rotate(ang);ctx.imageSmoothingEnabled=false;
     ctx.beginPath();ctx.rect(-drawW,8,drawW*2,len);ctx.clip();
     for(let y=-tileH+scroll;y<len;y+=tileH){ctx.drawImage(ibeam,bfi*bfw,0,bfw,bfh,-drawW/2,Math.round(y),drawW,tileH);}
     ctx.globalCompositeOperation='lighter';ctx.globalAlpha=isSwirl?.46:.34;
     for(let y=-tileH+scroll;y<len;y+=tileH){ctx.drawImage(ibeam,((bfi+2)%4)*bfw,0,bfw,bfh,-drawW/2,Math.round(y),drawW,tileH);}
     // Extra live twisting frost-helix energy ribbon glow on the Swirling Mega-Laser!
     if(isSwirl){
      ctx.strokeStyle='rgba(205,253,255,0.72)';ctx.lineWidth=3;ctx.beginPath();
      for(let y=12;y<len;y+=18){
       const xOff=Math.sin(y*.055-C.age*24)*(drawW*.24);
       if(y===12)ctx.moveTo(xOff,y);else ctx.lineTo(xOff,y);
      }
      ctx.stroke();
     }
     ctx.restore();
    }else{const old=b._l23Beam;b._l23Beam=C.beam;try{l23BossBeamDraw(b);}finally{b._l23Beam=old;}}
    if(lmz){
     const fw=Math.floor(lmz.width/4),fh=lmz.height,bt=R.t-R.warm;
     const fi=isSwirl?(Math.floor(C.age*22)%4):(bt<.07?1:(2+(Math.floor(C.age*20)%2))),sz=isSwirl?96:108;
     ctx.save();ctx.translate(nose.x,nose.y);ctx.rotate(isSwirl?C.age*9.5:ang);ctx.imageSmoothingEnabled=false;
     ctx.drawImage(lmz,fi*fw,0,fw,fh,-sz/2,isSwirl?-sz/2:-Math.round(sz*.15),sz,sz);
     ctx.globalCompositeOperation='lighter';ctx.globalAlpha=isSwirl?.32:.46;
     ctx.drawImage(lmz,fi*fw,0,fw,fh,-sz/2,isSwirl?-sz/2:-Math.round(sz*.15),sz,sz);
     ctx.restore();
    }
   }
  }
 }
 // Center-Core Powered ICE SUB-ZERO SHIELD & Shatter FX!
 if(C)rd19DrawSubZeroShield(b,C);
 // Furious "ABSOLUTE ZERO" screen-edge icy whiteout storm frame & howling diagonal sleet!
 if(C?.furiousStorm&&!b.dead){
  const L=camLeftX(),W=viewW(),pulse=.5+.5*Math.sin(C.age*8);
  ctx.save();ctx.globalCompositeOperation='lighter';
  const gl=ctx.createLinearGradient(L,0,L+42,0);gl.addColorStop(0,'rgba(72,225,255,'+(.22+pulse*.14).toFixed(2)+')');gl.addColorStop(1,'rgba(72,225,255,0)');
  ctx.fillStyle=gl;ctx.fillRect(L,PLAY.y,42,PLAY.h);
  const gr=ctx.createLinearGradient(L+W,0,L+W-42,0);gr.addColorStop(0,'rgba(72,225,255,'+(.22+pulse*.14).toFixed(2)+')');gr.addColorStop(1,'rgba(72,225,255,0)');
  ctx.fillStyle=gr;ctx.fillRect(L+W-42,PLAY.y,42,PLAY.h);
  // Howling diagonal Furious blizzard wind streaks!
  ctx.strokeStyle='rgba(190,248,255,0.28)';ctx.lineWidth=1.5;ctx.beginPath();
  for(let s=0;s<14;s++){
   const sx=L+((s*97+C.age*520)%W),sy=PLAY.y+((s*67+C.age*760)%PLAY.h);
   ctx.moveTo(sx,sy);ctx.lineTo(sx-26,sy+38);
  }
  ctx.stroke();ctx.restore();
 }
 // Anti-Cheese Ventral Cryo Repulsor telegraph glow when player hugs too close!
 if(C&&C.repulseWarn>0){
  const cy=b._drawY??b.y,rw=C.repulseWarn;
  ctx.save();ctx.globalCompositeOperation='lighter';
  const rr=b.w*(.32+rw*.34);
  const gr=ctx.createRadialGradient(b.x,cy+b.h*.22,6,b.x,cy+b.h*.22,rr);
  gr.addColorStop(0,'rgba(255,255,255,'+(rw*.75).toFixed(2)+')');
  gr.addColorStop(.6,'rgba(80,245,255,'+(rw*.50).toFixed(2)+')');
  gr.addColorStop(1,'rgba(30,120,255,0)');
  ctx.fillStyle=gr;ctx.beginPath();ctx.arc(b.x,cy+b.h*.22,rr,0,TAU);ctx.fill();
  ctx.restore();
 }
 // Crisp anchored laser muzzle flashes on ALL 3 hull cannons (INNER_L, Center C, INNER_R) during Trio & Pivoting Barrage!
 if(C&&C.cannonFlashes&&XART.rdy('i31_rime_laser_muzzle')){
  const lmz=XART.get('i31_rime_laser_muzzle'),fw=Math.floor(lmz.width/4),fh=lmz.height;
  for(const [slot,cf] of Object.entries(C.cannonFlashes)){
   if(!cf||cf.t<=0)continue;
   const nose=shipBossMount(b,slot),prog=clamp(1-cf.t/.15,0,.999),fi=prog<.45?1:0,sz=slot==='C'?74:56;
   ctx.save();ctx.translate(nose.x,nose.y);ctx.rotate((cf.ang??Math.PI/2)-Math.PI/2);ctx.imageSmoothingEnabled=false;
   ctx.drawImage(lmz,fi*fw,0,fw,fh,-sz/2,-8,sz,sz);
   ctx.globalCompositeOperation='lighter';ctx.globalAlpha=.44;
   ctx.drawImage(lmz,fi*fw,0,fw,fh,-sz/2,-8,sz,sz);
   ctx.restore();
  }
 }
 const k=C?.charge||b._sa14?.glow||0;
 if(rd19Owns(b)){
  const portK=R.mode==='rd19-mortars'||R.mode==='rd19-lasers'||R.mode==='sa14-ice'?k:(C?.exposed ? .35 : .15);
  if(typeof sg19Shoulders==='function')sg19Shoulders(b,portK);
  else if(portK>0)for(const side of [-1,1]){const p=rd19Port(b,side);rd19Effect('charge',p.x,p.y,.27,C.age,.25+portK*.75);}
  // Targeting RETINAS for Cryo Spear's wing missile launches (replaces FOV lanes!)
  if(R.mode==='sa14-rockets'&&R._sa14?.retina){
   const rt=R._sa14.retina,sz=rt.locked?72:Math.round(92-rt.p*20);
   groundTargetReticleDraw(rt.x,rt.y,sz,rt.p,rt.locked?.95:.82);
   if(rt.locked){
    groundTargetReticleDraw(rt.x-34,rt.y+8,42,rt.p,.65);
    groundTargetReticleDraw(rt.x+34,rt.y+8,42,rt.p,.65);
   }
  }
  if(C?.exposed&&k<.02){const p=mr27Shape(b,'core');rd19Effect('charge',p.x,p.y,.36,C.age,.55);}
 }else if(R.mode!=='recover'&&R.t<R.warm&&k<.02){const core=mr27Shape(b,'core');rd19ChargeDraw(b,core,clamp(R.t/Math.max(.1,R.warm),0,1),R.clock);}
 return r;};
groundTargetingStrikePlayers=function(q){if(!q._rd19Mortar)return RD19.base.groundHit.apply(this,arguments);
 for(const seat of seatList())withSeat(seat,()=>{if(player.dead||q.hitSeats[seat])return;
  if(dist2(player.x,player.y,q.x,q.y)<=q.radius*q.radius){q.hitSeats[seat]=1;playerHit('Cryogenic laser mortar');}});};
groundTargetingDraw=function(){const all=groundTargetingFx,own=all.filter(q=>q._rd19Mortar&&!q.dead);groundTargetingFx=all.filter(q=>!q._rd19Mortar);
 try{RD19.base.groundDraw.apply(this,arguments);}finally{groundTargetingFx=all;}
 for(const q of own){if(q.delay>0)continue;
  const bOrb=XART.rdy('i31_hq_blizzard_ball')?XART.get('i31_hq_blizzard_ball'):null;
  const drawSpinOrb=(ox,oy,sz,rot,alpha=1)=>{
   if(!bOrb)return false;
   const fw=Math.floor(bOrb.width/4),fh=bOrb.height,fi=Math.floor(q.t*16)%4;
   ctx.save();ctx.translate(Math.round(ox),Math.round(oy));ctx.globalAlpha*=alpha;ctx.imageSmoothingEnabled=false;
   ctx.save();ctx.globalCompositeOperation='lighter';
   const gr=ctx.createRadialGradient(0,0,sz*.1,0,0,sz*.72);
   gr.addColorStop(0,'rgba(255,255,255,0.75)');gr.addColorStop(.5,'rgba(72,240,255,0.55)');gr.addColorStop(1,'rgba(20,100,255,0)');
   ctx.fillStyle=gr;ctx.beginPath();ctx.arc(0,0,sz*.72,0,TAU);ctx.fill();ctx.restore();
   ctx.rotate(rot);
   ctx.drawImage(bOrb,fi*fw,0,fw,fh,-sz/2,-sz/2,sz,sz);
   ctx.globalCompositeOperation='lighter';ctx.globalAlpha*=.45;
   ctx.drawImage(bOrb,fi*fw,0,fw,fh,-sz*.54,-sz*.54,sz*1.08,sz*1.08);
   ctx.restore();return true;
  };
  if(!q.impact){groundTargetReticleDraw(q.x,q.y,q.radius*2,groundTargetingPhase(q),.95);
   if(q.t<.45){const u=q.t/.45,p=q.launch;if(!drawSpinOrb(p.x,p.y-u*135,28+u*16,q.t*12,1-u*.35)){ctx.save();ctx.translate(p.x,p.y-u*125);ctx.rotate(Math.PI);rd19Effect('mortar',0,0,.30,q.t,1-u);ctx.restore();}}
   const fall=clamp((q.t-q.warn+.38)/.38,0,1);if(fall>0){if(!drawSpinOrb(q.x,lerp(viewTopY()-35,q.y,fall),44,q.t*14,.98))rd19Effect('mortar',q.x,lerp(viewTopY()-35,q.y,fall),1.15,q.t,.95);}
  }else{const u=(q.t-q.warn)/q.active;rd19Effect('mortar',q.x,q.y,1.15,q.t,Math.min(1,(1-u)*2));
   rd19Effect('swirl',q.x,q.y,.48,q.t,Math.max(0,1-u));}
 }};
window.BOF_RIME_DEFENSE={state:RD19,ready:rd19Ready,disarmed:rd19Disarmed,coreAt:rd19CoreAt,port:rd19Port};
