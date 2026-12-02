const BOF_FULL_IDS=["es-419", "fr", "de", "it", "pt-BR", "nl", "pl", "ru", "uk", "cs", "sk", "hu", "ro", "tr", "el", "sv", "da", "nb", "fi", "ja", "ko", "zh-Hans", "zh-Hant", "ar", "he", "th", "vi", "id", "hi"];
'use strict';

/* The compiled review packs are lazy. Only the active language owns decoded font sheets. */
const BOF_FULL={path:'assets/game/shared/ui/localization/full/',packs:new Map(),pending:new Map(),stats:{}};

function bofFullActive(){return BOF_FULL.packs.get(BOF_LANGUAGE.pack.id);}

function bofFullGuardNames(names){
 const pack=bofFullActive();
 return pack?pack.list.format(names):names.join(' and ');
}

function bofFullRemember(text){
 const pack=bofFullActive();
 if(!pack||!text)return;
 if(pack.fragments.size>=600)pack.fragments.delete(pack.fragments.values().next().value);
 pack.fragments.add(text);
}

function bofFullKey(text){
 return text.trim().normalize('NFC').replace(/\s+/g,' ').replace(/[‘’]/g,"'").replace(/[“”]/g,'"').toUpperCase();
}

function bofLocaleFormat(source,fields){
 const local=bofLocalePhrase(source);
 const text=local.replace(/\{([A-Z][A-Z0-9_]*)\}/g,(token,id)=>Object.hasOwn(fields,id)?String(fields[id]):token);
 if(local!==source)bofFullRemember(text);
 return text;
}

function bofFullPhrase(text){
 if(typeof text!=='string'||!text)return null;
 const pack=bofFullActive();
 if(!pack)return null;
 const source=bofFullKey(text),exact=pack.text[source];
 if(exact)return exact;
 const readout=/^(STAGE|LEVEL|SCORE|HIGH SCORE|HIGH|PAGE|SHIELD|SPEED|ARMOR|LIVES|MISSILES) ([X\d][\dX,/:. +%-]*)$/.exec(source);
 if(readout){
  const label=pack.text[readout[1]]||BOF_LANGUAGE.pack.legacy[readout[1]];
  if(label)return label+' '+readout[2];
 }
 const amount=/^(\d+) (LIFE|LIVES|CONTINUE|CONTINUES)$/.exec(source);
 if(!amount)return null;
 const field=amount[2].startsWith('CONTINUE')?'CONTINUES':amount[2];
 const label=pack.text[field]||BOF_LANGUAGE.pack.legacy[field];
 return label?`${label} × ${amount[1]}`:null;
}

function bofFullRegister(pack){
 pack.direction=pack.id==='ar'||pack.id==='he'?'rtl':'ltr';
 pack.runs=new Map();
 pack.fragments=new Set();
 pack.graphemes=new Intl.Segmenter(pack.id,{granularity:'grapheme'});
 pack.words=new Intl.Segmenter(pack.id,{granularity:'word'});
 pack.list=new Intl.ListFormat(pack.id,{type:'conjunction'});
 pack.values=new Set(Object.values(pack.text));
 pack.sizes=Object.keys(pack.banks).map(Number).sort((a,b)=>a-b);
 for(const [size,bank] of Object.entries(pack.banks)){
  bank.pages=bank.pages.map((file,i)=>{
   const key=`bof_full_${pack.id}_${size}_${i}`;
   XART._src[key]=`${BOF_FULL.path}${pack.id}/${file}?v=editable-1202`;
   return key;
  });
 }
 BOF_FULL.packs.set(pack.id,pack);
 BOF_FULL.stats[pack.id]=pack.report;
 if(pack.id===BOF_LANGUAGE.pack.id){
  for(const h of [8,10,12,14])XART.rdy(pack.banks[h].pages[0]);
  UI20.dirty=true;
  UI20.cache.clear();
  pilotNamePlates.clear();
 }
}

function bofFullLoad(id){
 if(id==='en'||!BOF_FULL_IDS.includes(id))return Promise.resolve(null);
 if(BOF_FULL.packs.has(id))return Promise.resolve(BOF_FULL.packs.get(id));
 if(BOF_FULL.pending.has(id))return BOF_FULL.pending.get(id);
 const request=new Promise(resolve=>{
  const script=document.createElement('script');
  script.src=`${BOF_FULL.path}${id}/pack.js?v=editable-1202`;
  function finish(){script.remove();BOF_FULL.pending.delete(id);resolve(BOF_FULL.packs.get(id)||null);}
  script.onload=finish;
  script.onerror=finish;
  document.head.appendChild(script);
 });
 BOF_FULL.pending.set(id,request);
 return request;
}

const bofFullPreviousSet=bofLocaleSet;
bofLocaleSet=function(pack,save){
 const old=bofFullActive();
 bofFullPreviousSet.call(this,pack,save);
 if(old&&old.id!==pack.id){
  XART.releaseStageTextures?.(Object.values(old.banks).flatMap(bank=>bank.pages));
  old.runs.clear();
  old.fragments.clear();
 }
 bofFullLoad(pack.id);
};
bofFullLoad(BOF_LANGUAGE.pack.id);

