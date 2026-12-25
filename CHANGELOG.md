# Changelog

Newest first. Each entry carries the stakeholder summary that also goes in the PR and the GitHub Release.

## 0.19.0 · A file for every book (2026-12-25)

**What's new for you**

- Your books can move from the gist to a private repository of your own, fairbairn-books, with a file for each book: its details, readings and copies. Open github sync in settings, once on each device.
- GitHub keeps every earlier version, so a deleted book can be brought back.
- If saving stops for a reason you can do something about, github sync in settings says so.
- When your phone and iPad change different things about the same book, both changes stay. Before, only the newer one did.
- Until you move a device, it goes on using the gist. The gist is never deleted.

**What we're testing**

- Do all your books arrive, and do the phone and the iPad stay the same afterwards?

**Known gaps**

- Move the phone and the iPad around the same time. A device still on the gist doesn't see what the other one saves in the repository.
- The files are JSON, made for Fairbairn and for Claude to work on. You can change one by hand, but a missing comma stops the saving until it's mended.
- The page you share is still a gist, so the new token needs gists too.

## 0.18.0 · The name on every screen (2026-12-25)

**What's new for you**

- Fairbairn's name is at the top right of every screen now: in settings, on every question and while you scan too. Tap it to go home; in settings it takes the place of "close".
- On an iPad, settings opens from the gear beside the name, as on the phone, instead of the word at the bottom.
- The other apps and the launchpad now have their names and gears the same way.

**What we're testing**

- Do you find the way home and the way back without "close"?

**Known gaps**

- Checked in a simulated phone and iPad only.

## 0.17.0 · The sun on every screen (2026-12-25)

**What's new for you**

- The sun that switches between light and dark is at the top right of every screen now, not only the first one: in the library, on a book, on every question, while you scan and in settings.
- Switching leaves you where you are on the page.

**What we're testing**

- Is the switch where you look for it, and does it stay out of the way when you don't?

**Known gaps**

- Checked in a simulated phone and iPad only.
- On a long page the sun scrolls away with the top of the page.

## 0.16.0 · Customize, with the seasons (2026-12-24)

**What's new for you**

- How Fairbairn looks is on its own page now, customize, the first row in settings: theme, texture and typeface. Each follows the launchpad until you choose one here.
- Eight new themes, two for each season: aurora and dusk, blossom and leaf, lupin and sea, moss and mushroom. The old autumn is gone; if you had it, you now have mushroom.
- Texture: a blackboard's chalk dust, or plain.
- The little red book stays red in all of them.

**What we're testing**

- Is a short list easier to choose from, and does one of them stick?

**Known gaps**

- Checked in a simulated phone only.

## 0.15.0 · Slate (2026-12-24)

**What's new for you**

- A new theme, slate: a blackboard in dark, with soft chalk colors, and pebble gray in light. Fairbairn follows the launchpad's choice, or takes one of its own.
- The little red book stays red, in a chalkier shade.
- A device where you haven't chosen anything starts in slate, dark, with space. What you have chosen in the launchpad stays.
- Settings shows the right version again; it had stayed at 0.13.0.
- A friend who opens your shared page sees slate, in dark, with space.

**What we're testing**

- Is slate comfortable to read for longer, by day and in the evening?

**Known gaps**

- If you open Fairbairn from its own Home Screen icon, it can't see the launchpad's choice. Choose the theme in Fairbairn's settings there.
- Checked in a simulated phone only.

## 0.14.0 · Choose the typeface (2026-12-23)

**What's new for you**
- A typeface setting, under the theme: lora, a soft serif, or space, a crisp sans. Fairbairn follows the launchpad's choice, or takes one of its own.
- Titles and other bold text are lighter.
- Simple takes the typeface you choose too.
- A device where you haven't chosen anything starts in ocean, light, with space. What you have chosen stays.
- Until you tap the sun it is light, and no longer follows the device.
- The name keeps its own lettering. With space, the menu under it stands upright, because space has no italic.
- A friend who opens your shared page sees ocean, in light, with space.

**What we're testing**
- Is the text inside Fairbairn light enough now, and still easy to find your way by?

