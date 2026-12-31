# Architecture decision: G1
The charter proposed TypeScript. For this small browser-only foundation we choose standard ES modules (JavaScript) instead: zero dependencies, no compiler download, a trivial reproducible static build and native Node tests. Domain and persistence responsibilities are separate from safe DOM rendering. Relative asset paths support a GitHub Pages project subpath; deployment is not yet configured.

The preliminary Bloom Protocol v1 stores a garden schemaVersion and array of seeds. Each seed has stable id, schemaVersion, type, title, description, notes, creator, parentId (null in G1), tags, createdAt, updatedAt and rights. Persistence validates records and refuses unsupported versions or duplicate IDs. Parent validation, reference and ancestry rules, extensions and portable contract examples will be completed in G2–G3; this is not yet a released interoperability standard.

Writes are attempted before replacing in-memory state. Failed restoration blocks editing to avoid silent overwrites; failed writes retain the editable draft. No import is exposed until validated import is implemented. No external network requests, analytics or AI services are required. User text is displayed through textContent and form values, never HTML insertion.

Future collaborator adapters must be opt-in, attributable, non-overwriting and independent of PHI369 integrations (Infinite Home, RTRN Nexus369, PhiStream, PhiTrust Universal). 

Verification: Node unit tests cover creation, edits, restoration through a storage double, invalid fields, corrupted/version-mismatched data, duplicate IDs, failed writes and hostile strings. Browser interaction and genuine browser reload, mobile and accessibility checks remain unverified.
