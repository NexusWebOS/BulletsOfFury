"use strict";

for(const bank of Object.values(BOF_TERRAIN_PAGES)){
  for(const page of bank.pages)XART._src[page.key]=page.path;
}

function bofTerrainPageWindow(g,key,source,w,h,y){
  const bank=BOF_TERRAIN_PAGES[key];
  if(!bank||source<0||h<=0||g.imageSmoothingEnabled)return false;
  const index=Math.min(bank.pages.length-1,Math.floor(source/bank.stride));
  const page=bank.pages[index];
  if(!page||source+h>page.bottom)return false;
  if(!XART.rdy(page.key))return false;
  // The overlapping window keeps this a single, pixel-identical blit even
  // when the viewport straddles a page boundary or the camera is fractional.
  g.drawImage(XART.get(page.key),0,source-page.top,w,h,0,y,w,h);
  const next=bank.pages[index-1];
  if(next&&source-page.top<256)XART.rdy(next.key);
  return true;
}

const bofTerrainPageStageLoad=stageLoadBegin;
stageLoadBegin=function(n,keys){
  const pages=[];
  for(const bank of Object.values(BOF_TERRAIN_PAGES)){
    if(bank.stage!==n)continue;
    // Normal entry uses the bottom rows and debug encounters can enter above.
    pages.push(bank.pages.at(-1).key,bank.pages[0].key);
  }
  return bofTerrainPageStageLoad.call(this,n,pages.length?[...pages,...(keys||[])]:keys);
};
