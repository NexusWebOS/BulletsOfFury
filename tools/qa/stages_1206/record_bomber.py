"""Record the Stage 6 strategic carriers with the BC1206 carrier fight (was SB1206), to MP4 with the game's sound.

usage: python record_bomber.py <difficulty> <out.mp4> [hold_seconds]

Real time in real Edge (capture.js / capture-audio.js from tools/qa/chronos_1206: VP9/Opus WebM,
transcoded to H.264/AAC). Stage 6 starts the campaign way (Cole, level-3 weapons), the regular
waves are cleared, and the two strategic carrier assaults are queued back to back (nuclear, then
laser) through CA111's own queue. The pilot is INVULNERABLE (footer says so), dodges rounds, and
holds its fire for the first <hold_seconds> of each carrier so the whole attack book is seen, then
fires until the carrier dies. Carrier HP, phases, warheads and the SB1206 attacks are native.
"""
from pathlib import Path
import sys, json, time, base64, subprocess
R = Path(__file__).resolve().parents[3]; T = Path(__file__).resolve().parent; C = R / 'tools' / 'qa' / 'chronos_1206'
sys.path.insert(0, str(R / '_BUILD_SOURCE'))
import shoot
from playwright.sync_api import sync_playwright
import imageio_ffmpeg

diff = sys.argv[1]; movie = Path(sys.argv[2]); hold = float(sys.argv[3]) if len(sys.argv) > 3 else 30
movie.parent.mkdir(parents=True, exist_ok=True); raw = movie.with_suffix('.raw.webm')
ff = imageio_ffmpeg.get_ffmpeg_exe(); errors = []; timeline = []
START = (T / 'audit.py').read_text().split('START = r"""', 1)[1].split('"""', 1)[0]
PILOT = r"""(hold)=>{window.__pilot=setInterval(()=>{const K=Input.keys;player.invuln=1e9;
 const c=CA111.actors.find(e=>e._ca111.role==='carrier'&&!e.dead);
 if(c&&!c._recSeen)c._recSeen=performance.now();
 K['j']=!!c&&performance.now()-c._recSeen>hold*1000;
 let push=0;for(const e of (eBullets||[])){const dx=player.x-e.x,dy=player.y-e.y,d=Math.hypot(dx,dy);if(d<120&&dy>-40)push+=Math.sign(dx||1)*(120-d);}
 for(const e of enemies)if(e.type==='s6mine'&&!e.dead){const dx=player.x-e.x,d=Math.hypot(dx,player.y-e.y);if(d<110)push+=Math.sign(dx||1)*(110-d)*1.4;}
 const home=c?c.x+Math.sin(performance.now()/1900)*120:worldWidth()/2;
 const tx=clamp(home+push*1.5,camLeftX()+36,camRightX()-36),ty=VH-70;
 K['arrowleft']=player.x>tx+10;K['arrowright']=player.x<tx-10;K['arrowup']=player.y>ty+10;K['arrowdown']=player.y<ty-10;},16);}"""
STATE = """()=>{const c=CA111.actors.find(e=>e._ca111.role==='carrier'&&!e.dead);
 return{carrier:c?c._ca111.kind:null,hp:c?+(c.hp/c.maxhp).toFixed(3):null,phase:c?._ca111.phase||null,attack:c?._ca111.bc?.act?.kind||null,pool:c?._ca111.bc?+(bcPool(c)/c._ca111.bc.pool0).toFixed(3):null,down:c?._ca111.bc?bcDown(c):null,
  active:CA111.active?.kind||null,queue:CA111.queue.length,done:[...CA111.completed],bc:(BOF_S6_CARRIER_1206.events||[]).length,wreck:BOF_S6_CARRIER_1206.wrecks.length}}"""
