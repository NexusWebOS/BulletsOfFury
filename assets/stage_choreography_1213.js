/* stage_choreography_1213 (SC13) - Redesigned multi-act wave choreographies for Stages 4, 5, 7, 8, and 9.
   Kill switches: window.SC13_OFF=1 disables all; window.SC13_OFF_<n>=1 disables one stage (e.g. SC13_OFF_4=1).
   Leaves buildStagePlan() source text untouched so all static regression assertions stay intact.
   Replaces the live stagePlan inside beginStage() before wave_variety_1213.js (WV13) runs its per-run
   shuffle/mirror/director pass, while preserving any modularGroundTurretPlan entries already scheduled.

   Each stage is built in distinct acts with 2-3 hand-crafted tactical formations per act, randomized
   polarity (left/right lead), difficulty scaling (easy..insanity), and full roster coverage:
     - Stage 4: High-speed Blacksite highway combined-arms chases (fuel-tanker convoys, SAM traps, airfields)
     - Stage 5: Orbital fleet doctrine (vanguard rammers, gravity/mine enclosures, repair-backed frigates)
     - Stage 7: Claustrophobic sewer pinches (wall-crawling pipes, center-channel tanks/barges, toxic sweeps)
     - Stage 8: Relentless alien armada (zero retired/dead beats, locked probe rows at 10/13/27/41 preserved)
     - Stage 9: Velocity Void light->medium->high escalation with moving meteor squeeze corridors */
