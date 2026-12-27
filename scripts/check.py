"""Comprobaciones locales. No publica, descarga, ni declara titularidad."""
import argparse
import json
import re
from urllib.parse import urlsplit
from datetime import datetime
from pathlib import Path
from jsonschema import Draft202012Validator, FormatChecker

ROOT = Path(__file__).resolve().parents[1]

def require(ok, message):
    if not ok:
        raise ValueError(message)

def load(path):
    def unique(pairs):
        require(len(dict(pairs)) == len(pairs), "Clave JSON repetida")
        return dict(pairs)
    def invalid(_):
        raise ValueError("Número no JSON")
    return json.loads(Path(path).read_text(encoding="utf-8"), object_pairs_hook=unique,
                      parse_constant=invalid)

def validate(kind, data):
    schema = load(ROOT / "contracts" / (kind + ".schema.json"))
    Draft202012Validator.check_schema(schema)
    formats = FormatChecker()
    @formats.checks("uri", raises=ValueError)
    def https(value):
        if not isinstance(value, str):
            return True
        url = urlsplit(value)
        return bool(url.scheme == "https" and url.hostname and url.username is None
                    and not re.search(r"[\s\\]", value) and url.port is None)

    @formats.checks("date-time", raises=ValueError)
    def timestamp(value):
        if not isinstance(value, str):
            return True
        return bool(re.fullmatch(r"\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?(?:Z|[+-]\d\d:\d\d)", value)
                    and datetime.fromisoformat(value).tzinfo)

    @formats.checks("date", raises=ValueError)
    def date_only(value):
        if not isinstance(value, str):
            return True
        return bool(re.fullmatch(r"\d{4}-\d\d-\d\d", value) and datetime.fromisoformat(value))

    Draft202012Validator(schema, format_checker=formats).validate(data)

def by_id(items):
    result = {obj["id"]: obj for obj in items}
    require(len(items) == len(result), "ID repetido")
    return result

def check(doc, release=False, offline=False):
    validate("route", doc)
    r, rev = doc["route"], doc["revision"]
    p, stories, media, rights, src = [by_id(doc[k]) for k in
                                      ("places", "stories", "media", "rights", "sources")]
    stops = by_id(r["stops"])
    content = [r, *p.values(), *stories.values(), *media.values(), *r["events"], *r["legs"]]
    by_id([*content, *stops.values(), *rights.values(), *src.values()])
    require(rev["parent"] == (rev["number"] - 1 or None), "Revisión sin padre correcto")
    if doc["status"] == "approved":
        require(rev["verdict"] == "approved" and rev["reviewer"] not in (None, rev["author"])
                and rev["reviewedAt"] and datetime.fromisoformat(rev["reviewedAt"]) >=
                datetime.fromisoformat(rev["at"]), "Revisión independiente pendiente")
    for item in content:
        require(set(item["sourceIds"]) <= src.keys(), "Fuente desconocida")
        require(item["rightsId"] in rights, "Faltan derechos")
    for right in rights.values():
        require(right["evidenceId"] in src, "Falta evidencia")
    for place in p.values():
        key = place["coordinateSourceId"]
        require((place["point"] is None and key is None) or
                (place["point"] is not None and key in place["sourceIds"]), "Procedencia de coordenadas")
    for stop in stops.values():
        require(stop["placeId"] in p and set(stop["storyIds"]) <= stories.keys(), "Parada huérfana")
    for story in stories.values():
        require(set(story["mediaIds"]) <= media.keys(), "Medio desconocido")
    for e in r["events"]:
        require(e["storyId"] in stories and e["mediaId"] in (None, *media)
                and e["stopId"] in (None, *stops), "Hito sin destino válido")
    pairs = set()
    for leg in r["legs"]:
        pair = leg["from"], leg["to"]
        require(set(pair) <= stops.keys() and pair[0] != pair[1] and pair not in pairs,
                "Tramo duplicado o inválido")
        pairs.add(pair)
    if release or offline:
        require(doc["status"] == "approved", "Solo se evalúan aprobados")
        require(all(o["verifiedOn"] for o in content), "Verificación incompleta")
        require(all(o["visibility"] == "catalog" for o in media.values()), "Medio privado")
        need = {"display", "redistribute"} | ({"offline"} if offline else set())
        for right in rights.values():
            require(right["review"] == "cleared" and need <= set(right["uses"])
                    and right["license"] != "UNRESOLVED" and right["licenseUrl"],
                    "Derechos insuficientes")
        require(all(".invalid" not in o[k] for o in src.values() for k in ("url","termsUrl")),
                "Fuente sintética")
        require(all(o["fieldChecked"] for o in r["legs"]), "Tramo pendiente de recorrido")

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("package")
    parser.add_argument("--release", action="store_true", help="Precontrol parcial, sin exportar")
    parser.add_argument("--offline", action="store_true", help="Exige además derechos offline")
    args = parser.parse_args()
    check(load(args.package), args.release, args.offline)
    print("OK · contrato y referencias. No acredita derechos ni autoriza difusión.")
