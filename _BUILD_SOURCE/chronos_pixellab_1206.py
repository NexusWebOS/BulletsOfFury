"""PixelLab animation jobs for Stage 5 Chronos (CA1205), December 6, 2026.

    python _BUILD_SOURCE/chronos_pixellab_1206.py animate <name> <first.png> "<action>" <frames> [--last <png>] [--seed N]

Uses the repo's own PixelLab MCP client (credentials stay in the Codex config). Every job's
request, job id and returned frames are kept under _ART_SOURCES/chronos_pixellab_1206/<name>/
so the art is reproducible and reviewable; nothing here touches the runtime.
"""
import base64, json, sys, time, urllib.error
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from pixellab_mcp import PixelLab, unpack

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / '_ART_SOURCES' / 'chronos_pixellab_1206'


def data_url(path):
    return 'data:image/png;base64,' + base64.b64encode(Path(path).read_bytes()).decode()


def text_of(result):
    return '\n'.join(c.get('text', '') for c in result.get('content', []) if c.get('type') == 'text')


def download(c, url):
    import urllib.request
    h = {k: v for k, v in c.headers.items() if k.lower() in ('authorization',) or k.lower().startswith('x-')}
    for attempt in range(30):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=h), timeout=60) as r:
                return r.read()
        except urllib.error.HTTPError as e:
            if e.code in (423, 429, 503): time.sleep(4); continue
            raise
    raise SystemExit('download never became ready: ' + url)


def fetch(c, job, d):
    """Poll get_image until done, then save every returned frame (index 0 is the input frame)."""
    import urllib.error  # noqa: F401  (used by download)
    for _ in range(90):
        g = c.call('get_image', {'job_id': job})
        sc = g.get('structuredContent') or {}
        st = str(sc.get('status', '')).lower()
        if st == 'completed':
            urls = sc.get('download_urls') or [sc.get('download_url')]
            for i, u in enumerate(urls): (d / f'frame_{i:02d}.png').write_bytes(download(c, u))
            (d / 'result.json').write_text(json.dumps({k: v for k, v in sc.items() if k != 'download_urls'}, indent=1))
            print('frames', len(urls), 'charged', sc.get('charged_generations'), flush=True); return d
        if st in ('failed', 'error', 'cancelled'):
            (d / 'result.json').write_text(json.dumps(sc, indent=1)); raise SystemExit('job ' + st)
        time.sleep(8)
    raise SystemExit('timed out waiting for ' + str(job))


def animate(name, first, action, frames, last=None, seed=None):
    d = OUT / name; d.mkdir(parents=True, exist_ok=True)
    args = {'action': action, 'frame_count': int(frames), 'first_frame_url': data_url(first)}
    if last: args['last_frame_url'] = data_url(last)
    if seed is not None: args['seed'] = int(seed)
    c = PixelLab()
    r = c.call('animate_image', args)
    info = text_of(r); (d / 'request.json').write_text(json.dumps({k: (v if not str(v).startswith('data:') else '<png>') for k, v in args.items()}, indent=1))
    (d / 'submit.txt').write_text(info)
    sc = r.get('structuredContent') or {}
    job = sc.get('job_id') or next((w.strip('`.,') for w in info.split() if len(w) >= 30 and w.count('-') == 4), None)
    print('job', job, flush=True)
    (d / 'job.txt').write_text(str(job))
    return fetch(c, job, d)


if __name__ == '__main__':
    a = sys.argv[1:]
    if a[0] == 'animate':
        last = a[a.index('--last') + 1] if '--last' in a else None
        seed = a[a.index('--seed') + 1] if '--seed' in a else None
        animate(a[1], a[2], a[3], a[4], last, seed)
    elif a[0] == 'fetch':  # fetch <name> <job_id>
        d = OUT / a[1]; d.mkdir(parents=True, exist_ok=True); fetch(PixelLab(), a[2], d)
