# Fairbairn

A quiet reading log on the phone: every book you want, have noted, are reading, have read or put down, and the story of each reading. Named after the Fairbairns of the Towers, who kept the Red Book of Westmarch.

Static site, built the Fika way: plain JS, no build step, data in localStorage and, if you connect a token, a private GitHub gist.

- [Vision, principles and persona](docs/vision.md)
- [Learning log](docs/learning-log.md)
- [Ideas parking lot](docs/ideas.md)
- [Changelog](CHANGELOG.md)

Run locally: serve the folder (e.g. `python3 -m http.server`) and open it. Add `?d=2026-12-17` to the URL to pretend it's another day.

Test the data logic after any change: `node tools/test.mjs`.

## Branches and environments

- **main** is live, at the site's root.
- **dev** is for trying things first, at `/dev/`. It keeps its own data (its own storage keys and its own gist file), so testing never touches the real list. A small red *dev* in the corner shows which one you're on.
- Work goes into **dev** by pull request; once it's tried on the phone, **dev** is merged into **main**.
- `.github/workflows/pages.yml` deploys both on every push to either branch.

## License

MIT, see [LICENSE](LICENSE).
