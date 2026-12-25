* 主題 16 結構方程模型
* 需要的檔案：rm_clean.xlsx（和本檔放在同一個資料夾）
* 結果會存成 rm16.log
clear all
set more off
capture log close _all
log using "rm16.log", replace text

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

display "=== 主題 16 結構方程模型 ==="
sem (AU -> au1 au2 au3) (LI -> li1 li2 li3) (PI -> pi1 pi2 pi3) ///
    (AU <- disc LI) (PI <- AU LI disc), standardized
estat gof, stats(all)
estat eqgof
estat teffects, standardized
estimates store full
sem (AU -> au1 au2 au3) (LI -> li1 li2 li3) (PI -> pi1 pi2 pi3) ///
    (AU <- disc LI) (PI <- AU LI), standardized
estat gof, stats(all)
estimates store nodirect
lrtest full nodirect
* 標準化間接效果的拔靴法信賴區間（1,000 次，需要幾分鐘）
capture program drop semind
program define semind, rclass
    sem (AU -> au1 au2 au3) (LI -> li1 li2 li3) (PI -> pi1 pi2 pi3) ///
        (AU <- disc LI) (PI <- AU LI disc), iterate(100)
    if e(converged) != 1 {
        error 430
    }
    tempname B
    matrix `B' = e(b_std)
    return scalar ind = `B'[1, colnumb(`B', "AU:disc")] * `B'[1, colnumb(`B', "PI:AU")]
end
capture noisily bootstrap ind=r(ind), reps(1000) seed(2026): semind
capture noisily estat bootstrap, percentile

log close
