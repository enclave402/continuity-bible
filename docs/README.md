# narrative-token-ssot: docs

**What this is:** the front door to this repo's docs. It is sorted by what you want to do.
**Why it exists:** so you can find a guide or a how-to. You can find a fact sheet or a reason. You should not have to search.
**How to use it:** pick the heading that fits your goal. You can learn, solve, look up, or understand.
**Next step:** new here? Start with the first tutorial under Learn.

This is the human front door to the docs. Placement policy: [Where docs go](../CONTRIBUTING.md#where-docs-go). Registry of canonical docs: [_registry/doc_index.json](_registry/doc_index.json). Open placement questions: [_registry/open_loops.md](_registry/open_loops.md).

## What this repo is

One registry file holds each character's name once. Every source holds `{{id}}` tokens. A gate stops drift. That happens before it ships.

Around that core sits the story. It is one record per scene. It is one list per reading order. So a spread can move. Another character can tell it first. It can be retired. No page is touched. No picture is lost.

A change to the words is a named variant. The machine that measured it writes it back as tokens. A new spread is a slot. The author fills it.

Continuity cards carry state from shot to shot. So does a shot sheet. Wardrobe, props, marks, place and time all move with them. Nothing is lost between shots. They compile into one block. You paste that block.

A research process any agent can run on a local model. And a policy engine. It picks a visual anchor. It does this after a character has drifted. WHAT: [`../PRODUCT.md`](../PRODUCT.md). HOW: [`../AGENTS.md`](../AGENTS.md).

## Where this repo lives

The record is GitLab `coachhype/continuity-bible` (the remote named `origin`). Every branch happens there. So does every merge request. So does every merge. GitHub `github.com/enclave402/continuity-bible` (the remote named `github`) is the publish target. It gets finished `main` from `bash scripts/publish-to-github.sh`. Nothing else goes there.

It stays private until the owner opens it (Owner, 2026-11-02: "I'm not ready to make the repo public yet. So we should be using GitLab."). Going public is one command when he does: `gh repo edit enclave402/continuity-bible --visibility public`. Reasons: [Repository norms](4-explanation/REPOSITORY-NORMS.md) section 8.

## 1. Learn (`1-tutorials/`)

- [Start here: one scene, two characters, a browser chatbot](1-tutorials/START-HERE.md). Write two characters into the registry. Write a scene with tokens. Render the prompt sheet. Paste it into a chatbot. Name the pictures by hand. Tag them by hand. Run the anchor policies. Record the anchor. No API is used. No model is used.

## 2. Solve (`2-how-to/`)

- [Work from a browser chatbot](2-how-to/HOW-TO-WORK-FROM-A-BROWSER-CHATBOT.md). This is the copy-paste loop. It goes into detail. Names come out of pasted prompts. Files are named by scene. They are also named by order. Hand tags follow set rules. Then come the two drift questions. What must never change? Which costs fewest redraws? Is that the first look or the last look? The engine also has a limit. It cannot do this without embeddings.
- [Emulate art styles across models](2-how-to/HOW-TO-EMULATE-ART-STYLES-ACROSS-MODELS.md). Match an art style. Use any new picture tool. Use three anchor pictures. Add a vocabulary lock. Add spatial proximity. Then run the Jev 5-point [quality gate](4-explanation/concepts/GATE.md).
- [Run an art ledger](2-how-to/HOW-TO-RUN-AN-ART-LEDGER.md). Start a ledger. Log each picture try. Check the file first. Use a picture after that.
- [Gate a plan](2-how-to/HOW-TO-GATE-A-PLAN.md). Turn each phase of a plan into a check. Hold the open items on a list that only shrinks. Done means every check passes.
- [How to audit a story](2-how-to/HOW-TO-RUN-A-STORY-AUDIT.md). Run a [story audit](4-explanation/concepts/STORY-AUDIT.md). It takes five minutes. Flag defects. Use standard checkboxes. Export a JSON receipt. Copy fix prompts. They work in any AI chatbot.
- [Adopt the registry in your repo](2-how-to/HOW-TO-ADOPT-THE-REGISTRY.md). It covers surfaces. It covers token sources. It covers records. Coverage comes next. So do props by id. Contextual forms count too. So do exclusive markers. These fields you may not repeat. You also learn to render built output.
- [Ingest research](2-how-to/HOW-TO-INGEST-RESEARCH.md). Card a document. Index it. Pack it. Extract candidates. Use a local model. Verify the sources. Merge the findings. Then ask.
- [Ingest an analog repo](2-how-to/HOW-TO-INGEST-AN-ANALOG-REPO.md). Cap at three repos per gap. Clone only into scratch. Run a one-page teardown. File findings in research. Delete the clone.
- [Keep continuity from shot to shot](2-how-to/HOW-TO-KEEP-CONTINUITY-SHOT-TO-SHOT.md). Two continuity cards. One shot sheet. Some state carries forward. It does so by itself. Some you decide. You give a reason for those. One block to paste per shot. The gate catches one gap. A reason is missing. It catches a prop. That prop is in the wrong hand. It catches a wrong time. The story contradicts it.
- [Plan a short film in the shot sheet](2-how-to/HOW-TO-PLAN-A-SHORT-FILM.md). An edit block. A color script. A copy file. Each shot gets camera and timing. It also gets timed words. The gate refuses a caption. The caption is too fast. You cannot read it. It refuses a speaker. That speaker is not in the story. It refuses a gap in the cut. It refuses a prompt. That prompt names a work. The work is reference-only. Each compiled block gets CAMERA and TIMING lines. Those lines are the motion prompt. They feed an image-to-video tool.
- [Plan a diorama film with speech balloons](2-how-to/HOW-TO-PLAN-A-DIORAMA-FILM.md). A silent tilt-shift doll film, cut by cut. One shot sheet holds it. The sheet brings its own registry. It brings its own cards. Every word sits in one copy file. The words are laid over the frame. They sit there. They look like HTML balloons. One command renders the shot list. It renders the balloon page too. It refuses a film. That film has wrong cuts. It also refuses wrong reading times. And wrong speakers, facing props or history sources.
- [Retire a spread without losing it, and tell the same story in two orders](2-how-to/HOW-TO-REORDER-AND-RETIRE-SPREADS.md). The story is records and editions. Move a slug and rebuild. Park the picture with a reason. A second telling is one new file. A deleted picture needs a note. The author writes it.
- [Test a change to the words before you make it, and let the machine write the winner back](2-how-to/HOW-TO-TEST-A-CHANGE-BEFORE-YOU-MAKE-IT.md). A named variant of the text. Put it in front of readers. Then the diff. Then the apply step. It writes the winner back as tokens. It proves one thing. The records render as the tested text. A spread the tests want becomes a slot. The author fills that slot. Some things never enter a story. An AI may not write them.
- [Check a simulated reader panel](2-how-to/HOW-TO-CHECK-A-SIMULATED-PANEL.md). A quote must be verbatim. It must sit in the spread it names. A no-read control exists. It throws the quiz out. It does this when it scores. The script writes the paired difference. A second recompute checks it. Simulated answers are not an audience. No human reads them. The script does not pick the winner.
- [Restage an approved panel](2-how-to/HOW-TO-RESTAGE-AN-APPROVED-PANEL.md). Plan the shot. Write a restage record. Edit the approved master once, never an edit of an edit. Check every face.
- [Retire a character](2-how-to/HOW-TO-RETIRE-A-CHARACTER.md). Record the decision on the entry. Search for the token. Give each line a speaker. Restage every picture they were in.
- [Resolve character drift after the fact](2-how-to/HOW-TO-RESOLVE-CHARACTER-DRIFT.md). Produce embeddings. Answer the two drift questions. Or name a policy. Record the anchor. Size the bill to regenerate.
- [Enforce story invariants, affordances, and layered wardrobe](2-how-to/HOW-TO-ENFORCE-STORY-INVARIANTS-AND-AFFORDANCES.md). Stop AI from bringing back plot points. Those points were banished. Stop backwards phones. Break garments into layers. Declare multi-angle [turnaround](4-explanation/concepts/CHARACTER-CARD.md) sheets.
- [Track props and wardrobe](2-how-to/HOW-TO-TRACK-PROPS-AND-WARDROBE.md). Build the prop index. Then check it. Write layered outfits. Write a four-view turnaround. Keep a companion. Give it a collar-tag token.
- [Lock each lead's signature wardrobe](2-how-to/HOW-TO-LOCK-SIGNATURE-WARDROBES.md). Rule SIG-LOCK-001 has two parts. Card data and a check. No character wears a signature item. That item belongs to another lead. Leads never overlap. Live violations are tracked to a task. One engine is shared across repos.
- [Keep a product repo in sync with the bible](2-how-to/HOW-TO-SYNC-A-PRODUCT-REPO.md). One manifest pins a bible commit. It pins a sha256 per copied file. CI fails on a copy. Someone edited it in place. A changed schema moves the pin. A migration goes with it.
- [Migrate a character registry to version 2](2-how-to/HOW-TO-MIGRATE-REGISTRY-V2.md). Move identity facts into one block, keep unfinished visual work visible, and write a new file only after the dry-run report is clear.

## 3. Look up (`3-reference/`)

- [Naming, availability and the parked domain decision](3-reference/NAMING.md). What this project is called, and why. The rejected names are listed. Each has its trademark number. The RDAP sweep for free names. The parked domain decision.
- [Story audit framework](3-reference/STORY-AUDIT-FRAMEWORK.md). The console architecture. The dual-view UX contract. Eight defect types apply. They fit any story. The receipt spec.
- [Model transfer standard](3-reference/MODEL-AGNOSTIC-ART-STYLE-TRANSFER-SSOT.md). The 3-slot reference architecture. The materiality vocabulary lock. The spatial magnet law. The [model-agnostic art style](4-explanation/concepts/MODEL-AGNOSTIC-ART-STYLE.md) [quality gate](4-explanation/concepts/GATE.md).
- [Art run ledger and prompt audit](3-reference/ART-RUN-LEDGER-AND-PROMPT-AUDIT-SSOT.md). The field list. The status steps from pending to wired. The rules the check enforces.
- [Registry fields](3-reference/REGISTRY-FIELDS.md). Every key of `character-registry.json`. Also what the gate does with it.
- [Character spine fields](3-reference/CHARACTER-SPINE-FIELDS.md). The full reference for one character: body, marks, devices, base figure, outfits and every angle.
- [Vision calibration](3-reference/VISION-CALIBRATION-SSOT.md). How the gate finds a face, where it measures, and how every limit is 
computed from real pictures instead of guessed.
- [Normative base-front template](3-reference/NORMATIVE-BASE-FRONT-TEMPLATE-SSOT.md). The first picture of a character pack: its three references, its head-unit measure, its proportion gate, and its hard stop for owner approval.
- [Picture check layers](3-reference/ON-MODEL-CHECK-LAYERS.md). This is the generic [on-model check](4-explanation/concepts/ON-MODEL-CHECK.md). It runs on a new picture. It works layer by layer. The judge role is described. So is its adapter interface. The calibration method.
- [Cross-modal semantic concordance](3-reference/CROSS-MODAL-SEMANTIC-CONCORDANCE.md). This is the standard. It keeps story prose and art in agreement. It enforces the 100-word density ceiling.
- [Continuity issue classes](3-reference/CONTINUITY-ISSUE-CLASSES.md). These are eight ways. A continuity system can go silent. The mechanism that answers each one.
- [Continuity issue classes (operator)](3-reference/operator/CONTINUITY-ISSUE-CLASSES.md). These are the four canonical visual coherence issue classes. They are polarity, precipitation, wardrobe and screen affordance.
- [Ticket burn-down plan, 2026-11-24](3-reference/operator/TICKET-BURN-DOWN-2026-11-24.md). Every open ticket here, the order to work them and the reason for each choice.
- [Intrinsic anatomical laterality](3-reference/INTRINSIC-VS-SCREEN-SPACE-LATERALITY.md). Self-announcing architecture. A camera-space projection matrix. They remove one fault. Diffusion laterality inversion.
- [Prop disposition and visual continuity](3-reference/PROP-DISPOSITION-AND-VISUAL-CONTINUITY-STANDARDS.md). The prop-first index. It has its own fields. Wardrobe layers and turnaround views. The public companion example.
- [Prop and screen orientation standard](3-reference/AFFORDANCE-AND-DEICTIC-PROJECTION-STANDARD.md). Stop backwards phones. Stop upside-down papers. Check the handheld items. They must point toward the character. That is the character who uses them.
- [Customer simulation framework (the one standard)](3-reference/CUSTOMER-SIMULATION-FRAMEWORK.md). This is the full simulated reader run. Readers are blind. Quotes are verbatim. A no-read control. Jev pre-screens and a delayed retention quiz. A schema for the run file.
- [Customer simulation and rapid testing framework](3-reference/CUSTOMER-SIMULATION-AND-TESTING-FRAMEWORK.md). Test candidate words. Test candidate scenes. Test them against simulated customer mindsets. It takes fractions of a second. It uses calibrated decision questions. All this runs first. Slow audience panels come later.
- [Continuity card and shot sheet fields](3-reference/CONTINUITY-CARD-AND-SHOT-SHEET-FIELDS.md). Every field of the cards file. Every field of the shot sheet. The two surface declarations. Every gate check. The compiled block, line by line.
- [The single mutation gate](3-reference/SINGLE-MUTATION-GATE-ARCHITECTURE.md). This is the narrow waist for adds. It also covers updates. Retirements and laterality go through it. The five assertion gates. The story-mutation log.
- [Scene and edition fields](3-reference/SCENE-AND-EDITION-FIELDS.md). Every field of the scene file. Every field of an edition and the parked-art manifest. The built text, line by line. The commands. The three gates. What each one refuses.
- [Variant names and the applied record](3-reference/VARIANTS-AND-THE-APPLIED-RECORD.md). The variants file. The four step shapes. Every refusal. The commands. What apply does, in order. The slot record and the banner. The applied record, field by field.
- [Research layers](3-reference/RESEARCH-LAYERS.md). Card front matter. The findings schema. The sources schema. The retrieval pack contract. The configuration.
- [Film terms glossary](3-reference/FILM-TERMS-GLOSSARY.md). Every film word the shot sheet uses. There are 133 of them in eleven groups (counted by `scripts/film-glossary.mjs`, 2026-11-04). The groups are look, lens, framing, moves, time, editing, scale, light, color, words on screen and delivery. Each word gets plain words. Each word says what it does to the picture. Each gets when to pick it. Each gets the safe answer. Each gets two beginner mistakes. Each gets its source. Each gets the field it fills. Each gets a small sketch. The file also holds the ready-made looks (presets). Built from `scripts/film-terms.v1.json` by `scripts/film-glossary.mjs`.
- [Camera and look explainers, groups A to D](3-reference/CAMERA-AND-LOOK-EXPLAINERS-A-D.md). This says where the first 73 glossary entries came from. The record of how they were researched. They were read-checked. They were dry-run. The entries now live in the film terms glossary.
- [Time, editing and scale explainers, groups E to G](3-reference/TIME-EDITING-AND-SCALE-EXPLAINERS-E-G.md). How the 19 time, editing, scale and staging entries were researched. They were read-checked. They were dry-run. It includes one test. A beginner passed the timing test. The reference was written before the run.
- [Light, color, captions and delivery explainers, groups H to K](3-reference/LIGHT-COLOR-CAPTIONS-AND-DELIVERY-EXPLAINERS-H-K.md). How the 38 light, color, words-on-screen and delivery entries were researched. They were read-checked. They were dry-run. Also how a color choice maps to design tokens.
- [Wardrobe exclusivity invariant](3-reference/WARDROBE-EXCLUSIVITY-INVARIANT.md). One owner per signature item. Every other character carries it. It sits in their avoid list. The troubleshooting ladder.
- [Universal facial DNA](3-reference/FACIAL-DNA-AND-CHARACTER-CONTINUITY-SSOT.md). These are the five facial fields. Every person in the registry carries them. No two are alike. The troubleshooting ladder.
- [Receipt replay and anti-fraud integrity](3-reference/INTEGRITY-REPLAY-SSOT.md). A receipt is real only if measuring the picture again gives the same numbers. The rules, the codes and the one command that checks them.
- [Concept index](3-reference/CONCEPT-INDEX.md). Every process term this repo explains, by its plain word. Each term has its industry words too. Each term has one page. A doc links to it. It does this the first time it uses the term. `scripts/check-docs.mjs` checks that.
- [Parts map](3-reference/PARTS-MAP.md). Every script, schema, data file and doc in this repo. Each has its own one-line "What this is". Generated by `scripts/parts-map.mjs`. `scripts/check-self-explaining.mjs` fails when it is out of date.
- [Launch readiness, 2026-10-20](3-reference/LAUNCH-READINESS-2026-10-20.md). The proposed repo description and topics. The launch steps, in order. The decisions left to the owner.

## 4. Understand (`4-explanation/`)

- [SEO and discovery](4-explanation/SEO-AND-DISCOVERY.md). The one search term this project aims at. Every surface it is planted on. The related surfaces that may carry it.
- [Operating constitution](4-explanation/OPERATING-CONSTITUTION.md). The binding rules for code tools in this project. Receipts or silence, fail-stop, append-only reality, and mandatory disagreement.
- [Repository norms](4-explanation/REPOSITORY-NORMS.md). How a public [SSOT](4-explanation/concepts/ONE-HOME-FOR-EACH-FACT.md) repo is run. Nothing private. Nothing hardcoded. Docs by intent. Gates at the git boundary. Any agent and any model.
- [Before & After showcase](SHOWCASE.md). A gallery of mistakes. AI picture tools make them. Each sits next to its fix. It says what broke. It says what stopped it. A record, token or gate. Generated from `showcase/cases/` by `scripts/showcase.mjs`. Open `../showcase.html` in a browser for the slider view.
- [Lessons](LESSONS.md). One lesson from each product research entry. The line names one element. It is a framework element. That element's public state. Generated by `scripts/lessons-feed.mjs`.
- [Before and after: a drifted lead](4-explanation/BEFORE-AND-AFTER-A-DRIFTED-LEAD.md). The engine runs on the published story's own drift. It shows the pictures. Her 85 scenes found by token. The faces tagged by hand. Every policy's bill, side by side. The cheap one ratifies the drift. The anchor recorded. The first pair redone.
- [Folder map for the six number bands](4-explanation/decimal-structure-evaluation.md). Every top folder and root file, with a band and a file count. The paths a move would break.
- Concepts (one page per term; list and lint data in `_registry/concept_index.json`). [Character card](4-explanation/concepts/CHARACTER-CARD.md). [Brief](4-explanation/concepts/BRIEF.md). [One home for each fact](4-explanation/concepts/ONE-HOME-FOR-EACH-FACT.md). [Asset library](4-explanation/concepts/ASSET-LIBRARY.md). [Approval steps](4-explanation/concepts/APPROVAL-STEPS.md). [Made-by record](4-explanation/concepts/MADE-BY-RECORD.md). [Second checker](4-explanation/concepts/SECOND-CHECKER.md). [Done-when list](4-explanation/concepts/DONE-WHEN-LIST.md). [Backslide](4-explanation/concepts/BACKSLIDE.md). [Rules the computer checks](4-explanation/concepts/RULES-THE-COMPUTER-CHECKS.md). [Gate](4-explanation/concepts/GATE.md). [Mistake-proofing](4-explanation/concepts/MISTAKE-PROOFING.md). [Required reviewers](4-explanation/concepts/REQUIRED-REVIEWERS.md). [Stale docs](4-explanation/concepts/STALE-DOCS.md). [Root cause and lasting fix](4-explanation/concepts/ROOT-CAUSE-AND-LASTING-FIX.md). [Fresh render, not a patch](4-explanation/concepts/FRESH-RENDER-NOT-A-PATCH.md). [Self-explaining part](4-explanation/concepts/SELF-EXPLAINING-PART.md). [Two masters](4-explanation/concepts/TWO-MASTERS.md). [Shrink-only list](4-explanation/concepts/SHRINK-ONLY-LIST.md). [Reading grade](4-explanation/concepts/READING-GRADE.md). [On-model check](4-explanation/concepts/ON-MODEL-CHECK.md). [Golden set](4-explanation/concepts/GOLDEN-SET.md). [Model-agnostic art style](4-explanation/concepts/MODEL-AGNOSTIC-ART-STYLE.md). [Character art log](4-explanation/concepts/CHARACTER-ART-LOG.md). [Design canon](4-explanation/concepts/DESIGN-CANON.md). [Panel contract](4-explanation/concepts/PANEL-CONTRACT.md). [Story audit](4-explanation/concepts/STORY-AUDIT.md). [Voice card](4-explanation/concepts/VOICE-CARD.md). [Face fingerprint](4-explanation/concepts/FACE-FINGERPRINT.md).
- The decisions are below.
  - [ADR-001 Public repository norms](4-explanation/decisions/ADR-001-public-repository-norms.md).
  - [ADR-002 The research process lives in the repo and runs on a local model](4-explanation/decisions/ADR-002-research-process-in-repo.md).
  - [ADR-003 Continuity gate extensions for the recorded issue classes](4-explanation/decisions/ADR-003-continuity-gate-extensions.md).
  - [ADR-004 Retrospective anchor policy for drifted characters](4-explanation/decisions/ADR-004-retrospective-anchor-policy.md).
  - [ADR-005 Continuity cards and a shot sheet carry state from shot to shot](4-explanation/decisions/ADR-005-continuity-card-and-shot-sheet.md).
  - [ADR-006 The story is records and editions, and a retirement is never a deletion](4-explanation/decisions/ADR-006-story-as-records-and-editions.md).
  - [ADR-007 A change to the words is a named variant of the rendered text, written back by the machine that measured it; a new spread is a slot whose words are the author's](4-explanation/decisions/ADR-007-variants-round-trip-and-owners-words.md).
  - [ADR-008 Simulated panel checks verify quotes, a no-read control and a paired difference, and do not decide the winner](4-explanation/decisions/ADR-008-simulated-panel-checks.md).
  - [ADR-009 Film fields for camera, timing, scale, grade, lighting and overlays enter the shot sheet as optional blocks](4-explanation/decisions/ADR-009-motion-cinematography-and-overlays.md).
  - [ADR-010 Every film field explains itself: one glossary, plain help where you type, presets, sketches and an eighth-grade dry run](4-explanation/decisions/ADR-010-film-fields-explain-themselves.md).
  - [ADR-011 No story can turn a rule off; an old gap is dated, counted and can only shrink](4-explanation/decisions/ADR-011-no-off-switch-for-rules.md).
  - [ADR-012 A voice card on the character entry](4-explanation/decisions/ADR-012-voice-card.md).
  - [ADR-013 Card lines that know age](4-explanation/decisions/ADR-013-card-lines-that-know-age.md).
  - [ADR-014 The character spine](4-explanation/decisions/ADR-014-character-spine.md).
  - [ADR-015 One character record](4-explanation/decisions/ADR-015-one-character-record.md). The map of where every character fact goes, with a [click-through explainer](4-explanation/CHARACTER-RECORD.html).
  - [ADR-016 Analog repo teardown and amnesiac UX](4-explanation/decisions/ADR-016-analog-repo-teardown-and-amnesiac-ux.md). How we borrow patterns from open-source analogs without scope creep.
  - [ADR-017 Analog synthesis and temporal spine](4-explanation/decisions/ADR-017-analog-synthesis-and-temporal-spine.md). Which ideas from Wolfden, OnlyWorlds, Kitsu, and deep research we adopt, adapt, defer, or reject.

## Not here

`c4/` and `arc42/` stay empty until a doc earns them. The research corpus lives in [`../research/`](../research/README.md), not under docs.
