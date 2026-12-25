# The files

Fairbairn saves to a private repository called `fairbairn-books`, in the GitHub account of whoever connects. This is version 1 of the format. The repository's own `FORMAT.md` carries the version and a short form of this page; the app writes it.

```
README.md
FORMAT.md
books/<title>.md     one file per book
shelves.md           your shelves, and the books on them
series.md            each series, once
gist-backup.json     the books as they were in the gist, from the day they moved
dev/                 the same again, for the dev version
```

You can read and change the files on GitHub, and the app picks it up when it next syncs. What it doesn't understand, it keeps. Renaming a file is fine: the app goes by the ids inside.

## Ids

The code after `^` at the end of a line, and the `id` at the top of a book, never change. On a line you add, leave the code out and the app fills it in. Copy a book's file to start a new one, and the copy gets ids of its own.

## A book

```
---
id: mf3k9a2x
title: The Remains of the Day
author: Kazuo Ishiguro
year: 1989
rating: 5
from: Anna recommended it
added: 2026-03-02T17:40:05Z
updated: 2026-11-20T08:15:30Z
---

## Readings

- 2026-11-20, audiobook, reading ^mhx1r07c
- 2026-03-14 to 2026-04-02, paper, finished ^mg2p5t9k

## Copies

- paperback, borrowed from the library, on 2026-03-10, due 2026-03-31, returned 2026-04-05, added 2026-03-10T16:22:41Z ^mg0c8w4n

## Notes

Your own words.
```

At the top, only the id and the title are always there. Text that could be read as something else, such as the title 1984, is in quotes.

| Line | What it says |
| --- | --- |
| id | Never changes. |
| title | |
| author | Two authors are joined with `&`. |
| year | When it was first published. |
| rating | 1 to 5. |
| from | Where you got it or heard of it, in your words. |
| isbn | From a scanned barcode, in quotes. |
| binding | What the catalogue says the scanned edition is. |
| openlibrary | Its page in Open Library. |
| via | The catalogue its details came from. |
| typed | `true`: saved as you typed it, without a catalogue match. |
| series | The name of the series it belongs to, with the series' id. |
| volume | Its number in the series. |
| not_series | `true`: you said it isn't part of a series, so it is never filed in one by itself. |
| added | When you added it. |
| kept | When you chose "keep" in Tidy up. |
| updated | When the app last changed anything in the file. If both sides changed the same detail, the newer one wins; a change by hand leaves this line alone, and wins. |

**Readings**, one per line: the dates, what it was on, and `reading`, `finished` or `abandoned`. The dates are `start to end`, or only the start while you're reading. `?` is a date you don't remember. By hand, `2026-05-01, finished` is enough.

**Copies**, one per line: `paperback`, `hardback`, `ebook` or `audiobook`; `owned`, or `borrowed from` someone; then `on`, `due`, `returned` and `added`, each with its date.

A comma inside a name is written `\,`. Indented lines under a reading or a copy belong to it.

**Everything else** on the page is yours, headings too. The app never changes it.

## Shelves

`shelves.md` has a heading for each shelf, in the order you made them, and a line for each book on it. By hand, `- [Wolf Hall](books/wolf-hall.md)` or the title alone is enough. At the top are your own names for the shelves the app fills itself, if you gave them any: `mine`, `borrowed`, `toget`, `gone`.

## Series

`series.md` has a heading for each series, with `author`, `volumes` (how many are out) and `added`. Which books are in it is written in the books. By hand, naming a new series in a book is enough.

## Never stored

Whether a book is unread, being read, read or abandoned; whether it's at home, borrowed, to get or gone; how often you've read it; the stats. They follow from the lines (`js/model.js`).

## Changing the format

`js/format.js` reads and writes it, and has the version.

- A new detail needs no new version: an app that doesn't know a line keeps it.
- When something that is there changes meaning, raise `VERSION`, and have `read` understand the earlier one too. The app then writes every file again at the next sync. An app older than the files stops syncing and says so.
- Say so here and in `about`, the text of `FORMAT.md`.
