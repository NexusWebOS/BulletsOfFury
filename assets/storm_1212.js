"use strict";
// Stage 6 uses shared concept masters. Positions come from the same sockets as the
// separate assembly viewer. Direction zero here points south, as in v31Dir.
const stormArt=STORM12.art;
for(const a of Object.values(stormArt))XART._src[a.key]=a.path;
const stormKeys=Object.values(stormArt).map(a=>a.key);
const stormNormalKeys=Object.entries(stormArt).filter(([n])=>
 !['thunder','reactor','core-light','thunder-jet','battery','compressor-L','compressor-R','fan'].includes(n)).map(([,a])=>a.key);
const stormLoad=stageLoadBegin;
stageLoadBegin=function(n,keys){
 if(n===6&&!run._gp4StageX){
  keys=[...new Set([...(keys||[]),...(fb112Rank()?stormKeys:stormNormalKeys)])];
  Snd.prepare(['atomicLaunch','expBig','atomicDetonate','nuclearDetonate','enemyHeavyLaser','combatEnergy0927','tlvJetEngine']);
 }
 return stormLoad.call(this,n,keys);
};
function stormBlit(name,i,x,y,k=1,tint=null,alpha=1){
 const a=stormArt[name];if(!a||!XART.rdy(a.key))return false;
 let im=XART.get(a.key),sx=(i%a.cols)*a.cw,sy=Math.floor(i/a.cols)*a.ch;
 if(tint){im=sc12TintCell(a,im,sx,sy,i,0,tint);sx=sy=0;}
 const w=a.cw*k,h=a.ch*k;
 ctx.save();ctx.imageSmoothingEnabled=false;ctx.globalAlpha*=alpha;
 ctx.drawImage(im,sx,sy,a.cw,a.ch,Math.round(x-w/2),Math.round(y-h/2),w,h);
 ctx.restore();return true;
}
function stormFlash(p,u,size){
 if(u>=0&&u<1)stormBlit('flash',Math.min(3,Math.floor(u*4)),p.x,p.y,size/72);
}
function stormRider(q,frame,alpha=1){
 if(run.stage!==6||run._gp4StageX||!RR33_ART.models[q.key]||!stormArt[q.key])return false;
 // The native pitch and barrel rolls are distinct authored poses, kept intact.
 const i=frame==null?v31Dir(q.rfHeading??Math.PI/2):frame<32?(frame+24)%32:
  frame>=48&&frame<72?32+(frame>=56?8:0)+(frame%8):-1;
 const pose=frame==null&&i===0?32+Math.floor(efxClock*18)%8:i;
 return pose>=0&&stormBlit(q.key,pose,q.x,q.y,1,q.flash>0?'#ffffff':null,alpha);
}
function stormGale(e,a){
 const role=e.type==='s6turbine'?'turbine':e.type.replace(/^xelite_/,'');
 const name=['turbine','tempest','glacierlance','hivewing','solarwarden'].includes(role)?role:'gale';
 const d=v31Dir(a),k=r46Span(e)/144;
 stormBlit(name,d,e.x+5,e.y+13,k,'#000000',.20);
 if(e._dyingT==null)for(const t of s611M(e).tails){
  const p=s611Point(e,t),B=S611_ART.banks.thruster;
  s611Blit(B,Math.floor(efxClock*24)%B.frames,p.angle,p.x,p.y,30);
 }
 stormBlit(name,d,e.x,e.y,k,e.flash>0?hitFlashColor(e):null);
 e._r46Rendered={key:stormArt[name].key,kind:'idle',row:0,frame:0,dir:d,size:k*200,angle:a};
 e._s611Rendered={...e._r46Rendered,model:'wind_gale',finish:name,exhausts:e._dyingT==null?s611M(e).tails.length:0};
}
const stormDeck=STORM12.mounts[0],stormHatches=stormDeck.filter(m=>m.bank==='shutter');
const stormDoorFrames=[0,1,1,2,2,3,4,4,5,5,6,7];
function stormDeckPoint(C,[x,y]){
 const k=(C.entry==='top'?1:-1)*C.h/680;
 return {x:C.x+(x-200)*k,y:C.y+(y-384)*k};
}
function stormBore(e){
 const a=e._sc12Angle,f=stormDoorFrames[e._sc12Frame],r=[0,0,0,0,27,34,30,0][f]*e._sc12.h/680;
 return {x:e.x+Math.cos(a)*r,y:e.y+Math.sin(a)*r,a};
}
function stormCloud(C,body){
 const k=C.h/680,n=C.entry==='top'?0:1,s=n?-1:1;
 if(C.phase!=='dying')for(const m of stormDeck)if(m.bank==='cloud-jet'){
  const p=stormDeckPoint(C,m.xy);
  stormBlit(m.bank,((Math.floor(C.age*24)+m.phase)%16)*2+n,p.x,p.y-s*38*k,k);
 }
 stormBlit('cloud'+n,0,C.x,C.y,k,C.core.flash>0?hitFlashColor(C.core):null);
 for(const e of C.parts){
  const f=e.dead?7:stormDoorFrames[e._sc12Frame];
  stormBlit('shutter',32*f+v31Dir(e._sc12Angle),e.x,e.y,k,e.flash>0?hitFlashColor(e):null);
 }
 carrierDeckShadow111(C,body,400*k,768*k);
}
function stormLength(e){return Math.min(1400,e._sc12Age*4500);}
function stormRay(e,p){
 const t=e._sc12Age,dir=v31Dir(p.a),dx=Math.cos(p.a),dy=Math.sin(p.a);
 const reach=stormLength(e),age=Math.floor(t*28)%4;
 // Tile the animated shaft behind the advancing point. One length for damage and drawing.
 const start=Math.min(38,reach/2),end=reach-start;
 for(let z=start;z<end;z+=58){
  const x=p.x+dx*z,y=p.y+dy*z;
  if(y<viewTopY()-52||x<camLeftX()-52||y>VH+52||x>camRightX()+52)continue;
  stormBlit('bolt',32*((age+Math.floor(z/58))%4)+dir,x,y,1.1);
 }
 if(reach>0)stormBlit('bolt',32*(4+age)+dir,p.x+dx*end,p.y+dy*end,Math.min(1,reach/76));
 stormFlash(p,t/.18,72);
 if(t>=.18)stormBlit('flash',1,p.x,p.y,.45);
}

