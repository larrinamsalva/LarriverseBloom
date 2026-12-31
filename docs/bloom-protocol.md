# Bloom Protocol — version 1
A project-specific JSON interchange format, not an industry standard. The executable validation contract is [src/portability.js](../src/portability.js) together with the relationship checks in [src/relationships.js](../src/relationships.js). Run npm test for reproducible validation. [examples/first-bloom.json](../examples/first-bloom.json) is fictional original content.

## Garden
Object with exactly schemaVersion (integer 1) and seeds (array, up to 10,000 records). UTF-8 JSON files are limited to 10 MiB. No executable content is evaluated.

## Seed record
| Field | Meaning |
|---|---|
| id | Stable nonblank string, max 128 characters; unique within garden |
| schemaVersion | 1 |
| type | idea, character, story, world, experiment |
| title | Nonblank string, max 120 characters |
| description | String up to 2,000 characters |
| notes | String up to 20,000 characters |
| creator | Nonblank creator/pen name, max 120 characters |
| parentId | null for roots or identifier of another seed in the same file; no cycles |
| tags | Array of up to 100 strings, each up to 120 characters |
| createdAt, updatedAt | Canonical UTC ISO timestamps with milliseconds |
| rights | Creator's explicit rights statement, max 2,000 characters |
| copyOf | Optional source identifier (provenance only, not a live parent reference) |
| contributors | Optional array up to 100 contributor names, max 120 characters each |
| assetRefs | Optional array up to 100 text references, max 2,048 characters each; never fetched |
| extensions | Optional bounded plain JSON object (maximum depth 12 within it; up to 1,000 keys/items per object/array; unsafe prototype keys rejected) |

Unknown fields outside this contract are rejected, not silently discarded. Existing seed creation and editing use the base fields; optional metadata is preserved during supported import/export and edits, not yet editable in the interface. Independent references and revision/remix graphs are future features—not represented by parentId. Import-as-copy remaps all incoming identifiers and internal parents, and records original copy provenance. It is a copy, not a transfer of ownership or a license grant.

## Backup and migration
Export includes saved garden data, not editor drafts, binary assets or external files. Copy the downloaded JSON somewhere safe; browser storage is neither encrypted nor synchronized. A backup contains readable private text, so share it only deliberately. Import validates first and requires review. Conflicts never overwrite; cancel or import all incoming records as newly identified copies. Unsupported schema versions are rejected with no mutation; future migration must be explicit, tested and preserve content. Raw recovery downloads are the original stored text, which may not validate as a backup. Do not clear the original browser storage while attempting recovery.

## Character Grove extension (v0.2 development)
The optional extensions.characterGrove namespace contains version: 1, role, species, appearance, personality, strengths, weaknesses, abilities, backstory, relationships (bounded strings), and links (up to 100 distinct seed IDs). Links are independent references, not ancestry, and may be reciprocal. They must refer to another seed in the same garden; deleting a target removes that reference without deleting the character. Copies remap links to new IDs. Existing v0.1 records without profiles remain valid. A profile is retained when an ordinary seed edit changes its type; change it back to character to access it. Prior v0.1 software can preserve extension text, but cannot safely maintain new independent references when deleting or copying; use v0.2 or later for gardens with profiles. No binary artwork is stored.

## Character avatar extension
Optional extensions.characterAvatar contains version: 1 and eleven enumerated string choices (face, skin, hair, hairColor, eyes, eyeColor, mouth, outfit, outfitColor, shoes, accessory), defined in src/avatar.js. It is independent of the character profile and retained in backups and copies. Older records need no migration. Images are rendered locally from the choices; PNG downloads are not embedded in backups. Changing a seed type retains the saved avatar until it is a character again.

## Story Weaver extension
Optional extensions.storyWeaver contains version: 1, cast (up to 100 distinct seed IDs) and scenes (1–24 ordered records with title, setting and body strings bounded at 120, 240 and 4000 characters). The cast is independent of ancestry; new cast members must be character seeds, while later type edits retain existing references. Deleting a cast member removes only its reference, and import-as-copies remaps cast IDs. Earlier versions may preserve the extension but cannot maintain cast references when deleting or copying; use the current version for stories. Scene data contains text only, never executable markup. The preview uses the unsaved draft; only saved scenes are backed up.
