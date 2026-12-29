# Changelog

All notable changes to Ztyle are recorded here. `nen changelog collate` anchors each release on the heading below; keep it.

### Unreleased

- Move the forbidden-commit-trailers and pr-readiness checks from `pull_request_target` to `pull_request` so they can start on this public repository. Policy and verdict scripts still come from the base SHA, fork heads fail closed, and the first migration pull request runs the updated trailer publisher against the existing base policy because that base publisher still expects a `refs/heads/` workflow ref.
- Serve Itachi, David, and Soshiro on the 29th, 30th, and 31st of every month. Exact dates in `calendar-additions.json` still win, saved manual selections still take precedence, and the Drive matrix is unchanged for days 1–28.
- Publish the static build to GitHub Pages at https://ztyle.zheref.io: a `pages` workflow builds and deploys `public/` on every push to `main`, and on demand.
- Re-render the trailer-policy check from current Hatsu so it accepts the check run it creates and completes it, and names the failing commits' short SHAs in the check text; it failed on every pull request before.
- Fill October 29–31 with Itachi, David, and Soshiro: 27 illustrated outfits across warm/cold/gym and three options, including annotated Signature guides.
- Add explicit dated inspirations without changing the Drive rotation; declare focused planner tests, screenshot evidence and extraction-only coverage for Hatsu delivery.

- Adopt Hatsu: nen/ declarations, taxonomy seeds, `nen shu` CI, readiness and hanten workflows, and a `test:report` script that writes JUnit and lcov.
