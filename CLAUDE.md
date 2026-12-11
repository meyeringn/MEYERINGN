# MEYERINGN (GitHub profile README)

`README.md` here is shown on github.com/meyeringn. `LESSONS_LEARNED.md` is a public reflection from the CTI 2026 cohort.

## Rules
- The tool tables must match the live tools on the portfolio site (`meyeringn/meyeringn.github.io`, `index.html`). Only list tools that are live, with working Launch links.
- Every statistic needs a source. Don't add claims about a tool that its own README doesn't support.
- Use identity-first language: "Disabled people", "Disabled riders". Never "people with disabilities", except in official names such as the Mayor's Commission on People with Disabilities.
- Voice: warm, credible, community-first, proud of Philadelphia. Push toward policy and systemic change, not "awareness."
- `LESSONS_LEARNED.md` is Nico's own reflection. Don't rewrite its substance; fix only typos or broken links unless asked.

## The "By the numbers" block
- Everything between `<!-- numbers:start -->` and `<!-- numbers:end -->` in README.md, and the count in "**At a glance:** N live tools", is written by `scripts/update-numbers.mjs`. Don't hand-edit them.
- The `update-numbers` workflow runs every Monday at 15:23 UTC, after the portfolio's accessibility check, and commits only when a number changes. Run it by hand from the Actions tab, or locally with `node scripts/update-numbers.mjs --dry` to preview.
- Each line is counted from a tool's published data and links to it. A source that fails keeps last week's line. To add a number, add a builder in `scripts/numbers.mjs` with a test in `tests/numbers.test.mjs`. Never add a number without a published source.

