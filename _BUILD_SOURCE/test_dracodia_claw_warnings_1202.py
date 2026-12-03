"""Check the final host's equipped claw spans against the visible warning pixels."""

import json
from pathlib import Path

from playwright.sync_api import sync_playwright

from barrage_review_common_1025 import boot
from shoot import serve

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / '_shots/dracodia-upgrade-concepts'
OUT.mkdir(parents=True, exist_ok=True)
errors = []
port, stop = serve(str(ROOT))
try:
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel='msedge', args=['--autoplay-policy=no-user-gesture-required'])
        page = boot(browser.new_context(viewport={'width': 1280, 'height': 800}), port, 8, errors, 'boss')
        page.wait_for_function("rd88Keys().every(k=>XART.rdy(k))", timeout=120000)
        spans = page.evaluate("""()=>{
          const results={};
          for(const bank of ['sideL','sideR','jumpL','jumpR']){
            const side=bank.endsWith('L')?'left':'right',first=bank.startsWith('jump')?12:16;
            const fitted=RD88_ART.warnings[bank][2],source=XART.get(fitted.key);
            const c=document.createElement('canvas');c.width=fitted.w;c.height=fitted.h;
            const g=c.getContext('2d');g.drawImage(source,0,0);
            const pix=g.getImageData(0,0,c.width,c.height).data;
            let opaque=0,missed=0;
            for(const pose of RD88_ART.banks[bank].slice(first,first+16)){
              const part=pose.claws[side];
              for(const [yy,spans] of part.spans.entries())for(let j=0;j<spans.length;j+=2){
                for(let xx=spans[j];xx<spans[j+1];xx++){
                  const x=Math.floor(fitted.pivot[0]+part.offset[0]+xx);
                  const y=Math.floor(fitted.pivot[1]+part.offset[1]+yy);
                  opaque++;if(!pix[(y*c.width+x)*4+3])missed++;
                }
              }
            }
            results[bank]={opaque,missed};
          }
          return results;
        }""")
        assert all(v['opaque'] > 1000 and not v['missed'] for v in spans.values()), spans
        page.evaluate("""()=>{window.B=boss;v18Clear(B);v18Enter(B,2,0);B._r30.mode='fight';
          B.enter=B._noHit=false;B.x=worldWidth()/2;B.y=viewTopY()+180;
          player.x=worldWidth()/2;player.y=VH-70;window.P=rd77Start(B);}""")
        page.wait_for_function("()=>rd88Keys().every(k=>XART.rdy(k))&&ba119Warm(8)", timeout=120000)
        report = {}
        for difficulty in ['easy','normal','hard','furious','insanity']:
            result = page.evaluate("""rank=>{
              diffKey=rank;v18Clear(B);B._r30.mode='fight';window.P=rd77Start(B);
              const impacts=[],windups=new Set(),strikes=new Set();
              for(let i=0;i<1200&&rd88Act(B);i++){
                const before=P.impacts.size;
                rd88Tick(B,P,1/60);
                const phase=P.steps[P.step];
                if(!phase)continue;
                if(P.warning?.progress>.80&&P.warning.progress<.98&&phase.kind.endsWith('tell'))windups.add(P.bank+'-'+P.frame);
                if((phase.kind==='side-rake'&&P.frame===31)||(phase.kind==='jump-strike'&&P.frame===27))strikes.add(P.bank);
                if(P.impacts.size>before){
                  const s=P.order[P.index],q=rd88Frame(B),tip=q.joints[s].tip,m=P.marks[P.index];
                  impacts.push(Math.hypot(B.x+tip[0]-384-m.x,B.y+tip[1]-320-m.y));
                }
              }
              return {impacts,windups:[...windups],strikes:[...strikes]};
            }""", difficulty)
            assert len(result['strikes']) == len(result['windups']) == 4, result
            assert len(result['impacts']) == 2 and max(result['impacts']) < 0.001, result
            report[difficulty] = result
        page.evaluate("""()=>{diffKey='furious';v18Clear(B);window.P=rd77Start(B);
          while(!(P.stage==='side-tell'&&P.warning?.progress>.83))rd88Tick(B,P,1/60);
          drawWorld(0);SC12.refresh();__bofFit();}""")
        page.screenshot(path=str(OUT/'final-host-warning.png'))
        flash = page.evaluate("""()=>{
          const side=P.order[P.index],part=B.parts.find(p=>p.id===side),plate=rd88Frame(B).parts[side];
          const source=XART.get(plate.key),white=XART.get(RD88_ART.pages[plate.key].hitKey);
          function sample(){
            const draw=ctx.drawImage;let pixels=null;
            ctx.drawImage=function(im,...args){
              const result=draw.call(this,im,...args);
              if(im!==source&&im!==white)return result;
              const [sx,sy,w,h,dx,dy]=args;
              const y=plate.spans.findIndex((row,y)=>y>h/3&&row.some((x,i)=>i%2===1&&x-row[i-1]>=24));
              const row=plate.spans[y],end=row.findIndex((x,i)=>i%2===1&&x-row[i-1]>=24);
              const x=Math.floor((row[end]+row[end-1])/2);
              const pos=ctx.getTransform().transformPoint({x:dx+x+.5,y:dy+y+.5});
              pixels=[...ctx.getImageData(Math.floor(pos.x),Math.floor(pos.y),1,1).data];
              return result;
            };
            try{drawWorld(0);}finally{ctx.drawImage=draw;}return pixels;
          }
          const normal=sample();
          B._lastPart=part;modularHit(1);efxClock=Math.floor(efxClock*18)/18+.003;
          const timer=part.flash,damaged=sample();j3Timers(B,.25);
          return {normal,damaged,expired:sample(),timer,after:part.flash};
        }""")
        assert flash['timer']>0 and flash['after']==0 and flash['normal']==flash['expired'],flash
        assert flash['damaged']!=flash['normal'] and min(flash['damaged'][:3])>230,flash
        proof=page.evaluate("""()=>{
          let warning=0,arm=0;
          const draw=ctx.drawImage,side=P.order[P.index],part=rd88Frame(B).parts[side];
          const w=XART.get(RD88_ART.warnings[P.bank][2].key),a=XART.get(part.key);
          ctx.drawImage=function(im,...rest){if(im===w)warning++;if(im===a)arm++;return draw.call(this,im,...rest);};
          try{drawWorld(0);}finally{ctx.drawImage=draw;}
          const target=B.parts.find(p=>p.id===side),x=B.x,y=B.y;
          target.hp=0;target.destroyed=true;v18Rupture(B,target);
          let swing=false,maxDrift=0;
          for(let i=0;i<100&&rd88Act(B);i++){rd88Tick(B,P,1/60);
            if(i===0)maxDrift=Math.hypot(B.x-x,B.y-y);
            if(P.warning||P.stage.endsWith('strike')||P.stage==='side-rake')swing=true;
          }
          return {warning,arm,swing,maxDrift,complete:!rd88Act(B),quality:SS};
        }""")
        assert proof['warning'] and proof['arm'] and proof['quality']==2, proof
        assert proof['complete'] and not proof['swing'] and proof['maxDrift'] < 2, proof
        assert not errors, errors
        evidence = dict(warningPixels=spans, difficulties=report, disarm=proof, flash=flash, errors=errors)
        (OUT/'native-checks.json').write_text(json.dumps(evidence,indent=2))
        print(json.dumps(evidence),flush=True)
        browser.close()
finally:
    stop()
