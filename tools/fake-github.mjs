// An imitation of the parts of GitHub that Fairbairn uses, kept in memory: one account, its repositories and its gists.
// answer(method, path, body, token) gives { status, body }. Used by test-saving.mjs.
import { createHash } from "node:crypto";
export const shaOf = text => { const b = Buffer.from(text); return createHash("sha1").update(`blob ${b.length}\0`).update(b).digest("hex"); };

export function fakeGitHub(login = "abhi") {
  // can: what each token may do. repos: name -> { private, branch, head, commits: { sha: { files, parent, message } } }
  const G = { login, can: { GOOD: ["contents", "gists"], GIST: ["gists"], FILES: ["contents"] }, repos: {}, gists: {}, trees: {}, calls: [], down: false, before: null, stale: null, n: 0 };
  G.repo = (name, { open = false } = {}) => G.repos[name] = { private: !open, branch: "main", head: null, commits: {} };
  G.files = (name = "fairbairn-books") => { const r = G.repos[name]; return r.head ? r.commits[r.head].files : {}; };
  G.log = (name = "fairbairn-books") => { const r = G.repos[name], out = []; for (let c = r.head; c; c = r.commits[c].parent) out.push(r.commits[c].message); return out; };
  const add = (r, files, message, parent) => { const sha = "c" + ++G.n; r.commits[sha] = { files, parent, message }; return sha; };
  // Something changed on GitHub itself, or by another device.
  G.edit = (changes, name = "fairbairn-books") => { const r = G.repos[name], files = { ...G.files(name) }; for (const p in changes) if (changes[p] === null) delete files[p]; else files[p] = changes[p]; r.head = add(r, files, "by hand", r.head); };

  G.answer = (method, path, body, token) => {
    G.calls.push(`${method} ${path}`);
    const say = (status, body = {}) => ({ status, body }), can = G.can[token];
    const [route, query = ""] = path.split("?");
    let m = route.match(/^\/gists\/([\w-]+)$/);
    if (m && method === "GET" && !token) return G.gists[m[1]] ? say(200, G.gists[m[1]]) : say(404);
    if (!can) return say(401);
    if (route === "/user") return say(200, { login });
    if (route === "/gists") {
      if (method === "GET") return say(200, can.includes("gists") && !/page=([2-9])/.test(query) ? Object.values(G.gists) : []);
      if (!can.includes("gists")) return say(403);
      const id = "g" + ++G.n; G.gists[id] = { id, files: body.files }; return say(201, G.gists[id]);
    }
    if (m) {
      if (!can.includes("gists") || !G.gists[m[1]]) return say(404);
      if (method === "DELETE") { delete G.gists[m[1]]; return say(204); }
      if (method === "PATCH") Object.assign(G.gists[m[1]].files, body.files);
      return say(200, G.gists[m[1]]);
    }
    m = route.match(/^\/repos\/([\w-]+)\/([\w-]+)(\/.*)?$/);
    const r = m && m[1] === login && can.includes("contents") && G.repos[m[2]], at = (m && m[3]) || "";
    if (!r) return say(404);
    if (!at) return say(200, { private: r.private, default_branch: r.branch });
    if (method !== "GET" && G.readonly) return say(403);
    if (method === "PUT" && at.startsWith("/contents/")) {
      if (G.files(m[2])[at.slice(10)] !== undefined) return say(422);
      r.head = add(r, { ...G.files(m[2]), [at.slice(10)]: Buffer.from(body.content, "base64").toString() }, body.message, r.head);
      return say(201);
    }
    if (!r.head) return say(409, { message: "Git Repository is empty." });
    if (at === `/git/ref/heads/${r.branch}`) return say(200, { object: { sha: G.stale || r.head } });
    let x = at.match(/^\/git\/trees\/(\w+)$/);
    if (x && method === "GET") return say(200, { truncated: false, tree: Object.entries(r.commits[x[1]].files).map(([path, t]) => ({ path, type: "blob", sha: shaOf(t) })) });
    x = at.match(/^\/git\/blobs\/(\w+)$/);
    if (x) { for (const c of Object.values(r.commits)) for (const t of Object.values(c.files)) if (shaOf(t) === x[1]) return say(200, t); return say(404); }
    x = at.match(/^\/git\/commits\/(\w+)$/);
    if (x) return say(200, { tree: { sha: "tree-" + x[1] } });
    if (at === "/git/trees") {
      const files = { ...r.commits[body.base_tree.slice(5)].files };
      for (const f of body.tree) if (f.sha === null) { if (!(f.path in files)) return say(422); delete files[f.path]; } else files[f.path] = f.content;
      const sha = "t" + ++G.n; G.trees[sha] = files; return say(201, { sha });
    }
    if (at === "/git/commits") return say(201, { sha: add(r, G.trees[body.tree], body.message, body.parents[0]) });
    if (method === "PATCH" && at === `/git/refs/heads/${r.branch}`) {
      if (G.before) { const f = G.before; G.before = null; f(); }
      if (r.commits[body.sha].parent !== r.head) return say(422, { message: "Update is not a fast forward" });
      r.head = body.sha; return say(200);
    }
    return say(404);
  };
  G.fetch = async (url, { method = "GET", body, headers = {} } = {}) => {
    await new Promise(r => setTimeout(r, 0));
    if (G.down) throw new TypeError("offline");
    const { status, body: out } = G.answer(method, url.replace("https://api.github.com", ""), body && JSON.parse(body), (headers.Authorization || "").slice(7));
    return { ok: status < 300, status, json: async () => structuredClone(out), text: async () => out };
  };
  return G;
}
