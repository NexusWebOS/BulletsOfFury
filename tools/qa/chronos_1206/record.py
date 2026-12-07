"""Record the rebuilt Stage 5 Chronos (CA1205 + CM1206) fight to MP4 with the game's own sound.

usage: python record.py <difficulty> <out.mp4> [max_seconds]

Real time in real Edge Chromium. capture-audio.js taps the real audio destination and
capture.js records the visible canvases plus that audio with MediaRecorder (VP9/Opus;
headless Edge records no video in MP4), then this transcodes to H.264/AAC. The pilot holds
fire, dodges nearby rounds, leaves a warned fighter column and is INVULNERABLE (the footer
says so). Native HP, phases and attacks: nothing is set or skipped.
"""
from pathlib import Path
import sys, json, time, base64, subprocess
R = Path(__file__).resolve().parents[3]; T = Path(__file__).resolve().parent
sys.path.insert(0, str(R / '_BUILD_SOURCE'))
from shoot import serve
from barrage_review_common_1025 import boot
from playwright.sync_api import sync_playwright
import imageio_ffmpeg

diff = sys.argv[1]; movie = Path(sys.argv[2]); limit = float(sys.argv[3]) if len(sys.argv) > 3 else 480
movie.parent.mkdir(parents=True, exist_ok=True); raw = movie.with_suffix('.raw.webm')
ff = imageio_ffmpeg.get_ffmpeg_exe(); errors = []; timeline = []
PILOT = r"""()=>{window.__pilot=setInterval(()=>{Input.keys['j']=true;player.invuln=1e9;const b=boss;if(!b||b.dead)return;let push=0;
 for(const e of (eBullets||[])){const dx=player.x-e.x,dy=player.y-e.y,d=Math.hypot(dx,dy);if(d<130&&dy>-50)push+=Math.sign(dx||1)*(130-d);}
 let tx=clamp(b.x+push*1.6,camLeftX()+40,camRightX()-40);
 const F=b._ca1205?.flight;if(F&&['aim','charge'].includes(F.state)){const side=player.x<b.x?-1:1;tx=clamp(b.x+side*150,camLeftX()+40,camRightX()-40);}
 Input.keys['arrowleft']=player.x>tx+12;Input.keys['arrowright']=player.x<tx-12;},16);}"""
STATE = """()=>{const b=boss;if(!b)return{none:true};const Q=b._ca1205||{};
 return{hp:+(b.hp/b.maxhp).toFixed(3),dead:!!b.dead,form:Q.form||null,attack:Q.attack||null,flight:Q.flight?.state||null,
  pose:b._cm1206?.pose?.kind||null,state:typeof state!=='undefined'?state:null}}"""
port, stop = serve(str(R)); stats = None
try:
    with sync_playwright() as pw:
        br = pw.chromium.launch(channel='msedge', headless=True, args=['--autoplay-policy=no-user-gesture-required', '--disable-background-timer-throttling'])
        ctx = br.new_context(viewport={'width': 1280, 'height': 800}); ctx.add_init_script((T / 'capture-audio.js').read_text(encoding='utf8'))
        p = boot(ctx, port, 5, errors, 'boss')
        p.wait_for_function('(s)=>{stageLoadTick();if(stageLoadReady(s))updatePlay(0);return stageLoadReady(s)&&!(window.bp119Pending&&bp119Pending())}', arg=5, timeout=240000)
        p.evaluate(f"()=>{{diffKey='{diff}';DIFF=difficultyForRun(run.mode,'{diff}');Input.mouse&&(Input.mouse.active=false);"
                   f"window.reviewLabel='CHRONOS (STAGE 5) / {diff.upper()} / CA1205 REBUILD + CM1206 / NATIVE FIGHT';}}")
        with raw.open('wb') as stream:
            p.expose_function('saveReviewChunk', lambda b: stream.write(base64.b64decode(b)))
            p.evaluate((T / 'capture.js').read_text(encoding='utf8'), 5)
            p.evaluate(PILOT)
            start = time.monotonic(); end_at = None; last = -30
            while time.monotonic() - start < limit:
                p.wait_for_timeout(250); el = time.monotonic() - start
                s = p.evaluate(STATE); s['wall'] = round(el, 1); timeline.append(s)
                if el - last > 15: print(json.dumps(s), flush=True); last = el
                if (s.get('dead') or s.get('none')) and end_at is None: end_at = el
                if end_at is not None and el - end_at > 6: break
            stats = p.evaluate("async()=>{await new Promise(r=>{reviewRec.onstop=r;reviewRec.stop()});await reviewPending;reviewLive=false;clearInterval(window.__pilot);return{...reviewStats}}")
        br.close()
finally:
    stop()
subprocess.run([ff, '-v', 'error', '-y', '-i', str(raw), '-map', '0:v:0', '-map', '0:a:0?', '-r', '30', '-c:v', 'libx264', '-preset', 'medium', '-crf', '16',
                '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', str(movie)], check=True)
raw.unlink()
info = [l.strip() for l in subprocess.run([ff, '-i', str(movie)], capture_output=True, text=True).stderr.splitlines() if 'Duration' in l or 'Stream' in l]
movie.with_suffix('.json').write_text(json.dumps(dict(movie=str(movie), diff=diff, ffmpeg=info, stats={k: v for k, v in (stats or {}).items() if k != 'cues'},
                                                   cues=(stats or {}).get('cues'), errors=errors[:20], timeline=timeline), indent=1))
print('DONE', info, 'peak', (stats or {}).get('peak'), 'errors', len(errors), errors[:3], flush=True)
