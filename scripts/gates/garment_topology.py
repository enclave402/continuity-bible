#!/usr/bin/env python3
"""
What this is: Garment topology rules for continuity prompts and image gates.
Why it exists: Covered joints need intact fabric so image checks catch cutouts or slits.
How to use it: Run python3 scripts/gates/garment_topology.py <contract.json> <observation.json>.
Next step: Run the garment topology tests to verify prompt and gate checks.

Contract: each joint declared exposed|covered per outfit/look.
Prompt compiler emits positive constraints for exposed joints and
intact-fabric constraints for covered joints, prohibiting openings/
cutouts/slits/exposed joint balls at covered joints.
Image-check validator fails closed: a covered joint reported with an
opening (or missing/unparsable observation) is a FAIL, never a pass.
No canon/repo files are read or written; observations are caller-supplied.
"""
import json
import sys

JOINTS = ("shoulder", "elbow", "wrist", "knee")
VALUES = ("exposed", "covered")
OPENING_TERMS = (
    "opening",
    "cutout",
    "cut-out",
    "slit",
    "exposed joint ball",
    "ball joint visible",
    "joint ball visible",
    "hole in fabric",
)

SCHEMA = {
    "$schema": "https://json-schema.org/draft/2020-12/schema",
    "title": "garment_topology",
    "type": "object",
    "required": list(JOINTS),
    "additionalProperties": False,
    "properties": {j: {"enum": list(VALUES)} for j in JOINTS},
}


def validate_contract(contract):
    errors = []
    if not isinstance(contract, dict):
        return ["contract is not an object"]
    for j in JOINTS:
        if j not in contract:
            errors.append(f"missing joint: {j}")
        elif contract[j] not in VALUES:
            errors.append(f"{j} must be exposed|covered, got {contract[j]!r}")
    for k in contract:
        if k not in JOINTS:
            errors.append(f"unknown joint: {k}")
    return errors


def compile_prompt(contract):
    errors = validate_contract(contract)
    if errors:
        raise ValueError("; ".join(errors))
    lines = []
    for j in JOINTS:
        if contract[j] == "exposed":
            lines.append(
                f"{j}: exposed bare skin crosses the joint; "
                f"ball joint may show at the {j} only."
            )
        else:
            lines.append(
                f"{j}: covered by intact fabric across the joint; "
                f"no openings, cutouts, slits, or exposed joint balls at the {j}."
            )
    return "\n".join(lines)


def check_observation(contract, observation):
    """observation: {joint: free-text finding}. Fail closed."""
    errors = validate_contract(contract)
    if errors:
        return errors
    if not isinstance(observation, dict):
        return ["observation is not an object"]
    fails = []
    for j in JOINTS:
        finding = observation.get(j)
        if not isinstance(finding, str) or not finding.strip():
            fails.append(f"{j}: missing observation (fail closed)")
            continue
        low = finding.lower()
        if contract[j] == "covered" and any(t in low for t in OPENING_TERMS):
            # explicit negation ("no opening", "intact") is the good case
            if not any(
                n in low
                for n in ("no opening", "no cutout", "no slit", "intact", "no exposed")
            ):
                fails.append(f"{j}: covered joint opening reported: {finding}")
    return fails


def _load_json_strip_about(path):
    with open(path, encoding="utf-8") as fh:
        data = json.load(fh)
    if isinstance(data, dict) and "_about" in data:
        return {k: v for k, v in data.items() if k != "_about"}
    return data


def main(argv):
    if len(argv) != 3:
        print("usage: garment_topology.py <contract.json> <observation.json>")
        return 2
    contract = _load_json_strip_about(argv[1])
    observation = _load_json_strip_about(argv[2])
    print(compile_prompt(contract))
    fails = check_observation(contract, observation)
    if fails:
        for f in fails:
            print("FAIL", f)
        return 2
    print("PASS garment topology")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
