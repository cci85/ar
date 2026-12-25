* 主題 18 統合分析（需要 Stata 16 以上）
* 需要的檔案：rm18.xlsx（和本檔放在同一個資料夾）
* 結果會存成 rm18.log
clear all
set more off
capture log close _all
log using "rm18.log", replace text

import excel using "rm18.xlsx", sheet("資料") firstrow clear
label define pt 0 "美妝" 1 "3C"
label values prod pt

display "=== 計算每篇的效果值 g 與標準誤 ==="
gen N = n1 + n0
gen double sp = sqrt(((n1-1)*sd1^2 + (n0-1)*sd0^2)/(N-2))
gen double g  = (m1-m0)/sp*(1 - 3/(4*N-9))
gen double se = sqrt(N/(n1*n0) + g^2/(2*(N-3.94)))
gen double w  = 1/se^2
format sp g se w %9.3f
list study prod N sp g se w, noobs

meta set g se, studylabel(study) random(dlaird)

display "=== 固定效果模型 ==="
meta summarize, fixed

display "=== 隨機效果模型與預測區間 ==="
meta summarize, predinterval(95)

display "=== 改用 REML 估計 ==="
meta summarize, random(reml) predinterval(95)

display "=== 分組分析 ==="
meta summarize, subgroup(prod)

display "=== 統合迴歸 ==="
meta regress i.prod

display "=== 發表偏誤 ==="
capture noisily meta bias, egger traditional
capture noisily meta trimfill

display "=== 森林圖與漏斗圖 ==="
capture noisily meta forestplot, predinterval(95)
capture noisily graph export "rm18_forest.png", replace width(1600)
capture noisily meta funnelplot
capture noisily graph export "rm18_funnel.png", replace width(1600)

log close
