# Migration note: jev-system-one.v1.schema.json moved under schemas/

**What changed:** jev-system-one.v1.schema.json moved from `scripts/` to `schemas/`. Its bytes did not change.
**Why:** one schema, one home. A second copy under `scripts/` breaks INV-034.
**What a reader must do:** load it through `resolveSchema("jev-system-one.v1.schema.json")`. In a pinned story repo the copy sits in the engine folder, so the same call works.
**Next step:** run `npm run verify`.

Schema: jev-system-one.v1.schema.json (JEV System One Decision Primitives and Narrative Questions Schema, Version 1).
Date: 2026-12-11.
