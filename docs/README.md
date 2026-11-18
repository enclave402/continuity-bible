# narrative-token-ssot: docs

**What this is:** the front door to this repo's docs. It is sorted by what you want to do.
**Why it exists:** so you can find a guide, a how-to, a fact sheet or a reason. You should not have to search.
**How to use it:** pick the heading that fits your goal. The goals are learn, solve, look up, or understand.
**Next step:** new here? Start with the first tutorial under Learn.

Human front door to this repository's documentation. Placement policy: [Where docs go](../CONTRIBUTING.md#where-docs-go). Registry of canonical docs: [_registry/doc_index.json](_registry/doc_index.json). Unresolved placement: [_registry/open_loops.md](_registry/open_loops.md).

## What this repo is

One registry file holds every character's name once. Every source holds `{{id}}` tokens. A gate fails drift before it ships. Around that core sits the story. It is one record per scene and one list per reading order. So a spread can move. It can be told from another character first. It can be retired without touching a page or losing a picture. A change to the words is tested as a named variant of the text. The machine that measured it writes it back as tokens. A new spread is left as a slot for the author. Continuity cards and a shot sheet carry wardrobe, props, marks, place and time from one shot to the next. They compile into a pasteable block. A research process any agent can run on a local model. And a policy engine for choosing a visual anchor after a character has already drifted. WHAT: [`../PRODUCT.md`](../PRODUCT.md). HOW: [`../AGENTS.md`](../AGENTS.md).

## Where this repo lives

The record is GitLab `coachhype/continuity-bible` (the remote named `origin`). Every branch, merge request and merge happens there. GitHub `github.com/enclave402/continuity-bible` (the remote named `github`) is the publish target. It receives finished `main` from `bash scripts/publish-to-github.sh` and nothing else. It stays private until the owner opens it (Owner, 2026-11-02: "I'm not ready to make the repo public yet. So we should be using GitLab."). Going public is one command when he does: `gh repo edit enclave402/continuity-bible --visibility public`. Reasons: [Repository norms](4-explanation/REPOSITORY-NORMS.md) section 8.

## 1. Learn (`1-tutorials/`)

- [Start here: one scene, two characters, a browser chatbot](1-tutorials/START-HERE.md): write two characters into the registry, write a scene with tokens, render the prompt sheet, paste it into a chatbot, name and tag the pictures by hand, run the anchor policies, record the anchor. No API, no model.

## 2. Solve (`2-how-to/`)

