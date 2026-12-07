'use strict';
// PixelLab 24-frame sustain with authored launch/release; fixed 320x640 cells.
const C41={state:hammerState,beam:hammerChromiumDraw,active:cgActive,hitCells:new Map()};
XART._src.c41_wave='assets/game/shared/combat/chronos_wave_1025/wave_smooth.png';
const C41_RED='c41_wave_red',C41_FRAMES=28;
XART._src['nca_'+C41_RED]='assets/game/shared/combat/chronos_wave_1025/wave_smooth_red.png';
for(let f=0;f<C41_FRAMES;f++)BOFX.cells[C41_RED+'_'+f]=[C41_RED,(f%8)*320,Math.floor(f/8)*640,320,640];
const c41Load=stageLoadBegin;stageLoadBegin=function(n,keys){return c41Load.call(this,n,[...(keys||[]),...(n===5?['c41_wave','nca_'+C41_RED]:[])]);};
function c41Sheet(red,frame=0){const key=red?C41_RED+'_'+frame:'c41_wave';return XART.rdy(key)?XART.get(key):null;}
const c41Ready=stageLoadReady;
C41.warmFrame=0;
stageLoadReady=function(n=run.stage){
 if(!c41Ready.apply(this,arguments))return false;
 if(n===5&&state!==GS.PLAY&&C41.warmFrame<C41_FRAMES&&XART.rdy('nca_'+C41_RED)){
  // The live draw uploads only the current cell. Crop two at a time during loading.
  if(C41.warmFrame===0&&XART.rdy('c30_wave_0'))XART.get('c30_wave_0');
  for(let i=0;i<2&&C41.warmFrame<C41_FRAMES;i++){
   if(!c41Sheet(true,C41.warmFrame))return false;
   C41.warmFrame++;
  }
  return C41.warmFrame===C41_FRAMES;
 }
 return true;
};
function c41Draw(from,to,t,dur,red){const f=c41Frame(t,dur),im=c41Sheet(red,f);if(!im)return false;
 const sx=red?0:(f%8)*320,sy=red?0:Math.floor(f/8)*640;
 const length=Math.hypot(to.x-from.x,to.y-from.y),k=length/608;ctx.save();ctx.translate(from.x,from.y);ctx.rotate(Math.atan2(to.y-from.y,to.x-from.x)-Math.PI/2);ctx.imageSmoothingEnabled=false;ctx.drawImage(im,sx,sy,320,640,-160*k,-24*k,320*k,640*k);ctx.restore();return true;}
hammerChromiumDraw=function(x,y,endY,width,t,dur){if(c25Own(boss)&&boss._hammer.state==='mega_beam')return c41Draw({x,y},{x,y:endY},t,dur,false);return C41.beam.apply(this,arguments);};
c30Wave=function(b){const R=b._hammer.c30,L=c30Line(b);c41Draw(L.from,L.to,R.t,1.35,true);C30.lastBeam={...L,width:76,length:Math.hypot(L.to.x-L.from.x,L.to.y-L.from.y),frame:Math.min(7,Math.floor(R.t*14))};};
// Remove the retired multi-pillar spell from this encounter, including its warning.
hammerState=function(b,s){if(c25Own(b)&&['spell','spell_blast'].includes(s)){b._hammer.pillars=[];b._hammer.spellTargets=[];s='hammer';}return C41.state.call(this,b,s);};
// Body glow interception must never mistake a wave/effect plate for the actor.
cgActive=function(b){if(c25Own(b)&&b._hammer.state==='mega_beam')return false;if(c25Own(b)&&b._hammer.c30&&['gather','thrust','beam','recover'].includes(b._hammer.c30.phase))return false;return C41.active.apply(this,arguments);};
window.BOF_CHRONOS_WAVE=C41;

function c41Frame(t,dur){return t<.16?Math.max(0,Math.floor(t/.08)):t>=dur-.18?Math.min(27,26+Math.floor((t-dur+.18)/.09)):2+Math.floor((t-.16)*24)%24;}
function c41Hit(from,to,t,dur,p){
 const dx=to.x-from.x,dy=to.y-from.y,len=Math.hypot(dx,dy),k=len/608;
 if(len<=0)return false;
 const px=p.x-from.x,py=p.y-from.y;
 const x=Math.floor(160+(px*dy-py*dx)/len/k),y=Math.floor(24+(px*dx+py*dy)/len/k),f=c41Frame(t,dur);
 if(x<0||x>=320||y<0||y>=640)return false;
 const mask=BOF_CONTACT_MASKS.get('c41_wave'),index=y*320+x;
 if(mask)return bofContactMaskPixel(mask,f,0,index);
 // Offline hosts without a packed-mask loader can sample one authored cell at a time.
 let rgba=C41.hitCells.get(f);
 if(!rgba){
  const im=c41Sheet(false);if(!im)return false;
  const c=document.createElement('canvas');c.width=320;c.height=640;
  const g=c.getContext('2d',{willReadFrequently:true});
  g.drawImage(im,(f%8)*320,Math.floor(f/8)*640,320,640,0,0,320,640);
  rgba=g.getImageData(0,0,320,640).data;C41.hitCells.set(f,rgba);
 }
 const i=index*4;
 return rgba[i+3]>180&&Math.max(rgba[i],rgba[i+1],rgba[i+2])>150;
}
const c41Segment=b20HitSegment;
b20HitSegment=function(b,from,to,r,label,hit){
 if(c25Own(b)&&label==='Chronos rage energy wave'){
  const L=c30Line(b);if(!c41Hit(L.from,L.to,b._hammer.c30.t,1.35,player))return;
  return c41Segment.call(this,b,L.from,L.to,Math.hypot(L.to.x-L.from.x,L.to.y-L.from.y)*.27,label,hit);
 }
 return c41Segment.apply(this,arguments);
};
