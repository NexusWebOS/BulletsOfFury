"use strict";
/* Absorptive Chromium, clear counter cues, and bounded stage-native ambushes. */
const CP12={events:[],age:0,stage:0,next:12,serial:0,pending:null,base:{tick:hammerBossTick,draw:hammerBossDraw,damage:hammerBossDamage,update:updatePlay,enemy:drawEnemy,flashes:drawNavalFlashes}};
function cp12Log(event,data={}){CP12.events.push({event,...data});if(CP12.events.length>180)CP12.events.shift();}
function cp12Caption(b,text){b._hammer.cp12Caption={text,t:2.5};cp12Log('caption',{text});}
function cp12Absorb(b,q){q.dead=true;const h=b._hammer;h.cp12Hit=.18;if((h.cp12Sound||0)<=0){h.cp12Sound=.09;Audio.SFX.shieldHitCombat?.();hm10ShieldImpact?.(b,q.x,q.y);cp12Log('shield-absorb');}}
hammerBossTick=function(b,dt){const h=b._hammer;h.cp12Sound=Math.max(0,(h.cp12Sound||0)-dt);h.cp12Hit=Math.max(0,(h.cp12Hit||0)-dt);if(h.cp12Caption)h.cp12Caption.t-=dt;
 const old=h.cp12State,wall=hm10WallActive(b)||b._hammerTime?.shield;
 if(wall){const healing=h.recovery?.status==='charging',head=healing?hammerHeadPoint(b):null;
  for(const q of pBullets){if(q.dead||q.vy>=0)continue;const y=b._hammerTime?.shield?ht27WallBounds(b._hammerTime).y:b.y+85;
   if(Math.abs(q.y-y)>30||Math.abs(q.x-b.x)>150)continue;
   if(healing&&(hammerMissile(q)||Math.abs(q.x-head.x)<FR27_HAMMER_LANE))continue;cp12Absorb(b,q);}
  if(b._hammerTime)b._hammerTime.reflections=[];
 }
 const r=CP12.base.tick.apply(this,arguments);
 if(h.state!==old){if(h.state==='storm_raise')cp12Caption(b,'Gotta Recharge!');else if(h.state==='shield'||h.state==='fr_activation')cp12Caption(b,'Chromium Shield, Activate!');else if(h.state==='uncurl')cp12Caption(b,"Is that the best you've got, mortal?");}
 h.cp12State=h.state;return r;};
const cp12TimeTick=ht27Tick;
ht27Tick=function(b,dt){const d=b._hammerTime;if(d?.shield){d.cp12Sound=Math.max(0,(d.cp12Sound||0)-dt);const wall=ht27WallBounds(d);
 for(const q of pBullets){if(q.dead||q.vy>=0||q.y<wall.y-26||q.y>wall.y+26)continue;q.dead=true;if(d.cp12Sound<=0){d.cp12Sound=.09;Audio.SFX.shieldHitCombat?.();hm10ShieldImpact(b,q.x,q.y);cp12Log('password-shield-absorb');}}
 d.reflections=[];}return cp12TimeTick.apply(this,arguments);};
