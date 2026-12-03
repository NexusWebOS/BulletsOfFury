"""Bake the native 2x crate frames and both glow widths for every stage."""

import base64
import http.server
import json
from pathlib import Path

from playwright.sync_api import sync_playwright

from shoot import serve


ROOT = Path(__file__).resolve().parents[1]
SAVE = ROOT / 'assets/game/shared/combat/crate_glow_1202'


def main():
    http.server.ThreadingHTTPServer.request_queue_size = 128
    port, stop = serve(ROOT)
    SAVE.mkdir(parents=True, exist_ok=True)
    manifest = {}
    try:
        with sync_playwright() as playwright:
            browser = playwright.chromium.launch(channel='msedge')
            page = browser.new_page()
            page.goto(f'http://127.0.0.1:{port}/index.html?quality=high', wait_until='load', timeout=120_000)
            page.wait_for_function('window.__bofFrames > 4 && SS === 2 && XART.rdy("nba_boxpill")')
            for stage in range(1, 10):
                data = page.evaluate('''stage => {
                  const im=XART.get('nba_boxpill'),frames=[];
                  for(const blur of [7,17])for(let f=0;f<4;f++){
                    const cell=BOFX.boxpill['box_'+stage+'_'+f];
                    const k=PICKUP_BOX/Math.max(cell[2],cell[3]);
                    frames.push(lateSpriteBake(im,cell,Math.round(cell[2]*k),Math.round(cell[3]*k),
                      crateShadowColor(stage),blur,'none',false));
                  }
                  const stride=Math.max(...frames.map(im=>Math.max(im.width,im.height)))+4;
                  const sheet=document.createElement('canvas');sheet.width=stride*4;sheet.height=stride*2;
                  const g=sheet.getContext('2d');g.imageSmoothingEnabled=false;
                  const cells=frames.map((im,f)=>{
                    const x=f%4*stride+2,y=Math.floor(f/4)*stride+2;
                    g.drawImage(im,x,y);
                    return [x,y,im.width,im.height,im._latePad];
                  });
                  return {cells,png:sheet.toDataURL('image/png').split(',')[1]};
                }''', stage)
                path = SAVE / f'stage_{stage}.png'
                path.write_bytes(base64.b64decode(data['png']))
                manifest[stage] = dict(key=f'crate_glow_{stage}_1202', path=path.relative_to(ROOT).as_posix(), cells=data['cells'])
    finally:
        stop()
    registry = json.dumps(manifest, separators=(',', ':'))
    (ROOT / 'assets/crate_glow_pages_1202.js').write_text(
        '"use strict";\nconst BOF_CRATE_PLATES=' + registry + ';\n'
        'for(const {key,path} of Object.values(BOF_CRATE_PLATES))XART._src[key]=path;\n',
        encoding='utf-8', newline='\n',
    )
    print('Exported 72 crate glow frames at the native 2x resolution.')


if __name__ == '__main__':
    main()
