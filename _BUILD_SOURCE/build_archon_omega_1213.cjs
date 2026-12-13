// 16 frames, 44x600 straight shaft and 48x48 circular cap, pivot (24,24).
// Run from repo root with node _BUILD_SOURCE/build_archon_omega_1213.cjs [ffmpeg].
const fs=require('fs'),{execFileSync}=require('child_process');
const ff=(...args)=>execFileSync(process.argv[2]||'ffmpeg',['-loglevel','error',...args],{maxBuffer:16<<20});
const art=require('vm').runInNewContext(fs.readFileSync('assets/neural_optics_art_1030.js','utf8')+';NB80_ART');
const pages={},width=16*48,height=648,buf=Buffer.alloc(width*height*4);
// Preserve the hot center and stepped shadow ramps of the real eye laser.
const palette=[[38,4,70],[77,12,135],[122,25,199],[205,52,241],[255,144,246],[255,244,255]];
for(const [i,a] of art.banks.beam_5.entries()){
 const page=art.pages[a.key],src=pages[a.key]??=ff('-i',page.path,'-pix_fmt','rgba','-f','rawvideo','-');
 const [sx,sy,w,h]=a.rect;
 if(w!==44||h!==600||i>=16)throw Error('Check NB80 beam layout');
 function sample(x,y,u,v){
  const p=((sy+v)*page.w+sx+u)*4,d=(y*width+48*i+x)*4;
  const lum=(src[p]*.3+src[p+1]*.6+src[p+2]*.1);
  const c=palette[Math.min(5,Math.floor(lum/46))];
  buf.set([...c,src[p+3]],d);
 }
 for(let y=0;y<h;y++)for(let x=0;x<w;x++)sample(x+2,y+48,x,y);
 // Wrap successive rows around the lens. A full revolution advances exactly
 // 16 frames. Radial shear gives the bright edge a spiral as it charges.
 for(let y=0;y<48;y++)for(let x=0;x<48;x++){
  const dx=x-23.5,dy=y-23.5,r=Math.hypot(dx,dy);
  if(r>=21)continue;
  const t=Math.atan2(dy,dx)/(2*Math.PI)+i/16+r/25+1;
  sample(x,y,21-Math.floor(r),40+Math.floor((t%1)*480));
 }
}
fs.writeFileSync('assets/game/levels/stage_08/boss/archon_1212/omega.png',
 execFileSync(process.argv[2]||'ffmpeg',['-loglevel','error','-f','rawvideo','-pix_fmt','rgba','-s',width+'x'+height,
 '-i','-','-frames:v','1','-f','image2pipe','-vcodec','png','-'],{input:buf}));
