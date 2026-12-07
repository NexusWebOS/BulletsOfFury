"""Record the Stage 6 Siege Fortress with the FW1206 reactor window, to MP4 with the game's sound.

usage: python record_fortress.py <difficulty> <out.mp4> [weapon_index]   (4 = flamethrower, the default)

Real time in real Edge (capture.js / capture-audio.js from tools/qa/chronos_1206). Stage 6 starts the
campaign way (Cole, level-3 weapons), waves are cleared and siegefortress17 is spawned directly. The
pilot is INVULNERABLE (footer says so), holds at y = 300 (the probe height), steers under the nearest live module,
or under the open core, and fires the whole time. Fortress HP, the eight-module gate and its attacks
are native; FW1206 only adds the counter, pulses, the lowered hull and the REACTOR OPEN telegraph.
"""
from pathlib import Path
import sys, json, time, base64, subprocess
R = Path(__file__).resolve().parents[3]; T = Path(__file__).resolve().parent; C = R / 'tools' / 'qa' / 'chronos_1206'
sys.path.insert(0, str(R / '_BUILD_SOURCE'))
import shoot
from playwright.sync_api import sync_playwright
import imageio_ffmpeg

diff = sys.argv[1]; movie = Path(sys.argv[2]); weapon = int(sys.argv[3]) if len(sys.argv) > 3 else 4
movie.parent.mkdir(parents=True, exist_ok=True); raw = movie.with_suffix('.raw.webm')
ff = imageio_ffmpeg.get_ffmpeg_exe(); errors = []; timeline = []
WNAME = ['MACHINE GUN', 'SPREAD FIRE', 'MISSILES', 'LASER', 'FLAMETHROWER'][weapon]
START = (T / 'audit.py').read_text().split('START = r"""', 1)[1].split('"""', 1)[0]
PILOT = r"""(w)=>{window.__pilot=setInterval(()=>{const K=Input.keys,b=subBoss;player.invuln=1e9;run.weapon=w;
 let tx=worldWidth()/2;
 if(b&&!b.dead&&b._cargo13?.ready){
  if(sc13Open(b))tx=sc13Core(b).x;
  else{const live=s6f28Parts(b).filter(p=>!p.dead),g=live.filter(p=>typeof p.id==='number'),pick=(g.length?g:live);
   pick.sort((a,c)=>Math.abs(s6f28Point(b,a).x-player.x)-Math.abs(s6f28Point(b,c).x-player.x));if(pick[0])tx=s6f28Point(b,pick[0]).x;}}
 let push=0;for(const e of (eBullets||[])){const dx=player.x-e.x,dy=player.y-e.y,d=Math.hypot(dx,dy);if(d<70&&dy>-30)push+=Math.sign(dx||1)*(70-d);}
 tx=clamp(tx+push*.8,camLeftX()+30,camRightX()-30);const ty=300;K['j']=!!b&&!b.dead;
 K['arrowleft']=player.x>tx+8;K['arrowright']=player.x<tx-8;K['arrowup']=player.y>ty+8;K['arrowdown']=player.y<ty-8;},16);}"""
STATE = """()=>{const b=subBoss;if(!b||!b._cargo13)return{alive:false,kind:b?.kind||null};const C=b._cargo13,S=b._fw1206;
 return{alive:!b.dead,kind:b.kind,mode:C.mode,left:s6f28Parts(b).filter(p=>!p.dead).length,open:!!sc13Open(b),hp:+(b.hp/b.maxhp).toFixed(3),
  y:+C.y.toFixed(1),drop:S?+S.drop.toFixed(1):0,px:Math.round(player.x),py:Math.round(player.y)}}"""
