'use strict';

const BOF_LANGUAGE_KEY='bof_language';
const BOF_EN={
 id:'en',label:'English',direction:'ltr',
 text:{'menu.language':'Language','menu.confirm':'Confirm','menu.back':'Back'},
 legacy:{},dialogue:{}
};
const BOF_LOCALES=new Map([BOF_EN,BOF_ES_419,...BOF_OPTION_LOCALES].map(pack=>[pack.id,pack]));
const BOF_LANGUAGE={
 pack:BOF_EN,menu:null,latinReady:false,
 base:{title:drawMenuButtons,handleTitle:handleTitleInput,scene:drawScene,footer:menuControlFooter,
  mode:modePanelDraw,stageLoad:stageLoadBegin,line:ip21Line,briefing:BOFCinematicDirector.play,dialogue:dlgBox,
  contents:ui20PanelContents,block:msgDrawBlock,menuText:mw21Text,pilotCopy:pcScreenCopy,
  arcadeText:arcDraw}
};

function bofLocaleMatch(id){
 const key=String(id||'').toLowerCase().replaceAll('_','-');
 if(key==='latam'||key==='spanish'||key==='es'||key.startsWith('es-'))return BOF_ES_419;
 if(key==='english'||key==='en'||key.startsWith('en-'))return BOF_EN;
 const base=key.split('-')[0];
 return BOF_OPTION_LOCALES.find(p=>p.id.toLowerCase()===key||p.aliases.includes(key))||
  BOF_OPTION_LOCALES.find(p=>key.startsWith(p.id.toLowerCase()+'-'))||
  BOF_OPTION_LOCALES.find(p=>p.id===base||p.aliases.includes(base))||null;
}
function bofLocaleInitial(){
 try{
  const saved=BOF_LOCALES.get(localStorage.getItem(BOF_LANGUAGE_KEY));
  if(saved)return saved;
 }catch(e){}
 return bofLocaleMatch(globalThis.BOFSteamLanguage)||
  (navigator.languages||[]).map(bofLocaleMatch).find(Boolean)||BOF_EN;
}
function bofLocaleText(id){
 return BOF_LANGUAGE.pack.text?.[id]??BOF_LANGUAGE.pack.legacy[BOF_EN.text[id]?.toUpperCase()]??BOF_EN.text[id]??id;
}
function bofLocaleSpanish(){return BOF_LANGUAGE.pack===BOF_ES_419;}
const BOF_LOCALE_MENU_ALIASES={
 'CHOOSE GAME MODE':'SELECT MODE','CHOOSE YOUR PILOT':'SELECT PILOT','CHOOSE YOUR PILOT!':'SELECT PILOT',
 'PILOT SELECT':'SELECT PILOT','STAGE SELECT':'SELECT STAGE','DIFFICULTY':'SELECT DIFFICULTY',
 'PAUSED':'PAUSE','RESTART STAGE':'RESTART LEVEL','QUIT GAME':'EXIT GAME','MAIN MENU':'RETURN TO MAIN MENU',
 'ENTER YOUR PASSWORD':'ENTER PASSWORD','DELETE':'CLEAR','STAGE COMPLETE':'STAGE CLEAR',
 'MISSION COMPLETE':'STAGE CLEAR','CRITICAL ALERT':'WARNING','BEST SCORE':'HIGH SCORE',
 'HIGH':'HIGH SCORE','CHOOSE':'SELECT','RETURN':'BACK','MUSIC VOLUME':'MUSIC','VOICE VOLUME':'VOICE'
};
function bofLocalePhrase(text){
 if(BOF_LANGUAGE.pack===BOF_EN||typeof text!=='string')return text;
 const pack=BOF_LANGUAGE.pack;
 if(pack.dialogue&&Object.hasOwn(pack.dialogue,text))return pack.dialogue[text];
 const u=text.toUpperCase();
 if(Object.hasOwn(pack.legacy,u))return pack.legacy[u];
 const expanded=typeof bofFullPhrase==='function'?bofFullPhrase(text):null;
 if(expanded)return expanded;
 if(!bofLocaleSpanish()){
  const key=BOF_LOCALE_MENU_ALIASES[u];
  return (key&&pack.legacy[key])||text;
 }
 let m=/^(\d+) (LIFE|LIVES|CONTINUE|CONTINUES)$/.exec(u);
 if(m)return m[1]+' '+pack.legacy[m[2]];
 m=/^(STAGE|LEVEL|SCORE|HIGH SCORE|HIGH|PAGE|SHIELD L|SPEED|ARMOR|LIVES|MISSILES) ([X\d,/:. +%-]+)$/.exec(u);
 if(m)return (m[1]==='SHIELD L'?'ESCUDO N.':pack.legacy[m[1]])+' '+m[2];
 m=/^LOADING STAGE (\w+)(.*)$/.exec(u);
 if(m)return 'CARGANDO ETAPA '+m[1]+m[2];
 m=/^GOOD LUCK, (.+)!$/.exec(u);
 if(m)return '¡BUENA SUERTE, '+m[1]+'!';
 m=/^FLIGHT BASICS (\d+ \/ \d+) - PAUSE TO SKIP$/.exec(u);
 if(m)return 'PRÁCTICA '+m[1]+' - PAUSA PARA OMITIR';
 m=/^FLY THROUGH THE MARKERS (.+)$/.exec(u);
 if(m)return 'PASA POR LOS MARCADORES '+m[1];
 m=/^HOLD (.+) TO FIRE\. CLEAR THESE TWO PRACTICE TARGETS\.$/.exec(text);
 if(m)return 'MANTÉN '+m[1]+' PARA DISPARAR. DERRIBA LOS DOS BLANCOS.';
 m=/^RELEASE FIRE\. (.+) LOCKS A TARGET\. (.+) LAUNCHES A MISSILE\.$/.exec(text);
 if(m)return 'DEJA DE DISPARAR. '+m[1]+' FIJA EL BLANCO. '+m[2]+' LANZA UN MISIL.';
 m=/^HOLD (.+) FOR TWO LOCKS\. PRESS (.+) TO LAUNCH BOTH\.$/.exec(text);
 if(m)return 'MANTÉN '+m[1]+' Y FIJA DOS BLANCOS. PULSA '+m[2]+' PARA LANZAR AMBOS MISILES.';
 m=/^SHOOT THE RED CRATE AND COLLECT (.+)\. THAT IS YOUR PILOT SPECIAL\.$/.exec(text);
 if(m)return 'DISPARA A LA CAJA ROJA Y RECOGE '+bofLocalePhrase(m[1])+'. ES TU ATAQUE ESPECIAL.';
 m=/^DETECTING ANOMALIES OVER THE MYSTERIOUS JUNGLE, (.+) SETS OFF TO FIND ANSWERS WHILE (?:HIS|HER) COMMUNICATIONS SYSTEM IS DOWN\.$/.exec(u);
 if(m)return 'Con las comunicaciones caídas, '+m[1]+' investiga las anomalías de la selva.';
 return text;
}

