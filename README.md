# Larriverse Bloom
Founded by Larrina Salva. Imagine freely. Build honestly. Grow together.

A local-first creative garden. G1 and G2 provide a responsive home, seed creation and editing, creative types, validation, browser-local restoration, branching, relationship navigation, search and filtering, confirmed deletion with child preservation, and an optional fictional example garden. G3 adds portable JSON and conflict handling; G4 verifies and releases First Bloom v0.1.0. No public release or deployed URL is claimed yet.

## Experience locally
Node.js 22+ is sufficient; there are no third-party runtime packages. Run `npm ci`, `npm test`, `npm run build`, then `npm start` and open the address printed by the server. Plant a seed, enter your title, type, creator/pen name, description and notes, and save. Grow branch adds a child without altering its parent. Explore navigates ancestry and children. Search and type filters work with cards, list and branch explorer views. Deleting a seed requires confirmation and its direct children become roots; their descendants stay connected. Add example garden deliberately adds three fictional seeds. Reopen in the same browser and origin to restore it. Export is planned for G3; keep a separate copy of important work for now. Browser storage is not encrypted, synced or a durable backup. Clearing browser data may erase it.

## Development
Fork the project, create a branch, test changes, then open a pull request. See the [founding charter](docs/founding-charter.md), [original directive](docs/operation-first-bloom.md) and [architecture](docs/architecture.md). MIT licenses the software, not user creations. Never commit private creative data or secrets.
