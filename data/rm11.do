* 主題 11 t 檢定、變異數分析與共變數分析
* 需要的檔案：rm_clean.xlsx（和本檔放在同一個資料夾）
* 結果會存成 rm11.log
clear all
set more off
capture log close _all
log using "rm11.log", replace text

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

display "=== 主題 11 組間差異比較 ==="
display "=== Welch's t 檢定：看這個結果 ==="
ttest pi, by(disc) unequal
display "=== Cohen's d ==="
esize twosample pi, by(disc) cohensd
display "=== 一般的獨立樣本 t 檢定：變異數相同時才適用，只供對照 ==="
ttest pi, by(disc)
display "=== Levene 檢定：只供參考，不用來選擇 t 檢定（看 W0） ==="
robvar pi, by(disc)
display "=== 各組描述統計與變異數分析 ==="
tabulate disc prod, summarize(pi)
anova pi disc##prod
estat esize
margins disc
margins prod
* 共變數分析：放入看貼文前的好感度
anova pi disc c.li
margins disc

log close