// The pressure housing, fan centre, and beam start travel together at every depth.
// Keep native part identities and health budgets. Only the artwork geometry changes.
const stormMounts=STORM12.mounts[1],stormGuns=stormMounts.filter(m=>m.bank==='battery'),stormFans=stormMounts.filter(m=>m.bank==='pressure');
function stormPartPoint([x,y]){return [x-32,y-82];}
function stormRegister(b){
 const q=b._fb112;
 q.core.mount=stormPartPoint([320,370]);
 for(const p of q.parts){
  const gun=p.type==='gun',m=(gun?stormGuns:stormFans)[p.index];
  p.mount=stormPartPoint(m.xy);if(!gun)p.mount[1]-=94;
  p.hitBox=gun?[66,66]:[126,292];p.bore=[0,gun?29:94];
 }
}
function stormBattery(p){
 return p.hp<=0?7:p.recoil>.035?5:p._tc119Target?3:0;
}
function stormThunder(b,charge){
 // Preserve rotor motion with reduced effects, but cap reactor flicker.
 const C=b._tc119,q=b._fb112,k=tc119Scale(b),dir=fb112Dir(q.heading,16),step=Math.floor(C.clock*24);
 const core=fb112PartPoint(b,q.core);
 if(!b.dead)for(const m of stormMounts)if(m.bank==='thunder-jet'){
  const at=fb112Point(b,stormPartPoint([m.xy[0],m.xy[1]-58]));
  stormBlit(m.bank,16*((step+m.phase)%16)+dir,at.x,at.y,k);
 }
 stormBlit('thunder',dir,b.x,b.y,k);
 const hit=q.open&&q.core.flash>0;
 stormBlit('reactor',dir,core.x,core.y,k,hit?'#ffffff':null);
 if(!hit)stormBlit('core-light',16*(THS114.reduced?0:step%16)+dir,core.x,core.y,k,null,.64+.36*charge);
 for(const p of q.parts){
  const m=fb112PartPoint(b,p),tint=p.flash>0?'#ffffff':null;
  if(p.hp<=0){
   if(p.type==='gun')stormBlit('battery',7*32+fb112Dir(p.angle),m.x,m.y,k);
   if(!C.di){const B=CF114_ART.banks.smoke_40;cf114Blit(ctx,'smoke_40',cf114Frame(B,C.clock%.9,.9),m.x,m.y-12);}
  }else if(p.type==='gun'){
   const a=fb112Angle(p.angle),side=(p._tc119Side||1)*7*k;
   stormBlit('battery',stormBattery(p)*32+fb112Dir(p.angle),m.x,m.y,k,tint);
   if(p._tc119Muzzle>0){
    const z=fb112Bore(b,p);
    stormFlash({x:z.x-Math.sin(a)*side,y:z.y+Math.cos(a)*side},1-p._tc119Muzzle/.09,54*k);
   }
  }else{
   const at=fb112Bore(b,p),i=((p.index?-step:step)+dir*2+32)&31;
   stormBlit(p.index?'compressor-R':'compressor-L',dir,m.x,m.y,k,tint);
   stormBlit('fan',i,at.x,at.y,k,tint);
  }
 }
}
// Cache exact alpha at combat depth, including the gun's recessed centre and vent slots.
const stormMasks=new Map();
function stormOpaque(b,p,m,x,y){
 const gun=p.type==='gun',id=gun?'battery':p.type==='core'?'reactor':p.index?'compressor-R':'compressor-L';
 const frame=gun?stormBattery(p)*32+fb112Dir(p.angle):fb112Dir(b._fb112.heading,16);
 const a=stormArt[id],key=id+frame;
 if(!XART.rdy(a.key))return false;
 if(!stormMasks.has(key)){
  const c=document.createElement('canvas');c.width=a.cw;c.height=a.ch;
  const g=c.getContext('2d');g.drawImage(XART.get(a.key),frame%a.cols*a.cw,Math.floor(frame/a.cols)*a.ch,a.cw,a.ch,0,0,a.cw,a.ch);
  const data=g.getImageData(0,0,a.cw,a.ch).data,bits=new Uint8Array(a.cw*a.ch);
  for(let i=0;i<bits.length;i++)bits[i]=data[4*i+3]>100;
  stormMasks.set(key,bits);
 }
 const u=Math.floor(x)-Math.round(m.x-a.cw/2),v=Math.floor(y)-Math.round(m.y-a.ch/2);
 return u>=0&&v>=0&&u<a.cw&&v<a.ch&&stormMasks.get(key)[v*a.cw+u];
}