function bofFullRun(value,height,width=Infinity,force=false){
 const pack=bofFullActive();
 if(!pack||typeof value!=='string'||!value)return null;
 const text=bofLocalePhrase(value).normalize('NFC');
 if(!force&&text===value&&!pack.values.has(text)&&!pack.fragments.has(text)&&!/[\u0100-\uffff]/.test(text))return null;
 const key=height+'|'+width+'|'+text;
 const cached=pack.runs.get(key);
 if(cached)return cached;
 const visual=pack.direction==='rtl'?BOFBidi.render(text):text;
 const units=[...pack.graphemes.segment(visual)].map(g=>g.segment);
 const sizes=pack.sizes.filter(size=>size<=height);
 if(!sizes.length)sizes.push(pack.sizes[0]);
 let best;
 for(const h of sizes.reverse()){
  const bank=pack.banks[h],cells=[];
  let pen=0,left=0,right=0;
  for(const char of units){
   if(/^\s+$/u.test(char)){pen+=bank.space;continue;}
   if(/^[\p{Cf}\p{Cc}]+$/u.test(char))continue;
   const glyph=bank.glyphs[char]||bank.glyphs['?'];
   if(!glyph)continue;
   const x=pen+glyph[6];
   left=Math.min(left,x+1);
   right=Math.max(right,x+glyph[3]-1);
   cells.push({glyph,x});
   pen+=glyph[5];
  }
  const pages=[...new Set(cells.map(q=>q.glyph[0]))].map(i=>bank.pages[i]);
  best={text,bank,cells,pages,left,right,width:right-left,advance:pen,top:0,bottom:h,height:h};
  if(best.width<=width)break;
 }
 if(pack.runs.size>=1200)pack.runs.delete(pack.runs.keys().next().value);
 pack.runs.set(key,best);
 return best;
}

function bofFullDraw(g,run,x,cy,{align='center',color,palette,alpha=1,width=Infinity}={}){
 const tone=palette||pm27Palette(color);
 const column=alpha<.55?1:tone==='gold'||tone==='ember'?2:0;
 const origin=Math.round(x-(align==='center'?(run.left+run.right)/2:align==='right'?run.right:run.left));
 if(!run.pages.map(key=>XART.rdy(key)).every(Boolean))return 0;
 g.save();
 g.globalAlpha=1;
 g.globalCompositeOperation='source-over';
 g.imageSmoothingEnabled=false;
 g.filter='none';
 g.shadowBlur=0;
 if(run.width>width){
  const left=align==='left'?x:align==='right'?x-width:x-width/2;
  g.beginPath();g.rect(left,cy-run.height,width,run.height*2);g.clip();
 }
 for(const {glyph,x:offset} of run.cells){
  const [page,sx,sy,w,h,,,dy]=glyph;
  g.drawImage(XART.get(run.bank.pages[page]),sx+column*w,sy,w,h,origin+offset,Math.round(cy)+dy,w,h);
 }
 g.restore();
 if(PM27.events.length<200)PM27.events.push({state,text:run.text,family:'locale_full',height:run.height,width:run.width,available:Number.isFinite(width)?width:null});
 return run.width;
}

function bofFullWrap(text,width,h){
 const pack=bofFullActive();
 const value=bofLocalePhrase(text).normalize('NFC');
 if(!pack||!bofFullRun(value,h))return null;
 const measure=s=>bofFullRun(s,h,Infinity,true)?.width||0;
 const rows=[];
 for(const para of value.split(/\r?\n/)){
  const pieces=[...pack.words.segment(para)].map(t=>t.segment);
  let line='';
  for(const piece of pieces){
   if(!line&&!piece.trim())continue;
   if(measure(line+piece)<=width){line+=piece;continue;}
   if(line.trim()){rows.push(line.trimEnd());line='';}
   if(!piece.trim())continue;
   if(measure(piece)<=width){line=piece;continue;}
   for(const unit of pack.graphemes.segment(piece)){
    if(line&&measure(line+unit.segment)>width){rows.push(line);line='';}
    line+=unit.segment;
   }
  }
  rows.push(line.trimEnd());
 }
 for(const line of rows)bofFullRemember(line);
 return rows;
}

const bofFullOriginalWrap=msgWrap;
msgWrap=function(text,width,h,spacing){
 return bofFullWrap(String(text??''),width,h)??bofFullOriginalWrap.call(this,text,width,h,spacing);
};

const bofFullOriginalMeasure=msgMeasure;
msgMeasure=function(s,h){
 return bofFullRun(s,h)?.width??bofFullOriginalMeasure.apply(this,arguments);
};

const bofFullOriginalBlock=msgDrawBlock;
msgDrawBlock=function(o){
 const raw=String(o.text??''),text=bofLocalePhrase(raw);
 const pack=bofFullActive();
 if(!pack||!bofFullRun(text,o.minH??8))return bofFullOriginalBlock.apply(this,arguments);
 const layout=msgBlockLayout(text,o.w,o.h,o.maxH,o.minH,o.lineMul,o.spacing);
 let units=o.budget==null?Infinity:Math.round(o.budget*text.length/Math.max(1,raw.length));
 let cy=o.y+layout.H/2+(o.valign==='middle'?Math.max(0,(o.h-layout.height)/2):0);
 const align=o.align==='center'?'center':pack.direction==='rtl'?'right':'left';
 const x=align==='center'?o.x+o.w/2:align==='right'?o.x+o.w:o.x;
 ctx.save();ctx.beginPath();ctx.rect(o.x,o.y,o.w,o.h);ctx.clip();
 for(const row of layout.lines){
  if(units<=0)break;
  let shown=row;
  if(units<row.length){
   shown='';
   for(const part of pack.graphemes.segment(row)){
    if(part.index+part.segment.length>units)break;
    shown+=part.segment;
   }
  }
  if(shown){
   const run=bofFullRun(shown,layout.H,o.w,true);
   if(run)bofFullDraw(ctx,run,x,cy,{align,color:o.color,alpha:o.alpha??1,width:o.w});
  }
  units-=row.length+1;
  cy+=layout.step;
 }
 ctx.restore();
 return layout;
};
