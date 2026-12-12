(function(){
'use strict';
const atlas=new Image();atlas.src='assets/game/shared/ui/ui/widescreen_0918/operations_panels.png';
const room=document.getElementById('room');if(!room)return;
const left=document.createElement('canvas'),right=document.createElement('canvas'),clock=document.createElement('canvas');
const mapTop=document.createElement('div');mapTop.id='wide-map-top';room.appendChild(mapTop);
left.id='wide-left';right.id='wide-right';clock.id='wide-clock';
for(const c of [left,right,clock]){c.className='wide-overlay';c.setAttribute('aria-hidden','true');room.appendChild(c);}
const L=left.getContext('2d'),R=right.getContext('2d'),T=clock.getContext('2d');
const bgRect={cell:[27,190,126,211],panel:[1184,90,320,810],clock:[182,680,826,130]};
const portraits={};
function img(cache,key,path){if(!cache[key]){const im=new Image();im.src=path;cache[key]=im;}return cache[key];}
function pilotPortraitPath(key){return 'assets/game/pilots/'+key+'/portraits/pilots_0922/portraits/'+key+'-idle.png';}
function plate(g,source,x,y,w,h){if(atlas.complete&&atlas.naturalWidth)g.drawImage(atlas,...source,x,y,w,h);}
/* Engine UI rule: permanent HUD, leaderboard and side-panel copy uses the authored
   wide Command Alloy face. Dialogue copy keeps Command Signal inside conversations. */
function uiFace(){return window.BOF_UI_FACE||'game';}
function txt(g,str,x,y,size,color,align){if(typeof bmfDrawOn==='function')bmfDrawOn(g,uiFace(),str,x,y,size,align||'left');}
function pilot(){try{return (run&&run.pilot)||'cole';}catch(_){return 'cole';}}
function current(){try{return state;}catch(_){return '';}}
function values(){try{
 const key=pilot(),p=typeof PILOTS!=='undefined'?PILOTS.find(v=>v.key===key):null;
 const stage=current()==='stagesel'?sselCursor:(run.stage||1);
 const total=typeof achievementPoints==='function'?achievementPoints():0;
 const points=typeof furiousBalance==='function'?furiousBalance():0;
 const cap=typeof DIFF!=='undefined'&&DIFF?DIFF.continues:0;
 return {key,name:(p&&p.name)||key.toUpperCase(),stage,score:run.score||0,lives:run.lives||0,
  continues:cap<0?'Ã¢Ë†Å¾':Math.max(0,cap-(run.contUsed||0)),diff:(diffKey||'normal').toUpperCase(),points,total,
  objective:(typeof STAGES!=='undefined'&&STAGES[stage-1]?STAGES[stage-1].sub:'RETURN TO FURY HQ')};
}catch(_){return {key:'cole',name:'COLE',stage:1,score:0,lives:0,continues:0,diff:'NORMAL',points:0,total:0,objective:'STANDBY'};}}
function leaderboard(g,w,h,v){
 const panelW=Math.min(w-12,Math.floor(h*.45)),panelH=Math.min(h-20,Math.floor(panelW*810/320));
 const x=(w-panelW)/2,y=h-panelH-12;
 plate(g,bgRect.panel,x,y,panelW,panelH);
 const live=window.BOFOnline&&window.BOFOnline.topScores&&window.BOFOnline.topScores.length;
 txt(g,live?'ONLINE LEADERBOARD':'LOCAL LEADERBOARD',w/2,y+panelH*.20,Math.max(12,Math.min(18,panelW*.048)),'#ffe1a0','center');
 let scores=live?window.BOFOnline.topScores.map(r=>({name:String(r.callsign||'PILOT').toUpperCase(),score:r.score|0})):[{name:v.name,score:v.score}];
 if(!live)try{for(let i=0;i<CAMP_SLOTS;i++){const save=campReadSlot(i);if(save&&save.v===CAMP_SAVE_VER)scores.push({name:String(save.pilot||'PILOT').toUpperCase(),score:save.score||0});}}catch(_){}
 scores.sort((a,b)=>b.score-a.score);scores=scores.slice(0,4);
 scores.forEach((e,i)=>{const yy=y+panelH*(.397+i*.095);
  txt(g,(i+1)+'. '+e.name,x+panelW*.18,yy,Math.max(10,Math.min(14,panelW*.037)),'#c4d3e2');
  const score=Number(e.score).toLocaleString('en-US'),size=Math.max(12,Math.min(20,panelW*.052));
  const measured=bmfMeasure(uiFace(),score,size)||score.length*size*.7;
  txt(g,score,x+panelW*.82,yy,Math.min(size,size*panelW*.40/Math.max(1,measured)),'#f3cf86','right');});
 txt(g,live?'COLEFORGE LIVE':'ON THIS DEVICE',w/2,y+panelH*.89,Math.max(10,Math.min(13,panelW*.036)),'#94a9b7','center');
}
function rightPanel(g,w,h,v,isMap){
 const panelW=Math.min(w-12,Math.floor(h*.45)),panelH=Math.min(h-20,Math.floor(panelW*810/320));
 const x=(w-panelW)/2,y=h-panelH-12;
 plate(g,bgRect.panel,x,y,panelW,panelH);
 const port=v.key==='lizzie'&&typeof mapgLizzieCell==='function'?mapgLizzieCell('idle',false):img(portraits,v.key,pilotPortraitPath(v.key));
 if(port&&port.complete&&port.naturalWidth){const bx=x+panelW*.16,by=y+panelH*.075,bw=panelW*.68,bh=panelH*.24;
  const scale=Math.min(bw*.94/port.naturalWidth,bh*.94/port.naturalHeight),pw=port.naturalWidth*scale,ph=port.naturalHeight*scale;
  g.drawImage(port,bx+(bw-pw)/2,by+(bh-ph)/2,pw,ph);}
 const rows=[['SCORE',v.score.toLocaleString()],['FURY PTS',v.points],['ACHIEVEMENT PTS',v.total],['LIVES / CONT',v.lives+' / '+v.continues],['DIFFICULTY',v.diff],['OBJECTIVE',v.objective]];
 rows.forEach((row,i)=>{const yy=y+panelH*(.396+i*.095),fs=Math.max(10,Math.min(15,panelW*.047));
  txt(g,row[0],x+panelW/2,yy-panelH*.013,fs*.8,'#8bbbcf','center');
  const val=String(row[1]),f=row[0]==='SCORE'?Math.min(23,fs*1.45):val.length>20?Math.max(8,fs*.68):fs;
  txt(g,val,x+panelW/2,yy+panelH*.016,f,'#f2f6fb','center');});
}
function menuPanel(g,w,h,st){
 const panelW=Math.min(w-12,Math.floor(h*.45)),panelH=Math.min(h-20,Math.floor(panelW*810/320));
 const x=(w-panelW)/2,y=h-panelH-12;
 plate(g,bgRect.panel,x,y,panelW,panelH);
 let key='hub',name='',lines=['OPERATIONS','NEW GAME / LOAD','24 MANUAL SLOTS','ONE AUTO CHECKPOINT','SELECT A PILOT','STAND BY'];
 if(st==='diff'){lines=['DIFFICULTY','EASY TO FURIOUS','INSANITY LOCKED','FURIOUS ARMORY','SELECT A PILOT','STAND BY'];}
 if(st==='pilot'){
  try{const p=PILOTS[pilotIndex]||PILOTS[0];key=p.key;name=p.name||p.key.toUpperCase();lines=['PILOT ROSTER','CALLSIGN  '+name.toUpperCase(),'FURY DIVISION','SHIP READY','CONFIRM PILOT','GOOD LUCK'];}catch(_){}
 }
 const port=key==='lizzie'&&typeof mapgLizzieCell==='function'?mapgLizzieCell('idle',false):img(portraits,key,key==='hub'?'assets/game/shared/ui/ui/logo_0916/bof_logo.png':pilotPortraitPath(key));
 if(port&&port.complete&&port.naturalWidth){const bx=x+panelW*.16,by=y+panelH*.075,bw=panelW*.68,bh=panelH*.24;
  const scale=Math.min(bw*.94/port.naturalWidth,bh*.94/port.naturalHeight),pw=port.naturalWidth*scale,ph=port.naturalHeight*scale;
  g.drawImage(port,bx+(bw-pw)/2,by+(bh-ph)/2,pw,ph);}
 if(name)txt(g,name.toUpperCase(),x+panelW/2,y+panelH*.35,Math.max(12,panelW*.058),'#ffe3a3','center');
 lines.forEach((line,i)=>{const size=Math.max(9,Math.min(15,panelW*.045));
  const measure=typeof bmfMeasure==='function'?bmfMeasure(uiFace(),line,size):line.length*size*.65;
  const fit=Math.min(size,size*panelW*.64/Math.max(1,measure));
  txt(g,line,x+panelW/2,y+panelH*(.41+i*.095),fit,'#e1f0ff','center');});
}
function clockPanel(g,w,h){plate(g,bgRect.clock,0,0,w,h);const now=new Date();
 const stamp=[now.getHours(),now.getMinutes(),now.getSeconds()].map(v=>String(v).padStart(2,'0')).join(':');
 txt(g,'LOCAL '+stamp,w/2,h*.52,Math.max(12,h*.32),'#d9f1ff','center');}
let last=0,prev='';
/* perf (1211): getBoundingClientRect every 180 ms forced a synchronous layout (this tick's own style writes
   had just dirtied it). The game frame only moves on a resize, a fullscreen change or a body class change,
   so the rect is cached and re-measured only after one of those. */
let frameRect=null;const dirtyFrame=()=>{frameRect=null;};
addEventListener('resize',dirtyFrame);document.addEventListener('fullscreenchange',dirtyFrame);
try{new MutationObserver(dirtyFrame).observe(document.body,{attributes:true,attributeFilter:['class','style']});}catch(_){}
try{const gf=document.getElementById('game-frame');if(gf&&typeof ResizeObserver==='function')new ResizeObserver(dirtyFrame).observe(gf);}catch(_){}
function gameFrameRect(){return frameRect||(frameRect=document.getElementById('game-frame').getBoundingClientRect());}
function tick(now){requestAnimationFrame(tick);if(now-last<180)return;last=now;
 const st=current(),map=st==='stagesel',playing=['play','paused','continue','stageclear','gameover'].includes(st);
 const wide=innerWidth>=1150&&(map||document.body.classList.contains('fs'))&&!document.body.classList.contains('cinematic-full')&&!window.__bofSideHudOwnsLayout;
 document.body.classList.toggle('wide-map',wide&&map);
 document.body.classList.toggle('wide-playing',wide&&playing);
 const nativeMapW=innerHeight*480/512;
 const frame=map?{width:nativeMapW,height:innerHeight,left:(innerWidth-nativeMapW)/2,right:(innerWidth+nativeMapW)/2,top:0}:(wide?gameFrameRect():{width:0,height:0,left:0,right:0,top:0}),half=Math.max(0,(innerWidth-frame.width)/2),side=Math.min(460,Math.floor(half-18));
 const visible=wide&&side>=184;
 left.style.display=right.style.display=visible?'block':'none';clock.style.display=visible&&map&&!(typeof campPause!=='undefined'&&campPause)?'block':'none';mapTop.style.display='none';
 if(!visible)return;
 const h=Math.min(innerHeight-16,Math.max(420,Math.floor(frame.height))),top=Math.max(8,Math.round((innerHeight-h)/2));
 for(const [c,sideName] of [[left,'left'],[right,'right']]){
  const width=map&&sideName==='left'?Math.min(720,Math.max(side,Math.floor(innerWidth*.39))):side;
  const x=sideName==='left'?(map?8:Math.max(8,Math.floor(frame.left-side-8))):Math.min(innerWidth-side-8,Math.ceil(frame.right+8));
  // Scale the entire authored 320x810 panel together, including its content.
  // A wider rail adds margin; it cannot stretch the border away from its widgets.
  const k=Math.min(width/320,h/810),dw=Math.round(320*k),dh=Math.round(810*k);
  c.style.left=Math.round(x+(width-dw)/2)+'px';c.style.top=Math.round(top+(h-dh)/2)+'px';c.style.width=dw+'px';c.style.height=dh+'px';
  if(c.width!==320||c.height!==810){c.width=320;c.height=810;}
 }
 if(map){mapTop.style.left=Math.round(frame.left)+'px';mapTop.style.top=Math.round(frame.top)+'px';mapTop.style.width=Math.round(frame.width)+'px';mapTop.style.height=Math.round(frame.width*68/480)+'px';
  const cw=Math.min(400,Math.floor(frame.width*.58)),ch=Math.floor(cw*130/826);if(clock.width!==cw)clock.width=cw;if(clock.height!==ch)clock.height=ch;   /* perf (1211): no canvas reallocation when unchanged; it is cleared and redrawn below */
  clock.style.width=cw+'px';clock.style.height=ch+'px';clock.style.left=Math.round(frame.left+(frame.width-cw)/2)+'px';
  const barBottom=typeof CM2_BAR!=='undefined'?(cmap2BarY()+CM2_BAR.h):45;
  clock.style.top=Math.round(frame.top+frame.width*(barBottom-24)/480)+'px';}
 L.clearRect(0,0,left.width,left.height);R.clearRect(0,0,right.width,right.height);
 const v=values();
 if(map){rightPanel(R,right.width,right.height,v,true);T.clearRect(0,0,clock.width,clock.height);clockPanel(T,clock.width,clock.height);}
 else if(playing){leaderboard(L,left.width,left.height,v);rightPanel(R,right.width,right.height,v,false);}
 else{leaderboard(L,left.width,left.height,v);menuPanel(R,right.width,right.height,st);}
}
requestAnimationFrame(tick);
})();
