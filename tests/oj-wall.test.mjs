import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import vm from "node:vm";
import test from "node:test";

const load = path => readFile(new URL("../" + path, import.meta.url), "utf8");
const app = (await load("app.js")).split("initializeCloud().catch(")[0];
const wall = await load("oj-wall.js");
const regional = JSON.parse(await load("regionals/2026.json")).problems[0];
const regionalJS = await load("regional-problem-sets.js");

function setup() {
  const storage = new Map(), controls = {}, requests = [];
  const element = id => controls[id] ??= {
    classList: { toggle() {} }, setAttribute() {}, addEventListener() {},
    querySelector(name) { return element(id + name); }
  };
  const document = { getElementById: element, querySelector: element, addEventListener() {} };
  const localStorage = {
    getItem: key => storage.get(key) ?? null,
    setItem: (key, value) => storage.set(key, value),
    removeItem: key => storage.delete(key)
  };
  const window = { document, addEventListener() {}, setInterval() {} };
  const context = vm.createContext({
    location: { hash: "#pinhaoti", origin: "https://tijing.wannafly.cn" },
    window, document, localStorage, structuredClone, URL, AbortController, setTimeout, clearTimeout,
    fetch: async (url, options) => {
      assert.equal(url, "https://oj-train-wall.wannafly.cn/api/integration/v1/me/tijing");
      assert.equal(options.credentials, "include");
      assert.equal(options.method, "POST");
      requests.push(JSON.parse(options.body));
      return context.reply;
    }
  });
  const run = code => vm.runInContext(code, context);
  run(regionalJS);
  run(wall);
  run(app);
  const problems = run("state.data.problems");
  window.TijingWall.init(() => [...problems, regional], () => run("renderKnowledge()"));
  const html = query => {
    context.query = query;
    return run("state.query = query; renderKnowledge(); els.knowledgeContent.innerHTML");
  };
  const response = (solved, status = 200) => ({
    status, ok: status === 200, json: async () => ({ ok: true, subject: "test-id", username: "test", solved })
  });
  return { context, run, window, storage, controls, requests, html, response };
}

test("More's list preserves order, includes only D2 and leaves missing ratings unset", () => {
  const { run, html } = setup();
  const ids = ["2230E","2268C","2234F","2224D","2237E","2238E","2245E","2255D","2302C","2302D2","2225E","2241F"];
  const data = run('migrateCatalog(migrateCatalog(state.data)).problems');
  const more = Array.from(data).filter(p => p.recommendedBy === "More");
  assert.deepEqual(more.map(p => p.problemId), ids);
  assert.deepEqual(more.filter(p => !p.rating).map(p => p.problemId), ["2302C", "2302D2"]);
  assert.equal((html("More").match(/data-label="来自谁">More</g) || []).length, 12);
  assert.match(html("CF2302D2"), /2302\/problem\/D2/);
  run('state.trainingDifficulty = "待定"');
  assert.equal((html("More").match(/class="difficulty pending"/g) || []).length, 2);
  run('state.trainingDifficulty = "全部"');
  assert.match(html("Emmm"), /P13552 鱼类考古学/);
  assert.equal(Array.from(data).filter(p => p.knowledge.includes("thinking") && p.problemId === "2246E").length, 1);
  assert.equal(run('getTopicProblemCount("pinhaoti")'), 30);
  run('state.topicId = state.route = "thinking"');
  assert.match(html("CF2246E"), /lce4113 and Security Game/);
});

test("keeps the ten original 小茵 recommendations without ranks and recognizes both Star Map IDs", async () => {
  const { run, html, context, controls, response } = setup();
  const ids = ["2208C", "2253E", "2225F", "2292H", "2285F", "2259F", "2229F", "2260G", "2283F", "2215E"];
  const added = run(`
    const before = structuredClone(seedData);
    before.problems = before.problems.filter(p => p.recommendedBy !== "小茵");
    state.data = migrateCatalog(migrateCatalog(before));
    state.data.problems.filter(p => p.knowledge.includes("pinhaoti") && p.recommendedBy === "小茵");
  `);
  assert.deepEqual(Array.from(added, p => p.problemId), ids);
  for (const p of added) {
    assert.deepEqual([...p.knowledge], ["pinhaoti", "cf2026-top48"]);
    assert.doesNotMatch(p.note, /最夯榜第/);
  }
  assert.equal(added[3].rating, 2500);
  assert.equal(added[3].note, "");
  assert.equal((html("小茵").match(/data-label="来自谁">小茵</g) || []).length, 10);
  assert.match(html("CF2216F"), /2215\/problem\/E/);
  assert.doesNotMatch(html("小茵"), /最拉榜|Oriented Journey/);
  context.reply = response(["codeforces:2216F"]);
  await controls.wallSync.onclick();
  assert.match(html("Star Map"), /is-wall-ac/);
});

