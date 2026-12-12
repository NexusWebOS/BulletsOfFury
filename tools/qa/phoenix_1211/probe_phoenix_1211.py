import sys,json,http.server,threading,functools
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=r'C:\Users\Mike\Desktop\Github Coding\BulletsOfFury'
OUT=Path(__file__).parent/'out';OUT.mkdir(exist_ok=True)
class S(http.server.ThreadingHTTPServer):request_queue_size=256;daemon_threads=True
H=type('Q',(http.server.SimpleHTTPRequestHandler,),{'log_message':lambda *a,**k:None})
httpd=S(('127.0.0.1',0),functools.partial(H,directory=ROOT));port=httpd.server_address[1]
threading.Thread(target=httpd.serve_forever,daemon=True).start()
STEP=r"""(n)=>{if(!Number.isFinite(window.__s))window.__s=performance.now();for(let i=0;i<n;i++){try{window.__s+=1000/60;loop(window.__s);try{B._r30.v18.donorAge=0;}catch(e){}}catch(e){return String(e&&e.stack||e);}}return null;}"""
TRAP="()=>{window.requestAnimationFrame=cb=>0;}"
rank=sys.argv[1] if len(sys.argv)>1 else 'furious'
errors=[];log=[]
SETUP="""cfg=>{diffKey=cfg.rank;spawnBoss('vileexistence');window.B=boss;v18Enter(B,2,2);B._r30.mode='fight';B.enter=B._noHit=false;B._r30.v18.arenaPhase=2;B.x=340;B.y=174;B._r30.v18.home={x:340,y:174};window.Q=ph21State(B);Q.cool=0;Q.action=null;player.dead=player.out=false;player.invuln=0;player.x=340;player.y=VH-65;DBGT.god=true;pBullets=[];eBullets=[];for(const k of Object.keys(Input.keys))Input.keys[k]=false;for(const i of V18.forms)if(i!==2)j3State(B).hp[i]=0;PH82.events=[];PH83.events=[];
 window.HITS=[];const ph=playerHit;playerHit=function(r){HITS.push({r:String(r||''),t:B._r30.clock,x:player.x,y:player.y});return ph.apply(this,arguments)};
 return {hp:B.hp,max:B.maxhp,parts:B.parts.map(p=>[p.id,p.hp]),stage:Q.stage,name:B.name}}"""
