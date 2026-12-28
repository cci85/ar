// 緒論寫作（講義主題 4）：目的與範圍 → 不足 → 背景與重要性 → 四段初稿與自我檢查。可以單獨使用；AI 檢查為選用
(() => {
  const $ = id => document.getElementById(id), t = s => String(s == null ? "" : s).trim(), blank = s => !t(s);
  const all = AR.load(), S = all.intro = Object.assign({ stage: 0, chk: [], from: {} }, all.intro);
  const save = () => AR.save(all), msg = (id, x, ok) => { $(id).textContent = x || ""; $(id).classList.toggle("ok", !!ok); };
  const el = (n, p, ...k) => { const e = Object.assign(document.createElement(n), p); e.append(...k); return e; };
  const edit = () => { S.done = false; save(); };
  const end = s => t(s).replace(/[。．.；;，,、]+$/, ""), flat = s => end(t(s).split(/\s*\n+\s*/).map(end).filter(Boolean).join("。"));
  // 中文與英文、數字之間留一格；全形標點旁不留
  const cat = (a, b) => a + (/[A-Za-z0-9]$/.test(a) !== /^[A-Za-z0-9]/.test(b) && /[A-Za-z0-9\u4e00-\u9fff]$/.test(a) && /^[A-Za-z0-9\u4e00-\u9fff]/.test(b) ? " " : "") + b;
  const join = (...a) => a.reduce(cat, "");

  /* 自動帶入：學生沒有改過的欄位，跟著前面的步驟更新 */
  const C = all.conc || {}, R = (all.topic || {}).result || {}, P = all.sampling || {}, m = C.mine || {};
  const none = s => /^(目前)?(沒有|無|沒有看到|未發現|沒看到)[。.]?$/.test(t(s)) ? "" : t(s);
  const why = t(R.why).match(/理論(?:上|方面)?\s*[：:]\s*([\s\S]+?)[；;。\s]*實務(?:上|方面)?\s*[：:]\s*([\s\S]+)/);
  const pre = { rq: t(C.done && C.rq) || t(R.rq) || t(P.rq), who: blank(P.who) ? "" : [end(P.where), end(P.who)].filter(Boolean).join("、"), known: none(m.agree), gap: [m.conf, m.gap].map(none).filter(Boolean).join("\n"), th: why ? why[1] : "", pr: why ? why[2] : "" };
  Object.entries(pre).forEach(([k, v]) => { if (S[k] == null || (S[k] === S.from[k] && v)) { S[k] = v; S.from[k] = v; } });
  const fr = C.done && C.frame || (all.topic || {}).frame, VARS = fr && Frame.NEED[fr.type] ? Frame.NEED[fr.type].filter(k => !/^G/.test(k)).map(k => t(fr[k]).replace(/\s*[（(][^（）()]*[A-Za-z][^（）()]*[)）]$/, "")).filter(Boolean) : [];
  const refs = ((all.cmp || {}).rows || []).map(r => t(r.ref)).filter(Boolean).sort((a, b) => a.localeCompare(b));

  /* 初稿 */
  const TODO = "【待補文獻】", split = s => t(s).split(/[；;\n]|(?<=[)）])\s*[、,，]/).map(t).filter(Boolean);
  const cite = (s, must) => { const a = split(s).map(x => { const k = x.match(/^(.+?)\s*[,，]?\s*[（(]\s*(\d{4}[a-z]?)\s*[)）]$/); return k ? k[1] + (/[\u4e00-\u9fff]/.test(k[1]) ? "，" : ", ") + k[2] : x; }); return a.length ? `（${a.join("；")}）` : must ? TODO : ""; };
  const lead = (s, re, w) => re.test(s) ? s : join(w, s);
  function draft() {
    const q = end(S.rq).replace(/[？?]+$/, ""), k = flat(S.known), g = flat(S.gap);
    return [flat(S.now) + cite(S.nowRef) + "。",
      lead(k, /^(過去|目前|現有|既有|已有|先前|前人|多數|許多|文獻|研究)/, "過去研究指出，") + cite(S.knownRef, true) + "。" + lead(g, /^(然而|但|不過|可是)/, "然而，") + cite(S.gapRef, true) + "。",
      lead(q, /^(因此|本研究)/, "因此，本研究探討") + "。" + join("研究對象為", end(S.who), "，並以", end(S.scope), "為範圍") + (blank(S.out) ? "" : join("，不包含", end(S.out).replace(/^不包含/, ""))) + "。",
      lead(flat(S.th), /^在?理論上/, "在理論上，") + "。" + lead(flat(S.pr), /^在?實務上/, "在實務上，") + "。"].join("\n\n");
  }
  const CHECKS = [["near", "開頭夠近", "第一段就談到自己的主題，沒有從很久以前寫起。"], ["base", "不足有根據", "每個「過去研究較少……」都有文獻支持，不是自己沒找到。"], ["link", "前後接得起來", "第三段的研究目的，正好回應第二段指出的不足。"], ["word", "用詞一致", "變數名稱和研究問題、研究架構圖相同。"], ["open", "沒有預設結果", "研究目的寫「是否影響」，不寫「提升」或「降低」。"]];

  /* 畫面 */
  function go(n, quiet) {
    S.stage = n; save();
    document.querySelectorAll("[data-stage]").forEach(e => { e.hidden = +e.dataset.stage !== n; });
    [...$("stages").children].forEach((li, k) => { li.className = k < n ? "done" : k === n ? "now" : ""; });
    [draw0, draw1, draw2, draw3][n]();
    if (!quiet) { scrollTo(0, 0); document.querySelector(`[data-stage="${n}"] [tabindex="-1"]`).focus({ preventScroll: true }); }
  }
  const bind = (ids, e, more) => ids.forEach(k => { $(k).value = S[k] == null ? "" : S[k]; $(k).oninput = () => { S[k] = $(k).value; edit(); msg(e); if (more) more(); }; });
  // 第4步比較表裡的文獻，按一下加入，再按一下拿掉
  function picks(box, k, e) {
    const draw = () => $(box).replaceChildren(...refs.map(r => { const on = split(S[k]).includes(r); return el("button", { type: "button", className: "plain", ariaPressed: String(on), onclick: () => { S[k] = (on ? split(S[k]).filter(x => x !== r) : split(S[k]).concat(r)).join("；"); $(k).value = S[k]; edit(); msg(e); draw(); } }, (on ? "✓ " : "＋ ") + r); }));
    $(box).hidden = !refs.length; draw(); $(k).addEventListener("input", draw);
  }
  const stop = (id, x) => { if (!x) return false; msg(id, x[0]); if (x[1]) $(x[1]).focus(); return true; };
  const miss = a => () => { const x = a.find(([k]) => blank(S[k])); return x ? [`請填寫「${x[1]}」。`, x[0]] : null; };
  const miss0 = miss([["rq", "研究問題"], ["who", "研究對象"], ["scope", "以什麼為範圍"]]), miss1 = miss([["known", "已經知道什麼"], ["gap", "哪裡不一致，或較少研究"]]), miss2 = miss([["now", "這個主題現在的情況"], ["th", "在理論上有什麼幫助"], ["pr", "在實務上可以幫助誰"]]);
  const MISS = [miss0, miss1, miss2];

  function draw0() {
    const lean = () => { const w = t(S.rq).match(/提升|提高|增加|增強|促進|降低|減少|削弱/); $("lean").hidden = !w; if (w) $("lean").textContent = `研究問題裡有「${w[0]}」。如果是在預測結果，請改成「是否影響」；預期的方向寫在假說裡。`; };
    bind(["rq", "who", "scope", "out"], "e0", lean); lean(); msg("e0");
    $("vars").hidden = !VARS.length; $("vars").textContent = "研究架構圖的變數：" + VARS.join("、") + "。研究問題請使用相同的名稱。";
  }
  $("x0").onclick = () => { if (!stop("e0", miss0())) go(1); };
  function draw1() { document.querySelector(".rqNow").textContent = t(S.rq); bind(["known", "knownRef", "gap", "gapRef"], "e1"); picks("knownPick", "knownRef", "e1"); picks("gapPick", "gapRef", "e1"); msg("e1"); }
  $("b1").onclick = () => go(0); $("x1").onclick = () => { if (!stop("e1", miss1())) go(2); };
  function draw2() {
    const o = [["第1步的研究情境", R.ctx], ["第1步寫的值得做的理由", R.why]].filter(x => !blank(x[1]));
    $("old").hidden = !o.length; $("old").replaceChildren(...o.map(([a, b]) => el("p", {}, el("span", { className: "soft" }, a), el("br"), t(b))));
    bind(["now", "nowRef", "th", "pr"], "e2"); picks("nowPick", "nowRef", "e2"); msg("e2");
  }
  $("b2").onclick = () => go(1); $("x2").onclick = () => { if (!stop("e2", miss2())) go(3); };

  function hint() {   // 還沒補的文獻，以及初稿沒有出現的變數
    const a = [], v = VARS.filter(x => !t(S.para).includes(x)); if (t(S.para).includes(TODO)) a.push(`初稿裡還有「${TODO}」，補上文獻才能完成。`); if (v.length) a.push(`初稿裡沒有出現研究架構圖的「${v.join("」「")}」，請確認用詞是否一致。`);
    $("todo").hidden = !a.length; $("todo").textContent = a.join("");
  }
  function draw3() {
    const now = draft(); if (blank(S.para) || S.para === S.auto) S.para = now;   // 沒有改過的初稿，跟著前面的內容更新
    if (S.para === now) S.auto = now; save();
    $("para").value = S.para; $("stale").hidden = S.auto === now; hint();
    $("checks").replaceChildren(...CHECKS.map(([k, b, s]) => { const c = el("input", { type: "checkbox", checked: S.chk.includes(k) }); c.onchange = () => { S.chk = S.chk.filter(x => x !== k).concat(c.checked ? k : []); edit(); msg("e3"); }; return el("label", { className: "opt" }, c, el("b", {}, b), el("small", {}, s)); }));
    $("paste").value = S.raw || ""; $("pre").textContent = prompt(); if (S.ai) $("aiBox").open = true; found(); ["e3", "e4", "e5"].forEach(x => msg(x));
  }
  $("para").oninput = () => { S.para = $("para").value; edit(); msg("e3"); hint(); $("pre").textContent = prompt(); };
  let armed = 0;
  $("re").onclick = () => { const now = draft(); if (S.para !== now && S.para !== S.auto && !armed) { armed = setTimeout(() => { armed = 0; $("re").textContent = "重新組成"; }, 6000); $("re").textContent = "確定取代？再按一次"; return msg("e3", "您修改過的文字會被取代。"); }
    clearTimeout(armed); armed = 0; $("re").textContent = "重新組成"; S.para = S.auto = now; edit(); draw3(); msg("e3", "已重新組成。", true); };
  $("cp").onclick = async () => { const ok = await AR.copy(S.para); msg("e3", ok ? "已複製初稿。" : "無法自動複製，請選取文字後複製。", ok); };

  /* 請 AI 檢查（選用） */
  const prompt = () => `你是商業管理領域的教授。以下是研究生自己寫的緒論初稿，請只指出問題，不要改寫，也不要提供修改後的句子。

研究問題：${t(S.rq)}${VARS.length ? "\n研究架構圖的變數：" + VARS.join("、") : ""}

【緒論初稿】
${t(S.para)}
【初稿結束】

請檢查以下 5 項：
1. 開頭夠近：第1段是否一開始就談到主題，沒有從很久以前寫起？
2. 不足有根據：第2段說「較少研究」或「結果不一致」的地方，是否都有文獻？
3. 前後接得起來：第3段的研究目的，是否回應第2段指出的不足？
4. 用詞一致：變數名稱是否前後相同，並和研究問題一致？
5. 沒有預設結果：研究目的是否寫成「是否影響」，沒有寫「提升」或「降低」？

輸出規則：
- 純文字，一行一個問題，用分號隔開，每行最後加「；」，格式為：第幾段；有問題的原句；問題是什麼；
- 原句照抄，太長時只抄最關鍵的部分。第一欄只寫「第1段」到「第4段」。
- 最後一行寫「共 N 筆」；沒有問題時只寫「共 0 筆」。
- 不要使用表格，不要加開頭或結尾；不要列出初稿以外的文獻、作者或年份。
- 使用繁體中文與「變數」一詞。`;
  function parse(raw) {
    const x = String(raw).replace(/\r/g, "").replace(/\*\*|`/g, ""); if (/輸出規則：/.test(x)) return { isPrompt: true };
    const N = { 一: 1, 二: 2, 三: 3, 四: 4 }, L = [];
    x.split("\n").forEach(l => { const c = l.split(/[；;]/).map(t); while (c.length && !c[c.length - 1]) c.pop(); const k = (c[0] || "").match(/第\s*([1-4一二三四])\s*段$/); if (k && c.length >= 3) L.push({ n: N[k[1]] || +k[1], s: c.slice(1, -1).join("；"), q: c[c.length - 1] }); });
    const tot = [...x.matchAll(/共\s*(\d+)\s*筆/g)].pop(); return { L, tot: tot ? +tot[1] : null };
  }
  AR.aiLinks($("links"));
  $("cpAi").onclick = async () => { const ok = await AR.copy(prompt()); msg("e4", ok ? "已複製，請到 AI 對話貼上。" : "無法自動複製，請從下方「查看 Prompt」手動複製。", ok); };
  $("paste").oninput = () => msg("e5");
  $("readAi").onclick = () => {
    const raw = $("paste").value; if (blank(raw)) return msg("e5", "請先貼上 AI 的回覆。"); if (S.ai && raw === S.raw) return msg("e5", "這份回覆已經讀取過了。", true);
    const r = parse(raw); if (r.isPrompt) return msg("e5", "這是 Prompt，不是 AI 的回覆。"); if (!r.L.length && r.tot !== 0) return msg("e5", "讀不到檢查結果。請確認是否整段複製，或請 AI 照格式重寫。");
    S.raw = raw; S.ai = r.L; save(); found(); msg("e5", !r.L.length ? "AI 沒有指出問題。請仍然完成上面的自我檢查。" : r.tot != null && r.tot !== r.L.length ? `讀到 ${r.L.length} 筆，但是 AI 寫共 ${r.tot} 筆，請確認有沒有漏掉。` : `讀到 ${r.L.length} 筆，請逐項決定要不要修改。`, r.tot == null || r.tot === r.L.length);
  };
  function found() {
    $("found").replaceChildren(...(S.ai || []).map((x, i) => el("div", { className: "pair" }, el("h3", {}, `第${x.n}段`), el("p", {}, `「${x.s.replace(/^「|」$/g, "")}」`), el("p", {}, x.q),
      el("fieldset", { className: "pills" }, el("legend", { className: "sr" }, "我的決定"), ...["要修改", "不修改"].map((o, j) => el("label", {}, el("input", { type: "radio", name: "ai" + i, checked: x.dec === j, onchange: () => { x.dec = j; save(); } }), el("span", {}, o)))))));
  }

  $("b3").onclick = () => go(2);
  function finish() {
    const bad = MISS.findIndex(f => f()); if (bad >= 0) { const x = MISS[bad](); go(bad); stop("e" + bad, x); return false; }
    if (blank(S.para)) { msg("e3", "初稿是空白的，請按「重新組成」。"); return false; }
    if (S.para.includes(TODO)) { msg("e3", `初稿裡還有「${TODO}」。請回到「2 不足」填寫文獻，或直接在初稿補上。`); return false; }
    const c = CHECKS.find(([k]) => !S.chk.includes(k)); if (c) { msg("e3", `還沒有勾選「${c[1]}」。`); return false; }
    S.done = true; save(); return true;
  }
  $("done").onclick = () => { if (finish()) location.href = "../"; };
  $("dl").onclick = async () => { if (!finish()) return; try { await Record.download(); msg("e3", "已下載 Word 研究紀錄。", true); } catch (e) { msg("e3", "無法產生 Word 檔，請換一個瀏覽器再試。"); } };
  // 初次開啟不寫入進度，避免只看一眼就變成「進行中」
  const had = !!AR.load().intro, b = MISS.findIndex(f => f()), n = Math.min(S.stage, b < 0 ? 3 : b);
  if (had) go(n, true); else { const s0 = AR.save; AR.save = () => true; go(0, true); AR.save = s0; }
})();