- [Work from a browser chatbot](2-how-to/HOW-TO-WORK-FROM-A-BROWSER-CHATBOT.md): the copy-paste loop in detail: names out of pasted prompts, file naming by scene and order, hand-tag conventions, the two drift questions (what must never change; fewest redraws, first look or last look), what the engine cannot do without embeddings.
- [Emulate art styles across models](2-how-to/HOW-TO-EMULATE-ART-STYLES-ACROSS-MODELS.md): match an art style on any new picture tool with three anchor pictures, a vocabulary lock, spatial proximity and the Jev 5-point [quality gate](4-explanation/concepts/GATE.md).
- [Run an art ledger](2-how-to/HOW-TO-RUN-AN-ART-LEDGER.md): start a ledger, log each picture try, and check the file before a picture is used.
- [How to audit a story](2-how-to/HOW-TO-RUN-A-STORY-AUDIT.md): run a [story audit](4-explanation/concepts/STORY-AUDIT.md) in five minutes, flag defects with standard checkboxes, export a JSON receipt, and copy remediation prompts for any AI chatbot.
- [Adopt the registry in your repo](2-how-to/HOW-TO-ADOPT-THE-REGISTRY.md): surfaces, token sources, records, coverage, props by id, contextual forms, exclusive markers, forbidden duplicate fields, rendering built output.
- [Ingest research](2-how-to/HOW-TO-INGEST-RESEARCH.md): card a document, index it, pack it, extract candidates with a local model, verify sources, merge findings, ask.
- [Keep continuity from shot to shot](2-how-to/HOW-TO-KEEP-CONTINUITY-SHOT-TO-SHOT.md): two continuity cards and one shot sheet; what carries forward by itself and what you decide with a reason; one block to paste per shot; the gate catching a missing reason, a prop in the wrong hand, a contradicted time.
- [Plan a short film in the shot sheet](2-how-to/HOW-TO-PLAN-A-SHORT-FILM.md): an edit block, a color script and a copy file; camera, timing and timed words on each shot; the gate refuses a caption too fast to read, a speaker not in the story, a gap in the cut and a prompt that names a reference-only work; each compiled block gets CAMERA and TIMING lines, the motion prompt for an image-to-video tool.
- [Plan a diorama film with speech balloons](2-how-to/HOW-TO-PLAN-A-DIORAMA-FILM.md): a silent tilt-shift doll film cut by cut in one shot sheet with its own registry and cards; every word in one copy file, laid over the frame as HTML balloons; one command renders the shot list and the balloon page and refuses a film whose cuts, reading times, speakers, facing props or history sources are wrong.
- [Retire a spread without losing it, and tell the same story in two orders](2-how-to/HOW-TO-REORDER-AND-RETIRE-SPREADS.md): the story as records and editions; move a slug, rebuild, park the picture with a reason; a second telling is one new file; a deleted picture needs the author's note.
- [Test a change to the words before you make it, and let the machine write the winner back](2-how-to/HOW-TO-TEST-A-CHANGE-BEFORE-YOU-MAKE-IT.md): a named variant of the text to put in front of readers; the diff; the apply step that writes the winner into the records as tokens and proves the records render as the tested text; a spread the tests want becomes a slot the author fills; what an AI may never write into a story.
- [Check a simulated reader panel](2-how-to/HOW-TO-CHECK-A-SIMULATED-PANEL.md): a quote must be verbatim in the spread it names; a no-read control throws the quiz out when it scores; the paired difference is written by the script and checked by recomputing it; simulated answers are not a human audience, and the script does not pick the winner.
- [Resolve character drift after the fact](2-how-to/HOW-TO-RESOLVE-CHARACTER-DRIFT.md): produce embeddings, answer the two drift questions (or name a policy), record the anchor, size the regeneration bill.
- [Enforce story invariants, affordances, and layered wardrobe](2-how-to/HOW-TO-ENFORCE-STORY-INVARIANTS-AND-AFFORDANCES.md): stop AI from reintroducing banished plot points, prevent backwards phones, decompose garment layers, and declare multi-angle [turnaround](4-explanation/concepts/CHARACTER-CARD.md) sheets.
- [Track props and wardrobe](2-how-to/HOW-TO-TRACK-PROPS-AND-WARDROBE.md): build the prop index, check it, write layered outfits and a four-view turnaround, and keep a companion as a collar-tag token.
- [Lock each lead's signature wardrobe](2-how-to/HOW-TO-LOCK-SIGNATURE-WARDROBES.md): rule SIG-LOCK-001 as card data and a check: no character wears another lead's signature item, leads never overlap, live violations are tracked to a task, one engine shared across repositories.
- [Keep a product repo in sync with the bible](2-how-to/HOW-TO-SYNC-A-PRODUCT-REPO.md): one manifest pins a bible commit and a sha256 per copied file; CI fails on a copy edited in place; a changed schema moves the pin together with a migration.

## 3. Look up (`3-reference/`)

- [Naming, availability and the parked domain decision](3-reference/NAMING.md): what this project is called and why, the rejected names with their trademark numbers, the RDAP availability sweep, and the parked domain decision.
- [Story audit framework](3-reference/STORY-AUDIT-FRAMEWORK.md): console architecture, dual-view UX contract, eight universal defect categories, and receipt specification.
- [Model transfer standard](3-reference/MODEL-AGNOSTIC-ART-STYLE-TRANSFER-SSOT.md): the 3-slot reference architecture, materiality vocabulary lock, spatial magnet law, and [model-agnostic art style](4-explanation/concepts/MODEL-AGNOSTIC-ART-STYLE.md) [quality gate](4-explanation/concepts/GATE.md).
- [Art run ledger and prompt audit](3-reference/ART-RUN-LEDGER-AND-PROMPT-AUDIT-SSOT.md): the field list, the status steps from pending to wired, and the rules the check enforces.
- [Registry fields](3-reference/REGISTRY-FIELDS.md): every key of `character-registry.json` and what the gate does with it.
- [Picture check layers](3-reference/ON-MODEL-CHECK-LAYERS.md): the generic [on-model check](4-explanation/concepts/ON-MODEL-CHECK.md) for a new picture, layer by layer, the judge role and its adapter interface, and the calibration method.
- [Cross-modal semantic concordance](3-reference/CROSS-MODAL-SEMANTIC-CONCORDANCE.md): the verification standard ensuring story prose matches illustration artwork without conflict, enforcing the 100-word density ceiling.
- [Continuity issue classes](3-reference/CONTINUITY-ISSUE-CLASSES.md): the eight ways a continuity system goes silent, and the mechanism that answers each.
- [Continuity issue classes (operator)](3-reference/operator/CONTINUITY-ISSUE-CLASSES.md): the four canonical visual coherence issue classes — polarity, precipitation, wardrobe, screen affordance.
- [Intrinsic anatomical laterality](3-reference/INTRINSIC-VS-SCREEN-SPACE-LATERALITY.md): self-announcing architecture and camera-space projection matrix to eliminate diffusion laterality inversion.
- [Prop disposition and visual continuity](3-reference/PROP-DISPOSITION-AND-VISUAL-CONTINUITY-STANDARDS.md): the prop-first index, its fields, wardrobe layers, turnaround views, and the public companion exemplar.
- [Prop and screen orientation standard](3-reference/AFFORDANCE-AND-DEICTIC-PROJECTION-STANDARD.md): prevent backwards phones and upside-down papers by checking that handheld items point toward the character using them.
- [Customer simulation framework (the one standard)](3-reference/CUSTOMER-SIMULATION-FRAMEWORK.md): the full simulated reader run: blind readers, verbatim quotes, a no-read control, Jev pre-screens and a delayed retention quiz, with a schema for the run file.
- [Customer simulation and rapid testing framework](3-reference/CUSTOMER-SIMULATION-AND-TESTING-FRAMEWORK.md): test candidate words and scenes against simulated customer mindsets in fractions of a second using calibrated decision questions before slow audience panels.
- [Continuity card and shot sheet fields](3-reference/CONTINUITY-CARD-AND-SHOT-SHEET-FIELDS.md): every field of the cards file and the shot sheet, the two surface declarations, every gate check, the compiled block line by line.
- [The single mutation gate](3-reference/SINGLE-MUTATION-GATE-ARCHITECTURE.md): the narrow waist for additions, updates, retirements and laterality; the five assertion gates; the story-mutation log.
- [Scene and edition fields](3-reference/SCENE-AND-EDITION-FIELDS.md): every field of the scene file, an edition and the parked-art manifest; the built text line by line; the commands; the three gates and what each refuses.
- [Variant names and the applied record](3-reference/VARIANTS-AND-THE-APPLIED-RECORD.md): the variants file, the four step shapes and every refusal, the commands, what apply does in order, the slot record, the banner, the applied record field by field.
- [Research layers](3-reference/RESEARCH-LAYERS.md): card front matter, findings schema, sources schema, retrieval pack contract, configuration.
- [Film terms glossary](3-reference/FILM-TERMS-GLOSSARY.md): every film word the shot sheet uses, 133 of them in eleven groups (counted by `scripts/film-glossary.mjs`, 2026-11-04) (look, lens, framing, moves, time, editing, scale, light, color, words on screen, delivery). Each has plain words, what it does to the picture, when to pick it, the safe answer, two beginner mistakes, its source, the field it fills and a small sketch. Also the ready-made looks (presets). Built from `scripts/film-terms.v1.json` by `scripts/film-glossary.mjs`.
- [Camera and look explainers, groups A to D](3-reference/CAMERA-AND-LOOK-EXPLAINERS-A-D.md): where the first 73 glossary entries came from, and the record of how they were researched, read-checked and dry-run. The entries themselves now live in the film terms glossary.
- [Time, editing and scale explainers, groups E to G](3-reference/TIME-EDITING-AND-SCALE-EXPLAINERS-E-G.md): the record of how the 19 time, editing, scale and staging entries were researched, read-checked and dry-run, including the timing test a beginner passed against a reference written before the run.
- [Light, color, captions and delivery explainers, groups H to K](3-reference/LIGHT-COLOR-CAPTIONS-AND-DELIVERY-EXPLAINERS-H-K.md): the record of how the 38 light, color, words-on-screen and delivery entries were researched, read-checked and dry-run, and how a color choice maps to design tokens.
- [Wardrobe exclusivity invariant](3-reference/WARDROBE-EXCLUSIVITY-INVARIANT.md): one owner per signature item; every other character carries it in their avoid list; the troubleshooting ladder.
- [Universal facial DNA](3-reference/FACIAL-DNA-AND-CHARACTER-CONTINUITY-SSOT.md): the five facial fields every person in the registry carries, no two alike, and the troubleshooting ladder.
- [Concept index](3-reference/CONCEPT-INDEX.md): every process term this repository explains, by its plain word, with the industry words for it. Each term has one page; a doc links to it the first time it uses the term, and `scripts/check-docs.mjs` checks that.
- [Parts map](3-reference/PARTS-MAP.md): every script, schema, data file and doc in this repository, each with its own one-line "What this is". Generated by `scripts/parts-map.mjs`; `scripts/check-self-explaining.mjs` fails when it is out of date.
- [Launch readiness, 2026-10-20](3-reference/LAUNCH-READINESS-2026-10-20.md): the proposed repository description and topics, the launch steps in order, and the decisions left to the owner.

## 4. Understand (`4-explanation/`)

- [SEO and discovery](4-explanation/SEO-AND-DISCOVERY.md): the one search term this project aims at, every surface it is planted on, and the related surfaces that may carry it.
- [Repository norms](4-explanation/REPOSITORY-NORMS.md): how a public [SSOT](4-explanation/concepts/ONE-HOME-FOR-EACH-FACT.md) repository is run: nothing private, nothing hardcoded, docs by intent, gates at the git boundary, any agent and any model.
- [Before & After showcase](SHOWCASE.md): a gallery of mistakes AI picture tools make, each next to its fix, with what broke and which record, token or gate stopped it. Generated from `showcase/cases/` by `scripts/showcase.mjs`; open `../showcase.html` in a browser for the slider view.
- [Lessons](LESSONS.md): one lesson from each product research entry, the framework element the line names, and that element's public state. Generated by `scripts/lessons-feed.mjs`.
- [Before and after: a drifted lead](4-explanation/BEFORE-AND-AFTER-A-DRIFTED-LEAD.md): the engine on the published story's own drift, with the pictures: her 85 scenes found by token, the faces tagged by hand, every policy's bill side by side (the cheap one ratifies the drift), the anchor recorded, the first pair redone.
- Concepts (one page per term; list and lint data in `_registry/concept_index.json`): [Character card](4-explanation/concepts/CHARACTER-CARD.md) · [Brief](4-explanation/concepts/BRIEF.md) · [One home for each fact](4-explanation/concepts/ONE-HOME-FOR-EACH-FACT.md) · [Asset library](4-explanation/concepts/ASSET-LIBRARY.md) · [Approval steps](4-explanation/concepts/APPROVAL-STEPS.md) · [Made-by record](4-explanation/concepts/MADE-BY-RECORD.md) · [Second checker](4-explanation/concepts/SECOND-CHECKER.md) · [Done-when list](4-explanation/concepts/DONE-WHEN-LIST.md) · [Backslide](4-explanation/concepts/BACKSLIDE.md) · [Rules the computer checks](4-explanation/concepts/RULES-THE-COMPUTER-CHECKS.md) · [Gate](4-explanation/concepts/GATE.md) · [Mistake-proofing](4-explanation/concepts/MISTAKE-PROOFING.md) · [Required reviewers](4-explanation/concepts/REQUIRED-REVIEWERS.md) · [Stale docs](4-explanation/concepts/STALE-DOCS.md) · [Root cause and lasting fix](4-explanation/concepts/ROOT-CAUSE-AND-LASTING-FIX.md) · [Fresh render, not a patch](4-explanation/concepts/FRESH-RENDER-NOT-A-PATCH.md) · [Self-explaining part](4-explanation/concepts/SELF-EXPLAINING-PART.md) · [Two masters](4-explanation/concepts/TWO-MASTERS.md) · [Shrink-only list](4-explanation/concepts/SHRINK-ONLY-LIST.md) · [Reading grade](4-explanation/concepts/READING-GRADE.md) · [On-model check](4-explanation/concepts/ON-MODEL-CHECK.md) · [Golden set](4-explanation/concepts/GOLDEN-SET.md) · [Model-agnostic art style](4-explanation/concepts/MODEL-AGNOSTIC-ART-STYLE.md) · [Character art log](4-explanation/concepts/CHARACTER-ART-LOG.md) · [Design canon](4-explanation/concepts/DESIGN-CANON.md) · [Panel contract](4-explanation/concepts/PANEL-CONTRACT.md) · [Story audit](4-explanation/concepts/STORY-AUDIT.md)
- Decisions:
  - [ADR-001 Public repository norms](4-explanation/decisions/ADR-001-public-repository-norms.md)
  - [ADR-002 The research process lives in the repo and runs on a local model](4-explanation/decisions/ADR-002-research-process-in-repo.md)
  - [ADR-003 Continuity gate extensions for the recorded issue classes](4-explanation/decisions/ADR-003-continuity-gate-extensions.md)
  - [ADR-004 Retrospective anchor policy for drifted characters](4-explanation/decisions/ADR-004-retrospective-anchor-policy.md)
  - [ADR-005 Continuity cards and a shot sheet carry state from shot to shot](4-explanation/decisions/ADR-005-continuity-card-and-shot-sheet.md)
  - [ADR-006 The story is records and editions, and a retirement is never a deletion](4-explanation/decisions/ADR-006-story-as-records-and-editions.md)
  - [ADR-007 A change to the words is a named variant of the rendered text, written back by the machine that measured it; a new spread is a slot whose words are the author's](4-explanation/decisions/ADR-007-variants-round-trip-and-owners-words.md)
  - [ADR-008 Simulated panel checks verify quotes, a no-read control and a paired difference, and do not decide the winner](4-explanation/decisions/ADR-008-simulated-panel-checks.md)
  - [ADR-009 Film fields for camera, timing, scale, grade, lighting and overlays enter the shot sheet as optional blocks](4-explanation/decisions/ADR-009-motion-cinematography-and-overlays.md)
  - [ADR-010 Every film field explains itself: one glossary, plain help where you type, presets, sketches and an eighth-grade dry run](4-explanation/decisions/ADR-010-film-fields-explain-themselves.md)
  - [ADR-011 No story can turn a rule off; an old gap is dated, counted and can only shrink](4-explanation/decisions/ADR-011-no-off-switch-for-rules.md)

## Not here

`c4/` and `arc42/` are empty until a document earns them. The research corpus itself lives in [`../research/`](../research/README.md), not under docs.
