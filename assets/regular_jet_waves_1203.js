"use strict";

// Authored waves can dispatch twice on one co-op tick. Reserve the original
// approach first, then place any close repeats in visible, staggered corridors.
const regularJetWaves={
 plan:buildStagePlan,spawn:spawnEnemy,delay:aiDelay,active:null,
 aircraft:{
  1:/^(s1jet|racer|topgun|intcp)/,
  2:/^(skim|ash|cinderwasp|basaltbomber|lance|ac10firejet|firejet1002|v31elite_)/,
  3:/^(s3interceptor|ac10icejet|sharddart|s3fighter)/,
  4:/^s4(interceptor|rocket|command|heavyjet|bomber)$/,
  5:/^s5(interceptor|skimmer|rammer|minelayer)$/,
  6:/^(l6v_|s6(dart|skimmer|bomber|lancer)$|s1jetbomber)/,
  7:/^(s7(missilejet|skimmer)|s8crescent|cp22slime)$/,
  8:/^s8(interceptor|needlejet|voidjet|hellwing|laserharrier|razor|spread(?:er)?|bomber|crescent|skull|symbiote)$/,
  9:/^(s9(interceptor|comet|gunship)|wskim|echof)$/,
 },
 gap:{1:94,2:110,3:96,4:112,5:104,6:112,7:108,8:120,9:112}
};

function withRegularJetWave(wave,fn,receiver,args){
 const previous=regularJetWaves.active;
 regularJetWaves.active=wave;
 try{return fn.apply(receiver,args);}
 finally{regularJetWaves.active=previous;}
}

buildStagePlan=function(stage){
 const plan=regularJetWaves.plan.apply(this,arguments);
 if(!regularJetWaves.aircraft[stage]||run._gp4StageX)return plan;
 return plan.map(event=>{
  let time=-1,group;
  const callback=event.fn;
  return {...event,fn:Object.assign(function(){
   if(time!==stageTimer){time=stageTimer;group={stage,lanes:[]};}
   return withRegularJetWave(group,callback,this,arguments);
  },callback)};
 });
};

aiDelay=function(seconds,callback){
 const group=regularJetWaves.active;
 if(!group)return regularJetWaves.delay.apply(this,arguments);
 return regularJetWaves.delay.call(this,seconds,function(){
  if(group.stage===run.stage&&!run._gp4StageX)return withRegularJetWave(group,callback,this,arguments);
 });
};

