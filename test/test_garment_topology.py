"""
What this is: Unit tests for the garment topology module.
Why it exists: Proves the garment topology contract, prompt rules, and gate checks work.
How to use it: Run python3 -m unittest test/test_garment_topology.py.
Next step: Add a new test case when you add a joint or rule.
"""
import json
import os
import sys
import unittest

HERE = os.path.dirname(os.path.abspath(__file__))
GATES_DIR = os.path.abspath(os.path.join(HERE, "..", "scripts", "gates"))
if GATES_DIR not in sys.path:
    sys.path.insert(0, GATES_DIR)

from garment_topology import (  # noqa: E402
    SCHEMA,
    check_observation,
    compile_prompt,
    validate_contract,
)


def load(n):
    with open(os.path.join(HERE, "fixtures", "garment-topology", n), encoding="utf-8") as fh:
        data = json.load(fh)
    return {k: v for k, v in data.items() if k != "_about"}


CONTRACT = load("yellow-tracksuit-contract.json")
GOOD = load("yellow-tracksuit-good.json")
BAD = load("yellow-tracksuit-bad.json")


class Contract(unittest.TestCase):
    def test_schema_requires_all_joints(self):
        self.assertEqual(set(SCHEMA["required"]), {"shoulder", "elbow", "wrist", "knee"})

    def test_valid_contract(self):
        self.assertEqual(validate_contract(CONTRACT), [])

    def test_missing_joint_fails(self):
        c = dict(CONTRACT)
        del c["knee"]
        self.assertTrue(validate_contract(c))

    def test_bad_value_fails(self):
        c = dict(CONTRACT, elbow="half")
        self.assertTrue(validate_contract(c))

    def test_unknown_joint_fails(self):
        c = dict(CONTRACT, ankle="covered")
        self.assertTrue(validate_contract(c))

    def test_non_object_fails(self):
        self.assertTrue(validate_contract("x"))


class Prompt(unittest.TestCase):
    def test_covered_intact_and_prohibition(self):
        p = compile_prompt(CONTRACT)
        self.assertIn("elbow: covered by intact fabric", p)
        self.assertIn("no openings, cutouts, slits, or exposed joint balls at the knee", p)

    def test_exposed_positive(self):
        self.assertIn("wrist: exposed bare skin", compile_prompt(CONTRACT))

    def test_invalid_contract_raises(self):
        with self.assertRaises(ValueError):
            compile_prompt({"elbow": "covered"})


class Check(unittest.TestCase):
    def test_good_fixture_passes(self):
        self.assertEqual(check_observation(CONTRACT, GOOD), [])

    def test_elbow_knee_openings_rejected(self):
        fails = check_observation(CONTRACT, BAD)
        self.assertEqual(len(fails), 2)
        self.assertTrue(any(f.startswith("elbow") for f in fails))
        self.assertTrue(any(f.startswith("knee") for f in fails))

    def test_missing_observation_fails_closed(self):
        o = dict(GOOD)
        del o["knee"]
        self.assertTrue(check_observation(CONTRACT, o))

    def test_empty_observation_fails_closed(self):
        self.assertTrue(check_observation(CONTRACT, dict(GOOD, elbow="  ")))

    def test_exposed_wrist_ball_ok(self):
        self.assertEqual(
            check_observation(CONTRACT, dict(GOOD, wrist="exposed joint ball at wrist")),
            [],
        )

    def test_non_object_observation_fails(self):
        self.assertTrue(check_observation(CONTRACT, None))


if __name__ == "__main__":
    unittest.main()
