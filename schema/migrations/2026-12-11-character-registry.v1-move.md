# Migration note: character-registry.v1.schema.json moved under schemas/

**What changed:** character-registry.v1.schema.json moved from `scripts/` to `schemas/`. Its bytes did not change.
**Why:** one schema, one home. A second copy under `scripts/` breaks INV-034.
**What a reader must do:** load it through `resolveSchema("character-registry.v1.schema.json")`. In a pinned story repo the copy sits in the engine folder, so the same call works.
**Next step:** run `npm run verify`.

Schema: character-registry.v1.schema.json (Character registry (authority file), version 1).
Date: 2026-12-11.
