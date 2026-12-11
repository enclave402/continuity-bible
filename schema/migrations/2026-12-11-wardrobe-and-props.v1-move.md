# Migration note: wardrobe-and-props.v1.schema.json moved under schemas/

**What changed:** wardrobe-and-props.v1.schema.json moved from `scripts/` to `schemas/`. Its bytes did not change.
**Why:** one schema, one home. A second copy under `scripts/` breaks INV-034.
**What a reader must do:** load it through `resolveSchema("wardrobe-and-props.v1.schema.json")`. In a pinned story repo the copy sits in the engine folder, so the same call works.
**Next step:** run `npm run verify`.

Schema: wardrobe-and-props.v1.schema.json (Wardrobe and Props Registry, version 1).
Date: 2026-12-11.