**Known gaps**
- If you open Fairbairn from its own Home Screen icon, it can't see the launchpad's choice. Choose the typeface in Fairbairn's settings there.
- Checked in a simulated phone only.

## 0.13.0 · One settings page for every app (2026-12-23)

**What's new for you**
- Settings is laid out as in the launchpad and the other apps: theme, github sync and the launchpad first, then your books, then the version and sources.
- Each theme shows a strip of its colors.
- Sync and the sources each have a page of their own, so settings fits on one screen.

**What we're testing**
- Do you find a setting without looking for it, whichever app you are in?

**Known gaps**
- Checked in a simulated phone only.

## 0.12.0 · Themes, light and dark (2026-12-23)

**What's new for you**
- Fairbairn wears the launchpad's themes: autumn, ocean and simple, each in light and dark. Simple in light is Fairbairn as it was.
- The name keeps its own lettering in all of them, and the little red book stays red, with a red to suit each theme.
- Fairbairn follows the launchpad, so a theme you pick there shows up here. To give Fairbairn its own, choose one in Settings under "Theme".
- A sun at the top right of Home switches between light and dark. It is filled in dark. The settings gear now sits beside the name, as on the launchpad.

**What we're testing**
- Do you let Fairbairn follow the launchpad, or give it a theme of its own?

**Known gaps**
- If you open Fairbairn from its own Home Screen icon, it can't see the launchpad's choice. Choose the theme in Fairbairn's settings there.
- A friend who opens your shared page sees autumn, in light or dark as their device is set.

## 0.11.11 · The Borrowed shelf says who and when (2026-12-23)

**What's new for you**
- Each book on the Borrowed shelf now shows who or where you borrowed it from, and when it's due back if you logged a date. The line turns red three days before, like the one on Home.
- Volumes of a series are listed one by one on this shelf, since each can have its own lender and due date.

**What we're testing**
- Can you see at a glance what has to go back, and to whom?

**Known gaps**
- The shelf follows your usual sort; it can't be sorted by due date yet.

## 0.11.10 · Scanning finds Swedish books (2026-12-23)

**What's new for you**
- A scanned Swedish book (ISBN 978-91…) is now looked up in Libris, the Swedish national library catalogue, before Open Library. Libris found all 18 Swedish books we tried, against 6 for Open Library, including *Pengar på autopilot* and *Börsen för alla*.
- Other books still ask Open Library, then Google Books, and now Libris last.
- Settings, Licenses and the About page name Libris.

**What we're testing**
- Does scanning in a Swedish bookshop or library now find the book every time?

**Known gaps**
- Libris gives the edition's year, not the year the book first came out.
- Series books can carry the series name in the title (e.g. "Historien om en fjälldal · 3 · Tranornas fristad").

## 0.11.9 · Back to the launchpad (2026-12-23)

**What's new for you**

- Settings has a new row, "launchpad", that takes you to your other apps.

**What we're testing**

- Do you use it to go from one app to the next?

**Known gaps**

- If you open Fairbairn from its own Home Screen icon, the launchpad there may not show your other apps as connected, because an app opened that way keeps its own storage.
- Checked in a simulated phone and iPad only.

## 0.11.8 · Keep here, or keep saved (2026-12-23)

**What's new for you**

- When you connect a token and this device has books or changes that aren't in your gist, Fairbairn asks which to keep: what's here, or what's saved. Before, it added the two together.
- After "disconnect all" on the launchpad, connecting Fairbairn by itself brings your own books back first.

**What we're testing**

- Is it clear what each choice does?

**Known gaps**

- After "keep what's here", another connected device that still has the old books adds them back when it next syncs.
- Checked in a simulated phone only, with a made-up GitHub.

## 0.11.7 · An About page to send a friend (2026-12-21)

**What's new for you**
- Fairbairn has an About page with its own link (`#/about`): what it is, what it leaves out, where your books live and where the name comes from, with a button that opens the app. Settings › About links to it.

**Known gaps**
- Checked in a simulated phone and iPad only.

## 0.11.6 · Your phone remembers the GitHub token (2026-12-21)

**What's new for you**
- The token box in Settings is now a proper password field. When you tap Connect, your phone offers to save the token in Passwords, under Fairbairn. After clearing the browser's data, it fills it back in for you.

