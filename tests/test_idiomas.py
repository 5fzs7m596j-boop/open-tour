import json, re, shutil, sys, tempfile, unittest
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]; sys.path.insert(0,str(ROOT/'scripts'))
import i18n, aportaciones
from test_paginas import build, copy, P, SITE
class Idiomas(unittest.TestCase):
    @classmethod
    def setUpClass(c):
        c.t=tempfile.TemporaryDirectory(); c.root=copy(c.t.name)
        # Un idioma nuevo y una historia en polaco, solo con archivos de datos.
        aportaciones.stories('segovia',[dict(id='20261227120000-0a1b2c3d',fecha='2026-12-27',lugar='azoguejo',idioma='pl',titulo='Zażółć <b>',texto='Mój dziadek opowiadał o tym miejscu.',fuente='https://przyklad.pl/a?b=1&c=2',firma='Ola')],c.root/'content/pilots')
        need=json.loads((c.root/'content/i18n/en.json').read_text())['strings']; aportaciones.translation(dict(ciudad='interfaz',idioma='ar',idiomaEscrito='العربية',firma='Noor',textos=need),ui=c.root/'content/i18n')
        texts=aportaciones.source('segovia'); aportaciones.translation(dict(ciudad='segovia',idioma='ar',firma='Noor',textos=texts),c.root/'content/pilots',c.root/'content/i18n')
        r=build(c.root,OT_NAME='Ana',OT_MAIL='ana@ejemplo.example',OT_SITE=SITE,OT_APORTES='si'); assert not r.returncode,r.stderr; c.out=c.root/'publico'
    @classmethod
    def tearDownClass(c): c.t.cleanup()
    def test_alternates_are_mutual_and_self_referencing(self):
        alt={}
        for f in self.out.rglob('index.html'):
            if 'traducir' in f.parts or 'moderar' in f.parts: continue
            s=f.read_text(); url=re.search(r'rel="canonical" href="([^"]+)"',s)[1]; alt[url]=dict(re.findall(r'hreflang="([\w-]+)" href="(https[^"]+)"',s)); lang=re.search(r'<html lang="([\w-]+)" dir="(\w+)"',s); self.assertEqual(lang[2],'rtl' if lang[1]=='ar' else 'ltr')
            if alt[url]: self.assertEqual(alt[url][lang[1]],url)
        self.assertGreater(sum(map(bool,alt.values())),80)
        for url,a in alt.items():
            for u in a.values(): self.assertEqual(alt[u],a,(url,u))
        self.assertEqual(alt[SITE+'/']['x-default'],SITE+'/en/')
    def test_any_language_is_added_with_data_alone(self):
        self.assertTrue((self.out/'ar/index.html').exists()); self.assertTrue((self.out/'ar/segovia/index.html').exists()); self.assertIn('"name":"العربية"',(self.out/'index.html').read_text()); self.assertIn('segovia',json.loads((self.out/'api/v1/ar/index.json').read_text())['cities'][0]['key'])
        self.assertFalse((self.out/'en/madrid').exists(),'una ciudad a medio traducir no tiene páginas')
    def test_people_keep_their_language_and_cannot_inject(self):
        s=(self.out/'en/segovia/plaza-del-azoguejo/index.html').read_text(); self.assertIn('lang="pl"',s); self.assertIn('Zażółć &lt;b&gt;',s); self.assertIn('rel="ugc nofollow',s); self.assertNotIn('Zażółć <b>',s)
    def test_no_spanish_left_in_translated_pages(self):
        for code in ('en','fr','de','it','pt'):
            s=re.sub(r'<style>.*?</style>|<a [^>]*href="https[^>]*>.*?</a>','',(self.out/f'{code}/segovia/index.html').read_text(),flags=re.S); d=json.loads((ROOT/f'content/i18n/{code}.json').read_text())['strings']
            for es,x in d.items():
                if len(es)>25 and es!=x and '{' not in es: self.assertNotIn(es,s,code)
    def test_stale_or_broken_translations(self):
        with tempfile.TemporaryDirectory() as t:
            root=Path(t)/'pilots'; shutil.copytree(ROOT/'content/pilots',root); f=root/'segovia/es-ES/editorial.json'; d=json.loads(f.read_text()); d['contexts'][0]['long']+=' Cambio.'; f.write_text(json.dumps(d))
            from atlas import assemble
            e=assemble('content/pilots')[0] if False else None
            meta=next(p for p in json.loads((root/'index.json').read_text())['packages'] if p['key']=='segovia'); c={}
            for n in ('places','editorial','routes'): c.update(json.loads((root/f'segovia/es-ES/{n}.json').read_text()))
            out,_,missing=i18n.translated(meta,c,'en',json.loads((root/'segovia/i18n/en.json').read_text())); self.assertEqual(missing,[f"story.{d['contexts'][0]['id']}.long"]); self.assertEqual(out['contexts'][0]['locale'],'es-ES'); self.assertEqual(out['contexts'][0]['short'],c['contexts'][0]['short'])
        with self.assertRaises(ValueError): aportaciones.translation(dict(ciudad='segovia',idioma='pl',textos={'city.name':'<img>'}))
        with self.assertRaises(ValueError): aportaciones.translation(dict(ciudad='segovia',idioma='../x',textos={'city.name':'x'}))
    def test_every_language_has_every_phrase(self):
        need=i18n.interface()
        for f in i18n.UI.glob('*.json'):
            s=json.loads(f.read_text())['strings']; self.assertEqual([k for k in need if k not in s],[],f.name)
