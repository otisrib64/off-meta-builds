import csv
import json
import sys
from pathlib import Path
from statistics import correlation, mean
from collections import defaultdict, Counter

root = Path(sys.argv[1])
def load(name: str) -> list[dict]:
    with (root / f'ratings-{name}.csv').open(encoding='utf-8-sig') as stream:
        return list(csv.DictReader(stream))

events = load('events')
current = load('current')
model = sorted(load('modelo'), key=lambda r:int(r['ordem_temporal_nota']))
active = {}
for event in sorted(events,key=lambda r:r['created_at']):
    if event['type'] == 'remove':
        active.pop(event['build_id'],None)
    else:
        active[event['build_id']] = int(event['stars'])
assert active == {r['build_id']:int(r['stars']) for r in current}
assert list(active.items()) == [(r['build_id'],int(r['estrelas_alvo'])) for r in model]
print('eventos, notas',len(events), Counter(active.values()))
for creator in [True,False]:
    rows = [r for r in current if (r['layer'] in ('vinylol','mylon')) == creator]
    print('criador',creator,len(rows),sum(r['stars']=='5' for r in rows))
stats = [r for r in current if r['win_rate']]
print('estatísticas',len(stats),Counter(r['play_sample'] for r in stats if float(r['pick_rate'] or 0)==1 and int(r['play_sample'])<=2))
def values(rows: list[dict],key:str)->list[float]:
    return [float(r[key]) for r in rows]
print('WR Spearman',correlation(values(stats,'win_rate'),values(stats,'stars'),method='ranked'))
print('WR Pearson',correlation(values(stats,'win_rate'),values(stats,'stars')))
rows = [r for r in stats if r['layer']=='statistical']
print('Spearman',len(rows),correlation(values(rows,'pick_rate'),values(rows,'stars'),method='ranked'))
groups = defaultdict(list)
for row in rows:
    groups[row['champion_key'],row['position']].append(row)
def centered(xs: list[float])->list[float]:
    return [(sum(y<x for y in xs)+xs.count(x)/2)/len(xs)-.5 for x in xs]
pairs=[g for g in groups.values() if len(g)>1]
print('intra',len(pairs),sum(map(len,pairs)),correlation(*[[v for g in pairs for v in centered(values(g,k))] for k in ('pick_rate','stars')]))
print('patch',Counter(r['patch'] for r in current))
