---
id: character-reference-standards
title: "Character reference standards: what each outside source says"
kind: pointer
subjects: ["identity-locking", "wardrobe-props-anatomy", "narrative-ssot"]
constructs: ["scars marks and tattoos", "anthropometry", "Monk Skin Tone scale", "expression sheet", "master data management", "golden record", "aggregate root", "ISO 8601"]
evidence: verified-key
source_keys: ["ansi-nist-itl-1-2011-update-2013", "nist-ncic-code-tables-2010", "iso-7250-1-2017", "google-monk-skin-tone-scale-2022", "halpern-2003-whole-body-photography-poses", "ekman-1992-basic-emotions", "rfc-3339-dates", "ibm-master-data-management", "fowler-ddd-aggregate"]
origin: "outside sources loaded and read 2026-11-29 by a coding agent for the character spine; each recorded in SOURCES.json by verify.mjs"
origin_title: "Character reference standards: what each outside source says"
captured: 2026-11-29
status: reviewed
summary: "Pointer card for the outside standards behind the character spine and the character record: NIST SMT records and NCIC codes for marks, ISO 7250-1 for body measurements, the Monk Skin Tone scale, Halpern 2003 whole-body poses, Ekman 1992 basic emotions, RFC 3339 dates, master data management and DDD aggregates. Each with what it does not show; the authority file, hair typing and somatotype stay unverified."
source_sha256: 5c2c31613faeffe0c7417555cb212adb85772ca944e0854ca73c0b7b38f74c6c
source_words: 870
citations: 0
cited_primary: 0
cited_web: 0
figures: 0
---
# Character reference standards: what each outside source says

This card is a pointer, not a copy. It lists the outside standards behind the character spine (`docs/3-reference/CHARACTER-SPINE-FIELDS.md`) and the character record (ADR-014, ADR-015). For each it gives the citation, what the source says in this card's own words, what the spine uses it for, and what the source does not show. Each source was loaded on 2026-11-29 by `scripts/research/verify.mjs` and recorded in `research/SOURCES.json` under the key given.

## Scars, marks and tattoos (SMT)

- **Citation:** Wing, B. J. (2013). *Data Format for the Interchange of Fingerprint, Facial and Other Biometric Information*, ANSI/NIST-ITL 1-2011 Update 2013, NIST Special Publication 500-290 Edition 2. doi:10.6028/NIST.SP.500-290e2. Key `ansi-nist-itl-1-2011-update-2013`.
- **What it says:** the standard defines a Type-10 record that carries facial images and images of scars, marks and tattoos, each described with a coded body location, so agencies can exchange identity records.
- **Used for:** `spine.marks[]`: every mark is a record with a kind and a body location.
- **What it does not show:** anything about drawing or about fiction. We borrow the category and the idea of a coded body location, not the record format.

- **Citation:** NIST, archived NCIC code tables (2010). https://www.nist.gov/document/ansi-nistarchived2010nciccodespdf. Key `nist-ncic-code-tables-2010`.
- **What it says:** the code tables give each scar, mark or tattoo a descriptive label and a code per body location, and they class physical impairments with scars.
- **Used for:** the body-region list in `$defs.body_region`.
- **What it does not show:** the current NIEM code set. The spine's region list follows the idea but was not checked code by code (UNVERIFIED).

## Body measurements

- **Citation:** BS EN ISO 7250-1:2017, *Basic human body measurements for technological design. Part 1: Body measurement definitions and landmarks*. BSI catalogue page. Key `iso-7250-1-2017`.
- **What it says:** the standard defines basic body measurements and landmarks, such as stature, sitting height and breadths, for design work and for comparing populations.
- **Used for:** `spine.body.height_cm` (stature), `seated_height_cm` and the names in `measurements_cm`.
- **What it does not show:** the measurement list itself, which is paywalled. Only the catalogue page was read.

## Skin tone

- **Citation:** Google, "Improving skin tone representation across Google" (2022). Key `google-monk-skin-tone-scale-2022`.
- **What it says:** the Monk Skin Tone scale is an open 10-shade scale made with sociologist Ellis Monk, released under CC BY 4.0, for building and testing technology across skin tones.
- **Used for:** `spine.body.skin.monk_scale`, paired with an exact hex and an undertone.
- **What it does not show:** a link between a shade and a race. Google warns against reading one into it.

## Whole-body views

- **Citation:** Halpern, A. C. and others (2003). Standardized positioning of patients (poses) for whole body cutaneous photography. PubMed 14512902. Key `halpern-2003-whole-body-photography-poses`.
- **What it says:** a set of standard body poses for whole-body skin photography, built from the literature and an expert panel, so every mark can be found and compared over time.
- **Used for:** the idea behind required views on both sides of the body, and the body map.
- **What it does not show:** the number of poses. Only the abstract was read.

## Expressions

- **Citation:** Ekman, P. (1992). An argument for basic emotions. *Cognition and Emotion*, 6(3-4). doi:10.1080/02699939208411068. Key `ekman-1992-basic-emotions`.
- **What it says:** a small set of basic emotions (anger, fear, sadness, enjoyment, disgust, surprise) each have a distinct facial signal.
- **Used for:** the seven expression-sheet slots: neutral plus six.
- **What it does not show:** that the signals are universal. Later work disputes this, so the list is used only to choose slots.

## Dates

- **Citation:** Klyne, G. and Newman, C. (2002). RFC 3339, *Date and Time on the Internet: Timestamps*. Key `rfc-3339-dates`.
- **What it says:** the open internet profile of ISO 8601. Dates are written YYYY-MM-DD, largest unit first, so they sort and compare without ambiguity.
- **Used for:** `spine.identity.born` and the era years.
- **What it does not show:** the full ISO 8601 standard, which is paywalled.

## The one record

- **Citation:** IBM, "What is master data management?". Key `ibm-master-data-management`.
- **What it says:** master data management keeps one trusted, consistent record (a golden record) of each core entity, which every system uses instead of its own copy.
- **Used for:** the character record as the golden record (ADR-015).
- **What it does not show:** anything about stories. It is a vendor explainer (expert opinion).

- **Citation:** Fowler, M., "DDD_Aggregate". Key `fowler-ddd-aggregate`.
- **What it says:** in domain-driven design, an aggregate is a cluster of objects treated as one unit. Outside code holds references only to its root, which keeps the whole consistent.
- **Used for:** the character as aggregate root: marks, devices, outfits and pictures belong to it, and other files refer to it by id.
- **What it does not show:** Evans's book itself. This is an expert's explainer of it.

## Not checked

- **Authority file:** the Library of Congress pages refused automated reading (HTTP 403 on two URLs), so the authority-file comparison is UNVERIFIED.
- **Hair typing chart (1A to 4C) and the somatotype scale:** common practice, with no primary source opened yet (UNVERIFIED).
- **Eight-view turnaround in an A-pose:** see finding `accp-20` (unchecked) and `eadp-11` (checked, four views).
