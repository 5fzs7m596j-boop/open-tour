import unittest
from scripts.check import ROOT, validate, load
from jsonschema.exceptions import ValidationError

class Catalog(unittest.TestCase):
    def test_catalog(self):
        path=ROOT/'fixtures/atlas/bruma/es-ES'
        demo={k:v for name in ('places','editorial','routes') for k,v in load(path/(name+'.json')).items()}
        validate('catalog',demo)
        demo['contexts'][0]['license']=''
        with self.assertRaises(ValidationError):
            validate('catalog',demo)

    def test_plan(self):
        row=dict(state=dict(order=['arco'],visited=[],skipped=[],selected='arco'),expires=100)
        validate('plan',row)
        row['state']['latitude']=1
        with self.assertRaises(ValidationError):
            validate('plan',row)