const BOF_LANGUAGE_ART='assets/game/shared/ui/localization/';
Object.assign(XART._src,{
 bof_locale_row:BOF_LANGUAGE_ART+'menu-row.webp',
 bof_locale_globe:BOF_LANGUAGE_ART+'globe.png',
 bof_locale_stage1:BOF_LANGUAGE_ART+'stage1-es-419.webp',
 bof_locale_alert:BOF_LANGUAGE_ART+'alert-es-419.webp',
 bof_locale_shoot:BOF_LANGUAGE_ART+'shoot-es-419.png'
});
for(const [bank,a] of Object.entries(BOF_LATIN_ART)){
 XART._src[a.key]=a.path;
 Object.assign(PM27_ART.banks[bank].glyphs,a.glyphs);
}
const BOF_LOCALE_FONT_KEYS=Object.values(BOF_LATIN_ART).map(x=>x.key);
function bofLocaleWarm(){
 const ready=BOF_LOCALE_FONT_KEYS.map(key=>XART.rdy(key)).every(Boolean);
 BOF_LANGUAGE.latinReady=ready;
 return ready;
}
function bofLocaleSet(pack,save=false){
 const previous=BOF_LANGUAGE.pack;
 BOF_LANGUAGE.pack=pack;
 document.documentElement.lang=pack.id;
 if(save){try{localStorage.setItem(BOF_LANGUAGE_KEY,pack.id);}catch(e){}}
 if(pack===BOF_ES_419)bofLocaleWarm();
 if(pack.sheet)XART.rdy(pack.sheet);
 if(previous!==pack&&previous.sheet)XART.releaseStageTextures?.([previous.sheet]);
 UI20.dirty=true;UI20.cache.clear();pilotNamePlates.clear();
 controlHintShellTick.done=false;
}
const BOF_LOCALE_BITMAP_PATH='assets/game/shared/ui/localization/options/';
const BOF_LOCALE_LABEL_SHEET='bof_locale_labels_1201';
XART._src[BOF_LOCALE_LABEL_SHEET]=BOF_LOCALE_BITMAP_PATH+'labels.webp';
for(const pack of BOF_OPTION_LOCALES){
 pack.sheet='bof_locale_1201_'+pack.id;
 XART._src[pack.sheet]=BOF_LOCALE_BITMAP_PATH+pack.id+'.webp';
}

