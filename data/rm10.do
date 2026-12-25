* 主題 10 資料清理與描述統計
* 需要的檔案：rm_raw.xlsx、rm_clean.xlsx（和本檔放在同一個資料夾）
* 結果會存成 rm10.log
clear all
set more off
capture log close _all
log using "rm10.log", replace text

display "=== 主題 10 資料清理 ==="
import excel using "rm_raw.xlsx", sheet("資料") firstrow clear
count
tab pi2, missing
gen drop_step = 0
replace drop_step = 1 if sec < 60
replace drop_step = 2 if drop_step == 0 & attn != 2
replace pi2 = . if pi2 > 7 & !missing(pi2)
replace drop_step = 3 if drop_step == 0 & missing(li1, li2, li3, au1, au2, au3, pi1, pi2, pi3)
label define step 0 "保留" 1 "填答太快" 2 "沒有通過注意力檢核" 3 "主要題項未完成"
label values drop_step step
tab drop_step
keep if drop_step == 0
count
tab disc prod
egen li = rowmean(li1 li2 li3)
egen au = rowmean(au1 au2 au3)
egen pi = rowmean(pi1 pi2 pi3)
summarize li au pi

display "=== 主題 10 描述統計 ==="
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
tabstat pi, by(disc) statistics(n mean sd median min max)
tabstat li au pi, by(disc) statistics(n mean sd)
alpha li1 li2 li3
alpha au1 au2 au3
alpha pi1 pi2 pi3

log close
