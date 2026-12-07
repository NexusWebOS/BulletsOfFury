'use strict';
/* FW1206 - Siege Fortress reactor window you can read and reach, December 6, 2026 (Claude Code).
   Stages 6-9 audit P3 (docs/STAGES_6_9_AUDIT_1206.md), Mike approved "Yes, do Fortress".
   The Stage 6 miniboss (WARHIVE SIEGE FORTRESS, siegefortress17; Normal/Hard - Furious swaps in
   Razorwake) opens its reactor only after all eight modules are down (six laser batteries, two
   turbines; fortress_red_1028), and from then on it stays open. Measured problem: the hull hovers at
   y ~72 on the 512 view, so the turbines (~y 46) and the reactor (~y 69) sit beyond a flamethrower
   (reach ~245 px) held near the bottom, and nothing on screen says how many modules are left.
   This layer changes presentation and position only:
     - a MODULES LEFT counter under the fortress and a pulse on every module still alive;
     - once every battery is down the hull settles 60 px lower; once the reactor is open, 80 px;
     - REACTOR OPEN flash, a pulsing glow on the open core and the native SHOOT prompt.
   HP, budgets, the eight-module rule, attacks and native death are unchanged (fortress_red_1028,
   stage6_reactor_1018, stage6_carrier_1013 still own them). window.FW1206_OFF=1 disables it. */
const FW1206={base:{tick:warhiveTick,drawMini:drawSubBoss,reactor:er23Fortress},events:[]};
const FW1206_DROP={batteries:60,open:80};
function fwOwn(b){return !window.FW1206_OFF&&typeof s6f28Own==='function'&&s6f28Own(b)&&!b.dead;}
function fwLog(b,event,data={}){FW1206.events.push({event,t:+(b?.t||0).toFixed(2),...data});if(FW1206.events.length>300)FW1206.events.shift();}
function fwState(b){return b._fw1206||(b._fw1206={drop:0,batteriesDown:false,open:false,flash:0,left:8,_stepped:false});}
function fwLeft(b){return s6f28Parts(b).filter(p=>!p.dead).length;}
function fwStep(b,dt){
 const C=b._cargo13,S=fwState(b);S._stepped=true;
 const stepDt=Math.min(.05,Math.max(0,dt||0)),open=sc13Open(b),batteries=C.guns.every(g=>g.dead);
 const left=fwLeft(b);if(left!==S.left){S.left=left;fwLog(b,'module',{left});}
 if(batteries&&!S.batteriesDown){S.batteriesDown=true;fwLog(b,'batteries-down');}
 if(open&&!S.open){S.open=true;S.flash=2.2;fwLog(b,'reactor-open',{drop:+S.drop.toFixed(1)});combatAudio0927(b,'shieldBreakCombat',.8);shake=Math.max(shake,2.5);}
 S.flash=Math.max(0,S.flash-stepDt);
 // Position only: the native mover sets C.y absolutely every frame, so the offset never accumulates.
 // Applied before er23Fortress runs so reactor aim, warnings and shot origins match the lowered core.
 const want=open?FW1206_DROP.open:batteries?FW1206_DROP.batteries:0;
 S.drop+=(want-S.drop)*Math.min(1,stepDt*1.6);
 if(C.mode!=='arrive'&&S.drop>.01){C.y+=S.drop;sc13Sync(b);}
}
er23Fortress=function(b,dt){
 if(fwOwn(b)&&b._cargo13?.ready&&!fwState(b)._stepped)fwStep(b,dt);
 return FW1206.base.reactor.apply(this,arguments);
};
warhiveTick=function(b,dt){
 if(fwOwn(b))fwState(b)._stepped=false;
 const out=FW1206.base.tick.apply(this,arguments);
 if(fwOwn(b)&&b._cargo13?.ready&&!fwState(b)._stepped)fwStep(b,dt);
 return out;
};
function fwModulePulse(b){
 const k=.5+.5*Math.sin((b.t||0)*7);ctx.save();ctx.globalCompositeOperation='lighter';
 for(const p of s6f28Parts(b)){if(p.dead)continue;const q=s6f28Point(b,p),fan=typeof p.id==='string',r=fan?40*sc13Scale(b)+8:20;
  ctx.strokeStyle=`rgba(255,${fan?190:120},60,${.25+.35*k})`;ctx.lineWidth=2;ctx.beginPath();ctx.arc(Math.round(q.x),Math.round(q.y+(fan?0:9)),r,0,TAU);ctx.stroke();}
 ctx.restore();
}
function fwCoreGlow(b,S){
 const c=sc13Core(b),k=.5+.5*Math.sin((b.t||0)*9);ctx.save();ctx.globalCompositeOperation='lighter';
 for(const [r,a] of [[58,.10],[40,.16],[24,.24]]){ctx.fillStyle=`rgba(255,${90+Math.round(80*k)},50,${a*(.6+.6*k)})`;ctx.beginPath();ctx.arc(c.x,c.y,r+4*k,0,TAU);ctx.fill();}
 ctx.strokeStyle=`rgba(255,230,150,${.45+.4*k})`;ctx.lineWidth=2;ctx.beginPath();ctx.arc(Math.round(c.x),Math.round(c.y),46+6*k,0,TAU);ctx.stroke();ctx.restore();
 if(!(typeof hudCallout!=='undefined'&&hudCallout)&&Math.floor((b.t||0)*2)%3!==2)bossShootGraphic(c.x,Math.max(viewTopY()+116,c.y-32));
}
drawSubBoss=function(){
 const out=FW1206.base.drawMini.apply(this,arguments),b=subBoss;
 if(!fwOwn(b)||!b._cargo13?.ready||b._cargo13.mode==='arrive')return out;
 const S=fwState(b),C=b._cargo13,labelY=Math.min(VH-120,C.y+sc13Scale(b)*208);
 if(!S.open){fwModulePulse(b);
  const txt='MODULES LEFT '+S.left;
  campText(txt,C.x+1,labelY+2,12,'#101523');campText(txt,C.x,labelY,12,S.left<=2?'#ffdc82':'#ff9a5a');}
 else fwCoreGlow(b,S);
 if(S.flash>0&&Math.floor(S.flash*6)%2===0){
  campText('REACTOR OPEN',C.x+1,labelY+2,18,'#101523');campText('REACTOR OPEN',C.x,labelY,18,'#ffdc82');}
 return out;
};
globalThis.BOF_FORTRESS_WINDOW_1206=FW1206;
