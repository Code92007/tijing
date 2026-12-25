import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import vm from "node:vm";

test("adds CF1720E only to 软件招 and links the two-square construction and source", async () => {
  const app = await readFile(new URL("../app.js", import.meta.url), "utf8");
  const context = vm.createContext({
    document: { querySelector: () => ({ addEventListener() {} }), addEventListener() {} },
    window: {}, location: { hash: "#software-tricks" },
    localStorage: { getItem: () => null, setItem() {} }, structuredClone, URL
  });
  const run = code => vm.runInContext(code, context);
  run(app.slice(0, app.indexOf("initializeCloud().catch(")));
  const records = run(`
    const old = structuredClone(seedData);
    old.problems = old.problems.filter(p => p.problemId !== "1720E");
    state.data = migrateCatalog(migrateCatalog(old));
    state.data.problems.filter(p => p.problemId === "1720E");
  `);
  assert.equal(records.length, 1);
  assert.deepEqual([...records[0].knowledge], ["software-tricks"]);
  assert.equal(records[0].rating, 2700);
  assert.equal(records[0].solutions.length, 1);
  for (const query of ["CF1720E", "Misha and Paintings", "两个正方形", "二维差分"]) {
    context.query = query;
    const html = run("state.query = query; renderKnowledge(); els.knowledgeContent.innerHTML");
    assert.equal(html.split('data-toggle-done="software-cf1720-e"').length - 1, 1);
    assert.ok(html.includes('href="https://codeforces.com/contest/1720/problem/E"'));
    assert.ok(html.includes('href="https://github.com/Code92007/tijing/blob/main/solutions/cf1720e/cf1720e.md"'));
  }
  const directory = new URL("../solutions/cf1720e/", import.meta.url);
  const article = await readFile(new URL("cf1720e.md", directory), "utf8");
  const cpp = await readFile(new URL("cf1720e.cpp", directory), "utf8");
  assert.ok(article.includes("(./cf1720e.cpp)"));
  assert.equal(article.split("```cpp\n")[1].split("```")[0], cpp);
});
