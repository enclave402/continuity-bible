---
title: ADR-003 Continuity gate extensions for the recorded issue classes
doc_id: adr-003-continuity-gate-extensions
triadic_leg: diataxis
diataxis_mode: understand
canonical_path: docs/4-explanation/decisions/ADR-003-continuity-gate-extensions.md
status: active
last_reviewed: 2026-10-17
canonical: true
what: This record adds seven gate rules to the registry, one for each way the check went silent.
why: A log of eight continuity issues showed what the gate missed, so each one now has a rule.
how: Read each numbered rule, then declare the one your project needs in its registry.
next: Read docs/3-reference/operator/CONTINUITY-ISSUE-CLASSES.md to match a rule to an issue.
---

# ADR-003: the registry gains declared mechanisms for each way the continuity system was found to go silent

**Status:** accepted, 2026-10-17.
**Deciders:** the owner kept a dated log of issues. The issues came from production use of the registry. The owner asked for fixes. The fixes were to use best practices in the public repo. They served everyone. They were then applied privately. The agent designed the mechanisms.

## Context

Eight issues were logged on 2026-10-17. The team was planning an art program. It ran against this registry and its sibling continuity system. Here are the issues. Run notes had written-out names outside the gate. A scene description was duplicated across two data files. A prop was matched by substring. It stopped matching after a paraphrase. A stage-dependent attribute was never compiled. Records of two kinds were forced through one template. A story-day label contradicted its scene text. A program-data rule covered one file of three. Dated prompt records failed by design after a rename. The catalogue is [CONTINUITY-ISSUE-CLASSES.md](../../3-reference/CONTINUITY-ISSUE-CLASSES.md).

Each fix in the log was specific to one file of one project. The owner's rule for this repo is this. Nothing is hardcoded. Every flow adapts to the user's data.

## Decision

Add to the registry, the resolver and the gate, each as a declaration the project writes:

1. **Contextual forms** (`forms.<name> = { by, values }`): a token variant picked by a field of the unit being resolved. `resolveDeep` gives every object's strings that object's own scalar fields as context. No match and no default throws, naming the field. Every variant is a protected label (tokenize migrates it; the gate refuses it written out). Answers class 4.
2. **Props by id** (`kind: "prop"`, `props` as a default label field, `prompt_tokens`, `negative_tokens`): a scene lists its objects as it lists its cast; compilers read the entry. Answers class 3.
3. **Forbidden duplicate keys** (`surfaces[].forbid_keys`): an entry holding a key another file owns fails. Answers class 2.
4. **Exclusive markers** (`surfaces[].exclusive_markers`): declared vocabularies per value of a scene field; text using another value's words fails. Answers class 6.
5. **Coverage** (`coverage.ignore`, `coverage.strict`): every tracked text file is a surface, a token source, a record or ignored; any other file that names a character is reported. Answers classes 1 and 7.
6. **Render** (`scripts/render.mjs`): token sources render to built output with names, per-scene context applied, unknown tokens fatal. Answers classes 1 and 8 together with `records`.
7. Class 5 (record kinds) is a pattern, not an engine feature: a `kind` discriminator with one template per kind, validated by schema. It is documented, with the registry's own typed records as the shape.

The example registry, scene file and art manifest exercise every mechanism. The tests plant one problem at a time. Then they expect the gate to name it.

## Consequences

- The private project adopts these by editing its registry (globs for its program data, `forbid_keys` on its art manifest, `props` ids on its scenes, a contextual form for its stage-dependent prop, markers for time of day) and by routing its run-notes generator through `render.mjs`. No private data entered this repository to make that possible.
- The gate's output now always answers "is this file checked?": unclassified files are listed as gaps until declared, and `strict` turns them into failures.
- A stage, day or time dimension that lives one level above the scene needs the builder to copy that one scalar onto the scene before resolving; the exclusive markers keep that copy from contradicting the text.
- Substring matching of names in prose is not available anywhere in the engine, on purpose.

## Amendment, 2026-10-18: a token source may not hold a broken token, and render checks it too

**Context.** An eighth-grade dry run found something. The gate passed `{{june-okafer}}`, a misspelled id. It passed `{{zara:look}}`, an id not in the registry. It passed two lookalikes too, `{{June-okafor}}` and `{{ june-okafor }}`. The lookalikes also passed `render.mjs`. They reached the chatbot as written. The token pattern does not match them. Render also skipped the gate's typed-name check. So a reader who rendered without checking pasted a typed name.

**Decision.** Take every file listed under `token_sources`. The gate fails a token whose id is not a registry id. It also fails an id that is not a continuity-card key. It suggests the closest id. It fails a form the entry does not have. It fails any `{{...}}` that is not a well-formed token. It suggests the token to write. A `token_sources` entry may set `other_placeholders: true`. Use that for a file whose other placeholders belong to another template tool. Its typed names are still checked. `render.mjs` runs the same checks on a declared token source. It does this before it writes anything. It finds the file by its name on disk. A case-insensitive disk opens `Scene-01.md` for `scene-01.md`. It checks a file that matches a `token_sources` glob only when case is ignored. It says why the gate did not. Registry and tags files that are not valid JSON are reported. The report gives the file, the real line and the usual causes in plain words. One reader does this: `parseJson` in `names.mjs`, used everywhere.

Later the same day, a third dry run added more. A registry name typed in capital letters (`JUNE`) is a typed name. A listed token source fails if it is empty. It also fails if it holds the paste command instead of its text. Near-tokens fail. Those are single braces around an id, an unmatched brace or a tripled brace. An invalid character id is reported with the id to use. It is never offered as a fix. A registry saved as `Character-Registry.json` is read under its real name. That holds on a case-insensitive disk. The name is reported.

**Consequences.** What the gate refuses can no longer reach a chatbot through render. Surfaces keep their existing token resolution. Those are scene files, cards and prose data. They are not double-reported. Some private consumers use token sources with another tool's placeholders. Those entries add `other_placeholders: true`.
