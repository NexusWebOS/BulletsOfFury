"use strict";
/* Regular sortie tells use the same measured lanes as their real shots.
   Short spokes show a spinner's next pulse without painting the entire arena. */
function s9fOnScreen(e){
 const y=e._drawY??e.y,margin=e._s911.sortie?Math.min(32,s911M(e).span*.16):6;
 return e.x>camLeftX()+margin&&e.x<camRightX()-margin&&y>viewTopY()+margin&&y<VH-margin;
}
function s9fMuzzleInView(p){
 return p.x>=camLeftX()+4&&p.x<=camRightX()-4&&p.y>=viewTopY()+4&&p.y<=VH-4;
}
function s9fDraw(e){
 const A=e._s911,P=S911_SORTIES[A.model];
 if(!P||A.cancelled||!s9fOnScreen(e))return;
 if(P.pursuit){
  for(const p of A.lanes)combatWarningDraw(e,{x:p.x,y:p.y,ex:p.x+Math.cos(p.angle)*p.len,
   ey:p.y+Math.sin(p.angle)*p.len,width:p.width,len:p.len,progress:clamp(1-(A.waveAt-A.age)/.42,0,1),fieldOnly:true});
  return;
 }
 const charging=A.phase==='tell';
 const pulse=P.rays&&A.phase==='fire'&&A.beat>0&&A.beat<.21;
 if(!charging&&!pulse)return;
 const progress=charging?clamp(A.t/P.warm,0,1):clamp(1-A.beat/.21,0,1)*.76;
 const ports=new Set();
 for(const p of A.lanes){
  const fan=p.spread>0;
  if(fan&&ports.has(p.index))continue;
  if(fan)ports.add(p.index);
  const angle=fan?p.warningAngle:p.angle;
  combatWarningDraw(e,{x:p.x,y:p.y,ex:p.x+Math.cos(angle)*p.len,ey:p.y+Math.sin(angle)*p.len,
   width:p.width+(fan?p.spread*118:0),len:p.len,progress,alpha:P.rays?.56:undefined,fieldOnly:true});
 }
}
