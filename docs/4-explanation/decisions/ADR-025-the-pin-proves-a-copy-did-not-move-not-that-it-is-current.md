# ADR-025: the pin proves a copy did not move, not that it is current

**What this is:** the decision that a pinned manifest proves bytes match a commit, and a second check proves the commit is current.
**Why it exists:** a downstream repo had 86 pins, 63 current, 15 drifted and 8 that pointed at files the bible no longer holds. A hash alone cannot see that.
**How to use it:** run `node scripts/check-pin-closure.mjs` in the bible, and `--check` with `CONTINUITY_BIBLE_DIR` set in the story repo.
**Next step:** pull again when the currency check names a stale pin, or retire the pin with a reason.

## Decision

Propagation keeps three checks apart:

1. **Integrity.** Each pinned copy matches the sha256 in the manifest. It works with no bible present.
2. **Closure.** The manifest pins every file an engine file imports, once. `scripts/check-pin-closure.mjs` proves it.
3. **Currency.** In the story repo, `--check` with `CONTINUITY_BIBLE_DIR` fails when the pinned commit is behind.

## Why

A pin answers "is this the byte I copied?" It does not answer "is this the byte I should copy now?" Treating one as the
other is how a repo runs a gate that was fixed upstream a month ago.

## Consequences

- The 87-row template is checked for closure in `npm run verify` through gate G31.
- The downstream round trip is proved in `test/sync-continuity-ssot.test.mjs`: pull, check, hand-edit one line, fail, restore, pass.
- A file that appears in two manifests with two hashes must fail. The closure check names a duplicate source.

## Also called

pin currency, vendoring drift, stale pin.
