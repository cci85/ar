* 主題 13 探索性與驗證性因素分析
* 需要的檔案：rm_efa.xlsx、rm_clean.xlsx（和本檔放在同一個資料夾）
* 結果會存成 rm13.log
clear all
set more off
capture log close _all
log using "rm13.log", replace text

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

display "=== 主題 13 探索性因素分析（300 人） ==="
import excel using "rm_efa.xlsx", sheet("資料") firstrow clear
save "rm_efa.dta", replace
* Bartlett 球形檢定
quietly correlate au1 au2 au3 li1 li2 li3 pi1 pi2 pi3 pi4
matrix R = r(C)
scalar bart = -(300 - 1 - (2*10 + 5)/6) * ln(det(R))
display "Bartlett 卡方值 = " %9.2f bart "  自由度 = 45  p = " %6.4f chi2tail(45, bart)
matrix symeigen VEC VAL = R
display "真實資料的特徵值"
matrix list VAL, format(%6.2f)
* 平行分析：1,000 組隨機資料的平均特徵值
set seed 2026
matrix SUMV = J(1, 10, 0)
forvalues r = 1/1000 {
    quietly {
        drop _all
        set obs 300
        forvalues j = 1/10 {
            gen z`j' = rnormal()
        }
        correlate z1-z10
        matrix RR = r(C)
        matrix symeigen V1 L1 = RR
        matrix SUMV = SUMV + L1
    }
}
matrix MEANV = SUMV / 1000
display "隨機資料的平均特徵值"
matrix list MEANV, format(%6.2f)
use "rm_efa.dta", clear
display "10 題"
factor au1 au2 au3 li1 li2 li3 pi1 pi2 pi3 pi4, ipf factors(3)
estat kmo
rotate, oblimin oblique
estat common
display "刪除第 10 題之後的 9 題"
factor au1 au2 au3 li1 li2 li3 pi1 pi2 pi3, ipf factors(3)
estat kmo
rotate, oblimin oblique
estat common

display "=== 主題 13 驗證性因素分析（128 人） ==="
use "rm_clean.dta", clear
sem (AU -> au1 au2 au3) (LI -> li1 li2 li3) (PI -> pi1 pi2 pi3), standardized
estat gof, stats(all)
matrix B = e(b_std)
matrix list B
capture noisily {
    foreach f in AU LI PI {
        local v = lower("`f'")
        scalar s1 = 0
        scalar s2 = 0
        forvalues j = 1/3 {
            scalar lam = B[1, colnumb(B, "`v'`j':`f'")]
            scalar s1 = s1 + lam
            scalar s2 = s2 + lam^2
        }
        display "`f'  CR = " %5.3f s1^2/(s1^2 + 3 - s2) "  AVE = " %5.3f s2/3
    }
}
display "單因素模型"
sem (G -> au1 au2 au3 li1 li2 li3 pi1 pi2 pi3), standardized
estat gof, stats(all)
* HTMT 與拔靴法信賴區間
capture program drop htmt
program define htmt, rclass
    quietly correlate au1 au2 au3 li1 li2 li3 pi1 pi2 pi3
    tempname C
    matrix `C' = r(C)
    local k = 0
    foreach p in "1 4" "1 7" "4 7" {
        local k = `k' + 1
        local a : word 1 of `p'
        local b : word 2 of `p'
        local h = 0
        forvalues i = 0/2 {
            forvalues j = 0/2 {
                local h = `h' + `C'[`a' + `i', `b' + `j'] / 9
            }
        }
        local wa = (`C'[`a', `a'+1] + `C'[`a', `a'+2] + `C'[`a'+1, `a'+2]) / 3
        local wb = (`C'[`b', `b'+1] + `C'[`b', `b'+2] + `C'[`b'+1, `b'+2]) / 3
        return scalar h`k' = `h' / sqrt(`wa' * `wb')
    }
end
display "HTMT：h1 = 真實性與好感度，h2 = 真實性與購買意願，h3 = 好感度與購買意願"
bootstrap h1=r(h1) h2=r(h2) h3=r(h3), reps(5000) seed(2026) nodots: htmt
estat bootstrap, percentile

log close
