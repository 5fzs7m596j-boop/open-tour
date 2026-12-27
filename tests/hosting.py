"""The demo folder as a static host would serve it: demo/_headers applied to every answer. Tiles are simulated."""
import base64, os
from functools import partial
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread
from pathlib import Path
from playwright.sync_api import sync_playwright
PNG=base64.b64decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==')
def rules(text):
    """Only what the file uses today: one block for every path. Anything else must stop the test."""
    lines=[l for l in text.splitlines() if l.strip()];assert lines[0]=='/*' and all(l.startswith('  ') and ': ' in l for l in lines[1:]),lines
    pairs=[tuple(l.strip().split(': ',1)) for l in lines[1:]];assert len(dict(pairs))==len(pairs);return pairs
HEADERS=rules(Path('demo/_headers').read_text())
class Host(SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
    def end_headers(self):
        for k,v in HEADERS: self.send_header(k,v)
        super().end_headers()
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
    def do_GET(self):
        body=f'<iframe src="{base}"></iframe>'.encode();self.send_response(200);self.send_header('Content-Type','text/html');self.send_header('Content-Length',str(len(body)));self.end_headers();self.wfile.write(body)
def serve(handler):
    s=ThreadingHTTPServer(('127.0.0.1',0),handler);Thread(target=s.serve_forever,daemon=True).start();return f'http://127.0.0.1:{s.server_port}/'
base=serve(partial(Host,directory='demo'));outside=serve(Quiet)
WATCH="window.__csp=[];document.addEventListener('securitypolicyviolation',e=>window.__csp.push(e.violatedDirective+' '+e.blockedURI))"
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv('BROWSER_PATH') or None);errors=[];tiles=[];other=[]
    x=b.new_context(viewport={'width':400,'height':844},permissions=['geolocation'],geolocation={'latitude':40.948,'longitude':-4.118,'accuracy':12});x.add_init_script(WATCH)
    def route(r):
        u=r.request.url
        if u.startswith((base,outside)): return r.continue_()
        if u.startswith('https://tile.openstreetmap.org/'): tiles.append(r.request.headers.get('referer'));return r.fulfill(body=PNG,content_type='image/png')
        other.append(u);r.abort()
    x.route('**/*',route);p=x.new_page();p.set_default_timeout(5000);p.on('pageerror',lambda e:errors.append(str(e)));p.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
    got=p.goto(base).headers
    for k,v in HEADERS: assert got.get(k.lower())==v,(k,got.get(k.lower()))
    assert 'noindex' in got['x-robots-tag'] and p.get_attribute('meta[name=robots]','content')=='noindex, nofollow'
    robots=x.request.get(base+'robots.txt');assert robots.ok and robots.text()=='User-agent: *\nAllow: /\n'
    print('B34 the hosted folder sends its headers and asks search engines to stay out',flush=True)
    op=lambda n,i=None:p.locator(f'[data-op={n}]'+(f'[data-id={i}]' if i else '')).first.click()
    op('destination','segovia');op('begin','agua');p.click('#loc');p.locator('#nav',has_text='Has llegado').wait_for();p.locator('#nav [data-op=stopnav]').click()
    assert not tiles;p.click('#base');op('tiles');p.locator('.leaflet-tile-loaded').first.wait_for();assert tiles and set(tiles)=={base},tiles[:1]
    assert p.evaluate("['camera','microphone'].some(f=>document.featurePolicy.allowsFeature(f))")is False and p.evaluate("document.featurePolicy.allowsFeature('geolocation')")
    p.goto(base+'#/salzburgo');p.reload();op('begin');p.locator('#walk h1').wait_for()
    assert p.evaluate('window.__csp')==[] and not errors and not other,(p.evaluate('window.__csp'),errors,other)
    print('B35 under those headers the walk, one-off location and streets work with no policy violation',flush=True)
    assert p.evaluate("caches.keys().then(k=>k.length)")==0 and p.evaluate("navigator.serviceWorker.getRegistrations().then(r=>r.length)")==0 and x.cookies()==[] and p.evaluate('localStorage.length')==0
    op('visit');keys=p.evaluate('Object.keys(sessionStorage)');assert keys and all(k.startswith('visita:') for k in keys) and '40.948' not in p.evaluate('JSON.stringify(sessionStorage)')
    f=x.new_page();said=[];f.on('console',lambda m:said.append(m.text));f.goto(outside);f.wait_for_timeout(400)
    assert any('frame-ancestors' in s for s in said) and not any(q.locator('#startPage').count() for q in f.frames[1:]),(said,[q.url for q in f.frames])
    print('B36 a visit leaves no cookie, cache or lasting data, no position is stored, and other sites cannot frame it',flush=True)
print('PASS')
