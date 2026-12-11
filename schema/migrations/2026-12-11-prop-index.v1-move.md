# Migration note: prop-index.v1.schema.json moved under schemas/

**What changed:** prop-index.v1.schema.json moved from `scripts/` to `schemas/`. Its bytes did not change.
**Why:** one schema, one home. A second copy under `scripts/` breaks INV-034.
**What a reader must do:** load it through `resolveSchema("prop-index.v1.schema.json")`. In a pinned story repo the copy sits in the engine folder, so the same call works.
**Next step:** run `npm run verify`.

Schema: prop-index.v1.schema.json (Materialized Inverted Prop Index, version 1).
Date: 2026-12-11.
