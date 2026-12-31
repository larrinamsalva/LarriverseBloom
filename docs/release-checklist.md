# First Bloom — G4 release checklist

## Reproducible verification
- Run `npm ci`, `npm test` (26 domain/data tests), `npm run build`.
- Run `npm run test:browser` with Google Chrome installed (or set CHROME_BIN to a Chromium executable). Tests exercise the built app through CDP at a repository subpath, using a disposable browser profile. The GitHub verification workflow runs this on pull requests and main.
- Verify the actual Actions logs, not merely the presence of the script. Locally the browser binary is unavailable; CI is the intended browser environment.
- Browser checks cover a simulated 390px viewport, desktop width, keyboard activation/focus, create/edit/branch/reload, ancestry navigation, filter/list, safe markup, downloaded JSON, validated conflict copies and malformed file rejection, deletion, clean restore, sample seeds and JavaScript exceptions. This is a smoke test, not comprehensive accessibility or cross-browser certification. Test Android and Windows manually once a live URL is available.

## Publication (free GitHub Pages)
After G4 verification is green and the founder merges the pull request:
1. Open repository Settings → Pages → Build and deployment → Source, choose GitHub Actions.
2. Open Actions → Publish First Bloom → Run workflow from main. The workflow runs the build and all tests before uploading the static artifact; the deployment job requires the github-pages environment.
3. Check the completed run and open its reported page URL. Create a fictional seed, reload, branch and export in the actual hosted origin. Verify Android and Windows where available.
4. Only after essential verification succeeds, the founder may create GitHub release/tag v0.1.0 from main and label it First Bloom. Do not imply that a tag or Pages deployment exists until confirmed.

## First Bloom boundaries
Backup includes saved seed data and metadata, not binary assets or unsaved drafts. Keep exports outside the browser. No synchronization, encryption, remote AI, payments, analytics, or public sharing service. Future integrations are optional; other creative realms are roadmap items. No existing project or collaborator repository is changed.

## Result
G4 CI, main CI, and deployment completed successfully; the live site was opened and a fictional seed was created, restored after reload, then removed. Larrina reported the app works. Physical Android/Windows details were not specified; the verification record distinguishes these from the simulated viewport tests. Founder must still publish the v0.1.0 tag after this version preparation merges.
