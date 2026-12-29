* 主題 7 實驗設計：髒話評論研究的四個實驗（模擬資料）
* 需要的檔案：rm07.xlsx（和本檔放在同一個資料夾）
* 結果會存成 rm07.log
clear all
set more off
capture log close _all
log using "rm07.log", replace text

* 單因子變異數分析：依序輸入變數、髒話組的代碼、其他組的代碼
capture program drop aov1
program define aov1
    args v ref o1 o2
    display _newline "--- `v' ---"
    tabstat `v', by(cond) statistics(n mean sd) format(%9.4f)
    anova `v' cond
    estat esize
    lincom `ref'.cond - `o1'.cond
    if "`o2'" != "" {
        lincom `ref'.cond - `o2'.cond
    }
end

* 平行中介：f = 經由感受強度，a = 經由屬性強度，d = 兩者的差異
capture program drop med
program define med, rclass
    args ref o
    regress feel i.cond
    local p1 = _b[`ref'.cond] - _b[`o'.cond]
    regress attr i.cond
    local p2 = _b[`ref'.cond] - _b[`o'.cond]
    regress att i.cond feel attr
    return scalar f = `p1' * _b[feel]
    return scalar a = `p2' * _b[attr]
    return scalar d = `p1' * _b[feel] - `p2' * _b[attr]
end
capture program drop medi
program define medi
    args ref o
    display _newline "--- 間接效果：第 `ref' 組 - 第 `o' 組（組別代碼）---"
    bootstrap f=r(f) a=r(a) d=r(d), reps(5000) seed(2026) nodots: med `ref' `o'
    estat bootstrap, percentile
end

display _newline "=== 實驗 1a：有髒話、無髒話 ==="
import excel using "rm07.xlsx", sheet("實驗1a") firstrow clear
label define g 0 "無髒話" 1 "有髒話", replace
label values cond g
display _newline "【操弄檢核：知覺冒犯】"
aov1 off 1 0
display _newline "【主要分析：產品態度】"
aov1 att 1 0
display _newline "【中介變數：感受強度、屬性強度】"
aov1 feel 1 0
aov1 attr 1 0
display _newline "【平行中介】"
regress att i.cond feel attr
lincom 1.cond - 0.cond
medi 1 0
display _newline "【獨立樣本 t 檢定，和變異數分析的結果相同】"
* 和 R 相同，以有髒話減無髒話
generate byte none = 1 - cond
ttest att, by(none)
esize twosample att, by(none) cohensd

display _newline "=== 實驗 1b：damn、super、insanely ==="
import excel using "rm07.xlsx", sheet("實驗1b") firstrow clear
label define g 1 "damn" 2 "super" 3 "insanely", replace
label values cond g
display _newline "【操弄檢核：知覺冒犯】"
aov1 off 1 2 3
display _newline "【主要分析：產品態度】"
aov1 att 1 2 3
display _newline "【中介變數：感受強度、屬性強度】"
aov1 feel 1 2 3
aov1 attr 1 2 3
display _newline "【平行中介】"
regress att i.cond feel attr
lincom 1.cond - 2.cond
lincom 1.cond - 3.cond
medi 1 2
medi 1 3
display _newline "【替代解釋：喚起程度、閱讀秒數】"
aov1 arousal 1 2 3
aov1 time 1 2 3

display _newline "=== 實驗 2：零個、兩個、五個髒話 ==="
import excel using "rm07.xlsx", sheet("實驗2") firstrow clear
label define g 0 "零個" 2 "兩個" 5 "五個", replace
label values cond g
display _newline "【操弄檢核：知覺冒犯】"
aov1 off 2 0 5
display _newline "【主要分析：產品態度】"
aov1 att 2 0 5
display _newline "【中介變數：感受強度、屬性強度】"
aov1 feel 2 0 5
aov1 attr 2 0 5
display _newline "【平行中介】"
regress att i.cond feel attr
lincom 2.cond - 0.cond
lincom 2.cond - 5.cond
medi 2 0
medi 2 5
display _newline "【混淆檢核：好用、可攜、蓄電力】"
aov1 handy 2 0 5
aov1 portable 2 0 5
aov1 charge 2 0 5
display _newline "【歸因：只有兩個和五個髒話組填答】"
aov1 cause 2 5

display _newline "=== 實驗 3：未遮蔽 damn、遮蔽 d@mn、委婉 darn ==="
import excel using "rm07.xlsx", sheet("實驗3") firstrow clear
label define g 1 "未遮蔽" 2 "遮蔽" 3 "委婉", replace
label values cond g
display _newline "【操弄檢核：知覺冒犯】"
aov1 off 1 2 3
display _newline "【主要分析：產品態度】"
aov1 att 1 2 3
display _newline "【中介變數：感受強度、屬性強度】"
aov1 feel 1 2 3
aov1 attr 1 2 3
display _newline "【平行中介】"
regress att i.cond feel attr
lincom 1.cond - 2.cond
lincom 1.cond - 3.cond
medi 1 2
medi 1 3
display _newline "【替代解釋：喚起程度、評論者可信度、人際親近感】"
aov1 arousal 1 2 3
aov1 believe 1 2 3
aov1 close 1 2 3

log close
