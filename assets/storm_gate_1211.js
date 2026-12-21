'use strict';
/* SG1211 - Storm Sovereign MK II gate made readable, December 11, 2026 (Claude Code).
   Measured (Edge, Normal, invulnerable Cole lv3 firing at the hull): 133 s kill, 65 s at 100% while
   the four generator nodes held the shield, then 50 s parked at exactly 50% after the 50% rearm.
   Nothing on screen said the generators were the objective, and the red ball fans (p4BallLanes:
   nine full-width lanes on Normal, no gap) painted nearly the whole lower screen.
   The gate itself is Mike's design and stays: nodes -> shield -> hull, the 50% rearm with the
   lightning helper pair, the 25% chase. This layer only:
     1. MARKS what to shoot while the hull is sealed: the native Retina seek reticle (pilot tint)
        spins on every live generator, the native SHOOT! prompt (boss_shoot_prompt) blinks over the
        nearest one, a GENERATORS LEFT counter sits under the hull; live helper jets get the same
        reticle without the prompt (they are a threat, not the key). One radio hint per seal through
        the existing Storm Assault comms (st18Say) if the seal has stood 7 s without a node falling.
     2. HP IS NOT CHANGED. A bot that aims at the live generators opens each seal in 5-6 s on Normal
        and Hard (whole fight ~30 s); the helper pair never gates the hull (hull HP falls below 50%
        while both helpers live). The stalls were the player not knowing what to shoot.
     3. OPENS A LANE on Normal only: p4BallLanes drops two adjacent lanes (position rotates per
        volley). The same function feeds the warning cones AND the released balls, so the warning
        always shows exactly what fires.
   window.SG1211_OFF=1 (set before load or at any time) restores the old behaviour for new fights;
   the draw/hint/lane parts switch off immediately. */
const SG1211={base:{lanes:p4BallLanes,draw:sa14Draw,tick:er26WarTick},stats:{marks:0,prompts:0,hints:[],laneCuts:0},events:[]};
function sg1211On(){return !window.SG1211_OFF;}
function sg1211Own(b){return sg1211On()&&run.stage===4&&!!b&&b._ship==='stormsovereign'&&!!b._s4war&&!b._s4war.mini;}
function sg1211Log(event,data={}){SG1211.events.push({event,t:+(efxClock||0).toFixed(2),...data});if(SG1211.events.length>200)SG1211.events.shift();}

/* 3. Normal lane: two adjacent lanes stay dark. Keyed by the volley counter, which only advances
   after a release, so every warning frame and its release agree. */
p4BallLanes=function(b,behind){const out=SG1211.base.lanes.apply(this,arguments);
 if(!sg1211Own(b)||diffKey!=='normal'||out.length<7)return out;
 const w=b._er26?._sa14?.wave||0,g=[3,1,5][w%3];SG1211.stats.laneCuts++;
 return out.filter((_,i)=>i!==g&&i!==g+1);};

/* 1. Objectives. */
function sg1211Nodes(b){const H=b._s4war.shield;return H&&H.active?H.nodes.filter(n=>!n.dead&&(n.materialize??1)>=.9):[];}
function sg1211Helpers(b){const S=b._s4war;return S.coreUnlocked?S.coreTurrets.filter(t=>!t.dead&&!t._noHit&&(t.materialize??1)>=.92):[];}
function sg1211Reticle(x,y,size,spin,alpha){
 const fi=Math.floor((efxClock||0)*1000/90)%4,im=typeof retinaTinted==='function'?retinaTinted('retA',fi,_pilotKey()):null;if(!im)return false;
 const w=im.naturalWidth||im.width,h=im.naturalHeight||im.height,k=size/w;
 ctx.save();ctx.globalAlpha=alpha;ctx.translate(Math.round(x),Math.round(y));ctx.rotate(spin);
 ctx.drawImage(im,-w*k/2,-h*k/2,w*k,h*k);ctx.restore();SG1211.stats.marks++;return true;}
/* A generator past the camera edge (the hull strafes; its sockets sit ~210 px out) keeps a smaller
   reticle pinned to that edge on its own row, so the player knows which way to slide. */
function sg1211Seen(n){const l=camLeftX()+26,r=camRightX()-26,top=PLAY.y+26,x=clamp(n.x,l,r),y=clamp(n.y,top,VH-26);
 return {x,y,off:x!==n.x||y!==n.y};}
function sg1211Marks(b){
 if(b.dead||b.enter||b._p4Final||b._pr118Pad||state!==GS.PLAY)return;
 const nodes=sg1211Nodes(b),helpers=sg1211Helpers(b),t=efxClock||0;if(!nodes.length&&!helpers.length)return;
 // Helpers: a smaller, fainter reticle - they shoot back but never hold the shield.
 for(const d of helpers)sg1211Reticle(d.x,d.y,70,-t*1.2+d.side,.5);
 for(const n of nodes){const p=sg1211Seen(n);sg1211Reticle(p.x,p.y,p.off?46:64,t*1.6+n.side,p.off?.95:.85);}
 if(!nodes.length)return;
 const P=player,score=n=>Math.abs(n.x-P.x)+(n.row>0?0:30),near=sg1211Seen(nodes.reduce((a,n)=>score(n)<score(a)?n:a));
 if(!(typeof hudCallout!=='undefined'&&hudCallout)&&Math.floor(t*2)%3!==2&&bossShootGraphic(near.x,Math.max(viewTopY()+116,near.y-34)))SG1211.stats.prompts++;
 const y=Math.min(VH-120,Math.max(...b._s4war.shield.nodes.map(n=>n.y))+58),x=clamp(b.x,camLeftX()+90,camRightX()-90),txt='GENERATORS LEFT '+nodes.length;
 campText(txt,x+1,y+2,12,'#101523');campText(txt,x,y,12,nodes.length<=1?'#ffdc82':'#7fe8ff');
}
// sa14Draw is the Sovereign's last hull-owned draw (warnings, charge glow); er26Draw never runs for it.
sa14Draw=function(b){const r=SG1211.base.draw.apply(this,arguments);
 if(sg1211Own(b))try{sg1211Marks(b);}catch(e){sg1211Log('draw-error',{e:String(e).slice(0,120)});}return r;};

/* Radio: one hint per seal (opening seal, 50% rearm) once it has stood 7 s with no generator lost. */
er26WarTick=function(b,dt){const r=SG1211.base.tick.apply(this,arguments);
 if(!sg1211Own(b)||b.dead||b.enter||b._p4Final)return r;
 const G=b._sg1211||(b._sg1211={seal:0,sealKey:null,lastNodes:4,hinted:{}}),H=b._s4war.shield;
 if(!H?.active){G.seal=0;return r;}
 const live=H.nodes.filter(n=>!n.dead).length,key='seal-'+H.cycle;
 if(G.sealKey!==key){G.sealKey=key;G.seal=0;G.lastNodes=live;}
 if(live<G.lastNodes){G.lastNodes=live;G.seal=0;}else G.seal+=dt;
 if(G.seal>=7&&!G.hinted[key]&&live>0){G.hinted[key]=true;
  const text=H.cycle?'SHIELD IS BACK! SHOOT THE MARKED GENERATORS ON ITS WINGS TO DROP IT AGAIN.':'THE HULL IS SEALED. SHOOT THE FOUR MARKED GENERATORS ON ITS WINGS FIRST!';
  window.BOF_STORM_ASSAULT?.radio?.(b,'sg1211-'+key,text,true);SG1211.stats.hints.push({key,t:+(b._st18?.age||0).toFixed(1)});sg1211Log('hint',{key});}
 return r;};
window.SG1211=SG1211;
