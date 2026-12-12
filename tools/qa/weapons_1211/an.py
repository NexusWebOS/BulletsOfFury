import json
d=json.load(open('walk.json'))
for pk in ['axel','decker','maverick','freezer','juggernaut','yuri','lizzie','falva','cole']:
  for w in range(9):
    row=[d[f'{pk}|{w}|{lv}'] for lv in range(1,7)]
    same=[lv for lv in range(2,6) if row[lv-1]['all']==row[lv-2]['all'] and row[lv-1]['cad']==row[lv-2]['cad']]
    emp=[lv for lv in range(1,6) if not row[lv-1]['all'].replace(' # ','').strip()]
    l6=row[5]['all']!=row[4]['all']
    errs={r['err'] for r in row if r['err']}
    print(f"{pk:10} w{w} same-as-prev:{same} empty:{emp} wl:{[r['wl'] for r in row]} L6differs:{l6} icons:{[r['icon'] for r in row[:5]]} names:{set(r['name'] for r in row)} err:{errs}")