test("finds CF1981D by 竹林 after upgrading an older collection", () => {
  const { run, html } = setup();
  run(`
    const before = structuredClone(seedData);
    before.problems = before.problems.filter(p => p.problemId !== "1981D");
    state.data = migrateCatalog(migrateCatalog(before));
  `);
  const result = html("竹林");
  assert.equal(result.match(/class="problem-row"/g)?.length, 1);
  assert.ok(result.includes('href="https://codeforces.com/contest/1981/problem/D"'));
  assert.match(result, /CF1981 D — Turtle and Multiplication/);
  assert.match(result, /data-label="来自谁">竹林</);
  assert.match(result, /2400/);
});

test("links only on request, matches exact versions and verified aliases, and keeps manual progress separate", async () => {
  const { run, context, window, requests, storage, controls, html, response } = setup();
  const original = run("JSON.stringify(state.data)");
  assert.equal(requests.length, 0);
  run('state.progress.completed["pinhaoti-cf2230-e"] = "legacy"');
  context.reply = response(["codeforces:2223B", "codeforces:2269E", "codeforces:2230E",
                            "luogu:P13552", "atcoder:arc194_d", "qoj:23665"]);
  await controls.wallSync.onclick();
  assert.equal(requests.length, 1);
  assert.deepEqual(Object.keys(requests[0]), ["keys"]);
  assert.equal(requests[0].keys.includes("codeforces:2302D2"), true);
  assert.equal(requests[0].keys.includes("codeforces:2302D1"), false);
  assert.equal((html("More").match(/class="problem-row is-wall-ac"/g) || []).length, 3);
  assert.match(html("Emmm"), /OJ Wall 已通过/);
  assert.match(html("CuteCube"), /is-wall-ac/);
  assert.doesNotMatch(html("2302D2"), /is-wall-ac/);
  assert.match(window.TijingRegionals.renderProblem(regional), /is-wall-ac/);
  assert.equal(run("state.data.problems.filter(isProblemDone).length"), 5);
  assert.equal(run("JSON.stringify(state.data)"), original);
  assert.equal(storage.get("tijing-oj-wall-v1"), "test-id");
  assert.equal(run('state.data.problems.some(p => wasCompletedThisWeek(p))'), false);
  controls.wallUnlink.onclick();
  assert.equal(storage.has("tijing-oj-wall-v1"), false);
  assert.doesNotMatch(html("More"), /is-wall-ac/);
  assert.match(html("2230E"), /is-completed/);
  assert.equal(run("state.data.problems.filter(isProblemDone).length"), 1);
});

test("login expiry and changed accounts remove green rows, late replies cannot undo unlink", async () => {
  const { context, controls, requests, storage, html, response } = setup();
  const sync = controls.wallSync.onclick;
  context.reply = response(["codeforces:2302D2"]);
  await sync();
  assert.match(html("2302D2"), /is-wall-ac/);
  context.reply = response([], 401);
  await sync();
  assert.equal(requests[1].subject, "test-id");
  assert.match(controls.wallStatus.textContent, /登录/);
  assert.doesNotMatch(html("2302D2"), /is-wall-ac/);
  context.reply = response([], 409);
  await sync();
  assert.equal(storage.has("tijing-oj-wall-v1"), false);
  context.reply = response(["codeforces:2302D2"]);
  await sync();
  const inflight = sync();
  controls.wallUnlink.onclick();
  await inflight;
  assert.equal(storage.has("tijing-oj-wall-v1"), false);
  assert.doesNotMatch(html("2302D2"), /is-wall-ac/);
});

test("normalizes platform IDs without confusing tasks or inferring a match from a name", () => {
  const { window } = setup();
  const keys = (url, oj, problemId) => [...window.TijingWall.problemKeys({url, oj, problemId})];
  assert.deepEqual(keys("https://codeforces.com/problemset/gymProblem/104076/C"), ["codeforces:104076C"]);
  assert.deepEqual(keys("https://www.luogu.com.cn/problem/CF2302D1"), ["codeforces:2302D1"]);
  assert.deepEqual(keys("https://codeforces.com/contest/2302/problem/D2"), ["codeforces:2302D2", "codeforces:2303F2"]);
  assert.deepEqual(keys("https://www.luogu.com.cn/problem/AT_arc194_d"), ["atcoder:arc194_d"]);
  assert.deepEqual(keys("https://qoj.ac/contest/1301/problem/6789"), ["qoj:6789"]);
  assert.deepEqual(keys("https://vjudge.net/problem/HDU-4003"), ["hdu:4003"]);
  assert.deepEqual(keys("https://ac.nowcoder.com/acm/contest/123/A", "牛客", "123 A"), []);
  assert.deepEqual(keys("https://ac.nowcoder.com/acm/problem/123"), ["nowcoder:123"]);
  assert.deepEqual(keys("https://example.org", "洛谷", "P13552"), ["luogu:P13552"]);
  assert.deepEqual(keys("https://example.org", "other", "2302D2"), []);
});
