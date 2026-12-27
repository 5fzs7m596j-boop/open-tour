"""Una sola orden para comprobarlo todo. Termina con error si algo falla.
  python3 -B scripts/verify.py          todo, y guarda evidence/results.txt
  python3 -B scripts/verify.py --fast   sin navegador
"""
import hashlib, platform, subprocess, sys
from pathlib import Path
root=Path(__file__).resolve().parents[1]; py=[sys.executable,'-B']; log=[]; failed=[]
def run(name,cmd):
    r=subprocess.run(cmd,cwd=root,capture_output=True,text=True,timeout=400); text=(r.stdout+r.stderr).strip()
    log.append(f"## {name} · {'bien' if not r.returncode else 'FALLO'}\n"+'\n'.join(text.splitlines()[-60:])); print(log[-1].splitlines()[0],flush=True)
    if r.returncode: failed.append(name); print(text[-2500:])
def prints(): return {str(f):hashlib.sha256((root/f).read_bytes()).hexdigest() for f in map(Path,('demo/index.html','demo/ot-sw.js','demo/_headers','demo/robots.txt','field/index.html')) if (root/f).exists()}
before=prints(); run('compilar',py+['scripts/build.py']); run('edición pública',py+['scripts/build.py','--public']); run('hoja de campo',py+['scripts/field.py'])
if before and prints()!=before: print('Aviso: lo compilado no coincidía con las fuentes. Ya está al día.')
run('contratos y datos',py+['-m','unittest','discover','-s','tests']); run('núcleo',['node','--test',*map(str,sorted((root/'tests').glob('*.test.mjs')))])
if '--fast' not in sys.argv:
    for t in ('ui','pilots','beta','street','field','foundation','online','auditoria','hosting','publico','navegacion','participar','escala'): run('navegador '+t,py+[f'tests/{t}.py'])
    (root/'evidence').mkdir(exist_ok=True); (root/'evidence/results.txt').write_text(f'Python {platform.python_version()}\n'+'\n\n'.join(log)+'\n',encoding='utf8')
print('TODO BIEN' if not failed else 'FALLA: '+', '.join(failed)); sys.exit(bool(failed))
