# Open loops: unresolved placement and documentation debt

**What this is:** the list of open loops: doc questions nobody has settled yet.

**Why it exists:** an open question written down is not lost when the chat that raised it ends.

**How to use it:** read one line per item: the date, what it is, where it sits, and what would close it.

**Next step:** pick one item, close it, and remove its line in the same change.

One line per item: date, what, where it sits now, what would resolve it. Remove a line when it is resolved. Say so in the pull request.

- 2026-10-17: the system that `visual_continuity` points to now has a public form. That form is cards and a shot sheet (ADR-005, `examples/continuity/`). The private manifest shape stays its own surface type. That type is `visual_continuity`, `continuity_file`, and a `continuity` surface keyed by `scene_name`. You can close this in two ways. One: export the private matrix as cards and shots. Two: write down the mapping.
- 2026-10-17: ADR-005 was designed before `research/corpus/prompts/continuity-norms-and-structures-prompt.md` ran. Every choice below needs a check against a finding id from that card. First the card must be written, extracted and checked:
  - wardrobe layers (`outer`, `top`, `bottom`, `shoes`) against a costume plot's own categories.
  - `marks` against make-up and effects continuity;
  - `accessories` as a list apart from wardrobe;
  - the story day as the unit of the card, in film, animation and comics;
  - a reason on every change, and whether it should reach the prompt. A script supervisor's notes show what a reason really records.
  - shot size words (`wide`, `medium`, `close-up`, `two-shot`, `insert`);
  - free-text eyeline and position, or fields for screen direction and the 180-degree rule.
  - how a day's state moves from scene to scene by file order, with no timeline, and how it resets at a day break.
  - the AVOID line, built from markers that name the other time's and place's words, on today's hosted tools.
  - labelling people CHARACTER 1, 2 in the block, not by name;
  - the render surface fields (`style_lock`, `must_keep`, `exclude`, `size`, `no_text`, `hands_rule`, ADR-005 amendment) against a style guide's fields.
  - those same fields against a [model sheet](../4-explanation/concepts/CHARACTER-CARD.md)'s fields and a colour script's fields.
  - the two-word rule for what counts as a retyped phrase.
- 2026-10-17: the findings layer holds the first set merged from a local model. The checked part covers only sources verified through the arXiv API. To close it: check the conference and vendor sources behind the number limits. Then promote or fix the findings that rest on them.