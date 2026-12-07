"use strict";

/* These masks use the same alpha thresholds as the source-pixel collision paths.
   Keep live readbacks available for legacy or locally replaced art. */
const BOF_CONTACT_MASKS = new Map();
const BOF_CONTACT_REQUESTS = new Set();

function bofContactMaskWarm(stage){
  if(![1,5,8,9].includes(stage)||BOF_CONTACT_REQUESTS.has(stage)||
     typeof fetch!=='function'||typeof DecompressionStream!=='function')return;
  BOF_CONTACT_REQUESTS.add(stage);
  const number=String(stage).padStart(2,'0');
  fetch('assets/game/levels/stage_'+number+'/contact-masks-1202.gz').then(async response=>{
    if(!response.ok||!response.body)return;
    const stream=response.body.pipeThrough(new DecompressionStream('gzip'));
    const buffer=await new Response(stream).arrayBuffer();
    const headerSize=new DataView(buffer).getUint32(0,true);
    const start=4+headerSize;
    const header=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,4,headerSize)));
    if(start+header.bytes!==buffer.byteLength)return;
    const bits=new Uint8Array(buffer,start);
    for(const [key,bank] of Object.entries(header.banks)){
      BOF_CONTACT_MASKS.set(key,{...bank,bits});
    }
  }).catch(()=>{});
}

function bofContactMaskPixel(mask,frame,direction,index){
  if(!(index>=0&&index<mask.width*mask.height))return false;
  const base=mask.offset+(frame*mask.directions+direction)*mask.stride;
  return (mask.bits[base+(index>>>3)]&(1<<(index&7)))!==0;
}

const bofContactMaskStageLoad=stageLoadBegin;
stageLoadBegin=function(n){
  bofContactMaskWarm(n);
  return bofContactMaskStageLoad.apply(this,arguments);
};
bofContactMaskWarm(1);
