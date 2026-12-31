# Architecture decision: G1
The charter proposed TypeScript. For this small browser-only foundation we choose standard ES modules (JavaScript) instead: zero dependencies, no compiler download, a trivial reproducible static build and native Node tests. Domain and persistence responsibilities are separate from safe DOM rendering. Relative asset paths support a GitHub Pages project subpath; deployment is not yet configured.

The preliminary Bloom Protocol v1 stores a garden schemaVersion and array of seeds. Each seed has stable id, schemaVersion, type, title, description, notes, creator, parentId (null for root seeds; existing G1 records remain compatible), tags, createdAt, updatedAt and rights. Persistence validates records and refuses unsupported versions or duplicate IDs. G2 validates parent references and rejects cycles, while distinct independent references, remix ancestry and portable contract examples remain future work; this is not yet a released interoperability standard.

Writes are attempted before replacing in-memory state. Failed restoration blocks editing to avoid silent overwrites; failed writes retain the editable draft. No import is exposed until validated import is implemented. No external network requests, analytics or AI services are required. User text is displayed through textContent and form values, never HTML insertion.

Future collaborator adapters must be opt-in, attributable, non-overwriting and independent of PHI369 integrations (Infinite Home, RTRN Nexus369, PhiStream, PhiTrust Universal). 

Verification: Node unit tests cover creation, edits, restoration through a storage double, invalid fields, corrupted/version-mismatched data, duplicate IDs, failed writes and hostile strings. Browser interaction and genuine browser reload, mobile and accessibility checks remain unverified.

## G2 decision
Deletion promotes direct children to roots instead of cascading or discarding work. Users explicitly confirm. Branch explorer shows ancestry and direct children, with list and card views available. The optional fictional garden appends new identifiers rather than replacing existing work. Unit tests cover these behaviors and compatibility with G1 roots. Local Chromium browser launch failed because the executable is missing; interactive browser, mobile and keyboard checks remain unverified.
