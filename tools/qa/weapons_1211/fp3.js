()=>{
window.__ban=[];if(!window.__banW){window.__banW=1;const ob=arcadeBanner;arcadeBanner=function(t){__ban.push(String(t&&t.text||t));return ob.apply(this,arguments);};}
FP.pick=function(pk,w,stage,n,space){
  FP.reset(pk,0,0,stage);run.weapon=0;run.wlevels=WEAPONS.map(()=>0);run.wlevels[0]=1;run.wlevel=1;run.missileLevel=0;
  if(space){run.stage=5;try{spaceModeStage(5);}catch(e){return {err:'space '+e.message}}}
  const o=[];
  for(let i=0;i<n;i++){
    const p={x:200,y:200,kind:'weapon',wtype:w,t:0,w:18,h:18};
    if(space)p.spaceType=w; else p.wvar=weaponPickupVariant(w);
    // what the falling pickup draw path would advertise (replicates game.js 52510-52549)
    let adv=null;
    try{ if(spaceWeaponsActive()){const sw=spaceWeaponPickupIndex(p);adv=spaceWeaponIconFor(sw,clamp(((run.spaceLevels&&run.spaceLevels[sw])||0)+1,1,5));}
         else adv=weaponIconKey(w,clamp(((w===2?run.missileLevel:(run.wlevels&&run.wlevels[w]))||0)+1,1,5),{fixed:weaponPickupVariant(w,p.wvar)}); }catch(e){adv='E'+e.message}
    __ban.length=0;
    try{applyPowerup(p);}catch(e){o.push({err:e.message});break;}
    o.push({adv, ban:__ban.slice(-1)[0]||null, wl:run.wlevel, wls:space?run.spaceLevels.slice():run.wlevels[w], msl:run.missileLevel, held:space?null:weaponIconKey(run.weapon,run.wlevel), hud: space?spaceWeaponIconKey():null});
  }
  return o;
};
return true;}
