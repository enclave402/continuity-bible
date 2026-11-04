// film-timing-match.test.mjs: tests for the timing dry-run scorer (scripts/film-timing-match.mjs) and its reference.
// What this is: the proof that the reference timing for the time, editing and scale dry run is sound, that the scorer
//   catches each kind of miss, and that the saved runs score the way the record page says.
// Why it exists: a dry run proves the help works only if the target holds together and the scoring is right.
// How to use it: run node --test test/film-timing-match.test.mjs. npm test runs it too.
// Next step: after a new dry run, save it as the next timing-dry-run.run-<n>.json and run this file.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { readJson } from "../scripts/lib.mjs";
import { durationBand, joinsOf, scoreTiming } from "../scripts/film-timing-match.mjs";

const REF_FILE = "examples/motion/timing-dry-run.reference.v1.json";
const reference = readJson(REF_FILE);
const ref = reference.reference;
const ids = Object.keys(ref.shots);

/** A run that gives every shot its reference value: the editor's own answer. */
function referenceRun() {
  const pick = ([lo, hi]) => (lo <= 1 && hi >= 1 ? 1 : lo <= 4 && hi >= 4 ? 4 : 30);
  return {
    edit: { frame_rate: ref.frame_rate.ref, target_runtime_s: ref.total_s.ref, scale: { scene_scale: ref.scene_scale.ref } },
    shots: ids.map((id, i) => ({
      id,
      timing: {
        duration_s: ref.shots[id].duration_s,
        time_scale: pick(ref.shots[id].time_scale),
        motion_cadence: "twos",
        transition_in: i === 0 ? "fade" : "cut",
        transition_out: i === ids.length - 1 ? "fade" : id === "hug" ? "dissolve" : "cut",
        ...(i === 0 || id === "hug" || i === ids.length - 1 ? { transition_s: 1 } : {}),
      },
    })),
  };
}
const misses = (run) => scoreTiming(reference, run).items.filter((i) => !i.ok).map((i) => i.item);

test("the reference holds together: its lengths add up to its total, and its own answer passes", () => {
  const sum = ids.reduce((t, id) => t + ref.shots[id].duration_s, 0);
  assert.equal(sum, ref.total_s.ref);
  for (const id of ids) {
    const [lo, hi] = durationBand(ref.shots[id].duration_s, ref.duration_band);
    assert.ok(lo >= ref.duration_band.floor_s && lo < ref.shots[id].duration_s && hi > ref.shots[id].duration_s, id);
    assert.ok(ref.shots[id].why && ref.shots[id].time_scale[0] < ref.shots[id].time_scale[1], id);
  }
  assert.deepEqual(misses(referenceRun()), []);
  assert.equal(Object.keys(ref.joins).length, ids.length + 1, "a start, an end and one join between each pair of shots");
});

test("the brief hands over no answers: its answer form is all blanks", () => {
  const blanks = JSON.stringify(reference.answer_shape);
  assert.ok(!/"(duration_s|time_scale|frame_rate|scene_scale|transition_in|transition_out|motion_cadence|transition_s)":\s*[^n\s]/.test(blanks), blanks);
});

test("a band is the wider of a fixed give and a share of the length, never under the floor", () => {
  const rule = { plus_minus_s: 1.5, plus_minus_share: 0.4, floor_s: 1 };
  assert.deepEqual(durationBand(2, rule), [1, 3.5]);
  assert.deepEqual(durationBand(10, rule), [6, 14]);
});

test("the scorer catches each kind of miss", () => {
  const slow = referenceRun();
  slow.shots.find((s) => s.id === "hug").timing.time_scale = 0.5;
  assert.deepEqual(misses(slow), ["hug: time scale (x)"], "slow motion breaks the toy look");
  const noFade = referenceRun();
  noFade.shots.at(-1).timing.transition_out = "cut";
  assert.ok(misses(noFade).includes("join end"), "the film must end on black");
  const long = referenceRun();
  long.shots[1].timing.duration_s = 9;
  assert.deepEqual(misses(long), ["total length (s)", "train-in: length (s)"]);
  const noLength = referenceRun();
  delete noLength.shots.find((s) => s.id === "hug").timing.transition_s;
  assert.deepEqual(misses(noLength), ["join hug>town-dusk: length (s)"]);
  const badWord = referenceRun();
  badWord.shots[0].timing.motion_cadence = "fours";
  assert.deepEqual(misses(badWord), ["every block fits the shot sheet schema"]);
  const swapped = referenceRun();
  [swapped.shots[2], swapped.shots[3]] = [swapped.shots[3], swapped.shots[2]];
  assert.ok(misses(swapped).includes("shots in the brief's order"));
});

test("a join is the first shot's way out unless that is a cut; then the next shot's way in", () => {
  const joins = joinsOf([
    { id: "a", timing: { transition_in: "fade", transition_s: 1 } },
    { id: "b", timing: { transition_in: "dissolve", transition_s: 2, transition_out: "cut" } },
    { id: "c", timing: {} },
  ]);
  assert.deepEqual(joins.map((j) => [j.name, j.kind, j.seconds]), [["start", "fade", 1], ["a>b", "dissolve", 2], ["b>c", "cut", undefined], ["end", "cut", undefined]]);
});

test("the saved dry runs score as the record says: run 1 missed one item, the last run passes", () => {
  const runs = fs.readdirSync("examples/motion").filter((f) => /^timing-dry-run\.run-\d+\.json$/.test(f)).sort((a, b) => Number(a.match(/\d+/)[0]) - Number(b.match(/\d+/)[0]));
  assert.ok(runs.length >= 2, "two runs are saved");
  assert.deepEqual(misses(readJson(`examples/motion/${runs[0]}`)), ["step-off: time scale (x)"]);
  const last = scoreTiming(reference, readJson(`examples/motion/${runs.at(-1)}`));
  assert.ok(last.pass, last.items.filter((i) => !i.ok).map((i) => `${i.item}: ${i.answer}`).join("; "));
});
