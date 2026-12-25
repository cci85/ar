* 主題 19 質化資料編碼與主題分析
* 需要的檔案：rm19.xlsx（和本檔放在同一個資料夾）
* 結果會存成 rm19.log
clear all
set more off
capture log close _all
log using "rm19.log", replace text

display "=== 飽和度：基準 4 次訪談，每次看連續 2 次 ==="
import excel using "rm19.xlsx", sheet("新編碼數") firstrow clear
sort order
summarize newcode if order <= 4, meanonly
scalar base = r(sum)
display "基準的編碼數 = " base
gen run2 = newcode + newcode[_n+1] if order >= 5
gen double ratio = run2/base*100
format ratio %5.1f
list order pid newcode run2 ratio, noobs

display "=== 兩位編碼者的一致程度 ==="
import excel using "rm19.xlsx", sheet("雙人編碼") firstrow clear
label define th 1 "真實" 2 "相似" 3 "懷疑"
label values coder_a coder_b th
tabulate coder_a coder_b
kap coder_a coder_b

display "=== 每個主題分開計算 ==="
forvalues k = 1/3 {
    gen a`k' = (coder_a == `k')
    gen b`k' = (coder_b == `k')
    display "主題 `k'"
    kap a`k' b`k'
}

log close