**Known gaps**
- If you clear Safari's data before saving it once, you still need the token from GitHub (Regenerate keeps its settings).

## 0.11.5 · "I've read it" on a book you haven't logged (2026-12-21)

**What's new for you**
- A book with no readings has "I've read it" beside "Start reading". One tap marks it read with no date (it was some time ago), with undo. To add when, tap the reading under Readings.

## 0.11.4 · From a shelf, find in your whole library (2026-12-21)

**What's new for you**
- Finding on a shelf still looks at that shelf's books. Under the results, "Find “…” in your whole library ›" opens your library with the same words already typed and tick boxes, so you can put a bunch of books on the shelf in one go. Done takes you back to the shelf.

## 0.11.3 · Your copy's kind, right from the scan (2026-12-21)

**What's new for you**
- On Added, tapping "I own it" or "Borrowed" shows Paperback · Hardback · Ebook · Audiobook, with the likely one already picked: what the scanned edition says, or else the kind you added last. Done saves the copy with it, so there's no trip to the book's page.

**Known gaps**
- Open Library doesn't give the binding for every edition; then it guesses from your last copy.

## 0.11.2 · Choose the series yourself (2026-12-21)

**What's new for you**
- When you scan or add a book, "Part of a series? Choose it" opens a sheet with your series. Tick one, check the volume number (already filled in from the title, or the one after the highest you have), and tap Done. "+ New series…" starts one.
- When the title looks like a volume but names a series differently ("Kimetsu no Yaiba 3"), the line offers "Make it one or add it to one of yours".
- A volume that was filed wrongly says "Not right?" under its author, on the Added screen and its own page. It opens the same sheet, where you can move it, change its number, or say it's not part of a series.
- A book's page offers "Part of a series?" when its author writes one of your series.
- Choosing a series on Added stops the screen closing by itself.

**Known gaps**
- Checked in a simulated phone only.

## 0.11.1 · One way for each thing (2026-12-20)

**What's new for you**
- Your rating is the same small red dots everywhere. On a book's page you tap the dots; the ones not given show faintly, only there. The Library's rating index and Stats use dots too.
- Done is always an ink button at the bottom left, including on Added and in every sheet. The way out sits bottom right: "never mind", or "undo" on Added.
- Removing anything says "remove this copy / reading / book / shelf", in the same quiet words, and asks "tap again to remove it".
- "What are you reading it on?" is a row of taps like every other choice, not stacked boxes. The likely one has a dark edge and says why ("your paperback", "last time").
- On Added, "I'm reading it" shows what you're reading it on, already picked, so the reading counts in Stats. "I've read it" asks "Just finished" or "A while ago"; just finished puts it in this year's Stats and Activity.
- A quiet hint under the title when you edit a book, and under "Add … just as typed": a volume of a series? Add its number, like "Vol. 25", and the book offers to make it a series.

**What we're testing**
- Whether one look per control makes the app feel calmer and easier to learn.

**Known gaps**
- Select and Choose books keep Done top right, where you tapped Select, because it ends a mode rather than a form.
- Tidy up keeps "tap again" short, as the row has no room for more.

## 0.11.0 · Series: comics and manga by the volume (2026-12-20)

**What's new for you**
- A series like One Piece is one row in the Library, "series · read 24 of 110", and opens its own page.
- The series page says where you are ("Read up to volume 24"), has one button to start the next volume, and tells you if you have it to hand, have it borrowed or still need it.
- Under it, your volumes as sentences (Read 1–24, On your shelf, Borrowed, To get) or as a numbered grid. Switch with "list · grid"; the choice is remembered. Each sentence opens those volumes.
- Each volume is still a book of its own, with its own loans, rating and readings. A volume you read on Manga Plus is just a reading on Manga Plus.
- Scan a volume of a series you keep and it files itself ("Added to One Piece"), with "Not part of it?" to undo. Volume 1 of something new offers "Make it one", which also gathers any volumes already in your library.
- A volume's page says "Volume 25 of One Piece". Books already in your library that look like volumes offer "Make it one" or "Add it" there.
- "edit" on a series sets its name and how many volumes are out so far, or stops keeping it as a series (the volumes stay as books).

