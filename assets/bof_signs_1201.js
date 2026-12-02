'use strict';

const BOF_SIGNS={path:'assets/game/shared/ui/localization/signs/',packs:new Map(),pending:new Map()};

function bofFullRegisterSigns(pack){
 pack.sheet='bof_signs_1201_'+pack.id;
 XART._src[pack.sheet]=`${BOF_SIGNS.path}${pack.id}/signs.webp`;
 BOF_SIGNS.packs.set(pack.id,pack);
 if(pack.id===BOF_LANGUAGE.pack.id)XART.rdy(pack.sheet);
}

function bofSignsLoad(id){
 if(id==='en')return Promise.resolve(null);
 if(BOF_SIGNS.packs.has(id))return Promise.resolve(BOF_SIGNS.packs.get(id));
 if(BOF_SIGNS.pending.has(id))return BOF_SIGNS.pending.get(id);
 const request=new Promise(resolve=>{
  const script=document.createElement('script');
  script.src=`${BOF_SIGNS.path}${id}/signs.js`;
  function finish(){script.remove();BOF_SIGNS.pending.delete(id);resolve(BOF_SIGNS.packs.get(id)||null);}
  script.onload=finish;
  script.onerror=finish;
  document.head.appendChild(script);
 });
 BOF_SIGNS.pending.set(id,request);
 return request;
}

function bofSignsActive(){return BOF_SIGNS.packs.get(BOF_LANGUAGE.pack.id);}

function bofSignsReady(){const pack=bofSignsActive();return !!pack&&XART.rdy(pack.sheet);}

function bofDrawSign(g,key,x,y,w,h,srcW,srcH){
 const pack=bofSignsActive(),cells=pack?.graphics[key];
 if(!cells||!XART.rdy(pack.sheet))return false;
 const image=XART.get(pack.sheet),scaleX=w/srcW,scaleY=h/srcH;
 for(const [sx,sy,sw,sh,dx,dy] of cells){
  g.drawImage(image,sx,sy,sw,sh,x+dx*scaleX,y+dy*scaleY,sw*scaleX,sh*scaleY);
 }
 return true;
}

const bofSignsSet=bofLocaleSet;
bofLocaleSet=function(pack,save){
 const old=bofSignsActive();
 bofSignsSet.call(this,pack,save);
 if(old&&old.id!==pack.id)XART.releaseStageTextures?.([old.sheet]);
 if(pack!==BOF_EN)bofSignsLoad(pack.id).then(selected=>{
  if(selected?.id===BOF_LANGUAGE.pack.id)XART.rdy(selected.sheet);
 });
};
bofSignsLoad(BOF_LANGUAGE.pack.id);
