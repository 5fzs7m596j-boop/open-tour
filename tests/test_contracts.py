import unittest
from jsonschema.exceptions import ValidationError
from scripts.check import check, validate, load, ROOT

def fixture(name):
    return load(ROOT / "fixtures" / (name + ".json"))

class Contracts(unittest.TestCase):
    def setUp(self):
        self.d = fixture("bruma")
        self.r = self.d["route"]
    def rejects(self, **kw):
        with self.assertRaises((ValueError, ValidationError)):
            check(self.d, **kw)
    def reviewed(self):
        self.d.update(status="approved")
        self.d["revision"].update(verdict="approved", reviewer="editor", reviewedAt="2026-12-01T11:00:00Z")
        for obj in [self.r, *self.r["events"], *self.d["stories"], *self.d["places"]]:
            obj.update(verifiedOn="2026-12-01")
        self.d["sources"][0].update(url="https://example.org/demo", termsUrl="https://example.org/terms")
        self.d["rights"][0].update(license="TEST", licenseUrl="https://example.org/demo",
                                   review="cleared", uses=["display","redistribute"])
    def test_both_packages(self):
        check(self.d)
        check(fixture("tinta"))
    def test_reverse_preserves_ids(self):
        self.r["stops"].reverse()
        check(self.d)
        self.assertEqual(self.r["events"][0]["stopId"],self.r["stops"][-1]["id"])
    def test_draft_blocked(self):
        self.rejects(release=True)
    def test_private_data(self):
        self.d["gps"] = [0,0]
        self.rejects()
    def test_bad_point(self):
        self.d["places"][0]["point"] = [0,150]
        self.rejects()
    def test_no_coordinate_provenance(self):
        self.d["places"][0]["coordinateSourceId"] = None
        self.rejects()
    def test_orphan(self):
        self.r["stops"][0]["storyIds"] = ["missing"]
        self.rejects()
    def test_duplicate(self):
        self.r["stops"][1]["id"] = self.r["stops"][0]["id"]
        self.rejects()
    def test_no_source(self):
        self.d["stories"][0]["sourceIds"] = ["missing"]
        self.rejects()
    def test_unknown_illustration(self):
        self.r["events"][0]["mediaId"] = "missing"
        self.rejects()
    def test_history(self):
        self.d["revision"]["number"] = 3
        self.rejects()
    def test_self_review(self):
        self.reviewed()
        self.d["revision"]["reviewer"] = "taller"
        self.rejects(release=True)
    def test_rights_pending(self):
        self.reviewed()
        self.d["rights"][0]["review"] = "pending"
        self.rejects(release=True)
    def test_offline_separate(self):
        self.reviewed()
        check(self.d, release=True)
        self.rejects(offline=True)
        self.d["rights"][0]["uses"].append("offline")
        check(self.d, offline=True)
    def test_private_asset(self):
        self.reviewed()
        self.d["media"].append(dict(id="pic",visibility="private",assetSha256="a"*64,
            alt="Demo", mime="image/webp", sourceIds=["fuente"],rightsId="pendiente",verifiedOn="2026-12-01"))
        check(self.d)
        self.rejects(release=True)
    def test_foot_leg(self):
        self.r["legs"] = [dict(id="leg",sourceIds=["fuente"],rightsId="pendiente",verifiedOn=None,
            engine="fixture",profile="foot-walking",graphDate="2026-11-30",meters=80,seconds=75,
            steps=["Ejemplo"],line={"type":"LineString","coordinates":[[0.01,0.02],[0.011,0.0205]]},
            fieldChecked=False,**{"from":"s-p1","to":"s-p2"})]
        check(self.d)
        self.r["legs"][0]["to"]="s-p1"
        self.rejects()
    def test_proposal(self):
        q = fixture("proposal")
        validate("proposal", q)
        q["confirmedRights"] = False
        with self.assertRaises(ValidationError):
            validate("proposal",q)
    def test_snapshot_without_token(self):
        snap = fixture("session")
        validate("session",snap)
        with self.assertRaises(ValidationError):
            validate("session",{**snap,"token":"placeholder"})
    def test_commands(self):
        for op in ("advance","repeat","show","close","hide"):
            cmd = dict(op=op,commandId="cmd",expectedSeq=0)
            if op in ("advance","show"):
                cmd.update(stopId="s-p1")
            if op == "show":
                cmd.update(resourceId="pic")
            validate("command",cmd)
            with self.assertRaises(ValidationError):
                validate("command",{**cmd,"role":"guide"})
    def test_bad_date(self):
        self.d["sources"][0]["accessedOn"] = "2026-02-31"
        self.rejects()
    def test_credentials_in_uri(self):
        self.d["sources"][0]["url"] = "https://demo@example.invalid/foo"
        self.rejects()
    def test_zone_required(self):
        self.d["revision"]["at"] = "2026-12-01T10:00:00"
        self.rejects()