function bofLocaleBitmap(value,height,width=Infinity){
 const text=String(value??'');
 const label=Object.hasOwn(BOF_OPTION_LABELS,text);
 const pack=BOF_LANGUAGE.pack;
 const translated=label?text:bofLocalePhrase(text);
 const entries=label?BOF_OPTION_LABELS:pack.sprites;
 if(!entries||!Object.hasOwn(entries,translated))return null;
 const frames=entries[translated];
 let i=BOF_OPTION_HEIGHTS.length-1;
 while(i>0&&(BOF_OPTION_HEIGHTS[i]>height||frames[i][2]-4>width))i--;
 return {frame:frames[i],sheet:label?BOF_LOCALE_LABEL_SHEET:pack.sheet,text:translated};
}

function bofLocaleBitmapDraw(g,bitmap,x,y,{align='center',color,palette,alpha=1}={}){
 const [sx,sy,w,h]=bitmap.frame;
 if(!XART.rdy(bitmap.sheet))return null;
 const tone=palette||pm27Palette(color);
 const muted=alpha<.55||['#afc8de','#b6d5e8','#8595a7','#9eacbd','#888888'].includes(color);
 const column=muted?1:tone==='gold'?2:tone==='ember'?3:0;
 const left=Math.round(x-(align==='center'?w/2:align==='right'?w-2:2));
 g.save();
 g.globalAlpha=1;
 g.globalCompositeOperation='source-over';
 g.filter='none';
 g.shadowBlur=0;
 g.imageSmoothingEnabled=false;
 g.drawImage(XART.get(bitmap.sheet),sx+column*w,sy,w,h,left,Math.round(y-h/2),w,h);
 g.restore();
 return w-4;
}

XART.rdy(BOF_LOCALE_LABEL_SHEET);
bofLocaleSet(bofLocaleInitial());
XART.rdy('bof_locale_row');
XART.rdy('bof_locale_globe');

stageLoadBegin=function(n,keys){
 if(bofLocaleSpanish()){
  const stageArt=n===1?['bof_locale_stage1']:[];
  keys=[...(keys||[]),...stageArt,'bof_locale_alert','bof_locale_shoot'];
 }
 return BOF_LANGUAGE.base.stageLoad.call(this,n,keys);
};

