import json
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0,str(ROOT/'_BUILD_SOURCE'))
from shoot import STEP,TRAP_RAF,serve

out=Path(sys.argv[1]) if len(sys.argv)>1 else ROOT/'_shots/water1202'
out.mkdir(exist_ok=True,parents=True)
port,stop=serve(str(ROOT))
errors=[]
records=[]

with sync_playwright() as p:
    br=p.chromium.launch(channel='msedge',args=['--autoplay-policy=no-user-gesture-required','--disk-cache-size=8388608'])
    page=br.new_page(viewport={'width':1280,'height':720})
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
    page.goto(f'http://127.0.0.1:{port}/index.html?quality=high',wait_until='load')
    page.wait_for_function("window.__bofFrames>5&&typeof TS58!=='undefined'")
    page.mouse.click(3,3)
    page.evaluate(TRAP_RAF)
    page.wait_for_timeout(80)
    for difficulty in ['easy','normal','hard','furious','insanity']:
        page.evaluate("""d=>{run.mode='campaign';run.pilot='maverick';diffKey=d;DIFF=difficultyForRun(run.mode,d);
          beginStage(9);setState(GS.PLAY);storySkip();BOFCinematicDirector.cancel();
          spawnSubBoss(SUBBOSS[9].kind);player.invuln=10000;
          for(let i=0;i<103;i++)updateSubBoss(1/60);
        }""",difficulty)
        page.wait_for_function("XART.rdy('ts58_jet_hull')&&XART.rdy('ts58_jet_break')&&XART.rdy(TS58_ART.forward_slug.key)")
        page.evaluate(STEP,4)
        if difficulty=='furious':
            page.screenshot(path=str(out/'furious-intact.png'))
        result=page.evaluate("""()=>{const b=subBoss,parts=tidalJetParts(b),initial=b.hp,ts=()=>retinaBossTargets(b);
          function expect(v,s){if(!v)throw new Error(s);}
          const step=n=>{for(let i=0;i<n;i++)updateSubBoss(1/60);};
          function artDraw(key){
            let requested=null;const calls=[],get=XART.get,draw=ctx.drawImage;
            try{
              XART.get=function(k){requested=k;return get.apply(this,arguments);};
              ctx.drawImage=function(image,...args){if(requested===key)calls.push(args);requested=null;return draw.apply(this,arguments);};
              tidalJetDraw(b);
            }finally{XART.get=get;ctx.drawImage=draw;}
            return calls;
          }
          function rupture(p,hit){
            hit();
            const asset=TIDAL_JET_ART.rupture,first=artDraw(asset.key).find(c=>c[0]===p.index*asset.cw);
            expect(p.dead&&first&&first[1]===0,'rupture starts white for module '+p.index);
            step(15);
            const late=artDraw(asset.key).find(c=>c[0]===p.index*asset.cw);
            expect(late&&late[1]>first[1]&&late[4]===first[4]&&late[5]===first[5],'rupture advances at its original mount '+p.index);
          }
          function expectFlash(index){
            const asset=TIDAL_JET_ART.hull;
            const white=artDraw(asset.key).filter(c=>c[1]===asset.ch*8);
            expect(white.length===1&&white[0][0]===index*asset.cw,'only module '+index+' renders white');
          }
          expect(parts.reduce((n,p)=>n+p.hp,0)===initial,'budget '+initial);
          const a=ts().find(t=>t._retinaId==='port nacelle'),other=ts().find(t=>t._retinaId==='starboard nacelle');
          expect(a&&other,'initial targets '+ts().map(t=>t._retinaId));
          hitSubBoss(1000,b.x,b._drawY);
          expect(b.hp===initial,'protected core');
          const q=ts58Shot(b,'circleL',Math.PI/2,68,'lamp',{_ts58Mass:1.6,_ts58Seed:1});
          expect(q&&!enemyOrdnanceCanIntercept(q),'water orb');
          const shot={x:a.x-73,y:a.y+70,kind:'spaceLaser',w:2,h:2,dmg:5};
          const missed=spaceBulletHit(shot,false);
          expect(!missed&&b.hp===initial,'shot passed through the transparent wing opening');
          shot.x=a.x;shot.y=a.y;expect(spaceBulletHit(shot,false)===a,'space laser hit port nacelle');
          expect(retinaMissileDamage(a,10),'targetable');
          const firstDamage=initial-b.hp;
          expect(firstDamage>0&&parts[0].flash>0&&!parts[2].flash,'part flash');
          expectFlash(0);
          function rotorPixel(){
            const x=Math.round(a.x)-8,y=Math.round(a.y)+6;
            ctx.save();ctx.setTransform(1,0,0,1,0,0);
            try{shipBossDraw(b);return Array.from(ctx.getImageData(x,y,1,1).data);}
            finally{ctx.restore();}
          }
          const white=rotorPixel();expect(white[0]>235&&white[1]>235&&white[2]>235,'native hit pixels '+white);
          for(let i=0;i<13;i++)updateSubBoss(1/60);
          const restored=rotorPixel();expect(!parts[0].flash&&restored.slice(0,3).some((v,i)=>v!==white[i]),'hit expired '+restored);
          rupture(parts[0],()=>hitSubBoss(initial*2,a.x,a.y));
          expect(parts[0].dead&&!a._spaceContact({x:a.x,y:a.y,w:6,h:6})&&!ts().includes(a),'removed port');
          expect(q.dead&&!ts58Shot(b,'L',Math.PI/2,70,'slug'),'dead source');
          const remaining=ts58Shot(b,'R',Math.PI/2,70,'slug');
          expect(remaining&&!remaining.dead,'surviving side');
          const partial=b.hp;
          hitSubBoss(9,other.x,other.y);
          expectFlash(2);
          rupture(parts[2],()=>hitSubBoss(initial*3,other.x,other.y));
          step(198);
          expect(parts[2].dead&&!b.dead,'two pods dead');
          expect(!artDraw(TIDAL_JET_ART.rupture.key).length,'expired pod bursts');
          const pump=ts().find(t=>t._retinaId==='aft jet pump');
          expect(pump&&!ts().some(t=>t._retinaId==='pressure core'),'pump is the only exposed component');
          expect(b._ts58.half,'native half-health turn');
          ts58Set(b,'lamp');for(let i=0;i<220;i++)updateSubBoss(1/60);
          const bubble=eBullets.find(q=>!q.dead&&q._tidalSlot==='C'&&q._ts58==='lamp');
          expect(bubble&&!enemyOrdnanceCanIntercept(bubble),'pump bubble is weapon-proof');
          expect(tidalJetPartAt(b,pump.x,pump.y)===parts[3],'pump target sits on visible pixels');
          hitSubBoss(9,pump.x,pump.y);
          expectFlash(3);
          rupture(parts[3],()=>hitSubBoss(initial*2,pump.x,pump.y));
          expect(parts[3].dead&&bubble.dead&&!ts58Shot(b,'C',Math.PI/2,65,'lamp'),'pump break stops bubbles');
          const core=ts().find(t=>t._retinaId==='pressure core');
          expect(core,'core exposed after pump break');
          hitSubBoss(9,core.x,core.y);
          expectFlash(1);
          rupture(parts[1],()=>hitSubBoss(initial*2,core.x,core.y));
          expect(b.dead&&b.hp<=0&&!TS58.owners.has(b)&&ts().length===0,'native death');
          const score=run.score;hitSubBoss(initial*2,core.x,core.y);expect(run.score===score,'repeat hit');
          let rewards=0,drops=0;
          const resolve=continueRewardResolve,drop=dropPowerup;
          try{
            continueRewardResolve=function(owner,x,y,kind){if(owner===b&&kind==='miniboss')rewards++;return resolve.apply(this,arguments);};
            dropPowerup=function(x,y,kind){if(kind==='weapon')drops++;return drop.apply(this,arguments);};
            for(let i=0;i<150;i++)updateSubBoss(1/60);
          }finally{continueRewardResolve=resolve;dropPowerup=drop;}
          expect(subBoss===null&&!subBossActive&&subBossDone&&rewards===1&&drops===1,'reward handoff '+[rewards,drops]);
          return {difficulty:diffKey,initial,firstDamage,partial,white,restored,fan:TIDAL_JET_DIFFICULTY[diffKey].fan.length,quality:SS,ruptures:parts.length,rewards,drops,complete:subBossDone};
        }""")
        records.append(result)
        print(result,flush=True)
    page.evaluate("()=>Snd.prepare(['cfComboWater','combatModule0927'])")
    page.wait_for_function("['cfComboWater','combatModule0927'].every(key=>al116Uris(key).some(uri=>AL116.cache.get(uri)?.buffer?.duration>0))")
    page.wait_for_timeout(270)
    page.evaluate("""()=>{diffKey='furious';DIFF=difficultyForRun(run.mode,diffKey);beginStage(9);
      setState(GS.PLAY);storySkip();BOFCinematicDirector.cancel();spawnSubBoss(SUBBOSS[9].kind);
      player.invuln=1e5;for(let i=0;i<111;i++)updateSubBoss(1/60);
      AL116.events.length=0;const t=retinaBossTargets(subBoss)[0];hitSubBoss(subBoss.maxhp,t.x,t.y);
    }""")
    for _ in range(2):
        assert page.evaluate(STEP,6) is None
        page.wait_for_timeout(50)
    page.screenshot(path=str(out/'furious-pod-rupture.png'))
    # The shared mixer actually decodes the cue triggered by the broken valve.
    page.wait_for_function("['cfComboWater','av3_'+AV3_ALIASES.combatModule0927].every(key=>AL116.events.some(e=>e.name===key))",timeout=8000)
    print('Pod rupture played both decoded mixer cues',flush=True)
    br.close()
stop()
(out/'results.json').write_text(json.dumps(dict(results=records,decodedRuptureCues=['cfComboWater','combatModule0927'],errors=errors),indent=2))
assert not errors,errors
