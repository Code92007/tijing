import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import vm from "node:vm";

const app = await readFile(new URL("../app.js", import.meta.url), "utf8");

function loadThinking() {
  const context = vm.createContext({
    document: { querySelector: () => ({ addEventListener() {} }), addEventListener() {} },
    window: {}, location: { hash: "#thinking" },
    localStorage: { getItem: () => null, setItem() {} }, structuredClone, URL
  });
  vm.runInContext(app.slice(0, app.indexOf("initializeCloud().catch(")), context);
  return context;
}

test("adds AGC081 B once to the thinking list and links the official editorial", () => {
  const context = loadThinking();
  const matches = vm.runInContext(`
    const old = structuredClone(seedData);
    old.problems = old.problems.filter(p => p.problemId !== "AGC081 B");
    state.data = migrateCatalog(migrateCatalog(old));
    state.data.problems.filter(p => p.problemId === "AGC081 B");
  `, context);
  assert.equal(matches.length, 1);
  assert.deepEqual([...matches[0].knowledge], ["thinking"]);
  assert.equal(matches[0].rating, 2641);
  assert.equal(matches[0].solutions.length, 1);
  for (const query of ["AGC081B", "Simultaneous Reflection", "交错和"]) {
    context.query = query;
    const html = vm.runInContext("state.query = query; renderKnowledge(); els.knowledgeContent.innerHTML", context);
    assert.equal(html.split('data-toggle-done="thinking-agc081-b"').length - 1, 1);
    assert.ok(html.includes('href="https://atcoder.jp/contests/agc081/tasks/agc081_b"'));
    assert.ok(html.includes('href="https://atcoder.jp/contests/agc081/editorial/30418"'));
  }
});

test("ARC217 B shares its existing recommendation and completion across both lists", () => {
  const context = loadThinking();
  const records = vm.runInContext(`
    const old = structuredClone(seedData);
    const arc = old.problems.find(p => p.id === "pinhaoti-arc217-b");
    arc.knowledge = ["pinhaoti"];
    arc.solutions = [];
    arc.techniques = [];
    arc.note = "我的笔记";
    state.progress.completed[arc.id] = "legacy";
    state.data = migrateCatalog(migrateCatalog(old));
    state.data.problems.filter(p => p.url === arc.url);
  `, context);
  assert.equal(records.length, 1);
  assert.deepEqual([...records[0].knowledge], ["pinhaoti", "thinking"]);
  assert.equal(records[0].recommendedBy, "XK");
  assert.equal(records[0].note, "我的笔记");
  assert.equal(records[0].solutions.length, 1);
  for (const topic of ["thinking", "pinhaoti"]) {
    context.topic = topic;
    const html = vm.runInContext(`
      state.topicId = state.route = topic;
      state.query = "ARC217B";
      renderKnowledge();
      els.knowledgeContent.innerHTML;
    `, context);
    assert.equal(html.split('data-toggle-done="pinhaoti-arc217-b"').length - 1, 1);
    assert.ok(html.includes("is-completed"));
    assert.ok(html.includes('href="https://atcoder.jp/contests/arc217/tasks/arc217_b"'));
    assert.ok(html.includes('href="https://atcoder.jp/contests/arc217/editorial/18416"'));
  }
});

test("adds CF757F once and links its first mandatory vertex solution and source", async () => {
  const context = loadThinking();
  const matches = vm.runInContext(`
    const old = structuredClone(seedData);
    old.problems = old.problems.filter(p => p.problemId !== "757F");
    state.data = migrateCatalog(migrateCatalog(old));
    state.data.problems.filter(p => p.problemId === "757F");
  `, context);
  assert.equal(matches.length, 1);
  assert.equal(matches[0].rating, 2800);
  assert.equal(matches[0].solutions.length, 1);
  for (const query of ["CF757F", "Team Rocket Rises Again", "必经点", "Dijkstra"]) {
    context.query = query;
    const html = vm.runInContext("state.query = query; renderKnowledge(); els.knowledgeContent.innerHTML", context);
    assert.equal(html.split('data-toggle-done="thinking-cf757-f"').length - 1, 1);
    assert.ok(html.includes('href="https://codeforces.com/contest/757/problem/F"'));
    assert.ok(html.includes('href="https://github.com/Code92007/tijing/blob/main/solutions/cf757f/cf757f.md"'));
  }
  const directory = new URL("../solutions/cf757f/", import.meta.url);
  const article = await readFile(new URL("cf757f.md", directory), "utf8");
  const cpp = await readFile(new URL("cf757f.cpp", directory), "utf8");
  assert.ok(article.includes("(./cf757f.cpp)"));
  assert.equal(article.split("```cpp\n")[1].split("```")[0], cpp);
});

