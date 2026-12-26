# How this profile works

GitHub shows `README.md` on the profile because this public repository has the same name as the account. All cards are SVG files in `assets/`, drawn by a small Node.js script without dependencies.

## Change something

| What | Where |
| :-- | :-- |
| Name, tagline, "Discord bots / Websites / ..." chips, footer line | `profile` in `scripts/profile.config.mjs` |
| Stack cards | `stack` in `scripts/profile.config.mjs` |
| Mascot or fallback description for a project | `projectExtras` in `scripts/profile.config.mjs`, artwork in `assets/art/` |
| Colors for dark and light mode | `scripts/lib/theme.mjs`, the hero scene in `scripts/lib/scene.mjs` |
| Texts between the cards | `README.md`, outside the `START` / `END` comments |

Push to `main` and the workflow redraws everything. Never edit between the marker comments or inside `assets/branding` and `assets/generated` by hand, because the next run overwrites it.

A new icon needs an entry in `scripts/data/icons.json`: `brand` takes the path of a [Simple Icon](https://simpleicons.org), `line` the inner markup of a [Lucide icon](https://lucide.dev). Licenses are in `scripts/data/LICENSES.txt`.

Projects appear on their own as soon as a repository is public. The description comes from the repository settings on GitHub.

## Automation

`.github/workflows/update-profile.yml` runs daily at 04:23 UTC, on relevant pushes to `main`, and by hand under **Actions → Update profile → Run workflow**.

1. The `generate` job has read-only permissions. It runs the tests, lets [Platane/snk](https://github.com/Platane/snk) draw the contribution animation, then runs `scripts/update-profile.mjs`.
2. The `publish` job commits the README and the cards. It stops if `main` changed in the meantime.

- **Data:** public repositories, their languages in bytes, and the contribution calendar. Everything comes from the GitHub API at the time of the run. Zero values are left out, and nothing is estimated.
- **Token:** only the automatic `GITHUB_TOKEN` of the run. It raises the rate limit and is required for the contribution calendar. No secret needs to be configured.
- **Privacy:** private and internal repositories are filtered out. Contribution totals include anonymous private contributions only if that is enabled in the GitHub profile settings.
- **Failures:** rate limits are retried. If a run still fails, the previous data stays in place.
- GitHub can delay scheduled runs, and disables schedules in public repositories after 60 days without activity.

## Local check

Node.js 24, no installation needed.

```sh
node --test
node scripts/update-profile.mjs
```

The second command needs network access. Without `GITHUB_TOKEN` it redraws the hero, stack and project cards and leaves the live cards as they are.