**What we're testing**
- Whether this answers "where was I?" and "what do I have or need to borrow?" without any extra work when adding.

**Known gaps**
- The volume number comes from the title ("Vol. 25", "Volume 25", "25"); catalogue series data isn't used yet.
- "Volumes out so far" is typed by you; nothing looks it up.

## 0.10.17 · Find jumps to the top (2026-12-20)

**What's new for you**
- On the Library and every shelf, tapping the find box brings it to the top, under the page's name, with the list right below. That's the same as the search box on Activity. It stays there while it holds words.

**What we're testing**
- Whether one behaviour for every box at the bottom feels right.

**Known gaps**
- Checked in a simulated iPhone only.

## 0.10.16 · The search box stays put while you type (2026-12-20)

**What's new for you**
- On the Library, shelves, Activity and other pages, the box at the bottom no longer jumps away or hides while you type. Before, the shrinking list or the keyboard scrolled the page and the box tucked away or went back to the top.
- On iPhone, the floating box sits just above the keyboard instead of behind it.

**What we're testing**
- Whether typing in the bottom box now feels steady on the phone.

**Known gaps**
- Checked in a simulated iPhone only; the real keyboard needs your phone.

## 0.10.15 · Name the automatic shelves (2026-12-20)

**What's new for you**
- On your shelf, Borrowed, To get and Read, not on your shelf have the same gear beside their name as your own shelves. It lets you give them your own name, and "Use the usual name" brings the old one back.
- Your names sync to your other devices.

**What we're testing**
- Whether your own words for these shelves make the Shelves page feel like yours.

**Known gaps**
- They fill themselves, so there's no Remove.

## 0.10.14 · Activity's name stays put (2026-12-20)

**What's new for you**
- Activity's name stays at the top while you scroll, muted, like the Library and shelves.

**What we're testing**
- Whether every long page now feels the same.

**Known gaps**
- None new.

## 0.10.13 · Remove asks first (2026-12-20)

**What's new for you**
- In Tidy up, "remove" turns red and says "tap again" before it takes a book out of your library.

**What we're testing**
- Whether the second tap stops accidental removals without slowing tidying.

**Known gaps**
- None new.

## 0.10.12 · Tidy up in the same style (2026-12-20)

**What's new for you**
- Tidy up uses the list size and Activity's spacing, with section labels and a sticky, muted name.
- "let go" is now called "remove", because that's what it does: it takes the book out of your library (with undo).

**What we're testing**
- Whether "remove" reads clearer than "let go".

**Known gaps**
- None new.

## 0.10.11 · Shelves page in the same style (2026-12-20)

**What's new for you**
- The Shelves page uses the list size and Activity's spacing: smaller names, rows close together, a wide pause before Your shelves.
- Its name stays at the top while you scroll, muted, for when the list of shelves grows.

**What we're testing**
- Whether a long list of shelves stays easy to scan.

**Known gaps**
- None new.

## 0.10.10 · Library's name stays put (2026-12-20)

**What's new for you**
- The Library's name stays at the top while you scroll, muted, like the shelves.

**What we're testing**
- Whether a sticky name helps you keep your place in long lists.

**Known gaps**
- None new.

## 0.10.9 · Home with Activity's spacing (2026-12-20)

**What's new for you**
- Home takes Activity's rhythm: the title sits a little lower, there's a wide pause before Reading now, and the books sit closer together.

**What we're testing**
- Whether the calmer rhythm takes away the flat, cluttered feel.

**Known gaps**
- With six or more books on the go, Home needs a scroll.

## 0.10.8 · One size for every list (2026-12-20)

**What's new for you**
- Every list of books (Library, shelves, the tick lists, Tidy up, search) now uses Home's smaller type.
- On your shelf, Borrowed, To get and Read, not on your shelf keep their name at the top while you scroll, muted, like your own shelves.

**What we're testing**
- Whether the smaller type reads well in long lists like the Library.

**Known gaps**
- The automatic shelves can't be renamed yet.

## 0.10.7 · A calmer reading list (2026-12-20)

**What's new for you**
- Home's Reading now list is set a size smaller (titles, authors and the meta line), so it reads calmer.

