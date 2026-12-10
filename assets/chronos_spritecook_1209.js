'use strict';
/* CS1209 - Chronos SpriteCook motion, December 9, 2026 (Claude Code).
   Mike: better animation for Chronos unfolding from the ship into the chaingunner, the SSJR
   transformation, side chaingun fire, the laser flyby and the chromium armour sequence, with the
   same look 1:1. Each bank was animated by SpriteCook FROM the exact in-game cell it replaces and
   placed back on that cell (_BUILD_SOURCE/build_chronos_spritecook_1209.py -> CS1209_ART), so the
   first frame is the game's own pixels; unfold and armour also END on the game's cell (reverse-
   anchored second job), and the SSJR eases onto the real rage stance.
     unfold      ship -> chaingunner, 26 frames over the native unfold clock (gun transform)
     assembly    chromium plates, 20 frames over the native assembly window (replaces 108-cell bank)
     ssjr        graphite -> flame -> red, 24 frames over rage_ignite's native exposures 2..23
     side fire   rotary yaw 4 / 12 while the chaingun is firing (12-frame recoil + muzzle loop)
     bank dash   strafe loop per gun aim step (9 x 12, mirrored left) from the held lean through the volley
     gun fire    graphite gun form and chromium front fire (replaces the 6-frame PixelLab fire)
     takeoff     flyby depart lift-off and recover landing, regular and rage forms
   Draw-only: no HP, clock, attack, shot origin, hit test or state is written. Shots still leave
   the native sockets. window.CS1209_OFF=1 restores the previous art for A/B review. */