port, stop = shoot.serve(str(R)); stats = None
try:
    with sync_playwright() as pw:
        br = pw.chromium.launch(channel='msedge', headless=True, args=['--autoplay-policy=no-user-gesture-required', '--disable-background-timer-throttling'])
        ctx = br.new_context(viewport={'width': 1280, 'height': 800}); ctx.add_init_script((C / 'capture-audio.js').read_text(encoding='utf8'))
        p = ctx.new_page()
        p.on('pageerror', lambda e: errors.append(str(e)[:300])); p.on('console', lambda m: errors.append(m.text[:300]) if m.type == 'error' else None)
        p.goto(f'http://127.0.0.1:{port}/index.html', wait_until='load', timeout=240000); p.wait_for_function('()=>window.__bofFrames>5', timeout=240000)
        p.mouse.click(3, 3); p.evaluate(shoot.TRAP_RAF)
        p.evaluate(START, dict(stage=6, diff=diff, route=None))
        p.wait_for_function('()=>{stageLoadTick();return stageLoadReady(6)}', timeout=240000)
        p.wait_for_function("()=>{for(const B of Object.values(CA111_ART.banks))XART.rdy(B.key);XART.rdy('lightning_mine');return Object.values(CA111_ART.banks).every(B=>XART.rdy(B.key))}", timeout=240000)
        p.evaluate(f"""()=>{{s6Opening=null;story=null;fb2Talk=null;stagePlan=[];spawnClock=9999;enemies.length=0;eBullets.length=0;
          CA111.queue=[];CA111.queued.clear();CA111.active=null;ca111Queue('nuclear','nuclear-rec');ca111Queue('laser','laser-rec');
          Input.mouse&&(Input.mouse.active=false);player.x=worldWidth()/2;player.y=VH-70;
          window.reviewLabel='STAGE 6 STRATEGIC CARRIERS / {diff.upper()} / BC1206 CARRIER FIGHT / PILOT HOLDS FIRE {int(hold)}S';}}""")
        with raw.open('wb') as stream:
            p.expose_function('saveReviewChunk', lambda b: stream.write(base64.b64decode(b)))
            p.evaluate((C / 'capture.js').read_text(encoding='utf8'), 6)
            p.evaluate(PILOT, hold)
            start = time.monotonic(); end_at = None; last = -30
            while time.monotonic() - start < 360:
                p.wait_for_timeout(250); el = time.monotonic() - start
                s = p.evaluate(STATE); s['wall'] = round(el, 1); timeline.append(s)
                if 'laser-rec' in s['done'] and s['wreck']==0 and end_at is None: pass
                if el - last > 10: print(json.dumps(s), flush=True); last = el
                if 'laser-rec' in s['done'] and end_at is None: end_at = el
                if end_at is not None and el - end_at > 5: break
            stats = p.evaluate("async()=>{await new Promise(r=>{reviewRec.onstop=r;reviewRec.stop()});await reviewPending;reviewLive=false;clearInterval(window.__pilot);return{...reviewStats}}")
            sb = p.evaluate("()=>BOF_S6_CARRIER_1206.events.filter(e=>['release','part-break','stage','core-exposed','defeat'].includes(e.event)).reduce((o,e)=>{const k=e.event==='release'?e.kind:e.event;o[k]=(o[k]||0)+1;return o},{})")
        br.close()
finally:
    stop()
subprocess.run([ff, '-v', 'error', '-y', '-i', str(raw), '-map', '0:v:0', '-map', '0:a:0?', '-r', '30', '-c:v', 'libx264', '-preset', 'medium', '-crf', '16',
                '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', str(movie)], check=True)
raw.unlink()
info = [l.strip() for l in subprocess.run([ff, '-i', str(movie)], capture_output=True, text=True).stderr.splitlines() if 'Duration' in l or 'Stream' in l]
movie.with_suffix('.json').write_text(json.dumps(dict(movie=str(movie), diff=diff, hold=hold, ffmpeg=info, releases=sb, stats={k: v for k, v in (stats or {}).items() if k != 'cues'},
                                                   cues=(stats or {}).get('cues'), errors=errors[:20], timeline=timeline), indent=1))
print('DONE', info, 'releases', sb, 'peak', (stats or {}).get('peak'), 'errors', len(errors), errors[:3], flush=True)
