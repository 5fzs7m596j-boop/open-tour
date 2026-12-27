"""Una persona cualquiera cuenta algo en su idioma y traduce, con buzón y sin él."""
import json, os, shutil, subprocess, sys, tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright
import publico_sitio as S
with tempfile.TemporaryDirectory() as t, sync_playwright() as pw:
    root=Path(t)/'p';shutil.copytree('.',root,ignore=shutil.ignore_patterns('.git','publico','demo','evidence','__pycache__'));r=subprocess.run([sys.executable,'-B','scripts/build.py','--public'],cwd=root,env={**os.environ,'OT_APORTES':'si','OT_SITE':''},capture_output=True,text=True);assert not r.returncode,r.stderr
    b=pw.chromium.launch(executable_path=os.getenv('BROWSER_PATH') or None);closed=S.ROOT
    def new(folder,lang='pl-PL',status=201):
        S.ROOT=folder;x=b.new_context(viewport=dict(width=360,height=760),locale=lang,accept_downloads=True);got=[];errors=[]
        def serve(q):
            u=q.request.url
            if u.endswith('/api/aportar'): got.append(json.loads(q.request.post_data));return q.fulfill(status=status,json={'ok':True})
            if '/api/aportes' in u: return q.fulfill(json={'historias':[dict(id='1',lugar='picos',idioma='ar',titulo='حكاية <b>',texto='نص قصير',fuente='javascript:alert(1)',firma='Noor')]})
            return S.files(q,u) if u.startswith(S.HOST) else q.fulfill(body=S.PNG,content_type='image/png')
        x.route('**/*',serve);p=x.new_page();p.set_default_timeout(5000);p.on('pageerror',lambda e:errors.append(str(e)));return p,got,errors
    p,got,errors=new(root/'publico');p.goto(S.HOST+'en/#/segovia/paseo-alcazar/picos');p.locator('#walk [data-op=contribute]').click();assert p.input_value('#stLang')=='Polish'
    p.locator('[data-op=sendstory]').click();assert p.inner_text('#stStatus')=='Give it a title.';p.fill('#stTitle','Zażółć');p.fill('#stText','Mój dziadek opowiadał.');p.fill('#stSource','http://a.b');p.check('#stOk');p.locator('[data-op=sendstory]').click();assert 'https://' in p.inner_text('#stStatus')
    p.fill('#stSource','');p.fill('#stLang','polski');p.locator('[data-op=sendstory]').click();p.locator('#modalTitle',has_text='Thank you').wait_for();s=got[0];assert (s['idioma'],s['ciudad'],s['lugar'],s['acepta'])==('pl','segovia','picos',True),s
    p.keyboard.press('Escape');p.locator('[data-op=detail]:visible').click();a=p.locator('.people article');assert a.count()==1 and a.locator('h3').get_attribute('lang')=='ar' and a.locator('a,b').count()==0 and '<b>' in a.inner_text()
    assert p.evaluate('document.documentElement.scrollWidth')<=360;assert not errors,errors;print('U01 historia en polaco, avisos, envío y lectura de otra en árabe',flush=True)
    p.goto(S.HOST+'en/traducir/');p.fill('#lang','Basque');p.click('#start');p.locator('textarea').nth(1).fill('Akueduktutik');assert p.locator('textarea').count()==98 and p.locator('textarea').first.get_attribute('lang')=='eu';p.reload();p.fill('#lang','eu');p.click('#start');assert p.locator('textarea').nth(1).input_value()=='Akueduktutik'
    p.click('#go');assert 'ticking' in p.inner_text('#status2');p.check('#ok');p.click('#go');p.locator('#status2',has_text='Thank you').wait_for();assert got[-1]['tipo']=='traduccion' and got[-1]['idioma']=='eu' and got[-1]['textos']=={'city.description':'Akueduktutik'},got[-1];assert not errors,errors;print('U02 traducción a un idioma nuevo, con borrador guardado',flush=True)
    p,got,errors=new(closed,'fr-FR');p.goto(S.HOST);assert p.locator('a.way[lang=fr]').inner_text()=='Voir en français';p.locator('a.way[lang=fr]').click();p.wait_for_url('**/fr/**');p.select_option('#lang','de/');p.wait_for_url('**/de/**');assert p.locator('html').get_attribute('lang')=='de'
    p.locator('.foot [data-op=contribute]').click();p.fill('#stWhere','Segovia, Alcázar');p.fill('#stTitle','Titel');p.fill('#stText','Eine kurze Geschichte');p.check('#stOk');p.locator('[data-op=sendstory]').click();assert not got and p.locator('[data-op=storyshare]').is_visible() and p.input_value('#stText')=='Eine kurze Geschichte'
    p.goto(S.HOST+'de/traducir/');p.fill('#lang','日本語');p.click('#start');p.locator('textarea').first.fill('セゴビア');p.check('#ok')
    with p.expect_download() as d:p.click('#go')
    assert d.value.suggested_filename=='traduccion-segovia-ja.json' and json.loads(Path(d.value.path()).read_text())['textos']=={'city.name':'セゴビア'};assert not errors,errors;print('U03 cambio de idioma, y sin buzón no se pierde nada',flush=True)
    p,got,errors=new(root/'publico');p.goto(S.HOST+'moderar/');assert 'noindex' in p.locator('meta[name=robots]').get_attribute('content')
print('PASS')
