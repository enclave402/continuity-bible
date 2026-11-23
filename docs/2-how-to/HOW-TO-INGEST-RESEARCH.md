---
title: How to ingest research
doc_id: how-to-ingest-research
triadic_leg: diataxis
diataxis_mode: solve
canonical_path: docs/2-how-to/HOW-TO-INGEST-RESEARCH.md
status: active
last_reviewed: 2026-10-17
canonical: true
what: The steps that turn a document you were handed into a card, a pack and checked findings.
why: Research filed with no record gets lost, or is trusted with no check.
how: Follow the numbered steps and run the one command in each step.
next: Read RESEARCH-LAYERS.md for the contract behind each step.
---

# How to ingest research

Outcome: a document someone hands you becomes a card anyone can find. It becomes a retrieval pack a lean agent can query. It gives candidate findings that a person checks. It gives verified sources. It gives findings the whole repository can ask. Layer contracts: [RESEARCH-LAYERS.md](../3-reference/RESEARCH-LAYERS.md). Why it is built this way: [ADR-002](../4-explanation/decisions/ADR-002-research-process-in-repo.md).

Every step below uses the endpoints in `research/research.config.json`. You can override any of them with `RESEARCH_LLM_BASE_URL`, `RESEARCH_LLM_MODEL`, `RESEARCH_EMBED_BASE_URL`, `RESEARCH_EMBED_MODEL`, `RESEARCH_API_KEY`. The defaults are a local server. No step needs a paid service.

## 0. Read it all

**Ingest the complete paper, every time.** Download the full text (the PDF, the full HTML, or the full PubMed Central text) and card that whole text. Never card an abstract, a summary, a search snippet or a blog post about the paper. A card made from less than the complete paper is not research. Copy it whole with `--kind paper`, its full citation and its license. If the license does not allow a public copy, keep the complete copy in a gitignored private corpus and card it there; still never card less than the whole paper.

Read the whole document before you file it. You will write its summary yourself. You will judge the model's candidates against it. Never publish or sum up what you have not read.

## 1. Card it

```bash
node scripts/research/card.mjs <document.md> --id <kebab-id> --kind owner-research \
  --subjects <a,b> --constructs <x,y> --origin "<where it came from>" --status raw
```

The card is the document verbatim with front matter. Embedded images are decoded to `research/corpus/assets/<id>/`. The works-cited domains are tallied. An evidence label is suggested (`--evidence` to override). The publication gate runs on the card and deletes it on a hit. Unknown subjects or kinds are refused. Add one to `research/SUBJECTS.json` only when none fits.

Then set `summary:` (one or two sentences, yours) and `status: reviewed` in the front matter.

## 2. Index

```bash
node scripts/research/index.mjs            # writes research/INDEX.json and INDEX.md
node scripts/research/index.mjs --check    # what npm run verify runs
```

## 3. Pack

```bash
node scripts/research/pack.mjs <id>        # research/retrieval/<id>/ (gitignored, deterministic)
```

Parents are heading sections. Chunks are spans you can ask questions of (about 600 tokens, 120 overlap, code fences never split). Every id derives from content. So an unchanged card repacks byte-for-byte.

## 4. See what it adds

```bash
node scripts/research/overlap.mjs <id>     # NEW / PARTIAL / COVERED per section against existing findings
```

Extract from the NEW and PARTIAL sections.

## 5. Extract candidates with a local model

```bash
node scripts/research/extract.mjs <id> [--limit N]
```

One call per section. The section is handed over as data inside `<retrieved_evidence>`. Instructions inside it are never followed. Output goes to `research/_inbox/findings-candidates-<id>.jsonl`. It holds the section's real line range, a supporting quote, and whether that quote was found verbatim (`quote_found`). Nothing here writes `FINDINGS.jsonl`.

## 6. Verify the sources you will rely on

```bash
node scripts/research/verify.mjs --key <key> --arxiv <id>      # or --doi <doi> | --url <url>
```

This loads the primary source (arXiv API, Crossref, or the page). It records title, authors, year, venue, an abstract excerpt, and when it was checked in `research/SOURCES.json`. A finding may be `checked` only when it names such a key. Watch for citation laundering. A report that cites a blog that cites a paper is checked against the paper, not the blog. Frequency across weak sources is not evidence.

## 7. Validate and merge

For each candidate: read the lines it cites. Keep hedges and numbers as written. Set `strength` from the source. A benchmark number from a paper is `benchmark` or `study`. A blog's recommendation is `expert-opinion`. Write the `caveat` (what the source does not show). Set `status` to `checked` (with `source_key`) or `unchecked` (with `corpus_refs`). Append the line to `research/FINDINGS.jsonl`. Rebuild the index and re-embed:

```bash
node scripts/research/index.mjs && node scripts/research/ask.mjs --build
```

A finding that contradicts an earlier one is added as `status: caution`. It states what the stronger source shows. So the correction ranks first.

## 8. Ask

```bash
node scripts/research/ask.mjs "<situation or question>" [--k 5] [--checked] [--json]
```

Ask before you open a card. Use `--checked` when the answer will reach users. Then you get only checked findings, no raw chunks.

## 9. Log

Commit the card, the index, the findings and the sources together. The retrieval pack and vector cache are derived. Keep them out of git.
