// 第5步 文獻結論：自己判斷 → NotebookLM 查證 → 對照 → 確認研究問題
(() => {
  const $ = id => document.getElementById(id), blank = t => !String(t || "").trim();
  const all = AR.load(), T = all.topic || {}, K = all.keywords || {};
  if (!((all.cmp || {}).rows || []).length || !all.cmp.done) { $("need").hidden = false; $("app").hidden = true; $("stages").hidden = true; return; }
  const S = all.conc = Object.assign({ stage: 0, mine: null }, all.conc), save = () => AR.save(all), mine = () => S.mine || {};
  const rq0 = ((T.result || {}).rq || K.rq || "").trim();
  const msg = (id, t, ok) => { $(id).textContent = t || ""; $(id).classList.toggle("ok", !!ok); };
  const el = (n, p, ...k) => { const e = Object.assign(document.createElement(n), p); e.append(...k); return e; };
  const pills = (title, name, os, cur, set) => el("fieldset", { className: "pills" }, el("legend", { className: "fld" }, title), ...os.map((o, j) => el("label", {}, el("input", { type: "radio", name, checked: cur === j, onchange: () => set(j) }), el("span", {}, o))));
  const ANS = ["已經被充分回答", "還沒有被充分回答"], DEC = ["維持原本的問題", "修改原本的問題", "改做新的問題"];
  function go(n, quiet) {
    S.stage = n; save();
    document.querySelectorAll("[data-stage]").forEach(e => { e.hidden = +e.dataset.stage !== n; });
    [...$("stages").children].forEach((li, k) => { li.className = k < n ? "done" : k === n ? "now" : ""; });
    [draw0, draw1, draw2, draw3][n]();
    if (!quiet) { scrollTo(0, 0); document.querySelector(`[data-stage="${n}"] [tabindex="-1"]`).focus({ preventScroll: true }); }
  }
  const IN = [["agree", "共識"], ["conf", "矛盾"], ["gap", "不足"], ["why", "判斷的理由"]];
  const setM = (k, v) => { S.mine = Object.assign({}, S.mine, { [k]: v }); S.done = false; save(); msg("e0"); };
  function draw0() {
    document.querySelector(".rqNow").textContent = rq0 || "（還沒有研究問題，請回第1步）"; $("tb").innerHTML = AR.cmpTable(all);
    IN.forEach(([k]) => { $(k).value = mine()[k] || ""; $(k).oninput = () => setM(k, $(k).value); });
    $("ansBox").replaceChildren(pills("我的研究問題，已經被這些文獻回答了嗎？", "ans", ANS, mine().ans, j => setM("ans", j))); msg("e0");
  }
  $("x0").onclick = () => { const m = IN.slice(0, 3).find(([k]) => blank(mine()[k])); if (m) { msg("e0", `請填寫「${m[1]}」。`); return $(m[0]).focus(); }
    if (mine().ans == null) return msg("e0", "請判斷研究問題是否已經被回答。"); if (blank(mine().why)) { msg("e0", "請寫一句話說明理由。"); return $("why").focus(); } go(1); };

  const prompt = () => `接續前面的整理，請回到各篇全文查證後回答。
我的研究問題：${rq0}

一、已知：哪些變數關係已有多篇研究支持？
二、未解：哪些結果互相矛盾、很少被檢驗，或只在特定對象或情境研究過？
三、值得追問的問題：3–5 個，每行一個，格式為「問題；涉及的變數；依據（作者, 年份）；」，寫成學術論文常見的研究問題，最後一行寫「共 N 筆」。
四、判斷：只寫「判斷：已充分回答」或「判斷：尚未充分回答」，下一行寫理由。若已充分回答，指出建議改做第三節的哪一題。

規則：
- 四個標題照上面的文字寫。每節用簡短的句子，每項主張附出處（作者, 年份）。
- 只根據來源，沒有依據的寫「未提及」；推論標「（推論）」。
- 不要使用表格，不要加開頭、結尾或引用編號；使用「變數」一詞。`;
  function draw1() { $("pre").textContent = prompt(); $("paste").value = S.raw || ""; msg("e1"); msg("e2"); }
  $("cp").onclick = async () => { const ok = await AR.copy(prompt()); msg("e1", ok ? "已複製，請到 NotebookLM 貼上。" : "無法自動複製，請從下方「查看 Prompt」手動複製。", ok); };
  $("paste").oninput = () => msg("e2"); $("b1").onclick = () => go(0);
  $("x1").onclick = () => {
    const raw = $("paste").value; if (blank(raw)) return msg("e2", "請先貼上 NotebookLM 的回覆。"); if (S.res && raw === S.raw) return go(2);
    const r = AR.parseConc(raw); if (r.isPrompt) return msg("e2", "這是 Prompt，不是 NotebookLM 的回覆。");
    const m = [["known", "一、已知"], ["open", "二、未解"]].filter(x => !r[x[0]]).map(x => x[1]); if (!r.qs.length) m.push("三、值得追問的問題"); if (r.ans == null) m.push("四、判斷");
    if (m.length) return msg("e2", `讀不到「${m.join("、")}」。請確認是否整段複製，或請 NotebookLM 照格式重寫。`);
    S.raw = raw; S.res = r; S.done = false; go(2);
  };
  function draw2() {
    const r = S.res, m = mine(), P = [["共識", m.agree, r.known], ["矛盾與不足", m.conf + "\n" + m.gap, r.open], ["研究問題是否已被回答", ANS[m.ans] + "。" + m.why, ANS[r.ans] + "。" + r.why]];
    $("vs").replaceChildren(...P.map(([t, a, b]) => el("div", { className: "pair" }, el("h3", {}, t), el("div", { className: "two" }, el("div", {}, el("b", {}, "我的判斷"), a), el("div", {}, el("b", {}, "NotebookLM"), b)))));
    if (m.ans !== r.ans) $("vs").append(el("p", { className: "note" }, "兩邊的判斷不同。請回到文獻確認，再決定接受哪一個。"));
    $("reflect").value = S.reflect || ""; msg("e3");
  }
  $("reflect").oninput = () => { S.reflect = $("reflect").value; save(); msg("e3"); };
  $("b2").onclick = () => go(1);
  $("x2").onclick = () => { if (blank(S.reflect)) { msg("e3", "請寫一句話；沒有改變的話，寫下為什麼。"); return $("reflect").focus(); } go(3); };

  function draw3() {
    if (S.rq == null) S.rq = rq0; if (!S.frame) S.frame = Object.assign({ type: "dir" }, T.frame); save();
    $("decBox").replaceChildren(pills("讀過文獻之後，我決定", "dec", DEC, S.dec, j => { S.dec = j; S.done = false; if (!j) { S.rq = rq0; $("rq").value = rq0; } save(); sug(); msg("e4"); }));
    $("rq").value = S.rq; $("based").value = S.based || ""; sug(); Frame.editor($("frame"), S.frame, () => { S.done = false; save(); }); msg("e4");
  }
  function sug() { $("sugBox").hidden = !S.dec; $("sug").replaceChildren(...S.res.qs.map(q => el("li", {}, el("div", {}, q.q, el("div", { className: "soft" }, [q.v && "變數：" + q.v, q.b && "依據：" + q.b].filter(Boolean).join("；"))), el("button", { type: "button", className: "plain", onclick: () => { S.rq = q.q; if (blank(S.based)) S.based = q.b; S.done = false; save(); $("rq").value = q.q; $("based").value = S.based || ""; msg("e4", "已填入，請改成自己的研究問題，並更新下方的研究架構圖。", true); } }, "填入")))); }
  ["rq", "based"].forEach(k => { $(k).oninput = () => { S[k] = $(k).value; S.done = false; save(); msg("e4"); }; });
  $("b3").onclick = () => go(2);
  function check() {
    if (S.dec == null) { msg("e4", "請先選擇維持、修改或改做新的問題。"); return false; }
    if (blank(S.rq)) { msg("e4", "請填寫研究問題。"); $("rq").focus(); return false; }
    if (S.dec && S.rq.trim() === rq0) { msg("e4", "研究問題還沒有修改。要沿用的話，請選「維持原本的問題」。"); return false; }
    if (blank(S.based)) { msg("e4", "請說明根據哪些文獻。"); $("based").focus(); return false; }
    const m = Frame.NEED[S.frame.type].find(k => blank(S.frame[k])); if (m) { msg("e4", "請先填完研究架構圖的變數名稱。"); return false; }
    S.done = true; save(); return true;
  }
  $("dl").onclick = async () => { if (!check()) return; try { await Record.download(); msg("e4", "已下載 Word 研究紀錄。", true); } catch (e) { msg("e4", "無法產生 Word 檔，請換一個瀏覽器再試。"); } };
  $("done").onclick = () => { if (check()) location.href = "../hypothesis/"; };
  if (S.stage > 1 && !S.res) S.stage = 1; if (S.stage && !S.mine) S.stage = 0;
  go(S.stage, true);
})();
