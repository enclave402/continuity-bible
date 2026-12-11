# Migration note: signature-lock.v1.schema.json moved under schemas/

**What changed:** signature-lock.v1.schema.json moved from `scripts/` to `schemas/`. Its bytes did not change.
**Why:** one schema, one home. A second copy under `scripts/` breaks INV-034.
**What a reader must do:** load it through `resolveSchema("signature-lock.v1.schema.json")`. In a pinned story repo the copy sits in the engine folder, so the same call works.
**Next step:** run `npm run verify`.

Schema: signature-lock.v1.schema.json (Signature lock and face lock, version 1 (SIG-LOCK-001)).
Date: 2026-12-11.
