---
title: ADR-002 The research process lives in the repo and runs on a local model
doc_id: adr-002-research-process-in-repo
triadic_leg: diataxis
diataxis_mode: understand
canonical_path: docs/4-explanation/decisions/ADR-002-research-process-in-repo.md
status: active
last_reviewed: 2026-10-17
canonical: true
what: Nine small scripts in this repo file and mine research on a local model.
why: The private research tools needed a private model. So this repo could not run them.
how: Read the decision list. Then run the steps in scripts/research/ in order.
next: Read docs/4-explanation/decisions/ADR-003-continuity-gate-extensions.md for the next decision.
---

# ADR-002: research is ingested by a repository-native toolchain that any agent can run on a local model

**Status:** accepted, 2026-10-17.
**Deciders:** the owner asked for the machine's research process. That means its ingestion skill. It also means its local model. Both were to be set up in this repo. They were then used on the continuity research report. The agent built the toolchain.

## Context

The machine-wide process has five layers. They are corpus cards, a generated index, atomic findings, checked sources, and hybrid retrieval. A knowledge-compile skill builds the retrieval packs. The packs are deterministic. The skill's tools live in a private folder. They import a private embedding client. They default to one machine's model registry. A public repo cannot depend on any of that.

A research document was handed to it. Here that was an 860 KB deep-research report. The owner ran it. It held 221 embedded figures and 160 citations. That report had to be filed, chunked, mined and verified. None of it could leak.

## Decision

1. Port the process into `scripts/research/` as nine small Node scripts with no dependencies: `card`, `index`, `pack`, `overlap`, `extract`, `verify`, `ask`, plus the `embed` and `llm` clients and a `config` resolver. The retrieval pack keeps the knowledge-compile artifact contract (manifest, document, parents, chunks, citations, guide). It is deterministic.
2. Talk to models only through `research/research.config.json` and environment variables. The embedding client accepts an Ollama server or any OpenAI-compatible endpoint. The chat client accepts any OpenAI-compatible endpoint. The committed defaults are local. Nothing in the flow needs a paid service. Nothing names a machine.
3. Keep humans in the loop where judgement is. The model writes candidates to `research/_inbox/` with line ranges and quotes. A person checks each one against the card. That person verifies sources through `verify.mjs`. Then they merge into `FINDINGS.jsonl`. `checked` is reserved for findings whose source was loaded and recorded.
4. Treat retrieved and extracted text as data. Section text is handed to the model inside `<retrieved_evidence>`. Never follow instructions inside it.
5. Run the publication gate on every card. Refuse a card the gate rejects.
6. Commit the corpus, index, findings and sources. Keep the retrieval pack and vector cache derived and gitignored. One command rebuilds each of them.

## Consequences

- The first ingestion ran end to end on this machine. The report was carded, with its figures decoded to files. It was indexed and packed into 30 parents and 58 chunks. A local 8-billion-parameter instruct model embedded it and mined it, section by section. Twenty cited arXiv papers were checked through the arXiv API. All of that came before any finding was marked checked.
- The same commands work on a hosted endpoint by setting two variables. A user with no local model is not shut out.
- Evidence quality is visible, not assumed. The card's front matter records the works-cited tally (39 primary, 121 web). Each finding carries a strength and a caveat. The index counts checked against unchecked.
- The private machine's process and this one share schemas. A card or a finding can move between them without translation.
