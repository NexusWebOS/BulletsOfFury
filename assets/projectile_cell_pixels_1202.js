"use strict";

// Shared by the projectile preparation worker and the synchronous art inspector.
const PFX_CELL_PIXELS = {
  clean(image) {
    const {width:w,height:h,data:d}=image;
    const count=w*h,labels=new Int32Array(count),stack=new Int32Array(count);
    const components=[];
    for(let i=0;i<count;i++){
      if(d[i*4+3]<=24||labels[i])continue;
      const id=components.length+1;
      let depth=1,area=0,x0=w,x1=0,y0=h,y1=0;
      stack[0]=i;labels[i]=id;
      while(depth){
        const at=stack[--depth],x=at%w,y=(at/w)|0;
        area++;x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);
        for(let yy=Math.max(0,y-1);yy<=Math.min(h-1,y+1);yy++){
          for(let xx=Math.max(0,x-1);xx<=Math.min(w-1,x+1);xx++){
            const next=yy*w+xx;
            if(!labels[next]&&d[next*4+3]>24){labels[next]=id;stack[depth++]=next;}
          }
        }
      }
      components.push({id,area,x0,x1,y0,y1});
    }
    if(components.length<2)return 0;
    let main=components[0];
    for(const part of components)if(part.area>main.area)main=part;
    const drop=new Uint8Array(components.length+1);
    let dropped=0;
    for(const part of components){
      if(part===main)continue;
      const {x0,x1,y0,y1,area}=part,cw=x1-x0+1,ch=y1-y0+1;
      const thin=Math.min(cw,ch),long=Math.max(cw,ch);
      const strip=area<main.area*.5&&area>=4&&long>=2*thin&&thin<=Math.max(4,Math.min(w,h)*.16)&&area>=.55*cw*ch;
      const beyond=(y0>main.y1||y1<main.y0)&&(y0>=h*.7||y1<=h*.3);
      const shelf=beyond&&area<main.area*.3&&cw>=1.6*ch&&area>=4;
      if(strip||shelf){drop[part.id]=1;dropped++;}
    }
    if(dropped)for(let i=0;i<count;i++)if(drop[labels[i]])d[i*4+3]=0;
    return dropped;
  },
  analyse(image,hot){
    const {width:w,height:h,data:d}=image;
    let r=0,g=0,b=0,total=0,lit=0,edge=0;
    for(let x=0;x<w;x++)edge+=(d[x*4+3]>200)+(d[((h-1)*w+x)*4+3]>200);
    for(let y=0;y<h;y++)edge+=(d[y*w*4+3]>200)+(d[(y*w+w-1)*4+3]>200);
    for(let i=0;i<d.length;i+=4){
      const a=d[i+3];if(a<40)continue;
      const hi=Math.max(d[i],d[i+1],d[i+2]),lo=Math.min(d[i],d[i+1],d[i+2]);
      const weight=(hi-lo+20)*a/255;
      r+=d[i]*weight;g+=d[i+1]*weight;b+=d[i+2]*weight;total+=weight;
      if(hi>170){
        lit++;hot.data[i]=Math.min(255,d[i]+40);hot.data[i+1]=Math.min(255,d[i+1]+40);
        hot.data[i+2]=Math.min(255,d[i+2]+40);hot.data[i+3]=255;
      }
    }
    if(!total)return null;
    r/=total;g/=total;b/=total;
    const scale=255/Math.max(r,g,b,1);
    return {col:'rgb('+((r*scale)|0)+','+((g*scale)|0)+','+((b*scale)|0)+')',lit:lit>2,box:edge>w+h};
  }
};

if(typeof WorkerGlobalScope!=='undefined'&&self instanceof WorkerGlobalScope){
  const sources=new Map(),budget=24*1024*1024;
  let bytes=0;
  async function loadSource(url){
    const cached=sources.get(url);
    if(cached){sources.delete(url);sources.set(url,cached);return cached;}
    const response=await fetch(url,{cache:'force-cache'});
    if(!response.ok)throw new Error('Projectile source unavailable');
    const image=await createImageBitmap(await response.blob());
    const size=image.width*image.height*4;
    if(size>budget)return image;
    while(bytes+size>budget&&sources.size){
      const [key,old]=sources.entries().next().value;
      bytes-=old.width*old.height*4;old.close();sources.delete(key);
    }
    sources.set(url,image);bytes+=size;
    return image;
  }
  self.onmessage=async({data:job})=>{
    let source=null,result=null;
    try{
      source=job.bitmap||await loadSource(job.url);
      const {operation,sx,sy,sw,sh,w,h}=job;
      const canvas=new OffscreenCanvas(w,h);
      const g=canvas.getContext('2d',{willReadFrequently:true});
      g.imageSmoothingEnabled=false;
      g.drawImage(source,sx,sy,sw,sh,0,0,w,h);
      const image=g.getImageData(0,0,w,h);
      if(operation==='clean'){
        const dropped=PFX_CELL_PIXELS.clean(image);
        if(dropped){g.putImageData(image,0,0);result={c:canvas.transferToImageBitmap(),w,h,dropped};}
      }else{
        const hot=g.createImageData(w,h),analysis=PFX_CELL_PIXELS.analyse(image,hot);
        if(analysis){
          if(analysis.lit)g.putImageData(hot,0,0);
          result={col:analysis.col,box:analysis.box,hot:analysis.lit?canvas.transferToImageBitmap():null};
        }
      }
      const bitmap=result?.c||result?.hot;
      self.postMessage({result},bitmap?[bitmap]:[]);
    }catch(_error){self.postMessage({failed:true});}
    finally{if(source&&!sources.has(job.url))source.close();}
  };
}
