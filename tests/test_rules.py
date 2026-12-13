import json
import sys
import types
import unittest
from pathlib import Path
from unittest.mock import patch

stub = types.ModuleType("genlayer")
gl = types.SimpleNamespace(Contract=object, message=types.SimpleNamespace(sender_address="0x"+"1"*40),
                           public=types.SimpleNamespace(write=lambda f:f, view=lambda f:f))
stub.gl, stub.TreeMap = gl, dict
path = next(Path("contracts").glob("*.py"))
c = types.ModuleType("contract")
with patch.dict(sys.modules, genlayer=stub):
    exec(compile(path.read_text(), str(path), "exec"), vars(c))


class Rules(unittest.TestCase):
    def test_validator_rejects_forgery(self):
        class Return:
            calldata = "false"

        def run(fn, validate):
            self.assertFalse(validate(Return()))
            self.assertFalse(validate(None))
            value = fn()
            Return.calldata = value
            self.assertTrue(validate(Return()))
            return value
        gl.vm = types.SimpleNamespace(Return=Return, run_nondet_unsafe=run)
        gl.nondet = types.SimpleNamespace(exec_prompt=lambda *a, **k: self.output)
        c.interpret(["cue"])
    output = {"ops":[["K",1]]}

    def test_counts(self):
        for n in range(1,101):
            self.assertEqual(c.account(2*n,[["D",n],["Y",n]],2*n)["reason"],"OK")
            self.assertEqual(c.account(n,[["F",n]],2*n)["reason"],"OK")

    def test_limits(self):
        for op in [["K",True],["D",0],["X",1]]:
            with self.assertRaises(ValueError):
                c.normalize({"ops":[op]},"")
        self.assertEqual(c.normalize({"ops":[["K",2],["K",1]]},""),[["K",3]])

    def test_mismatch(self):
        for width,target,reason in [(2,1,"UNWORKED"),(1,2,"WRONG_WIDTH")]:
            self.assertEqual(c.account(width,[["K",1]],target)["reason"],reason)

    def test_repair(self):
        w=c.LoopProof()
        w.books={}
        w.begin("a",4,"[3]")
        with patch.object(c,"interpret",side_effect=[[["K",5]],[["K",2],["D",1]]]):
            self.assertEqual(w.row("a",0,"knit five"),"REVISE")
            with self.assertRaisesRegex(ValueError,"STALE"):
                w.row("a",0,"knit five")
            self.assertEqual(w.row("a",1,"knit two then knit two together"),"SEALED")
            with self.assertRaisesRegex(ValueError,"SEALED"):
                w.row("a",2,"knit three")

    def test_owner_and_target_lock(self):
        w=c.LoopProof()
        w.books={}
        w.begin("a",4,"[3]")
        with self.assertRaisesRegex(ValueError,"BAD_OR_USED_NAME"):
            w.begin("a",4,"[4]")
        with patch.object(gl.message,"sender_address","other"), self.assertRaisesRegex(ValueError,"NO_PATTERN"):
            w.row("a",0,"knit four")
        self.assertEqual(json.loads(w.inspect(gl.message.sender_address,"a"))["targets"],[3])
