* 主題 15 調節效果
* 需要的檔案：rm_clean.xlsx（和本檔放在同一個資料夾）
* 結果會存成 rm15.log
clear all
set more off
capture log close _all
log using "rm15.log", replace text

* 讀取資料，並重新計算平均分數
import excel using "rm_clean.xlsx", sheet("資料") firstrow clear
* 平均數重新計算，避免 Excel 小數位數的影響
drop li au pi
egen double li = rowmean(li1 li2 li3)
egen double au = rowmean(au1 au2 au3)
egen double pi = rowmean(pi1 pi2 pi3)
label define yn 0 "無揭露" 1 "有揭露"
label values disc yn
label define pt 0 "美妝" 1 "3C"
label values prod pt
save "rm_clean.dta", replace

display "=== 主題 15 調節效果 ==="
quietly anova pi disc##prod
contrast disc@prod, effects
margins disc#prod
quietly summarize li
gen double lic = li - r(mean)
gen double disc_lic = disc * lic
gen double disc_li = disc * li
display "中心化"
regress pi disc lic disc_lic
estat vif
nestreg: regress pi (disc lic) (disc_lic)
display "未中心化"
regress pi disc li disc_li
estat vif
* 簡單斜率：平均數減、加一個標準差（3.30、4.50、5.70）
quietly regress pi i.disc##c.li
margins, dydx(disc) at(li = (3.3 4.5 5.7))
margins disc, at(li = (3.3 4.5 5.7))
* Johnson-Neyman 法 的界線
quietly regress pi disc li disc_li
scalar tc = invttail(e(df_r), .025)
matrix V = e(V)
scalar b1 = _b[disc]
scalar b3 = _b[disc_li]
scalar qa = b3^2 - tc^2 * V[3,3]
scalar qb = 2 * (b1*b3 - tc^2 * V[1,3])
scalar qc = b1^2 - tc^2 * V[1,1]
display "J-N 界線 = " %6.2f (-qb - sqrt(qb^2 - 4*qa*qc))/(2*qa) "  和  " %6.2f (-qb + sqrt(qb^2 - 4*qa*qc))/(2*qa)

log close
