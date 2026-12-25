* 主題 14 中介效果
* 需要的檔案：rm_clean.xlsx（和本檔放在同一個資料夾）
* 結果會存成 rm14.log
clear all
set more off
capture log close _all
log using "rm14.log", replace text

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

display "=== 主題 14 中介效果 ==="
regress au disc
regress pi disc au
regress au disc li
regress pi disc au li
capture program drop med
program define med, rclass
    regress au disc
    local a = _b[disc]
    regress pi disc au
    return scalar ind = `a' * _b[au]
    regress au disc li
    local a = _b[disc]
    regress pi disc au li
    return scalar indc = `a' * _b[au]
end
display "間接效果：ind = 沒有控制好感度，indc = 控制好感度"
bootstrap ind=r(ind) indc=r(indc), reps(5000) seed(2026) nodots: med
estat bootstrap, percentile

log close
