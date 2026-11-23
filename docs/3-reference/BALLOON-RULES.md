# Balloon rules

**What this is:** the five rules for speech and thought balloons in a picture.
**Why it exists:** a balloon placed by eye can cover a mouth or a face, or send the eye the wrong way. One rule text serves every product that uses this bible, so no product keeps its own copy.
**How to use it:** place each balloon by these five rules. The reference drawer and check are in `examples/balloons/`. Each speaker's mouth, head and face are written in the shape `schemas/speaker-anchors.v1.schema.json`.
**Next step:** run `node --test test/balloons.test.mjs` before you change the drawer or the check.

*Also called:* speech bubble and thought bubble (the balloon's tail is its "trail" for thoughts).

## The rules

1. **Speech tail.** A speech balloon's tail points at the speaker's mouth and stops 50 to 60 percent of the way from the balloon's edge to the mouth. Cited: `ehk-14` (a letterer's rule: aim the tail at the mouth and stop it a little past halfway).
2. **Thought balloon.** A thought balloon has no tail. It has three circles that shrink toward the speaker's head, and none of them sits on the face. Cited: `ehk-14` (thought tails point toward the head).
3. **No cover.** No balloon covers a face. The bubble may not sit on the speaker's face, nor on another person's face. Cited: `ehk-10` (keep bubbles off mouths and faces, because viewers lip-read and cover loses meaning).
4. **Placement.** A balloon sits in the free space nearest the speaker's head, above it first. Then upper left, upper right, left, right. Cited: `ehk-10` (keep bubbles and captions off the speaker's important parts).
5. **Reading order.** When two balloons show at once, read them top to bottom, then left to right. The first line goes on the top or on the left. An off-screen voice gets no tail. Cited: `ehk-15` (stacked bubbles are read from the top down).

## Sources

- `ehk-14`, `ehk-15` and `ehk-10` in `research/FINDINGS.jsonl`. Each is a checked finding with its source.
- Caveat from the findings: the letterer's rules come from print comics, and the subtitle guideline is written for broadcast. Apply them as the best known practice, not as law.
