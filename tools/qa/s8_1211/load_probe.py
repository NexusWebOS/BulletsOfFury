# Does Stage 8 finish loading? Reports stageLoadInfo(8) progress and stuck keys every 15 s.
import sys,json,time,http.server,threading,functools
from playwright.sync_api import sync_playwright
ROOT=r'C:\Users\Mike\Desktop\Github Coding\BulletsOfFury'
class S(http.server.ThreadingHTTPServer):request_queue_size=256;daemon_threads=True
H=type('Q',(http.server.SimpleHTTPRequestHandler,),{'log_message':lambda *a,**k:None})
httpd=S(('127.0.0.1',0),functools.partial(H,directory=ROOT));port=httpd.server_address[1]
threading.Thread(target=httpd.serve_forever,daemon=True).start()
off=len(sys.argv)>1 and sys.argv[1]=='off'
missing=[]
with sync_playwright() as pw:
  br=pw.chromium.launch(channel='msedge',headless=True)
  p=br.new_page(viewport={'width':1280,'height':800})
  p.on('response',lambda r:missing.append(r.url[-120:]) if r.status>=400 else None)
  if off:p.add_init_script("window.S8C10_OFF=1")
  t0=time.time()
  p.goto(f'http://127.0.0.1:{port}/index.html',wait_until='load',timeout=300000)
  p.wait_for_function('window.__bofFrames>5',timeout=300000)
  print('booted',round(time.time()-t0),'s',flush=True)
  p.evaluate("()=>{window.requestAnimationFrame=cb=>0;debugUnlocked=true;diffKey='hard';const f=debugFightFor(8,'boss');debugStartFight(f,{pilot:'cole'});spawnBoss(f.kind);}")
  last=0
  while time.time()-t0<480:
    info=p.evaluate("()=>{stageLoadTick();const I=stageLoadInfo(8);return {ready:I.ready,loaded:I.loaded,failed:I.failed,total:I.total}}")
    if info['ready'] or time.time()-last>30:print(round(time.time()-t0),json.dumps(info),flush=True);last=time.time()
    if info['ready']:break
    p.wait_for_timeout(30)
  print('HTTP>=400:',len(missing),missing[:15])
  br.close()
httpd.shutdown()
