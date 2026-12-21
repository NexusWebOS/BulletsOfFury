"use strict";
/* Full authored hulls reserve ground traffic space at birth and after movement.
   Crowded vehicles wait upstream; their weapons keep their native clocks. */
const GT18={serial:0,gap:12,resolving:false,stats:{reserved:0,queued:0,blocked:0},base:{
 spawn:spawnEnemy,separate:enemySeparate,drive:tankDriveStep,play:updatePlay,begin:beginStage,drivable:tankDrivable}};
// Inside edges of the grass/dirt clearing on bg_stage01_intact, in master pixels.
// The opaque banks and cliff faces outside these lines are scenery, like the dam itself.
const GT18_JUNGLE_EDGE=[
 [1850,112,557],[1875,132,543],[1900,214,499],[1930,227,506],[1960,208,516],
 [2000,164,529],[2050,145,527],[2100,151,532],[2150,131,549],[2200,151,538],
 [2250,146,543],[2300,137,518],[2340,148,500],[2390,153,495],[2420,170,485],
 [2450,239,470],[2480,247,482],[2510,228,507],[2550,189,530],[2600,159,529],
 [2650,155,522],[2700,137,539],[2750,155,535],[2800,164,541],[2850,148,519],
 [2900,146,501],[2950,147,510],[2990,156,523],[3020,39,635],[3060,10,670]
];
function groundTrafficJungleFits(x,row,a,b){
 const top=row-b,bottom=row+b;
 for(let i=0;i<GT18_JUNGLE_EDGE.length-1;i++){
  const [y0,l0,r0]=GT18_JUNGLE_EDGE[i],[y1,l1,r1]=GT18_JUNGLE_EDGE[i+1];
  if(bottom<y0||top>y1)continue;
  const u=clamp((top-y0)/(y1-y0),0,1),v=clamp((bottom-y0)/(y1-y0),0,1);
  const left=Math.max(lerp(l0,l1,u),lerp(l0,l1,v)),right=Math.min(lerp(r0,r1,u),lerp(r0,r1,v));
  if(x-a<left||x+a>right)return false;
 }
 return true;
}
function groundTrafficDamClear(y,h=0){return run.stage!==1||y+h/2<210||y-h/2>420;}
tankDrivable=function(x,y,open){return groundTrafficDamClear(y)&&GT18.base.drivable.apply(this,arguments);};
function groundTrafficVehicle(e){return !!e&&!e.dead&&e._dyingT==null&&!e.prop&&!e._prop&&!e._boss&&!e._amini&&!e._modTurret&&!e._s4ElecTank&&
 !!(e._groundTraffic||e._tank||e._modTank||e._vkind==='tank'||e._s3ice==='s3artillery'||/tank|crawler|halftrack|apc/i.test(e.type||''));}
