// 研究方法設計（講義主題 6）：選擇方法 → 研究問題 → 倫理準備 → 研究設計與同意書初稿、自我檢查。可以單獨使用；AI 檢查為選用
(() => {
  const $ = id => document.getElementById(id), t = s => String(s == null ? "" : s).trim(), blank = s => !t(s);
  const all = AR.load(), S = all.method = Object.assign({ stage: 0, tools: [], vul: [], chk: [] }, all.method);
  const save = () => AR.save(all), msg = (id, x, ok) => { $(id).textContent = x || ""; $(id).classList.toggle("ok", !!ok); };
  const el = (n, p, ...k) => { const e = Object.assign(document.createElement(n), p); e.append(...k); return e; };
  const pills = (title, name, os, cur, set) => el("fieldset", { className: "pills" }, el("legend", { className: "fld" }, title), ...os.map((o, j) => el("label", {}, el("input", { type: "radio", name, checked: cur === j, onchange: () => set(j) }), el("span", {}, o))));
  const edit = () => { S.done = false; save(); };
  const end = s => t(s).replace(/[。．.；;，,、]+$/, ""), flat = s => end(t(s).split(/\s*\n+\s*/).map(end).filter(Boolean).join("。"));
  // 中文與英文、數字之間留一格；全形標點旁不留
  const cat = (a, b) => a + (/[A-Za-z0-9]$/.test(a) !== /^[A-Za-z0-9]/.test(b) && /[A-Za-z0-9\u4e00-\u9fff]$/.test(a) && /^[A-Za-z0-9\u4e00-\u9fff]/.test(b) ? " " : "") + b;
  const join = (...a) => a.reduce(cat, "");
  const C = all.conc || {}, rq0 = t(C.done && C.rq) || t(((all.topic || {}).result || {}).rq) || t((all.intro || {}).rq) || t((all.sampling || {}).rq);

  const KIND = ["量化研究", "質化研究", "混合方法"], TODO = "【待確認是否需要送審】";
  // 混合方法的四種設計：名稱、符號、適合的情況、整合方式的例子
  const D = [["序列性解釋性設計", "QUAN → qual", "先量化，後質化。統計結果需要進一步解釋。", "例如：用問卷沒有顯著影響的結果，決定訪談誰、問什麼，再用訪談說明原因"],
    ["序列性探索性設計", "QUAL → quan", "先質化，後量化。現象很新，沒有合適的量表。", "例如：把訪談整理出的概念寫成問卷題目，再請更多人填答"],
    ["併行性三角檢證設計", "QUAN + QUAL", "同時進行，通常一樣重要。想比較兩種結果是否一致。", "例如：把問卷結果和訪談主題放在一起比較，看兩邊是否一致"],
    ["併行性嵌套設計", "QUAN(qual) 或 QUAL(quan)", "同時進行，一主一輔。兩種資料回答不同的問題。", "例如：以實驗結果為主，用開放式問題補充說明消費者當下的想法"]];
  const TOOL = ["問卷", "實驗", "訪談", "觀察", "公開或次級資料"], SEC = 4;
  const useN = () => S.kind !== 1, useL = () => S.kind === 1 || S.kind === 2, human = () => S.tools.some(x => x !== SEC), onlyTalk = () => S.tools.includes(2) && !S.tools.some(x => x === 0 || x === 1);

  const onlySec = () => S.tools.length === 1 && S.tools[0] === SEC;

  /* 初稿 */
  const names = a => a.map(i => TOOL[i]).join("與"), q = s => end(s).replace(/[？?]+$/, "") + "？";
  function draft() {
    const N = names(S.tools.filter(i => i < 2)) || (S.tools.includes(SEC) ? TOOL[SEC] : "量化方法"), L = names(S.tools.filter(i => i === 2 || i === 3)) || "質化方法", out = [];
    const mix = [`先以${N}檢驗變數之間的關係，再以${L}說明量化的結果`, `先以${L}探索現象，再以${N}檢驗探索的結果`, `在同一個階段以${N}與${L}蒐集資料，比較兩種結果是否一致`, S.mainQ === 1 ? `以${L}為主，並以${N}補充說明` : `以${N}為主，並以${L}補充說明`];
    const sym = S.des === 3 ? (S.mainQ === 1 ? "QUAL(quan)" : "QUAN(qual)") : S.des != null ? D[S.des][1] : "";
    out.push((S.kind === 2 ? `本研究採用混合方法中的${D[S.des][0]}（${sym}），${mix[S.des]}。` : `本研究採用${KIND[S.kind]}，${onlySec() ? "使用公開或次級資料" : `以${names(S.tools)}蒐集資料`}。`)
      + join("選擇這個方法，是因為", flat(S.why).replace(/^(是)?因為/, "")) + "。" + (S.kind === 2 ? join("在結果的整合上，", flat(S.integ)) + "。" : ""));
    out.push(S.kind === 2 ? `量化的研究問題為：${q(S.rqN)}質化的研究問題為：${q(S.rqL)}` : `本研究的研究問題為：${q(useL() ? S.rqL : S.rqN)}`);
    let e = [join("本研究已通過研究倫理審查", blank(S.irbNo) ? "" : `（案件編號：${end(S.irbNo)}）`) + "。", "經向學校確認，本研究不需要送研究倫理審查。", "本研究將在通過研究倫理審查之後，才開始蒐集資料。", TODO][S.irb];
    if (human()) e += "蒐集資料前，研究者先向參與者說明研究內容，並取得同意；參與者可以隨時退出。" + (S.vul.includes(1) ? "參與者包含未成年人，因此另外取得家長或法定代理人的同意。" : "") + join(S.prom ? "研究者對參與者的資料保密：" : "本研究以匿名方式蒐集資料：", end(S.keep)) + "。";
    out.push(e); return out.join("\n\n");
  }
  function consent() {
    if (!human()) return "";
    return join("您好，我是", end(S.uni), "的研究生，正在研究", end(S.about), "。") + (blank(S.inv) ? "" : join("邀請您參加，是因為", end(S.inv).replace(/^因為/, ""), "。")) + join("請您", end(S.act).replace(/^請您?/, ""), "，大約需要", t(S.min), "分鐘。")
      + end(S.risk) + "。" + (blank(S.pay) ? "" : end(S.pay) + "。") + "\n\n" + join(S.prom ? "您的資料會保密：" : "本研究採匿名方式：", end(S.keep), "。") + join("只有", end(S.see).replace(/^只有/, ""), "可以看到資料，資料保存", end(S.dur).replace(/^保存/, ""), "，只用於學術研究。")
      + "\n\n" + join("您可以自由決定是否參加，也可以拒絕回答任何問題，或隨時退出，不會受到處罰。如有問題，請聯絡", end(S.contact), "。");
  }
  const checks = () => [["fit", "方法合適", "說得出為什麼這個方法可以回答研究問題。"], ["rq", "問題一致", S.kind === 0 ? "量化問題寫出變數。" : S.kind === 1 ? "質化問題聚焦一個現象。" : "量化問題寫出變數；質化問題聚焦一個現象。"],
    S.kind === 2 && ["mix", "混合有理由", "說得出設計名稱，以及怎麼整合結果。"], ["irb", "已確認審查", "知道自己的研究是否需要送審，需要時已經通過。"],
    human() && ["con", "同意書清楚", "寫出目的、時間、風險、保密方式與隨時退出。"], human() && ["prom", "承諾做得到", S.tools.includes(2) ? "訪談寫「保密」，不寫「匿名」。" : "寫「匿名」時，確認問卷平台沒有記錄姓名、Email 或 IP 位址。"]].filter(Boolean);

  /* 畫面 */
  function go(n, quiet) {
    S.stage = n; save();
    document.querySelectorAll("[data-stage]").forEach(e => { e.hidden = +e.dataset.stage !== n; });
    [...$("stages").children].forEach((li, k) => { li.className = k < n ? "done" : k === n ? "now" : ""; });
    [draw0, draw1, draw2, draw3][n]();
    if (!quiet) { scrollTo(0, 0); document.querySelector(`[data-stage="${n}"] [tabindex="-1"]`).focus({ preventScroll: true }); }
  }
  const bind = (ids, e, more) => ids.forEach(k => { $(k).value = S[k] == null ? "" : S[k]; $(k).oninput = () => { S[k] = $(k).value; edit(); msg(e); if (more) more(); }; });
  const stop = (id, x) => { if (!x) return false; msg(id, x[0]); if (x[1]) $(x[1]).focus(); return true; };
  const need = a => { const x = a.find(([k]) => blank(S[k])); return x ? [`請填寫「${x[1]}」。`, x[0]] : null; };
  // 可複選；none 是「沒有」的選項，和其他選項互斥
  function multi(box, title, k, os, none, more) {
    const cs = [], set = (i, on) => { S[k] = (on ? S[k].filter(x => none == null || (i === none ? false : x !== none)).concat(i) : S[k].filter(x => x !== i)).sort(); edit(); cs.forEach((c, j) => { c.checked = S[k].includes(j); }); msg("e2"); more(); };
    $(box).replaceChildren(el("fieldset", { className: "mini" }, el("legend", {}, title), ...os.map(([b, s], i) => { const c = el("input", { type: "checkbox", checked: S[k].includes(i), onchange: () => set(i, c.checked) }); cs.push(c); return el("label", { className: "opt" }, c, el("b", {}, b), ...(s ? [el("small", {}, s)] : [])); })));
  }

  function draw0() {
    $("rqBox").hidden = !rq0; $("rqNow").textContent = rq0;
    const set = k => j => { S[k] = j; edit(); msg("e0"); tip(); };
    $("q1").replaceChildren(pills("① 我想知道什麼？", "q1", ["有沒有影響、影響多大", "人們怎麼想、怎麼經歷", "兩件事都要知道"], S.q1, set("q1")));
    $("q2").replaceChildren(pills("② 文獻做到哪裡？", "q2", ["已經有理論和量表", "研究很少，現有理論不適用"], S.q2, set("q2")));
    $("q3").replaceChildren(pills("③ 以我的訓練和時間，做得到嗎？", "q3", ["做得到", "還要先學", "時間可能不夠"], S.q3, set("q3")));
    $("pick").replaceChildren(pills("我決定使用", "kind", KIND, S.kind, j => { S.kind = j; edit(); msg("e0"); mix(); }));
    $("designs").replaceChildren(el("fieldset", { className: "mini" }, el("legend", {}, "選一種設計"), ...D.map((d, i) => el("label", { className: "opt" }, el("input", { type: "radio", name: "des", checked: S.des === i, onchange: () => { S.des = i; edit(); msg("e0"); mix(); } }), el("b", {}, `${d[0]}（${d[1]}）`), el("small", {}, d[2])))));
    $("main").replaceChildren(pills("哪一種是主要的方法？", "mainQ", ["量化為主", "質化為主"], S.mainQ, j => { S.mainQ = j; edit(); msg("e0"); }));
    bind(["integ", "why"], "e0"); tip(); mix(); msg("e0");
  }
  function tip() {
    const a = S.q1, b = S.q2, L = []; $("tip").hidden = a == null || b == null; if ($("tip").hidden) return;
    if (a === 2) L.push("兩件事都要知道，而且一種方法回答不了時，才需要混合方法。混合方法不會讓論文自動變得比較好。");
    else if (a === 0 && b === 0) L.push("適合量化：想知道變數之間的關係，也已經有理論和量表可用。");
    else if (a === 1 && b === 1) L.push("適合質化：想了解人們的想法，而且還不知道有哪些重要的變數。");
    else if (a === 0) L.push("想知道有沒有影響，但是還沒有合適的理論和量表。可以先用質化了解現象，或考慮先質化、後量化的混合方法。");
    else L.push("適合質化：想了解人們怎麼想。已經有的理論，可以幫助您設計訪談的問題。");
    if (S.q3 === 2 && a === 2) L.push("時間有限時，把一種方法做好通常比較實際。"); else if (S.q3) L.push("第三題只能當作輔助。方法回答不了研究問題，再熟悉也不適合。");
    $("tip").replaceChildren(...L.map(x => el("p", {}, x)));
  }
  function mix() {
    $("mixBox").hidden = S.kind !== 2; $("main").hidden = S.des !== 3; $("integ").placeholder = S.des == null ? "" : D[S.des][3];
    $("why").placeholder = ["例如：本研究想檢驗自我揭露是否影響購買意願，相關變數已經有理論和量表", "例如：本研究想了解粉絲怎麼判斷虛擬網紅是否真實，目前相關的研究很少", "例如：本研究想檢驗自我揭露的影響，也想了解消費者為什麼這樣想，只用一種方法無法回答"][S.kind || 0];
  }
  function miss0() {
    if (S.q1 == null) return ["請回答第 ① 題。"]; if (S.q2 == null) return ["請回答第 ② 題。"]; if (S.q3 == null) return ["請回答第 ③ 題。"]; if (S.kind == null) return ["請選擇要使用的方法。"];
    if (S.kind === 2) { if (S.des == null) return ["請選一種混合方法的設計。"]; if (S.des === 3 && S.mainQ == null) return ["請選擇哪一種是主要的方法。"]; if (blank(S.integ)) return ["請填寫兩種結果要怎麼整合。", "integ"]; }
    return blank(S.why) ? ["請說明為什麼這個方法可以回答研究問題。", "why"] : null;
  }
  $("x0").onclick = () => { if (!stop("e0", miss0())) go(1); };

  function draw1() {
    if (S.rqN == null || (S.rqN === S.rqFrom && rq0)) { S.rqN = S.rqFrom = rq0; save(); }   // 沒有改過時，跟著確認後的研究問題更新
    $("boxN").hidden = !useN(); $("boxL").hidden = !useL(); $("orig").hidden = !(rq0 && S.kind === 1); $("orig").textContent = `您原本的研究問題是「${rq0}」。質化研究要聚焦一個現象，請用「如何」或「什麼」改寫。`;
    const w = () => {
      const n = t(S.rqN).match(/提升|提高|增加|增強|促進|降低|減少|削弱/), l = t(S.rqL).match(/影響|導致|造成/);
      $("wN").hidden = !n; if (n) $("wN").textContent = `研究問題裡有「${n[0]}」。如果是在預測結果，請改成「是否影響」；預期的方向寫在假說裡。`;
      const x = l ? `研究問題裡有「${l[0]}」，已經預設變數之間有因果關係，比較適合用量化檢驗。` : !blank(S.rqL) && !/如何|什麼|怎麼|哪些/.test(S.rqL) ? "質化研究問題通常用「如何」或「什麼」提問。" : ""; $("wL").hidden = !x; $("wL").textContent = x;
    };
    bind(["rqN", "rqL"], "e1", w); w(); msg("e1");
  }
  const miss1 = () => useN() && blank(S.rqN) ? ["請填寫量化研究問題。", "rqN"] : useL() && blank(S.rqL) ? ["請填寫質化研究問題。", "rqL"] : null;
  $("b1").onclick = () => go(0); $("x1").onclick = () => { if (!stop("e1", miss1())) go(2); };

  function draw2() {
    multi("tools", "怎麼蒐集資料？可以複選", "tools", TOOL.map((x, i) => [x, i === SEC ? "例如公開的評論或公司財報，沒有直接接觸參與者。" : ""]), null, show);
    $("irb").replaceChildren(pills("需要送研究倫理審查（IRB）嗎？", "irb", ["需要，已經通過", "不需要，已向學校確認", "需要，還沒通過", "還沒確認"], S.irb, j => { S.irb = j; edit(); msg("e2"); show(); }));
    multi("vul", "參與者裡有沒有需要特別保護的人？", "vul", [["沒有"], ["未成年人"], ["不方便拒絕的人", "例如自己的學生或下屬。"], ["認知障礙者"]], 0, show);
    $("sens").replaceChildren(pills("會不會問到敏感的問題？例如負債，或對主管的不滿", "sens", ["不會", "會"], S.sens, j => { S.sens = j; edit(); msg("e2"); show(); }));
    $("prom").replaceChildren(pills("可以對參與者承諾什麼？", "prom", ["匿名：連研究者也不知道是誰", "保密：研究者知道，但不讓別人知道"], S.prom, j => { S.prom = j; edit(); msg("e2"); show(); }));
    bind(["irbNo", "uni", "min", "about", "inv", "act", "risk", "pay", "keep", "see", "dur", "contact"], "e2"); show(); msg("e2");
  }
  function show() {
    const h = human() || !S.tools.length; $("human").hidden = !h; $("irbNo").hidden = $("irbL").hidden = S.irb !== 0; $("deb").hidden = !S.tools.includes(1); $("two").hidden = S.kind !== 2;
    const r = []; if (S.vul.includes(1)) r.push("未成年人除了本人願意，通常還要取得家長或法定代理人的同意。比較簡單的做法，是把研究對象限定為成年人。"); if (S.vul.includes(2)) r.push("老師規定學生填問卷，或主管要求下屬參加，都不是自願參加。請讓對方可以拒絕。"); if (S.vul.includes(3)) r.push("要先確認對方有能力了解研究內容，並做出決定。"); if (S.sens === 1) r.push("敏感的問題要在同意書寫清楚，並讓對方可以不回答。");
    if (r.length && S.irb === 1) r.push("這種情況的風險比較高，請再向學校確認一次是否需要送審。"); $("risky").hidden = !r.length; $("risky").textContent = r.join("");
    const w = S.prom === 0 && S.tools.includes(2) ? (onlyTalk() ? "訪談時研究者知道受訪者是誰，做不到匿名，請改選「保密」。" : "問卷可以匿名，但是訪談只能承諾保密。請分開寫兩份同意書。") : ""; $("promWarn").hidden = !w; $("promWarn").textContent = w;
    $("promHint").textContent = S.prom === 0 ? "要確認問卷平台沒有自動記錄姓名、Email 或 IP 位址。需要留 Email 抽獎時，請放在另一份表單。" : S.prom === 1 ? "只刪除姓名，不一定足夠。能讓人認出身分的細節，也要改寫或刪除。" : "";
    $("keepL").textContent = S.prom === 0 ? "怎麼做到匿名？" : S.prom === 1 ? "怎麼做到保密？" : "怎麼做到匿名或保密？"; $("keep").placeholder = S.prom === 0 ? "例如：問卷不會詢問姓名，也不會記錄 Email 或 IP 位址" : "例如：以代號取代姓名，錄音檔加密，期限到了之後刪除";
  }
  function miss2() {
    if (!S.tools.length) return ["請選擇怎麼蒐集資料。"]; if (S.irb == null) return ["請選擇是否需要送研究倫理審查。"]; if (!human()) return null;
    if (!S.vul.length) return ["請選擇有沒有需要特別保護的人。"]; if (S.sens == null) return ["請選擇會不會問到敏感的問題。"]; if (S.prom == null) return ["請選擇承諾匿名或保密。"]; if (S.prom === 0 && onlyTalk()) return ["訪談做不到匿名，請改選「保密」。"];
    const m = need([["uni", "您的學校"], ["min", "大約需要幾分鐘"], ["about", "正在研究什麼"], ["act", "請對方做什麼"], ["risk", "可能的風險或不舒服"], ["keep", "怎麼做到匿名或保密"], ["see", "誰可以看到資料"], ["dur", "資料保存多久"], ["contact", "有問題時，聯絡誰"]]); if (m) return m;
    return /^\d+(\s*[-–~～至到]\s*\d+)?$/.test(t(S.min)) ? null : ["時間請填數字，例如 10 或 10–15。", "min"];
  }
  $("b2").onclick = () => go(1); $("x2").onclick = () => { if (!stop("e2", miss2())) go(3); };

  // 兩份初稿：沒有改過的，跟著前面的內容更新；改過的保留，按「重新組成」才取代
  const DOC = [["para", "autoP", draft, "stP", "reP", "cpP", "研究設計"], ["con", "autoC", consent, "stC", "reC", "cpC", "同意書"]];
  function draw3() {
    DOC.forEach(([k, a, f, st]) => { const now = f(); if (blank(S[k]) || S[k] === S[a]) S[k] = now; if (S[k] === now) S[a] = now; $(k).value = S[k]; $(st).hidden = S[a] === now; }); save();
    $("conBox").hidden = !human();
    $("checks").replaceChildren(...checks().map(([k, b, s]) => { const c = el("input", { type: "checkbox", checked: S.chk.includes(k) }); c.onchange = () => { S.chk = S.chk.filter(x => x !== k).concat(c.checked ? k : []); edit(); msg("e3"); }; return el("label", { className: "opt" }, c, el("b", {}, b), el("small", {}, s)); }));
    AICheck.mount($("aiBox"), { S, save, prompt, where: human() ? ["研究設計", "同意書"] : ["研究設計"] }); msg("e3");
  }
  DOC.forEach(([k, a, f, st, re, cp, name]) => {
    let armed = 0; $(k).oninput = () => { S[k] = $(k).value; edit(); msg("e3"); };
    $(re).onclick = () => { const now = f(); if (S[k] !== now && S[k] !== S[a] && !armed) { armed = setTimeout(() => { armed = 0; $(re).textContent = "重新組成"; }, 6000); $(re).textContent = "確定取代？再按一次"; return msg("e3", `您修改過的「${name}」會被取代。`); }
      clearTimeout(armed); armed = 0; $(re).textContent = "重新組成"; S[k] = S[a] = now; edit(); draw3(); msg("e3", `已重新組成「${name}」。`, true); };
    $(cp).onclick = async () => { const ok = await AR.copy(S[k]); msg("e3", ok ? `已複製「${name}」。` : "無法自動複製，請選取文字後複製。", ok); };
  });
  const prompt = () => {
    const c = end(S.contact), hide = s => c ? t(s).split(c).join("○○○") : t(s), H = human(), W = H ? ["研究設計", "同意書"] : ["研究設計"];   // 聯絡方式不貼給 AI
    return `你是商業管理領域的教授。以下是研究生自己寫的研究設計${H ? "與同意書" : ""}初稿，請只指出問題，不要改寫，也不要提供修改後的句子。

【研究設計】
${hide(S.para)}
${H ? `
【同意書】
${hide(S.con)}
` : ""}【初稿結束】

請檢查以下項目：
${["方法合適：選擇的理由，能不能說明這個方法可以回答研究問題？", useN() && "量化問題：是否寫出變數，而且沒有預設結果？", useL() && "質化問題：是否聚焦一個現象，沒有使用「影響」「導致」？", S.kind === 2 && "混合方法：設計名稱、進行的順序與整合方式是否互相符合？", H && "同意書：是否寫出目的、時間、風險、保密方式、誰可以看、保存多久、可以拒絕與隨時退出？", H && "承諾：匿名或保密的說法，和蒐集資料的方式有沒有矛盾？"].filter(Boolean).map((x, i) => `${i + 1}. ${x}`).join("\n")}
不要判斷是否需要送研究倫理審查，這一項由學校決定。「○○○」是隱藏的聯絡方式，不是問題。

${AICheck.rules(W)}`;
  };

  $("b3").onclick = () => go(2);
  const MISS = [miss0, miss1, miss2];
  function finish() {
    const bad = MISS.findIndex(f => f()); if (bad >= 0) { const x = MISS[bad](); go(bad); stop("e" + bad, x); return false; }
    if (blank(S.para) || (human() && blank(S.con))) { msg("e3", "初稿是空白的，請按「重新組成」。"); return false; }
    if (S.irb === 3 || S.para.includes(TODO)) { msg("e3", S.irb === 3 ? "還沒確認是否需要送審。請先問學校，再回到「3 倫理準備」修改。目前的內容已經存檔。" : `初稿裡還有「${TODO}」，請修改或按「重新組成」。`); return false; }
    if (S.irb === 2) { msg("e3", "研究倫理審查通過之後，才能完成這一頁。目前的內容已經存檔。"); return false; }
    const m = checks().find(([k]) => !S.chk.includes(k)); if (m) { msg("e3", `還沒有勾選「${m[1]}」。`); return false; }
    S.done = true; save(); return true;
  }
  $("done").onclick = () => { if (finish()) location.href = "../"; };
  // 還在等審查時也可以下載目前的內容
  $("dl").onclick = async () => { try { await Record.download(); msg("e3", "已下載 Word 研究紀錄。", true); } catch (e) { msg("e3", "無法產生 Word 檔，請換一個瀏覽器再試。"); } };
  // 初次開啟不寫入進度，避免只看一眼就變成「進行中」
  const had = !!AR.load().method, b = MISS.findIndex(f => f()), n = Math.min(S.stage, b < 0 ? 3 : b);
  if (had) go(n, true); else { const s0 = AR.save; AR.save = () => true; go(0, true); AR.save = s0; }
})();
