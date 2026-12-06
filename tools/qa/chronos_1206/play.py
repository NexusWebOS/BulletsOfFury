"""Play the rebuilt Stage 5 Chronos (CA1205) start to finish in real Edge Chromium.

usage: python play.py <difficulty> <outdir> [game_seconds] [--mortal] [--every S]

Steps the real game loop at 60 Hz (synthetic clock). The pilot holds fire and dodges nearby
rounds; it is invulnerable unless --mortal (then real hits are counted by source and lives
are topped up so one run covers the whole fight). Saves a screenshot every S game seconds
(default 2) plus a JSON trace of Chronos's form / attack / gate state.
"""
from pathlib import Path
import sys, json, time
R = Path(__file__).resolve().parents[3]; sys.path.insert(0, str(R / '_BUILD_SOURCE'))
from shoot import serve, STEP
from barrage_review_common_1025 import boot
from playwright.sync_api import sync_playwright
diff = sys.argv[1]; O = Path(sys.argv[2]); O.mkdir(parents=True, exist_ok=True)
secs = float(sys.argv[3]) if len(sys.argv) > 3 and not sys.argv[3].startswith('--') else 600
mortal = '--mortal' in sys.argv
every = float(sys.argv[sys.argv.index('--every') + 1]) if '--every' in sys.argv else 2.0
PILOT = r"""(mortal)=>{window.__cap={hits:0,by:{}};
 window.__qaTick=()=>{Input.keys['j']=true;const b=boss;if(!b||b.dead)return;let push=0;
  for(const e of (eBullets||[])){const dx=player.x-e.x,dy=player.y-e.y,d=Math.hypot(dx,dy);if(d<130&&dy>-50)push+=Math.sign(dx||1)*(130-d);}
  let tx=clamp(b.x+push*1.6,camLeftX()+40,camRightX()-40);
  /* a human leaves the column of a fighter that is warning/charging at them */
  const F=b._ca1205?.flight;if(F&&['aim','charge'].includes(F.state)){const side=player.x<b.x?-1:1;tx=clamp(b.x+side*150,camLeftX()+40,camRightX()-40);}Input.keys['arrowleft']=player.x>tx+12;Input.keys['arrowright']=player.x<tx-12;
  if(!mortal)player.invuln=1e9;};
 if(mortal){DBGT.god=false;player.invuln=2;const nat=playerHit;playerHit=function(src){const Q=boss?._ca1205;
  const k=(Q?.form||'?')+'/'+(Q?.hover?'hover':Q?.ball?'ball':Q?.repair?'repair':Q?.rotary?'rotary':Q?.attack||Q?.flight?.state||'?')+' | '+(src||'bullet');
  let near='none',nd=1e9;for(const e of (eBullets||[])){const d=Math.hypot(e.x-player.x,e.y-player.y);if(d<nd){nd=d;near=(e._ca1208Payload?'payload:'+(e._ca1208Payload.kind||'?'):'')+(e.kind||e.type||e._kind||'round')+(e._ca1205Round?':ca1205':'');}}const bd=boss?Math.hypot(boss.x-player.x,boss.y-player.y):1e9;const before=run.lives,r=nat.apply(this,arguments);if(run.lives<before||player.dead){__cap.hits++;__cap.by[k]=(__cap.by[k]||0)+1;const F=boss?._ca1205?.flight,why=(nd<40?near:'no-round')+' bossd='+(Math.round(bd/20)*20)+' flight='+(F?.state||'-')+(F?.ordnance?'/'+F.ordnance:'');if(!src&&F){const st=(new Error().stack||'').split(String.fromCharCode(10)).slice(2,6).join(' <- ');__cap.stacks=__cap.stacks||{};__cap.stacks[st]=(__cap.stacks[st]||0)+1;}__cap.why=__cap.why||{};const kk=k+' | '+why;__cap.why[kk]=(__cap.why[kk]||0)+1;}if(run.lives<2)run.lives=2;return r;};}}"""
STATE = """()=>{const b=boss;if(!b)return{none:true};const Q=b._ca1205||{};
 return{t:+(efxClock||0).toFixed(2),hp:+(b.hp/b.maxhp).toFixed(3),max:Math.round(b.maxhp),dead:!!b.dead,noHit:!!b._noHit,
  form:Q.form,transform:Q.transform||null,entry:Q.entry||null,attack:Q.attack||null,move:Q.move||null,
  hover:Q.hover?.phase||null,ball:!!Q.ball,repair:Q.repair?.phase||(Q.repair?'on':null),rotary:Q.rotary?.phase||(Q.rotary?'on':null),
  flight:Q.flight?.state||null,x:Math.round(b.x),y:Math.round(b.y),hits:__cap.hits,cm:window.BOF_CHRONOS_MOTION_1206?.draws??null,pose:b._cm1206?.pose?(b._cm1206.pose.kind+':'+b._cm1206.pose.frame):null}}"""
port, stop = serve(str(R)); errors = []; trace = []
try:
    with sync_playwright() as pw:
        br = pw.chromium.launch(channel='msedge', headless=True, args=['--autoplay-policy=no-user-gesture-required'])
        p = boot(br.new_context(viewport={'width': 1280, 'height': 800}), port, 5, errors, 'boss')
        p.wait_for_function('(s)=>{stageLoadTick();if(stageLoadReady(s))updatePlay(0);return stageLoadReady(s)}', arg=5, timeout=240000)
        p.evaluate(f"()=>{{diffKey='{diff}';DIFF=difficultyForRun(run.mode,'{diff}');}}")
        p.evaluate(PILOT, mortal)
        n = 0; chunk = max(1, int(every * 60)); t0 = time.time()
        for i in range(0, int(secs * 60), chunk):
            p.evaluate(STEP, chunk); s = p.evaluate(STATE); trace.append(s)
            p.evaluate('()=>{drawWorld(0);SC12?.refresh?.();__bofFit?.()}'); p.screenshot(path=str(O / f'{n:04d}.png')); n += 1
            if n % 15 == 1: print(json.dumps(s), flush=True)
            if s.get('none') or s.get('dead'): break
        ev = p.evaluate("()=>({hits:__cap.hits,by:__cap.by,why:__cap.why||{},stacks:__cap.stacks||{},log:(window.CA1205?.events||[]).slice(-400)})")
        br.close()
finally:
    stop()
(O / 'trace.json').write_text(json.dumps(dict(diff=diff, mortal=mortal, every=every, trace=trace, events=ev, errors=errors[:40], wall=round(time.time() - t0)), indent=1))
print('END', json.dumps(trace[-1] if trace else None), 'errors', len(errors), errors[:3], flush=True)
