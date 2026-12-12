"""Dump which Chronos-copy art paths are registered in XART._src after boot (which owner folders are live)."""
import sys, json
from harness import Game
g = Game(8)
r = g.ev(r"""()=>{const o={};for(const k in XART._src){const p=XART._src[k];if(typeof p!=='string')continue;const m=p.match(/(combat|stage_05\/boss)\/([^/]+)\/(?:[^/]+\/)?([^/?]+)$/);if(!m)continue;(o[m[2]]=o[m[2]]||[]).push([k,m[3]]);}return o;}""")
json.dump(r, open(sys.argv[1], 'w'), indent=0)
g.close()