function bofLocalePlate(x,y){
 if(!XART.rdy('bof_locale_row'))return false;
 ctx.drawImage(XART.get('bof_locale_row'),Math.round(x)-122,Math.round(y)-16);
 return true;
}
function bofLocaleGlobe(x,y){
 if(XART.rdy('bof_locale_globe'))ctx.drawImage(XART.get('bof_locale_globe'),Math.round(x)-9,Math.round(y)-9);
}
function bofLocaleOpen(){
 BOF_LANGUAGE.menu={
  from:state,selected:[...BOF_LOCALES.values()].indexOf(BOF_LANGUAGE.pack),
  scroll:0,t:0,pressed:!!Input.mouse.down
 };
 XART.rdy(MW21_ART.l.key);
 XART.rdy(BOF_LOCALE_LABEL_SHEET);
 bofLocaleWarm();
 Input.mouse.wheel=0;
 Input.clearTaps();
}
function bofLocaleClose(){
 // A confirm or click that closes the picker belongs to it until the press is released.
 handleTitleInput._pg=Input.down('enter')||Input.down(' ')||Input.down('z');
 handleTitleInput._md=drawOptions._md=!!Input.mouse.down;
 BOF_LANGUAGE.menu=null;
 Input.clearTaps();
}
function bofLocaleDraw(dt){
 const menu=BOF_LANGUAGE.menu,packs=[...BOF_LOCALES.values()];
 const width=396,rowHeight=38,visible=Math.min(6,packs.length),center=VW/2;
 const height=198+(visible-2)*rowHeight,top=Math.round((VH-height)/2)-8,firstY=top+74;
 menu.t+=dt;
 drawCanonBackdrop('nbt_2',.55);
 const panel=mw21Window(visible>3?'l':'m',center-width/2,top,width,height);
 if(panel){
  const y=panel.header.y+panel.header.h/2;
  bofLocaleGlobe(center-156,y);
  pm27Draw(ctx,'LANGUAGE',center,y,16,{width:width-88,color:'#ffffff'});
 }
 const up=Input.menuUp(),down=Input.menuDown();
 const wheel=Math.sign(Input.mouse.wheel||0);
 Input.mouse.wheel=0;
 if(wheel)menu.selected=clamp(menu.selected+wheel,0,packs.length-1);
 if(up||down){
  menu.selected=(menu.selected+(down?1:-1)+packs.length)%packs.length;
  Audio.SFX.blip?.();
 }
 const first=Math.max(0,menu.selected-visible+1),last=Math.min(menu.selected,packs.length-visible);
 menu.scroll=clamp(menu.scroll,first,last);
 const moved=Input.consumeMouseMoved(),click=Input.mouse.down&&!menu.pressed;
 menu.pressed=!!Input.mouse.down;
 let chosen;
 for(let row=0;row<visible&&row+menu.scroll<packs.length;row++){
  const i=row+menu.scroll,pack=packs[i],y=firstY+row*rowHeight;
  const hover=Input.mouse.inside&&Math.abs(Input.mouse.x-center)<122&&Math.abs(Input.mouse.y-y)<16;
  if(moved&&hover)menu.selected=i;
  bofLocalePlate(center,y);
  const selected=menu.selected===i;
  pm27Draw(ctx,pack.label,center,y,13,{width:194,color:selected?'#ffffff':'#afc8de'});
  if(selected)drawSelArrow(center-142,y,22,false,'g');
  if(pack===BOF_LANGUAGE.pack)pm27Draw(ctx,'OK',center+145,y,8,{color:'#afe47a'});
  if(click&&hover&&menu.t>.2)chosen=pack;
 }
 const pagerY=firstY+visible*rowHeight-3;
 const canBack=menu.scroll>0,canNext=menu.scroll+visible<packs.length;
 pm27Draw(ctx,`${menu.selected+1} / ${packs.length}`,center,pagerY,10,{color:'#afc8de'});
 for(const [step,enabled] of [[-1,canBack],[1,canNext]]){
  const x=center+step*60;
  pm27Draw(ctx,step<0?'<':'>',x,pagerY,13,{alpha:enabled?1:.4});
  if(enabled&&click&&menu.t>.2&&Input.mouse.inside&&Math.abs(Input.mouse.x-x)<19&&Math.abs(Input.mouse.y-pagerY)<14){
   menu.scroll=clamp(menu.scroll+step*visible,0,packs.length-visible);
   menu.selected=menu.scroll;
   Audio.SFX.blip?.();
   return;
  }
 }
 if(menu.t>.2&&Input.menuConfirm())chosen=packs[menu.selected];
 if(Input.menuBack()){bofLocaleClose();return;}
 if(chosen){
  bofLocaleSet(chosen,true);bofLocaleClose();Audio.SFX.select?.();
 }
}