**What we're testing**
- Whether smaller type is enough to take the clutter out of Home.

**Known gaps**
- None new.

## 0.10.6 · A shelf's name stays with you (2026-12-20)

**What's new for you**
- On a shelf's page, a small gear beside the name opens the shelf's settings: rename it right there, or remove it (its books stay in your library). The Rename · Remove line at the bottom is gone.
- The shelf's name stays at the top while you scroll its books, and turns muted so the books keep the focus.

**What we're testing**
- That you always know which shelf you're in, without the name competing with the books.

**Known gaps**
- None new.

## 0.10.5 · Home on one screen (2026-12-20)

**What's new for you**
- Home fits on one phone screen with four books on the go. The title page is smaller and starts higher, with the settings gear on the same line as the name, centred on it. The gaps are tighter.
- Each book's shelves now share its meta line ("On paper · day 67 · *Places and history*"), so a book takes three lines.
- No arrows on Home's rows: the whole row is the button, as in the Library.

**What we're testing**
- That everything on Home is visible at a glance, without scrolling.

**Known gaps**
- With six or more books on the go, Home still scrolls.

## 0.10.4 · Home's search stays in reach (2026-12-20)

**What's new for you**
- On Home, the search box floats at the bottom like on the list pages, so it's never cut off or hidden behind Safari's bar. It tucks away while you scroll down and comes back at the first flick up.
- Home sits a little higher: the title page starts right under the gear, with less space above Reading now.

**What we're testing**
- That search and add are always one tap away on Home, however many books you're reading.

**Known gaps**
- None new.

## 0.10.3 · Shelves on Home too (2026-12-20)

**What's new for you**
- Home's Reading now list shows the shelves each book is on, on the same faint italic line as the Library.

**What we're testing**
- That shelves read the same everywhere a book is listed.

**Known gaps**
- None new.

## 0.10.2 · Which shelves a book is on (2026-12-20)

**What's new for you**
- A book's page has a Shelves section under your rating: the shelves it's on (tap one to open it) and *Change shelves*, or *+ Put on a shelf* when it's on none. It opens the same tick sheet as the Library.
- Every book list (the Library, its filters, the automatic shelves, your own shelves and the tick lists) shows a faint italic line with the shelves each book is on. Inside a shelf, that shelf isn't repeated.

**What we're testing**
- That you can see at a glance where a book belongs, without opening it.

**Known gaps**
- Home's Reading now list doesn't show shelves.

## 0.10.1 · The books you've given back (2026-12-20)

**What's new for you**
- On the Shelves page, the line about books you've read and given back (or never had) now opens a list of them, titled "Read, not on your shelf". It sits right under the three automatic shelves.

**What we're testing**
- That every count on the Shelves page leads to the books it counts.

**Known gaps**
- None new.

## 0.10.0 · Shelves of your own (2026-12-20)

**What's new for you**
- Make your own shelves, like *Next up* or *Swedish classics*, from the Shelves page (*+ New shelf*). They sit under the three automatic ones, each with its count. A book can be on as many shelves as you like.
- In the Library, tap *Select*, tick books, then *Put on a shelf*. A sheet lists your shelves with a tick box each: filled means all the ticked books are on it, a dash means some are. One tap puts them all on or takes them all off, and *+ New shelf…* makes a shelf with them on it.
- The other way round: on a shelf's page, *Choose books* shows your whole library with that shelf's books already ticked. Tap to put a book on or take it off. Filters and Find work while you tick.
- A shelf's page can be renamed or removed. Removing a shelf leaves its books in your library.
- Settings › Sharing lists your shelves too, so you can put a shelf on your shared page.

**What we're testing**
- That putting books on shelves, and taking them off, takes seconds, without having to keep genres up to date.

**Known gaps**
- *Mark as…* (changing status or other details for several books at once) isn't built yet. It's the next screen to agree.
- A book's own page doesn't show its shelves yet.
- Shelves have no order of their own yet, so *Next up* can't be ranked.

## 0.9.0 · Made for the iPad (2026-12-19)

