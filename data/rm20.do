* 主題 20 次級資料的文本分析
* 需要的檔案：rm20.xlsx（和本檔放在同一個資料夾）
* 結果會存成 rm20.log
clear all
set more off
capture log close _all
log using "rm20.log", replace text

display "=== TF-IDF：200 篇貼文，某篇 50 個詞，兩個詞各出現 3 次 ==="
display "失敗（20 篇出現過）  = " %6.3f 3/50*ln(200/20)
display "推薦（160 篇出現過） = " %6.3f 3/50*ln(200/160)

display "=== 字典法和人工判斷的比較 ==="
import excel using "rm20.xlsx", sheet("人工驗證") firstrow clear
label define yn 0 "沒有" 1 "有"
label values dict human yn
tabulate dict human
quietly count if dict == 1 & human == 1
scalar tp = r(N)
quietly count if dict == 1 & human == 0
scalar fp = r(N)
quietly count if dict == 0 & human == 1
scalar fn = r(N)
scalar pre = tp/(tp+fp)
scalar rec = tp/(tp+fn)
display "精確率 = " %5.3f pre "  召回率 = " %5.3f rec "  F1 = " %5.3f 2*pre*rec/(pre+rec)
kap dict human

display "=== 描述性統計 ==="
import excel using "rm20.xlsx", sheet("資料") firstrow clear
label define pt 0 "美妝" 1 "3C"
label values prod pt
gen double sd = sdwords/words*100
summarize buy sd prod spon lnfol words

display "=== 迴歸：標準誤依網紅分群 ==="
regress buy sd i.prod i.spon lnfol, vce(cluster inf)

display "=== 對照：沒有分群的標準誤 ==="
regress buy sd i.prod i.spon lnfol

log close