// Keep the original title dispatch indices and add a shortcut at the end of the cabinet menu.
TITLE_ITEMS.push('LANGUAGE');
TITLE_ICONS.push('gear');
MENU_KEYS.push('bof_locale_row');
TITLE_ACTION.LANGUAGE=bofLocaleOpen;
drawMenuButtons=function(dt){
 const layout=titleMenuLayout(),last=TITLE_ITEMS.length-1;
 if(BOF_LANGUAGE.pack===BOF_EN){
  BOF_LANGUAGE.base.title.call(this,dt);
  const y=layout.y0+last*layout.pitch;
  bofLocaleGlobe(VW/2-69,y);
  pm27Draw(ctx,'LANGUAGE',VW/2+5,y,12,{width:150});
  return;
 }
 for(const [i,label] of TITLE_ITEMS.entries()){
  const y=layout.y0+i*layout.pitch,selected=menuIndex===i;
  bofLocalePlate(VW/2,y);
  if(i===last)bofLocaleGlobe(VW/2-88,y);
  pm27Draw(ctx,label,VW/2,y,15,{width:208,color:selected?'#ffffff':'#afc8de'});
  if(selected){
   drawSelArrow(VW/2-144,y,22,false,'g');
   drawSelArrow(VW/2+144,y,22,true,'g');
  }
 }
};
handleTitleInput=function(){
 if(!BOF_LANGUAGE.menu)return BOF_LANGUAGE.base.handleTitle.apply(this,arguments);
};
drawScene=function(dt){
 if(!BOF_LANGUAGE.menu)return BOF_LANGUAGE.base.scene.apply(this,arguments);
 if(state!==BOF_LANGUAGE.menu.from){
  bofLocaleClose();
  return BOF_LANGUAGE.base.scene.apply(this,arguments);
 }
 window.__bofFrames=(window.__bofFrames|0)+1;
 return bofLocaleDraw(dt);
};
menuControlFooter=function(){
 if(BOF_LANGUAGE.menu)return controlHintRow([['pad_dpad','SELECT'],['pad_a','CONFIRM'],['pad_b','BACK']]);
 return BOF_LANGUAGE.base.footer.apply(this,arguments);
};
modePanelDraw=function(it,cx,cy,pw,locked){
 if(BOF_LANGUAGE.pack===BOF_EN)return BOF_LANGUAGE.base.mode.apply(this,arguments);
 if(!bofLocalePlate(cx,cy))return null;
 const full=typeof bofFullPhrase==='function'?bofFullPhrase(it.sub):null;
 if(full){
  const rows=bofFullWrap(full,206,8)||[full];
  pm27Draw(ctx,it.name,cx,cy-8,14,{width:206,color:locked?'#888888':'#ffffff'});
  const subtitle=rows.length>2?[full]:rows;
  subtitle.forEach((line,i)=>{
   const run=bofFullRun(line,8,206,true);
   if(run)bofFullDraw(ctx,run,cx,cy+(subtitle.length===1?8:4+i*9),{width:206,alpha:locked?.5:1});
  });
 }else pm27Draw(ctx,it.name,cx,cy,18,{width:178,color:locked?'#888888':'#ffffff'});
 return {x:cx-122,y:cy-16,w:244,h:32,key:null};
};
function bofLocaleFill(text,x,y,maxWidth){
 const translated=bofLocalePhrase(text);
 if(translated===text||!pm27Live()){
  if(maxWidth==null)return ctx.fillText(text,x,y);
  return ctx.fillText(text,x,y,maxWidth);
 }
 const h=Number(/(\d+(?:\.\d+)?)px/.exec(ctx.font)?.[1]||11);
 const dy=ctx.textBaseline==='middle'?0:ctx.textBaseline==='top'?h/2:-h*.35;
 const align=ctx.textAlign==='center'?'center':ctx.textAlign==='right'||ctx.textAlign==='end'?'right':'left';
 return pm27Draw(ctx,translated,x,y+dy,h,{align,color:ctx.fillStyle,width:maxWidth??Infinity});
}
ip21Line=function(){return bofLocalePhrase(BOF_LANGUAGE.base.line.apply(this,arguments));};
BOFCinematicDirector.play=function(id,beats,done,live=false){
 if(BOF_LANGUAGE.pack!==BOF_EN){
  beats=beats.map(b=>{const text=bofLocalePhrase(b.text);return text===b.text?b:{...b,text};});
 }
 return BOF_LANGUAGE.base.briefing.call(this,id,beats,done,live);
};
dlgBox=function(o){
 const full=o?.full,translated=bofLocalePhrase(full);
 if(full&&translated!==full){
  const shown=typeof o.shown!=='string'?o.shown:translated.slice(0,Math.floor(translated.length*o.shown.length/full.length));
  o={...o,full:translated,shown};
 }
 return BOF_LANGUAGE.base.dialogue.call(this,o);
};
ui20PanelContents=function(who,full,shown,...rest){
 const text=bofLocalePhrase(full);
 if(full&&text!==full&&typeof shown==='number')shown=Math.floor(shown*text.length/full.length);
 return BOF_LANGUAGE.base.contents.call(this,who,text,shown,...rest);
};
msgDrawBlock=function(o){
 const full=o?.text,text=bofLocalePhrase(full);
 if(full&&text!==full){
  const budget=o.budget==null?o.budget:Math.floor(o.budget*text.length/full.length);
  o={...o,text,budget};
 }
 return BOF_LANGUAGE.base.block.call(this,o);
};
mw21Text=function(text,...rest){
 return BOF_LANGUAGE.base.menuText.call(this,bofLocalePhrase(text),...rest);
};
pcScreenCopy=function(pilot){
 const copy=BOF_LANGUAGE.base.pilotCopy.call(this,pilot);
 const profile=BOF_LANGUAGE.pack.pilots?.[pilot.key];
 if(!profile){
  if(typeof bofFullPhrase!=='function')return copy;
  const [name,title,callsign,affiliation,bio]=copy;
  return [name,bofLocalePhrase(title),callsign,bofLocalePhrase(affiliation),bofLocalePhrase(bio)];
 }
 const [title,affiliation,bio]=profile;
 return [copy[0],title,copy[2],affiliation,bio];
};
arcDraw=function(lines,cx,cy,size,prog,tint){
 if(BOF_LANGUAGE.pack===BOF_EN||!lines?.length)return BOF_LANGUAGE.base.arcadeText.apply(this,arguments);
 const text=lines.map(bofLocalePhrase),length=text.join('').length,step=size*1.55;
 let budget=Math.floor((prog??1)*length),y=cy-(lines.length-1)*step/2;
 for(const line of text){
  if(budget>0)pm27Draw(ctx,line.slice(0,budget),cx,y,size,{width:VW-48,color:tint});
  budget-=line.length;y+=step;
 }
 return lines.length*step;
};
