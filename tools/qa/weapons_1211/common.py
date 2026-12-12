import http.server, threading, functools, sys, json
ROOT=r"C:\Users\Mike\Desktop\Github Coding\BulletsOfFury"
sys.path.insert(0, ROOT+r"\_BUILD_SOURCE")
import shoot
class S(http.server.ThreadingHTTPServer):
    request_queue_size=256
    daemon_threads=True
def serve():
    h=type("Q",(http.server.SimpleHTTPRequestHandler,),{"log_message":lambda *a,**k:None})
    h=functools.partial(h,directory=ROOT)
    s=S(("127.0.0.1",0),h); threading.Thread(target=s.serve_forever,daemon=True).start()
    return s.server_address[1], s.shutdown
def boot(pw, errors):
    br=pw.chromium.launch(args=['--mute-audio'])
    p=br.new_page(viewport=dict(width=1280,height=1000)); p.set_default_timeout(180000)
    p.on('pageerror',lambda e:errors.append('PE '+str(e)[:300]))
    p.on('response',lambda r:errors.append(f'HTTP {r.status}: {r.url}') if r.status>=400 else None)
    port,stop=serve()
    p.goto(f'http://127.0.0.1:{port}'); p.wait_for_function('window.__bofFrames>4'); p.evaluate(shoot.TRAP_RAF)
    return br,p,stop
