import json, os, re, shutil, subprocess, sys, tempfile, unittest
import xml.etree.ElementTree as X
from html.parser import HTMLParser
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]; sys.path.insert(0,str(ROOT/'scripts'))
from ciudad import review, integrate, export
SITE='https://ejemplo.example/tour'
class P(HTMLParser):
    def __init__(s): super().__init__(); s.links=[]; s.h1=0; s.ld=[]; s.inld=False; s.meta={}; s.canon=None; s.img=[]
    def handle_starttag(s,t,a):
        a=dict(a)
        if t=='a': s.links.append(a.get('href'))
        if t=='h1': s.h1+=1
        if t=='img': s.img.append(a['src'])
        if t=='meta': s.meta[a.get('name') or a.get('property')]=a.get('content')
        if t=='link' and a.get('rel')=='canonical': s.canon=a['href']
        s.inld=t=='script' and a.get('type')=='application/ld+json'
        if t=='script' and not s.inld: raise AssertionError('script en página estática')
    def handle_data(s,d):
        if s.inld: s.ld.append(json.loads(d)); s.inld=False
def build(root,**env):
    return subprocess.run([sys.executable,'-B','scripts/build.py','--public'],cwd=root,capture_output=True,text=True,env={**os.environ,**env})
def copy(t):
    root=Path(t)/'p'; shutil.copytree(ROOT,root,ignore=shutil.ignore_patterns('.git','publico','demo','evidence','__pycache__')); return root
class Paginas(unittest.TestCase):
    @classmethod
    def setUpClass(c):
        c.t=tempfile.TemporaryDirectory(); c.root=copy(c.t.name); r=build(c.root,OT_NAME='Ana Prueba',OT_MAIL='ana@ejemplo.example',OT_SITE=SITE); assert not r.returncode,r.stderr; c.out=c.root/'publico'
        c.pages=[f for f in c.out.rglob('index.html') if f.parent!=c.out and f.parent.name not in ('traducir','moderar')]
        c.homes=[f for f in c.pages if f.parent.parent==c.out and len(f.parent.name)==2]; c.pages=[f for f in c.pages if f not in c.homes]
    @classmethod
    def tearDownClass(c): c.t.cleanup()
    def test_each_page_is_complete_and_every_link_works(self):
        titles,descs=set(),set()
        for f in self.pages:
            p=P(); p.feed(f.read_text()); path=f.parent.relative_to(self.out).as_posix()+'/'
            self.assertEqual((p.h1,p.canon),(1,f'{SITE}/{path}'),path); self.assertIn('index,follow',p.meta['robots']); self.assertLessEqual(len(p.meta['description']),160)
            title=re.search('<title>(.*?)</title>',f.read_text())[1]; self.assertNotIn(title,titles); self.assertNotIn(p.meta['description'],descs); titles.add(title); descs.add(p.meta['description'])
            types=[x['@type'] for x in p.ld[0]['@graph']]; self.assertIn('BreadcrumbList',types)
            for l in p.links+p.img:
                if l.startswith('https://'): continue
                target=(f.parent/l.split('#')[0]).resolve(); self.assertTrue((target/'index.html').exists() if target.is_dir() else target.exists(),(path,l))
            self.assertTrue((f.parent/'index.md').exists()); self.assertNotIn('—',f.read_text())
    def test_sitemap_robots_and_llms_agree(self):
        urls=[u.text for u in X.parse(self.out/'sitemap.xml').iter('{http://www.sitemaps.org/schemas/sitemap/0.9}loc')]
        self.assertEqual(len(urls),len(self.pages)+len(self.homes)+1); self.assertEqual(len(set(urls)),len(urls))
        self.assertIn(f'Sitemap: {SITE}/sitemap.xml',(self.out/'robots.txt').read_text()); self.assertNotIn('noindex',(self.out/'_headers').read_text())
        for u in re.findall(r'\((https://ejemplo[^)]+)\)',(self.out/'llms.txt').read_text()): self.assertTrue((self.out/u[len(SITE)+1:]).exists(),u)
        home=(self.out/'index.html').read_text(); self.assertIn('href="madrid/"',home); self.assertIn('index,follow',home); self.assertNotIn('noindex',home)
    def test_api_matches_content(self):
        i=json.loads((self.out/'api/v1/index.json').read_text())
        for c in i['cities']:
            d=json.loads((self.out/c['data']).read_text()); self.assertEqual(c['places'],len(d['places'])); self.assertTrue(all(s['sources'] for p in d['places'] for s in p['stories']))
    def test_closed_until_configured(self):
        with tempfile.TemporaryDirectory() as t:
            root=copy(t); clean=dict(OT_NAME='',OT_MAIL='',OT_SITE=''); self.assertEqual(build(root,**clean).returncode,0)
            self.assertIn('noindex',(root/'publico/_headers').read_text()); self.assertIn('noindex',(root/'publico/madrid/index.html').read_text()); self.assertFalse((root/'publico/sitemap.xml').exists())
            self.assertIn('Faltan name y mail',build(root,**{**clean,'OT_SITE':SITE}).stderr)
    def test_published_address_cannot_vanish(self):
        with tempfile.TemporaryDirectory() as t:
            root=copy(t); f=root/'content/urls.json'; f.write_text(json.dumps(json.loads(f.read_text())+['madrid/lugar-retirado/'])); self.assertIn('Desaparecen direcciones',build(root).stderr)
    def test_brand_name_changes_everywhere_at_once(self):
        with tempfile.TemporaryDirectory() as t:
            root=copy(t); r=build(root,OT_NOMBRE='Postigo',OT_SITE=''); self.assertEqual(r.returncode,0,r.stderr); out=root/'publico'
            for f in out.rglob('*'):
                if f.suffix in ('.html','.md','.txt','.json','.webmanifest'): self.assertNotIn('Open Tour',f.read_text(),f)
            self.assertIn('Postigo',(out/'madrid/index.html').read_text()); self.assertIn('signos de código',build(root,OT_NOMBRE='<b>').stderr)
