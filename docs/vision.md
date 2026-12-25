# Fairbairn: vision, principles and persona

Living copy of the [vision doc](https://claude.ai/artifact/PPz3gkcsCZaS7AVoBPG6T5). Agreed with Abhi on 2026-12-17.

## Vision

Fairbairn keeps one honest list of books and what happened with each: wanted, noted, being read, finished or put down, and every time it was read.

**Who it's for.** One person: Abhi. Gets books from shops, libraries and friends; reads on paper and the iPad.

**What it is:** a plain list grouped by where each book stands; each book's page with where it came from and a line per reading; adding a book takes a title and author, everything else is a tap; a static site on GitHub Pages for the phone, saved in a private GitHub repository, a file for each book.

**What it isn't:** social (no reviews, likes, followers); gamified (no goals, streaks, badges); a catalogue (no covers or lookup yet); a server app.

## What a book carries

| Field | Values | Entered by |
| --- | --- | --- |
| Title, author | Free text | Typing, once |
| Wish | Want to read, or just noting it (not read): owned or not | Tap |
| Where it came from | The reader's own words; four suggestions to start, then his most-used answers, typing filters the rest | Tap, or type once |
| Readings | One per reading: started, ended, medium, finished or put down | Taps |

Status is never stored; it follows from the readings. An open reading means *Reading*; otherwise the latest ended reading decides *Read* or *Abandoned*; with none, *Want to read* or *Not read*.

## Design principles

1. Tap, don't type: only title and author are typed. *(Device: phone, one hand)*
2. Record what happened, never judge it. *(Turn-offs: gamified apps)*
3. Status follows the readings: one source of truth. *(Goal: an honest record)*
4. One thing in focus per screen, in ink; everything else muted, or not there at all. *(Device: phone)*
5. Left-aligned like a page of a book; nothing centred. The exit sits bottom right, under the thumb.
6. One type size in flows, no labels, no lines or boxes; placeholders are the only labels. Questions appear one at a time; answered words fade and read on as a sentence. The author is a touch smaller than the title.
7. Static site, data in localStorage and a private repository of the reader's own, as JSON files that outlive the app.

**Look.** Japanese minimalism as Fika: off-white paper, ink black, one vermilion accent, Inter light, lots of space. No shadows, cards, circles, dots, rules, covers or emoji.

**Voice.** Warm, plain, brief. Never cheerleading.

## Persona

Abhi, in Sweden. Product owner and the reader. Uses the app on the phone, often standing in a shop or library. Wants one honest list, kept in seconds. Turned off by gamified or social reading apps and by forms. Uses each accepted increment for about a week with real books, then writes two lines: what stuck, what grated.
