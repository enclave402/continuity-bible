# Migration note: visual-continuity.v1.schema.json moved under schemas/

**What changed:** visual-continuity.v1.schema.json moved from `scripts/` to `schemas/`. Its bytes did not change.
**Why:** one schema, one home. A second copy under `scripts/` breaks INV-034.
**What a reader must do:** load it through `resolveSchema("visual-continuity.v1.schema.json")`. In a pinned story repo the copy sits in the engine folder, so the same call works.
**Next step:** run `npm run verify`.

Schema: visual-continuity.v1.schema.json (Visual Continuity Manifest, version 1).
Date: 2026-12-11.
