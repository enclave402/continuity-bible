/**
 * What this is: the test for the reading grade. It feeds known text to `gradeOf` and checks what the score does and does not include.
 * Why it exists: the grade decides whether a page is called readable. A page must not pass by hiding hard sentences in a bullet, and a table or a quote must not drag a good page down.
 * How to use it: run npm test. Each case names one kind of line and the result it must have.
 * Next step: when a page passes the grade but still reads hard, add the case here first, then widen the checker.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { gradeOf } from "../scripts/verify-continuity.mjs";

// The grade is only computed on 40 words or more, so each fixture repeats a short line.
const EASY = "The cat sat on the mat. The dog ran to the door. We read one page a day. ".repeat(4);
const HARD =
  "The comprehensive documentation establishes systematic verification methodologies facilitating institutional accountability throughout organizational implementation procedures. ".repeat(4);

test("the fixtures are long enough to score", () => {
  assert.notEqual(gradeOf(EASY), 0, "the easy fixture must produce a real grade, not the too-little-text zero");
  assert.ok(gradeOf(HARD) > 8, "the hard fixture must score above the limit");
});

test("easy prose scores below the limit", () => {
  assert.ok(gradeOf(EASY) < 8, `expected below 8, got ${gradeOf(EASY)}`);
  assert.ok(gradeOf(HARD) > 8, `expected above 8, got ${gradeOf(HARD)}`);
});

test("a hard bullet counts, so a list cannot hide heavy words", () => {
  assert.ok(
    gradeOf(`${EASY}\n\n- ${HARD}`) > gradeOf(EASY),
    "a bullet must raise the grade; bullets used to be skipped, which let hard sentences pass",
  );
});

test("a hard blockquote counts", () => {
  assert.ok(gradeOf(`${EASY}\n\n> ${HARD}`) > gradeOf(EASY), "blockquote prose must raise the grade");
});

test("headings are labels, not prose", () => {
  assert.equal(gradeOf(`${EASY}\n\n## ${HARD}`), gradeOf(EASY));
});

test("table rows are lookup data, not prose", () => {
  const table = `| Term | Meaning |\n|---|---|\n| ${HARD} | ${HARD} |`;
  assert.equal(gradeOf(`${EASY}\n\n${table}`), gradeOf(EASY));
});

test("fenced code and inline code are not prose", () => {
  const code = `\`${HARD}\`\n\n\`\`\`\n${HARD}\n\`\`\``;
  assert.equal(gradeOf(`${EASY}\n\n${code}`), gradeOf(EASY));
});

test("a long quote in double quotes is someone else's sentence", () => {
  assert.equal(gradeOf(`${EASY}\n\n"${HARD}"`), gradeOf(EASY));
});

test("a citation line names authors and is not graded", () => {
  assert.equal(gradeOf(`${EASY}\n\n**Source:** ${HARD}`), gradeOf(EASY));
});

test("a script block is machine metadata, not prose", () => {
  const block = `<script type="application/ld+json">\n{"description": "${HARD}"}\n</script>`;
  assert.equal(gradeOf(`${EASY}\n\n${block}`), gradeOf(EASY));
});
