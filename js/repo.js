// Many small files in one private GitHub repository, saved together as one commit: either all of them arrive or none does.
// It knows nothing about books, so that another app can use it.
//
// Repo.find(token, name) is the repository of that name in the account the token belongs to: { repo, branch }. It has to be private.
// Repo.open(token, { repo, branch }) gives:
//   head()                          the newest commit, or null when nothing has been saved yet
//   list(commit)                    { path: sha } of every file in it
//   read(sha)                       a file's text
//   start(path, text)               the first file in an empty repository
//   commit(parent, files, message)  files: { path: text, or null to delete it }. Refused with status 422 when someone else saved meanwhile.
// An error carries GitHub's status, or 0 when it couldn't be reached.
(function (Fb) {
  const API = "https://api.github.com";
  async function ask(token, path, { method = "GET", body, raw } = {}) {
    const fail = (status, message) => Object.assign(new Error(message), { status, step: method });
    let res;
    try {
      res = await fetch(API + path, { method, cache: "no-store", body: body && JSON.stringify(body),
        headers: { Authorization: "Bearer " + token, Accept: raw ? "application/vnd.github.raw+json" : "application/vnd.github+json" } });
      if (res.ok) return raw ? await res.text() : await res.json();
    } catch (e) { throw fail(0, "Couldn't reach GitHub"); }
    throw fail(res.status, "GitHub " + res.status);
  }

  async function find(token, name) {
    const repo = `${(await ask(token, "/user")).login}/${name}`, about = await ask(token, "/repos/" + repo);
    if (!about.private) throw Object.assign(new Error("public repository"), { status: 403, open: true });
    return { repo, branch: about.default_branch };
  }

  const bytes = s => new TextEncoder().encode(s);
  const base64 = s => { let out = ""; for (const b of bytes(s)) out += String.fromCharCode(b); return btoa(out); };
  // The name git itself gives a file with this text.
  async function shaOf(text) {
    const body = bytes(text), start = bytes(`blob ${body.length}\0`), all = new Uint8Array(start.length + body.length);
    all.set(start); all.set(body, start.length);
    return [...new Uint8Array(await crypto.subtle.digest("SHA-1", all))].map(b => b.toString(16).padStart(2, "0")).join("");
  }

  function open(token, { repo, branch }) {
    const at = `/repos/${repo}`, ref = `heads/${branch}`, post = (path, body, method = "POST") => ask(token, at + path, { method, body });
    return {
      head: () => ask(token, `${at}/git/ref/${ref}`).then(r => r.object.sha, e => { if (e.status === 409) return null; throw e; }),
      async list(commit) {
        const { tree, truncated } = await ask(token, `${at}/git/trees/${commit}?recursive=1`);
        if (truncated) throw Object.assign(new Error("too many files"), { status: 500 });
        return Object.fromEntries(tree.filter(f => f.type === "blob").map(f => [f.path, f.sha]));
      },
      read: sha => ask(token, `${at}/git/blobs/${sha}`, { raw: true }),
      start: (path, text) => post(`/contents/${path}`, { message: "Start", content: base64(text) }, "PUT"),
      async commit(parent, files, message) {
        const { tree } = await ask(token, `${at}/git/commits/${parent}`);
        const next = await post("/git/trees", { base_tree: tree.sha, tree: Object.entries(files).map(([path, text]) => ({ path, mode: "100644", type: "blob", ...(text === null ? { sha: null } : { content: text }) })) });
        const { sha } = await post("/git/commits", { message, tree: next.sha, parents: [parent] });
        await post(`/git/refs/${ref}`, { sha, force: false }, "PATCH");
        return sha;
      }
    };
  }

  Fb.repo = { find, open, shaOf };
})(globalThis.Fb = globalThis.Fb || {});
