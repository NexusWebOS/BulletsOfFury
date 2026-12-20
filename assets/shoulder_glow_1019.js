"use strict";
/* Rime's permanent shoulder apertures: light inside the measured cavity,
   authored frost motion and a fixed brightness ladder. Real hit flashes remain. */
const SG19={draws:[],base:{load:stageLoadBegin,blit:mr27Blit}};
for(const bank of Object.values(SG19_ART.banks))for(const a of bank)XART._src[a.key]=a.path;
function sg19Keys(){return Object.values(SG19_ART.banks).flat().map(a=>a.key);}
function sg19Ready(){let ok=true;for(const key of sg19Keys())if(!XART.rdy(key))ok=false;return ok;}
stageLoadBegin=function(n,keys){return SG19.base.load.call(this,n,[...(keys||[]),...(n===3?sg19Keys():[])]);};
mr27Blit=function(skin,cell,p,flash,form,owner){
 // SA14's alternating whole-hull charge wash hid the authored icy steel. Its
 // saved native blitter still draws the real owner/part hit flash and expiry.
 if(rd19Owns(owner))return SA14.base.blit.apply(this,arguments);
 return SG19.base.blit.apply(this,arguments);
};
function sg19Shoulders(b,k){
 const C=rd19State(b),R=b._er26,scale=Math.min(b.w/MR27_ART.rime.cells[0][2],b.h/MR27_ART.rime.cells[0][3]);
 const laserMode=R?.mode==='rd19-lasers',beamLive=!!(laserMode&&C?.beam?.released&&R.t<R.warm+C.beam.active);
 const od=clamp(C?.overdrive||0,0,1),berserk=!!C?.berserk;
 const windup=laserMode&&R.t<R.warm?clamp(R.t/Math.max(.05,R.warm),0,1):od;
 const charge=Math.max(clamp(k||0,0,1),windup,beamLive?1:0,od,berserk?.45:0,b._sa14?.glow||0);
 // Discrete 16-bit arcade pixel-glow step pulse synced with laser/mortar/blizzard/frustrated-ram overdrive!
 const freq=od>0?(12+od*32):beamLive?20:windup>0?(8+windup*18):berserk?14:4.5;
 const wave=.5+.5*Math.sin((C.age||0)*freq);
 const stepIdx=Math.max(2,Math.min(5,Math.round((.38+charge*.48+wave*(.14+charge*.18))*5)));
 const intensity=(typeof PXG_STEPS!=='undefined'&&PXG_STEPS[stepIdx])||(.55+charge*.45);
 const hasHq=XART.rdy('i31_rime_shoulder_orb');
 const imHq=hasHq?XART.get('i31_rime_shoulder_orb'):null;
 const fps=od>0?(14+od*20):beamLive?22:windup>0?(9+windup*14):7;
 const fi=Math.floor((C.age||0)*fps)%4;
 // Measured exact inner cavity diameter on rime.png is 52px (bezel ring spans 56..68px) -> 52*scale nests flush inside the steel ring!
 const diam=Math.round(52*scale);
 for(const side of [-1,1]){
  const p=rd19Port(b,side);
  if(imHq){
   const fw=Math.floor(imHq.width/4),fh=imHq.height;
   ctx.save();ctx.imageSmoothingEnabled=false;
   // Crisp vibrant crystalline orb seated flush inside the circular shoulder socket
   ctx.globalAlpha=clamp(.82+charge*.18,0,1);
   ctx.drawImage(imHq,fi*fw,0,fw,fh,Math.round(p.x-diam/2),Math.round(p.y-diam/2),diam,diam);
   // Stepped 16-bit additive pixel glow pulse (intensifies dramatically during laser/mortar windup!)
   ctx.globalCompositeOperation='lighter';
   ctx.globalAlpha=clamp((.24+wave*.22+charge*.52)*intensity,0,1);
   ctx.drawImage(imHq,fi*fw,0,fw,fh,Math.round(p.x-diam/2),Math.round(p.y-diam/2),diam,diam);
   if(windup>.25||beamLive){
    // High-energy crisp white-cyan core flash synced with the Center Laser Cannon (tucked inside bezel!)
    const pulseA=beamLive?(.60+.28*wave):clamp((windup-.25)/.75,0,1)*(.48+.45*wave);
    ctx.globalAlpha=pulseA;
    ctx.drawImage(imHq,((fi+2)%4)*fw,0,fw,fh,Math.round(p.x-diam*.515),Math.round(p.y-diam*.515),Math.round(diam*1.03),Math.round(diam*1.03));
   }
   ctx.restore();
  }else{
   const bank=side<0?'L':'R',i=Math.floor(C.age*SG19_ART.fps)%32,a=SG19_ART.banks[bank][i];
   if(!XART.rdy(a.key))continue;
   ctx.save();ctx.imageSmoothingEnabled=false;ctx.globalAlpha*=intensity;
   ctx.drawImage(XART.get(a.key),p.x-40*scale,p.y-40*scale,80*scale,80*scale);ctx.restore();
  }
  SG19.draws.push({key:'i31_rime_shoulder_orb',x:p.x,y:p.y,scale,intensity});if(SG19.draws.length>128)SG19.draws.shift();
 }
}
window.BOF_SHOULDER_GLOW={state:SG19,ready:sg19Ready};