function groundTrafficFootprint(e){
 if(e._groundTrafficSize)return {w:e._groundTrafficSize.w,h:e._groundTrafficSize.h};
 if(e._modTank===4){const w=e.w*1.26;return{w:Math.max(e.w,w*1.04),h:Math.max(e.h,w*144/128)};}
 if(e._s3ice==='s3tank'||e._s3ice==='s3crawler'||e._s3ice==='s3artillery'){
  const span=e.h*S3_ICE_PLATE_SCALE;
  return {w:Math.max(span,e._drawW||0),h:Math.max(span,e._drawH||0)};
 }
 return{w:Math.max(e.w||24,e._drawW||0),h:Math.max(e.h||24,e._drawH||0)};
}
function groundTrafficFootprintTouch(x,y,A,b,B){
 return Math.abs(x-b.x)<(A.w+B.w)/2+GT18.gap-.01&&Math.abs(y-b.y)<(A.h+B.h)/2+GT18.gap-.01;
}
function groundTrafficSourceY(){
 const cfg=_levelCfg(),h=cfg?.h;
 if(!h)return levelSrcY();
 const range=cfg.scrollLen||Math.max(0,h-VH),travel=Math.max(0,h-viewH());
 const fraction=range>0?clamp(mapScroll/range,0,1):0;
 if(run.stage===4&&cfg.layered112)return travel*(1-fraction)-viewTopY()-LS112.chaseTravel;
 return travel*(1-fraction)-viewTopY();
}
function groundTrafficTouch(a,b,ax=a.x,ay=a.y){
 return groundTrafficFootprintTouch(ax,ay,groundTrafficFootprint(a),b,groundTrafficFootprint(b));
}
function groundTrafficTerrain(x,row,F,stage,arena=false){
 const a=F.w*.43,b=F.h*.43;
 if(!groundTrafficDamClear(row,F.h))return false;
 if(stage===1){
  if(!arena&&!tankDrivable(x,row,false))return false;
  if(!groundTrafficJungleFits(x,row,F.w*.5,F.h*.47))return false;
  const key='mapJungle';
  if(!_landMasks[key])ensureS1LandMasks();
  if(!_landMasks[key]||row-b<0||row+b>=_landMasks[key].h)return false;
  for(const y of [row-b,row,row+b])for(const u of [x-a,x,x+a])if(!_isLand(key,u,y))return false;
  return true;
 }
 if(stage===3||stage===7){
  const tape=window.BOF_TRACK_SURFACES?.[stage];
  if(!tape)return false;
  if(!tape.data)tape.data=atob(tape.bits);
  for(const y of [row-b,row,row+b])for(const u of [x-a,x,x+a]){
   const gx=Math.floor(u/8),gy=Math.floor(y/8),i=gy*tape.w+gx;
   if(gx<0||gx>=tape.w||gy<0||gy>=tape.h||!(tape.data.charCodeAt(i>>3)&(128>>(i&7))))return false;
  }
  return true;
 }
 if(stage===2||stage===4){
  for(const y of [row-b,row,row+b])for(const u of [x-a,x,x+a])if(!tankDrivable(u,y,false))return false;
 }
 return true;
}
function groundTrafficLegalAt(x,y,F,W,sourceY,stage){
 if(x<F.w*.5+4||x>W-F.w*.5-4)return false;
 return groundTrafficTerrain(x,sourceY+y,F,stage);
}
function groundTrafficLegal(e,x,y){return groundTrafficLegalAt(x,y,groundTrafficFootprint(e),worldWidth(),groundTrafficSourceY(),run.stage);}
function groundTrafficAlign(){
 if(![1,2,3,4,7].includes(run.stage))return;
 const sourceY=groundTrafficSourceY();
 for(const e of enemies)if(!e._trackQueue&&e._lvlY!=null&&groundTrafficVehicle(e)&&
  (e._trackRow!=null||e._tank||e._traffic18!=null))e.y=e._lvlY-sourceY;
}
function groundTrafficSet(e,x,y){const dx=x-e.x,dy=y-e.y;e.x=x;e.y=y;
 if(e._lvlY!=null)e._lvlY+=dy;else e._lvlY=groundTrafficSourceY()+y;
 for(const key of ['_tankLane','_fixedX','_lane','_apX0','_apX1'])if(e[key]!=null)e[key]+=dx;
 if(e._s411Straight!=null)e._s411Straight=x;
 if(e._lockX!=null)e._lockX+=dx;
 if(e._trackRow!=null)e._trackRow+=dy;
 if(e._s411?.ground)e._s411.lane=x;
 if(e._s711?.model==='ground'&&e._s711.anchor){e._s711.anchor.x=x;e._s711.anchor.y+=dy;}
 if(y<viewTopY())e._tankQueueY=Math.min(e._tankQueueY??Infinity,y-groundTrafficFootprint(e).h);
}
function groundTrafficCanPlace(x,y,w,h,self){
 const footprint={w:w||24,h:h||24};
 for(const e of enemies)if(e!==self&&!e._trackQueue&&groundTrafficVehicle(e)&&groundTrafficFootprintTouch(x,y,footprint,e,groundTrafficFootprint(e)))return false;
 for(const e of subBoss?._rzbPair?.actors||(subBoss?._rzb?[subBoss]:[])){
  if(e===self||!e._rzb.trackPlaced||e._rzbGone)continue;
  const F=groundTrafficFootprint(e);
  if(groundTrafficFootprintTouch(x,y,footprint,e,F))return false;
  const goal=e._rzb.trackSpawn;
  if(self?._rzb&&e._rzb.state==='arrival'&&goal){
   const lane={x:goal.x,y:clamp(y,Math.min(e.y,goal.y),Math.max(e.y,goal.y))};
   if(groundTrafficFootprintTouch(x,y,footprint,lane,F))return false;
  }
 }
 if(subBoss?._sg10?.trackEntry&&self!==subBoss&&!subBoss.dead){
  const b=subBoss,body={x:b.x,y:b.y+b._sg10.centerY};
  if(groundTrafficFootprintTouch(x,y,footprint,body,groundTrafficFootprint(b)))return false;
 }
 return true;
}
// Track travel is relative to the ground plate. Scenery scroll never advances the treads.
function groundTrafficTrack(e,speed,dt){
 const sourceY=groundTrafficSourceY(),v=e._trackSpeed||0;
 e._trackSpeed=v+clamp(speed-v,-105*dt,68*dt);
 const step=e._trackSpeed*dt;
 const F=groundTrafficFootprint(e),row=e._trackRow??sourceY+e.y;
 const next=row+step,y=next-sourceY;
 if(groundTrafficLegalAt(e.x,y,F,worldWidth(),sourceY,run.stage)&&groundTrafficCanPlace(e.x,y,F.w,F.h,e)){
  e._trackRow=e._lvlY=next;e.y=y;e._trackTravel=(e._trackTravel||0)+step;return step;
 }
 e._trackRow=e._lvlY=row;e.y=row-sourceY;e._trackSpeed=0;return 0;
}
function groundTrafficRazorbackLegal(b,x,y,sourceY){
 const F=groundTrafficFootprint(b),margin=F.w*.5+6;
 return x>=margin&&x<=worldWidth()-margin&&y>=viewTopY()-F.h&&y<=VH-F.h*.5-10&&
  groundTrafficTerrain(x,sourceY+y,F,1,true)&&groundTrafficCanPlace(x,y,F.w,F.h,b);
}
function groundTrafficBossEntry(b,aim,targetY,sourceY,throughTop=false){
 const F=groundTrafficFootprint(b),top=viewTopY();
 let best=null,score=Infinity;
 if(throughTop){
  for(let x=F.w*.5+8;x<=worldWidth()-F.w*.5-8;x+=12){
   let start=null;
   for(let y=top-F.h;y<=VH-F.h*.5-28;y+=12){
    if(!groundTrafficRazorbackLegal(b,x,y,sourceY)){start=null;continue;}
    if(start==null){if(y>top+F.h*.5)break;start=y;}
    if(y<top+F.h*.5)continue;
    const d=Math.abs(x-aim)+Math.abs(y-targetY)*1.2;
    if(d<score){best={start:{x,y:start},goal:{x,y}};score=d;}
   }
  }
  return best;
 }
 for(let y=top+F.h*.5;y<=VH-F.h*.5-28;y+=12){
  for(let x=F.w*.5+8;x<=worldWidth()-F.w*.5-8;x+=12){
   const d=Math.abs(x-aim)+Math.abs(y-targetY)*1.2;
   if(d>=score||!groundTrafficRazorbackLegal(b,x,y,sourceY))continue;
   best={x,y};score=d;
  }
 }
 if(!best)return null;
 const goal=best;
 for(let y=best.y-12;y>=top-F.h;y-=12){
  if(!groundTrafficRazorbackLegal(b,best.x,y,sourceY))break;
  best={x:best.x,y};
 }
 return{start:best,goal};
}
function groundTrafficRazorbackStep(b,dt){
 const R=b._rzb,sourceY=groundTrafficSourceY();
 if(!R.trackPlaced){
  if((R.trackRetry||0)>R.pt)return;
  const pair=b._pairController?._rzbPair,lead=pair&&R.pairSide<0;
  if(pair&&!lead&&!pair.actors[0]._rzb.trackPlaced)return;
  const aim=lead?worldWidth()*.53:R.homeX??worldWidth()*.5;
  const goalY=lead?VH*.58:R.tgt.y;
  const entry=groundTrafficBossEntry(b,aim,goalY,sourceY,!!pair)||
   (R.pt>7?groundTrafficBossEntry(b,aim,goalY,sourceY):null);
  if(!entry){R.speed=0;R.trackRetry=R.pt+.5;return;}
  const F=groundTrafficFootprint(b);
  const topStartY=viewTopY()-F.h*.65-24;
  b.x=entry.goal.x;b.y=Math.min(entry.start.y,topStartY);R.trackPlaced=true;R.trackSpeed=58;R.trackSpawn=entry.goal;
 }
 if(R.state==='arrival'){
  const F=groundTrafficFootprint(b);
  const dist=Math.max(0,R.trackSpawn.y-b.y);
  R.trackSpeed=Math.min(115,R.trackSpeed+120*dt);
  const advance=Math.min(dist,R.trackSpeed*dt);
  const aboveTop=b.y<viewTopY()+F.h*.5;
  if(advance>0&&(aboveTop||groundTrafficRazorbackLegal(b,b.x,b.y+advance,sourceY))){
   b.y+=advance;R.speed=advance/dt;R.travel.left+=advance/RZB_S;R.travel.right+=advance/RZB_S;
  }else if(advance>0&&dist>2){
   b.y+=advance;R.speed=advance/dt;R.travel.left+=advance/RZB_S;R.travel.right+=advance/RZB_S;
  }else R.trackSpeed=R.speed=0;
  return;
 }
 const target=R.tgt;
 const dx=target.x-b.x,dy=target.y-b.y,dist=Math.hypot(dx,dy),old=R.a;
 const turnSpeed=1.65*RZB_TURN*(R.turnMul||1);
 let heading=dist>3?rzbAim(b,target):old;
 const space=Math.min(dist,36);
 if(space>3&&!groundTrafficRazorbackLegal(b,b.x-Math.sin(heading)*space,b.y+Math.cos(heading)*space,sourceY)){
  if(R.trackAvoid!=null&&R.trackAvoidUntil>R.pt)heading=R.trackAvoid;
  else{
   const offsets=[.55,-.55,1.05,-1.05,1.6,-1.6,Math.PI];
   const alternate=offsets.find(a=>groundTrafficRazorbackLegal(b,b.x-Math.sin(heading+a)*space,b.y+Math.cos(heading+a)*space,sourceY));
   if(alternate!=null){heading+=alternate;R.trackAvoid=heading;R.trackAvoidUntil=R.pt+.66;}
  }
 }
 const error=rzbWrap(heading-old);
 R.a=old+clamp(error,-turnSpeed*dt,turnSpeed*dt);
 const ram=R.attack==='ram'&&R.at>1,pace=(ram?150:50)*(R.speedMul||1);
 const want=dist>3&&Math.abs(error)<.72?Math.min(pace,dist*2.2)*Math.cos(error):0;
 R.trackSpeed+=clamp(want-R.trackSpeed,-210*dt,(ram?150:82)*dt);
 let travel=R.trackSpeed*dt;
 const x=b.x-Math.sin(R.a)*travel,y=b.y+Math.cos(R.a)*travel;
 if(travel>0&&groundTrafficRazorbackLegal(b,x,y,sourceY)){b.x=x;b.y=y;}
 else{travel=0;R.trackSpeed=0;}
 R.speed=travel/Math.max(dt,.00001);
 const pivot=rzbWrap(R.a-old)*78;
 R.travel.left+=travel/RZB_S-pivot;R.travel.right+=travel/RZB_S+pivot;
}
function groundTrafficReservations(self){
 const reservations=[];
 for(const e of enemies)if(e!==self&&!e._trackQueue&&groundTrafficVehicle(e))reservations.push({e,footprint:groundTrafficFootprint(e)});
 return reservations;
}
function groundTrafficBlocked(x,y,footprint,reservations){
 for(const {e,footprint:other} of reservations)if(groundTrafficFootprintTouch(x,y,footprint,e,other))return true;
 return false;
}
function groundTrafficPlaceEntry(e){
 const F=groundTrafficFootprint(e),prefer=e.x,born=e.y,W=worldWidth(),sourceY=groundTrafficSourceY(),stage=run.stage;
 const reservations=groundTrafficReservations(e);
 const available=(x,y)=>!groundTrafficBlocked(x,y,F,reservations)&&groundTrafficLegalAt(x,y,F,W,sourceY,stage);
 for(let row=0;row<=1024;row+=8){
  const y=born-row;
  if(available(prefer,y)){groundTrafficSet(e,prefer,y);return true;}
  for(let delta=8;delta<W;delta+=8){
   if(available(prefer-delta,y)){groundTrafficSet(e,prefer-delta,y);return true;}
   if(available(prefer+delta,y)){groundTrafficSet(e,prefer+delta,y);return true;}
  }
 }
 return false;
}
function groundTrafficWaiting(e,dt){
 const Q=e._trackQueue;if(!Q)return false;
 e.y=Math.min(Q.y,viewTopY()-groundTrafficFootprint(e).h-36);
 if((Q.retry-=dt)>0)return true;
 e.x=Q.x;e.y=Q.y;e._lvlY=groundTrafficSourceY()+e.y;
 if(groundTrafficPlaceEntry(e)){e._trackQueue=null;return false;}
 Q.retry=.35;e.y=Math.min(Q.y,viewTopY()-groundTrafficFootprint(e).h-36);return true;
}
function groundTrafficBeginEntry(e){
 if(groundTrafficPlaceEntry(e))return;
 e._trackQueue={x:e.x,y:e.y,retry:.35};groundTrafficWaiting(e,0);
}
function groundTrafficClearRow(x,y,F,settled){
 for(let pass=0;pass<settled.length+2;pass++){
  let nextY=y;
  for(const {e:other,footprint} of settled)if(groundTrafficFootprintTouch(x,y,F,other,footprint)){
   nextY=Math.min(nextY,other.y-(F.h+footprint.h)/2-GT18.gap-.25);
  }
  if(nextY===y)break;
  y=nextY;
 }
 return y;
}
function groundTrafficReserveAt(e,F,settled,stage){
 if(e._trackQueue)return;
 const y=groundTrafficClearRow(e.x,e.y,F,settled);
 if(Math.abs(y-e.y)<.01&&(stage!==1||groundTrafficDamClear(groundTrafficSourceY()+y,F.h)))return;
 const W=worldWidth(),sourceY=groundTrafficSourceY();
 let legal=null;
 for(let n=0;n<=1536;n+=8){const yy=y-n;
  if(!groundTrafficBlocked(e.x,yy,F,settled)&&groundTrafficLegalAt(e.x,yy,F,W,sourceY,stage)){legal=yy;break;}}
 if(legal==null)groundTrafficBeginEntry(e);else groundTrafficSet(e,e.x,legal);
 GT18.stats.queued++;
}
function groundTrafficReserve(e,settled){
 groundTrafficReserveAt(e,groundTrafficFootprint(e),settled.map(o=>({e:o,footprint:groundTrafficFootprint(o)})),run.stage);
}
function groundTrafficResolve(){if(GT18.resolving||window.__sepOff)return;
 GT18.resolving=true;try{
  const list=groundTrafficReservations();
  for(const {e} of list)if(e._traffic18==null)e._traffic18=++GT18.serial;
  const stage=run.stage;
  if(list.length<2&&stage!==1)return;
  list.sort((a,b)=>b.e.y-a.e.y||a.e._traffic18-b.e._traffic18);
  const settled=[];
  for(const reservation of list){groundTrafficReserveAt(reservation.e,reservation.footprint,settled,stage);settled.push(reservation);}
 }finally{GT18.resolving=false;}}