**What's new for you**
- On an iPad, the app fills the screen. The name, motto and contents (Reading now, Library, Unread, Shelves, Activity, Stats, and Settings at the foot) sit in a quiet margin on the left of every page, and the page beside it is a size larger.
- The section you're in is in ink in the margin; a book shows the section you came from. While a question is asked, nothing in the margin is in ink.
- Search, the find box that slides in from the bottom, and the letter index all line up with the page, upright or sideways.
- Phones, and an iPad in a narrow split view, look exactly as before.

**What we're testing**
- That on the iPad the way to everything is always in the same place, without pulling focus from the page.

**Known gaps**
- Pages are still one column; nothing yet uses the width for more than room.

## 0.8.0 · The box follows you (2026-12-19)

**What's new for you**
- The Library opens with a "Find in your library" box under the filters. Typing narrows the list as you go ("2 of 102"), and a line under the matches adds what you typed as a new book.
- On every page except Home and Settings, the box hides while you scroll down and slides back in at the bottom, under your thumb, at the first flick up. On the Library it finds; elsewhere it's the same search-or-add box as Home.

**What we're testing**
- That with 100+ books you can always reach search and add, without it getting in the way of browsing.

**Known gaps**
- On an iPad the app is still a phone-width column.

## 0.7.5 · Scans get the author's name and the whole title (2026-12-19)

**What's new for you**
- A scanned translation also gets the author's name as it's written on an English cover: *Haruki Murakami*, not 村上春樹.
- Titles that Open Library stores cut off mid-word ("…About Runn") are completed from Google Books or another edition of the same book.

**What we're testing**
- That scanned books come in looking like their cover, without editing.

**Known gaps**
- Books you already scanned keep what they came in with; tap edit to fix them.

## 0.7.4 · Scans use your edition's title (2026-12-19)

**What's new for you**
- A scanned book takes the title and author of the edition in your hands. A Murakami in English now comes in as *What I Talk About When I Talk About Running*, not its Japanese original.

**What we're testing**
- That scanned translations come in under the name on their cover.

**Known gaps**
- Books you already scanned keep their old title; tap edit to fix them.
- Searching by typing still shows each book's main title, which can be the original language.

## 0.7.3 · Dots everywhere (2026-12-19)

**What's new for you**
- Stats and Activity show ratings as small red dots, like the Library. Your average reads "4.1 of 5".

**What we're testing**
- That ratings read the same on every screen.

**Known gaps**
- Rating a book on its page still uses star buttons.

## 0.7.2 · One way home (2026-12-19)

**What's new for you**
- Screens one step from Home no longer show "‹ Home": the FAIRBAIRN mark in the top right takes you there.
- Stats has a title, with the year under it.

**What we're testing**
- That the mark alone is a clear enough way home.

**Known gaps**
- None known.

## 0.7.1 · Look opens a new tab (2026-12-19)

**What's new for you**
- In Settings › Sharing, *Look* opens your shared page in a new tab, so Settings stays where you left it.

**What we're testing**
- That checking your page is quicker when you don't lose your place.

**Known gaps**
- In the home-screen app, iOS may open the page in Safari rather than a tab.

## 0.7.0 · Share what you're reading (2026-12-19)

**What's new for you**

- Settings › Sharing: turn on *Share my reading* and you get a link to a page that shows what you're reading. Send it with the phone's share sheet, or copy it.
- Choose what the page shows: *Reading now*, *Finished this year*, *Unread*, and *Ratings*. Add your name for the top: *from the red book of …*.
- The page updates by itself every time your phone syncs. It's read-only and looks like Fairbairn.
- Turn sharing off and the page is deleted: the link stops working. Turning it on again makes a new link.

**What we're testing**

- Is a live link the right way to share, or would a one-off message do?

**Known gaps**

- The page lives in a secret gist: GitHub doesn't list it or show it in search, but anyone who has the link can open it, and pass it on.
- Sharing needs sync to be connected.

## 0.6.2 · One way home (2026-12-19)

**What's new for you**

- The top line is just *‹ Back* on the left; the FAIRBAIRN mark on the right is the way home. The extra *· Home* is gone.
- The mark is stronger: a slightly larger red spine and FAIRBAIRN in ink, so it reads as a logo you can tap.

