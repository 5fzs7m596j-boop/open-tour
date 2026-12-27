"""Navegar a pie con posición, calles y rutas simuladas: del permiso a la llegada, y lo que pasa cuando algo falla."""
import json, os
from pathlib import Path
from urllib.parse import unquote
from playwright.sync_api import sync_playwright
from publico_sitio import HOST, PNG, files
A=[-4.118131,40.947847]
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv('BROWSER_PATH') or None);shots=os.getenv('SHOTS')
    def new(width=390,allow=True,**k):
        x=b.new_context(viewport=dict(width=width,height=844),has_touch=width<500,permissions=['geolocation'] if allow else [],geolocation=dict(longitude=-4.1150,latitude=40.9470,accuracy=12),**k);asked=[];errors=[];mode=dict(ok=True)
        def serve(r):
            u=r.request.url
            if u.startswith(HOST): return files(r,u)
            if 'tile.openstreetmap' in u: return r.fulfill(body=PNG,content_type='image/png')
            if u.startswith('https://routing.openstreetmap.de/routed-foot/'):
                asked.append(u)
                if not mode['ok']: return r.fulfill(status=503,body='',headers={'Access-Control-Allow-Origin':'*'})
                a,c=[[float(n) for n in q.split(',')] for q in unquote(u).split('/foot/')[1].split('?')[0].split(';')];m=[c[0],a[1]]
                return r.fulfill(json=dict(code='Ok',routes=[dict(distance=400,duration=320,geometry=dict(coordinates=[a,m,c]),legs=[dict(steps=[dict(maneuver=dict(type='depart'),name='Calle <b>Uno',distance=290),dict(maneuver=dict(type='turn',modifier='right'),name='Calle Dos',distance=110),dict(maneuver=dict(type='arrive'),name='',distance=0)])])]),headers={'Access-Control-Allow-Origin':'*'})
            errors.append(u);r.abort()
        x.route('**/*',serve);p=x.new_page();p.set_default_timeout(5000);p.on('pageerror',lambda e:errors.append(str(e)));p.goto(HOST+'#/segovia/paseo-alcazar/azoguejo');p.locator('#walk h1').wait_for();return x,p,asked,errors,mode
    op=lambda p,n:p.locator(f'[data-op={n}]:visible').first.click();bar=lambda p,s:p.locator('#nav',has_text=s).wait_for();at=lambda x,lon,lat,acc=12:x.set_geolocation(dict(longitude=lon,latitude=lat,accuracy=acc))
    for width in (360,390,1280):
        x,p,asked,errors,mode=new(width);assert not p.locator('.me').count();p.click('#loc');bar(p,'en línea recta');assert p.locator('.me').count()==1 and not asked,'la posición no sale hasta pedir ruta'
        op(p,'route');assert 'FOSSGIS' in p.inner_text('dialog') and not asked;op(p,'routeyes');bar(p,'Calle Dos');assert len(asked)==1 and p.locator('path[stroke="#1d4e9e"]').count()==1
        if shots:p.wait_for_timeout(300);p.screenshot(path=f'{shots}/9-ruta-{width}.png')
        op(p,'steps');assert p.locator('.steps li').count()==3 and p.locator('.steps b').count()==0 and 'Calle <b>Uno' in p.inner_text('.steps');p.keyboard.press('Escape')
        boxes=p.evaluate("[...document.querySelectorAll('#nav button')].every(e=>{const r=e.getBoundingClientRect();return r.height>=44&&r.left>=0&&r.right<=innerWidth})");assert boxes;assert p.evaluate('document.documentElement.scrollWidth')<=width
        at(x,A[0]+.00005,A[1]);bar(p,'Has llegado');p.locator('#nav [data-op=visit]').click();p.locator('#walk h1',has_text='Postigo').wait_for();bar(p,'Postigo del Consuelo');p.wait_for_timeout(1300);assert len(asked)==2,'la ruta pasa a la siguiente parada'
        p.locator('#nav [data-op=stopnav]').click();assert not p.locator('.me').count() and not p.locator('#nav').is_visible();n=len(asked);at(x,-4.119,40.9485);p.wait_for_timeout(400);assert not p.locator('.me').count() and len(asked)==n
        assert p.evaluate("Object.values(localStorage).concat(Object.values(sessionStorage)).join('').includes('-4.11')")is False,'la posición no se guarda';assert not errors,errors;x.close()
    print('V01 permiso, distancia, ruta con consentimiento, indicaciones, llegada, siguiente parada y parar',flush=True)
    x,p,asked,errors,mode=new();mode['ok']=False;p.locator('[data-op=goto]').click();p.locator('dialog [data-op=routeyes]').click();p.locator('#notice',has_text='No se ha podido trazar').wait_for();assert p.locator('#nav [data-op=route]').inner_text()=='Ruta a pie';mode['ok']=True;p.locator('#nav [data-op=route]').click();bar(p,'Calle Dos')
    at(x,-3.7,40.41);bar(p,'aparece cuando estés en la ciudad');assert not p.locator('.me').count();p.click('#home');p.locator('.dest').first.wait_for();assert not p.locator('#nav').is_visible();assert not errors,errors;x.close();print('V02 servicio caído, reintento, persona lejos de la ciudad y salida',flush=True)
    x,p,asked,errors,mode=new(allow=False);p.click('#loc');p.locator('#notice',has_text='No hay permiso').wait_for();assert p.get_attribute('#loc','aria-pressed')=='false' and p.locator('a.way').first.is_visible();x.close();print('V03 permiso denegado, con salida a Google Maps',flush=True)
print('PASS')