spawnEnemy=function(){const start=enemies.length,r=GT18.base.spawn.apply(this,arguments);
 const newcomers=[];
 for(let i=start;i<enemies.length;i++)if(groundTrafficVehicle(enemies[i]))newcomers.push(enemies[i]);
 if(!newcomers.length)return r;
 const settled=groundTrafficReservations().filter(o=>!newcomers.includes(o.e));
 for(const e of newcomers){e._traffic18=++GT18.serial;GT18.stats.reserved++;
  if((run.stage===1||run.stage===2||run.stage===3)&&!groundTrafficLegal(e,e.x,e.y))groundTrafficBeginEntry(e);
  if(!e._trackQueue){const footprint=groundTrafficFootprint(e);groundTrafficReserveAt(e,footprint,settled,run.stage);settled.push({e,footprint});}
 }groundTrafficResolve();return r;};
tankDriveStep=function(e){if(!groundTrafficVehicle(e))return GT18.base.drive.apply(this,arguments);
 const x=e.x,y=e.y,row=e._lvlY,path=e._tankPathDir,F=groundTrafficFootprint(e);
 const result=GT18.base.drive.apply(this,arguments);
 if(result&&(!groundTrafficTerrain(e.x,e._lvlY,F,run.stage)||!groundTrafficCanPlace(e.x,e.y,F.w,F.h,e))){
  e.x=x;e.y=y;e._lvlY=row;e._tankPathDir=path;e.vx=0;e._trafficBusy=true;
  if(e._phase==='drive')e._phase='brake';GT18.stats.blocked++;return false;
 }e._trafficBusy=false;return result;};
enemySeparate=function(){const r=GT18.base.separate.apply(this,arguments);groundTrafficResolve();return r;};
updatePlay=function(){const r=GT18.base.play.apply(this,arguments);if(state===GS.PLAY)groundTrafficResolve();return r;};
beginStage=function(){GT18.serial=0;GT18.stats={reserved:0,queued:0,blocked:0};return GT18.base.begin.apply(this,arguments);};
window.BOF_GROUND_TRAFFIC={vehicle:groundTrafficVehicle,footprint:groundTrafficFootprint,
 overlap:groundTrafficTouch,canPlace:groundTrafficCanPlace,resolve:groundTrafficResolve,state:GT18};
