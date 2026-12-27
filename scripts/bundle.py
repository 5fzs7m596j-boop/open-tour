"""Empaquetado mínimo de módulos ES en un único archivo, con las comprobaciones que un empaquetador haría."""
import re, base64, hashlib, json
from pathlib import Path

DECL=re.compile(r"^(?:export )?(?:async )?(?:function\*?|const|let|class)\s+([\w$]+)",re.M)
IMPORT=re.compile(r"^import \{([^}\n]+)\} from '([^'\n]+)'$",re.M)

def module(path,known):
    text=Path(path).read_text(encoding='utf8')
    lines=[l for l in text.splitlines() if re.match(r'\s*import\b(?!\s*\()',l)]
    imports=IMPORT.findall(text)
    if len(lines)!=len(imports): raise ValueError(f'{path}: solo se admite import {{a,b}} from en una línea')
    if re.search(r'^export (default|\{|\*)',text,re.M): raise ValueError(f'{path}: exportación no admitida')
    for names,target in imports:
        source=(Path(path).parent/target).resolve().relative_to(Path.cwd()).as_posix()
        if source not in known: raise ValueError(f'{path}: {source} debe ir antes en el paquete')
        for name in map(str.strip,names.split(',')):
            if name not in known[source]: raise ValueError(f'{path}: {source} no exporta {name}')
    known[Path(path).as_posix()]=set(re.findall(r"^export (?:async )?(?:function\*?|const|let|class)\s+([\w$]+)",text,re.M))
    return re.sub(r'^export ','',IMPORT.sub('',text),flags=re.M)

def join(paths):
    known,owner,parts={},{},[]
    for path in paths:
        body=module(path,known)
        for name in DECL.findall(body):
            if name in owner: raise ValueError(f'{name} se declara en {owner[name]} y en {path}. En un solo archivo, el segundo pisaría al primero')
            owner[name]=path
        parts.append(body)
    return '\n'.join(parts)

def seal(html):
    """Autoriza por huella solo los scripts incluidos. Cualquier otro queda bloqueado por la CSP."""
    scripts=re.findall(r'<script>(.*?)</script>',html,re.S)
    if html.count('<script')!=len(scripts) or not scripts: raise ValueError('Script inesperado en el HTML')
    hashes=' '.join("'sha256-"+base64.b64encode(hashlib.sha256(s.encode()).digest()).decode()+"'" for s in scripts)
    if html.count('/*SCRIPT-HASHES*/')!=1: raise ValueError('Falta el hueco de la CSP')
    return html.replace('/*SCRIPT-HASHES*/',hashes)

def public(entry):
    """Quita del archivo distribuido los nombres de revisores y las lecturas de campo."""
    entry=json.loads(json.dumps(entry))
    for c in entry['translations'].values():
        for p in c['places']: p.pop('field',None)
        for l in c.get('legs',[]): l.pop('by',None)
        for x in c['contexts']: x.pop('review',None)
    return entry

def lock(entries,path='content/pilots/lock.json'):
    """Un cambio de contenido sin subir la revisión rompería copias guardadas. Aquí se detiene."""
    file=Path(path); old=json.loads(file.read_text()) if file.exists() else {}; new={}
    for e in entries:
        for locale,c in e['translations'].items():
            if locale!=e['meta']['defaultLocale']: continue # una traducción no cambia los planes guardados
            key=e['meta']['key']+'/'+locale; sha=hashlib.sha256(json.dumps({k:v for k,v in c.items() if k!='revision'},sort_keys=True,ensure_ascii=False).encode()).hexdigest()
            was=old.get(key)
            if was and (c['revision']<was['revision'] or c['revision']==was['revision'] and sha!=was['sha256']):
                raise ValueError(f"{key}: el contenido ha cambiado. Sube revision por encima de {was['revision']} en places.json")
            new[key]=dict(revision=c['revision'],sha256=sha)
    if new!=old: file.write_text(json.dumps(new,indent=2)+'\n')