hammerBossDamage=function(b,dmg){if(hm10WallActive(b)&&b._hammer?.recovery?.status!=='charging'){b._hammer.cp12Hit=.18;if((b._hammer.cp12Sound||0)<=0){b._hammer.cp12Sound=.09;Audio.SFX.shieldHitCombat?.();}return 0;}return CP12.base.damage.apply(this,arguments);};
hammerBossDraw=function(b){CP12.base.draw.apply(this,arguments);if(b.dead)return;const h=b._hammer;
 if(h.recovery?.status==='charging'&&!(typeof c25Own==='function'&&c25Own(b))){const q=hammerHeadPoint(b),x=clamp(q.x,camLeftX()+45,camRightX()-45),y=clamp(q.y-40,PLAY.y+65,PLAY.y+PLAY.h-50);bossShootGraphic(x,y+14);}
 if(h.cp12Caption?.t>0){ctx.save();const x=clamp(b.x,camLeftX()+150,camRightX()-150),y=Math.max(PLAY.y+26,b.y-125);ctx.fillStyle='rgba(3,8,17,.9)';ctx.fillRect(x-148,y-17,296,31);bmfDrawOn(ctx,window.BOF_UI_FACE||'game',h.cp12Caption.text.toUpperCase(),x,y-6,10,'center');ctx.restore();}
};
/* Owned flame recording: override the later chip alias and stretched chip variants. */
if(window.BOF_CHIP_PASS){const a=window.BOF_CHIP_PASS;a.bank.cues.firewallLaunch.file='../sounds/firewall_flamethrower_1012.mp3';
 a.firewall=function(w){if(!w||player.dead)return null;const v=a.sound(w,'firewallLaunch',{gain:1,loop:true,offset:0});if(v){v.owner=w;v.seconds=10;}return v;};}
