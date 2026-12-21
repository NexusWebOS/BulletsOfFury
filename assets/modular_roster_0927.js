"use strict";
/* September 27: Mike's corrected roster. Geometry owns art, weapons and Retina. */
const MR27_CACHE=new Map();
for(const [k,v] of Object.entries(MR27_ART))XART._src['mr27_'+k]=v.path;
function mr27Owns(b){return !!b&&['cryospear','olivewarden','stormsovereign'].includes(b._ship);}
function mr27Cell(skin,cell,form){
  const id=skin+':'+cell+':'+(form||'neutral');if(MR27_CACHE.has(id))return MR27_CACHE.get(id);
  const d=MR27_ART[skin];if(!d||!XART.rdy('mr27_'+skin))return null;
  const r=d.cells[cell],c=document.createElement('canvas');c.width=r[2];c.height=r[3];const g=c.getContext('2d');
  g.drawImage(XART.get('mr27_'+skin),...r,0,0,c.width,c.height);
  // Mike's Furious thermodynamic forms preserve luminance and metallic outlines.
  if(form==='fire'||form==='ice'){g.globalCompositeOperation='color';g.fillStyle=form==='fire'?'#df4825':'#40aaff';g.fillRect(0,0,c.width,c.height);g.globalCompositeOperation='destination-in';g.drawImage(XART.get('mr27_'+skin),...r,0,0,c.width,c.height);}
  // BLACK-ICE SUB-ZERO PALETTE SWAP: transforms ALL steel & icy-white wing plating into dark obsidian black-ice
  // while keeping ONLY true saturated cyan conduits & core reactors blazing electric glacial cyan!
  if(form==='blackice'){
    try{
      const imd=g.getImageData(0,0,c.width,c.height),d=imd.data;
      for(let i=0;i<d.length;i+=4){
        if(d[i+3]<20)continue;
        const R=d[i],G=d[i+1],B=d[i+2];
        const lum=(0.299*R+0.587*G+0.114*B)/255;
        // True emissive cryo conduits are saturated cyan/blue (low red, high blue/green) — NOT pale icy-white wing plates!
        const isCryoGlow=(R<155&&B>175&&G>155&&(B-R)>62)||(cell===3&&lum>.62&&B>170);
        if(isCryoGlow){
          // Supercharge emissive conduits & core into blazing electric glacial-cyan / frost-white!
          d[i]=Math.min(255,Math.round(R*.35+52));
          d[i+1]=Math.min(255,Math.round(G*.95+90));
          d[i+2]=255;
        }else{
          // ALL armor & crescent wing plates -> sleek obsidian black-ice with crisp dark-cyan specular bevels!
          const dark=Math.pow(lum,1.85);
          d[i]=Math.round(4+dark*24);
          d[i+1]=Math.round(8+dark*54);
          d[i+2]=Math.round(18+dark*96);
        }
      }
      g.putImageData(imd,0,0);
    }catch(_bi){}
  }
  if(form==='fury'&&typeof d27TempestPalette==='function')d27TempestPalette(c);
  if(form==='white'||/^#[0-9a-f]{6}$/i.test(form||'')){g.globalCompositeOperation='source-in';g.fillStyle=form==='white'?'#fff':form;g.fillRect(0,0,c.width,c.height);}
  MR27_CACHE.set(id,c);return c;
}
function mr27Blit(skin,cell,p,flash,form,owner){
  // For neutral (un-tinted) draws, blit DIRECTLY from the decoded master sheet (zero offscreen canvas memory pressure,
  // immune to browser GPU canvas eviction during long fights like Stage 4 Storm Sovereign!).
  let im=null,srcRect=null;
  if(!form&&cell<100&&MR27_ART[skin]&&MR27_ART[skin].cells&&MR27_ART[skin].cells[cell]&&XART.rdy('mr27_'+skin)){
    im=XART.get('mr27_'+skin);
    srcRect=MR27_ART[skin].cells[cell];
  }else{
    im=mr27Cell(skin,cell,form);
  }
  if(!im)return false;
  ctx.save();ctx.imageSmoothingEnabled=false;ctx.translate(p.x,p.y);ctx.rotate(p.rot||0);
  if(srcRect)ctx.drawImage(im,srcRect[0],srcRect[1],srcRect[2],srcRect[3],-p.w/2,-p.h/2,p.w,p.h);
  else ctx.drawImage(im,-p.w/2,-p.h/2,p.w,p.h);
  if(flash>0){
    const fc=hitFlashColor(owner||p,'#ffffff');
    const isFire=fc==='#ff3b30';
    const white=mr27Cell(skin,cell,fc);
    // Vivid red Fire hit-flash matching all other enemies; clean non-blinding flash on kinetic hits across Rime, Iron & Storm!
    const cap=isFire?(cell===0?.84:.92):(cell===0?.38:.48);
    if(white){
      ctx.globalAlpha=Math.min(cap,flash*(isFire?7.5:3.8));
      ctx.drawImage(white,-p.w/2,-p.h/2,p.w,p.h);
    }
  }
  ctx.restore();return true;
}
function mr27Init(b){
  if(!mr27Owns(b)||b._mr27)return;
  const skin=b._ship==='cryospear'?'rime':b._ship==='olivewarden'?'iron':'storm';
  b._mr27={skin,clock:0,stun:0,parts:[],breaks:[],draws:0};XART.rdy('mr27_'+skin);XART.rdy('mr27_corefx');
  if(skin==='rime'){
    b.w=286;b.h=266;b.name='RIME WALL - MODULAR BASTION';
    // Tight, punchy Stage 3 Furious durability: Phase 1 strips all 4 weapons -> Phase 2 Black-Ice Sub-Zero Shield + Core (~50-65s authentic fight!)
    const hpBoost=diffKey==='easy'?0.85:diffKey==='normal'?0.98:diffKey==='hard'?1.08:1.18;
    b.maxhp=Math.ceil(b.maxhp*hpBoost);b.hp=b.maxhp;
  }
  if(skin==='iron'){
    b.name='IRON WARDEN';
    // Rebalance Stage 4 Miniboss HP so Iron Warden (~1930 HP on Furious) is punchier than Final Boss Storm Sovereign (~2943 HP)
    const ironScale=diffKey==='easy'?0.86:diffKey==='normal'?0.80:diffKey==='hard'?0.72:0.60;
    b.maxhp=Math.ceil(b.maxhp*ironScale);b.hp=b.maxhp;
  }
  const partFracs=skin==='rime'?[['gunL',.115],['gunR',.115],['rocketL',.075],['rocketR',.075]]:[['gunL',.09],['gunR',.09],['rocketL',.055],['rocketR',.055]];
  for(const [id,f] of partFracs){
    const hp=Math.ceil(b.maxhp*f);b._mr27.parts.push({id,hp,maxhp:hp,flash:0,rot:0,recoil:0,dead:false});
  }
  if(b._er26){b._er26.home=Math.max(b._er26.home,b.h*.5+40);b.ty=b._er26.home;}
}
function mr27Part(b,id){return b._mr27?.parts.find(p=>p.id===id);}
function mr27PivotPt(b,x,y){
  const rot=b?._bodyRot||0;
  if(!rot)return {x,y};
  const cy=b._drawY??b.y,dx=x-b.x,dy=y-cy,c=Math.cos(rot),s=Math.sin(rot);
  return {x:b.x+dx*c-dy*s,y:cy+dx*s+dy*c};
}
function mr27Shape(b,id){
  const M=b._mr27,iron=M.skin==='iron',rime=M.skin==='rime',s=id.endsWith('L')?-1:1,p=mr27Part(b,id);
  const core=id==='core',rocket=id.startsWith('rocket'),cell=core?3:rocket?(iron?2:4):iron?1:s<0?1:2;
  const dx=core?0:rocket?s*(rime?.37:iron?.35:.38):s*(rime?.205:iron?.29:.245);
  const dy=core?(rime?-.04:iron?.06:-.015):rocket?-.20:iron?.11:.16;
  const maxW=b.w*(core?(rime?.24:iron?.19:.16):rocket?.14:iron?.29:.22),maxH=b.h*(core?(rime?.25:iron?.31:.55):rocket?.34:iron?.47:.64);
  const r=MR27_ART[M.skin].cells[cell],scale=Math.min(maxW/r[2],maxH/r[3]);
  const rawX=b.x+dx*b.w,rawY=(b._drawY??b.y)+dy*b.h-(p?.recoil||0)*3;
  const pt=rime&&b._bodyRot?mr27PivotPt(b,rawX,rawY):{x:rawX,y:rawY};
  return {id,cell,x:pt.x,y:pt.y,w:r[2]*scale,h:r[3]*scale,rot:(p?.rot||0)+(rime?(b._bodyRot||0):0)};
}
const MR27_RIME_TUBES=[
  {nx:-.366,ny:.413,x0:0,x1:45},
  {nx:-.204,ny:.472,x0:45,x1:108},
  {nx:.204,ny:.472,x0:108,x1:171},
  {nx:.370,ny:.413,x0:171,x1:216}
];
function mr27RimeRackEnsure(p){
  if(!p._tubes){p._tubes=[1,1,1,1];p._tubeFlash=[0,0,0,0];p._tubeIsLaunch=[false,false,false,false];p._reloadState='ready';p._reloadT=0;p._reloadDelay=0;p._nextTube=0;}
  return p;
}
function mr27RimeRackFireTube(b,slot){
  const id=slot.endsWith('L')?'rocketL':'rocketR',p=mr27Part(b,id);
  if(!p||p.dead)return null;
  mr27RimeRackEnsure(p);
  // Pick next loaded tube (0->1->2->3); if all empty, start reload & skip
  let ti=-1;
  for(let k=0;k<4;k++){const idx=(p._nextTube+k)%4;if(p._tubes[idx]===1){ti=idx;break;}}
  if(ti<0){if(p._reloadState==='ready'){p._reloadState='empty_wait';p._reloadDelay=.38;p._reloadT=0;}return null;}
  p._tubes[ti]=0;p._tubeFlash[ti]=1;p._tubeIsLaunch[ti]=true;p._nextTube=(ti+1)%4;p.recoil=.58;
  if(p._tubes.every(v=>v===0)){p._reloadState='empty_wait';p._reloadDelay=.45;p._reloadT=0;}
  const q=mr27Shape(b,id),t=MR27_RIME_TUBES[ti];
  const lx=t.nx*q.w,ly=t.ny*q.h,c=Math.cos(q.rot),s=Math.sin(q.rot);
  return {x:q.x+lx*c-ly*s,y:q.y+lx*s+ly*c,tube:ti,part:p};
}
function mr27RimeRackStartReload(b){
  if(!b?._mr27)return;
  for(const id of ['rocketL','rocketR']){
    const p=mr27Part(b,id);if(!p||p.dead)continue;
    mr27RimeRackEnsure(p);
    if(p._tubes.some(v=>v===0)&&p._reloadState==='ready'){p._reloadState='empty_wait';p._reloadDelay=.42;p._reloadT=0;}
  }
}
function mr27IronPixelGlow(cell){
  const id='iron_pxg:'+cell;if(MR27_CACHE.has(id))return MR27_CACHE.get(id);
  let src=null,r=null;
  if(cell>=100&&typeof WC18_ART!=='undefined'){
    const a=WC18_ART.frames[cell-100];if(!a||!XART.rdy(a.key))return null;
    src=XART.get(a.key);r=[0,0,src.width,src.height];
  }else{
    if(!XART.rdy('mr27_iron'))return null;
    src=XART.get('mr27_iron');r=MR27_ART.iron.cells[cell];
  }
  if(!src||!r)return null;
  const cv=document.createElement('canvas');cv.width=r[2];cv.height=r[3];
  const g=cv.getContext('2d');g.drawImage(src,...r,0,0,cv.width,cv.height);
  try{
    const im=g.getImageData(0,0,cv.width,cv.height),d=im.data;
    for(let i=0;i<d.length;i+=4){
      if(d[i+3]<30){d[i+3]=0;continue;}
      const R=d[i],G=d[i+1],B=d[i+2];
      // Extract Iron Warden's glowing red-orange hull indicators, turret optic LEDs, breech heat vents & rocket warhead bays!
      const hot=(R>155&&(R-B)>68&&G<175)||(R>200&&G>110&&B<95);
      if(hot){
        const k=clamp((R-125)/125,.5,1);
        d[i]=255;
        d[i+1]=Math.min(255,Math.round(G*1.15+55*k));
        d[i+2]=Math.min(180,Math.round(B*.6+24*k));
        d[i+3]=Math.round(d[i+3]*k);
      }else d[i+3]=0;
    }
    g.putImageData(im,0,0);MR27_CACHE.set(id,cv);return cv;
  }catch(_e){MR27_CACHE.set(id,null);return null;}
}
function mr27RimePixelGlow(cell){
  const id='rime_pxg:'+cell;if(MR27_CACHE.has(id))return MR27_CACHE.get(id);
  if(!XART.rdy('mr27_rime'))return null;
  const src=XART.get('mr27_rime'),r=MR27_ART.rime.cells[cell];if(!r)return null;
  const cv=document.createElement('canvas');cv.width=r[2];cv.height=r[3];
  const g=cv.getContext('2d');g.drawImage(src,...r,0,0,cv.width,cv.height);
  try{
    const im=g.getImageData(0,0,cv.width,cv.height),d=im.data;
    for(let i=0;i<d.length;i+=4){
      if(d[i+3]<30){d[i+3]=0;continue;}
      const R=d[i],G=d[i+1],B=d[i+2];
      // Crisp 16-bit emissive cryo-cyan pixel extraction (ONLY saturated cyan reactor conduits, inner cannon ports & core lights — NOT white wing steel!)
      const hot=(R<155&&B>175&&G>155&&(B-R)>58)||(cell===3&&B>190&&G>180&&R>145);
      if(hot){
        const k=clamp(((B+G)*.5-120)/135,.45,1);
        d[i]=Math.min(255,Math.round(R*.55+95*k));
        d[i+1]=Math.min(255,Math.round(G*.95+70*k));
        d[i+2]=255;
        d[i+3]=Math.round(d[i+3]*k);
      }else d[i+3]=0;
    }
    g.putImageData(im,0,0);MR27_CACHE.set(id,cv);return cv;
  }catch(_e){MR27_CACHE.set(id,null);return null;}
}
function mr27RimeSyncLevel(b){
  const R=b._er26,C=b._rd19,clk=b._mr27?.clock||0;
  const laser=R?.mode==='rd19-lasers'||R?.mode==='rd19-swirl-laser'||R?.mode==='rd19-slide-ram';
  const beamLive=!!((R?.mode==='rd19-lasers'||R?.mode==='rd19-swirl-laser')&&C?.beam?.released&&R.t<R.warm+C.beam.active);
  const od=clamp(C?.overdrive||0,0,1),berserk=!!C?.berserk,shieldOn=(C?.shieldHp||0)>0;
  const windup=(R?.mode==='rd19-lasers'||R?.mode==='rd19-swirl-laser')&&R.t<R.warm?clamp(R.t/Math.max(.05,R.warm),0,1):od;
  const charge=Math.max(C?.charge||0,b._sa14?.glow||0,windup,beamLive?1:0,od,shieldOn?.78:(berserk?.48:0));
  const exposed=!!C?.exposed;
  // Rapid Chronos-style stepped triangle strobe (10Hz idle -> 18Hz Sub-Zero Shield -> 14-44Hz accelerating overdrive!)
  const rate=od>0?(14+od*30):beamLive?24:windup>0?(12+windup*14):shieldOn?18:(exposed||berserk)?16:10;
  const chronosPulse=2-Math.abs(2-Math.floor(clk*rate)%4); // 0, 1, 2, 1
  const qWave=chronosPulse/2;
  return {charge,windup,beamLive,exposed,od,shieldOn,qWave,chronosPulse,clk};
}
function mr27RimeRackDraw(b,part,q,flash){
  if(!XART.rdy('i31_rime_rack_empty')||!XART.rdy('i31_rime_rack_reloading')||!XART.rdy('i31_rime_rack_loaded'))return false;
  mr27RimeRackEnsure(part);
  const imE=XART.get('i31_rime_rack_empty'),imR=XART.get('i31_rime_rack_reloading'),imL=XART.get('i31_rime_rack_loaded');
  const sw=imL.width||216,sh=imL.height||356;
  ctx.save();ctx.imageSmoothingEnabled=false;ctx.translate(q.x,q.y);ctx.rotate(q.rot||0);
  // Draw each of the 4 modular missile tube columns in its exact live state (loaded / empty / sliding reload)
  for(let k=0;k<4;k++){
    const t=MR27_RIME_TUBES[k],sx=t.x0,cw=t.x1-t.x0;
    const dx=-q.w/2+(sx/sw)*q.w,dw=(cw/sw)*q.w;
    let src=imL;
    if(part._tubes[k]===0){
      if(part._reloadState==='reloading'){
        const u=clamp(part._reloadT/.95,0,1);
        const stagger=(k===0||k===3)?0:.16;
        const local=clamp((u-stagger)/.78,0,1);
        src=local<.18?imE:local<.86?imR:imL;
      }else src=imE;
    }
    ctx.drawImage(src,sx,0,cw,sh,dx,-q.h/2,dw,q.h);
  }
  // Crisp mechanical reload rail cyan gleam
  if(part._reloadState==='reloading'){
    const u=clamp(part._reloadT/.95,0,1);
    ctx.save();ctx.globalCompositeOperation='lighter';
    ctx.globalAlpha=.42*Math.sin(u*Math.PI);
    const gy=-q.h*.25+u*q.h*.68;
    const gr=ctx.createLinearGradient(0,gy-10,0,gy+10);
    gr.addColorStop(0,'rgba(40,220,255,0)');gr.addColorStop(.5,'rgba(170,250,255,0.95)');gr.addColorStop(1,'rgba(40,220,255,0)');
    ctx.fillStyle=gr;ctx.fillRect(-q.w*.46,gy-10,q.w*.92,20);
    ctx.restore();
  }
  // HQ 16-bit Cryo Rocket Launcher Ignition Muzzle Flash (cryo_rocket_muzzle_strip.png) at each exact fired tube mouth!
  const rktMz=XART.rdy('i31_rime_rocket_muzzle')?XART.get('i31_rime_rocket_muzzle'):null;
  for(let k=0;k<4;k++){
    const tf=part._tubeFlash[k]||0;if(tf<=.02)continue;
    const t=MR27_RIME_TUBES[k],tx=t.nx*q.w,ty=t.ny*q.h;
    if(rktMz&&part._tubeIsLaunch?.[k]){
      const prog=clamp(1-tf,0,.999),fi=Math.min(3,Math.floor(prog*4));
      const fw=Math.floor(rktMz.width/4),fh=rktMz.height,sz=58;
      ctx.save();ctx.imageSmoothingEnabled=false;
      // Subtle deep-sapphire contrast rim so the cyan rocket blast & frost shock-ring pop cleanly over the icy-white wing armor!
      const bgR=18*(1-prog*.35);
      const bgr=ctx.createRadialGradient(tx,ty+14,2,tx,ty+14,bgR);
      bgr.addColorStop(0,'rgba(4,24,68,0.62)');bgr.addColorStop(1,'rgba(4,24,68,0)');
      ctx.fillStyle=bgr;ctx.beginPath();ctx.arc(tx,ty+14,bgR,0,TAU);ctx.fill();
      ctx.drawImage(rktMz,fi*fw,0,fw,fh,Math.round(tx-sz/2),Math.round(ty-3),sz,sz);
      ctx.globalCompositeOperation='lighter';ctx.globalAlpha=.48;
      ctx.drawImage(rktMz,fi*fw,0,fw,fh,Math.round(tx-sz/2),Math.round(ty-3),sz,sz);
      ctx.restore();
    }else{
      const rad=6+10*tf;
      ctx.save();ctx.globalCompositeOperation='lighter';ctx.globalAlpha=clamp(tf,0,1);
      ctx.fillStyle='#9cf8ff';ctx.fillRect(Math.round(tx-rad*.4),Math.round(ty-rad*.4),Math.round(rad*.8),Math.round(rad*.8));
      ctx.restore();
    }
  }
  if(flash>0){
    const fc=hitFlashColor(part||b,'#ffffff');
    const isFire=fc==='#ff3b30';
    const rkId='rime_rack_tint:'+fc;
    let tintIm=MR27_CACHE.get(rkId);
    if(!tintIm&&imL){
      const cv=document.createElement('canvas');cv.width=sw;cv.height=sh;
      const g=cv.getContext('2d');g.drawImage(imL,0,0,sw,sh);
      g.globalCompositeOperation='source-in';g.fillStyle=fc;g.fillRect(0,0,sw,sh);
      MR27_CACHE.set(rkId,cv);tintIm=cv;
    }
    if(tintIm){ctx.globalAlpha=Math.min(isFire?.90:.52,flash*(isFire?7.5:4.0));ctx.drawImage(tintIm,-q.w/2,-q.h/2,q.w,q.h);}
  }
  ctx.restore();
  return true;
}
function mr27Mount(b,slot){
  if(b?._mr27?.skin==='rime'&&(slot==='C'||slot==='INNER_L'||slot==='INNER_R')){
    const shape=MR27_ART.rime.cells[0],scale=Math.min(b.w/shape[2],b.h/shape[3]),ww=shape[2]*scale,hh=shape[3]*scale;
    const cy=b._drawY??b.y;
    if(slot==='C')return mr27PivotPt(b,b.x,cy+hh*.465);
    const s=slot==='INNER_L'?-1:1;
    return mr27PivotPt(b,b.x+s*ww*.129,cy+hh*.342);
  }
  const id=/ROCKET/.test(slot)?(slot.endsWith('L')?'rocketL':'rocketR'):['L','L0','L1','LW','CL','gunL'].includes(slot)?'gunL':['R','R0','R1','RW','CR','gunR'].includes(slot)?'gunR':'core';
  const p=mr27Shape(b,id),a=p.rot+Math.PI/2,offset=/^[LR][01]$/.test(slot)?(slot.endsWith('0')?-1:1)*p.w*.128:0;return {x:p.x+Math.cos(a)*p.h*.48+Math.cos(p.rot)*offset,y:p.y+Math.sin(a)*p.h*.48+Math.sin(p.rot)*offset};
}
function mr27CanFire(b,slot){if(!b?._mr27||typeof slot!=='string')return true;const id=/ROCKET/.test(slot)?(slot.endsWith('L')?'rocketL':'rocketR'):['L','L0','L1','LW','CL','gunL'].includes(slot)?'gunL':['R','R0','R1','RW','CR','gunR'].includes(slot)?'gunR':null;return !id||!mr27Part(b,id)?.dead;}
function mr27AimRot(dx,dy,limit=.52,side=0){
  const raw=Math.atan2(dy,dx)-Math.PI/2;
  const norm=Math.atan2(Math.sin(raw),Math.cos(raw));
  // Strict outward-only gimbal arc when side is specified:
  // side < 0 (gunL): straight down (0) or outward-left (+0..+limit) — NEVER inward!
  // side > 0 (gunR): straight down (0) or outward-right (-limit..0) — NEVER inward!
  if(side<0)return clamp(norm,0,limit);
  if(side>0)return clamp(norm,-limit,0);
  return clamp(norm,-limit,limit);
}
function mr27Fire(b,slot,a){
  if(!b?._mr27||typeof slot!=='string')return;
  const id=/ROCKET/.test(slot)?(slot.endsWith('L')?'rocketL':'rocketR'):['L','L0','L1','LW','CL'].includes(slot)?'gunL':['R','R0','R1','RW','CR'].includes(slot)?'gunR':null;
  const p=mr27Part(b,id);if(!p||p.dead)return;
  if(b._ship==='cryospear'){
    // Cryo Spear's guns and rocket pods are owned by one smooth turret controller in mr27Tick;
    // never hard-snap p.rot on individual shots or per-bullet spread jitter!
    p.recoil=id.startsWith('rocket')?.55:b._er26?.mode==='rd19-lasers'?1:.62;
    return;
  }
  // Iron Warden & Storm Sovereign: enforce strict outward-only gimbal arc on gunL/gunR so turrets NEVER spin 180° backwards or cross-fire!
  if(id==='gunL'||id==='gunR'){
    const side=id==='gunL'?-1:1;
    p.rot=mr27AimRot(Math.cos(a),Math.sin(a),.52,side);
    p.recoil=.78;
    return;
  }
  // Rocket pods remain fixed-forward on wings (never spin sideways/backwards)
  p.rot=0;p.recoil=.70;
}
function mr27At(b,x,y){
  if(!b||b.dead||b.enter||b._noHit)return null;
  for(const q of [...b._mr27.parts].reverse())if(!q.dead){const p=mr27Shape(b,q.id),dx=x-p.x,dy=y-p.y,c=Math.cos(p.rot),s=Math.sin(p.rot);
    if(Math.abs(dx*c+dy*s)<p.w*.52&&Math.abs(-dx*s+dy*c)<p.h*.5)return q.id;}
  return mr27HullAt(b,x,y)?'core':null;
}
/* 1017 (Mike: "I cant destroy modular pieces with my bullets"): the core is the hull that is PAINTED,
   measured offline into MR27_HULL_MASK. The old |dx|<w*.37,|dy|<h*.44 box reached ~40px below the gun
   turrets, so a round coming up from the player struck 'core' on bare road and never reached the turret. */
function mr27HullAt(b,x,y){
  const M=b._mr27,sh=MR27_ART[M.skin]?.cells?.[0];if(!sh)return false;
  const cy=b._drawY??b.y,rot=M.skin==='rime'?(b._bodyRot||0):0;
  let lx=x-b.x,ly=y-cy;
  if(rot){const c=Math.cos(-rot),s=Math.sin(-rot),nx=lx*c-ly*s,ny=lx*s+ly*c;lx=nx;ly=ny;}
  const sc=Math.min(b.w/sh[2],b.h/sh[3]),u=lx/(sh[2]*sc)+.5,v=ly/(sh[3]*sc)+.5;
  if(!(u>=0&&u<1&&v>=0&&v<1))return false;
  const G=typeof MR27_HULL_MASK!=='undefined'?MR27_HULL_MASK:null;
  let rows=G&&G.num?.[M.skin];if(G&&!rows&&G.rows[M.skin]){G.num=G.num||{};rows=G.num[M.skin]=G.rows[M.skin].map(h=>parseInt(h,16));}
  if(!rows)return Math.abs(x-b.x)<b.w*.37&&Math.abs(y-(b._drawY??b.y))<b.h*.44;
  const n=G.n,gx=Math.floor(u*n),gy=Math.floor(v*n);
  return Math.floor(rows[gy]/Math.pow(2,n-1-gx))%2===1;
}
function mr27Damage(b,dmg,x,y){
  const id=mr27At(b,x??b.x,y??b.y),p=mr27Part(b,id);if(!p)return dmg;
  const actual=Math.min(p.hp,dmg);p.hp-=actual;p._hitFlashColor=b._hitFlashColor||null;markHit(p,.2);
  if(p.hp<=0){p.dead=true;const q=mr27Shape(b,id);q.debrisImage=mr27Cell(b._mr27.skin,q.cell);b._mr27.breaks.push(id);if(typeof d27ModuleRupture==='function')d27ModuleRupture(b,p,q,'blue');b._mr27.stun=diffKey==='easy'?1.8:diffKey==='normal'?1.4:1.05;
    unitDeathFX({x:q.x,y:q.y,w:q.w,h:q.h},'turret','blue');explode(q.x,q.y,48,'blue');
    b._l23Beam=null;b._smz=null;polishLanes=polishLanes.filter(w=>w.owner!==b);groundTargetingCancel(b);
    er26Set(b,'recover');b._er26.dur=Math.max(b._er26.dur,b._mr27.stun);b._er26.from={x:b.x,y:b.y};
    er26Sound('combatStun0927','shieldBreak');shake=Math.max(shake,5);
  }
  return actual;
}
function mr27Tick(b,dt){
  mr27Init(b);const M=b._mr27;if(!M)return;M.clock+=dt;M.stun=Math.max(0,M.stun-dt);
  const R=b._er26;
  for(const p of M.parts){
    p.flash=Math.max(0,(p.flash||0)-dt);
    p.recoil=Math.max(0,(p.recoil||0)-dt*(b._ship==='cryospear'?12:10));
    if(!Number.isFinite(p.rot))p.rot=0;
    const q=mr27Shape(b,p.id);
    if(b._ship==='cryospear'){
      if(p.id.startsWith('rocket')){
        mr27RimeRackEnsure(p);
        for(let k=0;k<4;k++){p._tubeFlash[k]=Math.max(0,(p._tubeFlash[k]||0)-dt*3.8);if(p._tubeFlash[k]<=0)p._tubeIsLaunch[k]=false;}
        if(p._reloadState==='empty_wait'){
          p._reloadDelay-=dt;
          if(p._reloadDelay<=0){p._reloadState='reloading';p._reloadT=0;Audio.SFX.reload?.();}
        }else if(p._reloadState==='reloading'){
          const fastReload=b._rd19?.subZeroProfile==='ROCKET_SALVO'?.48:.95;
          p._reloadT+=dt;
          if(p._reloadT>=fastReload){
            p._tubes=[1,1,1,1];p._reloadState='ready';p._reloadT=0;p._nextTube=0;
            for(let k=0;k<4;k++){p._tubeFlash[k]=.42;p._tubeIsLaunch[k]=false;}
          }
        }
      }
      if(p.id.startsWith('gun')&&p._mgFlash){
        p._mgFlash[0]=Math.max(0,p._mgFlash[0]-dt);
        p._mgFlash[1]=Math.max(0,p._mgFlash[1]-dt);
      }
      let wanted=0,rate=6;
      if(p.id.startsWith('gun')){
        const mode=R?.mode||'recover',side=p.id==='gunL'?-1:1;
        if(mode==='sa14-mg'&&R?._sa14?.aim){
          // Outward-only aiming: gunL aims straight or left, gunR aims straight or right (NEVER cross-fires inward!)
          wanted=mr27AimRot(R._sa14.aim.x-q.x,R._sa14.aim.y-q.y,.52,side);
          rate=R.t<R.warm?9:14;
        }else if(mode==='rd19-lasers'||mode==='rd19-swirl-laser'||mode==='rd19-ram'||mode==='sa14-ice'||mode==='rd19-mortars'||mode==='rd19-furious-vortex'){
          // Side cannons are dual MG cannons — keep them poised calmly forward while center laser / swirling beam / blizzard core fires!
          wanted=0;rate=5;
        }else{
          const liveT=player&&!player.dead?player:(R?.target||player);
          wanted=liveT?mr27AimRot(liveT.x-q.x,liveT.y-q.y,.36,side):0;
          rate=3.5;
        }
      }
      const delta=Math.atan2(Math.sin(wanted-p.rot),Math.cos(wanted-p.rot));
      p.rot+=delta*Math.min(1,dt*rate);
      continue;
    }
    // Iron Warden & Storm Sovereign: smooth outward-only turret tracking (gunL: [0..+0.52], gunR: [-0.52..0], rockets: 0)
    // Eliminates backwards 180-deg spins and inward cross-firing across hull!
    const aimPt=(R?._sa14?.aim&&R?.mode==='sa14-mg')?R._sa14.aim:(R?.target||player);
    let wanted=0;
    if(p.id==='gunL'||p.id==='gunR'){
      const side=p.id==='gunL'?-1:1;
      wanted=aimPt?mr27AimRot(aimPt.x-q.x,aimPt.y-q.y,.52,side):0;
    }
    const delta=Math.atan2(Math.sin(wanted-p.rot),Math.cos(wanted-p.rot));
    p.rot+=delta*Math.min(1,dt*8);
  }
}
function mr27Targets(b,a){
  if(b.enter||b.dead||b._noHit)return;
  const S=b._s4war;
  for(const d of S?(S.mini?S.drones:S.coreTurrets):[]){
    if(d.dead||(S.mini?d.active<.82:d.materialize<.92))continue;
    const g=mr27HelperState(d);if(g.dead)continue;
    const pos=()=>({...mr27HelperGun(b,d),hp:g.hp,dead:g.dead||d.dead||b.dead});
    a.push(retinaDynamicPiece(b,'helper-gun-'+d.side,'helper weapon',pos,damage=>{
      const p=pos();_lastHitX=p.x;_lastHitY=p.y;
      if(S.mini)stage4MiniDroneDamage(b,d,damage);else stage4CoreTurretDamage(b,d,damage);
    },pos().w,pos().h));
    a[a.length-1]._part=d;   // 1017: the same drone as its escort piece - struck once (pieceKey)
  }
  const shield=b._s4war?.shield;if(shield&&(shield.active||shield.rearming))return;
  for(const p of b._mr27.parts)if(!p.dead){const pos=()=>{const q=mr27Shape(b,p.id);return {...q,hp:p.hp,dead:p.dead||b.dead||b.enter};},q=pos();
    a.push(retinaImpactTarget(b,'mr27-'+p.id,p.id,pos,q.w,q.h));}
}
function mr27CoreDraw(b,p){
  const R=b._er26,charge=R.mode!=='recover'&&R.t<(R.warm||0),skin=b._mr27.skin;
  if(skin==='storm'&&MR27_ART.corefx&&XART.rdy('mr27_corefx')){
    const cell=charge?Math.min(4,Math.floor(R.t/Math.max(.1,R.warm)*5)):5+Math.floor(b._mr27.clock*9)%3;
    mr27Blit('corefx',cell,p,b.flash,null,b);return;
  }
  const coreForm=skin==='rime'?(b._rd19?.blackIce?'blackice':(b._s3Nuclear?R.form:null)):null;
  mr27Blit(skin,3,p,b.flash,coreForm,b);
  if(skin==='rime'){
    const S=mr27RimeSyncLevel(b);
    const cg=mr27RimePixelGlow(3);
    ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.rot||0);ctx.globalCompositeOperation='lighter';ctx.imageSmoothingEnabled=false;
    // Rapid Chronos-style stepped chest-core strobe: snaps crisply across 0 -> 1 -> 2 -> 1 at 10Hz+!
    if(cg){
      const baseA=clamp(.22+S.qWave*.68+S.charge*.35+(S.beamLive?.35:0),0,1);
      ctx.globalAlpha=baseA;
      ctx.drawImage(cg,Math.round(-p.w/2),Math.round(-p.h/2),Math.round(p.w),Math.round(p.h));
      // Second blazing white-cyan flash on peak strobe step (chronosPulse === 2) or active windup/beam!
      if(S.chronosPulse===2||S.windup>.15||S.beamLive||S.charge>.40){
        const peakA=S.beamLive?(.65+S.qWave*.35):S.windup>0?(.30+S.windup*.65)*(.45+S.qWave*.55):(S.chronosPulse===2?.72:.28);
        ctx.globalAlpha=clamp(peakA,0,1);
        ctx.drawImage(cg,Math.round(-p.w*.515),Math.round(-p.h*.515),Math.round(p.w*1.03),Math.round(p.h*1.03));
      }
      // Crisp hot-white center core flash on peak pulse step (just like Chronos's chest reactor!)
      if(S.chronosPulse===2||S.beamLive){
        const whiteCore=mr27Cell('rime',3,'#b8fbff');
        if(whiteCore){
          ctx.globalAlpha=S.beamLive?.48:(S.windup>0?.42:.26);
          ctx.drawImage(whiteCore,Math.round(-p.w*.48),Math.round(-p.h*.48),Math.round(p.w*.96),Math.round(p.h*.96));
        }
      }
    }
    // Crisp pixel-stepped diamond reactor core sparkle pulsing rapidly in lockstep!
    const corePop=S.beamLive?1:S.windup>0?(.45+S.windup*.55):(.20+S.qWave*.80);
    const px=Math.max(2,Math.round(p.w*(.042+S.qWave*.028)));
    ctx.globalAlpha=clamp(corePop,0,1);
    ctx.fillStyle='#ffffff';
    ctx.fillRect(-px,-px,px*2,px*2);
    ctx.fillStyle='#5cf6ff';
    const arm=Math.round(px*(2.0+S.qWave*2.4+S.charge*1.4));
    ctx.fillRect(-arm,-1,arm*2,2);
    ctx.fillRect(-1,-arm,2,arm*2);
    ctx.restore();
  }
}
function mr27HelperState(d){if(!d._mrGun){const hp=Math.ceil(d.maxhp*.4);d._mrGun={hp,maxhp:hp,dead:false,flash:0};}return d._mrGun;}
function mr27HelperGun(b,d){
  const mini=b._s4war.mini,size=mini?(d.size||112):96,a=d.ang??Math.PI/2;
  return {x:d.x+Math.cos(a)*size*.17,y:d.y+Math.sin(a)*size*.17,w:size*.32,h:size*.62,rot:a-Math.PI/2};
}
function mr27HelperDamage(b,d,dmg){
  if(!b._mr27||d.shield>0)return dmg;const g=mr27HelperState(d),p=mr27HelperGun(b,d),dx=(_lastHitX??d.x)-p.x,dy=(_lastHitY??d.y)-p.y;
  if(!g.dead&&Math.hypot(dx,dy)<p.h*.55){g.hp-=dmg;g.flash=.18;if(g.hp<=0){g.hp=0;g.dead=true;if(typeof d27ModuleRupture==='function')d27ModuleRupture(d,g,p,'blue');unitDeathFX({x:p.x,y:p.y,w:p.w,h:p.h},'turret','blue');er26Sound('shieldBreak','expSmall');}}
  return dmg;
}
function mr27HelperDraw(b,d){
  const mini=b._s4war.mini,skin=mini?'iron':'storm',size=mini?(d.size||112):96,g=mr27HelperState(d),p=mr27HelperGun(b,d);
  mr27Blit(skin,mini?4:5,{x:d.x,y:d.y,w:size,h:mini?size*.63:size},d.flash);
  if(!g.dead)mr27Blit(skin,mini?5:1,p,d.flash);
  const core={x:d.x,y:d.y-size*.13,w:size*.16,h:size*.33,flash:d.flash};if(mini)mr27Blit(skin,3,core,d.flash);else mr27CoreDraw(b,core);
  if(d.shield>0){const k='s4w_lightning_shield_'+Math.floor(b._mr27.clock*12)%12;if(XART.rdy(k)){ctx.save();ctx.globalCompositeOperation='lighter';ctx.globalAlpha=.28;ctx.drawImage(XART.get(k),d.x-size*.57,d.y-size*.57,size*1.14,size*1.14);ctx.restore();}}
}
function mr27Over(b){
  const S=b._s4war;if(!S)return;const H=S.shield;
  if(H){
    const key='s4w_lightning_shield_'+Math.floor(b._mr27.clock*12)%12;
    if((H.active||H.breakT>0)&&XART.rdy(key)){const size=b.w*1.25;ctx.save();ctx.globalCompositeOperation='lighter';ctx.globalAlpha=H.active?.34:Math.min(.34,H.breakT*.3);ctx.drawImage(XART.get(key),b.x-size/2,b.y-size/2,size,size);ctx.restore();}
    if(H.active||H.rearming)for(const n of H.nodes)if(!n.dead){
      const mat=H.active?1:clamp(n.materialize||0,0,1);if(mat<=0)continue;
      ctx.save();ctx.globalAlpha*=mat;
      mr27Blit('storm',5,{x:n.x,y:n.y,w:54,h:54},n.flash);
      mr27CoreDraw(b,{x:n.x,y:n.y,w:15,h:34,rot:(n.spin||0)/16*TAU,flash:n.flash});ctx.restore();
    }
  }
  const list=S.mini?S.drones:S.coreTurrets;for(const d of list||[])if(!d.dead&&(S.mini?d.active>.1:d.materialize>.1))mr27HelperDraw(b,d);
}
function mr27Draw(b){
  mr27Init(b);const M=b._mr27;if(!XART.rdy('mr27_'+M.skin))return false;
  if(b._l23Beam)l23BossBeamDraw(b);
  const shape=MR27_ART[M.skin].cells[0],scale=Math.min(b.w/shape[2],b.h/shape[3]),form=M.skin==='rime'?(b._rd19?.blackIce?'blackice':(b._s3Nuclear?b._er26.form:null)):null;
  const hullRot=M.skin==='rime'?(b._bodyRot||0):0,cy=b._drawY??b.y;
  mr27Blit(M.skin,0,{x:b.x,y:cy,w:shape[2]*scale,h:shape[3]*scale,rot:hullRot},b.flash,form,b);
  if(M.skin==='iron'){
    const hg=mr27IronPixelGlow(0);
    if(hg){
      const R=b._er26,firing=R&&(R.mode==='sa14-mg'||R.mode==='sa14-rockets'||R.mode==='sa14-corefan');
      const pulse=.45+.55*Math.sin((M.clock||0)*(firing?14:5.5));
      ctx.save();ctx.translate(b.x,cy);ctx.globalCompositeOperation='lighter';ctx.imageSmoothingEnabled=false;
      ctx.globalAlpha=clamp(.34+pulse*.34+(firing?.28:0),0,.95);
      ctx.drawImage(hg,Math.round(-shape[2]*scale/2),Math.round(-shape[3]*scale/2),Math.round(shape[2]*scale),Math.round(shape[3]*scale));
      ctx.restore();
    }
  }
  if(M.skin==='rime'){
    const hg=mr27RimePixelGlow(0),S=mr27RimeSyncLevel(b);
    if(hg){
      ctx.save();ctx.translate(b.x,cy);ctx.rotate(hullRot);ctx.globalCompositeOperation='lighter';ctx.imageSmoothingEnabled=false;
      const biBoost=b._rd19?.blackIce?.34:0;
      ctx.globalAlpha=clamp(.28+S.qWave*.26+S.charge*.48+(S.beamLive?.35:0)+biBoost,0,1);
      ctx.drawImage(hg,Math.round(-shape[2]*scale/2),Math.round(-shape[3]*scale/2),Math.round(shape[2]*scale),Math.round(shape[3]*scale));
      if(b._rd19?.blackIce){
        // Extra electric Black-Ice obsidian-cyan neon glow pulse across all hull conduits!
        ctx.globalAlpha=clamp(.26+S.qWave*.46,0,.85);
        ctx.drawImage(hg,Math.round(-shape[2]*scale*.51),Math.round(-shape[3]*scale*.51),Math.round(shape[2]*scale*1.02),Math.round(shape[3]*scale*1.02));
      }
      ctx.restore();
    }
  }
  // The named lightning weapon is drawn once by its dedicated core renderer.
  for(const q of M.parts)if(!q.dead&&q.id!=='lightning'){
    const p=mr27Shape(b,q.id),fl=M.skin==='rime'?(q.flash||0):Math.max(q.flash,b.flash||0);
    if(M.skin==='rime'&&q.id.startsWith('rocket')&&mr27RimeRackDraw(b,q,p,fl))continue;
    mr27Blit(M.skin,p.cell,p,fl,form,M.skin==='rime'?q:b);
    if(M.skin==='iron'){
      // Zero-Gen warm orange-red indicator light & warhead bay glow on Iron Warden's twin MG turrets, center gun & rocket pods!
      const ig=mr27IronPixelGlow(p.cell);
      if(ig){
        const R=b._er26,activePart=(R?.mode==='sa14-mg'&&q.id.startsWith('gun'))||(R?.mode==='sa14-rockets'&&q.id.startsWith('rocket'));
        const pulse=.45+.55*Math.sin((M.clock||0)*(activePart?16:6)+(q.id.endsWith('R')?1.5:0));
        ctx.save();ctx.globalCompositeOperation='lighter';ctx.imageSmoothingEnabled=false;
        ctx.translate(p.x,p.y);ctx.rotate(p.rot||0);
        ctx.globalAlpha=clamp(.35+pulse*.35+(activePart?.32:0),0,.96);
        ctx.drawImage(ig,-p.w/2,-p.h/2,p.w,p.h);
        // Fiery rocket pod bay glow halo while locking / firing Retina missiles!
        if(q.id.startsWith('rocket')&&R?.mode==='sa14-rockets'){
          const g=ctx.createRadialGradient(0,0,2,0,0,p.w*.85);
          g.addColorStop(0,'rgba(255,210,110,'+(0.55+pulse*.35).toFixed(3)+')');
          g.addColorStop(0.5,'rgba(255,95,20,'+(0.32+pulse*.22).toFixed(3)+')');
          g.addColorStop(1,'rgba(255,50,0,0)');
          ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,0,p.w*.85,0,Math.PI*2);ctx.fill();
        }
        ctx.restore();
      }
    }
    if(M.skin==='rime'&&q.id.startsWith('gun')){
      // Synced crisp 16-bit pixel glow on the dual MG turret cyan coils & optic domes!
      const gg=mr27RimePixelGlow(p.cell),S=mr27RimeSyncLevel(b);
      if(gg){
        const firing=!!(q._mgFlash&&(q._mgFlash[0]>0||q._mgFlash[1]>0));
        ctx.save();ctx.globalCompositeOperation='lighter';ctx.imageSmoothingEnabled=false;
        ctx.translate(p.x,p.y);ctx.rotate(p.rot||0);
        ctx.globalAlpha=clamp(.26+S.qWave*.24+S.charge*.38+(firing?.45:0),0,.92);
        ctx.drawImage(gg,-p.w/2,-p.h/2,p.w,p.h);
        ctx.restore();
      }
      // HQ 16-bit Dual Machine Gun Muzzle Flashes (cryo_mg_muzzle_strip.png) anchored to BOTH barrels (L0/L1 & R0/R1)!
      if(q._mgFlash&&XART.rdy('i31_rime_mg_muzzle')){
        const im=XART.get('i31_rime_mg_muzzle'),fw=Math.floor(im.width/4),fh=im.height;
        const side=q.id==='gunL'?'L':'R';
        for(let bi=0;bi<2;bi++){
          const ft=q._mgFlash[bi]||0;if(ft<=0)continue;
          const prog=clamp(1-ft/.13,0,.999),fi=Math.min(3,Math.floor(prog*4));
          const tip=mr27Mount(b,side+bi),sz=36;
          ctx.save();ctx.translate(tip.x,tip.y);ctx.rotate(p.rot||0);ctx.imageSmoothingEnabled=false;
          ctx.drawImage(im,fi*fw,0,fw,fh,-sz/2,-3,sz,sz);
          ctx.globalCompositeOperation='lighter';ctx.globalAlpha=.45;
          ctx.drawImage(im,fi*fw,0,fw,fh,-sz/2,-3,sz,sz);
          ctx.restore();
        }
      }
    }
  }
  mr27CoreDraw(b,mr27Shape(b,'core'));
  if(M.skin==='rime'&&b._l23Beam&&!b._l23Beam.released){const B=b._l23Beam,k=clamp(B.t/B.warm,0,1),key='l23fx_rime_orb_'+(Math.floor(M.clock*16)%8);
    if(XART.rdy(key))for(const slot of B.slots){const p=shipBossMount(b,slot),s=12+k*17;ctx.save();ctx.globalAlpha=.5+k*.5;ctx.drawImage(XART.get(key),p.x-s/2,p.y-s/2,s,s);ctx.restore();}}
  mr27Over(b);er26Draw(b);shipBossMuzzleDraw(b);M.draws++;return true;
}