const CS1209={base:{atlas:ca1205Atlas,actor:ca1205Actor,morph:ca1205Morph,body:ca1223CannonBody},draws:{},fireAt:-9};
for(const [name,a] of Object.entries(CS1209_ART)){CA1205_ART[name]=a;XART._src['ca1205_'+name]=a.path;}
function cs1209Count(k){CS1209.draws[k]=(CS1209.draws[k]||0)+1;}
function cs1209On(){return !window.CS1209_OFF;}
function cs1209Ready(name){return XART.rdy('ca1205_'+name);}
function cs1209Draw(name,frame,x,y,unit,hit){
 const key=hit&&cs1209Ready(name+'_hit')?name+'_hit':name;
 if(!cs1209Ready(key))return false;
 CS1209.base.atlas(key,frame,x,y,unit);cs1209Count(name);return true;
}
// Firing latch: the native flash is .075 s per round, so hold the fire loop briefly between rounds.
function cs1209Firing(Q){
 const now=efxClock||0;
 if(Q.flash>0||Q.attack==='fire')CS1209.fireAt=now;
 return now-CS1209.fireAt<.18;
}
// Chromium assembly and SSJR: these banks are drawn by name from the native forming code.
ca1205Atlas=function(name,frame,x,y,unit=1){
 if(cs1209On()){
  if(name==='chromium_assembly'){
   const n=CS1209_ART.sc_assembly.count,f=Math.min(n-1,Math.floor(frame/CA1205_ART.chromium_assembly.count*n));
   if(cs1209Draw('sc_assembly',f,x,y,unit))return true;
  }else if(name==='rage_ignite'&&frame>=2&&boss?._ca1205?.transform==='rage'){
   const Q=boss._ca1205,A=Q.rageAudio,t=Q.timer,ex=CA1205_ART.rage_ignite.exposures;
   const release=A?.releaseAt==null?-1:t-A.releaseAt;
   const pose=release<0?Math.min(t,CA1225_RAGE_RELEASE-.001):CA1225_RAGE_RELEASE+release;
   const n=CS1209_ART.sc_ssjr.count,u=(pose-ex[2])/(ex[ex.length-1]-ex[2]);
   if(cs1209Draw('sc_ssjr',clamp(Math.floor(u*n),0,n-1),x,y,unit))return true;
  }
 }
 return CS1209.base.atlas.apply(this,arguments);
};
// Ship -> chaingunner. The last frame already holds the gun, so it also covers the native stance hold.
ca1205Morph=function(b,u,chrome=false){
 if(chrome||!cs1209On())return CS1209.base.morph.apply(this,arguments);
 const ends=CA1205_UNFOLD.ends,n=CS1209_ART.sc_unfold.count;
 const elapsed=Math.min(CA1205_UNFOLD_MS-.01,clamp(u,0,1)*CA1205_UNFOLD_MS);
 const f=Math.min(n-1,Math.floor(elapsed/ends[ends.length-2]*n));
 if(!cs1209Draw('sc_unfold',f,b.x,b.y,1,ca1205WhiteFlash(b)))CS1209.base.morph.apply(this,arguments);
};
// Bank dash (Mike: better strafing to the side and angling the chaingun). From the held lean on,
// the native strike_hover body+hands+gun composite is replaced by a SpriteCook strafe loop for the
// current gun aim step (9 angles x 12 frames, frame 0 = the native composite). Frames with a muzzle
// flash only play while rounds are leaving; between volleys the loop skips them.
function cs1209DashFrame(R,firing){
 const a=CS1209_ART.sc_dash,L=a.loop,aim=clamp(R.aimStep|0,0,a.aimSteps-1);
 const t=Math.floor((efxClock||0)*16);
 if(firing)return aim*L+t%L;
 const calm=[];for(let i=0;i<L;i++)if(!a.flash[aim*L+i])calm.push(i);
 return aim*L+(calm.length?calm[t%calm.length]:0);
}
function cs1209Dash(b,Q){
 const R=Q.rotary;
 if(!R||R.firePose==null||R.launchPose!=null||window.CS1209_DASH_OFF)return false;
 const P=CA1205_ART.strike_hover_body.poses,pose=R.firePose%P;
 if(pose<CS1209_ART.sc_dash.holdPose)return false;
 const f=cs1209DashFrame(R,cs1209Firing(Q));
 return cs1209Draw(R.firePose>=P?'sc_dash':'sc_dash_left',f,b.x,b.y,CA1205_CHROME_SCALE,ca1205WhiteFlash(b));
}
ca1205Actor=function(b){
 const Q=b?._ca1205;
 if(cs1209On()&&Q&&!b.dead&&cs1209Dash(b,Q))return;
 if(!cs1209On()||!Q||b.dead||!cs1209Firing(Q))return CS1209.base.actor.apply(this,arguments);
 const R=Q.rotary,hit=ca1205WhiteFlash(b),frame=Math.floor((efxClock||0)*16)%12;
 // Side-on rotary chaingun (yaw 4 right, 12 left): the recoil loop carries its own barrels and flash.
 if(R&&R.firePose==null&&R.launchPose==null&&R.depth==null&&(R.yaw===4||R.yaw===12)){
  if(cs1209Draw(R.yaw===4?'sc_side_fire':'sc_side_fire_left',frame,b.x,b.y,CA1205_CHROME_SCALE,hit))return;
  return CS1209.base.actor.apply(this,arguments);
 }
 // Front fire in the gun and chromium stances (where CM1206 would play its fire loop).
 if(typeof cm1206Live==='function'&&cm1206Live(b)){
  cm1206Pose(b);
  const chrome=Q.form==='chromium';
  if(cs1209Draw(chrome?'sc_front_fire':'sc_gun_fire',frame,b.x,b.y,chrome?CA1205_CHROME_SCALE:1,hit))return;
 }
 return CS1209.base.actor.apply(this,arguments);
};
// Flyby lift-off (start of the depart leg) and landing (end of the recover leg).
const CS1209_LIFT=.30;
ca1223CannonBody=function(b,key,frame){
 const Q=b?._ca1205,A=Q?.regularAttack;
 if(cs1209On()&&key==='unarmed_actor'&&A?.kind==='flyby'){
  const S=A.route[A.leg],bank=Q.form==='rage'?'sc_rage_fly':'sc_fly',n=CS1209_ART[bank].liftoff+2;
  let f=-1;
  if(S?.kind==='depart'&&A.age<CS1209_LIFT)f=Math.floor(A.age/CS1209_LIFT*n);
  else if(S?.kind==='recover'&&A.age>S.time-CS1209_LIFT)f=Math.floor((S.time-A.age)/CS1209_LIFT*n);
  if(f>=0&&cs1209Draw(bank,clamp(f,0,n-1),b.x,b.y,ca1223CannonUnit(b),ca1205WhiteFlash(b)))return;
 }
 return CS1209.base.body.apply(this,arguments);
};
{const load=stageLoadBegin;stageLoadBegin=function(n,keys){return load.call(this,n,[...(keys||[]),...(n===5?Object.keys(CS1209_ART).map(k=>'ca1205_'+k):[])]);};}
window.BOF_CHRONOS_SPRITECOOK_1209=CS1209;
