from pathlib import Path
from zoneinfo import ZoneInfo
from check import load,validate,require
import i18n

def assemble(pathname='fixtures/atlas'):
    root=Path(pathname)
    pilots=pathname=='content/pilots'
    index=load(root/'index.json')
    validate('atlas',index)
    result=[]
    for field in ('key','namespace'):
        require(len({x[field] for x in index['packages']})==len(index['packages']),"Duplicate destination")
    for meta in index['packages']:
        require(meta["fictional"] != pilots,"Mixed release channels")
        ZoneInfo(meta['zone'])
        require(meta['defaultLocale'] in meta['locales'],"Missing default")
        w,s,e,n=meta['bbox']
        require(s<n and w!=e,"Empty bounds")
        translations={}
        signature=None
        for locale in meta['locales']:
            path=root/meta['key']/locale
            c={}
            for name in ('places','editorial','routes'):
                part=load(path/(name+'.json'))
                require(not c.keys() & part.keys(),"Duplicate data")
                c.update(part)
            validate('catalog',c)
            require(c['locale']==locale and all(x['locale']==locale for x in c['contexts']),"Locale mismatch")
            require(any(d['id']==meta['key'] for d in c['destinations']),"Missing geography")
            ids=[sorted(x['id'] for x in c[k]) for k in ['places','contexts','collections','destinations']]
            require(signature is None or signature==ids,"ID drift across locales")
            signature=ids
            for place in c['places']:
                if place['point'] is not None:
                    lon,lat=place['point']
                    require(s<=lat<=n and (w<=lon<=e if w<e else lon>=w or lon<=e),"Outside bounds")
            for x in c['contexts']:
                require(x['status']=='draft' or pilots and x['status']=='approved' and x.get('review'),"Approved text needs an independent review")
            for l in c.get('legs',[]):
                require({l['from'],l['to']}<={p['id'] for p in c['places']} and l['from']!=l['to'],"Leg without places")
            require(len({(l['from'],l['to']) for l in c.get('legs',[])})==len(c.get('legs',[])),"Duplicate leg")
            if pilots:
                require(all(p.get('geo') and p['point'] for p in c['places']),"Missing geographic provenance")
                require(all(s.get('url') for s in c['sources']),"Source URL missing")
                require(all(x['verifiedOn'] and len(x['sourceIds']) for x in c['contexts']),"Check sources first")
            else:
                require(all(x['kind']!='history' for x in c['contexts']),"Demo accepts fictional drafts only")
            translations[locale]=c
        entry=dict(meta=meta,translations=translations)
        if pilots:
            base=translations[meta['defaultLocale']]; entry['about']={meta['defaultLocale']:dict(description=meta['description'],country=meta['countryName'])}; entry['missing']={meta['defaultLocale']:[]}
            for code,data in i18n.overlays(root,meta['key']).items():
                c,about,missing=i18n.translated(meta,base,code,data)
                validate('catalog',c); translations[code]=c; entry['about'][code]=about; entry['missing'][code]=missing
            meta['locales']=list(translations)
            file=root/meta['key']/'gente.json'; entry['people']=load(file) if file.exists() else []
            validate('gente',entry['people'])
            for x in entry['people']: require(x['lugar'] in {p['id'] for p in base['places']},"Aportación sin lugar")
        result.append(entry)
    return result
