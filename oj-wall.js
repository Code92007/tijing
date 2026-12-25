/* Only remember the linked account. AC records belong to the active Wall session. */
(function (root) {
  "use strict";

  const primary = "https://tijing.wannafly.cn";
  const endpoint = "https://oj-train-wall.wannafly.cn/api/integration/v1/me/tijing";
  const storageKey = "tijing-oj-wall-v1";
  // Shared Div. 1 / Div. 2 statements. Never infer aliases from titles or drop a version suffix.
  const shared = [
    ["2224D", "2223B"], ["2268C", "2269E"], ["2255D", "2256F"],
    ["2302C", "2303E"], ["2302D2", "2303F2"], ["2215E", "2216F"]
  ];
  const cfKeys = (id) => {
    const code = id.replace(/^CF/i, "").toUpperCase();
    if (!/^\d+[A-Z]\d*$/.test(code)) return [];
    return (shared.find(pair => pair.includes(code)) || [code]).map(value => "codeforces:" + value);
  };

  function problemKeys(problem) {
    const source = normalizedProblemUrl(problem.url);
    const cf = source.match(/^codeforces(?:-gym)?:(\d+):([a-z]\d*)$/);
    if (cf) return cfKeys(cf[1] + cf[2]);
    if (/^(?:atcoder:[a-z0-9_-]+|qoj:\d+|hdu:\d+)$/.test(source)) return [source];
    const nowcoder = source.match(/^nowcoder:problem\/(\d+)$/);
    if (nowcoder) return ["nowcoder:" + nowcoder[1]];
    const leetcode = source.match(/^leetcode\.(?:cn|com)\/(?:contest\/[^/]+\/)?problems\/([\w-]+)/);
    if (leetcode) return ["leetcode:" + leetcode[1]];
    const vj = source.match(/^vjudge\.net\/problem\/([a-z]+)-([a-z\d_-]+)$/);
    const oj = vj?.[1] || String(problem.oj || "").toLowerCase();
    const id = (vj?.[2] || String(problem.problemId || "")).replace(/\s/g, "").toUpperCase();
    if (["codeforces", "cf", "gym"].includes(oj)) return cfKeys(id);
    if (source.startsWith("luogu:") || oj === "洛谷" || oj === "luogu") {
      const pid = source.startsWith("luogu:") ? source.slice(6).toUpperCase() : id;
      if (pid.startsWith("CF")) return cfKeys(pid);
      if (pid.startsWith("AT_")) return ["atcoder:" + pid.slice(3).toLowerCase()];
      return /^[A-Z]+\d+[A-Z\d]*$/.test(pid) ? ["luogu:" + pid] : [];
    }
    if (oj === "atcoder" && /^\w+_\w+$/.test(id)) return ["atcoder:" + id.toLowerCase()];
    if (["qoj", "poj", "hdu", "uva", "zoj", "fzu", "spoj", "loj"].includes(oj) && /^[A-Z\d]+$/.test(id)) {
      return [oj + ":" + id];
    }
    return [];
  }

  let accepted = new Set();
  const has = problem => accepted.size > 0 && problemKeys(problem).some(key => accepted.has(key));

  function init(problems, redraw) {
    const byId = id => document.getElementById(id);
    const button = byId("wallButton"), dialog = byId("wallDialog");
    const submit = byId("wallSync"), unlink = byId("wallUnlink"), status = byId("wallStatus");
    const main = byId("wallMain");
    button.onclick = () => {
      main.href = primary + "/" + location.hash;
      dialog.showModal();
    };
    byId("wallClose").onclick = () => dialog.close();
    if (location.origin !== primary) {
      status.textContent = "请在题径主站关联 OJ Wall。各站点的手动进度分别保存。";
      submit.hidden = true;
      main.hidden = false;
      return;
    }

    let subject = localStorage.getItem(storageKey);
    let request = null, lastAttempt = 0, signature = "", timer;
    const keys = () => [...new Set(problems().flatMap(problemKeys))].sort();
    function show(message, label, connected = false) {
      status.textContent = message;
      button.querySelector("span").textContent = label;
      button.title = label;
      button.setAttribute("aria-label", label);
      button.classList.toggle("is-synced", connected);
      byId("wallTitle").textContent = subject ? "OJ Wall 通过记录" : "关联 OJ Wall";
      unlink.hidden = !subject;
      submit.disabled = Boolean(request);
      submit.textContent = request ? "同步中…" : subject ? "刷新记录" : "关联并同步";
    }

    function reset(nextSubject = null) {
      request?.abort();
      request = null;
      subject = nextSubject;
      accepted.clear();
      signature = "";
      lastAttempt = 0;
      show("", "关联 OJ Wall");
      redraw();
    }

    async function sync() {
      if (request) return;
      const current = new AbortController();
      request = current;
      lastAttempt = Date.now();
      const timeout = setTimeout(() => current.abort(), 20000);
      const ids = keys();
      signature = ids.join(",");
      show("正在匹配个人通过记录…", "OJ Wall 同步中");
      let message, label, connected = false;
      try {
        const response = await fetch(endpoint, {
          method: "POST", credentials: "include", cache: "no-store", redirect: "error",
          signal: current.signal, body: JSON.stringify({ keys: ids, subject: subject || undefined })
        });
        if (current !== request) return;
        if (response.status === 401) {
          message = "请先在 OJ Wall 登录个人账号，再回来同步。";
          label = "请登录 OJ Wall";
          accepted.clear();
        } else if (response.status === 409) {
          localStorage.removeItem(storageKey);
          reset();
          message = "OJ Wall 账号已切换。确认后可关联当前账号。";
          show(message, "重新关联 OJ Wall");
          return;
        } else {
          if (!response.ok) throw new Error();
          const data = await response.json();
          if (current !== request) return;
          const requested = new Set(ids);
          if (!data.ok || !data.subject || typeof data.subject !== "string" ||
              (subject && subject !== data.subject) || !Array.isArray(data.solved) ||
              !data.solved.every(id => requested.has(id))) throw new Error();
          localStorage.setItem(storageKey, data.subject);
          subject = data.subject;
          accepted = new Set(data.solved);
          connected = true;
          const count = problems().filter(has).length;
          label = "OJ Wall 已关联";
          message = data.username + " · 已匹配 " + count + " 道题 · " +
            new Date().toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit" }) + " 更新";
        }
      } catch {
        if (request !== current) return;
        label = "OJ Wall 同步失败";
        message = "暂时无法读取 OJ Wall，请稍后重试。" + (accepted.size ? "已保留本页上次匹配结果。" : "");
      } finally {
        clearTimeout(timeout);
        if (request === current) {
          request = null;
          show(message, label, connected);
          redraw();
        }
      }
    }

    submit.onclick = sync;
    unlink.onclick = () => {
      localStorage.removeItem(storageKey);
      reset();
      show("已解除关联。手动进度已保留。", "关联 OJ Wall");
    };
    root.addEventListener("storage", event => {
      if (event.key !== storageKey && event.key !== null) return;
      const next = localStorage.getItem(storageKey);
      if (next === subject) return;
      reset(next);
      if (subject) sync();
    });
    const refresh = () => {
      if (subject && !document.hidden && Date.now() - lastAttempt > 60000) sync();
    };
    root.addEventListener("focus", refresh);
    root.addEventListener("pageshow", event => { if (event.persisted && subject) sync(); });
    root.setInterval(refresh, 10 * 60000);
    // The regional catalogue and the shared list can finish loading in either order.
    root.TijingWall.catalogChanged = () => {
      if (!subject || request) return;
      clearTimeout(timer);
      timer = setTimeout(() => {
        if (subject && keys().join(",") !== signature) sync();
      }, 300);
    };
    if (subject) sync();
  }

  root.TijingWall = { init, has, problemKeys };
})(window);