function regularJetEntry(group,x,y,opt,type){
 const gap=regularJetWaves.gap[group.stage],L=camLeftX(),R=camRightX();
 const originalX=x,originalY=y;
 const interceptor=group.stage===9&&type==='s9interceptor';
 const highwayRocket=group.stage===4&&type==='s4rocket';
 const edgePad=interceptor||highwayRocket?76:group.stage===9?112:group.stage===2?84:46;
 const comet=group.stage===9&&type==='s9comet';
 if(group.stage===1&&x>=L&&x<=R&&y>=viewTopY()&&y<VH*.35){
  // A few of the jungle waves requested an ordinary jet inside the view.
  // Use its lane, with enough runway to reveal the entire authored hull.
  y=viewTopY()-62-Math.max(0,y-PLAY.y)*.32;
 }
 const top=y<0||y<viewTopY(),side=!top&&(x<L||x>R);
 if(!top&&!side)return null;
 if(top&&(highwayRocket||interceptor&&opt?._s9Role!=='jumper'&&!opt?._stage9Fleet)){
  // Reserve the flight's four attack lanes from its first camera window.
  // A delayed wingman must keep its own line through the entire dive.
  const width=R-L-2*edgePad;
  const key=highwayRocket?'highwayRocketFlight':'interceptorFlight';
  const flight=group[key]??={left:L+edgePad,step:width/3,used:new Set()};
  const preferred=clamp(Math.round(originalX/worldWidth()*3),0,3);
  const slot=[0,1,2,3].sort((a,b)=>Math.abs(a-preferred)-Math.abs(b-preferred))
   .find(lane=>!flight.used.has(lane));
  if(slot!==undefined){
   flight.used.add(slot);
   x=flight.left+slot*flight.step;
   group.lanes.push({x,y,side:false,comet:false});
   return {x,y};
  }
 }
 // A top entry follows the current view before it becomes visible. Side
 // routes and explicit aerobatic paths keep their authored starting edge.
 if(top&&x>=0&&x<=worldWidth()&&!opt?._side&&(!opt?.route||opt.route==='straight')){
  const pad=group.stage===2||group.stage===9?edgePad:gap*.46;
  x=clamp(x,L+pad,R-pad);
 }else if(side){
  const edge=x<L?L:R;
  x=edge+(x<L?-1:1)*Math.min(Math.abs(x-edge),Math.max(100,gap));
 }
 const occupied=(a,b,stagger=false)=>group.lanes.some(p=>
  p.side===side&&(!stagger&&comet&&p.comet||Math.abs(p.x-a)<gap)&&
  Math.abs(p.y-b)<(comet&&p.comet?61:gap*.83));
 if(!occupied(x,y)){group.lanes.push({x,y,side,comet});return x===originalX&&y===originalY?null:{x,y};}
 const direction=x<(L+R)*.5?1:-1;
 let entryX=x,entryY=y;
 if(top){
  for(const offset of [direction,-direction,direction*2,-direction*2]){
   const test=clamp(x+offset*gap,L+edgePad,R-edgePad);
   if(!occupied(test,y)){entryX=test;break;}
  }
  while(occupied(entryX,entryY))entryY-=gap;
 }else{
  // The scripted crossing still starts at its original edge. A second pass
  // uses a different height, entirely above the usual player band.
  for(const offset of [1,-1,2,-2]){
   const test=clamp(y+offset*gap*.8,viewTopY()+30,viewTopY()+viewH()*.52);
   if(!occupied(x,test)){entryY=test;break;}
  }
  // If every crossing height is reserved, stagger launch distance on this edge.
  while(occupied(entryX,entryY,true))entryX-=direction*gap*.8;
 }
 group.lanes.push({x:entryX,y:entryY,side,comet});
 // On a narrow camera, a staggered interceptor needs a different hold point
 // or it catches the lead hull as that hull pauses to aim.
 const highBand=interceptor&&top&&entryY<y&&Math.abs(entryX-x)<gap;
 return {x:entryX,y:entryY,highBand};
}

spawnEnemy=function(type,x,y,opt){
 let group=regularJetWaves.active;
 // The volcanic director can release two matching units on the same tick,
 // outside an authored callback. Give those arrivals the same lane reservation.
 if(!group&&run.stage===2&&!bossActive&&!subBossActive&&!opt?.inPlace&&
    (type==='skim'||type==='basaltbomber')){
  const last=regularJetWaves.volcanic;
  if(!last||last.frame!==efxClock||last.stageTime!==stageTimer){
   regularJetWaves.volcanic={stage:2,frame:efxClock,stageTime:stageTimer,lanes:[]};
  }
  group=regularJetWaves.volcanic;
 }
 if(!group||run._gp4StageX||group.stage!==run.stage||opt?.inPlace||opt?._s1Kamikaze||
    !regularJetWaves.aircraft[group.stage].test(String(type).toLowerCase())){
  return regularJetWaves.spawn.apply(this,arguments);
 }
 const next=regularJetEntry(group,x,y,opt,String(type).toLowerCase());
 const flight=next?.highBand?{...opt,_regularJetHighBand:true}:opt;
 return regularJetWaves.spawn.call(this,type,next?.x??x,next?.y??y,flight);
};

function regularJetAttackRoom(e,padding=24){
 const target=targetShip(e.x,e.y);
 return !e.dead&&e._dyingT==null&&!!target&&!target.dead&&!target.out&&
  e.x>=camLeftX()+padding&&e.x<=camRightX()-padding&&
  e.y>=viewTopY()+padding&&e.y<=VH-48;
}
