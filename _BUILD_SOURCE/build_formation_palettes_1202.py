"""Export exact pixels from the existing native formation palette routine."""

import base64
import http.server
from pathlib import Path

from playwright.sync_api import sync_playwright

from shoot import serve


ROOT = Path(__file__).resolve().parents[1]


def main():
    http.server.ThreadingHTTPServer.request_queue_size = 128
    port, stop = serve(ROOT)
    try:
        with sync_playwright() as playwright:
            browser = playwright.chromium.launch(channel='msedge')
            page = browser.new_page()
            page.goto(f'http://127.0.0.1:{port}/index.html', wait_until='load', timeout=120_000)
            page.wait_for_function('typeof fbp13Raster === "function" && window.__bofFrames > 4')
            catalog = page.evaluate('[...FBP13.keys]')
            for key, stage in catalog:
                output = page.evaluate('''async ([key, stage]) => {
                  const fallback=VP12_ART[stage],model=AM13_ART['flight_variant_'+stage];
                  const files={[fallback.key]:fallback.path,[fallback.rollKey]:fallback.rollPath,
                    [model.heading.key]:model.heading.path,[model.roll.key]:model.roll.path};
                  const original=new Image();original.src=files[key];await original.decode();
                  const image=fbp13Raster(original,stage);
                  if(image.width%2 || image.height%2)throw Error('Odd source dimensions: '+key);
                  return {path:fbp13PreparedPath(key,stage),png:image.toDataURL('image/png').split(',')[1]};
                }''', [key, stage])
                destination = ROOT / output['path']
                destination.parent.mkdir(parents=True, exist_ok=True)
                destination.write_bytes(base64.b64decode(output['png']))
            print(f'Exported {len(catalog)} native heading and roll sheets.')
    finally:
        stop()


if __name__ == '__main__':
    main()
