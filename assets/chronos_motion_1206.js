'use strict';
/* CM1206 - Chronos's living body, December 6, 2026 (Claude Code).
   Through his gun form and Chromium form Chronos was one frozen stance cell gliding between
   lanes (only the held rotor turned). PixelLab loops made from those exact stance cells now
   play instead: hover (bob, breath, core pulse), fire recoil and a progressive glide lean.
   Banks/measurements: _BUILD_SOURCE/build_chronos_motion_1206.py -> assets/chronos_motion_art_1206.js.
   Draw-and-silhouette only: no HP, clock, attack, shot timing or state is written. The rotor,
   shot origin, lamp/core light and hit silhouette follow each frame's measured offsets.
   window.CM1206_OFF=1 restores the single stance cell for A/B review. */
const CM1206={base:{actor:ca1205Actor,shot:ca1205ShotPoint,test:bossHitTest},draws:0};
for(const [name,a] of Object.entries(CM1206_ART)){CA1205_ART[name]=a;XART._src['ca1205_'+name]=a.path;}
// The stance's own lamp/core light overlay, carried by each hover/fire frame's torso offset.
(function(){
 for(const [form,stance,cell] of [['gun',CA1205_UNFOLD,CA1205_STANCE],['chrome',CA1205_ART.chromium_identity,6]]){
  const a=CA1205_ART['motion_'+form],lamp=stance.lamps?.[cell];if(!lamp)continue;a.lamps={};
  for(const i of [...a.plan.hover,...a.plan.fire]){const L=lamp.slice();L[5]+=a.torso[i][0];L[6]+=a.torso[i][1];a.lamps[i]=L;}
 }
})();
function cm1206Live(b){
 const Q=b?._ca1205;if(!Q||window.CM1206_OFF||b.dead||Q.transform||Q.entry||Q.repair||Q.hover||Q.ball)return null;
 if(Q.form!=='gun'&&Q.form!=='chromium')return null;
 const R=Q.rotary;if(R&&(R.firePose!=null||R.launchPose!=null||R.depth!=null||R.yaw))return null;
 return Q;
}
// Pose for this frame. Firing beats leaning; leaning eases from his real lateral speed.
function cm1206Pose(b){
 const Q=cm1206Live(b);if(!Q){if(b?._cm1206)b._cm1206.pose=null;return null;}
 const form=Q.form==='chromium'?'chrome':'gun',a=CA1205_ART['motion_'+form],P=a.plan,now=efxClock||0;
 const M=b._cm1206||(b._cm1206={x:b.x,t:now,vx:0,lean:0});
 const dt=clamp(now-M.t,0,.1);
 if(dt>0){M.vx=lerp(M.vx,(b.x-M.x)/dt,clamp(dt*10,0,1));M.x=b.x;M.t=now;
  M.lean+=clamp(clamp(M.vx/240,-1,1)-M.lean,-dt*4.5,dt*4.5);}
 const firing=Q.attack==='fire'||Q.flash>0;
 let kind='hover',frame;
 if(firing){kind='fire';frame=P.fire[Math.floor(now*16)%P.fire.length];}
 else if(Math.abs(M.lean)>.18){
  kind='lean';const k=Math.min(P.lean.length-1,Math.floor((Math.abs(M.lean)-.18)/.82*P.lean.length));
  frame=(M.lean>0?P.lean:P.leanLeft)[k];
 }else frame=P.hover[Math.floor(now*9)%P.hover.length];
 const unit=form==='chrome'?CA1205_CHROME_SCALE:1;
 return M.pose={form,bank:'motion_'+form,frame,kind,unit,gun:a.gun[frame]};
}
ca1205Actor=function(b){
 const p=cm1206Pose(b);if(!p)return CM1206.base.actor.apply(this,arguments);
 const hit=ca1205WhiteFlash(b),f=ca1205Rotor(b);
 ca1205Atlas(hit?p.bank+'_hit':p.bank,p.frame,b.x,b.y,p.unit);
 // The lean frames redraw the gun at an angle, so the spinning muzzle overlay sits out.
 if(!hit&&p.kind!=='lean')ca1205Atlas('held_rotor',f,b.x+p.gun[0]*p.unit,b.y+p.gun[1]*p.unit,p.unit);
 ca1205Muzzle(b,ca1205ShotPoint(b,'actor'));CM1206.draws++;
};
ca1205ShotPoint=function(b,bank){
 const m=CM1206.base.shot.apply(this,arguments),p=b?._cm1206?.pose;
 if(!m||(bank&&bank!=='actor')||!p||!cm1206Live(b)||p.kind==='lean')return m;
 const dx=Math.round(p.gun[0]*p.unit),dy=Math.round(p.gun[1]*p.unit);
 return{...m,x:m.x+dx,y:m.y+dy,muzzleX:m.muzzleX+dx,muzzleY:m.muzzleY+dy};
};
// Hit testing uses the silhouette actually on screen this frame.
bossHitTest=function(){
 const b=boss,p=b?._cm1206?.pose;
 if(!p||!cm1206Live(b))return CM1206.base.test.apply(this,arguments);
 const stance=p.form==='chrome'?CA1205_ART.chromium_identity:CA1205_UNFOLD,old=stance.spans;
 stance.spans=CA1205_ART[p.bank].spans[p.frame];
 try{return CM1206.base.test.apply(this,arguments);}finally{stance.spans=old;}
};
{const load=stageLoadBegin;stageLoadBegin=function(n,keys){return load.call(this,n,[...(keys||[]),...(n===5?Object.keys(CM1206_ART).map(k=>'ca1205_'+k):[])]);};}
window.BOF_CHRONOS_MOTION_1206=CM1206;
