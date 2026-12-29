import sys, tempfile, unittest, json, os
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'scripts'))
from bundle import join, seal, public, lock
class Bundle(unittest.TestCase):
    def setUp(self):
        self.home=os.getcwd();self.tmp=tempfile.TemporaryDirectory();os.chdir(self.tmp.name)
    def tearDown(self): os.chdir(self.home);self.tmp.cleanup()
    def files(self,**k):
        for n,t in k.items(): Path(n+'.mjs').write_text(t)
        return [n+'.mjs' for n in k]
    def test_joins(self):
        out=join(self.files(a='export const x=1\n',b="import {x} from './a.mjs'\nexport function y(){return x}\n"))
        self.assertNotIn('import',out);self.assertNotIn('export',out)
    def test_rejects_silent_breakage(self):
        for k in (dict(a='const x=1\n',b='function x(){}\n'),dict(a='export const x=1\n',b="import {z} from './a.mjs'\n"),
                  dict(b="import {x} from './a.mjs'\n",a='export const x=1\n'),dict(a='export const x=1\n',b="import {x as y} from './a.mjs'\n"),
                  dict(a='export const x=1\n',b="import {\n x} from './a.mjs'\n"),dict(a='export default 1\n')):
            with self.assertRaises(ValueError,msg=str(k)): join(self.files(**k))
    def test_seal(self):
        page='<meta content="script-src /*SCRIPT-HASHES*/"><script>1</script>'
        self.assertRegex(seal(page),r"script-src 'sha256-[A-Za-z0-9+/]{43}='")
        for bad in (page+'<script src="x"></script>',page.replace('/*SCRIPT-HASHES*/',''),'<p>'):
            with self.assertRaises(ValueError): seal(bad)
    def test_lock(self):
        e=lambda rev,t:[dict(meta=dict(key='c',defaultLocale='es'),translations=dict(es=dict(revision=rev,x=t)))]
        lock(e(1,'a'),'l');lock(e(1,'a'),'l')
        for bad in (e(1,'b'),e(0,'a')):
            with self.assertRaises(ValueError): lock(bad,'l')
        lock(e(2,'b'),'l');self.assertEqual(json.loads(Path('l').read_text())['c/es']['revision'],2)
    def test_public_strips_people(self):
        e=dict(translations=dict(es=dict(places=[dict(id='a',field=dict(by='Ana'))],legs=[dict(by='Ana')],contexts=[dict(review=dict(by='Ana'))])))
        self.assertNotIn('Ana',json.dumps(public(e)));self.assertIn('Ana',json.dumps(e))
    def test_content_cannot_rewrite_the_page(self):
        """Un texto que contenga una marca del compilador se queda como texto."""
        import re, shutil, subprocess
        root=Path(self.home)
        for d in ('apps','packages','scripts','contracts','fixtures','content','vendor'): shutil.copytree(root/d,d)
        file=Path('fixtures/atlas/bruma/es-ES/places.json');doc=json.loads(file.read_text());mark='/*QR*/ /*APP*/ /*CSS*/ </script> $&'
        doc['places'][0]['name']=mark;file.write_text(json.dumps(doc))
        subprocess.run([sys.executable,'-B','scripts/build.py'],check=True,capture_output=True)
        page=Path('demo/index.html').read_text()
        self.assertIn(json.dumps(mark).replace('<','\\u003c'),page)
        self.assertNotIn('/*CATALOG*/',page)
        self.assertNotRegex(page,r'<link [^>]+href="/')
        # The policy authorizes exactly the scripts with the final embedded catalogue.
        template,n=re.subn(r"script-src [^;]+;", "script-src /*SCRIPT-HASHES*/;",page)
        self.assertEqual(n,1)
        self.assertEqual(seal(template),page)
