"""Shared headless-Edge harness for the Stage 8 Chronos-copy / Neural Archon QA (1211).
Serves the repo with a queue-tolerant threaded server, boots index.html, starts the Stage 8 boss fight
and installs a drawn-key recorder (every image drawn is traced back to the XART key that produced it)."""
import sys, json, http.server, functools, threading
from pathlib import Path
from playwright.sync_api import sync_playwright
R = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(R / '_BUILD_SOURCE'))
from shoot import TRAP_RAF, STEP  # noqa: E402


class S(http.server.ThreadingHTTPServer):
    request_queue_size = 256
    daemon_threads = True


H = type('Q', (http.server.SimpleHTTPRequestHandler,), {'log_message': lambda *a, **k: None})

RECORDER = r"""()=>{window.KD=new Map();const WM=new WeakMap();const t=XART._touch;
 XART._touch=function(k){const im=t.apply(this,arguments);if(im&&typeof im==='object'&&typeof k==='string')WM.set(im,k);return im;};
 window.keyPath=k=>{const T=BOFX.cells&&BOFX.cells[k];if(T)return 'cell:'+(XART._src['nca_'+T[0]]||T[0]);return XART._src[k]||'?';};
 let depth=0;const name=im=>{const k=WM.get(im);return k?k:('src:'+(im.src?decodeURIComponent(im.src).replace(/^.*?assets\//,'assets/'):(im.tagName||im.constructor&&im.constructor.name||'canvas')));};
 const rec=(g,im)=>{try{if(!im)return;const id=name(im);
   // provenance: an offscreen canvas painted from a known key is reported as that key
   if(g&&g.canvas&&g!==ctx&&!id.startsWith('src:')&&!WM.has(g.canvas))WM.set(g.canvas,id.replace(/^via:/,'')==id?'via:'+id:id);
   if(!depth&&g===ctx)KD.set(id,(KD.get(id)||0)+1);}catch(e){}};
 const wrap=d=>function(im){rec(this,im);depth++;try{return d.apply(this,arguments);}finally{depth--;}};
 CanvasRenderingContext2D.prototype.drawImage=wrap(CanvasRenderingContext2D.prototype.drawImage);
 // the game's main ctx carries its OWN drawImage property (a wrapper chain), which shadows the prototype
 if(Object.prototype.hasOwnProperty.call(ctx,'drawImage'))ctx.drawImage=wrap(ctx.drawImage);
 const cib=window.createImageBitmap;window.createImageBitmap=function(im){const p=cib.apply(this,arguments);try{const id=im&&name(im);if(id&&!id.startsWith('src:'))p.then(bm=>WM.set(bm,id.startsWith('via:')?id:'via:'+id));}catch(e){}return p;};
 window.kdReset=()=>KD.clear();window.kdGet=()=>[...KD.entries()].map(([k,n])=>[k,n,k.startsWith('src:')?k.slice(4):keyPath(k.replace(/^via:/,''))]);}"""


class Game:
    def __init__(self, stage=8, diff='hard'):
        self.httpd = S(('127.0.0.1', 0), functools.partial(H, directory=str(R)))
        self.port = self.httpd.server_address[1]
        threading.Thread(target=self.httpd.serve_forever, daemon=True).start()
        self.errors = []
        self.pw = sync_playwright().start()
        self.br = self.pw.chromium.launch(channel='msedge', headless=True, args=['--autoplay-policy=no-user-gesture-required'])
        p = self.p = self.br.new_context(viewport={'width': 1280, 'height': 800}).new_page()
        p.on('pageerror', lambda e: self.errors.append('pageerror ' + str(e)))
        p.on('console', lambda m: self.errors.append('console ' + m.text) if m.type == 'error' else None)
        p.on('response', lambda r: self.errors.append(str(r.status) + ' ' + r.url) if r.status >= 400 and r.status != 402 else None)
        p.goto(f'http://127.0.0.1:{self.port}/index.html', wait_until='load', timeout=600000)
        p.wait_for_function('window.__bofFrames>5', timeout=600000)
        p.mouse.click(3, 3)
        p.evaluate(TRAP_RAF)
        p.evaluate(RECORDER)
        p.evaluate("""([st,d])=>{debugUnlocked=true;diffKey=d;const f=debugFightFor(st,'boss');debugStartFight(f,{pilot:'cole'});spawnBoss(f.kind);
          debugFight.spawned=true;warnT=0;DBGT.god=true;DBGT.speed=1;player.invuln=1e9;player.x=worldWidth()/2;player.y=VH-65;
          BOFCinematicDirector.cancel();setState(GS.PLAY);for(const k of Object.keys(Input.keys))Input.keys[k]=false;window.B=boss;}""", [stage, diff])
        p.wait_for_function('(s)=>{stageLoadTick();return stageLoadReady(s)}', arg=stage, timeout=600000)

    def ev(self, js, arg=None):
        return self.p.evaluate(js, arg) if arg is not None else self.p.evaluate(js)

    def step(self, n):
        r = self.p.evaluate(STEP, n)
        if r:
            self.errors.append('step ' + str(r))

    def tick(self, n, expr='null', pre=''):
        """step n frames through loop(); after each, eval expr and collect non-null results"""
        return self.p.evaluate("""([n,e,pre])=>{const o=[];for(let i=0;i<n;i++){window.__bofStepNow=(window.__bofStepNow||performance.now())+1000/60;
          if(pre)eval(pre);try{loop(window.__bofStepNow);}catch(err){o.push('err '+err.message);break;}const r=eval(e);if(r!==null&&r!==undefined)o.push(r);}return o;}""", [n, expr, pre])

    def snap(self, path):
        self.p.screenshot(path=str(path))

    def close(self):
        self.br.close()
        self.pw.stop()
        self.httpd.shutdown()


def J(x):
    print(json.dumps(x, default=str)[:8000], flush=True)
