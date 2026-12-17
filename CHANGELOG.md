# Changelog

Newest first. Each entry carries the stakeholder summary that also goes in the PR and the GitHub Release.

## 0.1.0 · The list and its readings (2026-12-17)

**What's new for you**

- Home shows the book in your hands, large. Under it, a quiet contents list: Want to read, Not read, Read, Abandoned, each with its count.
- Add a book one question at a time: title and author, then *I want to read it / I am just noting it / I am reading it / I have read it*, then where it came from. Answered words fade; the last tap saves.
- Where it came from is in your own words. You start with four suggestions; after that your own most-used answers show, and typing finds any of the rest.
- A book's page: its status, where it came from, and one line per reading (*March to April 2023, on paper*). Start reading, Finished, Put down and Read it again are one or two taps.
- Read is grouped by the year you last finished each book, with *read twice* or *read 3 times* next to rereads.
- Tap a reading to change it or forget it; *edit* on a book changes its title, author or source, or deletes it.
- Sync to a private gist with a gist-only token, pasted once per device.

**What we're testing**

- Does adding a book and logging a reading, with nothing typed but title and author, keep the list current for a week without feeling like a chore?

**Known gaps**

- No search yet, and no ISBN scan: both are planned for 0.2.
- Dates are today, yesterday, or a date picker; no "last summer".
- Sync merges book by book, so two devices editing the same book at once keep the later edit.
