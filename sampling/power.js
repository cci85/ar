// 事前檢定力分析：固定效果 F 檢定（與 G*Power 的 ANOVA: Fixed effects 及 Linear multiple regression 相同，λ = 效果量 × N）
const Power = (() => {
  const G = [676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
  const lg = z => { z -= 1; let x = 0.99999999999980993; G.forEach((g, i) => { x += g / (z + i + 1); }); const t = z + 7.5; return 0.9189385332046727 + (z + 0.5) * Math.log(t) - t + Math.log(x); };
  function cf(x, a, b) {   // 不完全 beta 函數的連分數（Lentz 法）
    const T = 1e-300, fix = v => Math.abs(v) < T ? T : v; let c = 1, d = 1 / fix(1 - (a + b) * x / (a + 1)), h = d;
    for (let m = 1; m < 20000; m++) {
      const n = 2 * m; let k = m * (b - m) * x / ((a + n - 1) * (a + n)); d = 1 / fix(1 + k * d); c = fix(1 + k / c); h *= d * c;
      k = -(a + m) * (a + b + m) * x / ((a + n) * (a + n + 1)); d = 1 / fix(1 + k * d); c = fix(1 + k / c); const s = d * c; h *= s; if (Math.abs(s - 1) < 1e-14) break;
    }
    return h;
  }
  function beta(x, a, b) { if (x <= 0) return 0; if (x >= 1) return 1; const f = Math.exp(lg(a + b) - lg(a) - lg(b) + a * Math.log(x) + b * Math.log(1 - x)); return x < (a + 1) / (a + b + 2) ? f * cf(x, a, b) / a : 1 - f * cf(1 - x, b, a) / b; }
  // 臨界值直接以 x = d1F / (d1F + d2) 表示
  function crit(al, d1, d2) { let lo = 0, hi = 1; for (let i = 0; i < 80; i++) { const m = (lo + hi) / 2; beta(m, d1 / 2, d2 / 2) < 1 - al ? lo = m : hi = m; } return (lo + hi) / 2; }
  function power(es2, n, d1, d2, al) {
    const x = crit(al, d1, d2), l = es2 * n / 2, w = j => Math.exp(-l + j * Math.log(l) - lg(j + 1)), at = Math.floor(l); let s = 0;
    for (let j = at; j >= 0; j--) { const p = w(j); s += p * beta(x, d1 / 2 + j, d2 / 2); if (p < 1e-14) break; }
    for (let j = at + 1; ; j++) { const p = w(j); s += p * beta(x, d1 / 2 + j, d2 / 2); if (p < 1e-14) break; }
    return 1 - s;
  }
  // es2：f 的平方；d1：檢驗的自由度；k：估計的參數個數（實驗為組數，迴歸為自變數個數加 1）。超過 100 萬人回傳 null
  function size(es2, d1, k, al, pw) {
    const ok = n => power(es2, n, d1, n - k, al) >= pw; let lo = k, hi = k + 1;
    while (!ok(hi)) { lo = hi; hi *= 2; if (hi > 2e6) return null; }
    while (hi - lo > 1) { const m = (lo + hi) >> 1; ok(m) ? hi = m : lo = m; }
    return hi > 1e6 ? null : hi;
  }
  return { power, size };
})();
if (typeof module !== "undefined") module.exports = Power;