class Propuestas(unittest.TestCase):
    def test_round_trip_changes_nothing_but_the_revision(self):
        with tempfile.TemporaryDirectory() as t:
            root=Path(t)/'pilots'; shutil.copytree(ROOT/'content/pilots',root)
            for c in ('segovia','salzburgo','madrid','munich'):
                d=export(c,root); self.assertEqual(review(d)[0],[]); a=json.loads((root/c/'es-ES/places.json').read_text()); e=(root/c/'es-ES/editorial.json').read_text(); n=integrate(d,root)
                b=json.loads((root/c/'es-ES/places.json').read_text()); self.assertEqual(n,a.pop('revision')+1); b.pop('revision'); self.assertEqual(a,b); plain=lambda s:[{k:v for k,v in x.items() if k!='collectionIds'} for x in json.loads(s)['contexts']]; self.assertEqual(plain(e),plain((root/c/'es-ES/editorial.json').read_text()))
    def test_bad_proposals_are_stopped(self):
        d=export('madrid')
        def broken(change):
            x=json.loads(json.dumps(d)); change(x); return ' '.join(review(x)[0])
        self.assertIn('fuentes que no están',broken(lambda x:x['stories'][0].update(sourceIds=['nada'])))
        self.assertIn('25 km',broken(lambda x:x['places'][0].update(latitude=-3.7,longitude=40.4)))
        self.assertIn('raya',broken(lambda x:x['stories'][0].update(long='Uno — dos')))
        self.assertIn('HTML',broken(lambda x:x['stories'][0].update(long='<img src=x>')))
        self.assertIn('leyenda',broken(lambda x:x['stories'][0].update(kind='legend')))
        self.assertIn('Formato',broken(lambda x:x.update(key='../fuera')))
        self.assertIn('Formato',broken(lambda x:x['sources'][0].update(url='javascript:alert(1)')))
        self.assertIn('fecha futura',broken(lambda x:x['sources'][0].update(date='2999-01-01')))
