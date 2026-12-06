"""Before/after clip: the same Chronos Chromium stretch with CM1206 off and on, in real Edge.

usage: python clip.py <out.gif> [seconds]
Runs the native Normal fight (invulnerable observer, holding fire) until Chronos is in his
Chromium form, gliding/firing, then films N seconds twice from the same seeded start state:
left half CM1206_OFF (frozen stance), right half CM1206 on. GIF at 15 fps, playfield crop.
"""
from pathlib import Path
import sys, io
R = Path(__file__).resolve().parents[3]; sys.path.insert(0, str(R / '_BUILD_SOURCE'))
from shoot import serve, STEP
from barrage_review_common_1025 import boot
from playwright.sync_api import sync_playwright
from PIL import Image
out = Path(sys.argv[1]); secs = float(sys.argv[2]) if len(sys.argv) > 2 else 4
port, stop = serve(str(R)); errors = []; halves = []
try:
    with sync_playwright() as pw:
        br = pw.chromium.launch(channel='msedge', headless=True)
        for off in (True, False):
            p = boot(br.new_context(viewport={'width': 1280, 'height': 800}), port, 5, errors, 'boss')
            p.wait_for_function('(s)=>{stageLoadTick();if(stageLoadReady(s))updatePlay(0);return stageLoadReady(s)}', arg=5, timeout=240000)
            p.evaluate("()=>{diffKey='normal';DIFF=difficultyForRun(run.mode,'normal');let s=1234567;Math.random=()=>((s=(s*16807)%2147483647)/2147483647);"
                       "window.__qaTick=()=>{Input.keys['j']=true;player.invuln=1e9;const b=boss;if(b)player.x+=clamp(b.x-player.x,-3,3);};}")
            for i in range(900):
                p.evaluate(STEP, 15)
                if p.evaluate("()=>{const Q=boss?._ca1205;return Q&&Q.form==='chromium'&&!Q.transform&&!Q.entry&&!Q.repair&&!Q.rotary&&!Q.hover&&!Q.ball&&Q.attack==='position'}"): break
            p.evaluate(f"()=>{{window.CM1206_OFF={1 if off else 0};}}")
            frames = []
            for i in range(int(secs * 15)):
                p.evaluate(STEP, 4); p.evaluate('()=>{drawWorld(0);SC12?.refresh?.();__bofFit?.()}')
                im = Image.open(io.BytesIO(p.screenshot())).convert('RGB').crop((330, 0, 950, 640)).resize((310, 320))
                frames.append(im)
            halves.append(frames); p.close()
        br.close()
finally:
    stop()
n = min(len(h) for h in halves); gif = []
for i in range(n):
    c = Image.new('RGB', (620, 320)); c.paste(halves[0][i], (0, 0)); c.paste(halves[1][i], (310, 0)); gif.append(c)
gif[0].save(out, save_all=True, append_images=gif[1:], duration=66, loop=0, optimize=True)
print('frames', n, 'errors', errors[:3])
