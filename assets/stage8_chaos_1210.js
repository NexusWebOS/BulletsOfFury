'use strict';
/* stage8_chaos_1210 (S8C10): Stage 8 demonic Chronos palette, purple rage, Neural Archon sweeping
   eye passes, morph pulse and orbiting Dracodia clouds. window.S8C10_OFF=1 disables. */
(function(){
if(typeof RD74_ART==='undefined'||typeof NB23_ART==='undefined')return;
const OFF=()=>!!window.S8C10_OFF;
const DIR='assets/game/shared/combat/dracodia_chronos_1210/';
// 1. demonic palette: repoint every non-hit Chronos copy bank/effect (hit silhouettes stay authored)
const orig={};
for(const a of [...Object.values(RD74_ART.banks),...Object.values(RD74_ART.effects)]){const path=a&&(a.path||XART._src[a.key]);if(typeof path!=='string'||!a.key||!path.includes('dracodia_chronos_1030/'))continue;if(path.endsWith('wave_purple.webp'))continue;orig[a.key]=path;}
function s8cApplyArt(){for(const k in orig){const want=OFF()?orig[k]:DIR+String(orig[k]).split('/').pop();if(XART._src[k]!==want){XART._src[k]=want;if(XART.img)delete XART.img[k];}}}
s8cApplyArt();
// rage is purple: impact explosions and the red wave pick the purple family
const S8C={passes:0,morphs:0,clouds:0};window.S8C10=S8C;
if(typeof rd74Impact==='function'){const base=rd74Impact;rd74Impact=function(b,A,i){const ex=explode;if(!OFF())explode=(x,y,r,c)=>ex(x,y,r,c==='red'?'purple':c);try{return base.apply(this,arguments);}finally{explode=ex;}};}
// 2. Neural Archon: sweeping eye pass during eyeExpansion
const DIFFK=()=>Math.min(2,typeof v18Diff==='function'?v18Diff():1);
if(typeof nb23AttackTick==='function'){const base=nb23AttackTick;nb23AttackTick=function(b,dt){const N=b._r30&&b._r30.v18,P=N&&N.attack;
 if(!OFF()&&P&&P.type==='eyeExpansion'&&P.origin){if(!P._s8){P._s8=true;const L=camLeftX()+110,R=camRightX()-110,left=player.x>(L+R)/2;const reach=[.32,.42,.52][DIFFK()];P._s8a=left?L:R;P._s8b=left?L+(R-L)*reach:R-(R-L)*reach;P._s8o=P.origin.x;S8C.passes++;}
  const u=P.t-P.tell,k=u<0?0:clamp(u/Math.max(.1,P.active),0,1);P.origin.x=lerp(P._s8a,P._s8b,k*k*(3-2*k));}
 return base.apply(this,arguments);};}
// warning: draw the far end of the committed sweep too, so the full burned band is telegraphed
if(typeof nb23Warnings==='function'){const base=nb23Warnings;nb23Warnings=function(b,P){base.apply(this,arguments);if(OFF()||P.type!=='eyeExpansion'||!P._s8||P.t>=P.tell)return;const c=P.t/P.tell<.4?'green':P.t/P.tell<.74?'yellow':'red',dx=P._s8b-b.x;for(const e of nb23Eyes(b))nb23Blit(nb23Cell('warn_laser_'+c),e.x+dx,e.y);};}
// 3. morph pulse (frame-stepped scale-up) and orbiting clouds
if(typeof nb23Body==='function'){const base=nb23Body;nb23Body=function(b){if(OFF())return base.apply(this,arguments);const N=b._r30&&b._r30.v18,age=N?N.brainAge||0:0;
 const P=N&&N.attack,cyc=age%9,step=(!P&&cyc>7)?Math.floor((cyc-7)/2*6)/6:0,s=1+Math.sin(step*Math.PI)*.22;
 const back=[],front=[];if(NB23_ART.banks.cloud){const n=5;for(let i=0;i<n;i++){const a=age*1.4+i*TAU/n,y=Math.sin(a)*34;(y<0?back:front).push({x:b.x+Math.cos(a)*150,y:b.y+y,f:(Math.floor(age*12)+i*2)%NB23_ART.banks.cloud.length});}}
 const cloud=q=>{ctx.save();ctx.globalAlpha=.85;ctx.translate(q.x,q.y);ctx.scale(.5,.5);nb23Blit(NB23_ART.banks.cloud[q.f],0,0);ctx.restore();S8C.clouds++;};
 back.forEach(cloud);let r;if(s!==1){S8C.morphs++;ctx.save();ctx.translate(b.x,b.y);ctx.scale(s,s);ctx.translate(-b.x,-b.y);r=base.apply(this,arguments);ctx.restore();}else r=base.apply(this,arguments);front.forEach(cloud);return r;};}
// float: livelier floating bob between attacks
if(typeof nb23Float==='function'){const base=nb23Float;nb23Float=function(b){base.apply(this,arguments);if(OFF())return;const t=b._r30.v18.brainAge;b.x=clamp(b.x+Math.sin(t*2.3)*22,camLeftX()+125,camRightX()-125);b.y+=Math.sin(t*3.1)*7;};}
})();