/* One Earth bomber; two modular Tempest skins for the space pursuit. */
function mr27BomberSetup(b){
  if(!b._bomber)return;const B=b._bomber;B.space=run.stage===5;B.skin=B.space?'space':null;
  B.variant=B.space&&['hard','furious','insanity'].includes(diffKey)?1:0;b.name=B.space?(B.variant?'TEMPEST SILVER ECLIPSE':'TEMPEST VOID ECLIPSE'):'ECLIPSE SIEGE BOMBER';
  if(B.space&&(diffKey==='furious'||diffKey==='insanity'))b.name='TEMPEST CRIMSON ECLIPSE';
  const mul=DR15.keys.includes(diffKey)?difficultyEnhancement15():diffKey==='easy'?.52:1.5;
  const durability=B.space?1:1.10;B.core=B.coreMax=Math.ceil(1050*mul*durability);for(const p of B.parts)p.hp=p.max=p.maxhp=Math.ceil(250*mul*durability);
  b.hp=b.maxhp=B.core+B.parts.reduce((a,p)=>a+p.hp,0);b.w=VW*.5;b.h=B.space?b.w*.83:b.w*.62;
  if(B.space){XART.rdy('mr27_space');XART.rdy('tlv_beam');for(let i=0;i<8;i++)XART.rdy('l23fx_rime_mg_'+i);}
}
function mr27SpaceParts(b){
  const B=b._bomber,W=b.w,H=b.h,defs=[['core',B.variant,0,0,W,H],['engineL',3,-W*.135,H*.35,W*.18,H*.24],['engineR',3,W*.135,H*.35,W*.18,H*.24],['laserL',2,-W*.215,-H*.02,W*.115,H*.72],['laserR',2,W*.215,-H*.02,W*.115,H*.72]];
  return defs.map(([id,cell,dx,dy,w,h])=>({id,cell,x:b.x+dx,y:b.y+dy,w,h,pool:id==='core'?null:B.parts.find(p=>p.id===id)}));
}
function mr27SpaceDraw(b){
  const B=b._bomber;if(!XART.rdy('mr27_space'))return false;const form=typeof d27FuriousBomber==='function'&&d27FuriousBomber(b)?'fury':null;
  for(const p of mr27SpaceParts(b))if(!p.pool||p.pool.hp>0){mr27Blit('space',p.cell,p,p.pool?p.pool.flash:b.flash,form);
    if(p.id.startsWith('engine')&&typeof d27MuzzleDraw==='function')d27MuzzleDraw(ctx,'exhaust',p.x,p.y+p.h*.42,Math.PI/2,(B.clock*12)%1,78,form?'#ff3922':null);}
  mr27Blit('space',4,{x:b.x,y:b.y+b.h*.03,w:b.w*.1,h:b.h*.31},b.flash,form,b);
  if(B.mode==='bombs')mr27Blit('space',5,{x:b.x,y:b.y+b.h*.27,w:b.w*.17,h:b.h*.22},0,form);
  for(const q of B.bombs)if(q.t>0&&q.t<q.warn&&XART.rdy('lz_bomb')){const u=clamp(q.t/q.warn,0,1);ctx.save();ctx.translate(lerp(q._polishBomb.x,q.x,u),lerp(q._polishBomb.y,q.y,u));ctx.rotate(Math.PI);ctx.drawImage(XART.get('lz_bomb'),-8,-20,16,40);ctx.restore();}
  return true;
}
function mr27TrueRoute(){return diffKey==='furious'||diffKey==='insanity';}
