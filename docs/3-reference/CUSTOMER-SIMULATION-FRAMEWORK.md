---
title: "Customer Simulation Framework (the one standard)"
doc_id: ref-customer-simulation-ssot
triadic_leg: diataxis
diataxis_mode: reference
canonical_path: docs/3-reference/CUSTOMER-SIMULATION-FRAMEWORK.md
status: active
last_reviewed: 2026-11-05
canonical: true
what: The one standard for a simulated reader run. It joins the full dry-run method with this repo's checks and the Jev System One gates.
why: The method grew in a product repo and only its checks reached this one. This page puts the whole method in one place, so a run is the same every time and costs less.
how: Write a run file to schemas/customer-simulation.v1.schema.json, then follow the run order in section 3.
next: Build the run tooling from section 6. Ticket COA-373 starts there.
---

# Customer Simulation Framework (the one standard)

**What this is:** the one standard for a simulated reader run. It joins the full dry-run method with this repo's checks and the Jev System One gates.

**Why it exists:** the method grew in a product repo, and only its checks reached this one. This page puts the whole method in one place, so a run is the same every time and costs less.

**How to use it:** write a run file to [`schemas/customer-simulation.v1.schema.json`](../../schemas/customer-simulation.v1.schema.json), then follow the run order in section 3.

**Next step:** build the run tooling from section 6. Ticket COA-373 starts there.

*Also called:* dry run, simulated reader panel, synthetic audience, reader panel.

Simulated readers show where a text loses people. They never measure a real audience. Every run file and every report says so (`simulated: true`).

This page is the home of the method. It does not replace [the fast linter page](CUSTOMER-SIMULATION-AND-TESTING-FRAMEWORK.md), which is stage 1 and 2 below, or [ADR-008](../4-explanation/decisions/ADR-008-simulated-panel-checks.md), which is the checks in section 2.

## 1. The audit: what the product repo has and what this repo has

The product repo's dry-run engine was read on 2026-11-04. It was not changed. Each part is below with the home it gets here.

| Part of the method | In the product repo's engine | In this repo today | Gap | Home in this standard |
| :--- | :--- | :--- | :--- | :--- |
| Reader cards with a demographic spread | A persona file of 11 readers plus 1 no-read control. Each card has a life, money, a reading style and an `edition`. | None. ADR-008 lists "persona record" as an open loop. | Missing | `personas` in the schema |
| Counterbalanced reading order | Each reader is set to one of two editions, alternating down the list. | None | Missing | `config.counterbalance` |
| [Amnesiac](../4-explanation/concepts/SELF-EXPLAINING-PART.md), blind sandbox | One folder per reader with only its own rules, card, text and schema. The rules file is the only standing instruction. The answer key stays outside. The final message is one JSON object. | None. "No sandbox" is stated in ADR-008. | Missing | `config.sandbox`, section 3 |
| Seeded shuffles | A seeded random generator orders titles and options, so a run repeats. | None | Missing | `config.seed` |
| Verbatim quote check | A quote must be a substring of the text the reader was given, and sit in the spread it names. Parts split on `...` must each match. | `scripts/panel.mjs quotes`: substring of the named spread | Match in kind. The product check also tests "anywhere in the text" and the `...` split | `config.quote_check`, `results.quotes` |
| No-read control | A control reader answers both quizzes cold. The grader is a pattern match, and "don't know" is wrong. | `scripts/panel.mjs control`: needs one `read: false` reader, ceiling `--max` | Match | `config.control`, `results.control` |
| Paired difference | A paired comparison of the same readers across two texts, with the baseline repeated to find the noise floor. | `scripts/panel.mjs paired` and `check-report` | Noise floor is not here | Section 4 |
| Delayed retention | Nine days later each reader answers a second quiz from their own notes only. Confidence 1 to 3 per answer. | None | Missing | `config.delayed_days`, `results.retention` |
| Composable variants | One named change per variant, applied to the exported text, and a stale edit throws. | `scripts/story-variants.mjs` (see [variants](VARIANTS-AND-THE-APPLIED-RECORD.md)) | Match in intent | Out of scope here |
| Other phases | Title test, offer test, exit interview. | None | Missing | `config.phases` |
| Collect step | Takes the newest finished run per reader, accepts it only if the JSON passes a validator, and never repairs a bad answer. | `scripts/panel.mjs` reads answer files the author supplies | Missing | Section 6 |
| Cheap decisions made by a script | All grading is pattern match. All checks are code. No model decides a winner. | Same | Match | Section 5 |
| Jev gates | None | The linter has five Jev questions in `scripts/jev-narrative-linter.mjs` | The three gates in section 5 are new | `config.jev_gates` |

