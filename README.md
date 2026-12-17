# Fairbairn

A quiet reading log on the phone: every book you want, have noted, are reading, have read or put down, and the story of each reading. Named after the Fairbairns of the Towers, who kept the Red Book of Westmarch.

Static site, built the Fika way: plain JS, no build step, data in localStorage and, if you connect a token, a private GitHub gist.

- [Vision, principles and persona](docs/vision.md)
- [Learning log](docs/learning-log.md)
- [Ideas parking lot](docs/ideas.md)
- [Changelog](CHANGELOG.md)

Run locally: serve the folder (e.g. `python3 -m http.server`) and open it. Add `?d=2026-12-17` to the URL to pretend it's another day.

Test the data logic after any change: `node tools/test.mjs`.
