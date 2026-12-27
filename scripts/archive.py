"""Lee un ZIP conocido sin extraer ni ejecutar su contenido."""
from pathlib import Path
from hashlib import sha256
import sys, zipfile, re, json, base64, gzip

def verify(condition):
    if not condition:
        raise ValueError("El archivo no coincide con la referencia")

def digest(value):
    return sha256(value).hexdigest()

def inspect(path):
    verify(path.stat().st_size == 501369)
    verify(digest(path.read_bytes()) == "55b7839451ab9e58404d54fdd9e92f15734f2aa61383168eae41898a0c6a8f94")
    with zipfile.ZipFile(path) as z:
        names = set(z.namelist())
        verify(z.testzip() is None and len(z.namelist()) == len(names) == 17)
        sums = {n:h for h,n in (line.split("  ",1) for line in
                z.read("SHA256SUMS.txt").decode().splitlines())}
        verify(set(sums) == names - {"SHA256SUMS.txt"})
        for name,h in sums.items():
            verify(digest(z.read(name)) == h)
        m = json.loads(z.read("manifest.json"))
        verify(m["active_at_snapshot"]["version"] == 17 and not m["combined"]["deployed"])
        verify(m["expiry"] == "2026-12-27T12:00:00+01:00" and len(m["archive_entries"]) == 4)
        for obj in m["archive_entries"]:
            w,h = [z.read(obj["folder"]+"/"+name) for name in ("worker.mjs","index.html")]
            for k,raw in (("worker",w),("html",h)):
                verify(obj[k+"_bytes"] == len(raw) and obj[k+"_sha256"] == digest(raw))
            verify(h == gzip.decompress(base64.b64decode(re.search(rb'"(H4sI[^"]+)"',w)[1])))
            verify(m["expiry"].encode() in w)
            events = [ev for era in json.loads(re.search(rb'const timelineData=(.*?);\n',h)[1])
                      for ev in era["events"]]
            verify(len(events) == 20 and obj["has_leaflet"] == (b"leaflet@" in h))
            if obj["visible_timeline_art"]:
                verify(len({e[4] for e in events}) == 20 and b'timeline-visual' in h)
        print("OK · ZIP, CRC, 16 SHA, manifest, 4 pares Worker/HTML y cronologías")

if __name__ == "__main__":
    inspect(Path(sys.argv[1]))
