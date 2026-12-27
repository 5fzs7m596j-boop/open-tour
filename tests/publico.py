"""Edición pública: lo que verá una persona desconocida en su móvil. Alojamiento y teselas simulados."""
import base64, os, sys, json
from pathlib import Path
from playwright.sync_api import sync_playwright
from publico_sitio import HOST, PNG, ROOT, files
SHOT=os.getenv('SHOTS')
text=(ROOT/'index.html').read_text();packs=sorted((ROOT/'ciudades').glob('*.json'))
for word in ('Bruma','Tinta','Texto original privado'): assert word not in text and not any(word in f.read_text() for f in packs),word
assert 'dos-caras' not in text,'los textos no viajan en la portada'
WALKS=(('segovia','paseo-alcazar'),('salzburgo','ocho'),('madrid','de-puerta-a-templo'),('munich','capilla-jardin'))
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv('BROWSER_PATH') or None)
    for width in (360,400,1280):
        x=b.new_context(viewport={'width':width,'height':780},has_touch=width<500);errors=[];tiles=[];other=[];asked=[];broken=[]
        def serve(route):
            u=route.request.url
            if u.startswith(HOST): asked.append(u);return files(route,u,lambda u:broken and '/ciudades/' in u)
            if u.startswith('https://tile.openstreetmap.org/'): tiles.append(u);return route.fulfill(body=PNG,content_type='image/png')
            other.append(u);route.abort()
        x.route('**/*',serve);p=x.new_page();p.set_default_timeout(4000);p.on('pageerror',lambda e:errors.append(str(e)));p.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
        op=lambda n,i=None:p.locator(f'[data-op={n}]'+(f'[data-id="{i}"]' if i else '')+':visible').first.click()
        shot=lambda n:SHOT and p.screenshot(path=f'{SHOT}/{n}-{width}.png')
        clean=lambda:[None for w in ('ficti','Simul','simulad','simulac','Borrador','Personalizar','invitación','Modo guía') if w in p.inner_text('body') and errors.append(w+' visible')]
        p.goto(HOST);clean();shot('1-inicio')
        assert not [u for u in asked if '/ciudades/' in u]
        for city,route in WALKS:
            op('destination',city);p.locator('[data-op=begin]').first.wait_for();clean();shot('2-'+city);op('begin',route);p.wait_for_timeout(150)
            if p.locator('dialog[open]').count(): assert not tiles;shot('3-calles');op('tiles')
            p.wait_for_timeout(300);shot('4-'+city);clean();assert tiles
            for n in range(1,9):
                assert p.locator('a.way').first.get_attribute('href').startswith('https://www.google.com/maps/dir/')
                op('detail');clean();assert p.locator('dialog .source a').count();n==2 and shot('5-'+city);p.keyboard.press('Escape')
                op('visit');assert f'{n} de 8' in p.inner_text('#walk')
            assert 'Paseo terminado' in p.inner_text('#walk');shot('6-'+city)
            p.click('[data-tab=browse]');clean();assert p.locator('#results .item').count()==8;p.click('[data-tab=context]');clean();p.click('#home')
        assert len([u for u in asked if '/ciudades/' in u])==4,'cada ciudad se pide una vez'
        p.goto(HOST+'#/segovia/paseo-alcazar/alcazar');p.reload();p.locator('#walk h1').wait_for();assert 'Alcázar' in p.inner_text('#walk h1')
        p.click('#menu');clean();op('privacy');assert 'IP' in p.inner_text('dialog');shot('7-privacidad');p.locator('dialog [data-op=feedback]').click();p.fill('#fb1','Sí');shot('8-opinion');clean()
        # De una página de lugar al paseo, y sin red con reintento.
        p.click('#close');p.goto(HOST+'munich/frauenkirche/');p.click('a.go');p.locator('#walk h1',has_text='Frauenkirche').wait_for()
        broken.append(1);p.goto(HOST);p.reload();quiet=len(errors);op('destination','madrid');p.locator('#startPage h1',has_text='No se ha podido abrir Madrid').wait_for();del errors[quiet:]
        broken.clear();op('destination','madrid');p.locator('[data-op=begin]').first.wait_for();p.go_back();p.locator('.dest').first.wait_for()
        assert p.evaluate('document.documentElement.scrollWidth')<=width;assert not other,other;assert not errors,errors
        x.close();print('P',width,'cuatro paseos completos, carga por ciudad y reintento, sin simulaciones ni llamadas inesperadas',flush=True)
    x=b.new_context(java_script_enabled=False);p=x.new_page();x.route('**/*',lambda r:files(r,r.request.url));p.goto(HOST);assert p.locator('#startPage a[href="madrid/"]').is_visible();p.click('#startPage a[href="madrid/"]');assert 'Madrid' in p.inner_text('h1');p.wait_for_load_state('networkidle');x.close();print('P sin JavaScript se puede leer y navegar',flush=True)
print('PASS')
