"""Sirve publico/ en las pruebas de navegador, colgado de una subcarpeta como hace GitHub Pages."""
import base64
from pathlib import Path
PNG=base64.b64decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==')
ROOT=Path('publico');HOST='https://paseo.example/tour/'
KIND={'.html':'text/html','.json':'application/json','.jpg':'image/jpeg','.md':'text/markdown','.txt':'text/plain','.woff2':'font/woff2','.png':'image/png','.svg':'image/svg+xml','.webmanifest':'application/manifest+json'}
def files(route,u,down=lambda u:False):
    if down(u): return route.abort()
    f=ROOT/u[len(HOST):].split('#')[0].split('?')[0]; f=f/'index.html' if f.is_dir() else f
    return route.fulfill(body=f.read_bytes(),content_type=KIND[f.suffix]) if f.exists() else route.fulfill(status=404,body='')
