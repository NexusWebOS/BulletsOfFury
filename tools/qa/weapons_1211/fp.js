()=>{
window.FP={};
FP.reset=function(pk,w,lv,stage){
  try{ht27Stop();}catch(e){}
  coopOn=false;run.mode='arcade';run.pilot=pk;run.stage=stage||1;run.spaceMode=false;
  run.weapon=w;run.wlevel=lv;run.wlevels=WEAPONS.map(()=>lv);run.wvars=WEAPONS.map(()=>null);
  run.forge={};run.forgeForms={};run.infusion=null;run._chainHeat=0;run._chainRev=0;run._chainOverheat=0;
  if(w===8){yuriLightningOrbUnlocked=true;run._earnedUnlocks=Object.assign({},run._earnedUnlocks,{lightningOrb:true});}
  try{forgeApply();}catch(e){}
  special=null;boss=subBoss=null;bossActive=subBossActive=false;enemies=[];eBullets=[];pBullets=[];powerups=[];particles=[];zaps=[];
  player.reset();player.dead=player.out=false;player.invuln=1e9;player.x=worldWidth()/2;player.y=VH*.8;player.fireCd=0;
  if(typeof syncPilotMod==='function')try{syncPilotMod()}catch(e){}
};
FP.run=function(pk,w,lv,stage){
  FP.reset(pk,w,lv,stage);
  const seen=new Set(), shots=[];let err=null;let cad=null;
  try{cad=_weaponCadence();}catch(e){cad='E';}
  for(let i=0;i<6;i++){
    const before=new Set(pBullets);
    try{ pShoot(); }catch(e){err=String(e.message||e);}
    const nw=pBullets.filter(b=>!before.has(b));
    shots.push(nw.map(b=>[b.kind||'?',Math.round((b.dmg||0)*100)/100,b.w|0,b.h|0,b.lv==null?'-':b.lv,Math.round((b.vx||0)*10)/10,Math.round((b.vy||0)*10)/10,b.r?Math.round(b.r):0,b.sprite||b.key||b.art||b.img||'',b.pierce?1:0,b._split||b.split||0].join('|')).sort().join(';'));
    for(const b of pBullets){b.y-=40;}
  }
  let name=null,icon=null;
  try{name=weaponDisplayName(w);}catch(e){name='E:'+e.message}
  try{icon=weaponIconKey(w,lv);}catch(e){icon='E:'+e.message}
  return {cad:typeof cad==='number'?Math.round(cad*1000)/1000:cad, wl:run.wlevel, shots:shots[0]+' || '+shots[2], all:shots.join(' # '), name, icon, held:heldVariant(w), err};
};
return true;}
