"""Hoja de campo.
  python3 -B scripts/field.py                    genera field/index.html
  python3 -B scripts/field.py hoja.json          dice qué falta o qué hay que corregir
  python3 -B scripts/field.py hoja.json --apply  si no falta nada, pasa tramos y lecturas al contenido y sube la revisión"""
import json, math, sys
from pathlib import Path
from atlas import assemble
from check import validate, load, require
from bundle import seal

def cities():
    result=[]
    for entry in assemble('content/pilots'):
        c=entry['translations'][entry['meta']['defaultLocale']]
        places={p['id']:p for p in c['places']}; route=c['collections'][0]; ids=route['placeIds']
        name=next(d['name'] for d in c['destinations'] if d['id']==entry['meta']['key'])
        result.append(dict(key=entry['meta']['key'],name=name,revision=c['revision'],route=route['id'],title=route['title'],
          stops=[dict(id=i,name=places[i]['name'],point=places[i]['point'],access=places[i].get('access',{}).get('note',''),
            pieces=[dict(id=x['id'],title=x['title'],text=x['short']+' '+x['long']) for x in c['contexts'] if i in x['placeIds']]) for i in ids],
          legs=[dict(id=a+'--'+b,title='De '+places[a]['name']+' a '+places[b]['name']) for a,b in zip(ids,ids[1:])]))
    return result

def build():
    app=Path('apps/field/field.js').read_text(encoding='utf8').replace('/*DATA*/',json.dumps(cities(),ensure_ascii=False).replace('<','\\u003c'))
    Path('field').mkdir(exist_ok=True)
    Path('field/index.html').write_text(seal(Path('apps/field/shell.html').read_text(encoding='utf8').replace('/*APP*/',app)),encoding='utf8')

def apart(a,b):
    rad=math.pi/180; x=(b[0]-a[0])*math.cos((a[1]+b[1])/2*rad); return math.hypot(x,b[1]-a[1])*rad*6371000

def apply(sheet,root='content/pilots'):
    require(review(sheet)==([],[]),'La hoja tiene pendientes o correcciones')
    meta=next(m for m in load(Path(root)/'index.json')['packages'] if m['key']==sheet['destination'])
    for locale in meta['locales']:
        base=Path(root)/meta['key']/locale; places=load(base/'places.json'); routes=load(base/'routes.json')
        for p in places['places']:
            r=sheet['stops'].get(p['id'])
            if r: p['field']=dict(on=sheet['date'],by=sheet['reviewer'].strip(),point=[r['reading']['lon'],r['reading']['lat']],accuracy=r['reading']['accuracy'])
        legs={(l['from'],l['to']):l for l in routes.get('legs',[])}
        for key,r in sheet['legs'].items():
            a,b=key.split('--')
            legs[a,b]=dict({'from':a,'to':b},minutes=r['minutes'],steps=r['steps'],stepFree=r['stepfree'],crossing=r['crossing'],directions=r['directions'].strip(),alternative=r.get('alternative','').strip(),checkedOn=sheet['date'],by=sheet['reviewer'].strip())
        routes['legs']=list(legs.values()); places['revision']+=1
        for name,d in (('places',places),('routes',routes)): (base/(name+'.json')).write_text(json.dumps(d,ensure_ascii=False,indent=2)+'\n',encoding='utf8')

def review(sheet):
    """Devuelve (pendiente, a corregir). Vacías las dos, la ruta puede pasar a revisión editorial."""
    validate('field',sheet)
    city=next((c for c in cities() if c['key']==sheet['destination']),None)
    require(city is not None,'Ciudad desconocida')
    require(sheet['route']==city['route'] and sheet['revision']==city['revision'],'La hoja es de otra ruta o de otra edición del contenido')
    require(set(sheet['stops'])=={s['id'] for s in city['stops']} and set(sheet['legs'])=={l['id'] for l in city['legs']},'Paradas o tramos distintos de la ruta')
    todo,fix=[],[]
    if not sheet['reviewer'].strip() or not sheet['date']: todo.append('Falta quién revisa o la fecha')
    asks=dict(place='la ficha corresponde al sitio',seen='se ve lo descrito',safe='se puede parar con seguridad')
    for s in city['stops']:
        r=sheet['stops'][s['id']]
        for k,text in asks.items():
            a=r.get(k,'')
            if a in ('','unsure'): todo.append(f"{s['name']}: confirmar si {text}")
            if a=='no': fix.append(f"{s['name']}: no {text}")
        if 'reading' not in r: todo.append(f"{s['name']}: tomar lectura del punto")
        elif r['reading']['accuracy']>30: todo.append(f"{s['name']}: repetir lectura, precisión de {r['reading']['accuracy']:.0f} m")
        elif apart(s['point'],[r['reading']['lon'],r['reading']['lat']])>60: fix.append(f"{s['name']}: el punto del mapa está a {apart(s['point'],[r['reading']['lon'],r['reading']['lat']]):.0f} m de la lectura")
        for p in s['pieces']:
            a=r.get('pieces',{}).get(p['id'],'')
            if not a: todo.append(f"{s['name']}: revisar «{p['title']}»")
            if a in ('fix','unseen'): fix.append(f"{s['name']}: «{p['title']}» "+('necesita corrección' if a=='fix' else 'no se puede ver'))
    for l in city['legs']:
        r=sheet['legs'][l['id']]
        for k,text in dict(minutes='minutos',steps='escalones').items():
            if r.get(k) is None or k=='minutes' and r[k]<=0: todo.append(f"{l['title']}: faltan {text}")
        for k,text in dict(stepfree='camino sin escalones',crossing='cruces con tráfico',fit='recomendación').items():
            if r.get(k,'') in ('','unsure'): todo.append(f"{l['title']}: falta {text}")
        if not r.get('directions','').strip(): todo.append(f"{l['title']}: faltan indicaciones")
        if r.get('stepfree')=='yes' and not r.get('alternative','').strip(): todo.append(f"{l['title']}: describir el camino sin escalones")
        if r.get('fit')=='no': fix.append(f"{l['title']}: tramo no recomendado")
    return todo,fix

if __name__=='__main__':
    if len(sys.argv)<2:
        build(); print('field/index.html')
    else:
        todo,fix=review(load(sys.argv[1]))
        for title,rows in (('PENDIENTE',todo),('A CORREGIR',fix)):
            print(f'{title} · {len(rows)}'); [print('  -',x) for x in rows]
        print('Lista para revisión editorial y de derechos.' if not todo and not fix else 'Aún no se puede dar por revisada.')
        if '--apply' in sys.argv and not todo and not fix:
            apply(load(sys.argv[1])); print('Contenido actualizado. Ejecuta scripts/build.py y revisa la aplicación.')
        sys.exit(bool(todo or fix))
