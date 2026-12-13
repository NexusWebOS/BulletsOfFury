"use strict";
// One score between the opening flyover and the pursuit scene. Native attack
// controllers own every turn, tell, launch, hit and exit. No delayed spawns.
function stormApproachLive(){
 return run.stage===6&&!run._gp4StageX&&!debugFight&&!!s6Wing&&!s6Wing.route&&
  !bossActive&&!subBossActive&&!s6OpeningActive()&&CA111.planned;
}
function stormApproachReady(){
 return !stormApproachLive()||(!CA111.active&&!CA111.queue.length&&
  ca111Schedule.every(([t,id])=>t>=52||CA111.completed.has(id)));
}
function stormSortie(e,late){
 const A=e._s611Run??=s6FlightStart(e,late?0:1,fr27Difficulty());
 A.stormTurn=true;
 A.profile=late?0:1;
}
function stormApproachPlan(plan){
 const furious=diffKey==='furious'||diffKey==='insanity';
 const out=plan.filter(w=>w.t>=60||w._ca111);
 const navy='l6v_s0',black='l6v_r0',teal='l6v_s2',ram='s6cyclone';
 // Reserve native co-op spacing once per beat. A second dispatch contributes
 // one staggered wingman, never another ace, strike warning or carrier.
 function beat(t,name,fn,slots=1,wing=0){
  let sent=false;
  const event={t,stormBeat:name,stormSlots:slots,fn(){
   if(sent||bossActive||subBossActive||warnT>0||s6Wing?.fake||s6Wing?.choice)return;
   sent=true;
   // Discard overdue escorts instead of stacking them after a slow clear.
   if(stageTimer-t>1.75)return;
   fn();
   if(wing&&coopActive())jet(teal,wing,175,'late');
  }};
  out.push(event);
 }
 function jet(type,lane,depth=0,profile='peel'){
  const x=camLeftX()+(camRightX()-camLeftX())*lane;
  const e=spawnEnemy(type,x,viewTopY()-66-depth,{_stage6Approach:profile,_side:lane<.5?1:-1});
  if(e&&S611.jetModels[type])stormSortie(e,profile==='late');
  return e;
 }
 function flight(t,name,rows,extra,wing){
  const group=furious&&extra?[...rows,extra]:rows;
  beat(t,name,()=>{for(const row of group)jet(...row);},group.length+(wing&&coopActive()?1:0),wing);
 }
 function cross(t,dir,mode){
  beat(t,dir+'-'+mode,()=>{
   if(fb2Flights.length||enemies.some(e=>e._cp22Flight&&!e.dead))return;
   const q=fb2FlightPlan(dir);
   if(q)q._cp22Mode=mode;
  });
 }
 function flyby(t,left,type){
  const count=furious?4:3;
  beat(t,left?'left-bank':'right-bank',()=>S6R10.bank(left,type,count),count);
 }

 // Start with an open centre. The returning file follows the opposite edge.
 flight(.45,'split patrol',[[navy,.2],[navy,.8,26]],[black,.5,132,'late'],.36);
 flight(2.55,'descending echelon',[[teal,.78],[teal,.54,62],[teal,.30,124]],[black,.14,202]);
 cross(4.8,'east','rain');
 flight(6.2,'inside turn',[[black,.34,0,'late'],[black,.66,64,'late']],[teal,.82,142]);
 flyby(8.1,true,navy);
 // 11.5: three physical drops. Sweep back across the newly vacated lanes.
 flight(12.45,'counter echelon',[[teal,.18],[teal,.42,65],[teal,.66,130]],[teal,.84,202]);
 flight(14.8,'fork',[[ram,.25],[ram,.75,82]],[black,.5,158,'late'],.5);
 // 18: top carrier pair. The wing joins before the first ace.
 flight(18.85,'ice escort',[['xelite_glacierlance',.5],[navy,.17,76]],[navy,.83,108],.68);
 cross(21,'west','bomb');
 flight(22.7,'screen',[[black,.22],[teal,.76,52]],[black,.49,148,'late'],.35);
 flyby(24.9,false,black);
 cross(27.55,'east','charge');
 flight(29.25,'diving V',[[teal,.5],[navy,.24,88],[navy,.76,88]],[teal,.5,192]);
 // Leave room for the native 45% warning and solo miniboss.
 flight(35.1,'breakout',[[black,.8],[black,.2,54]],[ram,.5,138],.62);
 cross(36.65,'west','rain');
 // 40: bottom carrier pair. Aces trade sides instead of arriving stacked.
 flight(40.9,'violet lead',[['xelite_tempest',.26],[teal,.78,94]],[black,.52,160]);
 flight(43.4,'gold lead',[['xelite_solarwarden',.74],[navy,.22,88]],[ram,.44,154],.6);
 flight(38.3,'crosscut',[[navy,.14],[black,.86,60]],[teal,.48,140]);
 flight(47.5,'rear guard',[[navy,.75],[teal,.25,82]],[black,.52,162]);
 flight(45.65,'scissors',[[black,.17],[black,.83,44]],[teal,.5,148]);
 // 49: twin-engine bomber. Leave the approach to the decision clear.
 return out.sort((a,b)=>a.t-b.t);
}
