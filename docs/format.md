# The files

Fairbairn saves to a private repository called `fairbairn-books`, in the GitHub account of whoever connects. This is version 1 of the format. The files are JSON, with the names the app itself uses.

```
README.md
format.json          the version of the format, and a link to this page
books/<title>.json   one file per book, with its readings and copies
shelves.json         your shelves, and the books on them
series.json          each series, once
gist-backup.json     the books as they were in the gist, from the day they moved
dev/                 the same again, for the dev version
```

A file can be changed on GitHub, and the app picks it up when it next syncs. A detail it doesn't know, it keeps. Renaming a book's file is fine: the app goes by the ids inside. A file that isn't valid JSON stops the syncing until it is mended, so that it can't look like a deleted book; github sync in settings says which one it is.

## Ids

Every book, reading, copy, shelf and series has an `id` that never changes. On something added by hand, leave it out and the app fills it in. Copy a book's file to start a new one, and the copy gets ids of its own.

## A book

```json
{
  "id": "mf3k9a2x",
  "title": "The Remains of the Day",
  "author": "Kazuo Ishiguro",
  "year": 1989,
  "rating": 5,
  "from": "Anna recommended it",
  "addedAt": "2026-03-02T17:40:05.000Z",
  "readings": [
    { "id": "mg2p5t9k", "start": "2026-03-14", "end": "2026-04-02", "medium": "paper", "outcome": "finished" },
    { "id": "mhx1r07c", "start": "2026-11-20", "medium": "audiobook" }
  ],
  "copies": [
    { "id": "mg0c8w4n", "format": "paperback", "own": "borrowed", "lender": "the library", "borrowed": "2026-03-10", "due": "2026-03-31", "returned": "2026-04-05", "addedAt": "2026-03-10T16:22:41.000Z" }
  ],
  "updatedAt": "2026-11-20T08:15:30.000Z"
}
```

(The app puts each detail on a line of its own.) Only `id` and `title` are always there; a detail without a value is left out.

| Name | What it says |
| --- | --- |
| `id` | Never changes. |
| `title` | |
| `author` | Two authors are joined with `&`. |
| `year` | When it was first published. |
| `rating` | 1 to 5. |
| `from` | Where you got it or heard of it, in your words. |
| `isbn` | From a scanned barcode, in quotes. |
| `binding` | What the catalogue says the scanned edition is. |
| `olKey` | Its page in Open Library. |
| `via` | The catalogue its details came from. |
| `asTyped` | `true`: saved as you typed it, without a catalogue match. |
| `seriesId` | The id of the series it belongs to. |
| `volume` | Its number in the series. |
| `notSeries` | `true`: you said it isn't part of a series, so it is never filed in one by itself. |
| `addedAt` | When you added it. |
| `keptAt` | When you chose "keep" in Tidy up. |
| `readings`, `copies` | Below. |
| `updatedAt` | When the app last changed anything in the file. If both sides changed the same detail, the newer one wins; a change by hand leaves this alone, and wins. |

**Readings**, the earliest first: `start` and `end` are days, left out when you don't remember them; `medium` is what it was on (paper, iPad, e-reader, phone, audiobook); `outcome` is `finished` or `abandoned`, and left out while you're reading.

**Copies**, in the order you added them: `format` is `paperback`, `hardback`, `ebook` or `audiobook`; `own` is `owned` or `borrowed`. For a loan, `lender` is who it's from, and `borrowed`, `due` and `returned` are days. Then `addedAt`.

## Shelves

```json
{
  "names": { "mine": "At home" },
  "shelves": [
    { "id": "mf4a7c2e", "name": "Next up", "addedAt": "2026-03-02T17:52:10.000Z", "books": ["mf5n3x8q", "mf6t1b4z"] }
  ],
  "updatedAt": "2026-11-20T08:15:30.000Z"
}
```

`shelves` are in the order you made them, and `books` are the books' ids. `names` are your own names for the shelves the app fills itself, if you gave them any: `mine`, `borrowed`, `toget`, `gone`.

## Series

```json
{
  "series": [
    { "id": "mf8d2k1s", "name": "One Piece", "author": "Eiichiro Oda", "total": 110, "addedAt": "2026-03-04T12:05:33.000Z" }
  ],
  "updatedAt": "2026-11-20T08:15:30.000Z"
}
```

`total` is how many volumes are out. Which books are in a series is written in the books, as `seriesId`.

## Never stored

Whether a book is unread, being read, read or abandoned; whether it's at home, borrowed, to get or gone; how often you've read it; the stats. They follow from the readings and copies (`js/model.js`).

## Changing the format

`js/format.js` reads and writes it, and has the version.

- A new detail needs no new version: an app that doesn't know it keeps it. Add it to `FIELDS` when the app starts using it.
- When something that is there changes meaning, raise `VERSION`, and have `read` understand the earlier one too. The app then writes every file again at the next sync. An app older than the files stops syncing and says so.
- Say so here.
