"""Qué impide publicar cada tour. Sale con error mientras quede algo. No sustituye la decisión de publicar."""
import sys
from atlas import assemble

def blockers(entry):
    result={}
    for locale,c in entry['translations'].items():
        places={p['id']:p for p in c['places']}; legs={(l['from'],l['to']) for l in c.get('legs',[])}
        for route in c['collections']:
            ids=route['placeIds']; rows=[]
            for i in ids:
                if not places[i].get('field'): rows.append(f"{places[i]['name']}: sin comprobar en calle")
            rows+=[f"{places[a]['name']} → {places[b]['name']}: tramo sin comprobar" for a,b in zip(ids,ids[1:]) if (a,b) not in legs]
            texts=[x for x in c['contexts'] if set(x['placeIds'])&set(ids)]
            waiting=sum(x['status']!='approved' for x in texts)
            if waiting: rows.append(f'{waiting} de {len(texts)} textos sin aprobar ni derechos aclarados')
            result[f"{entry['meta']['key']}/{locale}/{route['id']}"]=rows
    return result

if __name__=='__main__':
    total=0
    for e in assemble('content/pilots'):
        for route,rows in blockers(e).items():
            total+=len(rows); print(('BLOQUEADO  ' if rows else 'LISTO      ')+route); [print('  -',r) for r in rows]
    sys.exit(bool(total))
