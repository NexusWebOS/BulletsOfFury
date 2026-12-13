'use strict';

// Yaw is sampled from an eight-view bank. Movement and facing have separate clocks.
const archonPasses = [3.05, 2.68, 2.34, 2.07, 1.85];
const archonTurns = [1, 3, 4, 5, 6];
const archonRotationSheet = 'archon_rotation';
XART._src['nca_'+archonRotationSheet] = 'assets/game/levels/stage_08/boss/archon_1212/rotation.png';
const archonRotationFrames = Array.from({length:8},(_,i)=>{
 const key = 'archon_yaw_'+i, white = key+'_hit';
 const x = i%4*384, y = Math.floor(i/4)*384;
 BOFX.cells[key] = [archonRotationSheet,x,y,384,384];
 BOFX.cells[white] = [archonRotationSheet,x,y+1536,384,384];
 return {key,white,w:384,h:384,pivot:[192,192]};
});
const archonRotationGlowFrames = Array.from({length:8},(_,i)=>{
 const key = 'archon_yaw_glow_'+i, white = 'archon_yaw_'+i+'_hit';
 const x = i%4*384, y = Math.floor(i/4)*384+768;
 BOFX.cells[key] = [archonRotationSheet,x,y,384,384];
 return {key,white,w:384,h:384,pivot:[192,192]};
});
archonRotationFrames[0] = NB23_ART.banks.brain[0];
archonRotationGlowFrames[0] = NB23_ART.banks.charge[6];
function archonRotationEye(x,y,profile) {
 return profile===2 ? {x:Math.round(x)+82,y:Math.round(y)+23}
                    : {x:Math.round(x)-79,y:Math.round(y)+26};
}
function archonRotationContact(b,P,x,y) {
 return nb23PixelAt(archonRotationFrames[P.frame],b,x,y);
}
const archonRotationNativeAt = nb23At;
nb23At = function(b,x,y) {
 const P = b._r30?.v18?.attack;
 return P?.rotation && P.frame!=null ? archonRotationContact(b,P,x,y) : archonRotationNativeAt(b,x,y);
};
function archonRotationBody(b) {
 const P = b._r30.v18.attack;
 const f = P.frame??0;
 const flash = Math.max(b.flash||0,b.parts[0]?.flash||0)>0;
 nb23Blit(archonRotationFrames[f],b.x,b.y,flash);
 if (!flash && P.glow>0.01) {
  ctx.save();
  ctx.globalAlpha = clamp(P.glow,0,1);
  nb23Blit(archonRotationGlowFrames[f],b.x,b.y,false);
  ctx.restore();
 }
}
let archonRotationDrawBody;
function archonRotationDraw(b,P) {
 if (P.warning) archonWarning(P.warning.at,P.warning.angle,P.warning.k,24);
 archonRotationDrawBody ??= (window.S8C10?.bodyWrap?window.S8C10.bodyWrap(archonRotationBody):archonRotationBody);
 archonRotationDrawBody(b);
 for (const ray of P.rays) archonBeam(ray,P.t);
}
function archonRotationStart(b, P, difficulty) {
 P.rotation = true;
 P.frame = 0;
 P.glow = 0;
 P.cloudAlpha = 1;
 P.tell = 1.1;
 P.recover = 1.05;
 P.side = b.x < camLeftX()+viewW()/2 ? -1 : 1;
 P.routes = [];
 let time = P.tell, yaw = 1;
 for (let i = 0; i < archonPasses.length; i++) {
  const duration = archonPasses[i]*[1.1, 1, .86][difficulty];
  const side = P.side*(i%2 ? -1 : 1);
  const route = {time, duration, side, bottom:i%2===0, yaw, turns:archonTurns[i], shots:[]};
  if (difficulty > 0 && i >= (difficulty===2 ? 1 : 2)) {
   for (const [fraction, direction] of [[.34,-side],[.70,side]]) {
    const profile = direction===1 ? .25 : .75;
    const step = clamp(Math.round(fraction*route.turns-profile),0,route.turns-1);
    const at = (step+profile)/route.turns*duration;
    route.shots.push({at, direction, length:Math.min(.18,duration/route.turns*.20)});
   }
   route.shots.sort((a,z)=>a.at-z.at);
  }
  P.routes.push(route);
  yaw += route.turns+1;
  time += duration+.34;
 }
 P.active = time-P.tell;
}
function archonRotationEdges() {
 // Use world endpoints so panning cannot turn a crossing into a teleport.
 return [-210, worldWidth()+210];
}
function archonRotationRow(bottom) {
 return viewTopY()+viewH()*(bottom ? .70 : .30);
}
function archonRotationTick(b, P) {
 const edges = archonRotationEdges();
 P.warning = null;
 if (P.t < P.tell) {
  const progress = P.t/P.tell;
  b.x = lerp(P.origin.x, edges[P.side===1 ? 1 : 0], progress*progress);
  b.y = P.origin.y;
  P.yaw = progress*progress;
 } else {
  const index = P.routes.findLastIndex(route=>P.t>=route.time);
  const route = P.routes[index];
  const age = P.t-route.time, progress = clamp(age/route.duration,0,1);
  const start = edges[route.side===1 ? 1 : 0], end = edges[route.side===1 ? 0 : 1];
  const row = archonRotationRow(route.bottom);
  b.x = lerp(start,end,progress);
  b.y = row;
  P.yaw = route.yaw+progress*route.turns;
  // Complete the row change beyond the playfield before re-entry.
  if (age>=route.duration) {
   const transfer = archonEase((age-route.duration)/.34);
   b.y = lerp(row,archonRotationRow(!route.bottom),transfer);
   P.yaw += transfer;
  }
  if (P.t>=P.tell+P.active) {
   const recovery = archonEase((P.t-P.tell-P.active)/P.recover);
   const shake = (D124.reduced?1:5)*Math.sin(Math.PI*recovery);
   b.x = lerp(end,camLeftX()+viewW()/2,recovery)+Math.sin(P.t*72)*shake;
   b.y = lerp(archonRotationRow(false),viewTopY()+viewH()*.32,recovery)+Math.cos(P.t*58)*shake-Math.sin(Math.PI*recovery)*10;
   P.yaw = Math.round(P.yaw)+recovery;
  }
  for (const shot of route.shots) {
   const elapsed = age-shot.at;
   const profile = shot.direction===1 ? 2 : 6;
   if (elapsed<0 && elapsed>=-.47) {
    const x = lerp(start,end,shot.at/route.duration);
    P.warning = {at:archonRotationEye(x,row,profile),angle:shot.direction===1?0:Math.PI,k:1+elapsed/.47};
    combatWarningTick(b,'archon-spin-'+b._r30.v18.seq+'-'+index+'-'+profile,elapsed+.47,.47);
   } else if (elapsed>=0 && elapsed<shot.length) {
    if (!shot.fired) {
     shot.fired = true;
     r30Sound('combatBeam0927');
     d124Log('archon-profile-shot',b,{index,profile,row});
    }
    P.profile = profile;
    // The profile pulse starts horizontal, then tips into the next yaw
    // frame using directional beam cells and the same collision ray.
    const angle = (shot.direction===1?0:Math.PI)+shot.direction*.098*archonEase(elapsed/shot.length);
    P.rays.push(archonRay(archonRotationEye(b.x,b.y,profile),angle,false));
   }
  }
 }
 P.frame = P.rays.length ? P.profile : ((Math.round(P.yaw*8)%8)+8)%8;
 // Fade swirls out smoothly as he slides into the spin, then fade them back in
 // as he shakes/levitates back into action during recovery (zero pop on exit).
 const rec = P.t>=P.tell+P.active ? archonEase((P.t-P.tell-P.active)/P.recover) : 0;
 P.cloudAlpha = P.t<P.tell ? 1-archonEase(P.t/.65) : rec>0 ? archonEase((rec-.12)/.88) : 0;
 // Smoothly fade/pulse the purple cortex into fiery orange as he spins,
 // surging to full orange during profile laser charge/fire and settling on recovery.
 const pulseRate = P.t<P.tell ? 3.2 : 4.2 + clamp((P.t-P.tell)/Math.max(1,P.active),0,1)*4.6;
 const baseGlow = (.12 + .78*(.5-.5*Math.cos(P.t*pulseRate)))*(1-rec);
 const warnGlow = P.warning ? archonEase(P.warning.k) : 0;
 P.glow = P.rays.length ? 1 : clamp(Math.max(baseGlow, warnGlow), 0, 1);
 b._noHit = b.x+112<camLeftX() || b.x-112>camRightX();
 // The high-speed hull itself threatens anyone staying in its row.
 for (const seat of seatList()) withSeat(seat,()=>{
  if (player.dead || player.out || b._noHit) return;
  if (Math.abs(player.x-b.x)<114 && Math.abs(player.y-b.y)<144 &&
      archonRotationContact(b,P,player.x,player.y)) playerHit('Neural Archon spinning pass');
 });
}
