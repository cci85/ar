* 主題 17 多層次模型
* 需要的檔案：rm17.xlsx（和本檔放在同一個資料夾）
* 結果會存成 rm17.log
clear all
set more off
capture log close _all
log using "rm17.log", replace text

import excel using "rm17.xlsx", sheet("資料") firstrow clear
label define yn 0 "無揭露" 1 "有揭露"
label values disc yn

* 組平均數中心化：li_w 是粉絲和同一位網紅平均的差距，li_b 是網紅平均和總平均的差距
bysort inf: egen double li_m = mean(li)
gen double li_w = li - li_m
summarize li
gen double li_b = li_m - r(mean)
summarize pi li li_w li_b
tabstat pi li, by(disc) statistics(n mean sd)

display "=== 空模型與 ICC ==="
mixed pi || inf:, reml
estat icc

display "=== 忽略巢狀結構與多層次模型的標準誤 ==="
regress pi i.disc
mixed pi i.disc || inf:, reml

display "=== 模型一：加入好感度 ==="
mixed pi li_w li_b || inf:, reml

display "=== 模型二：再加入自我揭露（隨機截距） ==="
mixed pi li_w li_b i.disc || inf:, reml
estimates store m2

display "=== 模型三：再加入隨機斜率 ==="
mixed pi li_w li_b i.disc || inf: li_w, reml covariance(unstructured)
estimates store m3
lrtest m3 m2

display "=== 模型四：再加入跨層次交互作用 ==="
mixed pi c.li_w##i.disc li_b || inf: li_w, reml covariance(unstructured)
estimates store m4
estat recovariance
margins disc, dydx(li_w)
margins disc, at(li_w=(-1 0 1) li_b=0)

display "=== 模型四：解釋的變異 ==="
scalar b10 = _b[li_w]
scalar b11 = _b[1.disc#c.li_w]
scalar b01 = _b[1.disc]
scalar b02 = _b[li_b]
gen double fw = (b10 + b11*disc)*li_w
gen double fb = b01*disc + b02*li_b
summarize fw
display "f1 = " r(Var)
summarize fb
display "f2 = " r(Var)
summarize li_w
display "好感度（組內）的變異數 = " r(Var)

display "=== 模型四：Kenward-Roger 修正 ==="
capture noisily mixed pi c.li_w##i.disc li_b || inf: li_w, reml covariance(unstructured) dfmethod(kroger)

display "=== 用 ML 比較模型的 AIC ==="
quietly mixed pi || inf:, mle
estimates store a0
quietly mixed pi li_w li_b || inf:, mle
estimates store a1
quietly mixed pi li_w li_b i.disc || inf:, mle
estimates store a2
quietly mixed pi li_w li_b i.disc || inf: li_w, mle covariance(unstructured)
estimates store a3
quietly mixed pi c.li_w##i.disc li_b || inf: li_w, mle covariance(unstructured)
estimates store a4
estimates stats a0 a1 a2 a3 a4

log close
