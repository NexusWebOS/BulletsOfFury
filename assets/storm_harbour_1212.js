"use strict";
// Keep the storm deck through the choice and Harrier. Only an actual
// Thunderhead or five-ship Rough Riders entrance commits the descent.
const stormSky={base:bg6LoopDraw,age:0,clock:0,active:false,begin:beginStage,play:updatePlay};
function stormSkyLive(){
 return run.stage===6&&!run._gp4StageX&&!(typeof Rival24!=='undefined'&&Rival24.active);
}
beginStage=function(){
 stormSky.clock=stormSky.age=0;stormSky.active=false;
 return stormSky.begin.apply(this,arguments);
};
updatePlay=function(dt){
 const exposure=atomFlash;
 const result=stormSky.play.apply(this,arguments);
 if(stormSkyLive()&&state===GS.PLAY){
  // RR33 pauses updateAtomBooms while the weather clock still fires.
  // Continue its exposure decay only on frames the native owner skipped.
  if(exposure>0&&atomFlash===exposure&&rr33Protected(boss))
   atomFlash=Math.max(0,exposure-2*dt);
  stormSky.clock+=dt;
  if(!stormSky.active&&bossActive&&boss&&!boss.dead&&(rr33Group(boss)||th114Own(boss)))stormSky.active=true;
  if(stormSky.active)stormSky.age+=dt;
 }
 return result;
};
function stormAltitude(){
 return s6FlightEase(stormSky.age/6.4);
}
function stormHarbour(w,h,y,z){
 const t=stormSky.age,city=stormArt.metro,map=XART.get(city.key);
 const water=LS112_ART.materials['night-water'],frame=Math.floor(t*water.fps)%water.frames;
 const scale=.44+.40*z,halfW=w/(2*scale),halfH=h/(2*scale);
 // One origin for both rows. Keep the fractional zoom on the context,
 // never round the height and the next row's position independently.
 const offset=Math.floor((t*144)%city.ch),current=Math.floor(t*32)%water.w;
 ctx.save();
 ctx.translate(w/2,y+h/2);ctx.scale(scale,scale);
 for(let top=offset-Math.ceil((halfH+offset)/city.ch)*city.ch;top<halfH;top+=city.ch){
  const river=top+city.riverY;
  if(river<halfH&&river+city.riverH>-halfH){
   for(let x=current-Math.ceil((halfW+current)/water.w)*water.w;x<halfW;x+=water.w)
    ls112Frame(water,frame,x,river-4);
  }
  // During descent only, extend the outer blocks past the camera edges.
  // The full-width avenue and the central expressway meet at the loop cut.
  const side=Math.ceil(Math.max(0,halfW-city.cw/2)/city.cw);
  for(let i=-side;i<=side;i++){
   ctx.save();ctx.translate(i*city.cw,top);
   if(i%2)ctx.scale(-1,1);
   ctx.drawImage(map,-city.cw/2,0);
   ctx.restore();
  }
 }
 ctx.restore();
}
// Distance controls flight parallax. Internal light and crosswinds use game
// time, so they keep moving through the Rough Riders' formation slowdown.
const stormLayers=[
 {size:198,rate:.53,wind:19,rows:3,alpha:.68,fade:.05,ids:[1,3,0,2]},
 {size:318,rate:.91,wind:-31,rows:2,alpha:.84,fade:.19,ids:[0,2,1,3]},
 {size:424,rate:1.38,wind:46,rows:2,alpha:.78,fade:.41,ids:[2,0,3,1]}
];
function stormPulse(t,seed){
 const phase=(t+seed*1.71)%(2.8+.31*(seed%5));
 const peak=(at,width)=>Math.max(0,1-Math.abs(phase-at)/width);
 return .29+.16*Math.sin(t*2.2+seed)+.56*peak(.42,.36)+1.04*peak(.81,.17)+.48*peak(1.14,.26);
}
// The moving banks thin out more than the distant storm deck.
function stormCloudFade(z,start){
 return 1-.75*s6FlightEase((z-start)/(1-start));
}
function stormBanks(scroll,w,h,y,z){
 const t=stormSky.clock;
 for(const [li,L] of stormLayers.entries()){
  const fade=stormCloudFade(z,L.fade);
  const span=h+L.size;
  const outer=L.rows*2;
  for(let j=0;j<outer+2;j++){
   const seed=li*11+j,kind=L.ids[j%4],angle=t*.51+seed*2.8;
   // Stagger two central banks between the side columns. Their shorter
   // lateral travel keeps the centre occupied through either pursuit turn.
   const middle=j>=outer;
   const lane=middle?.50:(j%2?.84:.16);
   const phase=middle?.16+li*.27+(j-outer)*.5:(j+.32*li)/outer;
   const cx=w*lane+Math.sin(angle)*L.wind+s6TurnOffset()*(middle?.05:.22);
   const cy=y-L.size/2+((scroll*L.rate+span*phase)%span);
   const k=L.size/320;
   stormBlit('banks',kind,cx,cy,k,null,fade*L.alpha);
   if(kind===1||kind===2){
    const light=stormPulse(t,seed)*fade*L.alpha;
    ctx.save();ctx.globalCompositeOperation='lighter';
    stormBlit('violet',kind-1,cx,cy,k,null,Math.min(1,light));
    if(light>1)stormBlit('violet',kind-1,cx,cy,k,null,light-1);
    ctx.restore();
   }
  }
 }
}
function stormDeckLayer(x,y,w,h){
 ctx.drawImage(XART.get(stormArt['storm-deck'].key),x,y,w,h);
 const key=stormArt['storm-light'].key;
 if(!XART.rdy(key))return;
 ctx.save();ctx.globalCompositeOperation='lighter';
 ctx.globalAlpha*=Math.min(1,stormPulse(stormSky.clock,7));
 ctx.drawImage(XART.get(key),x,y,w,h);ctx.restore();
}
bg6LoopDraw=function(img,key,scroll,w,h,y){
 const deck=stormArt['storm-deck'],port=stormArt.metro;
 if(!stormSkyLive()||key!=='stage6_blue_master'||!XART.rdy(deck.key))
  return stormSky.base.apply(this,arguments);
 const ready=XART.rdy(port.key)&&XART.rdy(LS112_ART.materials['night-water'].key);
 const z=ready?stormAltitude():0;
 const clear=.5*s6FlightEase((z-.06)/.86);
 _masterSrcY=((img.height-h-scroll)%img.height+img.height)%img.height-y;
 ctx.save();
 try{
  ctx.imageSmoothingEnabled=false;ctx.beginPath();ctx.rect(0,y,w,h);ctx.clip();
  if(clear>0)stormHarbour(w,h,y,z);
  // The same deck remains at half opacity after the city appears.
  {
   ctx.save();ctx.globalAlpha*=1-clear;
   const height=Math.round(deck.ch*w/deck.cw),dx=Math.round(s6TurnOffset());
   const offset=Math.round((scroll*.36)%height);
   for(let row=y+offset-height;row<y+h;row+=height){
    stormDeckLayer(dx,row,w,height);
    if(dx){ctx.save();ctx.translate(dx>0?dx:dx+2*w,0);ctx.scale(-1,1);
     stormDeckLayer(0,row,w,height);ctx.restore();}
   }
   ctx.restore();
  }
  stormBanks(scroll,w,h,y,z);
  bg6CloudsDraw(scroll,w,h,y,.45*stormCloudFade(z,.30));
 }finally{ctx.restore();}
};
