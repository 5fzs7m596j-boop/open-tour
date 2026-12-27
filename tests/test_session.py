"""Oráculo en memoria para el diseño. No incluye transporte, identidad ni almacenamiento."""
import unittest
from datetime import datetime
from scripts.check import load, ROOT, validate

class Room:
    def __init__(self):
        self.snap = load(ROOT / "fixtures/session.json")
        self.seen = {}
    def apply(self, role, cmd, now="2026-12-01T10:00:00Z"):
        validate("command",cmd)
        s = self.snap
        if role != "guide":
            return 403
        if s["state"] == "closed" or datetime.fromisoformat(now)>=datetime.fromisoformat(s["expiresAt"]):
            return 410
        cid = cmd["commandId"]
        if cid in self.seen:
            return 200 if cmd == self.seen[cid] else 409
        if cmd["expectedSeq"] != s["seq"]:
            return 409
        op = cmd["op"]
        if op == "show":
            if (cmd["stopId"],cmd["resourceId"]) != ("s-p1","pic") or s["stopId"] != cmd["stopId"]:
                return 403
            s["resourceId"] = cmd["resourceId"]
        if op == "advance":
            if cmd["stopId"] not in {"s-p1","s-p2","s-p3"}:
                return 422
            s["stopId"] = cmd["stopId"]
        if op in {"hide","advance","close"}:
            s["resourceId"] = None
        if op == "close":
            s.update(state="closed",stopId=None)
        s["seq"] += 1
        self.seen[cid] = cmd.copy()
        validate("session",s)
        return 200

class Session(unittest.TestCase):
    def setUp(self):
        self.room = Room()
        self.show = dict(op="show",commandId="a",expectedSeq=0,stopId="s-p1",resourceId="pic")
    def test_denied(self):
        self.assertEqual(self.room.apply("guest", self.show),403)
        self.assertEqual(self.room.apply("guide", {**self.show,"resourceId":"other"}),403)
        self.assertEqual(self.room.snap["seq"],0)
    def test_expired(self):
        self.assertEqual(self.room.apply("guide",self.show,"2026-12-01T12:00:00Z"),410)
    def test_retry_and_race(self):
        for _ in range(2):
            self.assertEqual(self.room.apply("guide",self.show),200)
        self.assertEqual(self.room.snap["seq"],1)
        self.assertEqual(self.room.apply("guide",{**self.show,"commandId":"b"}),409)
        self.assertEqual(self.room.apply("guide",{**self.show,"expectedSeq":1}),409)
    def test_advance_and_close(self):
        self.assertEqual(self.room.apply("guide", self.show),200)
        self.assertEqual(self.room.apply("guide",dict(op="advance",expectedSeq=1,commandId="b",stopId="s-p2")),200)
        self.assertIsNone(self.room.snap["resourceId"])
        self.assertEqual(self.room.apply("guide",dict(op="close",expectedSeq=2,commandId="c")),200)
        self.assertEqual(self.room.apply("guide",self.show),410)
