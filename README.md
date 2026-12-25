# Fairbairn

A quiet reading log on the phone: what you're reading now, every book you have or want, each time you've read one, your copies and when library books are due back. Named after the Fairbairns of the Towers, who kept the Red Book of Westmarch.

Static site, built the Fika way: plain JS, no build step, data in localStorage and, if you connect a token, a private GitHub repository with a small JSON file for each book.

- [Vision, principles and persona](docs/vision.md)
- [Learning log](docs/learning-log.md)
- [Ideas parking lot](docs/ideas.md)
- [The files your books are saved in](docs/format.md)
- [Changelog](CHANGELOG.md)

Run locally: serve the folder (e.g. `python3 -m http.server`) and open it. Add `?d=2026-12-17` to the URL to pretend it's another day.

Test the data logic after any change: `node tools/test.mjs`. It ends with `tools/test-saving.mjs`: several devices at once, against an imitation of GitHub.

## How it's put together

- `js/model.js` holds the rules (status, merge, search, stats, tidy) as pure functions; `js/store.js` keeps the data on the device; `js/words.js` says things in plain English.
- Saving to GitHub: `js/format.js` turns the data into files and back, `js/merge.js` puts the changes of two devices together, `js/repo.js` reads and commits files (it knows nothing about books), and `js/saving.js` runs the three. A device that hasn't been moved yet still syncs with its gist, in `js/store.js`. The shared page is a gist too, because a private repository can't be opened by a friend.
- Each screen is one function in `js/screens/`; `js/app.js` routes between them. `js/search.js` is the find-or-add box.
- Look: `themes/paper.css` has every colour and typeface as a token; `style.css` only uses the tokens. The themes' own colours and the page where you choose one come from `/themes.css` and `/looks.js` on the launchpad's site (repo `ivaturi.github.io`), and `js/theme.js` picks one; without them, Fairbairn shows its built-in simple look. Fonts are in `fonts/` with their licenses.
- Each release changes the version in `js/screens/settings.js` and in every `?v=` in `index.html`, so phones don't mix old and new files.
- Book lookups go to Open Library (`js/catalogue.js`); only what you type is sent.

## Branches and environments

- **main** is live, at the site's root.
- **dev** is for trying things first, at `/dev/`. It keeps its own data (its own storage keys and its own folder, `dev/`, in the repository), so testing never touches the real list. A small red *dev* in the corner shows which one you're on.
- Work goes into **dev** by pull request; once it's tried on the phone, **dev** is merged into **main**.
- `.github/workflows/pages.yml` deploys both on every push to either branch.

## License

MIT, see [LICENSE](LICENSE).