Two things in the product engine are kept as rules here, because each one was learned the hard way:

1. **The reader count is the count of the text the reader was given.** A shorter variant has fewer spreads, and the schema text must say so, or the reader loses trust.
2. **Nothing is repaired.** A reader whose JSON fails validation is listed with its errors and kept out of the numbers until it is rerun.

## 2. The invariants (a run that breaks one is not a run)

1. **Quotes are verbatim.** Each quote is copied from the text the reader was given and sits in the spread it names. The script sets `verbatim`, never the reader.
2. **The control can throw the quiz out.** At least one reader has `read: false`. If a no-read reader scores above `control.max_quiz_correct`, the quiz is thrown out.
3. **The paired number is recomputed.** A report is accepted only if it is the text the script would write.
4. **No script picks the winner.** The author or their real readers do.
5. **The readers are blind and amnesiac.** One folder each. No reader sees another reader, the base text's name, or the key.
6. **The maker does not grade its own work** (Ethos 11). The tier that wrote the copy is not the tier that judges it.
7. **Names are tokens.** Any character in a card or a note is written as `{{id}}`.
8. **The price is read, not typed.** The price a reader is told comes from the store record named in `config.price.price_source`.

## 3. The run order

```
[Copy] -> Stage 1 code gates -> Stage 2 Jev pre-screen -> Stage 3 blind readers
       -> Stage 4 collect and check -> Stage 5 delayed readers -> Stage 6 report
```

1. **Stage 1, code gates.** [Reading grade](../4-explanation/concepts/READING-GRADE.md), banned words, name tokens. Cost: nothing. These are the gates in the [fast linter page](CUSTOMER-SIMULATION-AND-TESTING-FRAMEWORK.md).
2. **Stage 2, Jev pre-screen** (section 5). Copy that trips a gate goes back to the writer. No reader sees it.
3. **Stage 3, blind readers, phase `read`.**
   1. Build one folder per reader. It holds the rules, the card, the text in chunks, the quiz and the schema. The key is written elsewhere.
   2. The reader reads chunk 1, writes its checkpoint, then opens chunk 2. It never opens a later chunk first and never goes back to change a rating.
   3. The last message is one JSON object, with nothing before or after it.
   4. The control reader gets the quiz and no story.
4. **Stage 4, collect and check.** Parse the last JSON object that names the reader. Validate it. Check every quote. Write only the readers that pass.
5. **Stage 5, delayed readers, phase `delayed`.** After `delayed_days`, each reader gets only its own notes from Stage 3 and a second quiz. The control takes both quizzes cold.
6. **Stage 6, report.** Build `results` from the accepted files, by script. Every number in the report is the output of a script and a date (Ethos 16).

## 4. What a finished run reports

The schema's `results` block is the report. In plain words:

- **Heatmap.** One row per fold (a chunk read in one sitting). Each row has how many readers got there, the bounce rate, and mean interest and clarity. The bounce rate is computed from the stop points the readers named.
- **Retention.** The share of key concepts recalled right after reading, and again after the delay. Per concept when you have it.
- **Control.** How many no-read readers, the highest score seen, and whether the quiz stands.
- **Friction points.** Spreads where readers rolled their eyes, got lost, or hit a repeat or a contradiction, with the ids of the readers.
- **Quote log.** Every quote, with the result of the verbatim check. A quote that fails stays in the log and is marked.

**Noise floor.** Run the unchanged text a second time with the same readers. The paired difference between the two baselines is the noise. A change is only worth reading about when it is larger than that. This is a rule for the author to apply. The script still does not pick a winner.

## 5. Where Jev replaces a model's guess

Jev System One answers closed questions: yes or no, one of a list, or a point on a rubric. It writes no prose. It cost $0.042 per million input tokens when the skill was last read (2026-10-24), so a call on one page of copy costs a tiny fraction of a cent. These are the three places it is used.

