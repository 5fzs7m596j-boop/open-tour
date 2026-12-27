import copy, sys, unittest
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'scripts'))
from field import cities, review, apply
from release import blockers
from atlas import assemble
from check import load
import shutil, tempfile
from jsonschema.exceptions import ValidationError
def full():
    c=cities()[0]
    return dict(kind='ot-field',version=1,destination=c['key'],revision=c['revision'],route=c['route'],reviewer='Prueba',date='2027-01-02',
      stops={s['id']:dict(place='yes',seen='yes',safe='yes',reading=dict(lon=s['point'][0],lat=s['point'][1]+.0001,accuracy=8),pieces={p['id']:'ok' for p in s['pieces']},note='') for s in c['stops']},
      legs={l['id']:dict(minutes=4,steps=0,stepfree='yes',crossing='no',fit='yes',directions='Recto',alternative='La misma') for l in c['legs']})
class Field(unittest.TestCase):
    def test_complete(self): self.assertEqual(review(full()),([],[]))
    def test_gaps_and_problems(self):
        s=full();s['stops']['postigo'].pop('reading');s['stops']['mayor']['reading']['accuracy']=80
        s['stops']['mayor']['pieces']['placa']='unseen';s['legs']['azoguejo--postigo'].update(steps=None,fit='no',alternative='')
        todo,fix=review(s);self.assertEqual(len(todo),4,todo);self.assertEqual(len(fix),2,fix)
    def test_rejects_other_edition_and_extra_data(self):
        s=full();s['revision']+=1
        with self.assertRaises(ValueError): review(s)
        s=full();s['stops']['mayor']['phone']='x'
        with self.assertRaises(ValidationError): review(s)
        s=full();del s['legs']['postigo--mayor']
        with self.assertRaises(ValueError): review(s)
    def test_far_reading_is_a_correction(self):
        s=full();s['stops']['mayor']['reading']['lat']+=.002
        todo,fix=review(s);self.assertEqual((len(todo),len(fix)),(0,1));self.assertIn('el punto del mapa',fix[0])
    def test_apply_closes_the_loop(self):
        with tempfile.TemporaryDirectory() as t:
            root=Path(t)/'pilots';shutil.copytree('content/pilots',root)
            before=load(root/'segovia/es-ES/places.json')['revision'];apply(full(),root)
            self.assertEqual(load(root/'segovia/es-ES/places.json')['revision'],before+1)
            legs=load(root/'segovia/es-ES/routes.json')['legs'];self.assertEqual([(l['from'],l['to']) for l in legs],[('azoguejo','postigo'),('postigo','mayor')])
            bad=full();bad['legs']['azoguejo--postigo']['fit']='no'
            with self.assertRaises(ValueError): apply(bad,root)
    def test_release_blocks_until_checked(self):
        e=assemble('content/pilots')[0];rows=blockers(e);self.assertTrue(all(rows.values()))
        for c in e['translations'].values():
            for p in c['places']: p['field']={'on':'2027-01-02'}
            for x in c['contexts']: x['status']='approved'
            c['legs']=[{'from':a,'to':b} for a,b in {tuple(x) for r in c['collections'] for x in zip(r['placeIds'],r['placeIds'][1:])}]
        self.assertFalse(any(blockers(e).values()))