// Flank ambush spawns ONLY from upper-left or upper-right (NEVER unwarned from the south edge behind the player!)
// and ALWAYS announces itself with a 0.85s pre-entry edge warning, facing its exact flight direction at all times.
function cp12QueueAmbush(){
 const side=CP12.serial++%2; // 0 = upper-left flank, 1 = upper-right flank
 const left=side===0;
 const y=PLAY.y+PLAY.h*0.24;
 CP12.pending={stage:run.stage,left,y,t:0,dur:0.85};
 (Audio.SFX.alertDanger||Audio.SFX.dangerAlert||Audio.SFX.bossWeaponCharge)?.();
 cp12Log('ambush-warn',{stage:run.stage,left});
}
function cp12SpawnAmbush(P){
 const stage=P.stage,left=P.left;
 const x=left?camLeftX()-42:camRightX()+42,y=P.y;
 const tx=camLeftX()+VW*(left?0.24:0.76),ty=PLAY.y+PLAY.h*0.36;
 const e=spawnEnemy(stage===1?'s1jetDelta':'ash',x,y,{pattern:'straight'});if(!e)return;
 const head=Math.atan2(ty-y,tx-x);
 const t={t:0,ox:x,oy:y,tx,ty,scale:1.0,round:0,left,head};
 e._cp12=t;e.x=x;e.y=y;e.pattern='straight';e.shoots=false;e.vx=e.vy=0;e._noSep=true;
 if(e._v31){e._v31.head=head;e._v31.phase='cp12';}
 cp12Log('ambush',{stage,left});
}
updatePlay=function(dt){const r=CP12.base.update.apply(this,arguments);if(![1,2].includes(run.stage)||state!==GS.PLAY)return r;
 if(CP12.stage!==run.stage||stageTimer<CP12.lastTimer){CP12.stage=run.stage;CP12.age=0;CP12.next=12;CP12.pending=null;}CP12.lastTimer=stageTimer;CP12.age+=dt;
 const carrierLock=(run.stage===2&&typeof v31CarrierActive==='function'&&v31CarrierActive());
 const nextW=(typeof stagePlan!=='undefined'&&Array.isArray(stagePlan)&&typeof waveIdx==='number'&&waveIdx<stagePlan.length)?stagePlan[waveIdx]:null;
 const harrierPre=!!(run.stage===2&&nextW&&nextW.fn&&nextW.fn._s2Harrier&&stageTimer>=nextW.t-3.5);
 const blocked=bossActive||subBossActive||warnT>0||player.dead||debugFight||wfx?.fseq||carrierLock||harrierPre;
 if(blocked)CP12.pending=null;
 if(CP12.pending){
  CP12.pending.t+=dt;
  if(CP12.pending.t>=CP12.pending.dur){const p=CP12.pending;CP12.pending=null;if(!blocked&&p.stage===run.stage)cp12SpawnAmbush(p);}
 }
 const high=diffKey==='furious'||diffKey==='insanity',powered=(run.shield>=3&&run.speedLevel>=3);
 if(!blocked&&!CP12.pending&&CP12.age>=CP12.next&&(high||powered)&&enemies.filter(e=>e._cp12&&!e.dead).length<1&&eBullets.length<90){cp12QueueAmbush();CP12.next=CP12.age+(high?11:16);}
 for(const e of enemies){const q=e._cp12;if(!q||e.dead||e._dyingT!=null)continue;
  const px=e.x,py=e.y;
  q.t+=dt;e.shoots=false;e.vx=e.vy=0;
  if(q.t<1.05){
   const k=clamp(q.t/1.05,0,1),ease=1-(1-k)**3;
   e.x=lerp(q.ox,q.tx,ease);e.y=lerp(q.oy,q.ty,ease);
   const dx=e.x-px,dy=e.y-py;
   if(Math.hypot(dx,dy)>0.2)q.head=Math.atan2(dy,dx);
  }else if(q.t<2.85){
   if(!q.aim)q.aim={x:player.x,y:player.y};
   const aimAng=Math.atan2(q.aim.y-e.y,q.aim.x-e.x);
   q.head+=clamp(Math.atan2(Math.sin(aimAng-q.head),Math.cos(aimAng-q.head)),-6.5*dt,6.5*dt);
   // Keep slight forward banking drift (never frozen dead in midair!)
   e.x+=Math.cos(q.head)*48*dt;e.y+=Math.sin(q.head)*48*dt;
   if(q.t<1.85)combatWarningTick(e,'cp12-rocket',q.t-1.05,0.80);
   const count=high?2:1;
   if(!blocked&&q.aim&&q.round<count&&q.t>=1.85+q.round*.34){
    const angle=Math.atan2(q.aim.y-e.y,q.aim.x-e.x);
    if(run.stage===2&&typeof v31Shot==='function'){
     for(const off of [-0.16,0.16])v31Shot(e,{x:e.x,y:e.y,angle:angle+off},'fire_missile',high?3.8:3.4,off>0);
    }else{
     for(const off of [-0.18,0,0.18]){eShoot(e.x,e.y,angle+off,high?4.1:3.2,'missile');const b=eBullets[eBullets.length-1];if(b)b._cp12=true;}
    }
    q.round++;Audio.SFX.enemyMissile?.();cp12Log('rocket-volley',{stage:run.stage,round:q.round});
   }
  }else{
   // Exit smoothly along the nose heading toward the far flank/bottom-out (NEVER backing upward facing south!)
   const exitAng=q.left?0.35:(Math.PI-0.35);
   q.head+=clamp(Math.atan2(Math.sin(exitAng-q.head),Math.cos(exitAng-q.head)),-5.5*dt,5.5*dt);
   e.x+=Math.cos(q.head)*320*dt;e.y+=Math.sin(q.head)*320*dt;
   if(e.x<camLeftX()-80||e.x>camRightX()+80||e.y>VH+80||e.y<PLAY.y-80)e.dead=true;
  }
  if(e._v31)e._v31.head=q.head;
 }return r;};
drawEnemy=function(e){if(!e._cp12||e.dead)return CP12.base.enemy.apply(this,arguments);const q=e._cp12;CP12.base.enemy.apply(this,arguments);if(q.aim&&q.t>=1.05&&q.t<1.85)combatWarningDraw(e,{x:e.x,y:e.y,ex:q.aim.x,ey:q.aim.y,progress:(q.t-1.05)/0.80,width:24});};
drawNavalFlashes=function(){const r=CP12.base.flashes.apply(this,arguments);
 if(CP12.pending&&run.stage===CP12.pending.stage){
  const P=CP12.pending,x=P.left?camLeftX()+28:camRightX()-28,y=P.y;
  combatWarningDraw(null,{x,y,ex:P.left?x+140:x-140,ey:y+35,progress:clamp(P.t/P.dur,0,1),width:22});
 }
 return r;};