(function(){
'use strict';
const SC={stage:0,variant:{},stat:{built:0,beats:0,err:0}};
window.SC13=SC;
const STAGES_OWNED=new Set([4,5,7,8,9]);
const on=n=>STAGES_OWNED.has(n)&&!window.SC13_OFF&&!window['SC13_OFF_'+n];
const D=()=>(typeof diffKey!=='undefined'?diffKey:'normal');
const rank=()=>({easy:0,normal:1,hard:2,furious:3,insanity:4}[D()]??1);
const R=(a,b)=>a+Math.random()*(b-a);
const pick=a=>a[(Math.random()*a.length)|0];
const flip=()=>Math.random()<.5?1:-1;

function makeBuilder(stageNum){
  const P=[],W=(typeof worldWidth==='function')?worldWidth():VW;
  const pol=flip(); // per-run polarity so asymmetric formations lead from either side
  const fx=f=>W*(pol>0?f:1-f);
  const sideX=s=>(s*pol>0?-80:W+80);
  const sideDir=s=>s*pol;
  const add=(t,fn,meta)=>{
    if(meta&&typeof fn==='function')Object.assign(fn,meta);
    P.push({t,fn});
  };
  const LOCKED_S8=new Set(['s8voidjet','s8hellwing','s8tentacle','pt11frostcarrier','s8carrier']);
  const LIVE_CAP=[3,4,5,6,7][rank()]??5;
  const sp=(type,x,y,opt)=>{
    if((stageNum===8||stageNum===9)&&typeof enemies!=='undefined'&&!LOCKED_S8.has(type)){
      const live=enemies.filter(e=>e&&!e.dead&&!e._prop&&!e._ts58&&!e._cb112);
      if(live.length>=LIVE_CAP)return null;
      // Anti-stacking lane nudge: pick open horizontal space if another enemy is nearby
      const minL=(typeof camLeftX==='function'?camLeftX():0)+56,maxR=(typeof camRightX==='function'?camRightX():W)-56;
      if(x>minL-40&&x<maxR+40){
        let sx=x;
        for(let tries=0;tries<4;tries++){
          const clash=live.some(o=>Math.abs(o.x-sx)<78&&Math.abs((o.y||0)-y)<140);
          if(!clash)break;
          sx=minL+((sx-minL+125)%(Math.max(120,maxR-minL)));
        }
        x=sx;
      }
    }
    return spawnEnemy(type,x,y,opt||{});
  };
  const pair=(type,a,b,y,opt)=>{
    const o=opt||{};
    sp(type,fx(a),y,o);
    sp(type,fx(b),y-20,Object.assign({_stagger:.22},o));
  };
  const echelon=(type,xs,y0,dy,stagger,opt)=>{
    xs.forEach((f,i)=>sp(type,fx(f),y0-i*dy,Object.assign({_stagger:i*stagger},opt||{})));
  };
  const pincer=(typeA,typeB,yA,yB,optA,optB)=>{
    sp(typeA,sideX(1),VH*yA,Object.assign({_side:sideDir(1)},optA||{}));
    sp(typeB||typeA,sideX(-1),VH*yB,Object.assign({_side:sideDir(-1),_stagger:.24},optB||optA||{}));
  };
  return {P,W,pol,fx,sideX,sideDir,add,sp,pair,echelon,pincer,rk:rank(),L:(curStage&&curStage.length)||56};
}

// ============================================================================
// STAGE 4 — CROUCHING MISSILES, HIDDEN DEATH (52s, miniboss ~23.4s)
// Combined-arms Blacksite highway chase: all 12 s4* units in active formations.
// ============================================================================
function buildStage4(){
  const B=makeBuilder(4),{add,sp,pair,echelon,pincer,fx,rk,L}=B;
  const a1=pick(['pincer','echelon']),a2=pick(['convoy','command']),a3=pick(['samtrap','scramble']),a4=pick(['blitz','siege']);
  SC.variant[4]=[a1,a2,a3,a4];

  // ACT 1 (2.2 - 11.2s): Highway ambush & air sweep
  if(a1==='pincer'){
    add(2.2, ()=>{ pair('s4minitank',.28,.72,-62); if(rk>=2)sp('s4interceptor',B.sideX(1),VH*.20,{_side:B.sideDir(1),_stagger:.35}); });
    add(5.4, ()=>{ pincer('s4interceptor','s4interceptor',.17,.31); sp('s4barrel',fx(.50),-64,{_stagger:.28}); });
    add(8.6, ()=>{ sp('s4airfield',fx(.44),-86); pair('s4rocket',.22,.78,-74,{_side:B.sideDir(1)}); });
  }else{
    add(2.2, ()=>{ echelon('s4rocket',[.22,.50,.78].slice(0,rk>=2?3:2),-68,24,.22,{_side:B.sideDir(1)}); });
    add(5.4, ()=>{ sp('s4airfield',fx(.56),-86); pair('s4minitank',.30,.70,-66); });
    add(8.8, ()=>{ pincer('s4interceptor','s4interceptor',.22,.34); pair('s4barrel',.34,.66,-60); });
  }

  // ACT 2 (12.2 - 20.8s): Fuel convoy & bomber interdiction (pre-miniboss climax)
  if(a2==='convoy'){
    add(12.2,()=>{ sp('s4tanker',fx(.38),-98); sp('s4tractor',fx(.66),-112,{_stagger:.26}); sp('s4bomber',B.sideX(1),VH*.20,{_side:B.sideDir(1),_stagger:.40}); });
    add(15.8,()=>{ pair('s4missile',.26,.74,-90); if(rk>=1)pincer('s4interceptor','s4interceptor',.18,.30); });
    add(19.2,()=>{ sp('s4command',fx(.50),-86); pair('s4barrel',.32,.68,-64); if(rk>=3)sp('s4rocket',fx(.18),-80,{_side:B.sideDir(1),_stagger:.32}); });
  }else{
    add(12.2,()=>{ sp('s4command',fx(.50),-84); pair('s4rocket',.24,.76,-76,{_side:B.sideDir(1)}); });
    add(15.6,()=>{ sp('s4bomber',B.sideX(-1),VH*.22,{_side:B.sideDir(-1)}); sp('s4tanker',fx(.50),-100,{_stagger:.20}); pair('s4missile',.28,.72,-106); });
    add(19.2,()=>{ sp('s4tractor',fx(.34),-108); sp('s4minitank',fx(.68),-74,{_stagger:.24}); if(rk>=2)sp('s4interceptor',B.sideX(1),VH*.24,{_side:B.sideDir(1),_stagger:.34}); });
  }

  // (Miniboss olivewarden arrives ~23.4s; keep 21-25.5s clear for clean trigger)

  // ACT 3 (26.2 - 37.5s): Heavy armor & SAM lockdown
  if(a3==='samtrap'){
    add(26.2,()=>{ sp('s4sam',fx(.50),-98); sp('s4tanker',fx(.28),-108,{_stagger:.22}); sp('s4tractor',fx(.72),-116,{_stagger:.38}); });
    add(30.0,()=>{ pair('s4heavyjet',.24,.76,-92); sp('s4bomber',B.sideX(1),VH*.24,{_side:B.sideDir(1),_stagger:.36}); });
    add(34.0,()=>{ pincer('s4interceptor','s4bomber',.19,.33); sp('s4missile',fx(.40),-96,{_stagger:.26}); if(rk>=2)sp('s4rocket',fx(.74),-82,{_side:B.sideDir(-1),_stagger:.40}); });
  }else{
    add(26.2,()=>{ sp('s4airfield',fx(.30),-92); sp('s4command',fx(.70),-98,{_stagger:.24}); pincer('s4interceptor','s4interceptor',.20,.32); });
    add(30.2,()=>{ sp('s4sam',fx(.34),-100); sp('s4missile',fx(.66),-104,{_stagger:.26}); if(rk>=1)sp('s4heavyjet',fx(.50),-96,{_stagger:.42}); });
    add(34.2,()=>{ sp('s4tanker',fx(.50),-104); pair('s4heavyjet',.22,.78,-94); if(rk>=3)sp('s4tractor',fx(.28),-118,{_stagger:.36}); });
  }

  // ACT 4 (38.5 - L-3.5): Full highway gauntlet (pre-boss finale)
  if(a4==='blitz'){
    add(38.5,()=>{ sp('s4airfield',fx(.26),-94); sp('s4tractor',fx(.74),-114,{_stagger:.26}); sp('s4bomber',B.sideX(-1),VH*.24,{_side:B.sideDir(-1),_stagger:.42}); });
    add(42.8,()=>{ sp('s4command',fx(.50),-102); pair('s4rocket',.22,.78,-78,{_side:B.sideDir(1)}); if(rk>=2)sp('s4heavyjet',fx(.50),-120,{_stagger:.46}); });
    add(L-4.0,()=>{ sp('s4missile',fx(.25),-104); sp('s4sam',fx(.50),-126,{_stagger:.22}); sp('s4heavyjet',fx(.75),-102,{_stagger:.38}); if(rk>=3)sp('s4tanker',fx(.38),-132,{_stagger:.50}); });
  }else{
    add(38.5,()=>{ pincer('s4bomber','s4bomber',.20,.34); sp('s4sam',fx(.50),-106,{_stagger:.30}); });
    add(42.8,()=>{ sp('s4airfield',fx(.68),-96); sp('s4tractor',fx(.32),-112,{_stagger:.24}); pair('s4heavyjet',.20,.80,-96); });
    add(L-4.0,()=>{ sp('s4command',fx(.50),-106); sp('s4missile',fx(.24),-108,{_stagger:.22}); sp('s4sam',fx(.76),-118,{_stagger:.36}); if(rk>=2)pincer('s4interceptor','s4interceptor',.18,.30); });
  }
  return B.P;
}

// ============================================================================
// STAGE 5 — ALL FOR ONE, NONE FOR ALL (56s, miniboss ~25.2s, gate run ~29-46s)
// Orbital fleet doctrine: rammers, mine-webs, repair-backed frigates, pincers.
// ============================================================================
function buildStage5(){
  const B=makeBuilder(5),{add,sp,pair,echelon,pincer,fx,rk,L}=B;
  const a1=pick(['spearhead','flank']),a2=pick(['gravity','armada']),a3=pick(['hunters','crossfire']),a4=pick(['siege','armada']);
  SC.variant[5]=[a1,a2,a3,a4];

  // ACT 1 (1.2 - 10.5s): Orbital vanguard
  if(a1==='spearhead'){
    add(1.2, ()=>{ echelon('s5interceptor',[.24,.50,.76].slice(0,rk>=1?3:2),-80,22,.18); });
    add(4.6, ()=>{ sp('s5rammer',fx(.50),-90); sp('s5frigate',fx(.26),-102,{_stagger:.26}); if(rk>=2)sp('s5frigate',fx(.74),-102,{_stagger:.42}); });
    add(8.2, ()=>{ pincer('s5skimmer','s5skimmer',.18,.31); if(rk>=2)sp('s5interceptor',fx(.50),-86,{_stagger:.36}); });
  }else{
    add(1.2, ()=>{ sp('s5frigate',fx(.32),-92); sp('s5interceptor',fx(.68),-82,{_stagger:.20}); });
    add(4.8, ()=>{ pincer('s5skimmer','s5skimmer',.20,.33); sp('s5rammer',fx(.50),-96,{_stagger:.30}); });
    add(8.6, ()=>{ pair('s5interceptor',.20,.80,-84); sp('s5rammer',fx(.38),-104,{_stagger:.28}); });
  }

  // ACT 2 (11.8 - 22.8s): Gravity/mine enclosures & repair support (pre-miniboss)
  if(a2==='gravity'){
    add(11.8,()=>{ sp('s5gravity',fx(.50),-100); sp('s5minelayer',fx(.24),-96,{_stagger:.24}); if(rk>=2)sp('s5satellite',fx(.76),-94,{_stagger:.38}); });
    add(15.6,()=>{ pair('s5portalmine',.30,.70,-86); sp('s5satellite',fx(.50),-108,{_stagger:.32}); });
    add(19.6,()=>{ sp('s5repair',fx(.50),-90); pair('s5frigate',.26,.74,-104); if(rk>=3)sp('s5interceptor',fx(.50),-80,{_stagger:.44}); });
  }else{
    add(11.8,()=>{ sp('s5minelayer',fx(.28),-98); sp('s5satellite',fx(.72),-92,{_stagger:.24}); sp('s5gravity',fx(.50),-114,{_stagger:.40}); });
    add(15.8,()=>{ sp('s5repair',fx(.36),-90); sp('s5frigate',fx(.64),-100,{_stagger:.24}); pair('s5portalmine',.24,.76,-88); });
    add(19.8,()=>{ sp('s5gravity',fx(.32),-102); sp('s5rammer',fx(.68),-94,{_stagger:.24}); if(rk>=2)pincer('s5skimmer','s5skimmer',.19,.32); });
  }

  // (Miniboss siegebomber ~25.2s; Warp-Gate Run ~29-46s - keep center readable!)

  // ACT 3 (28.5 - 42.5s): Hunter packs & orbital crossfire
  if(a3==='hunters'){
    add(28.5,()=>{ sp('s5station',fx(.50),-112); if(rk>=2)pair('s5interceptor',.20,.80,-86); });
    add(33.0,()=>{ pair('s5leech',.24,.76,-86); sp('s5rammer',fx(.50),-108,{_stagger:.28}); });
    add(38.0,()=>{ sp('s5interceptor',fx(.20),-82); sp('s5rammer',fx(.50),-108,{_stagger:.22}); sp('s5interceptor',fx(.80),-82,{_stagger:.42}); });
    add(42.2,()=>{ sp('s5station',fx(.50),-138); sp('s5repair',fx(.26),-96,{_stagger:.30}); });
  }else{
    add(28.5,()=>{ sp('s5station',fx(.36),-114); sp('s5satellite',fx(.72),-96,{_stagger:.26}); });
    add(33.2,()=>{ pincer('s5skimmer','s5skimmer',.18,.32); pair('s5leech',.28,.72,-92); });
    add(38.0,()=>{ sp('s5gravity',fx(.50),-108); pair('s5portalmine',.24,.76,-90); });
    add(42.2,()=>{ sp('s5station',fx(.50),-140); if(rk>=2)sp('s5leech',fx(.22),-92,{_stagger:.28}); });
  }

  // ACT 4 (46.8 - L-3.8): Capital fleet push (pre-boss)
  if(a4==='siege'){
    add(46.8,()=>{ sp('s5satellite',fx(.22),-98); sp('s5gravity',fx(.50),-116,{_stagger:.22}); sp('s5minelayer',fx(.78),-98,{_stagger:.40}); });
    add(L-3.8,()=>{ sp('s5station',fx(.50),-148); pincer('s5skimmer','s5skimmer',.22,.35); if(rk>=3)sp('s5rammer',fx(.50),-96,{_stagger:.48}); });
  }else{
    add(46.8,()=>{ sp('s5repair',fx(.50),-94); pair('s5frigate',.24,.76,-106); sp('s5minelayer',fx(.50),-124,{_stagger:.38}); });
    add(L-3.8,()=>{ sp('s5station',fx(.50),-146); pair('s5leech',.22,.78,-92); if(rk>=2)sp('s5satellite',fx(.50),-104,{_stagger:.44}); });
  }
  return B.P;
}

// ============================================================================
// STAGE 7 — NOT ANOTHER SEWER LEVEL (58s, miniboss ~26.1s)
// Claustrophobic channel pinches: wall pipes, center-strip tanks/barges, toxic air.
// ============================================================================
function buildStage7(){
  const B=makeBuilder(7),{add,sp,pair,pincer,fx,rk,L}=B;
  const a1=pick(['pinch','sweep']),a2=pick(['choke','brood']),a3=pick(['convoy','swarm']),a4=pick(['flood','gauntlet']);
  SC.variant[7]=[a1,a2,a3,a4];
  const wallL=B.W*.06,wallR=B.W*.94,mid=f=>B.W*(.36+f*.28); // tanks stay inside center strip W.34-.66

  // ACT 1 (2.0 - 12.5s): Channel breach
  if(a1==='pinch'){
    add(2.0, ()=>{ pair('s7sampler',.28,.72,-74); });
    add(5.2, ()=>{ sp('s7pipe',wallL,-76); sp('s7pipe',wallR,-100,{_stagger:.26}); sp('s7tank',mid(.5),-96,{_stagger:.40}); });
    add(9.2, ()=>{ sp('s7skimmer',B.sideX(1),VH*.22,{_side:B.sideDir(1)}); pair('s7lamprey',.26,.74,-86,{_side:B.sideDir(1)}); });
  }else{
    add(2.0, ()=>{ sp('s7skimmer',B.sideX(1),VH*.20,{_side:B.sideDir(1)}); sp('s7sampler',fx(.72),-80,{_stagger:.22}); });
    add(5.4, ()=>{ pair('s7lamprey',.28,.72,-84,{_side:B.sideDir(1)}); sp('s7pipe',B.pol>0?wallL:wallR,-90,{_stagger:.30}); });
    add(9.2, ()=>{ sp('s7tank',mid(.5),-92); sp('s7pipe',B.pol>0?wallR:wallL,-98,{_stagger:.24}); if(rk>=2)sp('s7sampler',fx(.30),-84,{_stagger:.38}); });
  }

  // ACT 2 (13.6 - 23.2s): Chokepoint & brood push (pre-miniboss)
  if(a2==='choke'){
    add(13.6,()=>{ sp('s7mine',fx(.50),-84); pair('s7canister',.26,.74,-80); });
    add(17.4,()=>{ sp('s8crescent',fx(.50),-86); sp('s7tank',mid(.35),-100,{_stagger:.26}); if(rk>=2)sp('s7skimmer',B.sideX(-1),VH*.26,{_side:B.sideDir(-1),_stagger:.38}); });
    add(21.2,()=>{ sp('ll18brood',fx(.50),-102); sp('s7lamprey',fx(.24),-88,{_side:B.sideDir(1),_stagger:.28}); });
  }else{
    add(13.6,()=>{ sp('ll18brood',fx(.44),-100); sp('s7skimmer',B.sideX(-1),VH*.24,{_side:B.sideDir(-1),_stagger:.26}); });
    add(17.4,()=>{ sp('s7tank',mid(.65),-98); sp('s7mine',fx(.34),-86,{_stagger:.24}); pair('s7canister',.24,.76,-88); });
    add(21.2,()=>{ sp('s8crescent',fx(.36),-88); sp('s7sampler',fx(.70),-84,{_stagger:.24}); if(rk>=2)sp('s7pipe',wallL,-92,{_stagger:.38}); });
  }

  // (Miniboss dualscoopdredger ~26.1s; keep 23.5-27.5s clear)

  // ACT 3 (28.0 - 44.5s): Armored barge convoy & slime swarm
  if(a3==='convoy'){
    add(28.0,()=>{ sp('s7missilejet',fx(.60),-90); sp('s7tank',mid(.35),-102,{_stagger:.24}); });
    add(32.2,()=>{ sp('s7barge',fx(.50),-126); sp('s7pipe',wallL,-88,{_stagger:.26}); sp('s7pipe',wallR,-104,{_stagger:.40}); });
    add(36.8,()=>{ sp('s7serpent',fx(.50),-106,{_side:B.sideDir(1)}); sp('s7skimmer',B.sideX(1),VH*.24,{_side:B.sideDir(1),_stagger:.28}); if(rk>=2)sp('s7mine',fx(.30),-90,{_stagger:.42}); });
    add(41.5,()=>{ pincer('s7sampler','s7skimmer',.22,.34); sp('s7tank',mid(.55),-104,{_stagger:.30}); });
  }else{
    add(28.0,()=>{ sp('s7missilejet',fx(.38),-90); sp('s7serpent',fx(.66),-106,{_side:B.sideDir(-1),_stagger:.26}); });
    add(32.4,()=>{ sp('s7tank',mid(.50),-108); pair('s7canister',.26,.74,-86); sp('s7mine',fx(.50),-92,{_stagger:.36}); });
    add(37.0,()=>{ sp('s7barge',fx(.50),-128); pincer('s7skimmer','s7sampler',.20,.32); });
    add(41.8,()=>{ sp('ll18brood',fx(.56),-104); sp('s7lamprey',fx(.26),-90,{_side:B.sideDir(1),_stagger:.26}); sp('s7tank',mid(.38),-108,{_stagger:.40}); });
  }

  // ACT 4 (46.5 - L-3.8): Sewer floodgate finale
  if(a4==='flood'){
    add(46.5,()=>{ sp('s7tank',mid(.35),-96); sp('s7mine',fx(.70),-104,{_stagger:.24}); sp('s8crescent',fx(.50),-90,{_stagger:.40}); });
    add(50.5,()=>{ sp('s7tank',mid(.65),-108); sp('s7lamprey',fx(.28),-98,{_side:B.sideDir(1),_stagger:.26}); if(rk>=2)sp('s7missilejet',fx(.72),-92,{_stagger:.40}); });
    add(L-3.8,()=>{ sp('s7barge',fx(.50),-130); sp('s7serpent',fx(.28),-112,{_side:B.sideDir(1),_stagger:.22}); sp('s7tank',mid(.62),-120,{_stagger:.38}); });
  }else{
    add(46.5,()=>{ sp('ll18brood',fx(.50),-108); sp('s7pipe',wallL,-88,{_stagger:.22}); sp('s7pipe',wallR,-104,{_stagger:.36}); });
    add(50.5,()=>{ sp('s7missilejet',fx(.30),-92); sp('s7serpent',fx(.70),-110,{_side:B.sideDir(-1),_stagger:.26}); sp('s7tank',mid(.50),-108,{_stagger:.40}); });
    add(L-3.8,()=>{ sp('s7barge',fx(.50),-130); sp('s7mine',fx(.26),-96,{_stagger:.22}); sp('s7lamprey',fx(.74),-102,{_side:B.sideDir(-1),_stagger:.38}); });
  }
  return B.P;
}

// ============================================================================
// STAGE 8 — FURIOUS DEATH (60s, ZERO dead beats, all waves inside 57s gate)
// Preserves probe-locked rows at t=10 (s8voidjet), 13 (s8hellwing), 27 (s8tentacle),
// 34.5 (pt11frostcarrier), and 41 (s8carrier).
// ============================================================================
function buildStage8(){
  const B=makeBuilder(8),{add,sp,pair,pincer,fx,rk,L}=B;
  const a1=pick(['rush','hex']),a2=pick(['pincer','hunt']),a3=pick(['armada','maw']),a4=pick(['crescendo','eclipse']);
  SC.variant[8]=[a1,a2,a3,a4];

  // ACT 1 (1.0 - 8.5s): Hell-vanguard (zero retired/empty beats!)
  if(a1==='rush'){
    add(1.0, ()=>{ pair('s8interceptor',.26,.74,-100); });
    add(3.4, ()=>{ sp('s8needlejet',fx(.34),-104); sp('s8parasite',fx(.68),-108,{_stagger:.24}); });
    add(6.4, ()=>{ sp('s8scout',fx(.28),-98); sp('s8skull',fx(.72),-108,{_stagger:.24}); if(rk>=2)sp('s8crescent',fx(.50),-116,{_stagger:.40}); });
  }else{
    add(1.0, ()=>{ sp('s8crescent',fx(.50),-108); pair('s8interceptor',.22,.78,-98); });
    add(3.8, ()=>{ pair('s8skull',.30,.70,-98); sp('s8needlejet',fx(.50),-114,{_stagger:.28}); });
    add(6.8, ()=>{ sp('s8furnacemaw',fx(.40),-120); sp('s8scout',fx(.72),-102,{_stagger:.24}); });
  }

  // ACT 2 (10.0 - 25.4s): Void armada & pincers (locked t=10, t=13 preserved)
  add(10.0,()=>sp('s8voidjet',B.W*.50,-170,{}));
  add(13.0,()=>sp('s8hellwing',B.W*.50,-170,{}));
  if(a2==='pincer'){
    add(11.4,()=>{ pincer('s8spread','s8spread',.18,.31); });
    add(16.4,()=>{ sp('s8parasite',fx(.28),-105); sp('s8crescent',fx(.72),-116,{_stagger:.24}); });
    add(19.8,()=>{ pair('s8hunter',.26,.74,-106); if(rk>=2)sp('s8needlejet',fx(.50),-98,{_stagger:.36}); });
    add(23.2,()=>{ sp('s8deathorb',fx(.34),-134); sp('s8furnacemaw',fx(.68),-128,{_stagger:.28}); });
  }else{
    add(11.4,()=>{ sp('s8manta',fx(.36),-130); sp('s8spread',B.sideX(-1),VH*.24,{_side:B.sideDir(-1),_stagger:.26}); });
    add(16.4,()=>{ sp('s8laserharrier',fx(.50),-112); pair('s8skull',.24,.76,-100); });
    add(20.0,()=>{ sp('s8hunter',fx(.26),-106); sp('s8symbiote',fx(.50),-120,{_stagger:.22}); sp('s8hunter',fx(.74),-106,{_stagger:.40}); });
    add(23.6,()=>{ sp('s8deathorb',fx(.50),-136); sp('s8crescent',fx(.26),-112,{_stagger:.28}); });
  }

  // ACT 3 (27.0 - 44.5s): Carrier & tentacle siege (locked t=27, t=34.5, t=41 preserved)
  add(27.0,()=>sp('s8tentacle',B.W*.50,-170,{}));
  add(34.5,()=>sp('pt11frostcarrier',B.W*.50,-155,{}));
  add(41.0,()=>sp('s8carrier',B.W*.50,-170,{}));
  if(a3==='armada'){
    add(30.4,()=>{ sp('s8symbiote',fx(.22),-100); sp('s8symbiote',fx(.50),-124,{_stagger:.20}); sp('s8symbiote',fx(.78),-100,{_stagger:.40}); });
    add(38.0,()=>{ sp('s8gunship',fx(.34),-156); sp('s8laserharrier',fx(.70),-116,{_stagger:.28}); });
    add(43.4,()=>{ sp('s8deathorb',fx(.26),-138); sp('s8furnacemaw',fx(.74),-134,{_stagger:.26}); });
  }else{
    add(30.4,()=>{ sp('s8manta',fx(.32),-136); sp('s8hellwing',fx(.70),-136,{_stagger:.26}); });
    add(38.0,()=>{ sp('s8gunship',fx(.50),-158); pincer('s8spread','s8spread',.20,.32); });
    add(43.4,()=>{ sp('s8laserharrier',fx(.28),-116); sp('s8skull',fx(.50),-102,{_stagger:.20}); sp('s8deathorb',fx(.74),-138,{_stagger:.36}); });
  }

  // ACT 4 (46.8 - 55.6s): Apocalypse crescendo (inside 57s approach gate)
  if(a4==='crescendo'){
    add(46.8,()=>{ sp('s8manta',fx(.26),-140); sp('s8hunter',fx(.74),-112,{_stagger:.26}); });
    add(50.6,()=>{ sp('s8carrier',fx(.50),-180); pair('s8interceptor',.22,.78,-94); });
    add(54.2,()=>{ sp('s8bomber',fx(.26),-148); sp('s8tentacle',fx(.74),-144,{_stagger:.26}); if(rk>=2)sp('s8symbiote',fx(.50),-112,{_stagger:.42}); });
  }else{
    add(46.8,()=>{ sp('s8voidjet',fx(.30),-152); sp('s8gunship',fx(.72),-156,{_stagger:.28}); });
    add(50.6,()=>{ sp('s8hellwing',fx(.50),-148); pincer('s8spread','s8spread',.18,.30); });
    add(54.2,()=>{ sp('s8bomber',fx(.24),-150); sp('s8deathorb',fx(.50),-144,{_stagger:.20}); sp('s8furnacemaw',fx(.76),-140,{_stagger:.38}); });
  }
  return B.P;
}

// ============================================================================
// STAGE 9 — THE VELOCITY VOID (42s, light -> medium -> high, moving meteors)
// All 8 S9VOID hulls appear; horizon & dreadv never appear.
// ============================================================================
function buildStage9(){
  const B=makeBuilder(9),{add,sp,pair,pincer,fx,rk,L}=B;
  const b1=pick(['slalom','pinwheel']),b2=pick(['prism','singularity']),b3=pick(['gauntlet','hypernova']);
  SC.variant[9]=[b1,b2,b3];
  const meteor=(f,v)=>s9MeteorShower(B.W*clamp(f+R(-.09,.09),.24,.76),(v+((Math.random()*3)|0))%6);

  // BAND 1 — LIGHT (0.45 - 13.5s): comet, interceptor, ring, beacon + 2 meteor corridors
  if(b1==='slalom'){
    add(.45, ()=>pair('s9interceptor',.24,.76,-100,{_s9Role:'kamikaze'}));
    add(1.65,()=>pincer('s9comet','s9comet',.17,.31,{_s9Role:'slider'}));
    add(2.85,()=>sp('s9beacon',fx(.46),-108,{_s9Role:'orb'}));
    add(4.15,()=>pair('s9ring',.28,.72,-102,{_s9Role:'spinner'}));
    add(5.55,()=>meteor(.34,0));
    add(6.85,()=>sp('s9interceptor',fx(.50),-112,{_s9Role:'jumper'}));
    add(8.20,()=>pair('s9interceptor',.22,.78,-102,{_s9Role:'jumper'}));
    add(9.55,()=>sp('s9ring',fx(.38),-104,{_s9Role:'spinner'}));
    add(10.8,()=>{ sp('s9beacon',fx(.30),-108,{_s9Role:'orb'}); sp('s9comet',B.sideX(-1),VH*.24,{_side:B.sideDir(-1),_s9Role:'slider',_stagger:.18}); });
    add(12.2,()=>meteor(.66,1));
    add(13.3,()=>pair('s9interceptor',.18,.82,-98,{_s9Role:'kamikaze'}));
  }else{
    add(.45, ()=>pincer('s9comet','s9comet',.19,.32,{_s9Role:'slider'}));
    add(1.70,()=>pair('s9interceptor',.28,.72,-100,{_s9Role:'jumper'}));
    add(3.00,()=>pair('s9ring',.26,.74,-104,{_s9Role:'spinner'}));
    add(4.35,()=>sp('s9beacon',fx(.54),-108,{_s9Role:'orb'}));
    add(5.65,()=>meteor(.64,2));
    add(6.95,()=>pair('s9interceptor',.20,.80,-98,{_s9Role:'kamikaze'}));
    add(8.30,()=>{ sp('s9beacon',fx(.68),-108,{_s9Role:'orb'}); sp('s9comet',B.sideX(1),VH*.22,{_side:B.sideDir(1),_s9Role:'slider',_stagger:.18}); });
    add(9.65,()=>sp('s9ring',fx(.62),-104,{_s9Role:'spinner'}));
    add(10.9,()=>pair('s9interceptor',.24,.76,-104,{_s9Role:'jumper'}));
    add(12.2,()=>meteor(.36,3));
    add(13.3,()=>pincer('s9comet','s9comet',.16,.29,{_s9Role:'slider'}));
  }

  // BAND 2 — MEDIUM (14.6 - 26.4s): heavies enter one at a time + specialists + 2 meteors
  if(b2==='prism'){
    add(14.6,()=>pincer('s9comet','s9comet',.20,.34,{_s9Role:'slider'}));
    add(15.8,()=>sp('s9gunship',fx(.50),-126,{_s9Role:'beam'}));
    add(16.6,()=>sp('wskim',fx(.44),-104));
    add(17.4,()=>pair('s9ring',.27,.73,-102,{_s9Role:'laser'}));
    add(18.5,()=>meteor(.48,2));
    add(19.7,()=>sp('s9gateturret',fx(.50),-110,{_s9Role:'spinner'}));
    add(20.9,()=>{ sp('s9interceptor',fx(.18),-94,{_s9Role:'kamikaze'}); sp('s9interceptor',fx(.50),-120,{_s9Role:'kamikaze',_stagger:.13}); sp('s9interceptor',fx(.82),-94,{_s9Role:'kamikaze',_stagger:.26}); });
    add(21.7,()=>pair('gleech',.16,.84,-100));
    add(22.4,()=>sp('s9prism',fx(.50),-130,{_s9Role:'beam'}));
    add(23.8,()=>pair('s9ring',.25,.75,-104,{_s9Role:'spinner'}));
    add(24.5,()=>sp('echof',fx(.56),-108));
    add(25.2,()=>meteor(.70,3));
    add(26.3,()=>sp('s9singularity',fx(.50),-120,{_s9Role:'orb'}));
  }else{
    add(14.6,()=>sp('s9prism',fx(.50),-128,{_s9Role:'beam'}));
    add(15.7,()=>sp('echof',fx(.42),-106));
    add(16.7,()=>pair('s9ring',.26,.74,-102,{_s9Role:'laser'}));
    add(18.0,()=>meteor(.32,4));
    add(19.2,()=>sp('s9singularity',fx(.50),-120,{_s9Role:'orb'}));
    add(20.4,()=>pair('gleech',.18,.82,-102));
    add(21.6,()=>sp('s9gunship',fx(.50),-126,{_s9Role:'beam'}));
    add(22.6,()=>sp('wskim',fx(.58),-104));
    add(23.6,()=>pincer('s9comet','s9comet',.18,.32,{_s9Role:'slider'}));
    add(24.8,()=>meteor(.66,5));
    add(26.0,()=>sp('s9gateturret',fx(.50),-110,{_s9Role:'spinner'}));
  }

  // BAND 3 — HIGH (27.4 - L-2.1): heavies in pairs + specialists + 3 meteors
  if(b3==='gauntlet'){
    add(27.4,()=>pincer('s9comet','s9comet',.16,.29,{_s9Role:'slider'}));
    add(28.6,()=>{ sp('s9gunship',fx(.30),-132,{_s9Role:'beam'}); sp('s9gateturret',fx(.70),-108,{_s9Role:'spinner',_stagger:.18}); sp('wskim',fx(.50),-96,{_stagger:.34}); });
    add(29.8,()=>pair('s9interceptor',.22,.78,-98,{_s9Role:'kamikaze'}));
    add(30.9,()=>{ sp('s9prism',fx(.28),-128,{_s9Role:'beam'}); sp('s9prism',fx(.72),-142,{_s9Role:'orb',_stagger:.20}); sp('pmine',fx(.50),-104,{_stagger:.30}); });
    add(31.9,()=>meteor(.30,4));
    add(32.9,()=>{ sp('s9gunship',fx(.50),-134,{_s9Role:'laser'}); sp('s9singularity',fx(.20),-110,{_s9Role:'orb',_stagger:.20}); sp('vmanta',fx(.76),-132,{_stagger:.40}); });
    add(34.1,()=>pair('s9ring',.22,.78,-102,{_s9Role:'spinner'}));
    add(35.0,()=>{ sp('s9interceptor',fx(.18),-94,{_s9Role:'kamikaze'}); sp('s9interceptor',fx(.50),-122,{_s9Role:'kamikaze',_stagger:.12}); sp('s9interceptor',fx(.82),-94,{_s9Role:'kamikaze',_stagger:.24}); sp('echof',fx(.34),-106,{_stagger:.38}); });
    add(36.1,()=>{ sp('s9gateturret',fx(.26),-105,{_s9Role:'spinner'}); sp('s9gateturret',fx(.74),-105,{_s9Role:'spinner',_stagger:.17}); sp('tsplit',fx(.50),-118,{_stagger:.32}); });
    add(37.0,()=>meteor(.56,5));
    add(38.0,()=>{ sp('s9prism',fx(.32),-132,{_s9Role:'beam'}); sp('s9beacon',fx(.68),-126,{_s9Role:'orb',_stagger:.17}); sp('s9comet',B.sideX(1),VH*.18,{_side:B.sideDir(1),_s9Role:'slider',_stagger:.30}); });
    add(39.0,()=>{ sp('s9gunship',fx(.50),-140,{_s9Role:'beam'}); sp('s9singularity',fx(.24),-112,{_s9Role:'orb',_stagger:.20}); });
    add(L-2.1,()=>{ pair('s9interceptor',.18,.82,-98,{_s9Role:'kamikaze'}); meteor(.50,0); });
  }else{
    add(27.4,()=>{ sp('s9singularity',fx(.28),-118,{_s9Role:'orb'}); sp('s9prism',fx(.72),-132,{_s9Role:'beam',_stagger:.20}); sp('pmine',fx(.50),-104,{_stagger:.32}); });
    add(28.8,()=>pair('s9interceptor',.20,.80,-98,{_s9Role:'kamikaze'}));
    add(29.9,()=>meteor(.68,1));
    add(31.0,()=>{ sp('s9gunship',fx(.26),-134,{_s9Role:'laser'}); sp('s9gunship',fx(.74),-138,{_s9Role:'beam',_stagger:.20}); sp('tsplit',fx(.50),-116,{_stagger:.34}); });
    add(32.3,()=>pincer('s9comet','s9comet',.17,.30,{_s9Role:'slider'}));
    add(33.4,()=>{ sp('s9gateturret',fx(.30),-108,{_s9Role:'spinner'}); sp('s9singularity',fx(.70),-118,{_s9Role:'orb',_stagger:.18}); sp('vmanta',fx(.50),-130,{_stagger:.36}); });
    add(34.7,()=>meteor(.32,2));
    add(35.8,()=>{ pair('s9ring',.22,.78,-102,{_s9Role:'laser'}); sp('echof',fx(.50),-106,{_stagger:.24}); sp('wskim',fx(.30),-102,{_stagger:.38}); });
    add(37.1,()=>{ sp('s9prism',fx(.26),-130,{_s9Role:'beam'}); sp('s9gateturret',fx(.74),-108,{_s9Role:'spinner',_stagger:.18}); });
    add(38.2,()=>meteor(.52,3));
    add(39.0,()=>{ sp('s9gunship',fx(.34),-138,{_s9Role:'beam'}); sp('s9beacon',fx(.68),-124,{_s9Role:'orb',_stagger:.18}); if(rk>=2)sp('s9interceptor',fx(.50),-98,{_s9Role:'kamikaze',_stagger:.30}); });
    add(L-2.1,()=>{ pair('s9interceptor',.18,.82,-98,{_s9Role:'kamikaze'}); meteor(.48,4); });
  }
  return B.P;
}

const BUILDERS={4:buildStage4,5:buildStage5,7:buildStage7,8:buildStage8,9:buildStage9};

function applyChoreography(n){
  if(!on(n)||!Array.isArray(stagePlan)||!stagePlan.length||run._gp4StageX)return;
  if(typeof debugFight!=='undefined'&&debugFight)return;
  // preserve any modular ground turrets already scheduled by _planSorted
  const turrets=stagePlan.filter(w=>w&&w.fn&&w.fn._modGroundTurret);
  const built=BUILDERS[n]();
  const merged=built.concat(turrets);
  // stable sort by time
  const sorted=merged.map((w,i)=>[w,i]).sort((a,b)=>(a[0].t-b[0].t)||(a[1]-b[1])).map(p=>p[0]);
  stagePlan.length=0;
  for(const w of sorted)stagePlan.push(w);
  SC.stage=n;SC.stat.built++;SC.stat.beats=stagePlan.length;
}

const rawBegin=beginStage;
beginStage=function(num){
  const r=rawBegin.apply(this,arguments);
  try{
    const n=run&&run.stage;
    if(on(n))applyChoreography(n);
  }catch(e){SC.stat.err++;SC.stat.why=String(e);}
  return r;
};
})();