| # | Junction | Jev type | Question key | Rule | Replaces |
| :--- | :--- | :--- | :--- | :--- | :--- |
| 1a | Pre-screen, before readers | `noul` | `therapy_speak` | Flag when the score is at or above 0.91 | A reader's eye-roll, found after a paid run |
| 1b | Pre-screen, before readers | `noul` | `state_exam_feel` | Flag when the score is at or above 0.50 (a pass or fail) | A reader quitting because the page feels like homework |
| 2 | Grading reader answers | `score` | `concept_retention` | Score each recalled concept on a frozen rubric | A free-form model grader |
| 3 | Model tier | `choice` | `route_tier` | Pick `mechanical` or `reader` for each step | A person deciding per run |

Rules for all three:

- **The questions live in one question file.** The run file holds only the key, the type, the threshold and the direction. This is the [one home for each fact](../4-explanation/concepts/ONE-HOME-FOR-EACH-FACT.md) rule.
- **One atomic statement per question.** Combine answers in code.
- **The three keys above are new.** They are not in `scripts/jev-narrative-linter.mjs` yet. The 0.91 cut and the 0.50 pass or fail come from ticket COA-386, and nobody has tuned them on real rows. The linter's current jargon rule is a different test (the score must stay at or under 0.30). COA-373 must settle which one wins and record it in the question file. Until a gate has 20 real rows behind it, `calibrated_on_rows` stays under 20 and the gate is a draft.
- **Calibrate a 0–9 score gate on real rows, and cap it at 8.2.** A `score` answer is an expected value: each level of the 0–9 legend times its probability, added up. The top of the scale is 9.0, and reaching it needs all of the probability on Level 9. So a hard gate at 9.0 can never pass. An automated hard gate on a `score` is set from real rows (for example, the 90th percentile of the rows that cleared review) and is never set above 8.2, which is 82% of the scale. In the rows behind this cap (COA-389, jev-1.14.0), every line that scored 8.2 or more had more than 70% of its mass on Levels 8 and 9.
- **A yes-or-no gate is a `noul` that passes at P(true) ≥ 0.70.** When the gate only needs a pass or a fail, ask one atomic `noul` question rather than cutting a `score`, and pass it at P(true) of 0.70 or more. A `score` is for ranking, not for a pass or a fail.
- **No fallback in production.** If Jev is down or the key is missing, the pre-screen fails loudly. A local stand-in is for development only.
- **Pin the model.** Use a versioned model id once thresholds are tuned, and log the model the answer reports.
- **Do not send arithmetic to Jev.** Reading grade, counts and prices are computed in code first.
- **Tier routing.** `model_routing.mechanical` is a script or a local model: parsing, quote checks, counting. `model_routing.reader` is a fresh isolated session for each reader. `model_routing.judge` is a different tier from the one that wrote the copy.

## 6. What COA-373 builds, in order

Each item is one script or one file. None of it exists yet. No script here invents a result.

1. `scripts/simulation-run.mjs check <run.json>`: validates a run file against the schema, and fails when there is no `read: false` reader, when both editions are not used, or when `simulated` is not true.
2. `scripts/simulation-sandbox.mjs`: writes one folder per reader and the key outside them. It builds the chunk and spread counts from the text, never from a typed number.
3. `scripts/simulation-collect.mjs`: the Stage 4 collect step. Last JSON object wins. Nothing is repaired. It extends the `panel.mjs` quote check with the `...` split and the "anywhere in the text" test, and keeps the existing `panel.mjs` commands working.
4. `scripts/simulation-report.mjs`: builds `results` from accepted files and refuses a typed number, the same way `panel.mjs check-report` does.
5. `jev-questions.ssot.mjs`: the question file for `therapy_speak`, `state_exam_feel`, `concept_retention` and `route_tier`, calibrated on real rows.
6. A test for each script, and one for the schema with a good file and a bad file for each rule in section 2.

Keep the phases `title`, `offer` and `interview` for a second change. They are in the schema so a run file does not need a new version later.

## 7. Two masters

- **Master 1, the reader:** a text is tested on people like its readers before it ships. A line that makes a reader roll their eyes is found for pennies, not after a paid run.
- **Master 2, the framework:** any team can use this schema and this run order on any story, page or email. The product repo's own cards, text and prices stay in the product repo.

## 8. Open loops

- The product engine stays in its own repo. This change copied no reader card, no measured price and no private file. Whether to move the engine's scripts here is COA-373's call.
- A real run has not yet used the Jev gates. The numbers in section 5 are the ticket's, not measured.
- The schema is checked with the checker shipped in `test/` (Node's own library only). A full draft 2020-12 validator is not a dependency of this repo.
