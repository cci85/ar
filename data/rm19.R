# 主題 19 質化資料編碼與主題分析
# 需要的檔案：rm19.xlsx（和本檔放在同一個資料夾）
# 結果會存成 rm19_R.txt
# 使用方法：在 R 的 Console 執行下面兩行，第一行換成自己的資料夾
#   setwd("C:/你的資料夾")
#   source("rm19.R", encoding = "UTF-8")

# 檢查套件
need <- c("readxl")
miss <- need[!sapply(need, requireNamespace, quietly = TRUE)]
if (length(miss)) stop("請先在 Console 執行這一行，再重新跑一次：install.packages(c(", paste0("\"", miss, "\"", collapse = ", "), "))", call. = FALSE)

run <- function() {
  sink("rm19_R.txt", split = TRUE); on.exit(sink())
  say <- function(...) cat("\n=== ", ..., " ===\n", sep = "")
  # 顯示用：p 值小於 .0001 時寫成 < .0001，其他數字列到小數第 4 位
  pv <- function(p) ifelse(p < .0001, "< .0001", sprintf("%.4f", p))
  pe <- function(p) ifelse(p < .0001, "p < .0001", paste("p =", sprintf("%.4f", p)))
  n4 <- function(x) sprintf("%.4f", x)
  tab <- function(x) {
    x <- as.data.frame(x)
    for (k in names(x)) if (is.numeric(x[[k]])) x[[k]] <- if (k == "p") pv(x[[k]]) else if (all(x[[k]] == round(x[[k]]))) sprintf("%.0f", x[[k]]) else n4(x[[k]])
    print(x)
  }

  # Cohen's kappa；標準誤與 z 值在「真正的 kappa = 0」之下計算，p 值是單尾，和 Stata 的 kap 相同
  kap <- function(a, b) {
    lv <- sort(unique(c(a, b))); tb <- table(factor(a, lv), factor(b, lv)); n <- sum(tb); p <- tb / n
    r <- rowSums(p); k <- colSums(p); po <- sum(diag(p)); pe <- sum(r * k); kp <- (po - pe) / (1 - pe)
    se <- sqrt(pe + pe^2 - sum(r * k * (r + k))) / ((1 - pe) * sqrt(n)); z <- kp / se
    cat("一致的比例 = ", sprintf("%.2f%%", 100 * po), "  預期一致的比例 = ", sprintf("%.2f%%", 100 * pe), "  kappa = ", sprintf("%.4f", kp),
        "  標準誤 = ", sprintf("%.4f", se), "  z = ", sprintf("%.2f", z), "  ", pe(pnorm(z, lower.tail = FALSE)), "\n", sep = "")
  }

  say("飽和度：基準 4 次訪談，每次看連續 2 次")
  d <- as.data.frame(readxl::read_excel("rm19.xlsx", sheet = "新編碼數")); d <- d[order(d$order), ]
  base <- sum(d$newcode[d$order <= 4]); cat("基準的編碼數 =", base, "\n")
  d$run2 <- ifelse(d$order >= 5, d$newcode + c(d$newcode[-1], NA), NA)
  d$ratio <- round(d$run2 / base * 100, 1)
  print(d[c("order", "pid", "newcode", "run2", "ratio")], row.names = FALSE)

  say("兩位編碼者的一致程度")
  d <- as.data.frame(readxl::read_excel("rm19.xlsx", sheet = "雙人編碼")); th <- c("真實", "相似", "懷疑")
  print(addmargins(table(coder_a = factor(d$coder_a, 1:3, th), coder_b = factor(d$coder_b, 1:3, th))))
  kap(d$coder_a, d$coder_b)

  say("每個主題分開計算")
  for (k in 1:3) { cat("主題 ", k, "（", th[k], "）\n", sep = ""); kap(as.integer(d$coder_a == k), as.integer(d$coder_b == k)) }
}
run()
