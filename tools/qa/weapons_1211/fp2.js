()=>{
const sig=bs=>bs.map(b=>[b.kind||'?',Math.round((b.dmg||0)*100)/100,b.w|0,b.h|0,b.lv==null?'-':b.lv,b._inf||''].join('|')).sort().join(';');
FP.live=function(pk,w,lv,stage,wv,forge){
  FP.reset(pk,w,lv,stage);
  if(wv)run.wvars[w]=wv; if(forge){run.forge[w]=forge;run.infusion={elem:forge.elem,lv:forge.lv,hits:0};}
  try{forgeApply();}catch(e){}
  pBullets=[];let err=null;try{pShoot();for(const b of pBullets)if(b.kind==='orb'){b.t=(b.t||0)+1/60;playerOrbTick(b,1/60);}}catch(e){err=e.message} /* 1211: the preview ticks an orb on its firing frame (orbs_1010 sets dmg in-tick); do the same live */
  return {s:sig(pBullets),held:heldVariant(w),name:weaponDisplayName(w),icon:weaponIconKey(w,lv),err};
};
FP.prev=function(pk,w,lv,elem,variant,stage){
  run.pilot=pk;run.stage=stage||1;
  const P=forgePreviewNew(w,elem,lv);P.pilot=pk;if(variant)P.variant=variant;
  let first=null;
  for(let i=0;i<40&&!first;i++){const n=P.fired;forgePreviewTick(P,260,300,1/60);if(P.fired>n){first=sig(P.bullets.filter(b=>!b._seen));}for(const b of P.bullets)b._seen=1;}
  return {s:first,err:P.err};
};
return true;}