**What we're testing**

- Is the mark enough of a home button on its own?

**Known gaps**

- None new.

## 0.6.1 · Home from every screen (2026-12-19)

**What's new for you**

- Every screen's top line reads *‹ Shelves · Home*: back to where you were, or straight home.
- In the top right of every page, the app's mark: a small muted spine and FAIRBAIRN. Tapping it also goes home.
- On a book, *edit* has moved to the end of the status line.

**What we're testing**

- Is getting home now a single, obvious tap from anywhere?

**Known gaps**

- The one-question screens (adding a book, starting or finishing a reading, scanning) keep their *never mind* way out instead.

## 0.6.0 · A slimmer Library, and Shelves (2026-12-19)

**What's new for you**

- The Library is slimmer: each book is its title, then the author, with one small red dot per rating point. No arrows; tap the row.
- An index runs down the right edge and follows the sort: letters by title or by author's surname, years for newest first, 5★ to 1★ for highest rated. Tap it or slide your thumb along it.
- The filters (*All · Unread · Read · Abandoned*, and Activity's too) are an italic line, like Home's.
- New *Shelves* on Home: *71 on your shelf*, *2 borrowed* (with the next due date), *13 to get* (unread and not yours yet). Each opens its list.
- In the Library, a faint *borrowed* or *to get* sits after the author when a book isn't yours.
- The name on Home is set in Cinzel, in carved Roman capitals.

**What we're testing**

- Does Shelves give you back the overview of what you have, have borrowed and still need?
- Do the dots and the index make the Library quicker to scan?

**Known gaps**

- A book you've read and given back counts as neither yours nor to get; it's only counted on Shelves.

## 0.5.1 · A title page for Home (2026-12-19)

**What's new for you**

- Home opens like a book's title page: *Fairbairn* large in the serif, beside a small red book spine, with *keeper of your red book* under it.
- Under the motto, a contents line in italics: *Library · Unread · Activity · Stats*. It replaces the row of icons.
- *Reading now* is a small label, so your books are the first big thing. Between books it steps aside.

**What we're testing**

- Does the contents line feel easier to find and nicer than the icons?

**Known gaps**

- Home no longer shows how many books are in the Library or Unread; the counts are inside.

## 0.5.0 · A Home that breathes (2026-12-19)

**What's new for you**

- Home is calmer: just your reading, with room around it. Under the name, four quiet icons with labels lead to *Library*, *Unread*, *Activity* and *Stats*; the bottom is only for adding a book (search and scan).
- Between books, Home says *Time to pick the next one?* and opens your unread shelf in one tap. With nothing unread: *Time for a library visit?*
- Only a book due back shows under your reading, in red, with *Returned*. Tidy up moved to the top of the Library, shown only when there's something to tidy.
- Loans say who you borrowed from: *the library*, people you've borrowed from before, or someone new. A book from the library gets a due date three weeks out; one from a friend has none unless you set it, and the due date can be cleared.

**What we're testing**

- Does Home feel calm enough to open many times a day, and is everything else still easy to find?

**Known gaps**

- Home no longer shows how many books are in the Library and Unread; the counts are inside.

## 0.4.2 · Activity by kind (2026-12-19)

**What's new for you**

- Activity has filters along the top, like the Library: *All*, *Reading* (started, finished, abandoned), *Added*, and *Loans* (borrowed, returned). The months stay, so each view still reads like a diary.

**What we're testing**

- Which view do you actually go back to?

**Known gaps**

- The filter isn't remembered; Activity opens on All.

## 0.4.1 · Past loans, on their real dates (2026-12-19)

**What's new for you**

- A borrowed copy has three dates: *Borrowed on*, *Due back* and *Returned on*. Set them to log a loan after the fact; Returned on stays empty while you still have the book.
- Loans you've given back stay on the book's page under *Past loans* ("16 October to 2 December · returned"). Tap one to fix its dates.
- Activity puts each loan on its real dates, and within a day the newest is on top (a return no longer sinks below unrelated books).

**What we're testing**

- Can you log a book you read and returned weeks ago, and does Activity then tell the story right?

**Known gaps**

- Loans logged before this version use the day you logged them as the borrowed date until you set it.

## 0.4.0 · Sync by itself, and a release log (2026-12-18)

**What's new for you**

- Sync runs by itself: when you open the app, when you come back to it, and after every change. *Sync now* is only there to force it, and *Last synced* under it says when it last happened.
- Connecting sync is easier: *Make a token* opens GitHub with the token already set up (gists only, no expiry), and if a token fails, Settings says why.
- Library sorting is a real dropdown: *Sort  Newest first ⌄* opens your phone's own picker (newest, title, author, highest rated), and it remembers your choice.
- This release log, under Settings › About. It's read from the same changelog the project keeps, so it's always up to date.

**What we're testing**

- Does sync now just work, on every device, without you thinking about it?

**Known gaps**

- A second device finds your gist by its name; if that ever fails it could start a second gist. Not seen yet.

## 0.3.0 · Scan a book (2026-12-18)

**What's new for you**

- A red barcode button beside the search box. Point the camera at the barcode on the back of a book: it's looked up and saved as Unread straight away, with nothing to confirm. *Scan another* brings the camera back, for a pile of books.
- Already in your library? It says so instead of adding it twice.
- Not in Open Library? Google Books is asked next. Not there either, or offline: type the title, and it's saved with its ISBN for Tidy up to finish.
- No camera allowed: type the ISBN, or take a photo of the barcode.
- The barcode reader (zxing-wasm) runs on your phone and is served from the app itself; the camera picture never leaves the phone. Credited under Settings › Licenses.

**What we're testing**

- Is scanning the fastest way to add a book you're holding, in a shop or a library?

**Known gaps**

- Swedish books may be missing from Open Library and Google Books; Libris (the Swedish union catalogue) is an idea for later.
- The reader is about 1 MB, downloaded the first time you scan.

## 0.2.0 · Reading now, and adding in two seconds (2026-12-18)

**What's new for you**

- Home is the books you're reading now, each with what it's on and which day you're on. Under them, quiet lines: a library book due back within 3 days (in red), books to tidy, the latest thing that happened, and this year's count.
- One box at the bottom finds and adds. Type a few words: your own books by title, author or where they came from (case and accents don't matter), then matching books from Open Library with a red + to add in one tap. Offline, or not in the catalogue, "just as typed" saves it anyway.
- Adding asks nothing. The book is saved as Unread straight away; *I'm reading it*, *I own it*, *Borrowed* or where it came from are optional taps, and the screen closes by itself.
- A book's page: one clear action (*I finished it*, *I abandoned it*, *Start reading*, *Read it again*), a 5-star rating, your copies, each reading, and where it came from. Finishing is one tap, with undo.
- Copies: a book can have several (ebook, paperback, hardback, audiobook), each owned or borrowed. Borrowed ones have a due date and an *Add to calendar* with a reminder 3 days before.
- Returning a library book is one tap: **Returned** on the borrowed copy on the book's page, or on Home's "due back" line. It stays in place with an undo, and Activity keeps a record.
- Starting a reading asks one thing: what you're reading it on. Your own copy is first.
- Library: All, Unread, Read, Abandoned, sorted by newest, title, author or rating.
- Tidy up: unread books nobody has touched for 6 months, with *keep* or *let go* on each row; and books saved as typed, to match in Open Library or give an author.
- Activity: a diary of what you added, started, finished, abandoned and borrowed.
- Stats: one big number for the year, month bars, your average rating, what you mostly read on and where books came from, and the list of what you read, with stars.
- Settings: sync, download a copy of everything, and where book details come from. Licenses for the fonts and the code.
- Want to read and Not read are now one: Unread.
- New look: Newsreader for titles and authors, Inter for everything else, no lines. Fonts are served from the app itself, not Google. Every colour and font is in one theme file, ready for a second theme.

**What we're testing**

- Is adding a book now painless enough that every book you meet gets added, in a shop, a library or from a friend?

**Known gaps**

- No barcode scanning yet: next, as its own release.
- Due-date reminders come from your calendar (Add to calendar), not from the app.
- Open Library has fewer Swedish editions; "just as typed" and Tidy up cover the gaps.
- Only one theme so far, so there's no theme picker in Settings yet.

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
