"""Summarise Stage 6-9 audit runs (audit.py output) into analysis.json + a console table.

    python tools/qa/stages_1206/analyse.py D:/BOF-work/stages_1206/run
"""
import json, sys, statistics as S
from pathlib import Path
from collections import Counter, defaultdict
D = Path(sys.argv[1]); out = {}
def runs(xs, pred):
    best = cur = 0; spans = []
    for x in xs:
        if pred(x): cur += 1
        else:
            if cur: spans.append(cur)
            cur = 0
    if cur: spans.append(cur)
    return spans
for f in sorted(D.glob('*.json')):
    if f.name.endswith('.err.json') or f.name == 'analysis.json': continue
    d = json.loads(f.read_text()); sec = d['sec']; name = d['case']
    modes = Counter(s['mode'] for s in sec)
    wsec = [s for s in sec if s['mode'] == 'waves']
    dead = runs(sec, lambda s: s['mode'] == 'waves' and s['nE'] < .3 and s['nB'] < .5)
    frozen_dead = runs(sec, lambda s: s['mode'] == 'waves' and s['froze'] and s['nE'] < .3)
    hits_by_mode = Counter(h['mode'] if not h['mode'].startswith('cine') else 'cine' for h in d['hitLog'])
    causes = Counter(h['c'].split('@')[0][:60] for h in d['hitLog'])
    def per_min(mode):
        n = sum(1 for s in sec if s['mode'] == mode); return round(hits_by_mode.get(mode, 0) / (n / 60), 2) if n >= 20 else None
    # enemies
    E = d['enemies']; by = defaultdict(list)
    for e in E: by[e['type']].append(e)
    types = {}
    for t, L in by.items():
        on = [e for e in L if e['on'] > 0.5]
        if not on: types[t] = dict(n=len(L), neverOnScreen=len(L)); continue
        types[t] = dict(n=len(L), onMed=round(S.median(e['on'] for e in on), 1), onMax=max(e['on'] for e in on),
                        killed=sum(e['how'] == 'killed' for e in on), left=sum(e['how'] in ('gone', 'removed') for e in on), alive=sum(e['how'] == 'alive-at-end' for e in on),
                        parked=sum(e['stillMax'] >= 4 for e in on), parkedMax=max(e['stillMax'] for e in on),
                        silent=sum(e['shots'] == 0 and e['on'] >= 4 for e in on), quietMax=max(e['quietOnMax'] for e in on),
                        shots=sum(e['shots'] for e in on), linger20=sum(e['on'] >= 20 for e in on), neverOnScreen=len(L) - len(on))
    stall = [dict(type=e['type'], on=e['on'], stillMax=e['stillMax'], quiet=e['quietOnMax'], shots=e['shots'], how=e['how'], spawn=e['spawn'])
             for e in E if e['on'] >= 20 or (e['stillMax'] >= 6) or (e['quietOnMax'] >= 10 and e['on'] >= 10)]
    encs = [dict(role=x['role'], kind=x['label'], spawn=x['spawn'], end=x['end'], how=x['how'], ttk=round(x['end'] - x['spawn'], 1) if x['end'] else None,
                 maxhp=x['maxhp'], hpEnd=x['hpEnd'], untouchMax=x['untouchMax'], untouchSum=x['untouchSum'], offscreen=x['offscreen']) for x in d['encs']]
    fired = [s['fired'] for s in wsec]
    out[name] = dict(seconds=d['t'], done=d['done'], modes=dict(modes), hits=d['hits'], hitsByMode=dict(hits_by_mode),
                     perMin=dict(waves=per_min('waves'), mini=per_min('mini'), boss=per_min('boss')), causes=causes.most_common(8),
                     shotsPerSec=round(d['shots'] / max(1, len(sec)), 2), wavesFirePerSec=round(sum(fired) / max(1, len(fired)), 2),
                     peakRounds=max((s['nBmax'] for s in sec), default=0), peakEnemies=max((s['nEmax'] for s in sec), default=0),
                     aimed=d['aimedShare'], speed=d['speed'], deadAir=dict(total=sum(dead), longest=max(dead, default=0), spans=[x for x in dead if x >= 5]),
                     frozenEmpty=dict(total=sum(frozen_dead), longest=max(frozen_dead, default=0)), encs=encs, types=types,
                     stall=sorted(stall, key=lambda x: -x['on'])[:25], errors=d.get('pageErrors', [])[:8] + d.get('err', [])[:4], events=d['events'])
(D / 'analysis.json').write_text(json.dumps(out, indent=1))
for k, v in out.items():
    print(f"{k:22} {v['seconds']:6.0f}s done={v['done']} hits={v['hits']} perMin={v['perMin']} fire/s={v['wavesFirePerSec']} deadAir={v['deadAir']['total']}s(max {v['deadAir']['longest']}) stalls={len(v['stall'])} errs={len(v['errors'])}")
    for e in v['encs']: print('    ', e)
