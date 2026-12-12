import json,re
d=json.load(open('walk.json'))
def strip(s):
    out=[]
    for shot in s.split(' # '):
        bs=[]
        for b in shot.split(';'):
            f=b.split('|')
            if len(f)>4: f[4]='L'
            bs.append('|'.join(f))
        out.append(';'.join(sorted(bs)))
    return ' # '.join(out)
for pk in ['axel','decker','maverick','freezer','juggernaut','yuri','lizzie','falva','cole']:
  for w in range(9):
    row=[d[f'{pk}|{w}|{lv}'] for lv in range(1,6)]
    same=[lv for lv in range(2,6) if strip(row[lv-1]['all'])==strip(row[lv-2]['all']) and row[lv-1]['cad']==row[lv-2]['cad']]
    samenocad=[lv for lv in range(2,6) if strip(row[lv-1]['all'])==strip(row[lv-2]['all'])]
    if same or samenocad: print(pk,w,'identical-to-prev(incl cadence):',same,' projectiles-identical:',samenocad,' cad:',[r['cad'] for r in row])
