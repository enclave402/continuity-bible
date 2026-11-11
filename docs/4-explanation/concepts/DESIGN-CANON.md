---
title: Design canon
doc_id: concept-design-canon
triadic_leg: diataxis
diataxis_mode: understand
canonical_path: docs/4-explanation/concepts/DESIGN-CANON.md
status: active
last_reviewed: 2026-11-10
canonical: true
---

# Design canon

*Also called:* design rules ledger, design system rules, design lint, design tokens contract

**What it is:** One file that holds each design rule of a site as an entry. Each entry has one test that runs on the built page.

**Why it matters:** A rule that lives in chat is lost. The next page is then built without it, and the same complaint comes back.

**The rule here:** Each rule is one entry with an id, one line, the part that carries it, one test and a fix tier. The design page is built from the entries and never typed by hand. Tasks cite an entry id and never paste the rule.

**How to use it:** Write the file to `schemas/design-canon.v1.schema.json`. Mark each test `code` or `jev`. Run the tests on the built pages and keep each count of misses going down.

**Next step:** Copy `examples/design-canon/design-canon.json` into your product repo and write your first rule.

## The parts of an entry

| Field | What it holds |
|---|---|
| `id` | A short name. Tasks cite it. |
| `rule` | The rule in one line. |
| `group` | The kind of rule: a part, a colour, a motion, and so on. |
| `carrier` | The part or motif on the screen that carries the rule. |
| `test` | One test, marked `code` or `jev`. |
| `fix_tier` | How a miss is fixed: mechanical, surgical or structural. |
| `owner_words` | A heading in the one file that keeps the owner's words. |

## Code tests and judge tests

A `code` test counts or measures: a size, a word count, a share of the screen. Code runs it on the built page, not on the source. It reports a count of misses. That count goes on a [shrink-only list](SHRINK-ONLY-LIST.md), so it may only go down.

A `jev` test asks a judge model one closed question about meaning, such as "does this caption say what the picture shows?". It starts as `log-only`: the answer is written down and never fails a build. It may block only after it has been checked against a [golden set](GOLDEN-SET.md) of labelled examples.

A test that cannot run is written down as NOT RUN. It never passes by falling back to some other check.

## The three fix tiers

- **Mechanical:** a script or a one-line edit fixes the miss in the same turn.
- **Surgical:** one part is rewritten, then the test runs again.
- **Structural:** the layout or the plan is wrong. The fix is a one-page brief with two options.

## The screenshot rule

A design task closes only with screenshots of the live page, one at each width in `screenshot_widths`. The phone width comes first. A page can pass each test and still look wrong, so a person or a [second checker](SECOND-CHECKER.md) must be able to see it.

## How it connects

A design canon is [one home for each fact](ONE-HOME-FOR-EACH-FACT.md) about how the site looks. Its code tests are [rules the computer checks](RULES-THE-COMPUTER-CHECKS.md). Its counts stop a [backslide](BACKSLIDE.md).

**Source:** [Design Systems 101](https://www.nngroup.com/articles/design-systems-101/) (Nielsen Norman Group, 2021; loaded 2026-11-10) says a design system is a set of standards that cuts repeat work and keeps screens alike. [Responsive web design basics](https://web.dev/articles/responsive-web-design-basics) (web.dev; loaded 2026-11-10) says a layout must be checked at more than one screen size. Neither source tests a canon of checked entries; that part is this repo's own practice and is UNVERIFIED outside it.

All terms: [concept index](../../3-reference/CONCEPT-INDEX.md).

<script type="application/ld+json">
{
  "@context": "https://schema.org",
  "@type": "DefinedTerm",
  "name": "Design canon",
  "alternateName": [
    "design rules ledger",
    "design system rules",
    "design lint",
    "design tokens contract"
  ],
  "description": "One file that holds each design rule of a site as an entry. Each entry has one test that runs on the built page.",
  "inDefinedTermSet": {
    "@type": "DefinedTermSet",
    "name": "Continuity bible concepts"
  }
}
</script>