port, stop = shoot.serve(str(R)); stats = None
try:
    with sync_playwright() as pw:
        br = pw.chromium.launch(channel='msedge', headless=True, args=['--autoplay-policy=no-user-gesture-required', '--disable-background-timer-throttling'])
        ctx = br.new_context(viewport={'width': 1280, 'height': 800}); ctx.add_init_script((C / 'capture-audio.js').read_text(encoding='utf8'))
        p = ctx.new_page()
        p.on('pageerror', lambda e: errors.append(str(e)[:300])); p.on('console', lambda m: errors.append(m.text[:300]) if m.type == 'error' else None)
        p.goto(f'http://127.0.0.1:{port}/index.html', wait_until='load', timeout=240000); p.wait_for_function('()=>window.__bofFrames>5', timeout=240000)
        p.mouse.click(3, 3); p.evaluate(shoot.TRAP_RAF)
        assert p.evaluate('()=>!!window.BOF_FORTRESS_WINDOW_1206'), 'FW1206 not loaded'
        p.evaluate(START, dict(stage=6, diff=diff, route=None))
        p.wait_for_function('()=>{stageLoadTick();return stageLoadReady(6)}', timeout=240000)
        p.wait_for_function("()=>{let ok=true;for(const k of Object.keys(S6F28_ART))ok=XART.rdy('s6f28_'+k)&&ok;for(const k of SC13.keys)ok=XART.rdy(k)&&ok;return ok}", timeout=240000)
        p.evaluate(f"""()=>{{s6Opening=null;story=null;fb2Talk=null;stagePlan=[];spawnClock=9999;enemies.length=0;eBullets.length=0;
          CA111.queue=[];CA111.queued.clear();CA111.active=null;run.weapon={weapon};run.wlevel=3;if(run.wlevels)run.wlevels[{weapon}]=3;
          Input.mouse&&(Input.mouse.active=false);player.x=worldWidth()/2;player.y=300;spawnSubBoss('siegefortress17');
          window.reviewLabel='STAGE 6 SIEGE FORTRESS / {diff.upper()} / FW1206 REACTOR WINDOW / {WNAME} LV3 / PILOT INVULNERABLE';}}""")
        with raw.open('wb') as stream:
            p.expose_function('saveReviewChunk', lambda b: stream.write(base64.b64decode(b)))
            p.evaluate((C / 'capture.js').read_text(encoding='utf8'), 6)
            p.evaluate(PILOT, weapon)
            start = time.monotonic(); end_at = None; last = -30
            while time.monotonic() - start < 150:
                p.wait_for_timeout(250); el = time.monotonic() - start
                s = p.evaluate(STATE); s['wall'] = round(el, 1); timeline.append(s)
                if el - last > 8: print(json.dumps(s), flush=True); last = el
                if not s['alive'] and el > 3 and end_at is None: end_at = el
                if end_at is not None and el - end_at > 5: break
            stats = p.evaluate("async()=>{await new Promise(r=>{reviewRec.onstop=r;reviewRec.stop()});await reviewPending;reviewLive=false;clearInterval(window.__pilot);return{...reviewStats}}")
            fw = p.evaluate("()=>BOF_FORTRESS_WINDOW_1206.events")
        br.close()
finally:
    stop()
subprocess.run([ff, '-v', 'error', '-y', '-i', str(raw), '-map', '0:v:0', '-map', '0:a:0?', '-r', '30', '-c:v', 'libx264', '-preset', 'medium', '-crf', '16',
                '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', str(movie)], check=True)
raw.unlink()
info = [l.strip() for l in subprocess.run([ff, '-i', str(movie)], capture_output=True, text=True).stderr.splitlines() if 'Duration' in l or 'Stream' in l]
movie.with_suffix('.json').write_text(json.dumps(dict(movie=str(movie), diff=diff, weapon=WNAME, ffmpeg=info, fw=fw, stats={k: v for k, v in (stats or {}).items() if k != 'cues'},
                                                   errors=errors[:20], timeline=timeline), indent=1))
print('DONE', info, 'fw', [(e['event'], e['t']) for e in fw if e['event'] != 'module'], 'killedAt', end_at, 'errors', len(errors), errors[:3], flush=True)
