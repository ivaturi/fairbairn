// The move and the sync page in a browser, against the imitation of GitHub, with screenshots:
// node tools/screens-saving.mjs <a clone of ivaturi.github.io> [folder for the screenshots]. Needs Playwright; not part of test.mjs.
import { createRequire } from "node:module"; import http from "node:http"; import fs from "node:fs"; import assert from "node:assert/strict";
import { fakeGitHub } from "./fake-github.mjs";
const { chromium, devices } = createRequire(import.meta.url)("playwright");
const F=new URL("../",import.meta.url).pathname,L=(process.argv[2]||F+"../ivaturi.github.io").replace(/\/?$/,"/"),OUT=process.argv[3]||"/tmp/fairbairn-screens";fs.mkdirSync(OUT,{recursive:true});const T={html:"text/html",js:"text/javascript",css:"text/css",json:"application/json",svg:"image/svg+xml",woff2:"font/woff2",wasm:"application/wasm"};
http.createServer((q,r)=>{let u=decodeURIComponent(q.url.split("?")[0]);let f=u.startsWith("/fairbairn/dev/")?F+u.slice(15):u.startsWith("/fairbairn/")?F+u.slice(11):L+u.slice(1);if(f.endsWith("/"))f+="index.html";fs.readFile(f,(e,b)=>{r.writeHead(e?404:200,{"content-type":T[f.split(".").pop()]||"text/plain; charset=utf-8"});r.end(b)})}).listen(8124);
const b=await chromium.launch(),G=fakeGitHub();let errs=0;
const dev=async(opt=devices["iPhone 13"],store={})=>{const c=await b.newContext(opt);await c.route("https://api.github.com/**",async route=>{const q=route.request();const H={"access-control-allow-origin":"*","access-control-allow-headers":"*","access-control-allow-methods":"*"};if(q.method()==="OPTIONS")return route.fulfill({status:204,headers:H});const u=new URL(q.url());const a=G.answer(q.method(),u.pathname+u.search,q.postData()?q.postDataJSON():null,(q.headers().authorization||"").slice(7));route.fulfill({status:a.status,headers:H,contentType:"application/json",body:typeof a.body==="string"?a.body:JSON.stringify(a.body)})});
 const p=await c.newPage();p.on("pageerror",e=>{errs++;console.log("PAGEERROR",e.message)});p.on("console",m=>{if(m.type()==="error"&&!/40\d/.test(m.text()))console.log("console",m.text())});
 await p.goto("http://localhost:8124/fairbairn/dev/CHANGELOG.md");await p.evaluate(s=>{for(const k in s)localStorage.setItem(k,s[k])},store);await p.goto("http://localhost:8124/fairbairn/dev/");await p.waitForSelector("#app *");return p};
const go=async(p,h)=>{await p.evaluate(h=>{location.hash=h},h);await p.waitForTimeout(150)},shot=async(p,n)=>{await p.waitForTimeout(900);return p.screenshot({path:`${OUT}/${n}.png`})};
const a=await dev();await a.evaluate(()=>Fb.samples.add());const was=await a.evaluate(()=>JSON.stringify(Fb.format.live(Fb.store.load())));
const data=await a.evaluate(()=>localStorage.getItem("fairbairn-dev.data.v1"));G.gists={g1:{id:"g1",files:{"fairbairn-dev.json":{content:data}}}};G.repo("fairbairn-books");
await a.evaluate(()=>localStorage.setItem("fairbairn.gist.token","GIST"));
await go(a,"#/sync");await shot(a,"1-move");
await a.fill("#token","NOPE");await a.click("#connect");await a.waitForSelector(".flash[role]");await shot(a,"2-bad");
await a.fill("#token","GOOD");await a.click("#connect");await a.waitForSelector("#now");console.log(await a.textContent(".flash"));await shot(a,"3-done");
assert.equal(await a.evaluate(()=>JSON.stringify(Fb.format.live(Fb.store.load()))),was);console.log(G.log(),Object.keys(G.files()).length);
// second device, something of its own → question
const i=await dev(devices["iPad (gen 7)"]);await i.evaluate(()=>Fb.store.addBook({title:"Only on the iPad"}));await go(i,"#/sync");await shot(i,"4-ipad");await i.fill("#token","GOOD");await i.click("#connect");await i.waitForSelector("[data-keep]");await shot(i,"5-ask");await i.click("[data-keep=saved]");await i.waitForSelector("#now");
assert.equal(await i.evaluate(()=>Fb.model.liveBooks(Fb.store.load()).length),100);
// change through UI store; saved by itself after the pause
const n=G.log().length;await a.evaluate(()=>{Fb.store.updateBook("sample-b6",{rating:4});Fb.store.updateBook("sample-b6",{from:"Bengt"})});await a.waitForTimeout(6000);assert.equal(G.log().length,n+1);assert.match(G.files()["dev/books/aniara.json"],/"rating": 4[\s\S]*"from": "Bengt"/);
await i.reload();await i.waitForTimeout(800);assert.equal(await i.evaluate(()=>Fb.store.load().books["sample-b6"].rating),4);
for(const h of ["#/","#/library/all","#/book/sample-b6","#/shelves","#/activity/all","#/stats/2026","#/sharing","#/about","#/settings"]){await go(i,h)}await shot(i,"6-settings");
await go(a,"#/sync");await a.click("#sun, #mode").catch(()=>{});await shot(a,"7-light");
const s=await dev({...devices["iPhone SE"],viewport:{width:320,height:568}});await go(s,"#/sync");await shot(s,"8-320");console.log("overflow",await s.evaluate(()=>document.documentElement.scrollWidth));
// a file that can't be read: settings and the sync page say so, and it goes away once mended
const good=G.files()["dev/books/aniara.json"];G.edit({"dev/books/aniara.json":good.replace("{","{,")});await a.reload();await a.waitForTimeout(800);await go(a,"#/settings");await shot(a,"9-trouble");await a.goto("http://localhost:8124/fairbairn/dev/#sync");await a.waitForSelector("#now");await shot(a,"10-broken");assert.match(await a.textContent(".flash"),/dev\/books\/aniara\.json/);
G.edit({"dev/books/aniara.json":good});await a.click("#now");await a.waitForFunction(()=>document.querySelector(".flash")?.textContent==="Synced.");
// time with many books
console.log("ms",await a.evaluate(()=>{const d=Fb.store.load(),t=performance.now();const f=Fb.format.write(d);Fb.format.read(f);return [Math.round(performance.now()-t),JSON.stringify(localStorage).length]}));
console.log("errors",errs);await b.close();process.exit(errs?1:0);
