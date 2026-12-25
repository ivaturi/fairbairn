// Saving in the private repository "fairbairn-books", in the GitHub account of whoever connects. The files are described in docs/format.md.
//
// "<ns>.repo.saved.v1" is what the repository had when this device last synced: { repo, branch, commit, was, at, files: { path: { sha, text } } }.
// It is what both sides' changes are measured against (js/merge.js), and saves asking for files that haven't changed.
// was and at: the commit before the one saved from here, and when, because GitHub can be a little behind with what was just saved.
(function (Fb) {
  const M = Fb.model, F = Fb.format, Repo = Fb.repo;
  const NAME = "fairbairn-books";
  const LAG = 60000;     // how far behind GitHub's answer can be
  const PAUSE = 5000;    // changes made close together are saved together
  const BACKUP = "gist-backup.json";   // the gist as it was when the books moved here: also what other devices still on it measure against
  const README = `# Fairbairn books

The books kept in [Fairbairn](https://ivaturi.github.io/fairbairn/), a quiet reading log: a JSON file for each in \`books\`, with its readings and its copies. [This page](https://github.com/ivaturi/fairbairn/blob/main/docs/format.md) says what is in them.
`;
  const ls = globalThis.localStorage;

  // root: "" or "dev/", the folder everything is in. load and save: the data on this device. oldGist: resolves to { record, own } or null.
  // tokens: this copy's token, and one that another copy of the app on this device may have. synced: called after every sync.
  Fb.saving = ({ ns, root, load, save, oldGist, spare, synced }) => {
    const TOKEN = ns + ".repo.token", SAVED = ns + ".repo.saved.v1";
    const token = () => ls.getItem(TOKEN);
    const ours = path => F.isBook(path) || [F.SHELVES, F.SERIES, F.ABOUT].includes(path);
    const lastSaved = () => { try { return JSON.parse(ls.getItem(SAVED)); } catch (e) { return null; } };
    const texts = files => Object.fromEntries(Object.entries(files).map(([path, f]) => [path, f.text]));

    // What is in the repository now: { commit, files, backup }, the last one the sha of the old gist's copy. Only files that changed are asked for, a few at a time.
    async function fetchFiles(door, last, trust) {
      const old = last ? last.files : {};
      let commit = await door.head();
      if (last && trust && commit === last.was && Date.now() - last.at < LAG) commit = last.commit;
      // Everything gone at once is no reason to empty this device.
      if (!commit && last) throw Object.assign(new Error("the repository is empty"), { status: 404, step: "GET" });
      if (!commit) return { commit, files: {} };
      if (last && commit === last.commit) return { commit, files: old };
      const list = await door.list(commit), files = {}, todo = [], known = {};
      for (const f of Object.values(old)) known[f.sha] = f.text;
      for (const full in list) {
        if (!full.startsWith(root)) continue;
        const path = full.slice(root.length), sha = list[full];
        if (!ours(path)) continue;
        files[path] = { sha, text: known[sha] };
        if (known[sha] === undefined) todo.push(files[path]);
      }
      await Promise.all(Array.from({ length: 8 }, async () => { for (let f; (f = todo.pop());) f.text = await door.read(f.sha); }));
      return { commit, files, backup: list[root + BACKUP] };
    }

    function message(changed, files) {
      const books = changed.filter(F.isBook), title = path => JSON.parse(files[path]).title || path.slice(6, -5);
      return books.length === 1 ? title(books[0]) : books.length ? `${books.length} books` : changed.includes(F.SHELVES) ? "Shelves" : changed.includes(F.SERIES) ? "Series" : "Format";
    }

    // backup: the gist's record, saved beside the books when they move. replace: what is here takes the place of what is saved.
    // check: reads everything back before and after saving.
    async function run(door, place, { trust = true, tries = 3, backup, replace, check } = {}) {
      const saved = lastSaved(), last = saved && saved.repo === place.repo ? saved : null;
      let now = await fetchFiles(door, last, trust);
      const there = texts(now.files), version = F.versionOf(there[F.ABOUT]);
      if (version > F.VERSION) throw Object.assign(new Error("newer format"), { status: 409, old: true });
      const theirs = F.read(there);
      let base = null, times = null;
      if (last) { const b = F.read(texts(last.files)); base = b.data; times = b.times; }
      else if (backup && now.backup) base = F.live(JSON.parse(await door.read(now.backup)));
      const mine = load();   // read after the waits: it may have changed meanwhile
      const all = replace || !Object.keys(theirs.paths).length && !last ? mine : Fb.merge3(base, mine, theirs, times);

      const next = F.write(all, there);
      if (check && !F.same(F.read(next).data, F.live(all))) throw Object.assign(new Error("not the same after writing"), { status: 500, unsafe: true });
      if (all !== mine) save(all);
      next[F.ABOUT] = version === F.VERSION ? there[F.ABOUT] : F.about;
      const changed = [...new Set([...Object.keys(next), ...Object.keys(there)])].filter(p => next[p] !== there[p]), files = Object.fromEntries(changed.map(p => [root + p, next[p] === undefined ? null : next[p]]));
      if (backup && !last && !now.backup) files[root + BACKUP] = JSON.stringify(backup, null, 1) + "\n";

      let was = last ? last.was : null, at = last ? last.at : 0;
      if (Object.keys(files).length) {
        try {
          if (!now.commit) { await door.start("README.md", README); now.commit = await door.head(); }
          if (!now.commit) throw Object.assign(new Error("not ready yet"), { status: 409 });
          const commit = await door.commit(now.commit, files, message(changed, { ...there, ...next }));
          was = now.commit; at = Date.now();
          const kept = {};
          for (const p in next) kept[p] = next[p] === there[p] ? now.files[p] : { sha: await Repo.shaOf(next[p]), text: next[p] };
          now = { commit, files: kept };
        } catch (e) {
          // Someone else saved at the same moment: read again, and put the two together.
          if (tries > 1 && (e.status === 409 || e.status === 422)) return run(door, place, { trust: false, tries: tries - 1, backup, replace, check });
          throw e;
        }
      }
      if (check) {
        const list = await door.list(now.commit);
        if (Object.entries(now.files).some(([p, f]) => list[root + p] !== f.sha)) throw Object.assign(new Error("GitHub has something else"), { status: 500, unsafe: true });
      }
      ls.setItem(SAVED, JSON.stringify({ ...place, commit: now.commit, was, at, files: now.files }));
    }

    // One sync at a time: one asked for while another runs comes after it.
    // trouble: what stopped the last sync, for Settings to say. Being offline isn't trouble.
    let running = Promise.resolve(), timer = null, trouble = null;
    const queue = job => (running = running.catch(() => {}).then(job));
    async function place() { const s = lastSaved(); return s ? { repo: s.repo, branch: s.branch } : Repo.find(token(), NAME); }
    function sync() {
      clearTimeout(timer); timer = null;
      return queue(async () => {
        if (!token()) return load();
        const p = await place();
        await run(Repo.open(token(), p), p);
        trouble = null;
        await synced();
        return load();
      }).catch(e => { trouble = e.status === 0 ? trouble : e; throw e; });
    }
    const quietly = () => { sync().catch(() => {}); };
    function later() { clearTimeout(timer); timer = setTimeout(quietly, PAUSE); }
    // Leaving the page doesn't wait for the pause. If it is cut short, the next visit saves it.
    if (globalThis.document) document.addEventListener("visibilitychange", () => { if (document.hidden && timer) quietly(); });

    // Connects this device, and brings along what the gist has. The gist itself stays as it is. Without a token, the spare one is used.
    // Resolves to null when done, or, when this device has something that isn't saved, to { keep }: ask, then keep("here") or keep("saved").
    async function connect(pasted) {
      const t = (pasted || spare() || "").replace(/\s+/g, ""), p = await Repo.find(t, NAME), door = Repo.open(t, p);
      const last = lastSaved(), before = load(), { files } = await fetchFiles(door, null, false);
      const there = F.read(texts(files)), inRepo = Object.keys(files).length > 0, old = await oldGist();

      const finish = (data, options) => queue(async () => {
        const kept = Object.fromEntries(Object.keys(ls).filter(k => k.startsWith(ns + ".")).map(k => [k, ls.getItem(k)]));
        try {
          if (!last || last.repo !== p.repo || options.replace) ls.removeItem(SAVED);
          save(data);
          await run(door, p, { check: true, ...options });
          ls.setItem(TOKEN, t);
          trouble = null;
        } catch (e) {
          for (const k of Object.keys(ls)) if (k.startsWith(ns + ".") && !(k in kept)) ls.removeItem(k);
          for (const k in kept) ls.setItem(k, kept[k]);
          throw e;
        }
        await synced(true);
        return null;
      });

      // This device was in step with that gist until now, or with this repository: nothing to choose, so the two are put together.
      if (old && old.own) return finish(M.merge(before, old.record), { backup: old.record });
      if (last && last.repo === p.repo) return finish(before, {});
      const mine = F.live(before), empty = !M.KINDS.some(k => Object.keys(mine[k]).length);
      const saved = inRepo ? Fb.merge3(null, M.empty(), there) : old ? old.record : null, backup = old ? old.record : undefined;
      if (!saved) return finish(before, {});
      const both = inRepo ? F.live(Fb.merge3(null, before, there)) : F.live(M.merge(before, saved));
      if (empty || F.same(both, F.live(saved))) return finish(saved, { backup });
      return { keep: which => which === "here" ? finish(before, { replace: true, backup }) : finish(saved, { backup }) };
    }

    return {
      NAME, sync, later, connect, token,
      trouble: () => trouble,
      url: () => { const s = lastSaved(); return s ? `https://github.com/${s.repo}` : "https://github.com"; },
      canReuse: () => !!spare(),
      disconnect() { clearTimeout(timer); timer = trouble = null; ls.removeItem(TOKEN); }
    };
  };
})(globalThis.Fb = globalThis.Fb || {});