test("adds CF2223C once to older thinking collections and finds it by number or technique", () => {
  const context = loadThinking();
  const matches = vm.runInContext(`
    const old = structuredClone(seedData);
    old.problems = old.problems.filter(p => p.problemId !== "2223C");
    state.data = migrateCatalog(migrateCatalog(old));
    state.data.problems.filter(p => p.problemId === "2223C");
  `, context);
  assert.equal(matches.length, 1);
  assert.equal(matches[0].rating, 2400);
  assert.equal(matches[0].solutions.length, 2);
  for (const query of ["CF2223C", "Zhily and Signpost", "最小公倍数"]) {
    context.query = query;
    const html = vm.runInContext("state.query = query; renderKnowledge(); els.knowledgeContent.innerHTML", context);
    assert.ok(html.includes('data-toggle-done="thinking-cf2223-c"'));
    assert.ok(html.includes('href="https://codeforces.com/problemset/problem/2223/C"'));
    assert.ok(html.includes('href="https://codeforces.com/blog/entry/153567"'));
  }
});

test("finds CF1775E in the thinking collection and links to its solution", async () => {
  const context = loadThinking();
  for (const query of ["CF1775E", "Round 843", "The Human Equation"]) {
    context.query = query;
    const html = vm.runInContext("state.query = query; renderKnowledge(); els.knowledgeContent.innerHTML", context);
    assert.match(html, /思维题题单/);
    assert.equal(html.split('data-toggle-done="thinking-cf1775-e"').length - 1, 1);
    assert.ok(html.includes('href="https://codeforces.com/contest/1775/problem/E"'));
    assert.ok(html.includes('href="https://github.com/Code92007/tijing/blob/main/solutions/cf1775e/cf1775e.md"'));
  }
  const directory = new URL("../solutions/cf1775e/", import.meta.url);
  const article = await readFile(new URL("cf1775e.md", directory), "utf8");
  const cpp = await readFile(new URL("cf1775e.cpp", directory), "utf8");
  assert.equal(article.split("```cpp\n")[1].split("```")[0], cpp);
});

test("upgrades the original CF1775E note once and preserves user edits and links", () => {
  const context = loadThinking();
  vm.runInContext(`
    const id = "thinking-cf1775-e";
    const original = seedData.problems.find(p => p.id === id);
    const previous = { ...original, note: collectionInitialNotes[id], solutions: [] };
    const upgrade = p => migrateCatalog(migrateCatalog({ ...seedData, problems: [p] }))
      .problems.filter(item => item.problemId === "1775E");
    const custom = { ...previous, note: "我的笔记", solutions: [{ url: "https://example.org/notes" }] };
  `, context);
  const upgraded = vm.runInContext("upgrade(previous)", context);
  assert.equal(upgraded.length, 1);
  assert.match(upgraded[0].note, /Round 843/);
  assert.equal(upgraded[0].solutions.length, 1);
  const [custom] = vm.runInContext("upgrade(custom)", context);
  assert.equal(custom.id, "thinking-cf1775-e");
  assert.equal(custom.note, "我的笔记");
  assert.equal(custom.solutions.length, 2);
  assert.equal(custom.solutions[0].url, "https://example.org/notes");
});

test("adds only Sheikh C2, keeps a single entry after migration, and links both versions in one article", async () => {
  const context = loadThinking();
  const html = vm.runInContext(`
    const old = structuredClone(seedData);
    old.problems = old.problems.filter(p => p.problemId !== "1732C2");
    state.data = migrateCatalog(migrateCatalog(old));
    state.query = "CF1732C2";
    renderKnowledge();
    els.knowledgeContent.innerHTML;
  `, context);
  const problems = vm.runInContext('state.data.problems.filter(p => p.knowledge.includes("thinking") && /^1732C/.test(p.problemId))', context);
  assert.equal(problems.length, 1);
  assert.equal(problems[0].problemId, "1732C2");
  assert.equal(problems[0].rating, 2100);
  assert.equal(problems[0].solutions.length, 1);
  assert.ok(html.includes('href="https://codeforces.com/problemset/problem/1732/C2"'));
  assert.ok(html.includes('href="https://github.com/Code92007/tijing/blob/main/solutions/cf1732c/cf1732c.md"'));
  const directory = new URL("../solutions/cf1732c/", import.meta.url);
  const article = await readFile(new URL("cf1732c.md", directory), "utf8");
  const blocks = article.split("```cpp\n").slice(1).map(block => block.split("```")[0]);
  assert.equal(blocks.length, 2);
  for (const version of [1, 2]) {
    const source = await readFile(new URL(`cf1732c${version}.cpp`, directory), "utf8");
    assert.equal(blocks[version - 1], source);
  }
});
