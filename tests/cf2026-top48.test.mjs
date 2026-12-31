import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import vm from "node:vm";

const load = path => readFile(new URL("../" + path, import.meta.url), "utf8");
const app = (await load("app.js")).split("initializeCloud().catch(")[0];
const exporter = await load("problem-set-export.js");
const ids = [
  "2292H", "2266D", "2187A", "2222C", "2208C", "2305F", "2185F", "2241F",
  "2232C2", "2278E", "2254F", "2239B", "2259F", "2201C", "2226D", "2227H",
  "2210D", "2245E", "2272D", "2189E", "2219C", "2196C2", "2257E", "2289E",
  "2192E", "2284D", "2290H", "2283F", "2225F", "2223C", "2190C", "2211E",
  "2237F", "2271E", "2226E", "2193H", "2273B", "2246E", "2253E", "2201F2",
  "2200H", "2231F", "2194F2", "2215E", "2229F", "2285F", "2262D", "2260G"
];

function setup() {
  const location = { hash: "#cf2026-top48", href: "https://tijing.wannafly.cn/#cf2026-top48" };
  const context = vm.createContext({
    document: {
      querySelector: () => ({ style: {}, addEventListener() {} }),
      querySelectorAll: () => [], addEventListener() {}
    },
    window: { location }, location, structuredClone, URL,
    localStorage: { getItem: () => null, setItem() {} }
  });
  const run = code => vm.runInContext(code, context);
  run(exporter);
  run(app);
  return run;
}

test("independent Top 48 route, sidebar, search and export follow Luogu training 1166319", async () => {
  const run = setup();
  assert.match(await load("index.html"), /data-route="cf2026-top48"/);
  assert.equal(run("state.route"), "cf2026-top48");
  assert.equal(run("renderSidebar(); els.xiaoyinNavCount.textContent"), 48);
  assert.equal(run("getRootTopics().some(t => t.id === state.route)"), false);
  const html = run('state.query = "小茵"; renderKnowledge(); els.knowledgeContent.innerHTML');
  assert.match(html, /https:\/\/www.luogu.com.cn\/training\/1166319/);
  assert.ok(html.includes('href="https://www.bilibili.com/video/BV1X12xz8Et9/"'));
  assert.doesNotMatch(html, /最夯榜第/);
  assert.equal(html.match(/data-label="来自谁">小茵</g).length, 48);
  const list = run("createTopicProblemSetManifest(state.topicId).manifest.problems");
  assert.deepEqual(Array.from(list, p => p.problemId), ids);
  assert.ok(list.every(p => p.recommendedBy === "小茵" && p.ratingSource === "Codeforces" && p.rating));
  let last = -1;
  for (const p of list) {
    const pos = html.indexOf('href="' + p.url + '"');
    assert.ok(pos > last, p.problemId);
    last = pos;
  }
  const filtered = run('state.query = "CF2232C2"; renderKnowledge(); els.knowledgeContent.innerHTML');
  assert.equal(filtered.match(/class="problem-row/g).length, 1);
  assert.match(filtered, /2232\/problem\/C2/);
});

test("migration shares progress and solutions without changing the original recommender", () => {
  const run = setup();
  run(`
    const old = structuredClone(seedData);
    old.topics = old.topics.filter(t => t.id !== state.route);
    old.problems = old.problems.filter(p => !p.id.startsWith("cf2026-top48-"));
    for (const p of old.problems) p.knowledge = p.knowledge.filter(id => id !== state.route);
    const original = old.problems.find(p => p.problemId === "2245E");
    original.note = "我的笔记";
    state.progress.completed[original.id] = "legacy";
    state.data = migrateCatalog(old);
  `);
  assert.equal(run("JSON.stringify(migrateCatalog(state.data)) === JSON.stringify(state.data)"), true);
  assert.equal(run("getTopicProblemCount(state.route)"), 48);
  assert.equal(run('state.data.problems.filter(p => p.problemId === "2245E").length'), 1);
  assert.equal(run('getTopicProblems(state.route).find(p => p.problemId === "2223C").solutions.length'), 2);
  for (const [route, by] of [["cf2026-top48", "小茵"], ["pinhaoti", "More"]]) {
    const html = run(`state.topicId = state.route = "${route}"; state.query = "CF2245E"; renderKnowledge(); els.knowledgeContent.innerHTML`);
    assert.match(html, /is-completed/);
    assert.match(html, /我的笔记/);
    assert.ok(html.includes('data-label="来自谁">' + by + '<'));
    if (route === "pinhaoti") {
      const results = run('state.query = "小茵"; renderKnowledge(); els.knowledgeContent.innerHTML');
      assert.doesNotMatch(results, /Tom and Jerry/);
    }
    assert.equal(run('createTopicProblemSetManifest(state.route).manifest.problems.find(p => p.problemId === "2245E").recommendedBy'), by);
  }
});

test("old offline notes lose only generated rankings, including in search and export", () => {
  const run = setup();
  run(`
    const cached = structuredClone(state.data);
    cached.schemaVersion = 38;
    const setNote = (id, note) => { cached.problems.find(p => p.problemId === id).note = note; };
    setNote("2208C", "Codeforces 2026 年度最夯榜第 50 名。");
    setNote("2253E", "Codeforces 2026 年度最夯榜第 49 名。我的笔记");
    setNote("2292H", "Codeforces 2026 年度最夯榜第 47 名。榜单标注难度分为 2500。");
    setNote("2215E", "Codeforces 2026 年度最夯榜第 41 名。同题编号 CF2216F。");
    setNote("2225F", "个人记录第 49 名。");
    localStorage.getItem = () => JSON.stringify(cached);
    state.data = loadData();
  `);
  const list = run("createTopicProblemSetManifest(state.topicId).manifest.problems");
  const notes = new Map(Array.from(list, p => [p.problemId, p.note]));
  assert.equal(notes.size, 48);
  assert.equal(notes.get("2208C"), "");
  assert.equal(notes.get("2253E"), "我的笔记");
  assert.equal(notes.get("2292H"), "");
  assert.equal(notes.get("2215E"), "同题编号 CF2216F。");
  assert.equal(notes.get("2225F"), "个人记录第 49 名。");
  assert.doesNotMatch(JSON.stringify(list), /最夯榜第/);
  assert.equal(run('state.query = "最夯榜第"; getTopicProblems(state.route).filter(matchesQuery).length'), 0);
  assert.equal(run("JSON.stringify(migrateCatalog(state.data)) === JSON.stringify(state.data)"), true);
});