STATE="""()=>{const P=Q.action;return {stage:Q.stage,mode:P&&P.mode,kind:P&&P.kind,phase:P&&P.phase,t:P&&+P.t.toFixed(3),tell:P&&P.tell,s8:P&&P._s8?{step:P._s8.step,t:+P._s8.t.toFixed(2)}:null,x:Math.round(B.x),y:Math.round(B.y),hp:B.hp,clock:+B._r30.clock.toFixed(2),eb:eBullets.length,noHit:!!B._noHit,donor:+(B._r30.v18.donorAge||0).toFixed(1),bmode:B._r30.mode}}"""
with sync_playwright() as pw:
  br=pw.chromium.launch(channel='msedge',headless=True,args=['--autoplay-policy=no-user-gesture-required'])
  p=br.new_page(viewport={'width':1280,'height':800})
  p.on('pageerror',lambda e:errors.append('PAGEERROR '+str(e)))
  p.on('console',lambda m:errors.append(m.type+' '+m.text) if m.type in('error','warning') or 'error' in m.text.lower() else None)
  p.goto(f'http://127.0.0.1:{port}/index.html',wait_until='load',timeout=180000)
  p.wait_for_function('window.__bofFrames>5',timeout=180000)
  p.mouse.click(3,3);p.evaluate(TRAP)
  p.evaluate("""()=>{debugUnlocked=true;diffKey='furious';debugStartFight(debugFightFor(8,'boss'),{pilot:'cole'});spawnBoss(debugFightFor(8,'boss').kind);debugFight.spawned=true;warnT=0;DBGT.god=true;player.invuln=1e9;player.x=worldWidth()/2;player.y=VH-65;BOFCinematicDirector.cancel();setState(GS.PLAY);}""")
  p.wait_for_function('(s)=>{stageLoadTick();return stageLoadReady(s)}',arg=8,timeout=180000)
  info=p.evaluate(SETUP,{'rank':rank});print('SETUP',info,flush=True)

  shots=set()
  def snap(name):
    if name in shots:return
    shots.add(name);p.screenshot(path=str(OUT/f'{rank}{"-wing" if len(sys.argv)>2 else ""}-{name}.png'))
  kinds={}
  for i in range(45*10):
    e=p.evaluate(STEP,6)
    if e:errors.append('STEP '+e);break
    s=p.evaluate(STATE)
    k=s['kind']
    if k and s['t'] is not None and s['tell']:
      if s['t']>s['tell']*.8:snap(f'A-{k}-tell')
      if s['t']>s['tell']+.3:snap(f'A-{k}-fire')
  ev=p.evaluate('PH82.events.map(e=>[e.event,e.kind||""])')
  from collections import Counter
  c=Counter(e[0]+(':'+e[1] if e[1] else '') for e in ev)
  sweepvx=p.evaluate("()=>{const r=eBullets.filter(q=>q._ph82Type==='gun');return {n:r.length,neg:r.filter(q=>q.vx<-.05).length,pos:r.filter(q=>q.vx>.05).length}}")
  log.append({'A_events':dict(c),'A_gunSpread':sweepvx})
  print('A',dict(c),sweepvx,flush=True)
  # lose one pod: ring should double
  p.evaluate("()=>{const id='cannonL';B._lastPart=ph21Part(B,id);modularHit(ph21Part(B,id).hp);Q.cool=0;}")
  for i in range(20*10):
    e=p.evaluate(STEP,6)
    if e:errors.append('STEP '+e);break
  ev2=p.evaluate("PH82.events.filter(e=>e.event==='heat-ring').map(e=>[e.ring,e.spokes])")
  log.append({'A_rings_after_pod':ev2[-6:]});print('rings',ev2[-6:],flush=True)
  if len(sys.argv)>2 and sys.argv[2]=='wing':p.evaluate("()=>{const id='wingL';B._lastPart=ph21Part(B,id);modularHit(ph21Part(B,id).hp);if(ph21Alive(B,id)){const q=ph21Part(B,id);q.hp=0;q.destroyed=true;}}");print('wingL alive?',p.evaluate("ph21Alive(B,'wingL')"),flush=True)
  p.evaluate("()=>{const id='cannonR';B._lastPart=ph21Part(B,id);modularHit(ph21Part(B,id).hp);Q.cool=0;PH83.events=[];}")
  sweep=None;emb=0;nova=False;phases=[]
  for i in range(80*10):
    e=p.evaluate(STEP,6)
    if e:errors.append('STEP '+e);break
    s=p.evaluate(STATE)
    if s['bmode']!='fight':print('mode change',s,flush=True);break
    if s['phase'] and (not phases or phases[-1]!=s['phase']):phases.append(s['phase'])
    if s['s8'] and s['s8']['step']=='sweep' and s['s8']['t']>1.1 and sweep is None:
      sweep=p.evaluate("()=>{const r=eBullets.filter(q=>q._ph21Owner===B&&q._ph20Feather);return {left:r.filter(q=>q.x<B.x-20).map(q=>+q.vx.toFixed(2)),right:r.filter(q=>q.x>B.x+20).map(q=>+q.vx.toFixed(2))}}");snap('B-sweep')
    n=p.evaluate("()=>{const P=Q.action;return P&&P.embers?P.embers.length:0}")
    if n:emb+=1;snap('B-ember-warn')
    if s['phase']=='recover' and not nova:
      p.evaluate("()=>{B.hp=Math.floor(B.maxhp*.2);j3Save(B);}");nova=True
    if p.evaluate("()=>!!(Q.action&&Q.action.nova)"):snap('B-nova')
    if p.evaluate("PH83.events.some(e=>e.event==='rebirth-nova')"):break
  log.append({'B_phases':phases,'B_sweep':sweep,'emberFramesWithWarnings':emb,'nova':p.evaluate("PH83.events.filter(e=>e.event==='rebirth-nova').length"),'orderEchoes':p.evaluate("PH83.events.filter(e=>e.event==='phoenix-launch').length"),'hits':p.evaluate('HITS.length')})
  br.close()
httpd.shutdown()
log.append({'errors':errors[:60]})
Path(OUT/f'{rank}{"-wing" if len(sys.argv)>2 else ""}-log.json').write_text(json.dumps(log,indent=1))
print(json.dumps(log,indent=0)[:6000])
