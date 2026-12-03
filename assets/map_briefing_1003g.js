'use strict';
/* October 3: blank authored panels, centered live copy and a fixed Lizzie portrait bezel. */
const MAPG_BRIEFINGS=[
 'INFILTRATE THE JUNGLE AIRSTRIP. DESTROY THE OCCUPATION FORCES AND BREAK THE DAM.',
 'BREAK THROUGH THE FOUNDRY. CROSS THE FIRE LANES BETWEEN BURSTS.',
 'FOLLOW THE ICE RAIL LINE. WATCH FOR MISSILES AGAINST THE SNOW.',
 'CLEAR THE MISSILE AIRBASE. INTERCEPT THE WARHEADS OVER THE HIGHWAY.',
 'INTERCEPT CHRONOS IN ORBIT. EIGHT WARP GATES LEAD TO THE RIFT.',
 'BREAK THE CARRIER GUNS. CHOOSE WHICH THREAT TO INTERCEPT OVER THE CITY.',
 'DISARM THE DREDGER, THEN HUNT THE WARDEN THROUGH THE SEWER WORKS.',
 'BREAK THE HOST ARMS. DEFEAT DRACODIA AND HIS FOUR COPIED FORMS.',
 'DISARM TIDAL SOVEREIGN. DEFEAT EVENT HORIZON TO RETURN TO ORBIT.'
];
XART._src.mapg_briefing='assets/game/shared/campaign/map_briefing_1003g/briefing_blank.png';
XART._src.mapg_lizzie_frame='assets/game/shared/campaign/map_briefing_1003g/lizzie_frame.png';
XART._src.mapg_lizzie_source='assets/game/pilots/lizzie/portraits/pilots_0922/sheets/lizzie_expressions.png';
const MAPG={rect:{x:12,y:382,w:456,h:106},panelSource:[0,98,2170,484],portraitCache:new Map()};
function mapgWarm(){for(const k of ['mapg_briefing','mapg_lizzie_frame','mapg_lizzie_source'])XART.rdy(k);}
const MAPG_OPEN=openStageSelect;
openStageSelect=function(stage,options){
 mapgWarm();
 return MAPG_OPEN.call(this,stage,options?.boot?{...options,boot:false}:options);
};
function mapgCopy(stage){
 const s=STAGES[stage-1];if(!s)return null;
 if(stage>=6&&stage<=8&&typeof nf100Ends==='function'&&nf100Ends()){
  return {title:'STAGE '+stage+'  /  '+s.sub,status:'LOCKED',body:'PLAY ON HARD OR HIGHER TO CONTINUE PAST CHRONOS IN STAGE 5.'};
 }
 const unlocked=cmap2Unlocked(stage),rank=campaign.rank?.[stage];
 const status=rank?'REPLAY AVAILABLE  /  RANK '+rank:unlocked?'READY TO DEPLOY':'LOCKED';
 let body=unlocked?MAPG_BRIEFINGS[stage-1]:stage===9?'PASS ALL EIGHT WARP GATES IN STAGE 5 TO OPEN THE RIFT.':'CLEAR STAGE '+(stage-1)+' TO OPEN THIS MISSION.';
 if(stage===5&&unlocked&&typeof nf100Ends==='function'&&nf100Ends())body='DEFEAT CHRONOS IN ORBIT TO COMPLETE THIS CAMPAIGN.';
 return {title:'STAGE '+stage+'  /  '+s.sub,status,body};
}
function mapgBriefingDraw(stage){
 const copy=typeof stage==='object'?stage:mapgCopy(stage);if(!copy)return;
 if(!XART.rdy('mapg_briefing')||!bmfReady('game')||!bmfReady('dialogue'))return;
 const r=MAPG.rect;ctx.save();ctx.imageSmoothingEnabled=false;
 ctx.drawImage(XART.get('mapg_briefing'),...MAPG.panelSource,r.x,r.y,r.w,r.h);
 const prior=_msgFace;msgFaceUse('game');
 msgDrawBlock({text:copy.title,x:r.x+18,y:r.y+12,w:r.w-36,h:26,maxH:15,minH:10,
   color:'#ffe7a0',align:'center',stableCenter:true,valign:'middle',lineMul:1.15});
 if(copy.status)msgText(copy.status,r.x+r.w/2,r.y+46,10,copy.status==='LOCKED'?'#ffc3a2':'#a9f3d9');
 msgFaceUse('dialogue');
 msgDrawBlock({text:copy.body,x:r.x+22,y:r.y+(copy.status?55:45),w:r.w-44,h:35,maxH:11,minH:9,
   color:'#ffe7a0',align:'center',stableCenter:true,valign:'middle',lineMul:1.3});
 msgFaceUse(prior);ctx.restore();
}
/* The generated sheet's columns overlap decorative rails and are not equal quarters.
   Keep the approved likeness and pose pixels. Draw its full interior into one new
   complete bezel. Talk cells replace ONLY the mouth, never the body, frame or anchor. */
const MAPG_LIZZIE={
 idle:[29,34,325,302],happy:[378,34,316,302],laugh:[753,34,325,302],anger:[1100,34,316,302],
 sad:[29,398,325,300],crash:[378,398,316,300],victory:[753,398,325,300],
 mouths:{'talk-small':[168,884,48,43],'talk-medium':[501,884,48,43],
   'talk-wide':[892,884,48,43],'talk-o':[1219,884,48,43]}
};
function mapgLizzieCell(em,comm){
 const id=em+':'+comm;if(MAPG.portraitCache.has(id))return MAPG.portraitCache.get(id);
 if(!XART.rdy('mapg_lizzie_source')||!XART.rdy('mapg_lizzie_frame'))return null;
 const source=XART.get('mapg_lizzie_source'),frame=XART.get('mapg_lizzie_frame');
 const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');g.imageSmoothingEnabled=false;
 if(comm){g.translate(256,0);g.scale(-1,1);}
 g.drawImage(frame,31,45,1191,1167,0,0,256,256);
 g.save();g.beginPath();g.moveTo(45,25);g.lineTo(211,25);g.lineTo(232,46);g.lineTo(232,211);
 g.lineTo(211,234);g.lineTo(45,234);g.lineTo(24,211);g.lineTo(24,46);g.closePath();g.clip();
 const rect=MAPG_LIZZIE[em]||MAPG_LIZZIE.idle;
 g.drawImage(source,...rect,24,25,208,209);
 const mouth=MAPG_LIZZIE.mouths[em];
 if(mouth){const sx=208/325,sy=209/302;g.drawImage(source,...mouth,24+(168-29)*sx,25+(160-34)*sy,48*sx,43*sy);}
 g.restore();c.complete=true;c.naturalWidth=c.naturalHeight=256;MAPG.portraitCache.set(id,c);return c;
}
const MAPG_TOUCH=XART._touch;
XART._touch=function(k){
 const m=/^(comm_lizzie_|port_cf_lizzie_|port_lizzie_)(.+)$/.exec(k||'');
 if(m||k==='face_lizzie'){
  let em=m?m[2]:'idle';if(em==='smile')em='happy';if(em==='alert')em='crash';
  return mapgLizzieCell(em,!!m&&m[1]==='comm_lizzie_');
 }
 return MAPG_TOUCH.apply(this,arguments);
};
mapgWarm();
