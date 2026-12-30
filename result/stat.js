// 核對統計數字：由檢定統計量重算 p 值，判斷和報告的 p 值是否一致，並寫成 APA 格式（講義主題 21 第二節）
// z 值、沒有自由度的 t 值與卡方值，講義沒有教，是工具自己加的
const Stat = (() => {
  const G = [676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
  const lg = z => { if (z < 0.5) return Math.log(Math.PI / Math.sin(Math.PI * z)) - lg(1 - z); z -= 1; let x = 0.99999999999980993; G.forEach((g, i) => { x += g / (z + i + 1); }); const t = z + 7.5; return 0.9189385332046727 + (z + 0.5) * Math.log(t) - t + Math.log(x); };
  function cf(x, a, b) {   // 不完全 beta 函數的連分數（Lentz 法）
    const T = 1e-300, fix = v => Math.abs(v) < T ? T : v; let c = 1, d = 1 / fix(1 - (a + b) * x / (a + 1)), h = d;
    for (let m = 1; m < 20000; m++) {
      const n = 2 * m; let k = m * (b - m) * x / ((a + n - 1) * (a + n)); d = 1 / fix(1 + k * d); c = fix(1 + k / c); h *= d * c;
      k = -(a + m) * (a + b + m) * x / ((a + n) * (a + n + 1)); d = 1 / fix(1 + k * d); c = fix(1 + k / c); const s = d * c; h *= s; if (Math.abs(s - 1) < 1e-14) break;
    }
    return h;
  }
  function beta(x, a, b) { if (x <= 0) return 0; if (x >= 1) return 1; const f = Math.exp(lg(a + b) - lg(a) - lg(b) + a * Math.log(x) + b * Math.log(1 - x)); return x < (a + 1) / (a + b + 2) ? f * cf(x, a, b) / a : 1 - f * cf(1 - x, b, a) / b; }
  function gamQ(a, x) {   // 上尾的不完全 gamma 函數
    if (x <= 0) return 1; const f = Math.exp(-x + a * Math.log(x) - lg(a));
    if (x < a + 1) { let s = 1 / a, t = s; for (let n = 1; n < 20000; n++) { t *= x / (a + n); s += t; if (t < s * 1e-15) break; } return 1 - f * s; }
    let b = x + 1 - a, c = 1e300, d = 1 / b, h = d; for (let i = 1; i < 20000; i++) { const an = -i * (i - a); b += 2; d = 1 / (an * d + b); c = b + an / c; const e = d * c; h *= e; if (Math.abs(e - 1) < 1e-15) break; } return f * h;
  }
  const pF = (F, a, b) => beta(b / (b + a * F), b / 2, a / 2), pT = (t, v) => pF(t * t, 1, v), pX = (x, v) => gamQ(v / 2, x / 2), pZ = z => pX(z * z, 1);
  const Z = 1.959963984540054;
  function tcrit(v) { let lo = 0, hi = 1000; for (let i = 0; i < 100; i++) { const m = (lo + hi) / 2; pT(m, v) > .05 ? lo = m : hi = m; } return (lo + hi) / 2; }

  /* 讀數字：保留使用者填的小數位數，用來判斷四捨五入的範圍 */
  const half = s => String(s == null ? "" : s).replace(/[\uff01-\uff5e]/g, c => String.fromCharCode(c.charCodeAt(0) - 0xfee0)).replace(/[−–—]/g, "-").replace(/\s+/g, "");
  function num(s) { const x = half(s).replace(/,(?=\d{3}\b)/g, ""); return /^-?(\d+\.?\d*|\.\d+)$/.test(x) ? { v: +x, u: .5 * Math.pow(10, -(x.split(".")[1] || "").length) } : null; }
  function pval(s) { const m = half(s).replace(/^[pP]/, "").replace("≤", "<").match(/^([<>=]?)(\d*\.?\d+)$/); if (!m || +m[2] > 1) return null; const d = (m[2].split(".")[1] || "").length; return { op: m[1] || "=", v: +m[2], d, u: .5 * Math.pow(10, -d) }; }

  /* 寫法：可能超過 1 的數字保留小數點前面的 0 */
  const fx = (v, d = 2) => { const s = (v + Math.sign(v) * 1e-9).toFixed(d); return /^-0\.?0*$/.test(s) ? s.slice(1) : s; }, no0 = (v, d = 2) => fx(v, d).replace(/^(-?)0\./, "$1.");
  const need = a => { let d = 2; while (d < 6 && a.some(v => v && !+v.toFixed(d))) d++; return d; };   // 太小的數字多留幾位，不寫成 0.00
  const df = v => Number.isInteger(v) ? String(v) : fx(v), wp = v => v < .001 ? "p < .001" : v > .999 ? "p > .999" : `p = ${no0(v, 3)}`;

  // 每種檢定：n 名稱、F 必填、O 選填（用來計算效果量或信賴區間）
  const K = [
    { n: "t 檢定", F: [["s", "t 值", "2.40"], ["d1", "自由度", "98"]], O: [["n1", "第一組人數", ""], ["n2", "第二組人數", ""], ["m", "平均數差異", ""], ["se", "差異的標準誤", ""]] },
    { n: "變異數分析（F）", F: [["s", "F 值", "5.12"], ["d1", "效果的自由度", "1"], ["d2", "誤差的自由度", "124"]], O: [] },
    { n: "相關", F: [["s", "r 值", ".51"], ["d1", "自由度（人數減 2）", "126"]], O: [] },
    { n: "迴歸係數", F: [["m", "係數", "0.70"], ["se", "標準誤", "0.20"], ["s", "t 值", "3.51"], ["d1", "自由度", "125"]], O: [] },
    { n: "z 值", F: [["s", "z 值或 t 值", "2.80"]], O: [["m", "係數", "0.31"], ["se", "標準誤", ""]] },
    { n: "卡方值", F: [["s", "卡方值", "3.92"], ["d1", "自由度", "1"]], O: [["N", "總人數", ""], ["r", "表格有幾列", ""], ["c", "表格有幾欄", ""]] }];

  // x：{ k 種類, pair 成對樣本, sy 係數符號, zt 用 t 表示, 各欄位的文字 }
  function check(x) {
    const k = x.k, q = {}, H = []; if (k == null) return { err: ["請選擇檢定的種類。", null] };
    const skip = k === 0 && x.pair ? ["n1", "n2"] : [];
    for (const [f, n] of K[k].F) { q[f] = num(x[f]); if (!q[f]) return { err: [half(x[f]) ? `「${n}」請只填數字。` : `請填寫「${n}」。`, f] }; }
    for (const [f, n] of K[k].O) if (half(x[f]) && !skip.includes(f)) { q[f] = num(x[f]); if (!q[f]) return { err: [`「${n}」請只填數字。`, f] }; }
    const v = f => q[f] && q[f].v, s = v("s"), a = v("d1"), b = v("d2");
    for (const f of ["d1", "d2"]) if (q[f] && !(v(f) > 0)) return { err: ["自由度要大於 0。", f] };
    if ((k === 1 || k === 5) && s < 0) return { err: [`${K[k].F[0][1]}不會是負數，請核對報表。`, "s"] };
    if (k === 2 && Math.abs(s) >= 1) return { err: ["相關係數要在 -1 與 1 之間。", "s"] };
    if (q.se && !(v("se") > 0)) return { err: ["標準誤要大於 0。", "se"] };
    for (const f of ["n1", "n2", "N", "r", "c"]) if (q[f] && !(Number.isInteger(v(f)) && v(f) > 1)) return { err: ["人數、列數與欄數要填大於 1 的整數。", f] };
    const P = pval(x.p); if (!P) return { err: [half(x.p) ? "p 值請寫成 .036、0.036 或 < .001。" : "請填寫「p 值」。", "p"] };

    const f = [y => pT(y, a), y => pF(y, a, b), y => y >= 1 ? 0 : pT(y * Math.sqrt(a / (1 - y * y)), a), y => pT(y, a), pZ, y => pX(y, a)][k];
    const m = Math.abs(s), p = f(m), hi = f(Math.max(0, m - q.s.u)), lo = f(m + q.s.u), E = 1e-9;   // 統計量四捨五入之前，p 值可能的範圍
    const fit = (l, h) => P.op === "=" ? P.v - P.u <= h + E && P.v + P.u >= l - E : P.op === "<" ? l < P.v : h > P.v;
    const ok = fit(lo, hi), one = !ok && k !== 1 && k !== 5 && fit(lo / 2, hi / 2);
    const said = P.op === "=" ? (P.v === .05 ? null : P.v < .05) : P.op === "<" ? (P.v <= .05 ? true : null) : P.v >= .05 ? false : null, flip = !ok && said != null && said !== p < .05;

    // 論文要寫的 p 值
    let ps;
    if (!ok) ps = `p ${P.op} ${no0(P.v, Math.max(2, Math.min(3, P.d)))}`;
    else if (P.op === "=" && P.v === 0) { ps = wp(p); H.push(`p 值不會等於 0，要寫成 ${ps}。`); }
    else if (P.op === "=" && P.d >= 2 && P.v < .0015 && hi < .001) { ps = "p < .001"; if (P.v >= .001) H.push(`報表顯示 ${no0(P.v, 3)}，但是更精確的值小於 .001，所以寫成 p < .001。`); }
    else if (P.op === "=" && P.d >= 2) ps = P.v < .001 ? "p < .001" : P.d > 3 ? wp(P.v) : `p = ${no0(P.v, P.d)}`;
    else if (P.op === "<" && P.v === .001) ps = "p < .001";
    else { ps = wp(p); H.push(`要寫精確的 p 值，所以改成 ${ps}。`); }

    const tail = one && x.why === 0;   // p 值約為一半時，才可能是單尾檢定
    if (tail && P.op === "<" && P.v !== .001) ps = wp(p / 2);   // 單尾檢定也要寫精確的 p 值
    const L = [], ci = (l, h, w) => `95% CI [${w(l)}, ${w(h)}]`, sy = x.sy ? "β" : "b";
    const off = q.m && q.se && k !== 4 && (() => { const c = Math.abs(v("m")), e = v("se"); return Math.max(0, c - q.m.u) / (e + q.se.u) > m + q.s.u + E || (e > q.se.u && (c + q.m.u) / (e - q.se.u) < m - q.s.u - E); })();
    if (off) H.push(`${k === 3 ? "係數" : "平均數差異"}除以標準誤是 ${fx(Math.abs(v("m") / v("se")))}，和 t 值不同，請核對報表。`);
    if (q.m && v("m") * s < 0) H.push(k !== 4 ? `${k === 3 ? "係數" : "平均數差異"}和 t 值的正負號不同，請核對報表。` : v("m") < 0 ? `係數是負的，${x.zt ? "t" : "z"} 值是正的。有些論文或報表只列出絕對值。請核對報表，並確認係數的正負號沒有抄錯。` : `係數是正的，${x.zt ? "t" : "z"} 值是負的，請核對報表。`);
    if (k === 0) {
      L.push(`t(${df(a)}) = ${fx(s)}`, ps);
      if (x.pair) L.push(`d = ${fx(s / Math.sqrt(a + 1))}`);
      else if (q.n1 && q.n2) { L.push(`d = ${fx(s * Math.sqrt(1 / v("n1") + 1 / v("n2")))}`); if (v("n1") + v("n2") - 2 !== a) H.push(`兩組共 ${v("n1") + v("n2")} 人，自由度通常是 ${v("n1") + v("n2") - 2}。除非使用 Welch 的 t 檢定，否則請核對人數。`); }
      else H.push("填寫兩組人數，就能計算效果量 d。");
      if (q.m && q.se) { const c = v("m"), e = tcrit(a) * v("se"), d = need([c, v("se")]); L.push(`平均數差異為 ${fx(c, d)}`, ci(c - e, c + e, y => fx(y, d))); } else H.push("填寫平均數差異和標準誤，就能計算信賴區間。");
    } else if (k === 1) L.push(`F(${df(a)}, ${df(b)}) = ${fx(s)}`, ps, `ηp² = ${no0(s * a / (s * a + b), 3)}`);
    else if (k === 2) { L.push(`r(${df(a)}) = ${no0(s)}`, ps); if (a > 1) { const z = Math.atanh(s), e = Z / Math.sqrt(a - 1); L.push(ci(Math.tanh(z - e), Math.tanh(z + e), y => no0(y))); } }
    else if (k === 3) { const c = v("m"), e = tcrit(a) * v("se"), d = need([c, v("se")]); L.push(`${sy} = ${fx(c, d)}`, `SE = ${fx(v("se"), d)}`, `t(${df(a)}) = ${fx(s)}`, ps, ci(c - e, c + e, y => fx(y, d))); }
    else if (k === 4) {
      const c = v("m"), se = q.se ? v("se") : c != null && m ? Math.abs(c / s) : null, d = need([c || 0, q.se ? se : 0]);
      if (c != null) L.push(`${sy} = ${fx(c, d)}`); if (q.se) L.push(`SE = ${fx(se, d)}`); L.push(`${x.zt ? "t" : "z"} = ${fx(s)}`, ps);
      if (c != null && se) L.push(ci(c - Z * se, c + Z * se, y => fx(y, d))); else H.push("填寫係數，就能推算信賴區間。");
      if (c != null && q.se && (Math.abs(Math.abs(c / se) - m) > .02 * m + q.s.u + (q.m.u + q.se.u * m) / se)) H.push(`係數除以標準誤是 ${fx(Math.abs(c / se))}，和 ${x.zt ? "t" : "z"} 值不同，請核對報表。`);
    } else {
      L.push(`χ²(${df(a)}${q.N ? `, N = ${v("N")}` : ""}) = ${fx(s)}`, ps); const g = q.r && q.c;
      if (g && (v("r") - 1) * (v("c") - 1) !== a) H.push(`${v("r")} 列 ${v("c")} 欄的自由度是 ${(v("r") - 1) * (v("c") - 1)}，請核對。`);
      else if (g && q.N) { const V = Math.sqrt(s / (v("N") * Math.min(v("r") - 1, v("c") - 1))); if (V <= 1) L.push(`Cramér's V = ${no0(V)}`); else H.push("算出的 Cramér's V 大於 1，請核對卡方值與人數。"); }
      else H.push("如果是交叉表，填寫總人數、列數與欄數，就能計算效果量 Cramér's V。");
    }
    const why = !ok && (tail || x.why === 1 || x.why === 2 && String(x.note || "").trim());
    if (tail) L[L.indexOf(ps)] = ps + "（單尾）"; if (!ok && x.why === 1) L[L.indexOf(ps)] = ps + "（校正後）";
    // 還缺什麼才有效果量（完成前提醒，不阻擋）
    const lack = k === 0 && !L.some(y => /^d = /.test(y)) ? "填寫兩組人數" : k === 4 && !q.m ? "填寫係數" : k === 5 && !L.some(y => /^Cram/.test(y)) ? "如果是交叉表，填寫總人數、列數與欄數" : "";
    return { p, lack, ok, one, flip, said: `p ${P.op} ${no0(P.v, Math.max(2, P.d))}`, now: wp(p), done: ok || !!why, sig: ok ? (P.op === "=" && P.v !== 0 && P.v !== .05 ? P.v < .05 : p < .05) : said, apa: L.join("，"), hints: H, df: a };
  }
  return { K, check, num, pval, pT, pF, pX, pZ, tcrit, fx, no0 };
})();
if (typeof module !== "undefined") module.exports = Stat;
